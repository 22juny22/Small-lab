# Small Lab Scheduler · Research Recorder 구현 결과

2026-12-05. 첨부의 두 스킬 개발 지시를 기준으로 프로젝트 파일과 실제 로컬 실행 코드를 구현했습니다. 개인 스킬 목록 설치 및 기존 자동화 이관은 별개이며 완료하지 못했습니다.

## 생성·변경한 구성

| 경로 | 내용 |
| --- | --- |
| skills/small-lab-scheduler/ | SKILL.md, 에이전트 메타데이터, 메일/업무/Notion/보고/주간 기록 참조, 실행 진입점 |
| skills/small-lab-research-recorder/ | SKILL.md, 메타데이터, 세션/Run/정정/데이터/PPT/Notion 참조, 6개 분야 템플릿, PPT 추출기 |
| shared/workers/ | SQLite 저장, 이벤트 처리, 모델 어댑터, 슬롯·보고·주간 보관, 기존 호스트 점검·백업, Notion 노트·일정 어댑터, CLI |
| shared/workers/ui/ | 직원별 로컬 업무 화면, 자유 입력, 제안 확인, 체크리스트 저장, 조건 비교·원문·이력·전체 노트·동기화 상태 |
| shared/schemas/, shared/interfaces/ | 이벤트·상태 스키마, 직원 간 전달 계약 |
| config/team-registry.json | 기존 operations/experiment 팀에 두 스킬 경로 추가 |
| config/worker-registry.json | 실제 기존 좌석 Scheduler operations-2 / Recorder experiment-0 연결 |
| config/worker-integrations.example.json | 비밀정보·개인 데이터 없는 연결 예시, 예약 비활성 |
| app/SmallLab.cs | 두 역할 선택 시 전문 패널 열기, 작업 내보내기에 실제 스킬 경로 포함. 기존 좌석·직원 설정 유지 |
| scripts/start-workers.ps1 | 로컬 패널 실행. 메일 수집이나 정기 자동화를 시작하지 않음 |
| tests/workers/ | 핵심·API 처리·일정 동기화·PPT 자료 보존 검증 |

기존 SmallLab.exe와 dist/SmallLab.exe를 새 소스로 빌드했습니다. 기존 7개 팀·25석·기본 활성 직원 2명·저장 파일 형식을 유지했습니다. 실제 사용자 오피스 상태를 초기화하지 않았습니다.

## 실행

Small Lab 폴더에서 실행합니다.

```powershell
powershell -ExecutionPolicy Bypass -File scripts/start-workers.ps1 -Worker scheduler
powershell -ExecutionPolicy Bypass -File scripts/start-workers.ps1 -Worker recorder
```

또는 기존 오피스에서 Scheduler/Recorder 좌석을 선택합니다. 두 직원은 총괄자를 거치지 않고 독립적으로 사용할 수 있습니다. 역할 등록은 기존 좌석을 재사용하며 직원을 새 팀에 복제하지 않습니다.

Codex 직접 사용:

```text
skills/small-lab-research-recorder/SKILL.md와 shared/workers/event-contract.md를 읽고 아래 실험 기록을 정리해줘.
원문을 보존하고 실제 조건 변경·정정·계획을 구분해서 로컬 저장해줘.
프로젝트나 실험이 불명확하면 원문을 미확인 기록으로 남겨줘.
[실험 기록]
```

Scheduler는 스킬 경로를 small-lab-scheduler로 바꿉니다. 직접 해석한 모델/에이전트가 source/events JSON을 만든 뒤 CLI에 적용합니다. 키워드 분리기로 분석을 흉내내지 않습니다.

```powershell
node shared/workers/cli.mjs apply --input events.json
node shared/workers/cli.mjs report
node shared/workers/cli.mjs notebook --experiment EXP-ID
node shared/workers/cli.mjs inspect-legacy --root 실제기존작업폴더
node shared/workers/cli.mjs dry-run
```

자연어 해석 버튼은 서버 환경에 OPENAI_API_KEY와 SMALL_LAB_WORKER_MODEL이 있을 때만 활성화됩니다. 현재 환경에는 설정이 없어 실시간 모델 호출을 검증하지 못했습니다. 미연결 상태에서는 이를 표시하고 원문을 미확인 기록으로 보존하며 Codex 호출문 복사와 이벤트 JSON 가져오기를 제공합니다. 가져온 JSON을 실제 모델 실행 결과로 인증하지 않습니다.

## 상태·원문·완료·동기화

상태는 기본 LOCALAPPDATA/SmallLab/workers의 SQLite WAL에 보존합니다. 테스트·개발은 --state-dir 또는 SMALL_LAB_DATA_DIR로 격리합니다. immutable sources, 배치 원자 적용, 변경 전후 journal, 반복 이벤트 식별, 실행 슬롯 lease를 사용합니다. 기존 JSON 상태 파일을 임의로 변환하거나 덮어쓰지 않습니다.

실제 조건 변화는 새 Run, 잘못 말한 값은 정정 이력, 내일 계획은 planned로 기록합니다. 관찰·사용자 해석·AI 가설을 분리합니다. 독립 문맥의 합성 실험 기록에서 20→18.5 mW 정정, 별도 15 mW Run, 미확정 10 mW 계획, 고리 관찰과 사용자 해석의 분리를 확인했습니다. 실험 날짜를 추가로 확인한 뒤 세션을 생성했고, 미확인 상태의 원문도 보존했습니다. 이 검증은 실제 연구 실험이나 외부 모델 API 검증이 아닙니다.

Scheduler의 연구 완료 확인은 영구 completion_event_id와 Recorder 전달 요청을 함께 저장합니다. 실험 연결이 없으면 미확인 전달 상태로 남깁니다. 실험이 연결되면 해당 날짜의 기록과 승인된 동기화 요청을 생성합니다. 동기화 실패는 연구 완료를 취소하지 않습니다. 실험 세션 종료는 프로젝트 전체 완료가 아닙니다.

동기화는 실제 속성·옵션을 확인한 별도 비공개 설정이 있어야 실행할 수 있습니다. 노트북은 기존 날짜+프로젝트 페이지를 찾아 추가하며, 사용자 블록을 덮어쓰지 않습니다. 요청 당시 내용/마커를 고정 보존하고 쓰기 후 검증 실패는 needs_reconciliation으로 유지합니다. 일정은 기본값과 현재 원격 사용자 수정과 로컬 변경을 비교하며 충돌은 자동 덮어쓰기하지 않습니다. 사전 확인되지 않은 필드·옵션은 생성하지 않습니다. 두 어댑터 모두 실제 Notion 연결은 미검증입니다.

## 기존 자동화 재사용·이관 상태

첨부에 지정된 기존 자동화 폴더는 이 실행 호스트에서 존재하지 않았습니다. 따라서 그 AGENTS.md, Dooray 수집기 매개변수, DPAPI 사용자, 기존 상태·완료 이력, Notion Calendar 실제 데이터 소스·옵션, 연구 대화 조회 실행기, 이미지 업로드 흐름은 확인하지 못했습니다. 확인했다고 주장하지 않습니다.

기존 기능을 재구현했다고 가정하지 않고 알려진 파일의 읽기 점검·해시·별도 검증 백업과 원본 경로 호출을 위한 계약을 준비했습니다. 불명확한 Dooray 수집기는 실행을 거부합니다. 비밀정보를 읽거나 토큰을 다시 요구하지 않았습니다. 기존 개인 경로·노트 데이터 소스 식별자·사용자 정정 참고 기록은 공개 설정이 아닌 gitignored 비공개 migration reference에 보존했습니다. 실제 기존 상태의 수집·마이그레이션은 아직 하지 않았습니다.

기존 정기 자동화를 삭제·중단·중복 생성하거나 보고 위치를 변경하지 않았습니다. 승인 전 자동화를 이관하지 않는 조건을 유지했습니다. 이관 준비는 **로컬 구현·격리 검증 완료 / 기존 호스트 검증 및 연결·비교·복구 검증 대기**입니다. 현재 상태는 이관 승인 요청을 할 수 있을 만큼 실서비스 검증이 끝난 상태가 아닙니다.

## 예약·복구

평일 09:00/13:00 Asia/Seoul 슬롯을 계산하고 금요일 13:00을 주간 보관 시점으로 구분합니다. 같은 슬롯은 lease와 성공 기록으로 중복 실행을 막습니다. 누락된 슬롯 목록을 시간순으로 계산하며 누락된 금요일부터 보관해야 합니다. 파일 보관과 해시 확인 후에만 주간 완료 화면에서 해당 완료 ID를 제외합니다. 영구 완료·실험·노트·매핑·재시도는 삭제하지 않습니다. 이전 초기화 기준과 이력은 기존 호스트를 확인한 뒤 보존해 통합해야 합니다.

생산 예약 작업은 설치하지 않았습니다. PC 종료 상태에서 로컬 코드는 실행되지 않으며 절전 복귀·기존 실행기와의 중복 방지는 실제 환경 검증이 남아 있습니다. Windows Update 점검은 전달받은 상태 읽기·알림 항목 처리뿐이며 레지스트리/설정 변경은 수행하지 않았습니다.

## 테스트와 발견한 실패

- Node 핵심 43개, API 처리 7개, Calendar 비교·동기화 mock 6개: 통과.
- Python PPT 선택 자료·원본 바이트 보존 2개: 통과. 실제 사용자 PPT, 차트 렌더링 및 시각적인 축 보존은 미검증.
- 기존 Dispatcher 구조·CLI·Registry 회귀 21개: 통과.
- WinForms 빌드·기존 자기검사·두 역할의 실제 좌석/스킬/패널 연결 검사: 통과.
- API 테스트는 실제 HTTP 핸들러를 소켓 없이 호출했습니다. 브라우저 왕복·실시간 자연어 API·Dooray/Notion 실연결을 통과했다고 주장하지 않습니다.
- skill-creator 초기화 도구는 실제 실행했습니다. bundled quick_validate는 PyYAML 누락으로 실행 실패했으며 통과로 기록하지 않습니다. 개인 스킬 설치·저장도 지정 경로 쓰기와 대체 원격 접근 실패로 완료하지 못했습니다.

별도 검토에서 좌석 ID 오프셋, 반복 기록에 의한 정정값 덮어쓰기, 다른 프로젝트 실험 연결, 정정 후 이전 정규화 값 잔존, 쓰기 검증 실패 후 중복 재시도를 발견했습니다. 모두 수정하고 해당 회귀 사례를 추가했습니다. 재검토에서 지정한 수정 범위의 추가 오류는 보고되지 않았습니다. CLI 도움말의 불필요한 기본 상태 생성도 수정했습니다. 미확인 기록의 ID·구조화 제안 보존과 해소 연산도 추가했습니다.

## 남은 구현·검증

실제 기존 호스트·인증·상태에 맞춘 Dooray 원본 호출 및 상태 마이그레이션, 기존 예약 실행기/연구 대화 조회 연결, 실서비스 Notion Calendar·연구노트·이미지 업로드 검증, 실제 미팅 PPT의 날짜/프로젝트 분류와 축·범례 시각 검증이 남았습니다. 노트/일정 REST 어댑터는 제공하지만 실제 기존 연결 방식과 동일하다고 가정하지 않습니다. 자동화 이관 전 이 항목들을 해결해야 합니다.

각 참고 스킬의 실제 확인 여부·라이선스·선택한 원리는 두 스킬의 references/source-analysis.md에 기록했습니다. NIH 공식 기록 요건 충족이나 인증을 주장하지 않습니다.
