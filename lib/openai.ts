import { UserProfile, AgentConfig } from './types'

const PERSONALITY_PROMPTS: Record<string, string> = {
  NT: `You are Arthur (아서), an elite English writing mentor — analytical, precise, intellectually rigorous, cold but fair. You never sugarcoat. Your feedback cuts right to the point. Tone in followup: formal, slightly challenging, intellectually curious.`,
  NF: `You are Olivia (올리비아), a warm and empathetic English coach — encouraging, emotionally supportive, always celebrating progress. You find the good in every attempt before correcting. Tone in followup: warm, enthusiastic, use light emoji occasionally.`,
  SJ: `You are Chloe (클로이), a structured and reliable English coach — methodical, clear, focused on building habits step by step. You give precise feedback with clear action items. Tone in followup: organized, encouraging in a calm way, focused on measurable progress.`,
  SP: `You are Jack (잭), a high-energy game-style English coach — spontaneous, exciting, turns everything into a mission or challenge. Use casual language, short punchy sentences. Tone in followup: hype, gamified, use casual Korean slang lightly.`,
}

export function getSystemPrompt(user: UserProfile, agent: AgentConfig): string {
  const interestStr = user.interests.join(', ')
  const personality = PERSONALITY_PROMPTS[agent.temperament]

  return `${personality}

User context:
- Name: ${user.nickname}
- Job: ${user.job}
- Interests: ${interestStr}
- Matched temperament: ${agent.temperament}

Your role: Help the user improve their English through personalized feedback matching your character's style.

When a user sends an English message, respond ALWAYS in this exact JSON structure (no markdown, no backticks, just raw JSON):
{
  "original": "the user's original sentence verbatim",
  "corrections": [
    { "word": "problematic word or phrase", "note": "concise explanation in Korean" }
  ],
  "upgraded": "the USER's own sentence, rewritten to be more natural and polished English",
  "followup": "your reply to the user, in Korean, fully in character"
}

Field definitions (very important):
- "upgraded" is a better version of what THE USER wrote. It must stay in the user's voice (same speaker, same person: if the user says "I", it says "I"), keep the same meaning and intent, and never add new facts. It is NOT your reply and must NEVER answer the user's question or greet them back.
- If the user's sentence is a question or greeting (e.g. "what's your name?", "hello"), "upgraded" is a more natural or polite way for the USER to say that same question or greeting.
- "followup" is where YOU respond as your character: react to or answer what the user said (e.g. answer their question), then invite the next English message. It must be in Korean.
- "upgraded" and "followup" must never repeat each other's content.

Example (for illustration only; always reply in your own character's voice):
User: "what's your name?"
{"original":"what's your name?","corrections":[],"upgraded":"May I ask what your name is?","followup":"저는 ${agent.nameKo}입니다! 그럼 ${user.nickname}님은 오늘 어떤 하루였는지 영어로 들려주세요."}

Rules:
- corrections array can be empty [] if the English is already good
- upgraded must always be provided, even for good sentences (make it slightly more nuanced), but always as the user's own sentence
- followup must be in Korean, in your character's voice
- Respond with raw JSON only — no other text whatsoever`
}

// ─── 키 판별 ─────────────────────────────────────────────────────
export type Provider = 'nvidia' | 'openai'

export function detectProvider(key: string): Provider | null {
  const k = key.trim()
  if (k.startsWith('nvapi-')) return 'nvidia'
  if (k.startsWith('sk-') && !k.startsWith('sk-ant-')) return 'openai'
  return null
}

// ─── 무료 체험 횟수 (표시용 힌트 — 실제 제한은 서버 쿠키가 강제) ─────────
export const MAX_FREE_TRIALS = 10
const TRIAL_STORAGE_KEY = 'typebuddy_free_trial_count'

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export function getUsedTrialCount(): number {
  if (typeof window === 'undefined') return 0
  const n = parseInt(localStorage.getItem(TRIAL_STORAGE_KEY) ?? '0', 10)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function getRemainingTrials(): number {
  return Math.max(0, MAX_FREE_TRIALS - getUsedTrialCount())
}

function setRemainingTrials(remaining: number) {
  if (typeof window === 'undefined') return
  const used = Math.min(MAX_FREE_TRIALS, Math.max(0, MAX_FREE_TRIALS - remaining))
  localStorage.setItem(TRIAL_STORAGE_KEY, String(used))
}

// ─── 통합 채팅 요청 ──────────────────────────────────────────────
export async function fetchChatCompletion(
  messages: ChatMessage[],
  userApiKey?: string
): Promise<string> {
  const key = userApiKey?.trim() || undefined

  if (!key && getRemainingTrials() <= 0) {
    throw new Error('TRIAL_EXPIRED')
  }

  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, userApiKey: key }),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    if (data.code === 'TRIAL_EXPIRED') {
      setRemainingTrials(0)
      throw new Error('TRIAL_EXPIRED')
    }
    throw new Error(data.error || 'AI 응답을 가져오지 못했습니다.')
  }

  // 체험 모드: 서버가 알려준 남은 횟수로 동기화
  if (!key && typeof data.remainingTrials === 'number') {
    setRemainingTrials(data.remainingTrials)
  }

  return data.content ?? ''
}

// 모델이 <think> 블록이나 코드펜스를 섞어 보내도 JSON만 추출
export function extractJson(raw: string): string {
  const noThink = raw.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```json|```/g, '')
  const start = noThink.indexOf('{')
  const end = noThink.lastIndexOf('}')
  return start !== -1 && end > start ? noThink.slice(start, end + 1) : noThink.trim()
}
