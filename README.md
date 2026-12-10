# Small Lab

여러 서브에이전트가 협업하는 가상 연구실, **Small Lab**을 사용해 보세요!

Small Lab은 Writing, Literature, Figures, Presentation, Experiment & Analysis, Computation, Operations의 7개 팀으로 구성됩니다. 각 팀은 전문 연구 업무를 분담하고, 결과를 평가·검증하며 필요한 작업을 반복합니다.

현재는 Writing Team, Literature Team 및 Figures Team의 Origin Plotter 스킬 명세를 소개합니다. 다른 기능은 개발 중입니다. 실행 방법은 [사용 안내](shared/smalllab-entry/README.md)를 참고하세요.

## 설치형 Small Lab (Windows)

[Releases](https://github.com/22juny22/Small-lab/releases/latest)에서 `SmallLab-Setup-<버전>.exe`를 내려받아 실행하면 설치 마법사가 열립니다. 관리자 권한 없이 현재 사용자 계정에 설치됩니다.

| 위치 | 기본값 | 들어가는 것 |
| --- | --- | --- |
| 설치 위치 | `%LOCALAPPDATA%\Programs\Small Lab` | 프로그램, Paper Mapper 엔진, **문헌 라이브러리**(`Library\Papers` Deep Reader HTML·JSON, `Library\Maps` 논문 지도, `Library\Unread paper` 읽을 논문) |
| 연구자료 위치 | `문서\Small Lab Output` | PPT·Word 등 연구 결과물. 앱 오른쪽의 '연구자료 폴더 변경'으로 바꿀 수 있습니다. |

연구실 화면에서 **문헌팀 방**을 누르면 오른쪽에 문헌팀 결과물 저장공간(`Library\Papers`)이 열립니다. 논문을 더블클릭하면 Deep Reader HTML이 열리고, Reader 결과(HTML과 같은 이름의 JSON)를 가져올 수 있으며, **Paper Mapper** 버튼으로 라이브러리의 분석들을 하나의 지도(`Library\Maps\map-<시각>\map.html`)로 만듭니다. Mapper는 PC에 설치된 [Node.js LTS](https://nodejs.org)로 실행합니다. 지금은 Reader graph JSON만 넘기므로 지도에는 공통 개념 후보만 표시되고, 검증된 참고문헌·과학적 관계는 문헌팀이 manifest에 추가해야 나타납니다.

### 업무 지시 / 실행과 AI 연결 (GPT / Claude)

상단의 **업무 지시 / 실행**에서 업무를 입력하고 담당자별 실행 환경·모델·추론 수준을 골라 실행합니다(배정 → 작성 → 독립 검토 → 수정·재검토). **실제 작업 기록**은 지금까지의 실제 작성·검토 이력을, **AI 연결 · GPT / Claude**는 직원별 실행 모드를 엽니다. 실행 환경은 세 가지입니다.

| 환경 | 연결 방법 | 비고 |
| --- | --- | --- |
| Claude (Claude Code) | PC에 Claude Code 설치 후 터미널에서 `claude`를 한 번 실행해 로그인 | 구독 로그인 사용. Haiku·Sonnet·Opus 선택, 파일 수정·명령 실행 도구는 막은 채 담당 업무만 수행 |
| GPT (Codex) | Codex CLI 로그인 | 기존 방식 |
| GPT (ChatGPT 구독) | 앱에서 Continue with ChatGPT | 기존 방식 |

창 아래의 **모든 담당자 AI 한 번에 바꾸기**로 전체를 Claude 또는 GPT로 바꾼 뒤, 담당자별로 모델을 따로 고를 수 있습니다. 연결되지 않은 환경으로 몰래 바꿔 실행하지 않습니다. 작업 기록·연결 정보는 설치 폴더의 `.small-lab-runs`에 저장되며 공개 저장소에 올라가지 않습니다. 논문 자동 처리(Paper Scheduler)는 아직 ChatGPT 구독 연결만 지원합니다.

업데이트는 새 설치 파일을 같은 위치에 다시 설치하면 되고, 라이브러리와 연구자료는 그대로 남습니다. 제거할 때 라이브러리 삭제 여부를 따로 묻습니다(기본: 남김).

개발자: `scripts\build.ps1 -Test -Installer -Version 0.2.0`으로 로컬 빌드(NSIS 3 필요). `v*` 태그를 push하면 GitHub Actions가 Windows에서 빌드·설치 테스트 후 Releases에 설치 파일을 올리고, 이전 릴리스는 지웁니다(항상 최신 버전 하나만 유지).

## 1. Writing Team

### Writing Pipeline

![Writing Pipeline — two-row workflow](assets/writing-pipeline.svg)

각 단계의 평가 결과는 Pipeline의 Auditor가 검증합니다. 평가가 반려되면 Evaluator가 재평가하며, 승인된 수정 요청은 해당 작성 단계로 돌아갑니다. 최종 평가에서 수정이 필요하면 문제가 발생한 가장 초기 단계로 복귀합니다.

`@small-writing`으로 전체 워크플로우를 요청하거나 아래 스킬을 개별적으로 사용할 수 있습니다. 웹 Chat에서는 하나의 AI가 스킬을 순차 실행하며 평가·감사를 별도 단계로 수행합니다. 설치형 Small Lab의 독립 에이전트 실행(Chat/Codex)은 개발 예정입니다. [Pipeline 실행 및 상태 관리](shared/scientific-writing/pipeline/README.md)

### Writing Team Members

| Member | Role | Modes |
| --- | --- | --- |
| [Writing Architect](skills/small-lab-writing-architect/SKILL.md) | 핵심 연구 질문과 문단·문장 논리 설계 | `abstract`, `introduction`, `results`, `discussion`, `results-discussion`, `conclusion`, `manuscript`, `proposal` · 깊이: `compact`, `deep` |
| [Korean Writer](skills/small-lab-korean-scientific-writer/SKILL.md) | 한국어 과학 원고 작성·교정 | `draft`, `revise`, `compress`, `style` |
| [English Translator](skills/small-lab-scientific-english-translator/SKILL.md) | 학술 영어 작성·번역·교정 | `draft`, `revise`, `compress`, `style` |
| [Writing Evaluator](skills/small-lab-writing-evaluator/SKILL.md) | 단계별 품질 평가, 최종 원고·저널 규정 검수 및 수정 지시 | `architecture`, `korean`, `english`, `final` |
| [Writing Pipeline](skills/small-lab-writing-pipeline/SKILL.md) | 팀 업무 진행·감독, Evaluator 판단 검증, 재평가 및 복귀 관리 | — |


## 2. Literature Team

### Literature Pipeline

`@small-literature`로 문헌 조사팀 전체를 호출합니다. 별도의 인원 추가 없이 스킬을 순차 실행합니다. 웹 Chat에서는 Searcher와 Reader만 실행하며, Paper Mapper는 설치·구성된 로컬 Small Lab에서만 사용합니다.

```mermaid
flowchart LR
    A["Paper Searcher<br/>논문 검색 및 선정"] --> B["Paper Reader · Deep<br/>논문별 HTML + JSON"]
    B --> C["Paper Searcher<br/>인용·참고문헌 검증"]
    C --> W["웹 Chat 결과<br/>개별 Deep HTML + JSON · 문헌 정보"]
    C -. "설치형 로컬 Small Lab에서만" .-> D["Paper Mapper · Integrated<br/>기존 지도에 신규 논문 추가"]
    E[("기존 지도 및 Reader 분석")] --> D
    D --> F["Pipeline Review<br/>산출물 및 연결 근거 검수"]
    F --> G["Individual HTMLs + Updated Map"]
    B -. "향후 EXE 자동 등록" .-> H[("Local Literature Library")]
    H -. "향후 EXE 자동 조회" .-> E
```

별도 수량 지정이 없으면 관련성이 높은 신규 논문 3–5편을 유연하게 선정하고, 각 논문을 Deep 모드로 분석하여 개별 HTML과 graph JSON을 생성합니다. 기존 분석은 실제 파일과 버전이 확인되면 재사용합니다. 로컬 Small Lab의 Mapper는 접근 가능한 기존 지도의 노드와 관계를 유지하면서 신규 분석을 추가하고 새 지도 버전을 생성합니다. 기존 지도에 접근할 수 없다면 이를 명시하고 가능한 범위에서 별도의 지도를 생성합니다. 원문을 확인하지 못한 논문을 Deep 분석 완료로 처리하지 않습니다.

현재 웹 Chat에서는 동일 AI가 실제 도구를 사용해 Searcher와 Reader를 순차 적용하고 개별 분석 결과를 제공합니다. Paper Mapper는 웹 Chat에서 실행하지 않습니다. 설치형 EXE의 자동 저장·조회·누적 및 Mapper 연동과 독립 실행은 추후 구현합니다. [Literature Pipeline 실행 지침](skills/small-lab-literature-pipeline/SKILL.md).

### Literature Team Members

| Member | Role | Modes | Command | Status |
| --- | --- | --- | --- | --- |
| [Paper Searcher](skills/small-lab-reference-manager/SKILL.md) | 논문 발굴, 독창성 검토, 주장별 근거 및 인용 검증 | `survey`, `novelty`, `deep`, `quick`, `audit`, `format` | `@small-paper-searcher` | 구현 |
| [Paper Reader](skills/small-lab/scientific-reading/SKILL.md) | 논문 본문·SI 심층 분석 및 HTML 생성 | `quick`, `deep`, `map`, `feynman`, `book` | `@small-paper-reader` | 구현 |
| [Paper Mapper](skills/small-lab-paper-mapper/SKILL.md) | 논문 간 인용·유사도·과학적 주장 관계 및 통합 지도 | `citation`, `similarity`, `argument`, `integrated` | `@small-paper-mapper` | 엔진 구현 · 로컬 Small Lab 전용 (통합 예정) |

Paper Reader의 `map` 모드는 개별 논문 분석 기능이며, Paper Mapper의 다중 논문 통합 지도와 구분합니다. Paper Searcher는 Writing Team의 기존 문헌 검색·인용 검증 단계를 그대로 담당합니다. 기존 내부 경로와 역할 ID는 호환성을 위해 유지하며, 이전 호출 명령어는 호환용 별칭으로만 유지합니다. 위 명령어는 Chat의 텍스트 호출 규칙입니다.

향후 EXE 통합: [Reader–Mapper 공통 저장소 요구사항](docs/future-native-storage.md) (`SMALLLAB_NATIVE_STORAGE_V1 / LITERATURE_READER_MAPPER`). 네이티브 좌석 재배치와 자동 저장소 연계 및 누적은 개발 예정입니다. [Paper Mapper 실행 및 입력 계약](skills/small-lab-paper-mapper/README.md). 자동 군집 배치, 관계 필터, 노드·연결선 상세 정보, Reader HTML 연결을 제공하며 Force 설정 UI는 포함하지 않습니다.


## 3. Figures Team

| Member | Role | Command | Status |
| --- | --- | --- | --- |
| [Origin Plotter](skills/small-lab-origin-plotter/SKILL.md) | Origin Book 검사, 플롯 설계, 그래프 포맷팅, PPT/Corel용 출력 및 검수 | `@small-origin` | 스킬 명세 v1; 로컬 Origin 실행기 미구현 |

사용자 지시 > 그림/PPT 설계자 요구 > 기본 지침 순으로 적용합니다. 최종 패널 배치와 정렬은 PPT 또는 Corel 담당자의 업무입니다. 실제 OPJU 수정 및 EPS 출력은 지원되는 Origin 실행 환경에서 검증되어야 하며, 이 명세 자체는 실행기를 제공하지 않습니다. 개인 팔레트 및 연구 데이터는 로컬 입력으로 유지합니다.
