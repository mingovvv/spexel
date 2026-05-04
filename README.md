# spexel

OpenAPI / Swagger 스펙을 한국 SI 표준 `.xlsx` 명세서로 변환하는 브라우저 도구.

100% 클라이언트에서 처리되며 **파일이 서버로 한 줄도 올라가지 않습니다.** 망분리 환경, 사내망, 보안 검토가 까다로운 공공·금융권 프로젝트에서 그대로 사용 가능합니다.

---

## ✨ 무엇을 하는 도구인가요

- **Input**: OpenAPI 3.x / Swagger 2.0 (`.json`, `.yaml`, `.yml`)
- **Output**: 한국 SI 양식의 `.xlsx` (표지 / 개정이력 / API 목록 / API 상세 / 데이터 모델 / 오류 코드 등)
- **방식**: 업로드 즉시 브라우저에서 파싱 + 시트 생성 + 다운로드

PMO·감리 제출, 발주처 산출물, 사내 명세 공유에 그대로 쓸 수 있도록 표지와 시트 구성을 한국식으로 맞췄습니다.

## 🎨 템플릿

세 가지 분위기를 제공하며, 같은 OpenAPI 입력으로 톤만 바꿔서 받을 수 있습니다.

| 템플릿 | 컨셉 | 시트 수 |
|---|---|---|
| **Standard** | 차분한 녹색 톤 + 실선 격자. 보수적인 한국 SI 납품 양식 | 6 |
| **Minimal** | 헤더 underline + 점선 + 행/열 머리 숨김. 외부 파트너 공유용 | 5 |
| **Dev Dark** | 다크 배경 + 모노스페이스 + 영문 시트(Endpoints/Schemas/Errors). 개발자 내부 문서 | 5 |

각 템플릿마다 폰트, 보더 스타일, 셀 padding, zebra 유무, 헤더 처리 방식까지 모두 다릅니다.

## 🧩 주요 기능

- ✅ `$ref` 참조 자동 풀어내기 (FastAPI / NestJS 등 자동 생성 OpenAPI 호환)
- ✅ enum 값을 설명·예시에 자동 표기, format(`email`, `date-time`, `uuid` …) 타입 표시
- ✅ 모든 endpoint에 대한 **request / response / errors** 분리 추출
- ✅ 4xx / 5xx 응답을 합집합으로 모은 **공통 응답코드** 시트
- ✅ 회사 로고 업로드 (PNG / JPG / GIF, 5MB 이하) → 표지 좌상단 자동 삽입
- ✅ 미리보기와 실제 .xlsx 결과의 시각적 일치
- ✅ **모든 처리 브라우저 안에서** — 망분리 환경에서도 동작

## 🚀 시작하기

```bash
cd app
npm install
npm run dev
```

`http://localhost:3000` 접속 후:

1. OpenAPI 파일 업로드 (또는 "데모 OpenAPI 불러오기" 클릭)
2. 템플릿 선택 (Standard / Minimal / Dev Dark)
3. 회사 로고·프로젝트명·작성자 등 메타 입력
4. `.xlsx 다운로드` 클릭

## 🛠️ 기술 스택

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **OpenAPI parsing**: 자체 파서 (`js-yaml` + 수동 정규화 + `$ref` resolver)
- **Excel generation**: [ExcelJS](https://github.com/exceljs/exceljs) (`dynamic import`로 다운로드 시점에만 로드)
- **State**: Zustand
- **Styling**: Plain CSS + 인라인 스타일 (Tailwind 없음, 디자인 토큰 기반)
- **Deployment**: 정적 호스팅 (Vercel / Cloudflare Pages 등)

## 📁 프로젝트 구조

```
spexel/
└── app/                          ← Next.js 프로젝트 루트
    ├── app/                      ← App Router 페이지
    │   ├── page.tsx                  업로드 (랜딩)
    │   ├── templates/page.tsx        템플릿 선택
    │   └── preview/page.tsx          미리보기 + 다운로드
    ├── components/               ← TopBar, StepBar, Footer, EmptyState
    ├── lib/
    │   ├── parse.ts                  OpenAPI 파서
    │   ├── templates.ts              Template 메타 + Theme 토큰 정의
    │   ├── store.ts                  Zustand 스토어
    │   ├── types.ts                  공유 타입
    │   ├── sample-petstore.ts        데모 OpenAPI (다양한 패턴 포함)
    │   └── excel/
    │       ├── shared.ts             테마 인지 헬퍼 (putBody, setHeaderRow 등)
    │       ├── standard.ts           메인 빌더 + 6개 시트 sub-builder
    │       ├── minimal.ts            5시트만 호출 (Standard 재사용)
    │       ├── dev-dark.ts           영문 시트명으로 Standard 재사용
    │       └── index.ts              templateId 디스패처
    └── scripts/                  ← 파서 검증 / xlsx 덤프 스크립트
```

## 🧪 데모 OpenAPI

`lib/sample-petstore.ts`에 다양한 패턴이 들어있는 데모 스펙이 내장되어 있습니다:

- inline schema + `$ref` schema 혼합
- enum / format / array of `$ref` / nested object
- query / path / header parameter / form-urlencoded body
- 다중 4xx · 5xx 응답
- deprecated endpoint
- multiple servers
- `x-changelog` vendor extension

## 🗺️ 로드맵

- [ ] 미리보기 셀 인라인 편집 (description / example 컬럼)
- [ ] PDF 다운로드
- [ ] 본인 회사 양식 업로드 → 학습 → 자동 적용
- [ ] CORS 우회용 proxy edge function
- [ ] 결제 도입 (무료 vs Pro 구분)

## 📄 라이선스

미정 (private).
