'use client'

import { useState } from 'react'
import { ChevronRight, Sparkles, Tag } from 'lucide-react'
import { UserProfile, INTEREST_TAGS } from '@/lib/types'
import TypeBuddyLogo from '@/components/TypeBuddyLogo'

interface OnboardingProps {
  onComplete: (profile: UserProfile) => void
}

const BALANCE_QUESTIONS = [
  {
    id: 'ei' as const,
    label: 'Q1. 대화 스타일',
    left: { label: '즉흥 대화', desc: '원어민과 즉흥적으로\n자유롭게 대화', value: 'E' as const, badge: 'E' },
    right: { label: '정돈 후 대화', desc: '텍스트로 완벽히\n정리 후 대화', value: 'I' as const, badge: 'I' },
  },
  {
    id: 'ft' as const,
    label: 'Q2. 피드백 방식',
    left: { label: '따뜻한 격려', desc: '칭찬과 응원으로\n동기부여', value: 'F' as const, badge: 'F' },
    right: { label: '정확한 교정', desc: '냉철하고 정확한\n문법 분석', value: 'T' as const, badge: 'T' },
  },
  {
    id: 'jp' as const,
    label: 'Q3. 학습 방식',
    left: { label: '계획대로 정복', desc: '짜인 커리큘럼으로\n도장깨기', value: 'J' as const, badge: 'J' },
    right: { label: '자유롭게', desc: '그날 기분 따라\n자유롭게', value: 'P' as const, badge: 'P' },
  },
]

export default function OnboardingScreen({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState<'profile' | 'quiz'>('profile')
  const [nickname, setNickname] = useState('')
  const [job, setJob] = useState('')
  const [interests, setInterests] = useState<string[]>([])
  const [answers, setAnswers] = useState<{ ei: 'E' | 'I' | null; ft: 'F' | 'T' | null; jp: 'J' | 'P' | null }>({
    ei: null, ft: null, jp: null,
  })

  const profileComplete = nickname.trim() && job.trim() && interests.length > 0
  const quizComplete = answers.ei && answers.ft && answers.jp

  const toggleInterest = (tag: string) => {
    setInterests(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : prev.length < 5 ? [...prev, tag] : prev
    )
  }

  const handleAnswer = (id: 'ei' | 'ft' | 'jp', val: 'E' | 'I' | 'F' | 'T' | 'J' | 'P') => {
    setAnswers(prev => ({ ...prev, [id]: val }))
  }

  const handleComplete = () => {
    if (!quizComplete) return
    onComplete({
      nickname: nickname.trim(),
      job: job.trim(),
      interests,
      mbti: answers as UserProfile['mbti'],
    })
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-start py-8 px-4 animate-fade-in">
      {/* Header */}
      <div className="w-full max-w-sm mb-8">
        {/* Top bar with logo */}
        <div className="flex items-center justify-between mb-5">
          <TypeBuddyLogo size="lg" />
          <div className="flex items-center gap-1.5 bg-indigo-600/10 border border-indigo-600/25 rounded-full px-2.5 py-1">
            <Sparkles size={11} className="text-indigo-400" />
            <span className="font-mono text-[10px] text-indigo-400 tracking-wider uppercase">AI 매칭</span>
          </div>
        </div>
        <h1 className="text-2xl font-bold text-slate-100 leading-tight">
          나만의 AI 영어<br />
          <span className="text-indigo-400 text-glow-indigo">파트너</span>를 찾아보세요
        </h1>
        <p className="text-slate-500 text-sm mt-2">당신의 성향을 분석해 최적의 에이전트를 매칭합니다</p>
      </div>

      {/* Step indicator */}
      <div className="w-full max-w-sm mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setStep('profile')}
            className={`flex items-center gap-2 text-xs font-mono transition-colors ${
              step === 'profile' ? 'text-indigo-400' : 'text-slate-600'
            }`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] border transition-all ${
              step === 'profile'
                ? 'border-indigo-400 text-indigo-400 glow-indigo'
                : profileComplete
                ? 'border-slate-600 bg-slate-700 text-slate-400'
                : 'border-slate-700 text-slate-600'
            }`}>1</span>
            프로필
          </button>
          <div className="flex-1 h-px bg-slate-800" />
          <button
            onClick={() => profileComplete && setStep('quiz')}
            className={`flex items-center gap-2 text-xs font-mono transition-colors ${
              step === 'quiz' ? 'text-indigo-400' : 'text-slate-600'
            }`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] border transition-all ${
              step === 'quiz'
                ? 'border-indigo-400 text-indigo-400 glow-indigo'
                : 'border-slate-700 text-slate-600'
            }`}>2</span>
            성향 스캔
          </button>
        </div>
      </div>

      {/* Step 1: Profile */}
      {step === 'profile' && (
        <div className="w-full max-w-sm space-y-4 animate-slide-up">
          <div className="card-bg rounded-2xl p-5 border border-slate-800">
            <label className="block text-xs font-mono text-slate-500 mb-2 tracking-wider uppercase">닉네임</label>
            <input
              type="text"
              value={nickname}
              onChange={e => setNickname(e.target.value)}
              placeholder="예: 향진"
              className="w-full bg-[#0A0F1E] border border-slate-700 rounded-xl px-4 py-3 text-slate-100 text-sm placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:glow-indigo transition-all"
              maxLength={20}
            />
          </div>

          <div className="card-bg rounded-2xl p-5 border border-slate-800">
            <label className="block text-xs font-mono text-slate-500 mb-2 tracking-wider uppercase">직업</label>
            <input
              type="text"
              value={job}
              onChange={e => setJob(e.target.value)}
              placeholder="예: 마케터, 개발자, 기획자"
              className="w-full bg-[#0A0F1E] border border-slate-700 rounded-xl px-4 py-3 text-slate-100 text-sm placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all"
              maxLength={30}
            />
          </div>

          <div className="card-bg rounded-2xl p-5 border border-slate-800">
            <div className="flex items-center gap-2 mb-3">
              <Tag size={12} className="text-slate-500" />
              <label className="text-xs font-mono text-slate-500 tracking-wider uppercase">관심사 태그</label>
              <span className="ml-auto text-xs text-slate-600">{interests.length}/5</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {INTEREST_TAGS.map(tag => (
                <button
                  key={tag}
                  onClick={() => toggleInterest(tag)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                    interests.includes(tag)
                      ? 'bg-indigo-600/20 border border-indigo-500 text-indigo-300 glow-indigo'
                      : 'bg-slate-800/50 border border-slate-700 text-slate-500 hover:border-slate-600 hover:text-slate-400'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => profileComplete && setStep('quiz')}
            disabled={!profileComplete}
            className={`w-full py-4 rounded-2xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
              profileComplete
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white glow-indigo active:scale-95'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            다음: 성향 스캔
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Step 2: MBTI Quiz */}
      {step === 'quiz' && (
        <div className="w-full max-w-sm space-y-4 animate-slide-up">
          <p className="text-center text-xs text-slate-500 font-mono mb-2">직관적으로 선택하세요 — 정답은 없습니다</p>

          {BALANCE_QUESTIONS.map((q, idx) => (
            <div key={q.id} className="card-bg rounded-2xl p-5 border border-slate-800">
              <div className="flex items-center gap-2 mb-4">
                <span className="font-mono text-xs text-indigo-400 bg-indigo-600/10 px-2 py-0.5 rounded-md">{q.label}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[q.left, q.right].map((opt) => {
                  const isSelected = answers[q.id] === opt.value
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleAnswer(q.id, opt.value)}
                      className={`relative p-4 rounded-xl border text-left transition-all active:scale-95 ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-600/15 glow-indigo'
                          : 'border-slate-700 bg-slate-800/30 hover:border-slate-600'
                      }`}
                    >
                      <span className={`absolute top-2 right-2 font-mono text-xs font-bold ${
                        isSelected ? 'text-indigo-400' : 'text-slate-600'
                      }`}>{opt.badge}</span>
                      <div className={`text-sm font-semibold mb-1 ${isSelected ? 'text-slate-100' : 'text-slate-400'}`}>
                        {opt.label}
                      </div>
                      <div className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{opt.desc}</div>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          {/* Progress dots */}
          <div className="flex justify-center gap-2 py-2">
            {BALANCE_QUESTIONS.map(q => (
              <div
                key={q.id}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  answers[q.id] ? 'bg-indigo-400 w-4' : 'bg-slate-700'
                }`}
              />
            ))}
          </div>

          <button
            onClick={handleComplete}
            disabled={!quizComplete}
            className={`w-full py-4 rounded-2xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
              quizComplete
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white glow-indigo-strong active:scale-95'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            <Sparkles size={16} />
            나만의 에이전트 조합하기
          </button>
        </div>
      )}
    </div>
  )
}
