// 브라우저 내장 음성합성(Web Speech API) — 서버 비용 없음
let currentId = 0

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
}

export function stopSpeaking() {
  if (!isTtsSupported()) return
  currentId++ // 이전 발화의 콜백 무효화
  window.speechSynthesis.cancel()
}

function pickEnglishVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  return (
    voices.find(v => v.lang === 'en-US' && /natural|premium|enhanced|google|samantha|aria|jenny/i.test(v.name)) ||
    voices.find(v => v.lang === 'en-US') ||
    voices.find(v => v.lang.startsWith('en'))
  )
}

// rate: 1 = 보통, 0.7 = 천천히. 끝나거나 중단/실패하면 onEnd 호출
export function speakEnglish(text: string, rate: number, onEnd: () => void) {
  if (!isTtsSupported()) { onEnd(); return }
  window.speechSynthesis.cancel()
  const id = ++currentId

  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = rate
  const voice = pickEnglishVoice() // 목록이 아직 비어 있어도 lang 지정으로 재생됨
  if (voice) u.voice = voice

  const done = () => { if (id === currentId) onEnd() }
  u.onend = done
  u.onerror = done
  window.speechSynthesis.speak(u)
}
