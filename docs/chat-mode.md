현재 실행 환경·모델·추론 수준·자동 상태 안내는 [실행 설정 안내](execution-controls.md)를 따릅니다. 별도 API 키 모드는 제거되었습니다.

# Chat 모드 — ChatGPT 구독 연결

SmallLab.exe → **업무 지시 / 실행** → **Continue with ChatGPT**.
공식 브라우저 로그인에서 Small Lab이 사용할 계정·워크스페이스와 **ChatGPT 구독 사용 권한**을 본인이 확인하고 승인한다. 연결 후 담당자별 환경에 **Chat (ChatGPT 구독)**을 선택하고 계정에서 실제 조회한 모델을 선택한다. 이후 EXE의 업무 실행 버튼으로 배정·작성·독립 검토·수정·재검토를 진행한다. 별도 API 키나 API 결제 설정은 필요하지 않다. 요청은 승인한 ChatGPT 구독의 사용 한도에 포함된다.

**Chat 계정 / 사용량**에서 저장한 계정 선택, 다른 계정 추가, 재로그인, 사용량 설정 열기 및 로그아웃을 제공한다. Codex 연결을 유지하며, 실패 시 다른 실행 환경으로 자동 대체하지 않는다. ChatGPT 웹 대화 목록이나 기억을 자동으로 가져오는 방식은 아니다. 업무에 필요한 원문·자료는 입력란에 제공한다.

## 구현

- 공식 로컬 프로젝트용 Sign in with ChatGPT 동적 등록. 실제 앱 이름 Small Lab, 설치별 고정 host ID, 발급된 client ID를 사용한다. Codex 로그인 정보를 가져다 쓰거나 다른 앱의 client ID를 사칭하지 않는다.
- 루프백 콜백, PKCE S256, 일회용 state/nonce, 발급 ID 검증, OpenAI JWKS 서명·issuer·audience·만료 검증 후 계정 등록.
- Windows DPAPI CurrentUser로 암호화한 별도 비공개 저장소. 토큰을 명령행·소스·로그에 넣지 않는다. 갱신은 직렬화하고 회전 refresh token을 함께 저장한다.
- 승인한 OAuth 토큰으로 계정별 `/v1/models` 조회, `/v1/responses` 스트리밍 호출. `store:false`, `stream:true`, 전체 문맥을 담은 입력 배열을 사용한다. `response.completed`만 성공이며 중간 출력·한도 초과·단절을 완료로 처리하지 않는다.
- 원격 세션 해제가 확인되지 않은 로그아웃은 이를 명시하고 로컬 토큰을 제거한다. 로그인 승인은 사용자가 공식 화면에서 수행한다.

## 검증 상태

로그인·모델 연결·작성 실행 코드와 EXE 버튼을 구현했다. 서명 위조·잘못된 계정·만료·state 불일치·권한 거절·중간 스트림 종료·한도 오류·DPAPI 암호화 왕복을 포함한 자동 검증을 수행했다. 테스트의 가상 응답을 실제 구독 추론 결과로 표시하지 않는다. **사용자의 Small Lab 구독 사용 승인이 완료되기 전에는 실제 Chat 연결이나 실제 Chat 추론 성공을 주장하지 않는다.** Codex의 기존 실서비스 단문 검증과 구분한다.

공식 근거:

- https://developers.openai.com/siwc/token-sharing-open-source
- https://developers.openai.com/siwc/token-sharing-open-source/sign-in
- https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions
- https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference
- https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations

이 경로는 로그인 승인을 통해 외부 로컬 앱에 구독 사용을 허용하는 공식 연동이다. ChatGPT 웹 화면 자체의 일반 채팅 세션을 직원별로 자동 조작하는 기능과는 구분한다. 현재 자동 제작 업무 범위는 기존 글쓰기 파이프라인이며 이미지·PPT 프로그램 자동 제작으로 확장되지는 않는다.
