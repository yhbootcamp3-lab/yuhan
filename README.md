# Design Handoff Checker

디자이너가 개발팀에 디자인 산출물을 전달하기 전에 **완성도를 점검하고, 누락 항목을 관리하며, 개발 전달 가능 여부를 자동으로 판정**하는 웹 애플리케이션입니다.

- 설치·빌드 없이 동작하는 순수 HTML / CSS / JavaScript 앱
- UI는 **당근 SEED Design System**([seed-design.io](https://seed-design.io/components)) 컴포넌트로 구성
- 데이터는 브라우저 `localStorage`에 자동 저장
- 한글 UI, 데스크톱 우선 반응형(모바일 지원), PDF 출력 지원

---

## 실행 방법

### 방법 1. 파일 바로 열기 (가장 간단)
`index.html`을 더블클릭하여 브라우저(Chrome, Edge 등)로 엽니다.

### 방법 2. 로컬 서버로 실행 (권장)
추가 설치 없이 Windows PowerShell만으로 실행됩니다.

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

브라우저에서 <http://localhost:5173> 을 엽니다. 포트 변경: `.\serve.ps1 -Port 8080`
Node.js 또는 Python이 있다면 `npx serve .` / `python -m http.server 5173` 등 어떤 정적 서버를 써도 됩니다.

> **주의:** `localStorage`는 주소(origin)별로 분리됩니다. `file://`로 연 경우와 `http://localhost:5173`으로 연 경우의 데이터는 서로 공유되지 않습니다. 환경을 옮길 때는 **백업 및 복원** 기능을 사용하세요.

### 테스트
판정 로직 단위 테스트: `tests/logic.test.html`을 브라우저로 엽니다 (서버 실행 시 <http://localhost:5173/tests/logic.test.html>). 17개 케이스가 모두 “통과”로 표시되어야 합니다.

---

## 주요 기능

| 화면 | 기능 |
|---|---|
| **프로젝트 대시보드** | 전체/검수 중/전달 가능/전달 보류 프로젝트 수, 프로젝트 목록(설명·디자이너·생성일·최종 수정·전체/필수 완료율·누락 개수·판정), 검색·판정 필터·정렬, 새 프로젝트 생성, 복제, 삭제(확인 모달), 샘플 프로젝트 |
| **체크리스트** | 9개 카테고리 아코디언(카테고리별 진행률·전체/완료/미완료 수), 체크박스 클릭 또는 [완료·미완료·N/A] 버튼으로 상태 변경, 필수/선택/조건부 표시, 담당자·메모·참고 링크, 차단/미확정 플래그, 조건부 항목 적용 설정, 검색·필터 |
| **누락 항목** | 미완료·N/A 승인 대기·차단·미확정 항목 자동 수집, 유형(전체/필수/선택/차단/미확정/N/A 승인 대기)·담당자·카테고리 필터, 목록에서 바로 상태·담당자·메모·차단 여부 변경, 해결 시 자동 제거 |
| **최종 판정** | 자동 판정 결과(READY / CONDITIONAL / BLOCKED / NOT REVIEWED), 조건별 충족 여부, 전체·필수 완료율, 완료·미완료·N/A·필수 누락·차단·미확정 수, 해결이 필요한 사항 목록(N/A 바로 승인), 카테고리별 완료율, 관리자 의견 |
| **개발 전달 리포트** | 판정·요약·카테고리 현황·차단·필수 누락·미확정·선택 미완료·N/A(사유/승인)·메모·링크·관리자 의견을 정리한 문서, **PDF 출력(인쇄)**, Markdown 복사/저장, 프로젝트 JSON 내보내기 |
| **템플릿 관리** | 카테고리·항목 추가/삭제/순서 변경, 항목명·설명 편집, 필수/조건부 지정, 기본값 초기화 (새 프로젝트부터 적용) |
| **백업 및 복원** | 전체 데이터 JSON 백업, 병합/전체 교체 복원, 전체 초기화 |

### 상태 규칙
- 항목 상태: **완료**(Green) / **미완료**(Red) / **N/A**(Gray)
- **N/A 선택 시 사유 입력 필수**. 필수 항목의 N/A는 **관리자 승인** 전까지 미해결(Orange: 승인 대기)
- **차단 사항**: 개발 진행을 막는 이슈. 항목을 완료하면 자동 해제
- **미확정 사항**: 추후 확정이 필요한 비차단 이슈 (Orange)
- **조건부 항목**: 프로젝트별로 적용/미적용 선택. 미적용 항목은 모든 계산에서 제외

### 자동 판정 규칙
판정은 수동으로 변경할 수 없으며 체크리스트 데이터로만 계산됩니다. 관리자는 의견만 추가할 수 있습니다.

| 판정 | 조건 |
|---|---|
| **NOT REVIEWED** (검수 전) | 모든 항목이 초기 상태(미완료, 플래그 없음) |
| **BLOCKED** (전달 보류) | 필수 항목 미완료 · 필수 N/A 미승인 · 차단 사항 중 하나라도 존재 |
| **CONDITIONAL** (조건부 전달 가능) | BLOCKED 조건 없음 + 선택 항목 미완료 또는 미확정 사항 존재 |
| **READY** (개발 전달 가능) | 필수·선택 항목 모두 처리, 필수 N/A 승인 완료, 차단·미확정 없음 |

- **전체 완료율** = (완료 + N/A) ÷ 적용 항목 수
- **필수 항목 완료율** = (필수 완료 + 승인된 필수 N/A) ÷ 적용 필수 항목 수
- **누락 항목** = 미완료 ∪ 필수 N/A 승인 대기 ∪ 차단 ∪ 미확정
- 대시보드의 **검수 중** = CONDITIONAL + BLOCKED 프로젝트

### 기본 템플릿
9개 카테고리, 61개 항목(필수 36 · 선택 25 · 조건부 13). A. 디자인 파일 및 구조 / B. 화면 UI 완성도 / C. 사용자 인터랙션 / D. 상태값 및 예외 케이스 / E. 컴포넌트 및 디자인 시스템 / F. 반응형 및 디바이스 / G. 에셋 및 리소스 / H. 개발 전달 정보 / I. 최종 검수.
필수 여부는 “누락 시 개발이 불가능하거나 재작업이 발생하는가”를 기준으로 설정했고, 템플릿 관리 화면에서 변경할 수 있습니다.

---

## 디자인 시스템: SEED Design

UI는 당근 SEED Design의 CSS 패키지 [`@seed-design/css`](https://www.npmjs.com/package/@seed-design/css) **3.5.0**을 사용합니다. React 없이 쓰기 위해, SEED React 컴포넌트가 만드는 것과 같은 클래스 이름과 상태 속성(`data-checked`, `aria-selected` 등)으로 마크업을 생성합니다.

- 스타일시트는 오프라인에서도 동작하도록 `vendor/seed-design/all.min.css`에 포함되어 있습니다 (Apache-2.0, `LICENSE`·`NOTICE` 동봉).
- 색상·타이포·간격·반경은 모두 SEED 토큰(`--seed-color-*`, `--seed-font-size-*`, `--seed-dimension-*`, `--seed-radius-*`)을 사용합니다. 라이트 모드로 고정되어 있습니다 (`data-seed-color-mode="light-only"`).
- 마크업 헬퍼는 `js/ui.js`에 있습니다.

| 앱 요소 | SEED 컴포넌트 | 헬퍼 |
|---|---|---|
| 모든 버튼 | Action Button (brandSolid / neutralWeak / neutralSolid / criticalSolid / ghost) | `ui.btn()`, `ui.iconBtn()` |
| 필수·선택·조건부·차단·미확정·판정 표시, 개수 | Badge | `ui.badge()`, `ui.verdictBadge()`, `ui.count()` |
| 항목 체크, 차단/미확정 플래그, 모달 내 선택 | Checkbox · Checkmark | `ui.checkmark()`, `ui.checkbox()` |
| 항목 상태 [완료·미완료·N/A] | Segmented Control (상태별 색상 적용) | `ui.statusSeg()` |
| 조건부 적용, 누락 화면의 차단 토글 | Switch | `ui.switchCtl()` |
| 필터(대시보드·체크리스트·누락 유형) | Chip Tabs | `ui.chipTabs()` |
| 템플릿 필수/조건부 토글 | Chip | `ui.chip()` |
| 입력란·텍스트 영역·셀렉트 | Text Input & Textarea, Field | `ui.textInput()`, `ui.field()` |
| 백업 복원 방식 | Radio | `ui.radio()` |
| 프로젝트 화면 메뉴 | Tabs | `ui.projectHeader()` |
| 사이드바 | Side Navigation | `app.js` |
| 모달·확인창 | Dialog | `ui.openModal()`, `ui.confirmDialog()` |
| 저장 성공·실패 등 알림 | Snackbar | `ui.toast()` |
| 안내 문구 | Callout | `ui.callout()` |
| 로딩 상태 | Skeleton | `ui.loadingSkeleton()` |

상태 색상은 SEED 시맨틱 톤에 맞췄습니다: 완료·전달 가능 = positive(초록), 미완료·전달 보류 = critical(빨강), 확인 필요·조건부 = warning(주황), 해당 없음·검수 전 = neutral(회색). 주요 행동 버튼은 brand(당근 오렌지)입니다.

> SEED Design의 `NOTICE`에 따라 당근 로고·상호·캐릭터 같은 **브랜드 리소스는 사용하지 않습니다.** 컴포넌트 스타일과 토큰만 사용하며, 앱 로고와 이름은 자체 것을 유지합니다.

SEED 버전을 올리려면 `vendor/seed-design/all.min.css`를 새 버전 파일로 바꾸면 됩니다. 클래스 이름이 바뀌었는지는 확인해야 합니다.

---

## 프로젝트 구조

```
index.html              앱 진입점 (스타일·스크립트 로드 순서 정의)
vendor/seed-design/     당근 SEED Design CSS 3.5.0 (all.min.css, LICENSE, NOTICE)
css/styles.css          앱 레이아웃 + SEED 토큰 기반 앱 전용 스타일 + 반응형/인쇄용 스타일
js/util.js              공통 유틸 (이스케이프, 날짜 포맷, 디바운스)
js/template.js          기본 체크리스트 템플릿 (9개 카테고리)
js/model.js             데이터 모델 정의, 프로젝트 생성·검증·정규화
js/logic.js             진행률 계산, 누락 판단, 자동 판정 (순수 함수)
js/store.js             localStorage 저장소, CRUD, 백업/복원, 저장 이벤트
js/ui.js                SEED 컴포넌트 마크업 헬퍼 (버튼, 배지, 체크박스, 스위치, 입력, 다이얼로그, 스낵바 등)
js/actions.js           화면 공용 액션 (상태 변경, N/A 사유/승인, 정보 수정)
js/views/*.js           화면별 렌더링 (dashboard, checklist, missing, verdict, report, templates, data)
js/app.js               해시 라우터, 사이드바, 저장 상태 표시, 로딩/오류 상태
serve.ps1               로컬 정적 서버 (PowerShell)
tests/logic.test.html   판정 로직 단위 테스트
```

### 데이터 모델

```
AppData     { version, template: Template, projects: Project[] }
Template    { name, updatedAt, categories: [{ id, code, name, items: [{ id, title, description, required, conditional }] }] }
Project     { id, name, description, designer, createdAt, updatedAt,
              categories: [{ id, code, name }],   // 생성 시점 템플릿 스냅샷 (템플릿 변경이 기존 프로젝트에 영향 없음)
              items: ProjectItem[], adminNotes: AdminNote[] }
ProjectItem { id, templateItemId, categoryId, title, description, required, conditional,
              applicable,                         // 조건부 항목 적용 여부
              status: 'todo' | 'done' | 'na',
              assignee, memo, link,
              naReason, naApproval: null | { by, at },
              blocker, unresolved, updatedAt }
AdminNote   { id, author, text, createdAt }
```

### 화면 경로 (해시 라우팅)
`#/` 대시보드 · `#/project/:id` 체크리스트 · `#/project/:id/missing` 누락 항목 · `#/project/:id/verdict` 최종 판정 · `#/project/:id/report` 리포트 · `#/templates` 템플릿 관리 · `#/data` 백업 및 복원

---

## 참고 및 한계
- 사용자 계정/권한 기능이 없는 단일 사용자 로컬 앱입니다. “관리자 승인”은 승인자 이름을 기록하는 방식입니다.
- 데이터는 브라우저에만 저장되므로 주기적으로 백업 파일을 내려받는 것을 권장합니다.
- PDF는 브라우저 인쇄 기능을 사용합니다. 인쇄 대화상자에서 “PDF로 저장”을 선택하세요.
- Pretendard 웹폰트는 CDN에서 불러오며, 오프라인에서는 시스템 폰트(맑은 고딕 등)로 표시됩니다. SEED 스타일은 로컬 파일이라 오프라인에서도 적용됩니다.
