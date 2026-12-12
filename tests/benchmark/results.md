# 엔진 비교 벤치마크 (가상 응답)

- 실제 AI 실행 결과가 아닙니다. 모든 응답은 가상이며, 호출당 지연 80ms, 토큰은 (입력 글자 수/3)으로 시뮬레이션했습니다.
- 이전 엔진: v0.4.12까지의 순차 실행(runner-legacy.mjs). 새 엔진: DAG·병렬·평가 정책(runner.mjs, Standard 모드).

| 시나리오 | 엔진 | 최종 상태 | 전체 시간(ms) | 첫 콘티(ms) | AI 호출 | 검토자 | 감사 | 재작업 회차 | 수정 슬라이드 | 입력 토큰(시뮬) | 남은 오류 | 요구사항 충족 | 최대 동시 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A. 조사+PPT, 검토 Minor만 | 이전 | completed | 824 | 491 | 8 (references 1, reader 1, architect 2, planner 2, reviewer 2) | 2 | 0 | 1 | 5 | 124026 | 0 | 예 | 1 |
| A. 조사+PPT, 검토 Minor만 | 새 | completed_with_limitations | 868 | 549 | 11 (references 2, reader 4, architect 2, planner 2, reviewer 1) | 1 | 0 | 0 | 1 | 93963 | 1 | 예 | 3 |
| B. 조사+PPT, 검토 Major 1건(S04) 후 통과 | 이전 | completed | 772 | 451 | 8 (references 1, reader 1, architect 2, planner 2, reviewer 2) | 2 | 0 | 1 | 5 | 124024 | 0 | 예 | 1 |
| B. 조사+PPT, 검토 Major 1건(S04) 후 통과 | 새 | completed_with_limitations | 1095 | 534 | 13 (references 2, reader 4, architect 2, planner 3, reviewer 2) | 2 | 0 | 1 | 2 | 100048 | 0 | 예 | 3 |
| C. 조사+PPT, 같은 Major가 계속 반복 | 이전 | blocked | 974 | 445 | 10 (references 1, reader 1, architect 2, planner 3, reviewer 3) | 3 | 0 | 2 | 10 | 153453 | 1 | 예 | 1 |
| C. 조사+PPT, 같은 Major가 계속 반복 | 새 | completed_with_limitations | 1039 | 529 | 13 (references 2, reader 4, architect 2, planner 3, reviewer 2) | 2 | 0 | 1 | 2 | 100048 | 1 | 예 | 3 |
