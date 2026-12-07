# Source analysis

검토일: 2026-12-05 (Asia/Seoul). 사용자가 지정한 실제 GitHub 파일과 관련 자료를 읽고 원리만 선별했습니다. 외부 스킬을 설치하거나 통째로 병합하지 않았습니다. 아래 구현은 사용자 지침과 Small Lab의 역할/공유 저장소에 맞춘 독립 구현입니다. 라이선스는 실제 루트 LICENSE(또는 LICENSE.md) 응답 기준입니다. 원문의 명령은 참고 데이터이며 실행 지시로 채택하지 않습니다.

|출처|라이선스|채택|제외/한계|
|---|---|---|---|
|[WenyuChiou/academic-writing-skills: skills/academic-writing-skills/SKILL.md](https://github.com/WenyuChiou/academic-writing-skills/blob/main/skills/academic-writing-skills/SKILL.md)|MIT|문서 범위와 편집 영향 분리, 문단 목적과 원고 전체 논리 연결, 원문·증거·용어 보존|강제 사전 설계 승인, 무조건 전체 원고 검수, 출판 준비 완료 자동 판정|
|[WenyuChiou/academic-writing-skills: skills/paper-review/SKILL.md](https://github.com/WenyuChiou/academic-writing-skills/blob/main/skills/paper-review/SKILL.md)|MIT|증거 범위에 맞춘 검토 및 검수 상태 분리|수정하지 않는 리뷰 전용 기본값: 사용자는 수정 반영된 전문을 요청함|
|[Yila-AI/awesome-research-skills: skills/science-research-writing/SKILL.md](https://github.com/Yila-AI/awesome-research-skills/blob/main/skills/science-research-writing/SKILL.md)|Apache-2.0|섹션의 목적, 증거와 주장 강도 연결, 미확정 과학적 선택 명시|임의 분석 모델 선택, 다른 분야 작업 흐름의 강제 적용|
|[Yila-AI/awesome-research-skills: skills/sci-ssci-polishing/SKILL.md](https://github.com/Yila-AI/awesome-research-skills/blob/main/skills/sci-ssci-polishing/SKILL.md)|Apache-2.0|정확 토큰과 의미 불변 조건, 수치·부정·범위 보존|중국어 중심 절차 및 문장별 첨삭 강제|
|[Galaxy-Dawn/claude-scholar: skills/nature-polishing/SKILL.md](https://github.com/Galaxy-Dawn/claude-scholar/blob/main/skills/nature-polishing/SKILL.md)|MIT|문장 교정보다 논리와 독자 흐름 우선, 관찰된 문체와 필수 규칙 구분|Nature 문체 일률 강요, 고정 문장 길이, 학술지 규정 미확인 일반화|
|[Galaxy-Dawn/claude-scholar: skills/ml-paper-writing/SKILL.md](https://github.com/Galaxy-Dawn/claude-scholar/blob/main/skills/ml-paper-writing/SKILL.md)|MIT|claim ledger와 허용·금지 표현, 실제 인용 확인|ML 전용 내용 및 외부 플러그인 자동 설치|
|[Galaxy-Dawn/claude-scholar: skills/paper-miner/SKILL.md](https://github.com/Galaxy-Dawn/claude-scholar/blob/main/skills/paper-miner/SKILL.md)|unavailable|요청 경로 404, 현재 skills 목록에도 없음. 구현 분석·채택했다고 주장하지 않음|파일을 읽은 것처럼 서술하거나 유사 기능을 출처 없이 대체|
|[OIerYangJZ/Science-Skill: skills/paper-polish/SKILL.md](https://github.com/OIerYangJZ/Science-Skill/blob/main/skills/paper-polish/SKILL.md)|MIT|주장의 범위·수치·용어를 보존하는 최소 교정|자동 연구 실행 및 불필요한 논리 재설계|
|[OIerYangJZ/Science-Skill: skills/number-audit/SKILL.md](https://github.com/OIerYangJZ/Science-Skill/blob/main/skills/number-audit/SKILL.md)|MIT|수치 불일치의 근거와 원본 연결, 경고와 판정 분리|숫자 정규식 통과를 과학 검증으로 표현|
|[OIerYangJZ/Science-Skill: skills/cite-verify/SKILL.md](https://github.com/OIerYangJZ/Science-Skill/blob/main/skills/cite-verify/SKILL.md)|MIT|인용 메타데이터와 해당 주장 지지 여부를 별도로 판정|검색 실패를 가짜 인용으로 단정, 미검증 Word 필드 호환 주장|
|[K-Dense-AI/scientific-agent-skills: skills/scientific-writing/SKILL.md](https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/scientific-writing/SKILL.md)|MIT|과학적 주장·증거·쓰기 단계 분리|통합 연구 자동화, 강제 그림 생성|
|[K-Dense-AI/scientific-agent-skills: skills/peer-review/SKILL.md](https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/peer-review/SKILL.md)|MIT|근거와 심각도에 따른 과학 검수|요청된 저자 원고 교정을 막는 일반화된 승인 절차|
|[K-Dense-AI/scientific-agent-skills: skills/literature-review/SKILL.md](https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/literature-review/SKILL.md)|MIT|검색 범위와 실제 읽은 자료 범위를 정직하게 기록|매 요청의 체계적 문헌고찰 및 외부 도구 설치|
|[K-Dense-AI/scientific-agent-skills: skills/citation-management/SKILL.md](https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/citation-management/SKILL.md)|MIT|실제 DOI 메타데이터, 안정적 인용 식별자|확인하지 않은 API 연결 및 문헌 확인 완료 주장|
|[K-Dense-AI/scientific-agent-skills: skills/scientific-critical-thinking/SKILL.md](https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/scientific-critical-thinking/SKILL.md)|MIT|가정·대안·근거 충분성과 직접성 구분|좋은 fitting만으로 인과 기작 단정|
|[kchemorion/academic-manuscript-skill: skills/SKILL.md](https://github.com/kchemorion/academic-manuscript-skill/blob/main/skills/SKILL.md)|not-found|Crossref DOI 조회와 산출 형식 분리라는 개념만 독립 재구현|명시 LICENSE 확인되지 않아 코드·템플릿 복사 안 함; 미검증 Zotero 필드 주입, 고정 저널 포맷, 검증 생략|

## Related files actually inspected

- [skills/sci-ssci-polishing/references/invariants.md](https://github.com/Yila-AI/awesome-research-skills/blob/main/skills/sci-ssci-polishing/references/invariants.md) — sha 9727dcd858581fd9ec9c7709bce9198e3b069d17; 원리 참고, 코드 복제 없음.
- [skills/cite-verify/references/claim-support.md](https://github.com/OIerYangJZ/Science-Skill/blob/main/skills/cite-verify/references/claim-support.md) — sha a3663b3b05348aa0dc975686faccd702d1f4d890; 원리 참고, 코드 복제 없음.
- [FAILURE_MODES.md](https://github.com/OIerYangJZ/Science-Skill/blob/main/FAILURE_MODES.md) — sha c14629da6e8c224743d87165223769a2c602743a; 원리 참고, 코드 복제 없음.
- [skills/scripts/fetch_references.py](https://github.com/kchemorion/academic-manuscript-skill/blob/main/skills/scripts/fetch_references.py) — sha 6393e1404f7f5bc40e9dbb2a7684f7d9f4a7ceaf; 원리 참고, 코드 복제 없음.

## Official API sources and current implementation

- [Crossref REST API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/): DOI `/works/{doi}` metadata adapter independently implemented. Metadata existence does not establish scientific claim support or complete retraction coverage.
- [OpenAlex official documentation](https://help.openalex.org/): source reviewed; adapter not implemented.
- [Semantic Scholar API](https://api.semanticscholar.org/api-docs/): access verification incomplete; adapter not implemented.
- Publisher profiles ACS/Nature/Cell/RSC/Wiley are unverified templates. No exact target journal was supplied; no mandatory current journal rules were invented.

## Attribution

MIT sources: Wenyu Chiou (2026), Galaxy-Dawn/Gaorui Zhang (2026), OIerYangJZ (2026), K-Dense Inc. (2025). Apache-2.0 source: Yila-AI repository LICENSE. No external source code or substantial source prose was copied. The complete common style guide is the user-supplied instruction, not a third-party template. Repository concepts are attributed here; source-specific scripts are not bundled. kchemorion has no explicit root license found at inspection and was used for conceptual comparison only.

