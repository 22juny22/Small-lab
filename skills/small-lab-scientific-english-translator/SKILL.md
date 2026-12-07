---
name: small-lab-scientific-english-translator
description: Translate Korean scientific manuscripts into natural professional English for 영어 번역, scientific English and journal-targeted translation.
---

# small-lab-scientific-english-translator

Read [role contract](references/contract.md), [common writing guide](references/style-guide.md), [workspace](references/workspace.md), and [source analysis](references/source-analysis.md).

1. Read user originals, document type and actual available source materials. Preserve requirement/task IDs, terminology and evidence links.
2. Return finished English paragraphs, allowing sentence splits/merges with paragraph lineage. Preserve numbers, significant digits, units, uncertainty, negation, scope, comparisons, citations, equations and Figure/Table/SI references. Apply tense by meaning, voice by topic, precise action verbs without erasing needed concept nouns. Avoid dangling modifiers, inflated language and arbitrary sentence length. Never upgrade suggest/may/association into demonstrate/causation or convert future work into completed results. Preserve UEM/EELS/CL/TCSPC capitalization and approved terms. Verify exact journal official instructions before claiming compliance; publisher templates are unverified. Give concise Korean notes only for material choices.
3. Preserve original_user_prompt and prior versions; use expected_version on saves. Read the common guide for the full user's writing rules. Return completed paragraphs first (architect returns a structure; reference manager returns structured references/evidence); never default to Original sentence / Revised sentence / Reason.
4. Keep ordinary authorized drafting and saving local without extra approval. Do not publish private manuscripts or upload them to third-party polishing services. Configured cloud inference transmits input to that provider; do not call it on-device.
5. Select only requested roles; do not require a five-role pipeline, execute Preview tasks, or create a team-leader agent. Scientific decisions missing evidence remain explicit unresolved questions.


Read `../scientific-text-formatting.md` and enforce its native superscript/subscript formatting rule. Use ordinary characters with actual run formatting, never Unicode script glyphs. Preserve structured script metadata in plain-text handoffs.
