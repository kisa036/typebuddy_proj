'use client'

import { useEffect, useState } from 'react'
import { ArrowRight, Brain, Heart, Shield, Zap } from 'lucide-react'
import { UserProfile, getAgent, getTemperament, AgentConfig } from '@/lib/types'
import TypeBuddyLogo from '@/components/TypeBuddyLogo'

interface MatchingProps {
  profile: UserProfile
  onStart: () => void
}

const TEMPERAMENT_LABELS: Record<string, { label: string; desc: string }> = {
  NT: { label: '분석가형', desc: 'Analyst' },
  NF: { label: '외교관형', desc: 'Diplomat' },
  SJ: { label: '관리자형', desc: 'Sentinel' },
  SP: { label: '탐험가형', desc: 'Explorer' },
}

const TRAIT_ICONS = [Brain, Heart, Shield, Zap]

// Compatibility % per temperament (flavour data)
const COMPAT: Record<string, number> = { NT: 94, NF: 91, SJ: 96, SP: 88 }

export default function MatchingScreen({ profile, onStart }: MatchingProps) {
  const [phase, setPhase] = useState<'scan1' | 'scan2' | 'reveal'>('scan1')
  const agent = getAgent(profile)
  const temperament = getTemperament(profile.mbti)
  const tLabel = TEMPERAMENT_LABELS[temperament]
  const compat = COMPAT[temperament]
  const t = agent.theme

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('scan2'), 1600)
    const t2 = setTimeout(() => setPhase('reveal'), 2400)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  // ── scanning overlay ────────────────────────────────────────────
  if (phase !== 'reveal') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 animate-fade-in">
        {/* Logo pinned top-left during scan */}
        <div className="absolute top-6 left-4">
          <TypeBuddyLogo size="md" />
        </div>

        <div className="relative w-24 h-24 mx-auto mb-6">
          {/* Outer ping ring — theme coloured via inline style */}
          <div
            className="absolute inset-0 rounded-full border-2 animate-ping"
            style={{ borderColor: ringColor(temperament, 0.35) }}
          />
          {/* Inner pulse ring */}
          <div
            className="absolute inset-3 rounded-full border animate-pulse"
            style={{ borderColor: ringColor(temperament, 0.55) }}
          />
          {/* Centre: emoji big */}
          <div className="absolute inset-0 flex items-center justify-center text-4xl">
            {agent.emoji}
          </div>
        </div>

        <p className={`font-mono text-sm ${t.accentText} mb-1`}>
          {phase === 'scan1' ? '성향 분석 중...' : `${tLabel.label} 감지됨`}
        </p>
        <p className="font-mono text-xs text-slate-600 mb-4">{tLabel.desc} Temperament</p>
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className={`w-1.5 h-1.5 rounded-full animate-bounce ${t.dotColor}`}
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    )
  }

  // ── reveal card ─────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col items-center justify-center py-8 px-4">
      <div className="w-full max-w-sm animate-slide-up">

        {/* Logo bar */}
        <div className="flex items-center justify-between mb-6">
          <TypeBuddyLogo size="md" />
          <span className="font-mono text-[10px] text-slate-600 tracking-wider uppercase">에이전트 매칭</span>
        </div>

        {/* Top label */}
        <div className="text-center mb-5">
          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 mb-3 border"
            style={{
              background: tintBg(temperament),
              borderColor: ringColor(temperament, 0.35),
            }}
          >
            <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${t.dotColor}`} />
            <span className={`font-mono text-xs tracking-wider ${t.accentText}`}>AGENT MATCHED</span>
          </div>
          <p className="text-xs text-slate-500 font-mono">
            {profile.nickname}님의 <span className={t.accentText}>{tLabel.label}</span> 성향에 최적화된 파트너
          </p>
        </div>

        {/* Main card */}
        <div
          className={`agent-card-bg rounded-3xl border border-slate-700/50 overflow-hidden mb-4 ${t.cardGlow}`}
        >
          {/* Top accent bar */}
          <div
            className="h-0.5 bg-gradient-to-r from-transparent to-transparent"
            style={{ backgroundImage: `linear-gradient(to right, transparent, ${ringColor(temperament, 0.9)}, transparent)` }}
          />

          <div className="p-6">
            {/* Avatar row */}
            <div className="flex items-start gap-4 mb-5">
              {/* Emoji avatar with glow bg */}
              <div className="relative flex-shrink-0">
                <div
                  className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${t.avatarFrom} ${t.avatarTo} flex items-center justify-center text-3xl shadow-lg`}
                >
                  {agent.emoji}
                </div>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#0A0F1E]" />
              </div>

              <div className="flex-1 pt-1 min-w-0">
                <p className="text-xs font-mono text-slate-500 mb-0.5">{agent.title}</p>
                <p className="text-xl font-bold text-slate-100 truncate">
                  {agent.nameKo}{' '}
                  <span className={t.accentText}>({agent.nameEn})</span>
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md border ${t.badgeBg} ${t.badgeBorder} ${t.badgeText}`}
                  >
                    {temperament}형
                  </span>
                  <span className="text-xs text-slate-600">에이전트</span>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent mb-5" />

            {/* Description */}
            <p className="text-sm text-slate-400 leading-relaxed mb-5">
              "{agent.description}입니다."
            </p>

            {/* Trait tags */}
            <div className="mb-5">
              <p className="text-xs font-mono text-slate-600 mb-2 tracking-wider">CHARACTERISTICS</p>
              <div className="flex flex-wrap gap-2">
                {agent.tags.map((tag, i) => {
                  const Icon = TRAIT_ICONS[i % TRAIT_ICONS.length]
                  return (
                    <div
                      key={tag}
                      className="flex items-center gap-1.5 bg-slate-800/60 border border-slate-700/60 rounded-xl px-3 py-1.5 text-xs text-slate-300"
                    >
                      <Icon size={10} className={t.tagIcon} />
                      {tag}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Compatibility */}
            <div className="bg-slate-800/40 rounded-2xl p-4 border border-slate-700/40">
              <p className="text-xs font-mono text-slate-600 mb-2 tracking-wider">COMPATIBILITY</p>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-gradient-to-r ${t.barFrom} ${t.barTo} rounded-full transition-all duration-1000`}
                    style={{ width: `${compat}%` }}
                  />
                </div>
                <span className={`font-mono text-sm font-bold ${t.compatText}`}>{compat}%</span>
              </div>
              <p className="text-xs text-slate-600 mt-2">
                {profile.interests.slice(0, 2).join(', ')} 관심사 기반 맞춤 콘텐츠 준비 완료
              </p>
            </div>
          </div>

          {/* Bottom accent bar */}
          <div
            className="h-0.5 bg-gradient-to-r from-transparent to-transparent"
            style={{ backgroundImage: `linear-gradient(to right, transparent, ${ringColor(temperament, 0.5)}, transparent)` }}
          />
        </div>

        {/* CTA */}
        <button
          onClick={onStart}
          className={`w-full py-4 rounded-2xl bg-gradient-to-r ${t.ctaFrom} ${t.ctaTo} ${t.ctaHoverFrom} ${t.ctaHoverTo} text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 active:scale-95`}
        >
          {agent.nameKo}와 대화 시작하기
          <ArrowRight size={16} />
        </button>

        <p className="text-center text-xs text-slate-600 mt-3 font-mono">
          GPT-4o mini 기반 · 실시간 피드백
        </p>
      </div>
    </div>
  )
}

// ── helpers ─────────────────────────────────────────────────────
function ringColor(t: string, alpha: number): string {
  const map: Record<string, string> = {
    NT: `rgba(99,102,241,${alpha})`,
    NF: `rgba(244,63,94,${alpha})`,
    SJ: `rgba(16,185,129,${alpha})`,
    SP: `rgba(245,158,11,${alpha})`,
  }
  return map[t] ?? map['NT']
}

function tintBg(t: string): string {
  const map: Record<string, string> = {
    NT: 'rgba(99,102,241,0.08)',
    NF: 'rgba(244,63,94,0.08)',
    SJ: 'rgba(16,185,129,0.08)',
    SP: 'rgba(245,158,11,0.08)',
  }
  return map[t] ?? map['NT']
}
