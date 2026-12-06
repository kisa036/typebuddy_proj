import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'TypeBuddy - AI 영어 학습 파트너',
  description: '당신의 성향에 맞는 AI 영어 학습 파트너',
  openGraph: {
    title: 'TypeBuddy - AI 영어 학습 파트너',
    description: '당신의 성향에 맞는 AI 영어 학습 파트너',
    siteName: 'TypeBuddy',
    locale: 'ko_KR',
    type: 'website',
  },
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
