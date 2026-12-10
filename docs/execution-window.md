현재 실행 환경·모델·추론 수준·자동 상태 안내는 [실행 설정 안내](execution-controls.md)를 따릅니다. 별도 API 키 모드는 제거되었습니다.

# Integrated native task execution

`new SmallLab.ExecutionWindow(projectRoot)` opens a native single-input execution form. It collects the original instruction and optional source/template text, then preserves per-role execution environment and model selections for coordinator, architect, references, writer and reviewer. The primary **업무 실행** action launches the actual backend once; **배정만 확인** requests preview without domain work. Clipboard or importing JSON is not required for this route.

Connections and model lists are supplied by `shared/execution/cli.mjs connections --output FILE`. The UI does not invent provider availability or a model catalog. Unavailable environments retain their reason and cannot execute. A saved environment/model that is absent is not silently replaced with another one. Fresh settings may suggest the first discovered available choice, but work starts only after an explicit run click.

The UI writes original/source and role selections to private `.small-lab-runs/execution/` files. Model credentials are not collected, copied into settings or passed in command arguments. UTF-8 `.txt` and `.md` source attachments are supported. Binary Word/PDF/HWP attachments are rejected with an explicit text-extraction instruction instead of being misread as text.

Node is resolved from the project runtime receipt, SMALL_LAB_NODE or PATH. Direct ProcessStartInfo arguments reference private files; source text is never interpolated into a shell command. There is no localhost server dependency. The UI polls `progress.json` and `final.json`, shows actual output/errors, and treats a process exit without a final result as incomplete rather than success. Closing the window does not kill an ongoing worker process.

Parent integration must expose this form through the office entry point. `VerifyConfiguration()` checks the selector set, primary controls and path quoting without launching a model. The existing **실제 작업 기록** viewer remains available as a secondary action for durable author/reviewer history.
