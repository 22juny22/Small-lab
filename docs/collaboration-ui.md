# Actual collaboration panel

Open `scripts/start-workers.ps1 -Worker collaboration`, or choose **Actual collaboration** in the native office. The dispatcher Preview remains a preview and does not start this workflow.

The panel reads `GET /api/collaboration` (CSRF token and saved run summaries) and `GET /api/collaboration?run=RUN_ID` (one saved run). It refreshes every two seconds and shows the original user prompt, actual task and agent records, review rounds/issues, artifacts and recorded events. Text is rendered using textContent. POST /api/collaboration/start starts actual separate API workers only after an explicit user click and configured model credentials; it does not infer execution from an assignment.

The page accepts original instructions, source/template text and explicit requirements for the configured API route. Without credentials it remains a truthful Codex-run viewer. Prepare a run using `node shared/collaboration/cli.mjs create input.json`, then use the external Codex bridge to execute and record the agents. A run must report actual agent IDs and events; opening the panel alone does not execute any agent. The input retains `original_user_prompt`, `source_paths`, and `max_rounds`.

The native office reads `.small-lab-runs/collaboration/current.json` every two seconds. Its members map overlays the display only; saved names, model preferences, folders, manual status and tasks remain in office-state.json. The selected member's connection label shows the observed status, true agent ID and task. Click that label to open the collaboration panel. Selecting a writing member with a collaboration record also opens it.

If `updated_at` is older than 90 seconds, observed working/waiting members display `disconnected` until a fresh snapshot arrives. This is an observation about connectivity, not a claim that an agent finished or failed. Completed/blocked records retain their recorded status. The native panel does not write collaboration snapshots or launch synthetic workers.

Verification: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1 -Test` builds the native app and runs the existing seat, persistence, editor and rendering self-test.

Implementation and runtime details: shared/collaboration/README.md. New code has tested actual isolated request routing with a mock transport; this proposal was executed using real host Codex subagents, not the API mock.
