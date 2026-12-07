# 별도 문맥 스킬 적용 평가

15개 원문만 전달한 별도 문맥에서 스킬을 적용했습니다. 기대 결과와 이전 출력은 생성자에게 제공하지 않았습니다. 수정 전·후 각 15개 결과를 보존했습니다. 실제 직원·연구 업무는 실행하지 않았으며 Preview API 실시간 호출 테스트와는 별개입니다.

| 지표 | 수정 전 | 수정 후 |
| --- | --- | --- |
| RequirementRecall | 100% (45/45) | 100% (45/45) |
| RequirementClassification | 82.22% (37/45) | 97.78% (44/45) |
| RoutingAccuracy | 100% (25/25) | 100% (25/25) |
| ConstraintPreservation | 45.45% (5/11) | 100% (11/11) |
| ProhibitionPreservation | 87.5% (7/8) | 100% (8/8) |
| DuplicateAssignmentRate | 0% (0/25) | 0% (0/25) |
| UnsupportedTaskRate | 0% (0/25) | 0% (0/25) |
| DependencyAccuracy | 100% (8/8) | 100% (8/8) |
| PromptCompleteness | 100% (23/23) | 100% (23/23) |

## 판정 기준과 한계

Requirement Recall은 기대 구절이 원문 근거와 배정에 남았는지 검사합니다. 분류 정확도는 별도 행이며 Task/Deliverable은 요청 산출물 표현에 따라 동등하게 취급합니다. Constraint와 Prohibition은 서로 대체하지 않습니다. Routing은 총괄자가 실제 업무 제목·목적·산출물을 읽고 기록한 대응표를 사용하며 배열 순서를 정답으로 간주하지 않습니다. 중복·근거 없는 업무·프롬프트 이해 가능성은 총괄자의 의미 검토와 형식 검사를 결합했습니다. 인간 독립 검수나 일반화 성능 보증은 아닙니다.

## 발견한 실패와 반영한 개선

수정 전에는 분량·프로그램 조건이 업무 설명 안에만 들어가 별도 Constraint로 추출되지 않았고, 직접 지정한 디자인을 Preference로, 분량 제외 금지를 Constraint로 분류했습니다. SKILL.md에 독립적으로 검증 가능한 조건의 별도 추출, 명령형 디자인 조건의 강제성, 금지 표현의 우선 분류, 변경된 수량의 활성 Constraint 보존을 명시했습니다. 동일 문장이 여러 요구 유형을 지원할 수 있습니다. 원문은 변경하지 않았습니다.

### 수정 전 미충족 항목

- E01: Constraint / 하나만 — 내용 보존, 분류 미충족
- E02: Constraint / Origin으로 — 내용 보존, 분류 미충족
- E03: Constraint / 한국어 두 문단만 — 내용 보존, 분류 미충족
- E03: Context / 515 nm였고 반복률 60 kHz — 내용 보존, 분류 미충족
- E08: Constraint / 슬라이드만 파란색으로 해줘. — 내용 보존, 분류 미충족
- E12: Constraint / 제목 포함 4장 — 내용 보존, 분류 미충족
- E12: Prohibition / 그 참고문헌 장은 4장에 포함하지 마. — 내용 보존, 분류 미충족
- E13: Constraint / 제목 포함 4장으로 해줘. — 내용 보존, 분류 미충족

### 수정 후 미충족 항목

- E03: Context / 515 nm였고 반복률 60 kHz — 내용 보존, 분류 미충족

## 재현

`node skills/small-lab-task-dispatcher/evals/evaluate-forward.mjs`는 저장된 실제 결과를 다시 채점합니다. 새 모델 호출이 아닙니다. 입력만 분리해 새 문맥에서 SKILL.md를 적용하고 forward-retest.json을 새 결과로 교체한 뒤 채점하면 새 평가가 됩니다.

## 구현 검증 상태

구조·CLI·팀 설정 테스트 21개와 모델 어댑터의 미연결/mock 테스트 2개가 통과했습니다. Preview 실제 HTTP 왕복 테스트 1개는 로컬 연결 EACCES로 완료하지 못했습니다. API 키와 모델 설정이 없어 실제 Responses API 호출 및 브라우저 실시간 생성은 미검증입니다. 개인 스킬 설치·저장은 지정 경로 쓰기 실패 및 대체 저장소 호스트 이름 확인 실패로 완료하지 못했습니다. 프로젝트 내 경로 호출은 사용할 수 있습니다. skill-creator quick_validate 실행 완료로 표시하지 않습니다.
