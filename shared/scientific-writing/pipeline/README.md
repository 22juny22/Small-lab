# Writing Pipeline v1

Explicit full bilingual manuscript pipeline, separate from single-role commands and dispatcher Preview. Use actual host agents; this module validates state transitions, not semantic quality or the authenticity of a host receipt. The host is responsible for actual agent launch, observed IDs, source inspection and truthful provenance. No automatic launch, search, EXE integration, seat migration, or manuscript save is implemented here. Existing collaboration bridge may record actual agent sessions; this pipeline does not replace that bridge.

Steps 1–11 are exported in pipeline.mjs, with reference survey/initial architecture/novelty/refinement/architecture gate/Korean/gate/English/gate/deep/final gate. On early gate failure go to immediately preceding work step; on final failure go to minimum origin_step of actionable issues. All downstream active records are invalidated, historical artifacts retained. Three total rollbacks by default (configurable 0–10); limit exhaustion blocks. Unavailable specialist or evidence can block. Final pass means gate completion, not an independent human scientific certification.

CLI (Node version supporting node:sqlite, same as existing scientific-writing workspace):
```
node shared/scientific-writing/pipeline/cli.mjs create input.json
node shared/scientific-writing/pipeline/cli.mjs next run.json
node shared/scientific-writing/pipeline/cli.mjs submit result.json
node shared/scientific-writing/pipeline/cli.mjs show run.json
node shared/scientific-writing/pipeline/cli.mjs block blocked.json
node --test shared/scientific-writing/pipeline/pipeline.test.mjs
```
All commands accept --state-dir PATH. The private Store and journal retain run state and each submitted artifact; do not commit the runtime database. Optional manuscript_id links an existing manuscript and captures its base version; concurrent manuscript changes are rejected on submit. The pipeline stores proposals independently; use existing saveVersion/CLI explicitly to save approved manuscript text. It does not rewrite the manuscript or publish anything.

Create: {"original_user_prompt":"exact original", "execution_mode":"production","source_revision":"actual fetched commit if available","max_rollbacks":3}. Optionally manuscript_id. Show/next: {"run_id":"returned id"}. Next returns exact active input artifacts, feedback and expected_version. Submit: {"run_id":"returned id","expected_version":0,"step":1,"role":"references","mode":"survey","agent_id":"actual host agent ID","receipt_id":"actual unique output receipt ID","artifact":{"completed_text":"actual result","unresolved_questions":[]}}. Hash computed by CLI; optional caller-supplied artifact_hash must match. Do not use placeholders in actual runs. Gate artifact is the structured evaluator result described in rubric; reviewed_receipt_ids must include every active non-evaluator output. Each issue includes origin_step (actual active prior work stage), severity, criterion, location, excerpt, problem, causal_rationale, affected_ids and revision_instruction. Block: {"run_id":"returned id","expected_version":0,"reason":"specific blocker"}. No automatic resume after terminal status; inspect unresolved issues and explicitly start a new run as appropriate.

Chat command @small-writing-pipeline and @small-writing-evaluator are text conventions; fetch exact authorized revision and read skill. No native mention registration. In production host must use separate registered specialists. If unavailable, do not impersonate them; report blocked. For direct single-role evaluation, use no invented receipt IDs and mark as non-pipeline evaluation. The final manuscript reviewer remains a separate optional editorial step.
