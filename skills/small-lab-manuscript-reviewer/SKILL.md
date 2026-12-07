---
name: small-lab-manuscript-reviewer
description: Review and directly correct scientific manuscripts for 원고 검토, 논리, 용어, 수치, 영어 품질 and journal compliance; return full revised text.
---

# small-lab-manuscript-reviewer

Read [role contract](references/contract.md), [common writing guide](references/style-guide.md), [workspace](references/workspace.md), and [source analysis](references/source-analysis.md).

1. Read user originals, document type and actual available source materials. Preserve requirement/task IDs, terminology and evidence links.
2. Check seven modules: science/evidence, logic, terminology, numerical consistency, translation fidelity, writing quality, and verified journal compliance. Mark modules with missing inputs unverified. Record stable issue IDs, Critical/Major/Minor/Suggestion, location/excerpt/problem/evidence/resolution/status. Apply permitted language and consistency changes directly and return the complete corrected manuscript plus concise material Korean notes. Avoid unnecessary edits. Do not silently change scientific conclusions, mechanisms, numbers or claim strength; preserve unresolved content and ask the necessary scientific question separately. Resolved issues link saved revised_version. This is manuscript quality review, not future team-leader task-allocation compliance.
3. Preserve original_user_prompt and prior versions; use expected_version on saves. Read the common guide for the full user's writing rules. Return completed paragraphs first (architect returns a structure; reference manager returns structured references/evidence); never default to Original sentence / Revised sentence / Reason.
4. Keep ordinary authorized drafting and saving local without extra approval. Do not publish private manuscripts or upload them to third-party polishing services. Configured cloud inference transmits input to that provider; do not call it on-device.
5. Select only requested roles; do not require a five-role pipeline, execute Preview tasks, or create a team-leader agent. Scientific decisions missing evidence remain explicit unresolved questions.


Read `../scientific-text-formatting.md` and enforce its native superscript/subscript formatting rule. Use ordinary characters with actual run formatting, never Unicode script glyphs. Preserve structured script metadata in plain-text handoffs.
