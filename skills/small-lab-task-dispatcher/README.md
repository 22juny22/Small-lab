# Small Lab Task Dispatcher

자유롭게 작성한 연구 지시를 요구사항·업무·팀별 프롬프트로 변환하는 Preview 전용 스킬입니다. 기존 Small Lab의 7개 팀과 직원 구성을 우선 사용합니다. 이 프로젝트는 실험 기록과 데이터 분석이 같은 `experiment` 팀에 속하며, 두 업무의 산출물은 별도로 구분합니다. 팀 구성은 프로젝트의 `config/team-registry.json`에서 변경합니다.

## Codex에서 사용

프로젝트를 연 Codex에 다음과 같이 입력합니다. 개인 스킬 설치가 없어도 경로를 지정해 사용할 수 있습니다.

```text
skills/small-lab-task-dispatcher/SKILL.md를 읽고 Preview Mode로 아래 지시를 배정해줘.
config/team-registry.json을 사용하고, 원문·요구사항·업무·의존성과 팀별 프롬프트를
새 dispatch-runs/ 폴더에 JSON과 Markdown으로 저장해줘. 배정한 업무는 실행하지 마.

[여기에 업무 지시 입력]
```

총괄자의 기존 설정에는 이 스킬 경로가 연결되어 있습니다. 향후 모델 호출부에서 이 스킬과 참조 계약을 instructions로 제공하고, 반환된 계획을 `buildPreview`에 전달하면 됩니다. 팀별 `generated_team_prompt`는 검토 대상 텍스트이며 실행 큐에 자동 전달하지 않습니다.

## Preview 실행

Small Lab 작업 폴더에서 실행합니다.

```powershell
powershell -File scripts/start-dispatcher-preview.ps1
```

또는 서버를 직접 실행한 뒤 `http://127.0.0.1:4317`을 엽니다.

```powershell
node skills/small-lab-task-dispatcher/preview/server.mjs --root . --port 4317
```

자유 입력, 분석 버튼, 팀별 개수, 요구사항 대응, 원문과 프롬프트 나란히 보기, 복사, JSON 저장·가져오기를 제공합니다. 사용하지 않는 팀은 미배정 0건으로 표시합니다.

실제 분석 버튼에는 서버 프로세스 환경의 `OPENAI_API_KEY`와 `SMALL_LAB_DISPATCH_MODEL`이 필요합니다. 모델 ID는 사용 가능한 값을 직접 설정합니다. 키는 브라우저나 결과 JSON으로 전달하지 않습니다. 연결 설정이 없으면 분석 버튼을 비활성화하고 Codex 호출문 복사와 JSON 가져오기를 제공합니다. 가져온 결과는 모델 실행 여부 미검증으로 표시합니다. 예시 결과로 분석 성공을 대신하지 않습니다.

## 계획 검사와 출력

```powershell
node skills/small-lab-task-dispatcher/scripts/dispatch.mjs validate --plan dispatch-runs/my-plan.json
node skills/small-lab-task-dispatcher/scripts/dispatch.mjs build --plan dispatch-runs/my-plan.json --out dispatch-runs/new-preview
node --test tests/task-dispatcher/*.test.mjs
```

`init`은 원문을 보존한 미완성 틀만 생성합니다. 자연어 해석은 스킬을 읽은 모델이 수행합니다. `validate`와 `build`는 구조 검사·프롬프트 렌더링이며 의미 정확성을 보증하지 않습니다. 기존 출력 폴더를 덮어쓰지 않습니다.

## 파일 안내

- `SKILL.md`: 핵심 실행 규칙
- `references/`: 추출·라우팅·프롬프트 계약, 출처/라이선스, 향후 검수 구조
- `assets/fallback-team-registry.json`: 기존 팀 설정이 없는 프로젝트용 6개 팀
- `schemas/dispatch-plan.schema.json`: 모델이 작성하는 입력 계획 스키마
- `schemas/dispatch-result.schema.json`: 팀별 프롬프트·추적성·검사 결과를 포함한 완성 출력 스키마
- `scripts/`: 원문 보존, 구조 검증, 프롬프트 생성
- `preview/`: 선택적 실제 모델 API 연결을 갖춘 로컬 UI
- `evals/`: 15개 기대 사례, 기록된 결과와 평가 한계, 새 문맥 평가 보고서

현재 제외된 기능은 실제 직원·팀장 실행, 연구 업무 수행, 스킬 검색·설치, 팀 생성, 자동 재작업입니다. 개인 스킬 목록에 설치하는 절차와 프로젝트에서 경로로 사용하는 절차는 별개입니다.
