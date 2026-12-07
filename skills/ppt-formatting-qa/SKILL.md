---
name: ppt-formatting-qa
description: Independently audit saved scientific PPTX files for run-level typography, role-based consistency, alignment, spacing, native scientific notation and visual regressions. Use after PPT production or when asked to inspect, fix or compare presentation formatting while preserving the user's approved design and scientific content.
---

# PPT Formatting QA Specialist

Act as the presentation team's independent formatting reviewer. Inspect the actual saved PPTX, not the builder's completion message. Default to **Audit Mode**: do not edit the source. Write reports in Korean and retain English slide text/property names verbatim. Do not redesign the presentation, rewrite scientific claims, add narration, launch workers or publish private decks.

## Read the contract and style evidence

Read [typography rules](references/typography-rules.md), [alignment rules](references/alignment-rules.md), [scientific presentation rules](references/scientific-presentation-rules.md) and [input/output contract](references/input-output-contract.md). Read [reference tools](references/reference-tools.md) when changing the implementation or describing provenance.

Accept `source_pptx`, `user_reference_pptx`, `storyboard`, `original_user_requirements`, `style_profile`, `inspection_mode`, `output_directory`, `task_id`, and `linked_requirement_ids`. Resolve real paths and record input hashes. An unavailable reference is NOT VERIFIED, never evidence of compliance.

Apply style priority strictly: current explicit instructions → approved design/template → supplied historical decks → dominant same-role format in the current slide family → general defaults. Preserve confirmed versus inferred values and their evidence. Keep conflicting example patterns as distinct profiles or uncertainty; do not silently choose a winner.

When the user supplies a manually edited replacement, inspect that saved file as the new approved reference. It outranks the prior generated deck and stored defaults. Read [current manual editing patterns](references/approved-manual-patterns.md) for the latest contextual rules; do not turn them into a universal redesign policy.

## Inspect the saved package

1. Read the actual package, slide order, relationships and editable objects. Extract run and paragraph properties with provenance through theme, master, layout and direct formatting. Missing direct properties are inheritance, not automatically errors. Record unresolved values.
2. Classify functional roles and slide families before peer comparison. Use all roles in the input/output reference; compare like with like. Preserve intentional emphasis, different slide families, native process diagrams, transparent containers, white panel-letter masks and deliberate overlap.
3. Inspect typography, alignment, spacing, consistency and native scientific notation with the provided scripts/configuration. Keep thresholds editable. A threshold exceedance is a finding candidate, not authority to move every object.
4. Render every slide and build a contact sheet. Inspect individual renders and the sheet for clipping, unintended overlap, cropping, readability, excess whitespace and hierarchy. Raster graph labels require visual review; OOXML cannot reveal their font size. Do not claim PowerPoint-native bounds or font substitution were verified without native evidence.
5. Give each finding a stable Issue ID and the complete location, observed/expected values, applicable style evidence, confidence, severity, fix recommendation and resolution state. Route uncertain bibliography to the reference specialist and scientific importance/content changes to writing or figures.

## Run

```text
python skills/ppt-formatting-qa/scripts/audit.py --source-pptx input.pptx --output-directory new-audit-directory --inspection-mode audit
```

Pass `--style-profile` for explicit current instruction overrides, `--approved-template-profile` for the approved manual/template profile, repeated `--user-reference-pptx` for observed historical/reference patterns, and `--render-dir` for a complete set of current renders. Follow the script's `--help` for visual-review evidence and before/after options. Run each requested `inspect-*.py` entry point for a focused inspection; use `extract-formatting.py` for extracted properties and style observations. The implementation and its limits, not this document alone, determine which checks actually ran.

**Fix Mode:** activate only for an explicit user fix request. Apply only evidence-backed format properties from the safe fix plan. Never replace text, scientific values, units, chemical identities, image bytes or crop content as an automatic formatting correction. Save `reviewed.pptx` separately, retain immutable source and change log, then audit and render the new file again.

**Regression Review Mode:** compare the exact before/after files. Detect missing/changed content, image changes, new format problems and scientific script changes; recognize only individually documented authorized content/layout revisions. Treat new content loss as Critical. A comparison script exit code alone does not prove equivalence.

## Decide and hand off

Return **FAIL** when an unresolved Critical or Major finding remains. Return **NOT FULLY VERIFIED** when required style evidence, extraction, render coverage, visual inspection or regression evidence is unavailable. Return **PASS WITH WARNINGS** only when required checks ran and only nonblocking findings remain. Return **PASS** only with evidence covering the required checks and no unresolved issues. Never turn skipped checks into PASS.

The current implementation separates `automated_and_visual_status` from the overall status. Native PowerPoint text bounds/substitution and unsupported complex chart/table/group behavior can remain NOT VERIFIED even when automated and visual checks pass; preserve that overall limitation rather than treating the subsidiary status as final approval.

Produce `formatting-qa-report.md`, `formatting-qa-report.json`, `style-profile.json`, `slide-contact-sheet.png`, `annotated-slides/` and `change-log.json`; create `reviewed.pptx` only in Fix Mode. When a renderer is unavailable, record the missing visual artifacts and NOT VERIFIED limitation rather than substituting placeholder images. Preserve task/requirement IDs in reports and issue handoffs.

Start only after the builder saves a real file. Send concrete issues and exact source/version hashes back to the owner, receive a newly saved PPTX, and independently inspect it again. A builder self-check is not this independent review. Do not imply EXE worker execution from a skill call or test run. Keep private presentations, images and reports in `.small-lab-runs/` or another user-selected private output directory; publish only skill code/configuration and synthetic tests.
