'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, ArrowLeft, Zap, ChevronDown, Eye, EyeOff, AlertCircle, Volume2, Square } from 'lucide-react'
import { UserProfile, FeedbackData, getAgent, getTemperament, AgentConfig } from '@/lib/types'
import {
  getSystemPrompt,
  fetchChatCompletion,
  getRemainingTrials,
  detectProvider,
  extractJson,
  MAX_FREE_TRIALS,
} from '@/lib/openai'
import TypeBuddyLogo from '@/components/TypeBuddyLogo'
import { isTtsSupported, speakEnglish, stopSpeaking } from '@/lib/tts'

interface ChatProps {
  profile: UserProfile
  onBack: () => void
}

type ChatMsg =
  | { id: string; type: 'agent'; content: string }
  | { id: string; type: 'user'; content: string }
  | { id: string; type: 'feedback'; feedback: FeedbackData }

// ── colour helpers (inline styles, safe from purge) ──────────────
function ringColor(temperament: string, alpha: number): string {
  const m: Record<string, string> = {
    NT: `rgba(99,102,241,${alpha})`,
    NF: `rgba(244,63,94,${alpha})`,
    SJ: `rgba(16,185,129,${alpha})`,
    SP: `rgba(245,158,11,${alpha})`,
  }
  return m[temperament] ?? m['NT']
}

// ── TypingIndicator ──────────────────────────────────────────────
function TypingIndicator({ agent, temperament }: { agent: AgentConfig; temperament: string }) {
  return (
    <div className="flex items-end gap-2 mb-4">
      <div
        className={`w-7 h-7 rounded-xl bg-gradient-to-br ${agent.theme.avatarFrom} ${agent.theme.avatarTo} flex items-center justify-center text-base flex-shrink-0`}
      >
        {agent.emoji}
      </div>
      <div
        className="bg-[#13192E] rounded-2xl rounded-bl-md px-4 py-3 border"
        style={{ borderColor: ringColor(temperament, 0.2) }}
      >
        <div className="typing-dots flex items-center gap-1 h-4">
          <span className={`w-1.5 h-1.5 rounded-full inline-block ${agent.theme.dotColor}`} />
          <span className={`w-1.5 h-1.5 rounded-full inline-block ${agent.theme.dotColor}`} />
          <span className={`w-1.5 h-1.5 rounded-full inline-block ${agent.theme.dotColor}`} />
        </div>
      </div>
    </div>
  )
}

// ── AgentMessage ─────────────────────────────────────────────────
function AgentMessage({
  content, agent, temperament,
}: { content: string; agent: AgentConfig; temperament: string }) {
  return (
    <div className="flex items-end gap-2 mb-4 animate-slide-up">
      <div
        className={`w-7 h-7 rounded-xl bg-gradient-to-br ${agent.theme.avatarFrom} ${agent.theme.avatarTo} flex items-center justify-center text-base flex-shrink-0`}
      >
        {agent.emoji}
      </div>
      <div
        className="max-w-[82%] bg-[#13192E] rounded-2xl rounded-bl-md px-4 py-3 border"
        style={{ borderColor: ringColor(temperament, 0.22) }}
      >
        <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">{content}</p>
      </div>
    </div>
  )
}

// ── UserMessage ──────────────────────────────────────────────────
function UserMessage({ content }: { content: string }) {
  return (
    <div className="flex justify-end mb-4 animate-slide-up">
      <div className="max-w-[82%] bg-slate-700/30 border border-slate-600/40 rounded-2xl rounded-br-md px-4 py-3">
        <p className="text-sm text-slate-200 leading-relaxed">{content}</p>
      </div>
    </div>
  )
}

// ── FeedbackCard ─────────────────────────────────────────────────
function FeedbackCard({
  data, agent, temperament,
}: { data: FeedbackData; agent: AgentConfig; temperament: string }) {
  const [expanded, setExpanded] = useState(true)
  const [showKo, setShowKo] = useState(false)
  const [ttsOk, setTtsOk] = useState(false)
  const [speaking, setSpeaking] = useState<null | 'normal' | 'slow'>(null)

  useEffect(() => {
    setTtsOk(isTtsSupported())
    return () => stopSpeaking()
  }, [])

  const handleSpeak = (mode: 'normal' | 'slow') => {
    if (speaking === mode) {
      stopSpeaking()
      setSpeaking(null)
      return
    }
    setSpeaking(mode)
    speakEnglish(data.upgraded, mode === 'slow' ? 0.65 : 0.95, () => setSpeaking(null))
  }
  const t = agent.theme

  return (
    <div className="flex items-start gap-2 mb-4 animate-slide-up">
      {/* Avatar */}
      <div
        className={`w-7 h-7 rounded-xl bg-gradient-to-br ${t.avatarFrom} ${t.avatarTo} flex items-center justify-center text-base flex-shrink-0 mt-0.5`}
      >
        {agent.emoji}
      </div>

      <div className="flex-1 max-w-[85%] space-y-2">
        {/* Your sentence */}
        <div className="bg-slate-800/50 border border-slate-700/40 rounded-2xl rounded-tl-md px-4 py-3">
          <div className="flex items-center gap-1.5 mb-2">
            <div className="w-1.5 h-1.5 rounded-full bg-slate-500" />
            <span className="font-mono text-[10px] text-slate-500 tracking-wider uppercase">Your Sentence</span>
          </div>
          <p className="text-sm text-slate-400 italic">"{data.original}"</p>
        </div>

        {/* Correction points */}
        {data.corrections.length > 0 && (
          <div className="bg-amber-950/20 border border-amber-700/30 rounded-2xl px-4 py-3">
            <button
              onClick={() => setExpanded(p => !p)}
              className="flex items-center justify-between w-full"
            >
              <div className="flex items-center gap-1.5">
                <AlertCircle size={11} className="text-amber-500" />
                <span className="font-mono text-[10px] text-amber-500 tracking-wider uppercase">
                  교정 포인트 {data.corrections.length}개
                </span>
              </div>
              <ChevronDown
                size={12}
                className={`text-amber-600 transition-transform ${expanded ? 'rotate-180' : ''}`}
              />
            </button>
            {expanded && (
              <div className="mt-3 space-y-2">
                {data.corrections.map((c, i) => (
                  <div key={i} className="border-l-2 border-amber-600/40 pl-3">
                    <code className="text-xs text-amber-400 font-mono">"{c.word}"</code>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{c.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Upgraded sentence — theme accent border */}
        <div
          className="rounded-2xl px-4 py-3 border"
          style={{
            background: `rgba(${rgbCore(temperament)}, 0.06)`,
            borderColor: ringColor(temperament, 0.3),
          }}
        >
          <div className="flex items-center gap-1.5 mb-2">
            <Zap size={11} className={t.accentText} />
            <span className={`font-mono text-[10px] tracking-wider uppercase ${t.accentText}`}>
              {agent.upgradeLabel}
            </span>
          </div>
          <p className="text-sm text-slate-100 font-medium leading-relaxed">"{data.upgraded}"</p>
          <div className="mt-2 flex items-center gap-3 flex-wrap">
            {ttsOk && (
              <>
                <button
                  onClick={() => handleSpeak('normal')}
                  className={`flex items-center gap-1 text-[10px] font-mono transition-colors ${
                    speaking === 'normal' ? t.accentText : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {speaking === 'normal' ? <Square size={10} /> : <Volume2 size={11} />}
                  {speaking === 'normal' ? '멈춤' : '듣기'}
                </button>
                <button
                  onClick={() => handleSpeak('slow')}
                  className={`flex items-center gap-1 text-[10px] font-mono transition-colors ${
                    speaking === 'slow' ? t.accentText : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {speaking === 'slow' ? <Square size={10} /> : <Volume2 size={11} />}
                  {speaking === 'slow' ? '멈춤' : '천천히 듣기'}
                </button>
              </>
            )}
            {data.upgradedKo && (
              <button
                onClick={() => setShowKo(p => !p)}
                className="text-[10px] font-mono text-slate-500 hover:text-slate-300 transition-colors"
              >
                {showKo ? '한국어 뜻 숨기기' : '한국어 뜻 보기'}
              </button>
            )}
          </div>
          {data.upgradedKo && showKo && (
            <p className="text-xs text-slate-400 leading-relaxed mt-1.5">{data.upgradedKo}</p>
          )}
        </div>

        {/* Followup — theme accent border */}
        <div
          className="bg-[#13192E] rounded-2xl rounded-tl-none px-4 py-3 border"
          style={{ borderColor: ringColor(temperament, 0.28) }}
        >
          <p className="text-sm text-slate-300 leading-relaxed">{data.followup}</p>
        </div>
      </div>
    </div>
  )
}

function rgbCore(t: string): string {
  const m: Record<string, string> = {
    NT: '99,102,241', NF: '244,63,94', SJ: '16,185,129', SP: '245,158,11',
  }
  return m[t] ?? m['NT']
}

// ── Main ChatScreen ──────────────────────────────────────────────
export default function ChatScreen({ profile, onBack }: ChatProps) {
  const agent = getAgent(profile)
  const temperament = getTemperament(profile.mbti)
  const t = agent.theme
  const firstMsg = agent.firstMessage(profile.nickname, profile.job)

  const [messages, setMessages] = useState<ChatMsg[]>([
    { id: '0', type: 'agent', content: firstMsg },
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [keyDraft, setKeyDraft] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [showApiInput, setShowApiInput] = useState(false)
  const [remainingTrials, setRemainingTrials] = useState<number>(MAX_FREE_TRIALS)
  const [modalNotice, setModalNotice] = useState('')
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const historyRef = useRef<Array<{ role: string; content: string }>>([
    { role: 'assistant', content: firstMsg },
  ])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  useEffect(() => {
    setRemainingTrials(getRemainingTrials())
    try {
      const saved = sessionStorage.getItem('typebuddy_api_key')
      if (saved) { setApiKey(saved); setKeyDraft(saved) }
    } catch {}
  }, [])

  const openKeyPanel = (notice = '') => {
    setModalNotice(notice)
    setKeyDraft(apiKey)
    setShowApiInput(true)
  }

  const saveKey = () => {
    const k = keyDraft.trim()
    if (k && !detectProvider(k)) {
      setError('지원하지 않는 키 형식입니다. nvapi-... 또는 sk-... 키를 입력해 주세요.')
      return
    }
    setApiKey(k)
    try {
      if (k) sessionStorage.setItem('typebuddy_api_key', k)
      else sessionStorage.removeItem('typebuddy_api_key')
    } catch {}
    setShowApiInput(false)
    setModalNotice('')
    setError(null)
  }

  const handleSend = async () => {
    const text = input.trim()
    if (!text || isLoading) return
    if (!apiKey && remainingTrials <= 0) {
      openKeyPanel(`무료 체험 ${MAX_FREE_TRIALS}회를 모두 사용하셨습니다. 계속 대화하려면 API 키를 입력해 주세요.`)
      return
    }
    setError(null)
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    const userMsgId = Date.now().toString()
    setMessages(prev => [...prev, { id: userMsgId, type: 'user', content: text }])
    historyRef.current.push({ role: 'user', content: text })
    setIsLoading(true)

    try {
      const systemPrompt = getSystemPrompt(profile, agent)
      const apiMessages = [
        { role: 'system', content: systemPrompt },
        ...historyRef.current,
      ]
      const raw = await fetchChatCompletion(
        apiMessages as Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
        apiKey || undefined
      )
      if (!apiKey) setRemainingTrials(getRemainingTrials())
      const parsed: FeedbackData = JSON.parse(extractJson(raw))

      historyRef.current.push({ role: 'assistant', content: raw })
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        type: 'feedback',
        feedback: parsed,
      }])
    } catch (e: unknown) {
      if (e instanceof Error && e.message === 'TRIAL_EXPIRED') {
        // 보낸 메시지를 되돌리고 입력창 복원 후 키 입력 패널 오픈
        historyRef.current.pop()
        setMessages(prev => prev.filter(m => m.id !== userMsgId))
        setInput(text)
        setRemainingTrials(0)
        openKeyPanel(`무료 체험 ${MAX_FREE_TRIALS}회를 모두 사용하셨습니다. 계속 대화하려면 API 키를 입력해 주세요.`)
        return
      }
      const msg = e instanceof Error ? e.message : '알 수 없는 오류'
      setError(`오류: ${msg}`)
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: '응답 중 오류가 발생했습니다. 잠시 후 다시 시도하거나 API 키를 확인해주세요.',
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  return (
    <div className="min-h-screen flex flex-col max-w-sm mx-auto">

      {/* ── Header ── */}
      <div className="sticky top-0 z-10 bg-[#050810]/95 backdrop-blur-md border-b border-slate-800/60 px-4">
        {/* Row 1: Logo + API key toggle */}
        <div className="flex items-center justify-between h-10 border-b border-slate-800/40">
          <TypeBuddyLogo size="sm" />
          <button
            onClick={() => (showApiInput ? setShowApiInput(false) : openKeyPanel())}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors"
            title="API 키 설정"
          >
            <Zap size={12} className={apiKey ? t.zapActive : 'text-amber-400'} />
            {apiKey ? (
              <span className="text-emerald-400">
                개인 키 ({detectProvider(apiKey) === 'nvidia' ? 'NVIDIA' : 'OpenAI'})
              </span>
            ) : (
              <span className="text-amber-400">
                무료 체험 {remainingTrials}/{MAX_FREE_TRIALS}
              </span>
            )}
          </button>
        </div>

        {/* Row 2: Back button + Agent profile */}
        <div className="flex items-center gap-3 py-2.5">
          <button
            onClick={onBack}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors flex-shrink-0"
          >
            <ArrowLeft size={15} className="text-slate-400" />
          </button>

          {/* Agent profile */}
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="relative flex-shrink-0">
              <div
                className={`w-9 h-9 rounded-xl bg-gradient-to-br ${t.avatarFrom} ${t.avatarTo} flex items-center justify-center text-lg`}
              >
                {agent.emoji}
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#050810]" />
            </div>

            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-100 truncate">
                {agent.nameEn} · {agent.nameKo}
              </div>
              {/* Trait tags (first 2) */}
              <div className="flex items-center gap-1 mt-0.5">
                {agent.tags.slice(0, 2).map(tag => (
                  <span
                    key={tag}
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded-md border ${t.badgeBg} ${t.badgeBorder} ${t.accentText}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* API key panel */}
        {showApiInput && (
          <div className="mt-3 animate-slide-up">
            <div className="bg-slate-900 border border-slate-700/60 rounded-xl p-3">
              {modalNotice && <p className="text-xs text-amber-400 mb-2 leading-relaxed">{modalNotice}</p>}
              <p className="text-xs text-slate-500 mb-2 font-mono">API Key (NVIDIA / OpenAI)</p>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={keyDraft}
                    onChange={e => setKeyDraft(e.target.value)}
                    placeholder="nvapi-... 또는 sk-..."
                    className="w-full bg-[#0A0F1E] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-300 placeholder-slate-600 focus:outline-none pr-8"
                    style={{ '--tw-ring-color': 'transparent' } as React.CSSProperties}
                  />
                  <button
                    onClick={() => setShowApiKey(p => !p)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400"
                  >
                    {showApiKey ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                </div>
                <button
                  onClick={saveKey}
                  className={`px-3 py-2 ${t.saveBg} ${t.saveHover} rounded-lg text-xs text-white font-medium transition-colors`}
                >
                  저장
                </button>
              </div>
              <p className="text-[10px] text-slate-500 mt-2">
                키가 없으신가요?{' '}
                <a
                  href="https://build.nvidia.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 underline hover:text-emerald-300"
                >
                  NVIDIA에서 무료 API 키 발급받기 →
                </a>
              </p>
              <p className="text-[10px] text-slate-600 mt-1.5">
                키는 이 브라우저 세션에만 보관되며, 요청 시 서버를 거쳐 AI 서비스로 전달만 됩니다(서버에 저장·기록하지 않음).
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-2 px-3 py-2 bg-red-950/30 border border-red-800/40 rounded-xl">
            <p className="text-xs text-red-400">{error}</p>
          </div>
        )}
      </div>

      {/* ── Chat area ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.map(msg => {
          if (msg.type === 'agent')
            return <AgentMessage key={msg.id} content={msg.content} agent={agent} temperament={temperament} />
          if (msg.type === 'user')
            return <UserMessage key={msg.id} content={msg.content} />
          if (msg.type === 'feedback')
            return <FeedbackCard key={msg.id} data={msg.feedback} agent={agent} temperament={temperament} />
          return null
        })}
        {isLoading && <TypingIndicator agent={agent} temperament={temperament} />}
        <div ref={bottomRef} className="h-4" />
      </div>

      {/* ── Input bar ── */}
      <div className="sticky bottom-0 bg-[#050810]/95 backdrop-blur-md border-t border-slate-800/60 px-4 py-3">
        {messages.length === 1 && (
          <p className="text-center text-xs text-slate-600 mb-2 font-mono animate-fade-in">
            ↑ 위 주제에 대한 생각을 영어로 입력하세요
          </p>
        )}
        <div className="flex items-end gap-2">
          <div
            className={`flex-1 bg-[#13192E] border border-slate-700 rounded-2xl overflow-hidden transition-all ${t.inputFocus}`}
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="영어로 답변을 입력하세요... (Enter: 전송)"
              rows={1}
              className="w-full bg-transparent px-4 py-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none resize-none leading-relaxed"
              style={{ maxHeight: '120px', overflowY: 'auto' }}
              onInput={e => {
                const el = e.currentTarget
                el.style.height = 'auto'
                el.style.height = Math.min(el.scrollHeight, 120) + 'px'
              }}
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 transition-all ${
              input.trim() && !isLoading
                ? `${t.sendBg} ${t.sendHover} text-white active:scale-90`
                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <Send size={16} />
          </button>
        </div>
        <p className="text-center text-[10px] text-slate-700 mt-2 font-mono">
          Shift+Enter: 줄바꿈 · Enter: 전송
        </p>
      </div>
    </div>
  )
}
