import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'MBTI 시너지 영어 학습 에이전트',
  description: '당신의 MBTI에 맞는 AI 영어 학습 파트너',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko">
      <body className="bg-[#050810] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  )
}
