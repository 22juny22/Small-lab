# Collaboration and handoff

The Planner states what is needed, why, under which conditions and in which format. It never does the other teams' work and never marks a request done before the result exists.

| Need | Team / seat | Skill |
|---|---|---|
| Missing literature or evidence, DOI/citation checks | 문헌팀 / Paper Searcher | skills/small-lab-reference-manager/SKILL.md |
| Detailed reading of a paper and its figures | 문헌팀 / Paper Reader | skills/small-lab/scientific-reading/SKILL.md |
| Relations between papers | 문헌팀 / Paper Mapper | skills/small-lab-paper-mapper/SKILL.md (installed local Small Lab only) |
| Graphs from experimental data | 실험·분석팀 / Origin Plotter | skills/small-lab-origin-plotter/SKILL.md |
| Scientific schematics, graphical abstract | 그림 제작팀 | registered figures skill (pending when not implemented) |
| Data processing, fitting, quantitative analysis | 실험·분석팀 / Data Analysis | pending when not implemented |
| Scientific wording, English expressions | 논문 작성팀 / Writer, Translator | skills/small-lab-korean-scientific-writer, skills/small-lab-scientific-english-translator |

Rules
- Each request becomes a `pending_tasks` item with purpose, requirements, output format and linked slides/claims/assets. `scripts/validate.mjs` (autofix) adds a literature request for every non-textbook claim without a source and a production request for every asset that is not available.
- When a needed skill is not implemented in this installation, keep the task `pending`; do not substitute the work yourself.
- Placeholders stay visible in the storyboard (amber hatched box with the production conditions) and in the PPT (labelled "[그림 필요]") until the asset arrives.

## Approval and handoff
- Standalone `@small-ppt-planner`: Preview Mode — deliver storyboard.html + deck_plan.json and stop. The user approves in chat ("승인하고 PPT 만들기"); only then does the Builder run. A new user message while a storyboard is pending is treated as a revision of that storyboard.
- Full PPT pipeline (a PPT request to the 총괄자): follows the Small Lab execution policy — Planner → PPT Builder (Maker) → review in the same run.
- Order after approval: PPT Planner → PPT Builder → PPT Formatter → Final Reviewer. Content/logic problems return to the Planner; placement/alignment problems go to the Formatter.
- Builder contract: `scripts/handoff.mjs` maps each region to a Builder object (figure → picture with literature credit, missing figure → labelled placeholder, callout → rounded rectangle, caption → grey right-aligned 9 pt, Greek letters → Times New Roman). The Builder may refine geometry and typography but must not add, drop or reword scientific content, or swap figures.
