# 설계 출처와 선택

2026-12-05 실제 원문을 조회한 설계 원칙만 사용했습니다. 원본 코드·프롬프트를 병합하거나 재배포하지 않았습니다. 사용자 지시가 참조 스킬의 승인·파일 형식 규칙보다 우선합니다.

| 출처 | 확인 | 라이선스 | 도입·제외 |
| --- | --- | --- | --- |
| [Anthropic Daily Briefing](https://github.com/anthropics/knowledge-work-plugins/blob/main/sales/skills/daily-briefing/SKILL.md) | 본문 확인 | Apache-2.0 | 우선순위 보고, 소스 실패·미조회 구분; CRM 기능 제외 |
| [Anthropic Task Management](https://github.com/anthropics/knowledge-work-plugins/blob/main/productivity/skills/task-management/SKILL.md) | 본문 확인 | Apache-2.0 | 지속 업무·완료·대기와 대시보드; TASKS.md 강제 및 Done 삭제 제외 |
| [Anthropic Start](https://github.com/anthropics/knowledge-work-plugins/blob/main/productivity/skills/start/SKILL.md) | 본문 확인 | Apache-2.0 | 기존 구조를 먼저 읽고 없는 부분만 초기화; 타 플랫폼 메모리 체계 제외 |
| [Anthropic Update](https://github.com/anthropics/knowledge-work-plugins/blob/main/productivity/skills/update/SKILL.md) | 본문 확인 | Apache-2.0 | 기존 업무와 신규 소스 비교·사용자 정정; 광범위 자동 수집 제외 |
| [Hermes Document to Action Items](https://github.com/NousResearch/hermes-agent/blob/main/skills/productivity/document-to-action-items/SKILL.md) | 본문 확인 | MIT | 원문 근거·담당자·기한·불확실성; 문서 지시 실행 제외 |
| [Builder Automations](https://github.com/BuilderIO/agent-native/blob/main/.agents/skills/automations/SKILL.md) | 본문 확인 | MIT | 수동·예약 트리거 분리, 실행 상태·실패; 플랫폼 의존 실행기 제외 |
| [Kitchin ELN](https://github.com/jkitchin/skillz/blob/main/skills/research/eln/SKILL.md) | 미확인/접근 실패 | 미확인 | 이동 응답으로 실제 파일 확인 불가. 구현을 도입했다고 주장하지 않음 |
| [Lab Notes](https://github.com/eins78/agent-skills/blob/main/skills/lab-notes/SKILL.md) | 본문 확인 | MIT | 누적 로그·유연한 실험 기록; 강제 단계·자동 실험 실행 제외 |
| [Lab Notes Template](https://github.com/eins78/agent-skills/blob/main/skills/lab-notes/templates/log.md) | 본문 확인 | MIT | 실험 메타데이터·관찰·결과 분리; 원본 템플릿 복사 제외 |
| [Research Experiment](https://github.com/v0lka/skills/blob/main/engineering/research-experiment/SKILL.md) | 본문 확인 | MIT | 가설·실제 결과·재현 자료·미결 결과 분리; 연구 계산 실행 제외 |
| [Research Notebook](https://github.com/osteele/research-notebook/blob/main/skills/research-lab-notebook/SKILL.md) | 본문 확인 | MIT | 실험-주장 근거, 수정 전 값과 provenance; 계산 백엔드 운영·기관 인증 제외 |
| [Research Notebook Schema](https://github.com/osteele/research-notebook/blob/main/skills/research-lab-notebook/references/notebook-schema.json) | 본문 확인 | MIT | 기록 유형 및 참조 계약; 원본 데이터 구조 교체 제외 |
| [Real Scientist Lab Notebook](https://github.com/HiteSit/real-scientist-skills/blob/main/skills/science/lab-notebook/SKILL.md) | 본문 확인 | MIT | 고유 실험·미완료 상태·과학적 판정 분리; 원본 폴더 이동·프로모션 제외 |
| [Bioinformatics Lab Notebook](https://github.com/dakesan/bioinformatics-research-plugins/blob/main/README.md) | 미확인/접근 실패 | 미확인 | 404로 저장소/스킬 확인 불가. 기능 도입으로 계산하지 않음 |

## 관련 공식 지침과 문서

- [NCI Guide for Keeping Laboratory Records](https://techtransfer.cancer.gov/investigators/inventions/guide-lab-records): 날짜·목적·첨부 자료·정정 전 기록 보존을 참고했습니다.
- [NIH Intramural ELN Policy](https://oir.nih.gov/sourcebook/intramural-program-oversight/electronic-lab-notebooks/intramural-electronic-lab-notebook-policy): 전자 연구기록의 책임·보존 맥락을 참고했습니다. NIH 공식 요건 충족이나 인증을 주장하지 않습니다.
- [Notion data source query](https://developers.notion.com/reference/query-a-data-source), [append block children](https://developers.notion.com/reference/patch-block-children): 실제 속성 조회·기존 페이지 검색·추가 기록·재조회 검증에 사용했습니다. 현재 공식 예제 버전은 2026-12-01이며 실제 기존 연결 버전을 확인한 뒤 적용해야 합니다.
- 현재 제공된 visualize 지침을 읽었습니다. 네이티브 체크박스·접근 가능한 상태 표시 원칙을 사용하고, 서버 저장이 필요한 업무 도구에는 로컬 조각용 시각화 저장을 대체 적용하지 않았습니다.

## 기존 기능의 확인 범위

Small Lab 기존 GUI·Dispatcher·팀 설정을 읽고 유지했습니다. 지정된 기존 자동화 경로는 이 호스트에서 존재하지 않았으므로 Dooray 스크립트·상태·DPAPI·Notion Calendar 실제 매핑은 확인하지 못했습니다. 원본 경로 호출을 위한 사전 점검·백업·어댑터 계약을 준비했으며 실제 자동화 이관이나 성공 수집을 주장하지 않습니다.

