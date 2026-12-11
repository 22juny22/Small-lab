# User presentation style (권오훈 교수 연구실 · 사용자 발표 스타일)

Two layers: the user's explicit rules (§1, always win) and measured style of the lab's own decks (§2, use as defaults). Detailed font sizes, alignment and margins belong to the PPT Formatter (`skills/ppt-formatting-qa`) and the Builder template; do not restate them here.

## 1. Explicit rules (사용자 명시 규칙)

### Title slide
- New single-topic talk: title + **one** representative image that shows the study's purpose, object or key mechanism. No decorative images.
- Image priority: user-supplied figure → the study's key figure or graphical abstract → appropriate literature figure (with source) → newly made schematic. May be reordered by purpose (record why).
- Presenter, affiliation, date only when needed. No background, detailed results or long explanation on the cover.
- Multi-topic Progress Meeting: the lab's topic-list cover is allowed.

### Introduction
- Default 1–2 slides with only the background the study needs; no textbook expansion.
- One slide: core background → limitation of previous work → aim. Two slides: (1) object and key physical/chemical phenomenon, (2) limitation and aim of this work.
- 3+ slides only on explicit request or unavoidable audience need, with `intro_extension_reason`.
- Progress Meetings and follow-up reports may omit it.

### Main slides
- Built around graphs, experimental images, spectra, tables, equations and scientific schematics. Choose the evidence first, then write the explanation.
- One slide = one research question, observation or conclusion; several graphs supporting one message may share it; keep the same layout when comparing conditions.
- Two-level titles: research topic (title) + specific analysis (subtitle).
- Concise scientific topic titles are fine; do not force full-sentence assertion titles.
- Text = actual observation, quantitative information, interpretation, research meaning. Do not repeat the same point in figure, body and conclusion.
- No corporate cards, decorative icons or heavy colour coding as a default layout.

### References and scientific accuracy
- Beyond-textbook claims link to verifiable papers; equipment specs/principles/conditions come from official manuals or product documents first.
- Literature figures carry the original source and figure number.
- Literature results vs the user's own results, and observation vs literature-based interpretation vs hypothesis vs planned experiment, are always distinguished.
- Never generate data, numbers, DOIs, papers or results. AI schematics are never experimental evidence. Missing evidence → missing-evidence entry + request to the relevant team.

### Formatting preference
- English Arial; Korean 맑은 고딕; Greek letters Times New Roman; real PowerPoint superscript/subscript; distinguish hyphen (-), en dash (–) and minus (−).
- Korean/English mixing follows the lab's habit (Korean sentences with English technical terms).
- Reference decks are 4:3, but do not force 4:3: user-specified ratio or the current project template wins.

## 2. Measured style of the lab decks

Measured with `scripts/analyze-style.mjs` (structure only, no scientific content) on `260806 Progress Meeting.pptx` and `260813 Progress Meeting.pptx`. `261015 Progress Meeting.pptx` was not available in the workspace; `261022 Progress Meeting.pptx` (the nearest later meeting) was analysed in its place. Contact sheets were rendered with LibreOffice and inspected.

| Feature | Observation (3 decks, 32 slides) |
|---|---|
| Canvas | 4:3 (10 × 7.5 in) in all decks |
| Cover | "Progress Meeting" + numbered topic list (topic, collaborators), date, presenter; no image. Followed by a "Processing" status slide (진행완료 / 진행중) listing each topic's done/next items |
| Titles | Two-level on 83 % of content slides: topic title (e.g. "EELS Nanothermometry") + analysis subtitle (e.g. "EEL spectra optimization"); numbered section circle on 97 % (section = research topic) |
| Figures | Median 3 pictures per content slide (up to 10, multi-panel grids); only 5 of 29 content slides have no figure (status lists, flowcharts, data-set notes) |
| Text density | Median text-box area ≈ 25 % of the slide; explanation sits under or beside the figures |
| Text | Korean sentences with English terms; ❖ (Wingdings) bullets; body 12 pt, captions/credits 9–11 pt, sub-heads 14–16 pt; numbered steps like "(4) C0 lens voltage & Probe laser power" |
| Fonts | Arial for Latin text; Times New Roman for Greek letters and equations; native sub/superscripts used (73 runs) |
| Evidence marks | Grey journal-style credit under literature figures ("Phys. Rev. B 2013, 88, 054104"); manuals cited as source of equipment limits |
| Callouts | Rounded-rectangle boxes for conclusions or mechanism chains on 4 slides; navy flow boxes for analysis pipelines |
| Flow | Slides of one topic stay together under the same section number; comparisons keep identical panel layout across conditions |

Profile id used in deck plans: `kwon-lab-progress-2026`.
