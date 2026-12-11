# small-ppt-planner

PPT Planner for the Small Lab Presentation team (seat `presentation-0`, Planner). It turns a request and its material into a figure-first storyboard before any slide is built.

```
@small-ppt-planner [mode] [request]
modes: auto | progress | research | paper | proposal | lecture | defense | revise
```

## What it produces
- `deck_plan.json` — structured storyboard (schema: `schemas/deck-plan.schema.json`).
- `storyboard.html` — human review page generated from the same JSON (wireframe per slide, exact text, figures or placeholders with production conditions, key message, references, requests to other teams, timing, self-evaluation, revision history).

## In Small Lab
- Chat: `@small-ppt-planner research 우리 EELS 결과로 10분 발표 콘티` → the Planner (and the reviewer) run; the chat shows "콘티 열기" and "승인하고 PPT 만들기". Any other message while the storyboard is pending revises it (same project, change history kept). Approval builds the `.pptx` with the lab template and saves it in the output folder.
- A plain PPT request to the 총괄자 runs Planner → Maker (PPT Builder) → review automatically.

## Command line
```
node skills/small-ppt-planner/scripts/cli.mjs finalize plan.json OUTDIR     # autofix + validate + deck_plan.json + storyboard.html
node skills/small-ppt-planner/scripts/cli.mjs validate deck_plan.json
node skills/small-ppt-planner/scripts/cli.mjs render deck_plan.json storyboard.html
node skills/small-ppt-planner/scripts/cli.mjs revise deck_plan.json ops.json new.json
node skills/small-ppt-planner/scripts/cli.mjs handoff deck_plan.json out.pptx
node skills/small-ppt-planner/scripts/cli.mjs analyze-style "260806 Progress Meeting.pptx" ...
```
Revision ops example: `[{"op":"move","slide_id":"S05","after":"S02"},{"op":"delete","slide_id":"S04"},{"op":"update","slide_id":"S03","set":{"subtitle":"Pump–probe geometry"}}]`

## Files
- `SKILL.md` — role contract; `references/` — user style, modes, workflow, fields, collaboration/handoff, evaluation, external sources.
- `scripts/` — validate (+autofix), storyboard renderer, revise/diff, handoff to the Builder, style analyzer, CLI. Pure Node.js; no Python needed.
- `templates/storyboard.html`, `examples/research-plan.json` (fictional example, no real data).
- Tests: `tests/ppt-planner.test.mjs` (repository root).

## Not implemented
- Automatic figure/table cropping from PDFs (Paper Reader's job; requested via pending tasks).
- Rendering thumbnails of user decks inside Small Lab (LibreOffice is not bundled); style analysis is structural.
- Formatter QA (`ppt-formatting-qa`) is not yet run automatically after the Builder.
