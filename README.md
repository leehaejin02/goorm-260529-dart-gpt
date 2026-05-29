# DART Insight AI

Open DART API와 OpenAI GPT를 활용해 **국내 상장기업의 공시·재무 데이터를 시각화**하고, **AI 기반 공시 요약·투자 포인트**를 제공하는 웹 대시보드입니다.

**저장소:** https://github.com/leehaejin02/goorm-260529-dart-gpt

---

## 프로젝트 개요

| 항목 | 내용 |
|------|------|
| 목적 | 기업명 검색 한 번으로 공시·재무·AI 분석을 한 화면에서 확인 |
| 프론트엔드 | React 18, TypeScript, Vite, Tailwind CSS v4, React Router, React Query, Recharts |
| 백엔드 | Vercel Serverless Functions (Node.js) + 로컬 `scripts/dev-api.ts` |
| 외부 API | [Open DART](https://opendart.fss.or.kr), OpenAI (`gpt-4.1-mini`) |
| 배포 | Vercel (SPA + `/api` 서버리스) |

---

## 주요 기능

### 홈 (`/`)

- 기업명 **검색·자동완성** (debounce 300ms, 키보드 ↑↓/Enter)
- **인기 기업** 바로가기 (삼성전자, SK하이닉스, NAVER 등)
- 인기 기업 **최근 공시** 통합 목록

### 기업 상세 (`/company/:corpCode`)

- **기업 기본 정보** — 기업명, 종목코드, 대표자, 업종, 설립일
- **재무 차트** — 매출액·영업이익·당기순이익(Bar), 부채비율(Line), 최근 3개 사업연도
- **최근 공시** — 최신순, 유형 필터, DART 원문 링크
- **AI 공시 요약** — 핵심 요약 / 긍정 요소 / 주의 요소 / 투자 포인트

---

## API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/companies?q=` | 기업명·종목코드 자동완성 (최대 20건) |
| GET | `/api/company?corpCode=` | 기업 개황 (`company.json`) |
| GET | `/api/disclosures?corpCode=` | 최근 공시 (`list.json`) |
| GET | `/api/financials?corpCode=` | 재무제표 (`fnlttSinglAcnt.json`) |
| POST | `/api/summarize` | GPT 공시 요약 (`content` 또는 `rceptNo`) |

> API 키는 **서버 환경변수만** 사용합니다. 브라우저에 `DART_API_KEY`, `OPENAI_API_KEY`가 노출되지 않습니다.

---

## 프로젝트 구조

```
src/
├── api/           # axios 클라이언트 (프론트 → /api 프록시)
├── components/    # SearchBar, CompanyCard, FinancialChart, ...
├── pages/         # HomePage, CompanyPage
├── hooks/         # useCompanyData
├── types/         # company, disclosure, financial
└── utils/         # formatNumber, dateFormatter

api/               # Vercel Serverless
├── companies.ts
├── company.ts
├── disclosures.ts
├── financials.ts
├── summarize.ts
└── _lib/          # dartClient, corpCodeCache, openaiClient, errors

scripts/dev-api.ts # 로컬 API (포트 3000)
```

---

## 환경 변수

`.env` 또는 `.env.local` (둘 다 `dev-api`에서 로드, **Git 제외**):

```env
VITE_API_BASE_URL=
DART_API_KEY=발급받은_DART_키
OPENAI_API_KEY=발급받은_OpenAI_키
```

- `VITE_API_BASE_URL` — 비우면 Vite dev proxy가 `/api` → `http://localhost:3000` 으로 전달
- `.env.example` — 변수 이름 참고용 템플릿

---

## 로컬 실행

**터미널 1 — 백엔드**

```bash
npm run dev:api
```

**터미널 2 — 프론트엔드**

```bash
npm run dev
```

브라우저: **http://localhost:5173**

첫 기업 검색 시 DART `corpCode.xml` ZIP 다운로드·캐시로 **수 초** 걸릴 수 있습니다.

---

## 빌드

```bash
npm run build
```

산출물: `dist/`

---

## Vercel 배포

1. GitHub 저장소 연결
2. Environment Variables: `DART_API_KEY`, `OPENAI_API_KEY`
3. Build: `npm run build` / Output: `dist`
4. `vercel.json` — SPA fallback + `/api` 라우팅

---

## 구현·오류 수정 사항

개발 과정에서 확인·반영한 내용입니다.

### 1. 기업명 검색 (DART API 제약)

- Open DART에는 **기업명 직접 검색 API가 없음**
- **해결:** `corpCode.xml` ZIP → XML 파싱 후 서버 메모리 캐시 (`api/_lib/corpCodeCache.ts`)
- `adm-zip`으로 ZIP 내부 XML 추출

### 2. API 키 보안

- DART·OpenAI 키를 프론트에 두지 않고 **`api/_lib`에서만** `process.env` 접근
- GPT 호출은 반드시 `POST /api/summarize` 경유
- `openai` 패키지를 **dependencies**에 포함 (Vercel 런타임 번들)

### 3. 로컬 개발 환경

- Vite 단독 실행 시 `/api` 404 → **`scripts/dev-api.ts` + Vite proxy** 구성
- `.env`와 `.env.local` **모두 로드** (Windows 로컬 테스트 대응)
- PowerShell에서는 `&&` 대신 터미널 분리 또는 `Set-Location` 후 명령 실행

### 4. AI 공시 요약 fallback

- `document.xml` ZIP 원문 추출 실패 시 **공시 제목·제출인·접수일** 메타로 요약
- 응답 `partial: true` + UI에 “메타 정보 기반 요약” 안내
- 공시 변경 시 요약 상태 **자동 초기화** (`AiSummaryCard`)

### 5. DART·네트워크 오류 처리

- DART `status !== '000'` → HTTP 상태·**한글 메시지** 매핑 (`api/_lib/errors.ts`)
- Rate limit(020, 021, 901) → 429 + 재시도 안내
- 프론트: axios 인터셉터 + React Query `refetch` / **다시 시도** 버튼

### 6. 재무제표 데이터

- 사업보고서 `reprt_code=11011` 기준
- **연결재무제표(CFS)** 우선, 없으면 별도 재무제표 사용
- `부채비율` 계정 없을 때 `부채총계 ÷ 자본총계`로 계산
- 연도별 데이터 없음(013)은 해당 연도 null 처리 후 차트에서 제외

### 7. UX·성능

- React Query `staleTime` 5분 — API 캐싱
- `CompanyPage` **React.lazy** 코드 스플리팅
- 다크 모드 금융 대시보드 UI, 모바일 `grid` 반응형

### 8. Vercel API 500 (TS2835 import 확장자)

- **원인:** Vercel이 `api/`를 NodeNext ESM으로 빌드할 때 `./_lib/dartClient`처럼 확장자 없는 import에서 TS2835 발생 → 서버리스 함수 런타임 500
- **해결:** `api/**/*.ts` 상대 import를 `./_lib/dartClient.js` 형식으로 통일, `api/tsconfig.json` 추가

---

## MVP 범위

**포함:** 기업 검색, 공시 조회, 재무 차트, GPT 공시 요약  

**제외:** 로그인, DB, 관심기업, 알림

---

## 라이선스

교육·포트폴리오용 프로젝트 (goorm 4일차)

데이터 출처: 금융감독원 전자공시시스템(Open DART)
