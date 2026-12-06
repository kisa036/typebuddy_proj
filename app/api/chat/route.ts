import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { detectProvider, MAX_FREE_TRIALS } from '@/lib/openai'

export const runtime = 'nodejs'
export const maxDuration = 60

const TRIAL_COOKIE = 'tb_trial'
const NVIDIA_URL = 'https://integrate.api.nvidia.com/v1/chat/completions'
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions'
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b'
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini'

const MAX_MESSAGES = 40
const MAX_TOTAL_CHARS = 20000

// ── 체험 횟수: 서명된 httpOnly 쿠키 (localStorage 초기화로는 우회 불가) ──
function sign(count: number): string {
  const secret = process.env.TRIAL_COOKIE_SECRET || process.env.NVIDIA_API_KEY || 'dev-secret'
  return createHmac('sha256', secret).update(String(count)).digest('hex').slice(0, 32)
}

function readTrialCount(req: NextRequest): number {
  const raw = req.cookies.get(TRIAL_COOKIE)?.value
  if (!raw) return 0
  const [c, sig] = raw.split('.')
  const count = parseInt(c, 10)
  if (!Number.isFinite(count) || count < 0 || !sig) return MAX_FREE_TRIALS // 변조 → 소진 처리
  const a = Buffer.from(sig)
  const b = Buffer.from(sign(count))
  if (a.length !== b.length || !timingSafeEqual(a, b)) return MAX_FREE_TRIALS
  return count
}

// ── 체험 모드 IP별 간이 속도 제한 (서버리스에서는 인스턴스별 best-effort) ──
const ipHits = new Map<string, number[]>()
const IP_LIMIT = 20
const IP_WINDOW_MS = 60 * 60 * 1000

function ipLimited(ip: string): boolean {
  const now = Date.now()
  const hits = (ipHits.get(ip) ?? []).filter(t => now - t < IP_WINDOW_MS)
  if (hits.length >= IP_LIMIT) {
    ipHits.set(ip, hits)
    return true
  }
  hits.push(now)
  ipHits.set(ip, hits)
  return false
}

function validMessages(m: unknown): m is Array<{ role: string; content: string }> {
  if (!Array.isArray(m) || m.length === 0 || m.length > MAX_MESSAGES) return false
  let total = 0
  for (const x of m) {
    if (!x || typeof x.content !== 'string') return false
    if (!['system', 'user', 'assistant'].includes(x.role)) return false
    total += x.content.length
  }
  return total <= MAX_TOTAL_CHARS
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    const messages = body?.messages
    const userApiKey: string | undefined =
      typeof body?.userApiKey === 'string' ? body.userApiKey.trim() : undefined

    if (!validMessages(messages)) {
      return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const isTrial = !userApiKey
    let activeKey: string

    if (isTrial) {
      if (!process.env.NVIDIA_API_KEY) {
        return NextResponse.json(
          { error: '서버에 체험용 키가 설정되지 않았습니다. 상단 ⚡ 버튼에서 API 키를 입력해 주세요.' },
          { status: 401 }
        )
      }
      if (readTrialCount(req) >= MAX_FREE_TRIALS) {
        return NextResponse.json({ error: '무료 체험이 종료되었습니다.', code: 'TRIAL_EXPIRED' }, { status: 429 })
      }
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
      if (ipLimited(ip)) {
        return NextResponse.json({ error: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.' }, { status: 429 })
      }
      activeKey = process.env.NVIDIA_API_KEY
    } else {
      if (userApiKey!.length > 300 || !detectProvider(userApiKey!)) {
        return NextResponse.json(
          { error: '지원하지 않는 키 형식입니다. nvapi-... 또는 sk-... 키를 입력해 주세요.' },
          { status: 400 }
        )
      }
      activeKey = userApiKey!
    }

    const isNvidia = detectProvider(activeKey) === 'nvidia'

    const upstream = await fetch(isNvidia ? NVIDIA_URL : OPENAI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeKey}`,
      },
      body: JSON.stringify(
        isNvidia
          ? {
              model: NVIDIA_MODEL,
              messages,
              temperature: 0.75,
              // Nemotron 3.5 Lightning은 추론(reasoning) 토큰도 max_tokens에 포함되므로 넉넉히 둔다.
              // 부족하면 content가 빈 문자열로 돌아온다.
              max_tokens: 4096,
              // JSON 모드: 추론 텍스트가 content에 섞이는 것을 억제하고 구조화 응답을 유도
              response_format: { type: 'json_object' },
              chat_template_kwargs: { enable_thinking: false },
            }
          : {
              model: OPENAI_MODEL,
              messages,
              temperature: 0.75,
              max_tokens: 1024,
            }
      ),
      signal: AbortSignal.timeout(55_000),
    })

    const data = await upstream.json().catch(() => ({}))

    if (!upstream.ok) {
      const msg =
        data?.error?.message || data?.detail || data?.message || 'API 호출 중 오류가 발생했습니다.'
      return NextResponse.json({ error: msg }, { status: upstream.status })
    }

    const content: string = data?.choices?.[0]?.message?.content ?? ''

    // 빈 응답(예: 추론에 토큰을 다 써서 content가 비어 있는 경우)은 오류로 처리하고 체험 횟수를 차감하지 않는다.
    if (!content.trim()) {
      const truncated = data?.choices?.[0]?.finish_reason === 'length'
      return NextResponse.json(
        {
          error: truncated
            ? 'AI 응답이 길이 제한에 걸려 비어 있습니다. 다시 시도해 주세요.'
            : 'AI가 빈 응답을 반환했습니다. 다시 시도해 주세요.',
        },
        { status: 502 }
      )
    }

    if (!isTrial) {
      return NextResponse.json({ content })
    }

    // 체험 성공 시에만 1회 차감
    const next = readTrialCount(req) + 1
    const res = NextResponse.json({ content, remainingTrials: Math.max(0, MAX_FREE_TRIALS - next) })
    res.cookies.set(TRIAL_COOKIE, `${next}.${sign(next)}`, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    })
    return res
  } catch (e) {
    const timedOut = e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError')
    return NextResponse.json(
      { error: timedOut ? 'AI 서버 응답이 지연되고 있습니다. 다시 시도해 주세요.' : '서버 통신 중 오류가 발생했습니다.' },
      { status: timedOut ? 504 : 500 }
    )
  }
}
