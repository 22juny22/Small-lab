# small-lab-research-recorder

프로젝트 폴더의 Codex에서 `skills/small-lab-research-recorder/SKILL.md`를 읽고 업무를 지시할 수 있습니다. 개인 스킬 목록 설치와 프로젝트 경로 호출은 별개이며 현재 개인 설치는 완료되지 않았습니다.

실행: `powershell -File scripts/start-workers.ps1 -Worker recorder`

구조화 이벤트 적용: `node shared/workers/cli.mjs apply --input events.json`. 상태 보고: `node shared/workers/cli.mjs report`. 연구노트: `node shared/workers/cli.mjs notebook --experiment ID`. 모델이 없으면 Codex에서 자연어를 해석해 source/events JSON을 작성합니다. UI는 실제 모델이 없다는 사실을 표시하며 원문을 보존합니다.

개인 상태는 기본적으로 LOCALAPPDATA/SmallLab/workers의 SQLite에 보존합니다. 테스트 시 --state-dir를 지정할 수 있습니다. 공개 설정에는 비밀정보를 넣지 않습니다. 기존 자동화는 이관 승인 전 변경하지 않습니다. 기존 호스트/Notion Calendar/메일 실연결/이미지 업로드/생산 예약 실행은 미검증입니다.

상세 구현·검증·이관 제한은 docs/workers-implementation.md를 확인하세요.
