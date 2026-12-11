# Planner workflow

## Step 1. Requirement extraction
Extract purpose, audience and expertise, duration, desired slide count, language, must-include, must-exclude, supplied material, user style, and Dispatcher requirement IDs (keep `REQ-…` IDs when given; otherwise create them with the exact source excerpt). Do not ask again for anything already supplied. Fill gaps with sensible defaults (research talk 10–15 min, Korean with English terms, project template ratio or 4:3) and list each default in `assumptions`. Ask (via `unresolved_questions`) only when a missing fact would change the storyboard materially.

## Step 2. Source analysis
Classify every input with one kind (`scientific_evidence`, `user_experimental_data`, `literature_reference`, `equipment_documentation`, `design_reference`, `user_instruction`, `previous_presentation`). Inventory usable figures, graphs, tables, equations and speaker notes as `assets` with real provenance and status (`available` with path, `to_produce`, `requested`). A previous deck can supply *the user's own earlier data* only when the user says so (then classify that data as `user_experimental_data`); otherwise it is `previous_presentation`/`design_reference` and can never support a scientific claim.

## Step 3. Narrative planning
Decide the single most important message, background and research question, key observations, supporting evidence, links between results, and the final conclusion or current stage. Write `narrative_prose` first as connected sentences, then map its stages to slides in `narrative_arc`.

## Step 4. Slide allocation
Allocate by time, audience expertise, importance and complexity (references/modes.md). Do not grow the introduction; give results and interpretation the weight. Run the deletion test on every slide.

## Step 5. Storyboard
Fill every field in references/storyboard-fields.md. Choose the layout from the nature of the material: left/right comparison, top/bottom, central figure, multi-panel comparison, process, equation + graph. Give each region inch coordinates on the deck canvas below the template header (y ≥ 1.15 in on content slides). Write the exact on-slide text, with `runs` for sub/superscripts and emphasis, so the Builder does not decide content.

## Step 6. Team collaboration
See references/collaboration-and-handoff.md.

## Step 7. Self-evaluation
Answer the 12 questions in references/evaluation.md, fix what fails, and record the final answers. Then run `scripts/cli.mjs finalize`.
