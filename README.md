# Small Lab

## PPT Formatting QA

`skills/ppt-formatting-qa/SKILL.md`는 실제 저장된 PPTX를 독립적으로 검사합니다. 기본 Audit Mode는 원본을 변경하지 않습니다. 명시적으로 요청한 Fix Mode에서는 확인된 속성만 새 파일에 적용하고, 수정 전후의 텍스트·첨자·그림·crop·투명 효과를 비교합니다. PPT 제작 완료 메시지는 검수 증거가 아닙니다.

```text
@smalllab 이 PPT를 ppt-formatting-qa로 검수해줘. 사용자 수정본을 승인된 디자인 기준으로 사용하고, 수정이 필요하면 원본을 보존한 별도 파일로 만들어줘.
```

확정된 문자별 서체는 영문 Arial, 한글 맑은 고딕, 그리스 문자 Times New Roman입니다. 일반 설명 제목 16 pt, 본문 13 pt, 내용 페이지 표기 10.5 pt를 적용하되 승인된 표지와 템플릿의 역할별 차이를 유지합니다. 측정하지 못한 PowerPoint native text bounds, 실제 글꼴 대체, 이미지 내부 글꼴 속성은 NOT VERIFIED로 남깁니다. 실행법과 범위는 [검수 안내](skills/ppt-formatting-qa/README.md)를 확인하세요.

연구 업무를 팀별로 배정하고, 실제 담당자의 결과를 모아 검토·수정하는 가상 연구실입니다.

## 대화에서 실행

이 프로젝트에서 `@smalllab`과 함께 요청하면 총괄자는 먼저 `skills/small-lab-task-dispatcher/SKILL.md`를 읽어 원문·요구사항·업무·담당팀·의존성을 기록합니다. 실제 작업 요청은 별도 전문 에이전트에 배정하고, 결과를 모아 원문과 비교한 뒤 구체적인 수정 사항을 해당 담당자에게 돌려보냅니다. 최대 검토 횟수에 도달하면 남은 문제를 공개합니다.

```text
@smalllab 첨부한 자료로 발표용 PPT를 수정해줘.
```

`Preview`를 명시하면 배정과 전달 프롬프트만 생성하고 실제 작업은 실행하지 않습니다. 태그는 이 프로젝트 지침을 읽는 호스트에서 적용되는 약속이며, 모든 ChatGPT 대화에 자동 등록되는 네이티브 멘션이나 백그라운드 봇은 아닙니다. GitHub의 설정된 프로젝트 스킬만 확인하며 외부 스킬을 임의 검색·설치하지 않습니다.

자세한 진입 명령과 연결 상태는 [실행 안내](shared/smalllab-entry/README.md)를 참고하세요. 태그가 없어도 이 프로젝트에서는 업무 배정부터 시작하며, 간단한 질의에 불필요한 직원을 늘리지 않습니다.

## Writing Architect v3 — 섹션별 직접 호출

`@small-writing-architect introduction deep NM7HQ+와 물 사이 ESPT 논문의 Introduction 논리 구조를 설계해줘.`

섹션 모드: `abstract`, `introduction`, `results`, `discussion`, `results-discussion`, `conclusion`, `manuscript`, `proposal`. `deep`/`compact`는 별도 깊이 옵션이며 생략된 옵션은 요청에 따라 해석합니다. Title/Methods 전용 모드는 제외했습니다. Results는 실제 Figure/데이터 및 비교·불확실성, Discussion은 기작의 근거와 대안, Abstract/Conclusion은 확정된 본문의 일치 여부, manuscript는 전체 주장–근거–Figure 구조, proposal은 검증 가능 목표·실현성과 평가 기준을 중심으로 설계합니다. 신규 런타임 출력은 기존 ArgumentMap에 섹션별 체크 결과를 추가합니다.

Chat에서 이 명령은 호스트가 GitHub의 정확한 최신 ref와 Architect의 SKILL.md, architecture-v2.md, architecture-v3-sections.md 및 공통 규칙을 읽고 해당 역할만 수행하라는 일반 텍스트 약속입니다. ChatGPT에 등록된 네이티브 멘션은 아닙니다. 결과는 과학적 질문·중요성, 대안 논리 비교, 선택된 문단/문장 구조, 필요 근거와 미해결 문제, 작성자 전달 지침입니다. 새 Introduction은 deep, 짧은 수정은 compact가 기본입니다. 실제 원고 작성/다른 직원 호출은 별도 요청이 필요합니다. 독립 직원 실행이나 로컬 저장은 호스트에서 지원될 때만 수행합니다.

[Architect v3 섹션 지침](skills/small-lab-writing-architect/references/architecture-v3-sections.md) · [기존 ArgumentMap 계약](skills/small-lab-writing-architect/references/architecture-v2.md) · 구조 검사: `node --test skills/small-lab-writing-architect/tests/*.test.mjs`

## Reference Manager v2 — 직접 호출

`@small-writing-reference survey Al 박막의 초고속 EELS 온도 측정에 관한 선행연구를 조사해줘.`

모드: survey(연구 현황), deep(주장별 검색·검증), novelty(유사·반박 연구), quick(특정 주장), audit(인용 검수), format(서지 정리). Chat에서 실제 사용 가능한 검색을 수행하고 출처·근거 위치·검색 한계를 표시합니다. 새 Introduction의 권장 절차는 survey → Architect → deep/novelty → Architect 수정 → Writer입니다. 직접 명령은 해당 역할만 수행하며 실제 독립 실행이나 자동 문헌 검색을 보장하지 않습니다.

Reference Manager는 논리적 배정상 문헌팀(4명)으로 이동했고 논문 작성팀은 4명입니다. 기존 직원 ID writing-4와 Windows EXE 좌석 표시는 호환성을 위해 네이티브 마이그레이션 전까지 유지합니다. [Reference v2 계약](skills/small-lab-reference-manager/references/reference-v2.md)

## Korean / English Writer v2 — 직접 호출

`@small-writing-korean draft` / `@small-writing-english draft`는 각각 한국어 초안 작성 및 영어 초안·번역을 수행합니다. 공통 모드: `draft`, `revise`, `compress`, `style`. 모드 생략 시 요청의 의미로 선택합니다. `style`은 실제 예시의 문체 패턴을 근거와 함께 제안하며 사용자 승인 없이는 개인 규칙으로 등록하지 않습니다. 영어는 기존 공통 Style Guide의 명사화, 동사, 시제, 태, 문장 구성 및 정보 흐름 규칙을 그대로 적용합니다. 기존 Pipeline 6단계 draft와 8단계 english는 유지합니다.

[공통 실행 지침](shared/scientific-writing/bilingual-writer-v2.md) · [한국어 전용 규칙](skills/small-lab-korean-scientific-writer/references/korean-writing-v2.md) · [영어 전용 규칙](skills/small-lab-scientific-english-translator/references/english-writing-v2.md) · 모드 테스트: `node --test shared/scientific-writing/writer-modes.test.mjs`

## 실제 협업과 오피스

- `AGENTS.md`: 프로젝트의 업무 분배·실제 위임·검토 원칙
- `skills/small-lab/SKILL.md`: 총괄자
- `skills/small-lab-task-dispatcher/`: 원문 추적과 팀 배정, Preview
- `skills/small-lab/scientific-reading/`: 논문 읽기와 근거 정리
- `skills/small-lab-*-writer/`, `skills/small-lab-writing-architect/`, 번역·검토 관련 스킬: 글쓰기 팀
- `skills/small-lab-reference-manager/`: 문헌팀의 주장별 검색·근거 검증·인용 관리
- `skills/scientific-ppt-builder/`: 사용자 발표 양식과 PPT 제작·검증
- `shared/collaboration/`: 실제 작업자·산출물·검토·수정 기록
- `shared/smalllab-entry/`: 명시적인 대화 진입과 설정된 원격 스킬 확인

Windows 오피스는 `dist/SmallLab.exe`로 실행합니다. 실행 환경과 모델 설정은 [실행 환경 안내](docs/execution-controls.md), ChatGPT 연결은 [Chat 연결 안내](docs/chat-mode.md)를 참고하세요. API 키 결제 백엔드는 사용하지 않습니다. 구성값·연결 대기·실제 추론 성공을 구분하며, 관측된 실제 작업만 직원 상태에 반영합니다.

## PPT 기본 규칙

새 파일은 기본 4:3입니다. 원본 색상과 글꼴을 확인하고, 본문은 검정·13 pt를 기준으로 합니다. 대제목은 Title Case, 소제목은 sentence case를 사용합니다. 그림은 판독 가능한 크기로 배치하고, 개조식과 서술형·페이지별 배치를 내용에 맞춰 선택합니다. 참조는 회색으로 표기하고 저널·권은 이탤릭, 연도는 볼드로 처리합니다. 위·아래첨자는 글자 크기를 따로 줄이지 않고 기본 서식으로 처리합니다. 대본은 명시적인 요청이 있을 때만 작성합니다.

## 검증과 개인정보

`node --test tests/task-dispatcher/dispatcher.test.mjs`로 배정 구조 검사를 실행합니다. 관련 협업·진입·PPT 검사는 각각 해당 `tests/`와 스킬의 `scripts/test_*.py`를 사용합니다. 테스트 통과는 실제 모델 연결·과학적 검증·PowerPoint 네이티브 검사를 대신하지 않습니다.

개인 논문·미출판 초안·참고 PPT 원본·사용자 요청·실행 로그·로그인 정보는 공개 소스에 올리지 않습니다. 실행 자료는 gitignore 대상인 `.small-lab-runs/`에 보관합니다. GitHub에 저장된 스킬과 개인 호스트에 설치된 스킬은 별개입니다.
