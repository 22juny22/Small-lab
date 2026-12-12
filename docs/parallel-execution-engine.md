# 공통 실행 엔진 (DAG·병렬·평가 정책) — v0.5.0

Small Lab의 모든 자동 실행(채팅·업무 실행 창)은 `shared/collaboration/runner.mjs`의 DAG 실행 엔진을 쓴다. 이전 순차 엔진은 비교용으로 `runner-legacy.mjs`에만 남아 있다.

## 구성
| 파일 | 역할 |
|---|---|
| `shared/collaboration/scheduler.mjs` | 업무 DAG 실행기. 선행 업무가 끝난 업무부터 실행, 독립 업무는 동시에. 전체·역할·실행 환경별 동시 실행 제한, 실행 중 업무 추가, 중복 방지(key), 순환 의존성 거부, 실패 격리(꼭 필요한 후속 업무만 건너뜀), 전체·개별 취소 |
| `shared/collaboration/policy.mjs` | 작업 모드(Quick/Standard/Deep), 회차별 예산, 오류 등급별 처리, 감사 필요 여부, 최종 상태 |
| `shared/collaboration/engine.mjs` | run.json 상태 저장(파일 잠금 + 원자적 쓰기). 업무 필드(목적·예산·회차·동적 여부), 산출물 버전·파일 해시, 동적 배정 기록, 최종 상태 |
| `shared/collaboration/runner.mjs` | 팀별 업무 구성, 산출물 전달, 검토 → 정책 결정 → 부분 수정 → 재검토 |
| `shared/presentation/formatter.mjs` | PPT Formatter(Node). PPTX 제작 뒤 서식 검사와 안전한 직접 수정 |

## 실행 순서 (실제 의존성)
1. **자료 확보(병렬)**: Paper Searcher(웹 검색), 제공 자료 Reader(자료마다 한 세션). 검색이 끝나면 찾은 논문마다 Reader 세션을 추가한다(모드별 최대 2/4/6편).
2. **논리 구조**: Architect는 문헌 업무가 모두 끝나면 시작한다(실패한 문헌 업무가 있어도 진행하고, 없는 근거는 미확인으로 남긴다).
3. **콘티·원고**: Planner(PPT) 또는 Writer. 둘 다 배정되면 둘 다 독립 업무로 실행한다. Translator는 Writer 뒤에 실행된다.
4. **동적 배정**: Planner의 `pending_tasks` 중 문헌 요청은 Paper Searcher/Reader에게 실제로 배정한다(깊이 1, 모드별 2/4/8건). 그림·실험 팀처럼 아직 자동 실행되지 않는 업무는 `사용자 지원 필요`로 기록하며 완료로 표시하지 않는다. 결과가 오면 Planner가 해당 슬라이드만 고친다.
5. **PPT 제작**: 콘티대로 코드가 PPTX를 만든다(AI 호출 없음). 이어서 **PPT Formatter**가 여백·정렬·겹침·글상자 넘침·글꼴·그리스 문자·실제 첨자·마이너스·단위 띄어쓰기를 검사하고 안전한 범위에서 직접 고친다. 고친 뒤 PPTX를 다시 만들고 원본은 `.before-format.pptx`로 남긴다.
6. **검토**: 검토자는 콘티 요약 대신 슬라이드별 문구·그림 상태·주장 근거와 실제 PPTX 텍스트, Formatter 보고를 본다.

## 평가 정책
| 등급 | 처리 |
|---|---|
| Critical | 반드시 수정. 해결 못 하면 정상 완료로 표시하지 않음(`차단`) |
| Major | 해당 담당자가 관련 부분만 수정 |
| Minor | 재작업하지 않음. Formatter가 고칠 수 있는 것은 고치고 제한사항으로 남김 |
| Suggestion | 재작업하지 않음 |

- 검토 의견에는 위치(S03, P04), 근거, 담당자, 수정 방향이 들어간다. 형식·누락은 코드로 검사한다.
- 감사(Evaluation Auditor)는 비용이 큰 판단(Critical, 여러 단계 이전 복귀, 3개 이상 담당자 재작업)에만 부른다. Quick은 감사하지 않고, Deep은 한 단계 복귀도 감사한다. 감사가 재작업을 반려하면 다시 쓰지 않는다.
- 종료: Critical·Major·누락된 요구사항이 없으면 완료, 같은 오류가 반복되거나 최대 수정 횟수에 도달하면 반복을 멈추고 남은 문제를 보고한다.
- 최종 상태: `completed`(완료), `completed_with_limitations`(제한사항이 있는 완료: Minor·[그림 필요]·사용자 지원 필요 업무 등), `partial`(부분 완료), `blocked`(차단), `failed`(실패), `cancelled`(취소). 결과물 파일이 있다는 것과 품질 검증이 끝났다는 것을 구분한다.

## 회차별 예산(Adaptive Budget)
| 항목 | 최초 | 1차 | 2차 | 3차 |
|---|---|---|---|---|
| 상대 예산(문맥 글자 수) | 100% | 50% | 25% | 10% |
| 범위 | 전체 | 주요 오류 | 변경 영역 | 필수 오류 |
| 추론 수준 | 사용자 설정 | 한 단계 낮춤 | Low | 최소 |
| 지시 문서 | 전체 | 수정용 최소 문서 | 〃 | 〃 |

모델은 바꾸지 않는다. Critical 수정은 추론 수준 감소의 예외다. 예산을 넘었다고 결과물을 잘라내지 않고, 큰 입력만 '생략됨(원문 파일 위치)' 표시와 함께 줄인다.

## 부분 수정·부분 재검토
- PPT: Planner는 바뀐 슬라이드만 `updates/inserts/deletes`로 돌려주고, 나머지 슬라이드는 코드가 그대로 둔다. 정렬·서식 문제는 Formatter만 다시 실행한다.
- 글: 문단에 P01… ID를 붙여 검토하고, Writer는 지적된 문단만 `edits`로 고친다. 영어 문제는 Translator만 다시 실행한다.
- 재검토는 바뀐 단위·남은 문제·인접 영역만 보고, 다루지 않은 요구사항은 이전 판정을 재사용한다.

## 작업 모드
| | Quick | Standard(기본) | Deep |
|---|---|---|---|
| 최대 수정 | 1 | 2 | 3 |
| 감사 | 생략 | 비용 큰 판단만 | 중요 단계 |
| 논문별 Reader | 2편 | 4편 | 6편(Deep 그래프 보고서) |
| 동적 업무 | 2건 | 4건 | 8건 |

설정: 업무 실행 창의 **실행 설정** 버튼(작업 모드, 병렬 실행, 최대 동시 업무 4, 같은 담당자 3, 최대 수정 횟수, 회차별 예산, 변경 부분 재검토). `.small-lab-runs/execution/settings.json`의 `execution_policy`에 저장된다. 실행 중에는 **작업 멈추기**(채팅창 **멈추기**)로 멈출 수 있고, 그때까지의 결과물은 보존된다.

## 검증
- `tests/executor.test.mjs`: 병렬 실행, 선행 업무 순서, 동적 편입·순환 거부, 실패 격리, 논문별 Reader 병렬, 상태 저장, Minor만으로 재작업 없음, Critical 미완료 처리, 회차별 예산 감소, 미수정 슬라이드 보존, Formatter 호출, 동적 배정 결과 반영, 반복 제한, Preview, 설정 유지, 취소, Writer 문단 수정, Writer+Planner+Translator.
- `tests/benchmark/compare.mjs`: 이전 엔진과의 가상 응답 비교(`results.md`). 실제 AI 실행 결과가 아니다.
- 실제 AI(Claude Code·Codex·ChatGPT)로 새 엔진을 돌린 검증은 아직 하지 않았다.
