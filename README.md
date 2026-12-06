# MBTI 시너지 영어 학습 에이전트

당신의 MBTI 성향에 맞춰 AI 에이전트가 맞춤형 영어 학습을 제공하는 모바일 웹 MVP입니다.

## 실행 방법

### 1. 의존성 설치
```bash
npm install
```

### 2. 개발 서버 실행
```bash
npm run dev
```
브라우저에서 http://localhost:3000 접속

### 3. 환경 변수 설정
`.env.example`을 `.env.local`로 복사한 뒤 값을 채웁니다.
```bash
cp .env.example .env.local
```
- `NVIDIA_API_KEY`: 무료 체험용 서버 키 (Vercel Environment Variables에도 동일하게 등록)
- `TRIAL_COOKIE_SECRET` (선택): 체험 횟수 쿠키 서명용 비밀값
- `NVIDIA_MODEL`, `OPENAI_MODEL` (선택): 모델 변경

### 4. 빌드 (배포용)
```bash
npm run build
npm start
```

---

## 사용 방법

### 화면 1 – 온보딩
- 닉네임, 직업, 관심사 태그 최대 5개 선택
- 3가지 밸런스 게임으로 MBTI(E/I, F/T, J/P) 성향 스캔

### 화면 2 – 에이전트 매칭
- 성향 분석 후 AI 에이전트 "아서(Arthur)" 매칭
- 궁합도 카드 확인 후 채팅 시작

### 화면 3 – 1:1 채팅
- 별도 키 없이 **무료 체험**(서버 NVIDIA 키, 횟수 제한) 사용 가능
- 상단 ⚡ 버튼으로 **OpenAI API 키 입력** (sk-...)하면 제한 없이 사용
- 아서가 제시한 주제에 **영어로 답변** 입력
- AI가 [원문 → 교정 포인트 → 업그레이드 문장] 구조로 피드백 제공

> **API 키**: 브라우저 세션에만 저장. 무료 체험 횟수는 서명된 httpOnly 쿠키로 서버에서 관리

---

## 폴더 구조

```
mbti-english-agent/
├── app/
│   ├── layout.tsx          # 루트 레이아웃
│   ├── page.tsx            # 화면 오케스트레이터
│   ├── api/chat/route.ts   # 채팅 API 라우트 (NVIDIA 무료 체험 / OpenAI)
│   └── globals.css         # 전역 스타일
├── components/
│   ├── OnboardingScreen.tsx # 화면 1: 온보딩
│   ├── MatchingScreen.tsx   # 화면 2: 에이전트 매칭
│   └── ChatScreen.tsx       # 화면 3: 채팅
└── lib/
    ├── types.ts             # 타입 및 공유 데이터
    └── openai.ts            # OpenAI API 유틸
```

---

## 기술 스택
- **Next.js 14** (App Router)
- **Tailwind CSS** (다크 모드 커스텀 팔레트)
- **Lucide React** (아이콘)
- **NVIDIA API** (무료 체험, 서버 라우트 경유)
- **OpenAI GPT-4o-mini** (사용자 키 입력 시)
