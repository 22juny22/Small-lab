# 실행 창과 자동 상태

실행 환경은 **업무 지시 / 실행**에서 담당자별로 선택한다. 지원 환경은 **Chat (ChatGPT 구독)**과 **Codex (현재 로그인)** 두 가지다. 별도 API 키 등록·키 기반 모델 목록·키 과금 실행 경로·레거시 API 시작 버튼은 제거했다. Chat 구독 연동은 공식 OAuth 통신을 사용하므로 내부 HTTPS 통신까지 없앤다는 뜻은 아니다. 기존 사용자의 로그인과 비공개 작업 이력은 유지한다.

## 모델과 생각 수준

모델과 추론 수준은 서로 다른 설정이다. ChatGPT 웹의 현재 thinking-level 명칭은 Instant, Medium, High, Extra High, Pro이며 플랜별 제공 범위가 다르다. Small Lab의 공식 구독 연동은 계정의 모델 카탈로그에 있는 display_name과 slug를 사용한다. 따라서 Sol/Astra/Terra/Luna 모델 목록을 웹 Chat 화면의 thinking-level 메뉴와 같다고 설명하지 않는다.

**사용 모델 / 추론 수준**을 분리한다. 선택한 모델의 카탈로그에서 지원한다고 응답한 수준만 표시한다. `low`, `medium`, `high`, `xhigh`는 각각 Low, Medium, High, Extra High로 표시하며 추가 수준도 실제 카탈로그에 있는 경우에만 표시한다. 기본값은 실행 환경 설정을 유지한다. 알 수 없는 모델이나 지원하지 않는 수준은 임의로 바꾸지 않고 실행을 차단한다. Chat 요청에는 `reasoning.effort`, Codex에는 `model_reasoning_effort`로 실제 전달하고 영수증에 기록한다.

공식 확인:
- https://help.openai.com/en/articles/20001354-gpt-6-and-other-models-in-chatgpt
- https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference
- https://developers.openai.com/api/docs/guides/reasoning

## 저장과 로그인

환경·모델·추론 수준은 선택 변경 후 자동 저장하고, 창을 닫거나 다시 열어도 복원한다. 새 업무에 최근 설정을 적용한다. 연결이 끊겨도 Codex 등 다른 환경으로 자동 전환하지 않는다. 연결되지 않은 Chat을 선택하면 로그인 안내 팝업을 띄우며, 상시 Continue with ChatGPT 버튼은 표시하지 않는다. 계정 관리 메뉴에서 다시 연결·계정 변경·로그아웃·사용량 확인을 할 수 있다. 사용자가 팝업에서 연결을 선택하면 공식 로그인 화면을 연다.

## 사무실 상태

오른쪽 환경·모델·상태·위치/행동은 읽기 전용이다. 이름과 자리 배치는 별도 관리할 수 있으나 사용자가 작업 중 상태를 직접 만들어내지는 않는다. 실제 작업 시작 시 책상, 검토 시작 시 공동검토실, 선행 자료 대기 시 전달 대기, 실패 시 확인 필요, 완료 또는 배정 없음은 휴게실로 표시한다. 위치는 실제 물리 동작을 측정한 값이 아니라 실제 작업 단계에 대응하는 오피스 표시다. 끊긴 작업은 완료로 바꾸지 않는다.

## Scientific Reading

자동 배정 역할 `reader`, 직원 `literature-1`, 기존 `skills/small-lab/scientific-reading/SKILL.md`를 연결했다. 읽기만 요청하면 reader → 별도 reviewer로 실행하고 불필요한 작성자를 추가하지 않는다. 논문 분석 후 초안 작성 요청은 reader의 산출물을 작성 단계에 전달한다. 검토 의견은 reader에게 돌아가 재분석 후 다시 검토한다.

기존 로컬 사본에는 SKILL.md만 있고 참조·렌더러·템플릿이 없었다. 원본 Scientific Paper Reader 패키지의 리소스를 `shared/scientific-reading/resources`에 보존하고 런타임이 읽도록 연결했다. 원본 MIT LICENSE도 포함한다. Deep 그래프는 실제 렌더러에서 검증 후 HTML을 만들고 **결과 HTML 열기**로 연다. Markdown/quick 요청은 해당 텍스트를 반환한다. 현재 네이티브 입력 어댑터는 제공된 본문 텍스트를 분석하며 PDF/그림 추출·외부 논문 검색을 수행했다고 주장하지 않는다. 자료가 없으면 미확인으로 남긴다.

## 검증

외부 네트워크를 차단한 Node 회귀 테스트와 네이티브 빌드·읽기 전용 상태 컨트롤 검증을 수행한다. 읽기 전용 요청의 reader → reviewer → reader → reviewer, 역할별 추론 수준 전달, 저장·재로딩, 작업/검토/완료 위치 전환을 주입 응답으로 검증한다. 이 검증은 실제 모델의 과학적 분석 품질 평가와 다르다. HTML 렌더러는 명확히 표시된 synthetic graph로 실제 생성과 잘못된 그래프 거부를 확인했다.
