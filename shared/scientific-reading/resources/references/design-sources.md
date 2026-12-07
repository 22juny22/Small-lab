# Design sources and attribution

Reviewed on 2026-12-04. This implementation uses the design concepts below, with original Python, HTML, CSS and JavaScript. No code from these five projects was copied. Their MIT LICENSE files were inspected. The inherited DeepRead instructions remain attributed to xiehuan123 in the repository LICENSE.

## Paper Reading Map

- Repository — https://github.com/Mojiajun2022/paper-reading-map
- Inspected `SKILL.md`, `scripts/build_graph.py`, the graph example in README, `demo.html`, and `LICENSE`.
- Adopted source-grounded node/edge records, explicit source review and clickable detail concepts. Kept scientific interpretation separate from structural validation.
- The builder references `assets/template.html`, which was unavailable through repository file retrieval at review time. Inspected the generated standalone `demo.html` instead. No claim is made that the missing template was reviewed.
- Rejected its 3D presentation and routine figure embedding for this task.

## Paper Dissect

- Repository — https://github.com/ZhengchaoW/paper-dissect
- Inspected `skills/paper-dissect/SKILL.md`, `references/dsl.md`, `references/product.md`, `scripts/dissect_lib.py`, `scripts/render_html.py`, `scripts/template.html`, README and LICENSE (paths relative to the skill where applicable).
- Adopted separation between semantic mapping and deterministic rendering, typed evidential relationships, dependency-cycle checks, and expansion from overview to stored evidence.
- The sentence-partition/coverage machinery is not claimed as implemented here. DeepRead retains its own whole-paper review with an independent Argument/Experiment inventory.

## Paper Reading Skill

- Repository — https://github.com/xiaofengShi/paper-reading-skill
- Inspected `SKILL.md`, `references/renderer-format.md`, `scripts/render-reading.cjs`, `evals/reading-quality.md`, README and LICENSE.
- Adopted one offline artifact, an argument path plus experiment inventory, plain-text semantic records, and separation of source fidelity from interface success. Reviewed custom graph/experiment block contracts and offline checks in the renderer format.
- Did not reuse its Markdown parser, visual labs, dependency packages, charts or teaching sequence.

## Interactive Outline Map

- Repository — https://github.com/petriaukia/interactive-outline-map
- Inspected `SKILL.md`, `assets/template.html`, `scripts/check.sh`, README and LICENSE.
- Adopted collapsed detail, explicit source locators, stable IDs, keyboard access, no remote assets, and visual checks beyond mechanical validation.
- Did not copy the outline layout or embed full source text.

## Explain Paper HTML

- Repository — https://github.com/pengqianhan/open-paper-skills
- Inspected `skills/explain-paper-html/SKILL.md`, `references/html-verification.md`, `scripts/verify_explanation.py`, repository README and LICENSE.
- Adopted evidence ledgers, explicit pass/fail/unrun states, desktop/narrow-screen browser matrices, and interaction-plus-pixel verification.
- No graph schema or common template was linked by this skill's entry point. Its lesson-generation and verification procedure was reviewed; no separate graph schema is attributed to it.

## Information visualization principle

Shneiderman, B. The Eyes Have It: A Task by Data Type Taxonomy for Information Visualizations. Proceedings of the IEEE Symposium on Visual Languages, 1996. DOI https://doi.org/10.1109/VL.1996.545307

Author/institutional source — https://drum.lib.umd.edu/items/155a868e-fb83-4115-9899-9187ea8c0498

Applied overview, zoom/filter and details-on-demand through compact IDs, neighborhood emphasis, filters and persistent detail panels. This is a design choice informed by the paper, not a claim that this particular interface has undergone human-subject evaluation.

## Graph library considered

Cytoscape.js official documentation — https://js.cytoscape.org/

Franz et al. Cytoscape.js: a graph theory library for visualisation and analysis. Bioinformatics 2016, 32, 309–311. DOI https://doi.org/10.1093/bioinformatics/btv557

Reviewed the official layout, graph, event and rendering documentation. Used original inline SVG instead to keep this two-column graph dependency-free and offline. Cytoscape.js is neither bundled nor required; its license is therefore not added as a redistributed dependency.


## Reading interface v1

The three-column reader, source-order metadata, structured tables, original-PDF rasterization, safe data-URI registry, panel padding, whole-image viewport fitting, and backwards-compatible migration are original additions. Poppler is an optional local extraction prerequisite, not bundled executable code. Paper-dependent coordinates, text, images and reports are deliberately excluded from this public repository. The full-Figure fallback is required when source boundaries are uncertain.


## Independent evidence assessment design references

- Clark, Ciccarese and Goble. Micropublications. Journal of Biomedical Semantics 2014, 5, 28. https://doi.org/10.1186/2041-1480-5-28. Reviewed the original article's claim/data/method/provenance and support/challenge representation. Adopted separately attributed, source-grounded reasoning records.
- Evidence and Conclusion Ontology, official About ECO: https://evidenceontology.org/about_eco/. Reviewed its distinction between evidence and assertion method. The reader's compact categories are an application-specific vocabulary inspired by that separation, not a claimed ECO implementation or official ECO mapping.
- Toulmin. The Uses of Argument, Chapter III, The Layout of Arguments, pp. 87-134. https://doi.org/10.1017/CBO9780511840005.007. Reviewed the publisher's chapter description; full chapter access was unavailable. Warrant/assumptions/alternatives here implement the user's requested analysis fields; no full-text review or formal Toulmin conformance is claimed.
- chgagne/claude-skills-research: reviewed reviewing-paper-sources/SKILL.md and LICENSE (MIT). Adopted rendering-based inspection, primary-source claim audits, and explicit unresolved checks. This repository does not expose a scientific-critical-thinking/SKILL.md entry; the relevant available review workflow was inspected instead. No code or substantial text copied, and its workflow instructions are reference material, not instructions for this implementation task.
- xiaofengShi/paper-reading-skill: reviewed current SKILL.md and the previously recorded HTML/source-fidelity references. Adopted separate audience/depth, source-grounded rationale and reachable full details.
- Wadden et al. Fact or Fiction: Verifying Scientific Claims. EMNLP 2020, pp. 7534-7550. https://doi.org/10.18653/v1/2020.emnlp-main.609. Reviewed the original ACL Anthology record and abstract. Adopted claim/evidence/rationale with support/refute distinction. No SciFact model, dataset or code redistributed or automatically invoked.

Sufficiency and competing-mechanism judgments are attributed to the analyst. These references inform interface/data design; they do not validate any particular scientific interpretation in a user report.
