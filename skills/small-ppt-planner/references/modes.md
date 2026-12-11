# Modes and slide allocation

Choose structure from the mode and the material; never force one template on every input. `auto` picks the closest mode and records it in `resolved_mode` with the reason in `assumptions`.

Timing baseline: about 1 content slide per minute; data-heavy result slides 2–3 min; title/section slides 15–30 s. Results and analysis receive the largest share (≈40–50 % of time in research talks). Keep a Q&A buffer outside the slide time when the slot includes questions.

| Mode | Default arc | Introduction | Notes |
|---|---|---|---|
| progress | Cover (topic list) → Processing status → per topic: what was done, evidence slides, next step | Usually none | Topic = section number; reuse identical layouts for repeated measurements; end each topic with the next experiment |
| research | Title (1 image) → Intro 1–2 → Research question → Approach → Evidence (most important first) → Interpretation → Implication/next | 1–2 | Default arc; reorder when the content demands |
| paper | Title (paper, authors, journal) → Why the paper matters (1) → Question/approach → Key figures in the paper's logical order → Critical assessment (limitations, controls) → Relevance to our work | 1 | Every figure is a literature figure with figure number; separate the authors' claims from our assessment |
| proposal | Title → Problem and gap (1–2) → Hypothesis/aim → Work packages → Feasibility evidence (our preliminary data) → Risks and alternatives → Timeline/resources → Expected outcome | 1–2 | Preliminary results are observations; expected results are plans |
| lecture | Learning objective → Intuitive example → Formal concept → Worked example → Check question → Recap | Concept-driven (not "Introduction" slides) | Textbook claims allowed as `textbook`; cite figures |
| defense | Title → Overview/contributions → Background 1–2 → Chapter per study (question → method → result → meaning) → Synthesis → Future work → Backup slides | 1–2 | Plan backup slides for anticipated questions (role `backup`) |
| revise | Start from the existing storyboard or deck; keep untouched slides; apply requested changes | — | Log every change in `revision_history` |

Anticipated questions: for research, defense and proposal talks list likely questions in `assumptions` or as `backup` slides when the answer needs a figure.

Deletion test: for every slide ask "if this slide disappeared, would the logic or a key piece of evidence be lost?" If not, merge or delete it.
