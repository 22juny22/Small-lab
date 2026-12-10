# Small Lab 오피스·글쓰기 업데이트

2026-12-05 · Asia/Seoul

## 요청별 반영

|요청|현재 동작|
|---|---|
|idle 의미|일이 없어서 기다리는 상태입니다. 화면 표기는 `대기`로 바꿨습니다. 내부 상태 ID는 기존 파일과 호환하도록 유지합니다.|
|작업지시서 전달|직원 선택 → 현재 업무 입력 → **작업지시서 보내기 / 복사**. 원문·직원·스킬·실행 환경·생성 시간을 비공개 수신함 JSON에 저장하고 호출문을 클립보드에 복사합니다. 상태는 `지시서 전달 대기`입니다. 저장 실패를 전달 성공으로 표시하지 않습니다.|
|실제 실행|글쓰기 직원의 **전문 작업 패널 열기**에서 수신함을 불러오고, 설정된 모델로 요청하거나 복사한 호출문을 Chat/Codex에 붙여넣습니다. 지시서 저장 자체는 AI 실행이나 완료를 의미하지 않습니다. 다른 직원은 복사/내보내기 경로를 사용합니다.|
|공동검토실|3×3 주요 방 배치의 중앙으로 이동했습니다. 계산팀·총괄자실을 재배치하고 기존 좌석25개를 유지했습니다.|
|휴게실|하단에 휴게실과 소파를 추가했습니다. 위치/행동에서 `휴식`을 선택하면 해당 직원이 휴게실로 이동합니다.|
|다크서클|직원별 실제 기록된 하루 API 토큰이 기본50,000 이상이면 눈 밑 장식을 표시합니다. 시간·성과·건강 판정이 아닙니다. config/office-settings.json에서 기준을 바꿀 수 있으며 다음 사용량 요약 저장부터 반영됩니다. 미관측 사용량은 추정하지 않습니다.|
|우측 상단 토큰|계정 전체 한도와 이 프로그램에서 관측한 오늘의 API 토큰을 구분합니다. 계정 조회 도구가 실패해 전체 한도는 `조회 불가`입니다. 현재 실제 API 기록도 없으므로 `기록 없음`입니다. Chat/Codex에 수동으로 붙여넣은 대화 전체 사용량은 수집하지 못합니다.|
|글쓰기 직원|Architect / Korean Writer / English Translator / Manuscript Reviewer / Reference Manager의 다섯 독립 스킬을 만들고 기존 작성팀5개 좌석에 연결했습니다. 기존 총괄자·Reader·Scheduler·Recorder 상태를 보존해 현재9명이 배치되어 있습니다.|

## 실행

프로젝트 루트의 **SmallLab.exe**를 실행합니다. 선택한 글쓰기 직원의 작업 패널은 다음 명령으로도 열 수 있습니다.

```powershell
powershell -ExecutionPolicy Bypass -File scripts/start-workers.ps1 -Worker reviewer
```

패널 URL은 `http://127.0.0.1:4318/writing#reviewer`입니다. 모델이 없으면 미연결 상태를 명시하고 Codex 호출문 복사·결과 가져오기 경로를 제공합니다. 실제 모델 요청에는 로컬 실행 환경의 OPENAI_API_KEY 및 SMALL_LAB_WRITING_MODEL 또는 SMALL_LAB_WORKER_MODEL이 필요합니다. 계정 비밀번호나 API 키를 채팅/공개 파일에 적지 않습니다. 실제 모델 요청 테스트는 이번 환경에서 수행하지 않았습니다.

Codex 직접 호출 예:

```text
skills/small-lab-manuscript-reviewer/SKILL.md와 references를 읽고 아래 원고를 검토해줘.
수정 가능한 부분은 반영한 전체 원고부터 보여주고, 중요한 수정 이유와 미확인 과학적 사항만 뒤에 정리해줘.
[원고]
```

공유 작업공간/CLI 상세 사용법은 shared/scientific-writing/README.md에 있습니다. 단문 수정은 원고 등록 없이 수행할 수 있습니다. 저장 시 원고 ID와 버전을 사용하며 충돌하는 오래된 편집을 거부합니다. 구조 설계와 레퍼런스 결과는 본문을 덮어쓰지 않고 별도 기록으로 저장합니다. 본문 textarea의 간단한 저장은 전체 이전 문단에 대한 보수적인 계보를 붙입니다. 정확한 문단 분할·병합 관계는 CLI에서 지정합니다.

## 글쓰기 규칙 및 연결

첨부 지침의 공통 쓰기 규칙 전체를 style-guide.md에 보존했습니다. 문장별 Original/Revised/Reason 반복 대신 완성 본문을 먼저 반환합니다. Reviewer는 허용된 교정을 실제로 적용한 전체 본문을 제공합니다. 과학적 결론·수치·기작에 필요한 근거가 없으면 임의로 확정하지 않습니다. 반환한 수정문과 실제 DB에 저장되어 해결된 이슈는 구분합니다.

ArgumentMap, EvidenceLedger, Terminology, 출처별 Writing Profile, Citation Library, 변경 이력을 같은 저장소에서 유지합니다. 기존 Recorder의 experiment_id/run_id를 검증해 연결하며, Reader의 정규화된 근거 JSON을 가져올 수 있습니다. 임의 Reader HTML을 자동 파싱하는 연결은 아닙니다. Dispatcher에는 필요한 작성 역할만 선별하도록 연결했으며 Preview에서는 실행하지 않습니다. 팀장 검수 에이전트는 만들지 않았습니다.

출처별 채택·제외와 라이선스는 shared/scientific-writing/source-analysis.md에 기록했습니다. 외부 스킬 원문/코드를 통째로 복사하지 않았습니다. 요청된 paper-miner 경로는404였으며 사용했다고 주장하지 않았습니다. 명시 라이선스를 찾지 못한 Academic Manuscript 저장소는 개념 비교에만 활용했습니다.

## 미출판 원고

로컬에 파일을 저장하는 행위가 GitHub 업로드를 일으키지는 않습니다. 일반적인 원고 읽기·작성·수정·버전 저장에 추가 승인을 요구하지 않습니다. 실제 원고·실험 자료·첨부·개인 프로필은 공개 스킬 코드에서 분리한 비공개 런타임 저장소에 둡니다. 자동 공개 업로드는 구현하지 않았고 .small-lab-runs/와 .env 등을 제외했습니다. 이 제외 설정은 실수 방지이며 누군가 파일을 강제로 공개하는 것까지 차단하는 보안 장치는 아닙니다.

파일이 로컬에 있어도 ChatGPT/Codex/API 추론은 클라우드 전송과 별개 문제입니다. 개인 계정의 학습 설정은 ChatGPT/Codex에 적용되며 [공식 데이터 사용 안내](https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance)를 확인할 수 있습니다. API의 store:false는 on-device 처리나 모든 로그 무보존을 뜻하지 않습니다. [공식 API 데이터 정책](https://developers.openai.com/api/docs/guides/your-data)을 구분해 적용합니다.

## 검증 결과

|검증|관측 결과|
|---|---|
|기존 Workers + 신규 Workspace/DOI/토큰 + Writing UI handler|79개 통과. 실제 함수/HTTP handler를 실행했습니다. 외부 모델 전송은 mock 테스트로 분리했습니다.|
|Dispatcher 핵심·registry 회귀|21개 통과.|
|Dispatcher 전체24개|23개 통과, loopback 실제 접속1개 실패: connect EACCES. 실패를 성공이나 skip으로 바꾸지 않았습니다.|
|WinForms 빌드·self-test|통과.25개 좌석, 기존 기본 배치2명, 현재 상태와 별도의 테스트 상태, 저장·Unicode·드롭다운 내부 값·5역할 연결·중앙 방/휴게실 확인. 루트 및 dist EXE 갱신.|
|실제 현재 상태 스냅샷|.small-lab-runs/office/office-updated.png 생성. 총9명 배치.|
|직접 스킬 적용|합성48건: Architect7/Korean7/Translator12/Reviewer11/Reference10/선택 pipeline1. 기대값과 실제 출력을 별도 파일로 보존. 동 모델 자기평가로 실제 논문 정확도나 인간 평가 점수를 주장하지 않습니다.|
|실패 개선|K01에서 불필요한 후속 분석계획을 덧붙인 실패 보존. 요청 없는 후속업무 금지, 레퍼런스 구조화 출력 예외, 짧은 수정의 등록 면제, 반환문 교정과 DB 해결 구분을 반영. 새 입력4건 재시험은 해당 좁은 기준 충족. 같은 agent 문맥의 재시험이며 독립 blind 평가가 아닙니다.|
|스킬 파일 구조|5개 로컬 구조·참조·공통문서 일치·메타데이터 검사 통과. 공식 quick_validate는 PyYAML 모듈 부재로 실행 실패. 대체 구조 검사 통과를 공식 검증 통과로 표현하지 않습니다.|
|실제 서버|Node loopback 서버의 listen 로그를 관측했습니다. 이 실행 환경의 소켓 접근 제한으로 HTTP GET 연결 확인은 EACCES였습니다. handler 검사는 실제 TCP/브라우저 검사를 대체하지 않습니다.|
|개인 스킬 목록 설치|프로젝트 내부 파일은 생성·연결했습니다. 개인 스킬 저장소 연결은 DNS 실패로 완료하지 못했으므로 ChatGPT 전체 스킬 목록에 설치됐다고 주장하지 않습니다.|

실제 학술지 규정, 논문 본문/Supporting Information 지지 여부와 실제 모델 연결은 검증되지 않았습니다. Reference 모듈은 Crossref DOI metadata, 안정적 ID/중복 제거/최종 인용 순서/BibTeX·RIS·CSL JSON을 구현했습니다. OpenAlex/Semantic Scholar adapter, Word/Zotero 필드 수정/완전 호환, 자동 저널 규정 수집, 실제 팀장 검수는 미구현입니다. 이런 상태를 자동 통과시키지 않습니다.

## 주요 생성·수정 경로

- app/SmallLab.cs, SmallLab.exe, dist/SmallLab.exe: 상태 한글화·작업지시서·방 배치·피로 장식·실측 토큰 표시·5명 연결.
- config/worker-registry.json, config/team-registry.json, config/office-settings.json: 기존 팀을 유지한 역할/스킬/표시 설정.
- skills/small-lab-writing-architect/, small-lab-korean-scientific-writer/, small-lab-scientific-english-translator/, small-lab-manuscript-reviewer/, small-lab-reference-manager/: 각 SKILL.md, UI metadata, 공통 가이드·계약·출처·실행 참조.
- skills/small-lab/SKILL.md 및 skills/small-lab-task-dispatcher/SKILL.md: 기존 총괄자에 작성팀 연결. 기존 전문 Reader 파일은 변경하지 않았습니다.
- shared/scientific-writing/: workspace/model/CLI/references, 계약·가이드·schema·profiles·README·출처, evals 기대/실제/평가 파일.
- shared/office/usage.mjs: 실제 응답별 토큰 기록, 중복 방지, KST 일별/직원별 합계.
- shared/workers/model.mjs, store.mjs, ui/server.mjs, ui/writing.html, ui/writing.js: 기존 작업 패널/저장소와 연결. 환경변수나 기존 AppData DB가 있으면 유지하고 신규 기본 데이터는 프로젝트 비공개 폴더 사용.
- scripts/start-workers.ps1, scripts/update-office.ps1:5역할 패널 및 새 상태/휴식 지원.
- tests/writing.test.mjs, tests/writing-ui.test.mjs: 신규23개 자동 검증.
- .small-lab-runs/: 실제 원문과 현 상태 백업, 스냅샷, 검사/재시험 기록. 공개 대상에서 제외.
