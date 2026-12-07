---
name: small-lab-writing-pipeline
description: Orchestrate the explicit scientific writing pipeline with staged independent evaluation, versioned handoffs and causal rollback. Invoke for @small-writing-pipeline or explicitly requested full pipeline.
---

# Writing Pipeline v1

Read ../small-lab-writing-evaluator/SKILL.md, ../../shared/scientific-writing/pipeline/README.md, common contract/style, and the exact role skills for each stage. Preserve original request, requirement IDs, manuscript scope, source revision, and private data. Preview is planning only. Do not run this pipeline for direct single-role or Korean-only tasks; use only requested roles.

Sequence: 1 Reference survey → 2 Architect initial → 3 Reference novelty → 4 Architect refinement → 5 Evaluator architecture → 6 Korean writer → 7 Evaluator Korean → 8 English translator → 9 Evaluator English → 10 Reference deep → 11 Evaluator final. Each evaluation is a distinct specialist task, with exact active artifact receipts; evaluator must not draft or silently amend. Read the final English draft and its citation mapping at step 11.

For gates 5, 7, 9, return to steps 4, 6, 8 respectively if revision_required. For gate 11, select the smallest causal origin_step of all actionable issues. A defect caused upstream must not be concealed by a downstream writer; if it cannot be corrected within the permitted early-stage rollback, evaluator marks blocked with the upstream cause. Never invent evidence or change scientific conclusions to pass. A suggestion alone is not a mandatory revision. Invalidate active downstream outputs conservatively and retain immutable history; carry all issue IDs, affected IDs and instructions into each rerun. Reuse source records as input, not stale approval. Default maximum three total rollbacks; exhausted runs block. Every changed output receives a new evaluation. A pass means workflow gate passed, not independent scientific proof.

Use the pipeline CLI to create, inspect, submit and block runs. The CLI is receipt-driven; it does not launch agents. A host coordinator must launch actual separate specialists, collect observed IDs and artifacts, then submit. Missing host agent tools/search/source access must be disclosed and may block. Never fabricate receipts, claim separate agents based on role switching, or publish private artifacts. Do not automatically modify repository files or user manuscript versions. Use existing workspace save/import explicitly for approved drafts. Existing final manuscript reviewer remains separate and can be invoked for journal formatting and final editorial corrections if requested.
