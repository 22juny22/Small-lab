# Small Lab

여러 서브에이전트가 협업하는 가상 연구실, **Small Lab**을 사용해 보세요!

Small Lab은 Writing, Literature, Figures, Presentation, Experiment & Analysis, Computation, Operations의 7개 팀으로 구성됩니다. 각 팀은 전문 연구 업무를 분담하고, 결과를 평가·검증하며 필요한 작업을 반복합니다.

현재는 Writing Team의 워크플로우를 중심으로 소개합니다. 다른 팀은 개발 중입니다. 실행 방법은 [사용 안내](shared/smalllab-entry/README.md)를 참고하세요.

## 1. Writing Team

### Writing Pipeline

```mermaid
flowchart TD
    A["1. Research & Architecture<br/>Reference Survey → Architect<br/>→ Reference Novelty → Architect"]
    B["2. Korean Writing<br/>Korean Writer"]
    C["3. English Writing<br/>English Translator"]
    D["4. Reference Verification<br/>Reference Deep"]
    E(["Final Manuscript"])

    A -->|"Evaluation + Audit"| B
    B -->|"Evaluation + Audit"| C
    C -->|"Evaluation + Audit"| D
    D -->|"Evaluation + Audit"| E

    classDef work fill:#eaf0f8,stroke:#5b789c,color:#20344e;
    classDef result fill:#e6f2ed,stroke:#527f6b,color:#244638;
    class A,B,C,D work;
    class E result;
```

각 단계의 평가 결과는 Pipeline의 Auditor가 검증합니다. 평가가 반려되면 Evaluator가 재평가하며, 승인된 수정 요청은 해당 작성 단계로 돌아갑니다. 최종 평가에서 수정이 필요하면 문제가 발생한 가장 초기 단계로 복귀합니다.

`@small-writing-pipeline`으로 전체 워크플로우를 요청하거나 아래 스킬을 개별적으로 사용할 수 있습니다. 현재 스킬과 상태 관리 엔진은 구현되어 있으며, 실제 서브에이전트 자동 호출은 지원되는 호스트와의 연동이 필요합니다. [Pipeline 실행 및 상태 관리](shared/scientific-writing/pipeline/README.md)

### Writing Team Members

| Member | Role | Modes |
| --- | --- | --- |
| [Writing Architect](skills/small-lab-writing-architect/SKILL.md) | 핵심 연구 질문과 문단·문장 논리 설계 | `abstract`, `introduction`, `results`, `discussion`, `results-discussion`, `conclusion`, `manuscript`, `proposal` · 깊이: `compact`, `deep` |
| [Korean Writer](skills/small-lab-korean-scientific-writer/SKILL.md) | 한국어 과학 원고 작성 | Draft |
| [English Translator](skills/small-lab-scientific-english-translator/SKILL.md) | 학술 영어 번역 | Translation |
| [Writing Evaluator](skills/small-lab-writing-evaluator/SKILL.md) | 단계별 산출물 평가 및 수정 지시 | `architecture`, `korean`, `english`, `final` |
| [Manuscript Reviewer](skills/small-lab-manuscript-reviewer/SKILL.md) | 최종 원고 검수 및 교정 (선택) | Review |

| Collaboration & Control | Role | Modes |
| --- | --- | --- |
| [Reference Manager](skills/small-lab-reference-manager/SKILL.md) · Literature Team | 문헌 조사, 독창성 및 근거 검증, 인용 정리 | `survey`, `novelty`, `deep`, `quick`, `audit`, `format` |
| [Writing Pipeline](skills/small-lab-writing-pipeline/SKILL.md) · System | 평가 검증, 단계 진행, 재평가 및 복귀 관리 | Production · 내부 Evaluation Audit |

*Draft, Translation, Review는 기본 작업 유형이며 별도로 정의된 호출 모드는 아닙니다. Pipeline은 팀원이 아닌 협업 관리 시스템입니다.*
