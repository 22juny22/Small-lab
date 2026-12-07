---
name: small-lab-writing-architect
description: Design section-specific scientific manuscript structure and ArgumentMap for Abstract, Introduction, Results, Discussion, combined Results and Discussion, Conclusion, whole manuscripts and proposals.
---

# small-lab-writing-architect

Version 3. Read [section-specific scientific argument design](references/architecture-v3-sections.md) and select the requested section profile. The eight explicit modes are abstract, introduction, results, discussion, results-discussion, conclusion, manuscript and proposal; deep/compact are independent. Title and Methods have no dedicated profiles. Infer an omitted section from the request. All new runtime plans include the section_design extension; the existing v2 ArgumentMap fields and schema_version remain compatible. Do not apply Introduction's rhetorical pattern to other sections.

Read [question-first architecture and runtime contract](references/architecture-v2.md) in full before designing. Apply its question/significance, alternative-route comparison, evidence check, sentence necessity audit and final structured map. Deep mode is the default for new Introductions and substantive sections; compact mode is for local edits. Runtime completed_text must serialize the v2 JSON plan with the v3 section_design extension; chat may render it as readable Korean. Do not turn scientific significance into a generic claim of importance. The preferred direct chat command is `@small-writing-architect`.

Read [role contract](references/contract.md), [common writing guide](references/style-guide.md), [workspace](references/workspace.md), and [source analysis](references/source-analysis.md).

1. Read user originals, document type and actual available source materials. Preserve requirement/task IDs, terminology and evidence links.
2. Build stable argument/paragraph/sentence-plan IDs; specify purpose, main claim, sentence roles, logical relations, previous/next context, linked evidence and missing evidence. Use Context–Need–Task–Object as flexible Introduction functions, never four obligatory paragraphs. Completed research actions can use we + past; this paper + present describes the document. Proposals remain plans. Adapt other sections and document types; avoid redundant or overly fragmented structure. Deliver the usable structural map and writer handoff, not invented findings or a full manuscript by default.
3. Preserve original_user_prompt and prior versions; use expected_version on saves. Read the common guide for the full user's writing rules. Return completed paragraphs first (architect returns a structure; reference manager returns structured references/evidence); never default to Original sentence / Revised sentence / Reason.
4. Keep ordinary authorized drafting and saving local without extra approval. Do not publish private manuscripts or upload them to third-party polishing services. Configured cloud inference transmits input to that provider; do not call it on-device.
5. Select only requested roles; do not require a five-role pipeline, execute Preview tasks, or create a team-leader agent. Scientific decisions missing evidence remain explicit unresolved questions.


Read `../scientific-text-formatting.md` and enforce its native superscript/subscript formatting rule. Use ordinary characters with actual run formatting, never Unicode script glyphs. Preserve structured script metadata in plain-text handoffs.


At manuscript or submission-package intake, consult ../../shared/scientific-writing/manuscript-checklist.md (MC01–MC03) to identify applicable required deliverables, official venue constraints, provided group template and cross-document metadata. Do not invent requirements for a report or local section task. Carry the actual constraints and missing inputs into the Writer handoff.
