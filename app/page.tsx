'use client'

import { useState } from 'react'
import OnboardingScreen from '@/components/OnboardingScreen'
import MatchingScreen from '@/components/MatchingScreen'
import ChatScreen from '@/components/ChatScreen'
import TypeBuddyLogo from '@/components/TypeBuddyLogo'
import { UserProfile, Screen } from '@/lib/types'

export default function Home() {
  const [screen, setScreen] = useState<Screen>('onboarding')
  const [profile, setProfile] = useState<UserProfile | null>(null)

  const handleOnboardingComplete = (p: UserProfile) => {
    setProfile(p)
    setScreen('matching')
  }

  const handleStartChat = () => {
    setScreen('chat')
  }

  const handleBackToOnboarding = () => {
    setScreen('onboarding')
  }

  const showGlobalBar = screen !== 'chat'

  return (
    <main className="min-h-screen max-w-sm mx-auto relative">
      {/* Ambient background glow */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(99,102,241,0.07) 0%, transparent 70%)',
        }}
      />

      {/* ── Global top bar (Onboarding + Matching only) ── */}
      {showGlobalBar && (
        <div className="sticky top-0 z-20 bg-[#050810]/90 backdrop-blur-md border-b border-slate-800/50 px-5 h-12 flex items-center">
          <TypeBuddyLogo size="md" />
        </div>
      )}

      {screen === 'onboarding' && (
        <OnboardingScreen onComplete={handleOnboardingComplete} />
      )}

      {screen === 'matching' && profile && (
        <MatchingScreen profile={profile} onStart={handleStartChat} />
      )}

      {screen === 'chat' && profile && (
        <ChatScreen profile={profile} onBack={handleBackToOnboarding} />
      )}
    </main>
  )
}
