# Small Lab

여러 서브에이전트가 협업하는 가상 연구실, **Small Lab**을 사용해 보세요!

Small Lab은 Writing, Literature, Figures, Presentation, Experiment & Analysis, Computation, Operations의 7개 팀으로 구성됩니다. 각 팀은 전문 연구 업무를 분담하고, 결과를 평가·검증하며 필요한 작업을 반복합니다.

현재는 Writing Team, Literature Team 및 Figures Team의 Origin Plotter 스킬 명세를 소개합니다. 다른 기능은 개발 중입니다. 실행 방법은 [사용 안내](shared/smalllab-entry/README.md)를 참고하세요.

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

### Literature Workflow

```mermaid
flowchart LR
    A["Paper Searcher<br/>문헌 발굴·근거 검증"] --> B["Paper Reader<br/>논문별 심층 분석"]
    B -. "향후 EXE 저장소 연계" .-> C[("Local Literature Library<br/>HTML + Graph JSON")]
    C -. "향후 EXE 연계" .-> D["Paper Mapper<br/>논문 간 관계 시각화"]
    A --> E["Writing Team"]
    B -. "분석 근거 재사용" .-> A
```

기존 Searcher의 업무는 Reference Manager에 통합하고, Paper Searcher로 명칭을 통일합니다. Paper Reader는 논문별 주장·실험·근거를 분석하여 interactive HTML을 생성합니다. 향후 EXE의 공통 저장소에 HTML 및 graph JSON을 등록하면 Paper Mapper가 여러 논문의 관계를 시각화하고 원본 분석 HTML로 연결합니다. 점선은 향후 개발할 연계입니다. Paper Mapper의 독립 스킬 및 오프라인 HTML 생성기는 구현되어 있으며, 현재는 실제 Reader JSON과 참조 정보·관계 평가를 명시적으로 입력받습니다. 독립적인 Literature Pipeline 및 EXE 자동 저장소 연계는 아직 구현되지 않았습니다.

### Literature Team Members

| Member | Role | Modes | Command | Status |
| --- | --- | --- | --- | --- |
| [Paper Searcher](skills/small-lab-reference-manager/SKILL.md) | 논문 발굴, 독창성 검토, 주장별 근거 및 인용 검증 | `survey`, `novelty`, `deep`, `quick`, `audit`, `format` | `@small-paper-searcher` | 구현 |
| [Paper Reader](skills/small-lab/scientific-reading/SKILL.md) | 논문 본문·SI 심층 분석 및 HTML 생성 | `quick`, `deep`, `map`, `feynman`, `book` | `@small-paper-reader` | 구현 |
| [Paper Mapper](skills/small-lab-paper-mapper/SKILL.md) | 논문 간 인용·유사도·과학적 주장 관계 및 통합 지도 | `citation`, `similarity`, `argument`, `integrated` | `@small-paper-mapper` | 독립 스킬·오프라인 HTML 구현 |

Paper Reader의 `map` 모드는 개별 논문 분석 기능이며, Paper Mapper의 다중 논문 통합 지도와 구분합니다. Paper Searcher는 Writing Team의 기존 문헌 검색·인용 검증 단계를 그대로 담당합니다. 기존 내부 경로와 역할 ID는 호환성을 위해 유지하며, 이전 호출 명령어는 호환용 별칭으로만 유지합니다. 위 명령어는 Chat의 텍스트 호출 규칙입니다.

향후 EXE 통합: [Reader–Mapper 공통 저장소 요구사항](docs/future-native-storage.md) (`SMALLLAB_NATIVE_STORAGE_V1 / LITERATURE_READER_MAPPER`). 네이티브 좌석 재배치와 자동 저장소 연계는 개발 예정입니다. [Paper Mapper 실행 및 입력 계약](skills/small-lab-paper-mapper/README.md). 자동 군집 배치, 관계 필터, 노드·연결선 상세 정보, Reader HTML 연결을 제공하며 Force 설정 UI는 포함하지 않습니다.


## 3. Figures Team

| Member | Role | Command | Status |
| --- | --- | --- | --- |
| [Origin Plotter](skills/small-lab-origin-plotter/SKILL.md) | Origin Book 검사, 플롯 설계, 그래프 포맷팅, PPT/Corel용 출력 및 검수 | `@small-origin` | 스킬 명세 v1; 로컬 Origin 실행기 미구현 |

사용자 지시 > 그림/PPT 설계자 요구 > 기본 지침 순으로 적용합니다. 최종 패널 배치와 정렬은 PPT 또는 Corel 담당자의 업무입니다. 실제 OPJU 수정 및 EPS 출력은 지원되는 Origin 실행 환경에서 검증되어야 하며, 이 명세 자체는 실행기를 제공하지 않습니다. 개인 팔레트 및 연구 데이터는 로컬 입력으로 유지합니다.
