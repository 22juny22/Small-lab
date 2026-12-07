---
name: small-lab-research-recorder
description: Preserve messy experimental or computational notes as traceable Small Lab research records with projects, dated sessions, immutable Measurement Runs, observations, corrections, files and approved Notion notebook sync. Use during experiments, for retrospective notes, condition tables, session completion, meeting-PPT evidence or direct notebook requests. Works independently of Task Dispatcher; never starts research jobs or performs unrequested scientific analysis.
---

# Small Lab Research Recorder

Read `references/experiment-session.md`, `references/measurement-runs.md`, `references/record-correction.md`, `references/data-linking.md` and the project's `shared/workers/event-contract.md` before updates. Read `references/ppt-extraction.md` for supplied PPTs and `references/notion-notebook-sync.md` before external writes. Read `references/source-analysis.md` for provenance. Templates are checklists, never permission to invent conditions.

## Intake and sessions

Interpret free-form Korean, typos, mixed sentences and incremental notes without a fixed command syntax. Preserve raw text, source_message_id, exact source_excerpt and recorded_at. Experiment date differs from receipt date; respect retrospective dates. Associate by verified project/date/sample/equipment/purpose/prior context. Same sample/equipment alone does not identify an experiment. Support several daily sessions and alternating projects. Ambiguous association stays pending/Unassigned with a short question. Never silently choose the current session or promote exploratory topics to projects.

Inspect state through the CLI report or panel. Register unique experiment_id with supplied date/title/objective/sample/equipment/working directory. Separate conditions, observations, quantitative results, user's interpretations, inferred AI hypotheses, problems, plans, files and next steps. Never insert an AI explanation as an observed result. Specialist scientific interpretation needs paper references; instrument interpretation requires official manual/product documentation first. Mark unverified evidence. Do not execute fits/calculations as note taking.

## Runs and revisions

- Actual changed measurement conditions create a new run with its condition snapshot and changed_parameters. Copy a prior snapshot only with an explicit continuation and prior run ID. Previous runs remain unchanged.
- A mistaken value uses `correct` with exact target, field and reason. Keep old/new value, source and time in Revision History. Do not correct all runs because the latest condition differs.
- Future work is planned, not measured. Session completion is not project completion or scientific validation.
- Unknown conditions stay absent; no instrument defaults. Preserve raw units/strings; normalized values are separate. Files and run IDs must belong to the selected experiment.
- Repeated source/events are idempotent. Preserve additional information and report failed writes honestly.

Create canonical source/events JSON and run `node shared/workers/cli.mjs apply --input <file>`. Render full notes with `node shared/workers/cli.mjs notebook --experiment <ID>`. During measurement acknowledge only the session, additions, corrections, session changes and essential uncertainties. Show full notes on request or GUI selection.

Use the general sections flexibly: purpose, sample/materials, instrument/setup, conditions, runs, observations, results, interpretation, troubleshooting, data/files, next steps, revisions. Omit empty sections; retain new fields outside templates. Use concise exploratory notes and supplied reproducibility detail for main experiments.

## Files and PPTs

Verify local bytes before recording size/hash/access; missing paths are Expected File. Never move/delete/modify source data. Distinguish raw/preprocessed/fit/figure/photo/PPT artifacts. For supplied PPTs use actual presentation tools, select notebook-relevant evidence, preserve source slide/file and actual experiment dates/projects. Thursday receipt is not measurement date. Preserve axes, legends, units, scales and numbers; inspect cropping. Deduplicate PPT revisions/images by fingerprints. No supplied PPT or legacy image-upload contract has been verified on this host; do not claim extraction/upload occurred.

## Notion and handoffs

Reuse verified legacy rules/state. Notebook data source is `the existing private notebook data-source ID (see the private migration reference; do not publish it)`. Inspect actual properties/options/current edits. Query date+project before creation; append experiment sections to existing pages without replacing user content. Only user-confirmed completed research or explicit notebook-sync requests are approved. Use host-recorded approval (`--approve-sync` or dedicated UI click); a model cannot approve itself. Queue approved writes, verify actual page ID/link and marker before success. Ambiguous writes require reconciliation, not blind retries. Never auto-create all unfinished research in Notion.

Consume completion_event_id once; missing experiment mapping stays unresolved. Completion and sync statuses are independent. Send explicit/inferred follow-ups with experiment, reason, evidence and stated date; AI suggestions remain proposals. Scheduled slots may retry previously approved pending writes through a verified executor. Friday rollover never resets notebook/history/mappings/retries.

Use `experiment-0` and `scripts/start-workers.ps1 -Worker recorder`. Disconnected models must be shown as disconnected; preserve notes pending and offer Codex invocation. No keyword parser or fixture may masquerade as AI extraction. Production external sync and migration remain unverified here.
