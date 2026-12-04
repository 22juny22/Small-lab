# Interactive HTML contract — deep mode

## Analysis and source fidelity

Read the substantive main paper, Methods, captions, and load-bearing SI. Record source identity and version. If SI is absent, mark affected findings unverified. Preserve extraction checks and all four evidence categories. Inspect original pages when extraction cannot establish values, units, equations or Figure panels. String matching alone cannot establish scientific support.

Prepare the full English Argument Overview and explanations first, following the paper's logical development. State every core claim in one sentence with its qualifications. Inventory distinct experiments by acquisition/design, grouping multiple analyses of one dataset under the same Experiment. Preserve fixed conditions versus deliberately varied inputs, measured versus derived quantities, and computed versus experimental outputs. Do not impose a fixed experiment count or stage taxonomy.

Perform the full Critical Thinking analysis before rendering. Store explanations, alternatives, relevance, verification methods and precise source locations now. Distinguish confirmed errors, assumptions to review, limitations, and open questions. Never invent criticisms to fill a quota.

Keep the English working analysis private. Populate the presentation graph in Korean by default, preserving identifiers, numbers, units, equations, scientific terms and exact source quotations. The renderer performs no LLM calls or translation. Follow-up chat questions revisit the relevant original material and retain IDs.

## Semantic data

Use `assets/graph.schema.json` for the exact machine-readable contract. The synthetic test fixture illustrates syntax only. All strings are plain text. The renderer does not interpret Markdown, HTML or TeX. Use readable Unicode equations or literal notation and inspect readability. Never borrow fixture claims as paper content.

| Field | Content |
| --- | --- |
| schema_version / language | `1.0` / `ko` by default, or `en` on request |
| paper | Title, author array, journal, year, DOI (empty if unavailable), version |
| summary / core_thesis | Concise opening findings and central claim |
| analysis_inventory | Ordered ID arrays keyed by argument, experiment, calculation, simulation |
| nodes | ID, type, title, one-sentence summary, typed detail, evidence_classification, limitations, source_locations |
| edges | Stable R-number ID, source, target, relation_type, explanation, evidence_classification, evidence_locations, limitations |
| argument_flow_groups | Optional paper-specific label and node_ids; empty is valid |
| core_concepts | Term, explanation, source_locations; omit redundant definitions by using an empty array |
| critical_thinking | CT-number ID, title, issue_type, summary, detailed_explanation, related_nodes, source_locations, alternative_interpretations, why_it_matters, verification_method |
| source_verification | Overall status, source inventory, per-target checks, limitations |

Assign A1… to Arguments, E1… to Experiments, C1… to Calculations and S1… to Simulations. Preserve IDs across regeneration and follow-up. Arrays follow ascending numbered order. Compare analysis_inventory with an independently prepared whole-paper outline. A validator can detect inventory/graph disagreement, but cannot discover an Argument omitted from both.

Argument detail requires `core_claim`, `explanation`, `supporting_evidence` (text array) and `claim_kind` (`result`, `theoretical`, `hypothesis`, `outlook`). Preserve full reasoning and qualifications even though the overview hides them. Arguments without supporting relations are allowed. Explicitly state absent direct evidence in the evidence/limitations fields.

Experiment/Calculation/Simulation detail requires `objective`, `method`, `sample_and_conditions`, `independent_variables`, `measured_observables`, and `derived_quantities`. Use explicit missing/not applicable text where warranted. For computations, name outputs explicitly as computed, not measured. Source locations provide Relevant Sections. Supported Arguments/Experiments and all cross-navigation are derived from edges, never a separately maintained list.

Every locator has `source_id`, `document` (`main`, `si`, `external`), precise `locator`, `status`, and `note`. Identify section/page and Figure/panel, Table, Equation or SI item as applicable. Preserve titled sections when the paper has no numbering.

Relations are `direct_support`, `indirect_support`, `model_inference`, `refutes`, `limits`, `dependency`. Direct support denotes experimental evidence classified as source facts. Computational evidence uses model inference/indirect support. Argument-to-Argument links must be genuine logical dependencies, with rationale and locators, and must be acyclic. Narrative order alone is insufficient. Keep analyst-inferred relations labeled `reasonable_inference`.

Use non-overlapping consecutive Argument ranges for optional stage groups. Labels appear outside boxes. Grouping is a navigation choice, not evidence. Do not force Principle/Method/Mechanism or other stages onto papers that do not use them.

The four evidence categories are `author_intent`, `source_facts`, `reasonable_inference`, `unverifiable`. CT issue types are `confirmed_error`, `assumption_to_review`, `limitation`, `open_question`.

Verification statuses are `verified`, `unverified`, `unavailable`. Each source records id, kind, name, status, coverage and SHA-256 (empty only when fingerprinting is unavailable). Each node, edge and CT item needs a review check containing target ID, status and concrete review note. A verified locator means the original location was inspected. It does not establish universal scientific truth. If any source/check/locator is unresolved, overall status must remain unverified/unavailable. State specific gaps in the HTML and short final reply.

## Reusable rendering

From the skill directory, with Python 3.10+ and Node.js for JavaScript syntax checks:

```sh
python scripts/render.py /private/work/graph.json --validate
python scripts/render.py /private/work/graph.json -o /chosen/output/paper.html
python scripts/verify_html.py /chosen/output/paper.html
python -m unittest discover -s tests -v
```

The standard-library renderer validates structure, inventories, IDs, endpoints, relation roles, dependency cycles, source references and review completeness. It embeds safe JSON into the trusted common template and writes atomically. It does not automatically verify scientific meaning. Do the semantic source review before declaring a paper finished.

Store source PDFs, full text and private paper analyses outside this public skill repository. Do not transmit user-provided papers or reports to external servers. Use host-authorized durable user storage for delivered reports. Runtime has no server, CDN, API key, remote font, analytics or network request. DOI links are user-initiated navigation, not runtime dependencies.

## Interface

Evidence nodes sit on the left and Arguments on the right in analysis order. Evidence ordering uses target barycenters to reduce crossings. IDs remain stable. Dependencies route through right-hand lanes. For dense graphs, inspect the result and use real groups and edge filtering. Never remove evidence to simplify the view.

Nodes show compact IDs only. Hover shows the claim or objective/method. Arrow hover shows relation, rationale, locators and limits. Connected neighborhoods are emphasized. Click/tap or Enter/Space opens persistent desktop details or a narrow-screen overlay drawer. Connected IDs navigate the same records. Opening details must preserve graph view and node positions.

Core Concepts starts collapsed. CT starts as short numbered titles with type and source location. Expanding reveals all precomputed details. Tab and arrow keys navigate graph items; Escape closes details. Zoom buttons, drag panning, keyboard panning, reset, group filtering and relationship filtering remain available. Color, line patterns and legends distinguish relationships.

The map is the only default visualization exception. Do not reconstruct source plots, Figures, Schemes or Tables. Explain source visual results using numbers/panels and locators in details. Other visualizations require explicit requests.

## Acceptance gates

Before rendering, check every Argument against the independent outline, every Experiment against Methods/SI, every relation against actual evidence, and every value/unit/condition against the source. Verify main/SI separation and correct versions. Keep hypotheses, interpretations and outlook labeled with no invented support.

After static verification, use an actual browser. Use local file access if supported or an authorized local preview restricted to generated test artifacts. Record pass/fail/unrun for the tested revision. Inspect actual pixels, not only DOM strings.

1. Node hover, neighborhood emphasis and click for every node type.
2. Edge hover/click, source locations, rationale, limitations and relation styles.
3. Bidirectional panel navigation and measured/computed/derived distinctions.
4. CT expansion with all stored fields.
5. Zoom, pan, reset, group/relation filtering and empty filter states.
6. Keyboard activation, Escape, focus restoration/containment and touch/tap.
7. Desktop and approximately 390 px widths; Korean text wrapping, clipping, overlap and overflow.
8. Dense and many-to-many graphs, a theory-only graph, unsupported hypotheses, and unavailable SI.
9. Offline browser interaction with network disabled where supported. If unavailable, explicitly mark physical offline testing unrun, separately from packaging/CSP/request checks.
10. JavaScript console errors and external requests; hostile text displayed literally without execution.

The implementation regression matrix is recorded in `tests/VALIDATION.md`. A new paper still requires fresh source-fidelity review. Browser access failure must remain an explicit unrun condition. Static checks cannot substitute for visual or interaction verification.

## Design provenance

See `references/design-sources.md` for inspected files, licenses and adopted concepts. The new renderer and template are original code. Preserve the existing DeepRead LICENSE. Additional code reuse requires its own applicable copyright/license notices.
