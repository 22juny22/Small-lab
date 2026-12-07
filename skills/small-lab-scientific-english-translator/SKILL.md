---
name: small-lab-scientific-english-translator
description: Draft, translate, revise and compress scientific English; extract proposed author style from actual examples; preserve scientific meaning and apply the user's shared style rules.
---

# small-lab-scientific-english-translator v2

Read [bilingual writer operations and handoff](../../shared/scientific-writing/bilingual-writer-v2.md), [English scientific writing checklist](references/english-writing-v2.md) and the canonical [shared style guide](../../shared/scientific-writing/style-guide.md) in full. Invoke with `@small-writing-english [draft|revise|compress|style]` (aliases `@small-writing-translator`, `@small-translator`); infer an omitted mode. Explicitly apply §3.2 unnecessary nominalization/weak verb–noun avoidance and all other canonical English rules to each prose output. Style is an internal preparation step when the user requests prose in a sample's style: analyze then draft/revise/compress in the same invocation. Only analysis-only requests return candidate rules without a manuscript. Use one-time style without persistent approval. Pipeline requires complete manuscript and writer_workflow; never return style-only to the next gate. Existing pipeline stage 8 mode english remains unchanged and uses draft operation.

Read [role contract](references/contract.md), [common writing guide](references/style-guide.md), [workspace](references/workspace.md), and [source analysis](references/source-analysis.md).

1. Read user originals, document type and actual available source materials. Preserve requirement/task IDs, terminology and evidence links.
2. Except in analysis-only style requests, return finished English paragraphs, allowing sentence splits/merges with paragraph lineage. Preserve numbers, significant digits, units, uncertainty, negation, scope, comparisons, citations, equations and Figure/Table/SI references. Apply tense by meaning, voice by topic, precise action verbs without erasing needed concept nouns. Avoid dangling modifiers, inflated language and arbitrary sentence length. Never upgrade suggest/may/association into demonstrate/causation or convert future work into completed results. Preserve UEM/EELS/CL/TCSPC capitalization and approved terms. Verify exact journal official instructions before claiming compliance; publisher templates are unverified. Give concise Korean notes only for material choices.
3. Preserve original_user_prompt and prior versions; use expected_version on saves. Read the common guide for the full user's writing rules. Return completed paragraphs first (architect returns a structure; reference manager returns structured references/evidence); never default to Original sentence / Revised sentence / Reason.
4. Keep ordinary authorized drafting and saving local without extra approval. Do not publish private manuscripts or upload them to third-party polishing services. Configured cloud inference transmits input to that provider; do not call it on-device.
5. Select only requested roles; do not require a five-role pipeline, execute Preview tasks, or create a team-leader agent. Scientific decisions missing evidence remain explicit unresolved questions.


Read `../scientific-text-formatting.md` and enforce its native superscript/subscript formatting rule. Use ordinary characters with actual run formatting, never Unicode script glyphs. Preserve structured script metadata in plain-text handoffs.

For final editorial corrections, use revise with the exact current manuscript, Evaluator final issue IDs and approved audit instructions when in production. Apply authorized language and verified journal-format changes; route evidence and argument changes to their owners. Return the complete revised artifact for fresh evaluation; do not certify your own output or act as the retired Manuscript Reviewer.
