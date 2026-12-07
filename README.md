# Small Lab

여러 서브에이전트가 협업하는 가상 연구실, **Small Lab**을 사용해 보세요!

Small Lab은 Writing, Literature, Figures, Presentation, Experiment & Analysis, Computation, Operations의 7개 팀으로 구성됩니다. 각 팀은 전문 연구 업무를 분담하고, 결과를 평가·검증하며 필요한 작업을 반복합니다.

현재는 Writing Team의 워크플로우를 중심으로 소개합니다. 다른 팀은 개발 중입니다. 실행 방법은 [사용 안내](shared/smalllab-entry/README.md)를 참고하세요.

## 1. Writing Team

### Writing Pipeline

![Writing Pipeline — two-row workflow](assets/writing-pipeline.svg)

각 단계의 평가 결과는 Pipeline의 Auditor가 검증합니다. 평가가 반려되면 Evaluator가 재평가하며, 승인된 수정 요청은 해당 작성 단계로 돌아갑니다. 최종 평가에서 수정이 필요하면 문제가 발생한 가장 초기 단계로 복귀합니다.

`@small-writing-pipeline`으로 전체 워크플로우를 요청하거나 아래 스킬을 개별적으로 사용할 수 있습니다. 현재 스킬과 상태 관리 엔진은 구현되어 있으며, 실제 서브에이전트 자동 호출은 지원되는 호스트와의 연동이 필요합니다. [Pipeline 실행 및 상태 관리](shared/scientific-writing/pipeline/README.md)

### Writing Team Members

| Member | Role | Modes |
| --- | --- | --- |
| [Writing Architect](skills/small-lab-writing-architect/SKILL.md) | 핵심 연구 질문과 문단·문장 논리 설계 | `abstract`, `introduction`, `results`, `discussion`, `results-discussion`, `conclusion`, `manuscript`, `proposal` · 깊이: `compact`, `deep` |
| [Korean Writer](skills/small-lab-korean-scientific-writer/SKILL.md) | 한국어 과학 원고 작성·교정 | `draft`, `revise`, `compress`, `style` |
| [English Translator](skills/small-lab-scientific-english-translator/SKILL.md) | 학술 영어 작성·번역·교정 | `draft`, `revise`, `compress`, `style` |
| [Writing Evaluator](skills/small-lab-writing-evaluator/SKILL.md) | 단계별 산출물 평가 및 수정 지시 | `architecture`, `korean`, `english`, `final` |
| [Manuscript Reviewer](skills/small-lab-manuscript-reviewer/SKILL.md) | 최종 원고 검수 및 교정 (선택) | Review |
| [Writing Pipeline](skills/small-lab-writing-pipeline/SKILL.md) | 팀 업무 진행·감독, Evaluator 판단 검증, 재평가 및 복귀 관리 | — |

| Literature Support | Role | Modes |
| --- | --- | --- |
| [Reference Manager](skills/small-lab-reference-manager/SKILL.md) · Literature Team | 문헌 조사, 독창성 및 근거 검증, 인용 정리 | `survey`, `novelty`, `deep`, `quick`, `audit`, `format` |

*Review는 기본 작업 유형입니다. Writing Pipeline은 팀의 업무 진행과 평가 감독을 담당하며 별도의 작업 모드 없이 전체 흐름을 관리합니다.*


한국어·영어 Writer v2 직접 호출: `@small-writing-korean [mode]` / `@small-writing-english [mode]`. 모드 생략 시 자연어 요청으로 선택합니다. `style`은 근거 기반 문체 후보를 제안하며 별도 사용자 승인 없이는 등록하지 않습니다. 기존 Pipeline 6/draft와 8/english 단계는 유지합니다. [공통 작업 지침](shared/scientific-writing/bilingual-writer-v2.md) · [한국어 규칙](skills/small-lab-korean-scientific-writer/references/korean-writing-v2.md) · [영어 규칙](skills/small-lab-scientific-english-translator/references/english-writing-v2.md)
