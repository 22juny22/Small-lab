# Small Lab

여러 서브에이전트가 협업하는 가상 연구실, **Small Lab**을 사용해 보세요!

Small Lab은 Writing, Literature, Figures, Presentation, Experiment & Analysis, Computation, Operations의 7개 팀으로 구성됩니다. 각 팀은 전문 연구 업무를 분담하고, 결과를 평가·검증하며 필요한 작업을 반복합니다.

현재는 Writing Team과 Literature Team의 기능을 소개합니다. 다른 팀은 개발 중입니다. 실행 방법은 [사용 안내](shared/smalllab-entry/README.md)를 참고하세요.

## 1. Writing Team

### Writing Pipeline

![Writing Pipeline — two-row workflow](assets/writing-pipeline.svg)

각 단계의 평가 결과는 Pipeline의 Auditor가 검증합니다. 평가가 반려되면 Evaluator가 재평가하며, 승인된 수정 요청은 해당 작성 단계로 돌아갑니다. 최종 평가에서 수정이 필요하면 문제가 발생한 가장 초기 단계로 복귀합니다.

`@small-writing`으로 전체 워크플로우를 요청하거나 아래 스킬을 개별적으로 사용할 수 있습니다. 현재 스킬과 상태 관리 엔진은 구현되어 있으며, 실제 서브에이전트 자동 호출은 지원되는 호스트와의 연동이 필요합니다. [Pipeline 실행 및 상태 관리](shared/scientific-writing/pipeline/README.md)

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
    A["Searcher / Reference Survey<br/>문헌 발굴"] --> B["Scientific Reader<br/>논문별 심층 분석"]
    B -. "향후 EXE 저장소 연계" .-> C[("Local Literature Library<br/>HTML + Graph JSON")]
    C -. "향후 구현" .-> D["Mapper<br/>논문 간 관계 시각화"]
    B --> E["Reference Manager<br/>주장별 근거 및 인용 검증"]
    E --> F["Writing Team"]
```

개별 논문 분석과 여러 논문에 걸친 지식 지도를 구분합니다. Scientific Reader는 논문별 주장, 실험 및 근거를 분석하고 interactive HTML을 생성합니다. 향후 EXE에서는 HTML과 구조화된 graph JSON, Figure 및 출처 정보를 사용자 지정 공통 저장소에 등록합니다. Mapper는 저장된 분석 결과를 불러와 논문 간 관계를 시각화하고 각 논문의 분석 HTML로 연결하는 독립 역할로 개발할 예정입니다. 점선은 아직 구현되지 않은 저장소/Mapper 연계를 나타냅니다. Searcher도 독립 스킬은 미구현이며, 현재 문헌 검색은 Reference Manager 및 사용 가능한 호스트 검색 기능을 활용합니다. 이 흐름은 역할 간 연계 구상이지 실행 가능한 독립 Literature Pipeline을 의미하지 않습니다.

### Literature Team Members

| Member | Role | Modes | Status |
| --- | --- | --- | --- |
| Searcher | 연구 주제에 관련된 논문 발굴 및 후보군 확보 | — | 독립 스킬 개발 예정 |
| [Scientific Reader](skills/small-lab/scientific-reading/SKILL.md) | 논문 본문·SI 분석, 주장–실험–근거 연결 및 분석 HTML 생성 | `quick`, `deep`, `map`, `feynman`, `book` | 스킬 및 HTML 렌더러 구현 |
| Mapper | 누적된 논문 분석 결과의 논문 간 관계 및 지식 지도 시각화 | — | 독립 스킬 및 공통 저장소 연계 개발 예정 |
| [Reference Manager](skills/small-lab-reference-manager/SKILL.md) | 연구 현황, 독창성·주장별 근거 검증 및 인용 정리 | `survey`, `novelty`, `deep`, `quick`, `audit`, `format` | 스킬 및 Crossref 메타데이터 검색·서지 관리 코드 구현 |

Reference Manager는 Writing Team과 협업하며 `@small-writing-reference`로 직접 호출할 수 있습니다. Scientific Reader의 기존 `map`은 개별 논문의 지식 구조를 분석하는 모드이며, 독립 Mapper의 다중 논문 통합 지도와 구분합니다.

향후 EXE 통합: [Reader–Mapper 공통 저장소 요구사항](docs/future-native-storage.md) (`SMALLLAB_NATIVE_STORAGE_V1 / LITERATURE_READER_MAPPER`). 현재 네이티브 저장소 및 자동 Mapper 연계는 개발 예정입니다.
