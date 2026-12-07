# Dispatch plan v1

Use UTF-8 JSON. All required arrays must exist, including empty arrays. Do not put `generated_team_prompt` in the input; the build command derives canonical prompts from the validated data. The output retains every required user field. Keep IDs stable across revisions; do not renumber existing IDs after a deletion.

Use `schemas/dispatch-plan.schema.json` for canonical model input and `schemas/dispatch-result.schema.json` for the rendered output with complete team prompts, derived statuses, dependency waves and integrity hashes. The two schemas describe different lifecycle stages.

## Plan

| Field | Contract |
| --- | --- |
| schema_version / mode | `1.0` / `preview` only |
| original_user_prompt | Exact original string, including line endings and typos |
| sources | Source records `{source_id, kind, text}`; exactly one original whose text equals original_user_prompt; later clarifications retained separately |
| project_goal | Faithful description of the final outcome; do not invent missing context |
| registry_snapshot | Full selected registry: schema_version, registry_id, source and teams |
| requirements | Requirement records below |
| tasks | Task records below |
| open_questions | `{question_id, question, linked_requirement_ids, affected_task_ids}`; preserve conflicting instructions in requirements |
| coordinator_notes | Array of scope/merge/split decisions and material limits, not an independent review verdict |

## Requirement

Required fields: `requirement_id`, `description`, `requirement_type`, `explicit_or_inferred`, `source_id`, `original_source_excerpt`, `additional_sources`, `inference_reason`, `scope`, `disposition`, `treatment_reason`, `superseded_by`.

- `requirement_type`: Objective, Task, Constraint, Preference, Prohibition, Deliverable, Context, Uncertainty.
- `explicit_or_inferred`: explicit or inferred. `inference_reason` is null for explicit and a meaningful string for inferred. Quote a real source even for an inference; the quote supports the reasoning but must not be described as directly requesting inferred work.
- `original_source_excerpt`: nonempty exact substring of the registered source. `additional_sources`: array of `{source_id, original_source_excerpt}` for consolidated repetitions. Never rewrite source quotes to fix spelling.
- `scope`: global or linked. Global requirements reach every assigned team's prompt, including tasks not individually linked to the rule. Do not misuse global for unrelated task-specific constraints.
- `disposition`: represented, context, uncertainty, deferred or superseded. Non-represented requirements need a `treatment_reason`. Deferred and superseded requests remain visible. `superseded_by` is an existing replacement requirement ID only for superseded records, otherwise null.

## Task

Required fields: `task_id`, `title`, `objective`, `explicit_or_inferred`, `inference_reason`, `assigned_team_id`, `routing_reason`, `linked_requirement_ids`, `inputs`, `outputs`, `acceptance_criteria`, `must_do`, `must_not_do`, `dependencies`, `unresolved_questions`.

- Assign a registered team ID, or null for Unassigned. Keep the task either way. `routing_reason` explains the capability match or why no team matches.
- `linked_requirement_ids` supports many-to-many links and must include at least one non-superseded requirement. Every represented Task/Deliverable requirement must link to at least one task; all represented linked requirements need task links.
- `inputs`: `{name, kind, location, producer_task_id, artifact_id, description}`. `kind` is provided, reference, missing or upstream. Only use provided for actually supplied/verified material. Unknown paths stay null. Upstream inputs must name a real predecessor, real output artifact and a matching dependency. Other kinds have null producer/artifact.
- `outputs`: `{artifact_id, name, format, location, description}`. Use null for unspecified format/location. IDs and non-null output locations have a single owner. Output descriptions are planned results, never fabricated content.
- `dependencies`: `{task_id, reason, explicit_or_inferred, artifact_ids}`; each task_id points to a prerequisite, not a downstream consumer. Reference actual predecessor artifact IDs. Avoid duplicate edges and cycles. Every dependency needs a real gating reason.
- `acceptance_criteria`, `must_do`, `must_not_do`, `unresolved_questions`: arrays of strings. Criteria must be observable. Do not duplicate requirements in prose as a substitute for linked IDs. Pass concrete must-do and prohibitions in requirements; these task arrays add bounded task-local instructions.

## Derived output

The build command adds `status` (Proposed, NeedsClarification, Unassigned), `effective_requirement_ids`, `readiness_reasons`, and `team_prompt_id` per task. It adds `team_prompts` records with `team_prompt_id`, `assigned_team_id`, `task_ids`, `linked_requirement_ids`, `generated_team_prompt`; `dependency_waves`; and `structural_validation` with its explicit semantic limitations. Statuses are planning labels, never execution status.

`NeedsClarification` propagates from open questions, missing or unverified reference inputs, uncertainty requirements, own questions, and unavailable/unresolved predecessors. A proposed task with an upstream planned artifact is not represented as already executable. Dependency waves describe possible ordering only, not actual staffing or concurrency.

The JSON contains the full original request, sources, registry, requirements, tasks, outputs and prompts so a future independent team leader can compare them. There is no leader implementation or approval field. Save revised plans as new versions or keep source control history; do not claim a semantic audit based only on passing structural checks.

## CLI

`node scripts/dispatch.mjs init --input <raw.txt> --project-root <project> --out <new-plan.json> [--registry <path>]` copies exact input and resolves configuration. It produces an **incomplete scaffold**, not an analyzed dispatch. Enrich it semantically using this skill before building.

`node scripts/dispatch.mjs validate --plan <plan.json>` checks IDs, source substrings, registry, links, coverage, inferred reasons, dependency/artifact integrity, cycles and ownership. It does not prove semantic correctness or permission to execute.

`node scripts/dispatch.mjs build --plan <plan.json> --out <new-directory>` validates, generates complete team prompts and renders all seven preview sections. It refuses existing output files, makes no network calls, and performs no assigned task. To use a different registry, create a new plan snapshot from that registry; do not mutate an existing snapshot invisibly.
