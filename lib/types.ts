export type Screen = 'onboarding' | 'matching' | 'chat'

export interface UserProfile {
  nickname: string
  job: string
  interests: string[]
  mbti: {
    ei: 'E' | 'I' | null
    ft: 'F' | 'T' | null
    jp: 'J' | 'P' | null
  }
}

export interface FeedbackData {
  original: string
  corrections: Array<{ word: string; note: string }>
  upgraded: string
  upgradedKo?: string
  followup: string
}

export const INTEREST_TAGS = [
  '#테크', '#비즈니스', '#마케팅', '#스타트업', '#AI',
  '#금융', '#디자인', '#여행', '#문화', '#교육',
]

// ─── 기질 타입 ───────────────────────────────────────────────────
export type Temperament = 'NT' | 'NF' | 'SJ' | 'SP'

export interface AgentConfig {
  temperament: Temperament
  nameKo: string
  nameEn: string
  title: string
  emoji: string
  tags: string[]
  description: string
  firstMessage: (nickname: string, job: string) => string
  upgradeLabel: string

  // Tailwind class strings (hardcoded for PurgeCSS safety)
  theme: {
    // avatar gradient
    avatarFrom: string
    avatarTo: string
    // accent text
    accentText: string
    // badge bg/border/text
    badgeBg: string
    badgeBorder: string
    badgeText: string
    // card glow class
    cardGlow: string
    // top bar gradient color stop
    barVia: string
    // tag icon color
    tagIcon: string
    // scanning ring colors
    scanBorder: string
    scanInner: string
    scanText: string
    // CTA button gradient
    ctaFrom: string
    ctaTo: string
    ctaHoverFrom: string
    ctaHoverTo: string
    // chat bubble border (agent message)
    bubbleBorder: string
    // followup card border
    followupBorder: string
    // send button (active)
    sendBg: string
    sendHover: string
    // typing dots color
    dotColor: string
    // input focus border
    inputFocus: string
    // api key save button
    saveBg: string
    saveHover: string
    // zap icon when api key set
    zapActive: string
    // compatibility bar
    barFrom: string
    barTo: string
    compatText: string
  }
}

// ─── 기질 판별 함수 ──────────────────────────────────────────────
export function getTemperament(mbti: UserProfile['mbti']): Temperament {
  const { ei, ft, jp } = mbti
  // NT: T + (any) → but we only have 3 axes: EI, FT, JP (no SN axis in quiz)
  // Map: T → NT or SJ/SP; F → NF or SJ/SP
  // Since we don't have S/N axis, we infer from FT + JP combo:
  // T + any → NT (분석가)  |  F + J → SJ (관리자)  |  F + P → NF (외교관)  |  T + P → SP (탐험가) skew
  // More intuitive mapping matching the quiz spirit:
  // FT=T, JP=J → NT (structured analyst)
  // FT=T, JP=P → SP (action explorer)
  // FT=F, JP=J → SJ (steady manager)
  // FT=F, JP=P → NF (idealist diplomat)
  if (ft === 'T' && jp === 'J') return 'NT'
  if (ft === 'T' && jp === 'P') return 'SP'
  if (ft === 'F' && jp === 'J') return 'SJ'
  if (ft === 'F' && jp === 'P') return 'NF'
  // fallback
  return 'NT'
}

// ─── 4대 에이전트 데이터 ────────────────────────────────────────
export const AGENTS: Record<Temperament, AgentConfig> = {
  NT: {
    temperament: 'NT',
    nameKo: '아서',
    nameEn: 'Arthur',
    title: '에세이 & 논리 멘토',
    emoji: '🦉',
    tags: ['#지적임', '#차분함', '#뼈때리는_정확함'],
    description: '정교한 논리로 당신의 프로페셔널함을 채워줄 파트너',
    firstMessage: (nickname, job) =>
      `반갑습니다, ${nickname}님. 정교한 논리로 당신의 프로페셔널함을 채워줄 파트너 아서입니다.\n\n최근 실리콘밸리의 'AI 저작권 독점 논란'에 대해 ${job}의 관점에서 어떻게 생각하시는지 영어로 들려주십시오.`,
    upgradeLabel: '아서가 추천하는 더 좋은 표현',
    theme: {
      avatarFrom: 'from-indigo-600',
      avatarTo: 'to-violet-700',
      accentText: 'text-indigo-400',
      badgeBg: 'bg-indigo-600/15',
      badgeBorder: 'border-indigo-600/30',
      badgeText: 'text-indigo-300',
      cardGlow: 'glow-indigo',
      barVia: 'via-indigo-500',
      tagIcon: 'text-indigo-400',
      scanBorder: 'border-indigo-600/30',
      scanInner: 'border-indigo-500/50',
      scanText: 'text-indigo-400',
      ctaFrom: 'from-indigo-600',
      ctaTo: 'to-violet-600',
      ctaHoverFrom: 'hover:from-indigo-500',
      ctaHoverTo: 'hover:to-violet-500',
      bubbleBorder: 'border-indigo-600/25',
      followupBorder: 'border-indigo-600/30',
      sendBg: 'bg-indigo-600',
      sendHover: 'hover:bg-indigo-500',
      dotColor: 'bg-indigo-400',
      inputFocus: 'focus-within:border-indigo-500',
      saveBg: 'bg-indigo-600',
      saveHover: 'hover:bg-indigo-500',
      zapActive: 'text-indigo-400',
      barFrom: 'from-indigo-600',
      barTo: 'to-violet-500',
      compatText: 'text-indigo-400',
    },
  },

  NF: {
    temperament: 'NF',
    nameKo: '올리비아',
    nameEn: 'Olivia',
    title: '공감 & 감성 코치',
    emoji: '🦫',
    tags: ['#다정함', '#공감요정', '#칭찬폭격기'],
    description: '당신의 영어 표현을 따뜻하게 꽃피워줄 감성 파트너',
    firstMessage: (nickname) =>
      `와! 만나서 정말 반가워요, ${nickname}님! 🥰\n\n오늘 하루는 어떠셨나요? 마음속에 있는 생각들을 저에게 편하게 영어로 털어놓아 주세요. 틀려도 괜찮아요, 제가 다 알아들을 테니까요!`,
    upgradeLabel: '올리비아가 추천하는 더 좋은 표현',
    theme: {
      avatarFrom: 'from-rose-500',
      avatarTo: 'to-pink-600',
      accentText: 'text-rose-400',
      badgeBg: 'bg-rose-500/15',
      badgeBorder: 'border-rose-500/30',
      badgeText: 'text-rose-300',
      cardGlow: 'glow-rose',
      barVia: 'via-rose-500',
      tagIcon: 'text-rose-400',
      scanBorder: 'border-rose-500/30',
      scanInner: 'border-rose-400/50',
      scanText: 'text-rose-400',
      ctaFrom: 'from-rose-500',
      ctaTo: 'to-pink-600',
      ctaHoverFrom: 'hover:from-rose-400',
      ctaHoverTo: 'hover:to-pink-500',
      bubbleBorder: 'border-rose-500/25',
      followupBorder: 'border-rose-500/30',
      sendBg: 'bg-rose-500',
      sendHover: 'hover:bg-rose-400',
      dotColor: 'bg-rose-400',
      inputFocus: 'focus-within:border-rose-500',
      saveBg: 'bg-rose-500',
      saveHover: 'hover:bg-rose-400',
      zapActive: 'text-rose-400',
      barFrom: 'from-rose-500',
      barTo: 'to-pink-500',
      compatText: 'text-rose-400',
    },
  },

  SJ: {
    temperament: 'SJ',
    nameKo: '클로이',
    nameEn: 'Chloe',
    title: '루틴 & 비즈니스 코치',
    emoji: '🐾',
    tags: ['#계획적', '#루틴마스터', '#든든한_페이스메이커'],
    description: '하루 10분, 성실한 루틴으로 실력을 쌓아줄 페이스메이커',
    firstMessage: (nickname, job) =>
      `안녕하세요, ${nickname}님. 당신의 성실한 페이스메이커 클로이입니다.\n\n오늘 마스터할 ${job} 비즈니스 메일 패턴은 1개입니다. 부담 없이 딱 10분만 집중해서 오늘의 성공 도장을 찍어볼까요?`,
    upgradeLabel: '클로이가 추천하는 더 좋은 표현',
    theme: {
      avatarFrom: 'from-emerald-600',
      avatarTo: 'to-teal-700',
      accentText: 'text-emerald-400',
      badgeBg: 'bg-emerald-600/15',
      badgeBorder: 'border-emerald-600/30',
      badgeText: 'text-emerald-300',
      cardGlow: 'glow-emerald',
      barVia: 'via-emerald-500',
      tagIcon: 'text-emerald-400',
      scanBorder: 'border-emerald-600/30',
      scanInner: 'border-emerald-500/50',
      scanText: 'text-emerald-400',
      ctaFrom: 'from-emerald-600',
      ctaTo: 'to-teal-600',
      ctaHoverFrom: 'hover:from-emerald-500',
      ctaHoverTo: 'hover:to-teal-500',
      bubbleBorder: 'border-emerald-600/25',
      followupBorder: 'border-emerald-600/30',
      sendBg: 'bg-emerald-600',
      sendHover: 'hover:bg-emerald-500',
      dotColor: 'bg-emerald-400',
      inputFocus: 'focus-within:border-emerald-500',
      saveBg: 'bg-emerald-600',
      saveHover: 'hover:bg-emerald-500',
      zapActive: 'text-emerald-400',
      barFrom: 'from-emerald-600',
      barTo: 'to-teal-500',
      compatText: 'text-emerald-400',
    },
  },

  SP: {
    temperament: 'SP',
    nameKo: '잭',
    nameEn: 'Jack',
    title: '게임형 미션 코치',
    emoji: '🦊',
    tags: ['#예측불허', '#게임마스터', '#도파민자극'],
    description: '지루한 공부 대신 즉흥 퀘스트로 실력을 폭발시켜줄 파트너',
    firstMessage: (nickname) =>
      `헤이 ${nickname}! 지루한 공부는 딱 질색이지? ⚡\n\n지금 당장 '해외 직구 물건이 파손돼서 환불받아야 하는 위기 상황'에 처했어. 3분 안에 영어로 해결하고 탈출해 봐. 퀘스트 시작한다?`,
    upgradeLabel: '잭이 추천하는 더 좋은 표현',
    theme: {
      avatarFrom: 'from-amber-500',
      avatarTo: 'to-orange-600',
      accentText: 'text-amber-400',
      badgeBg: 'bg-amber-500/15',
      badgeBorder: 'border-amber-500/30',
      badgeText: 'text-amber-300',
      cardGlow: 'glow-amber',
      barVia: 'via-amber-500',
      tagIcon: 'text-amber-400',
      scanBorder: 'border-amber-500/30',
      scanInner: 'border-amber-400/50',
      scanText: 'text-amber-400',
      ctaFrom: 'from-amber-500',
      ctaTo: 'to-orange-600',
      ctaHoverFrom: 'hover:from-amber-400',
      ctaHoverTo: 'hover:to-orange-500',
      bubbleBorder: 'border-amber-500/25',
      followupBorder: 'border-amber-500/30',
      sendBg: 'bg-amber-500',
      sendHover: 'hover:bg-amber-400',
      dotColor: 'bg-amber-400',
      inputFocus: 'focus-within:border-amber-500',
      saveBg: 'bg-amber-500',
      saveHover: 'hover:bg-amber-400',
      zapActive: 'text-amber-400',
      barFrom: 'from-amber-500',
      barTo: 'to-orange-500',
      compatText: 'text-amber-400',
    },
  },
}

export function getAgent(profile: UserProfile): AgentConfig {
  return AGENTS[getTemperament(profile.mbti)]
}
