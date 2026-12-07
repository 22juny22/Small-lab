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

Relations are `direct_support`, `indirect_support`, `model_inference`, `refutes`, `limits`, `dependency`. These are legacy compatibility labels. Current evidence origin, type, directness and sufficiency are independent and must be reviewed for the specific target claim. Argument-to-Argument links must be genuine logical dependencies, with rationale and locators, and must be acyclic. Narrative order alone is insufficient. Keep analyst-inferred relations labeled `reasonable_inference`.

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

Evidence nodes sit on the left and Arguments on the right in analysis order. Evidence ordering follows explicit source_order.sequence metadata. Never reorder by barycenter or supporting-Argument position. Keep existing IDs and flag uncertain cross-document ordering. Dependencies route through right-hand lanes. For dense graphs, inspect the result and use real groups and edge filtering. Never remove evidence to simplify the view.

Nodes show compact IDs only. Hover shows the claim or objective/method. Arrow hover shows relation, rationale, locators and limits. Connected neighborhoods are emphasized. Click/tap or Enter/Space opens persistent desktop details or a narrow-screen overlay drawer. Connected IDs navigate the same records. Opening details must preserve graph view and node positions.

Core Concepts starts collapsed. CT starts as short numbered titles with type and source location. Expanding reveals all precomputed details. Tab and arrow keys navigate graph items; Escape closes details. Zoom buttons, drag panning, keyboard panning, reset, group filtering and relationship filtering remain available. Color, line patterns and legends distinguish relationships.

Extract original Figures, Schemes and Tables from local user-provided PDFs by default. Preserve source pixels through local page rasterization. Never redraw or synthesize paper data. Original source images and the argument map are authorized default interfaces. Other generated visualizations require explicit requests.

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

## Three-column reading contract (v1)

Keep desktop map / analysis / original-Figure viewer near 25 / 45 / 30 percent. Reserve the viewer column even when empty. Each column scrolls independently. Selection changes content without resizing columns or moving graph nodes. Provide pointer and keyboard dividers, responsive drawers, zoom/pan/reset, and original Figure registry navigation. Use subtle background containers for actual Argument groups.

Separate Author's Work, Author's Interpretation, and Analytical Assessment. Separate author-stated limitations from analyst qualifications. Preserve full reasoning, measurements, calculations, and CT analysis. Put a deduplicated source-location table at the bottom of each detail panel. Keep inline Figure buttons beside the relevant sentences and table rows.

Store conditions, independent variables, observables, derived values, and calculation/simulation inputs and outputs as presentation.tables. Each table has id, title, role, section, columns (label/align), and rows (values, quantity_kind, reference_ids, source_locations). Use one quantity per row, separate numeric values and units, and label measured, fitted, computed, assumed, or model_estimate explicitly. Never parse semicolon-separated prose in the renderer. Preserve missing information as not_reported. Do not transfer analyst criticism into Author's Work.

Use presentation rich blocks for attribution: heading plus segments containing plain text or a reference_id. Use reference_spans only for existing detail strings, with Unicode-code-point start/end offsets and field paths such as supporting_evidence.0. All Figure references resolve through inline_references and figure_registry. Do not resolve scientific references by runtime string matching.

## Original Figure extraction and crop acceptance

Read both PDFs locally and inventory Figures, Tables, Schemes, and panels. Record source_id, main/SI document, one-based PDF page, separately printed page, full caption, and PDF-point bounding box. Do not assume a journal template, fixed columns, alignment, or caption placement. Rasterize complete original page regions with Poppler so vector axes, text, and raster images remain together. Embedded image-object extraction alone can omit labels and composite panels.

Run scripts/extract_figures.py MANIFEST.json OUTPUT.json. The manifest contains source_files mapping source IDs to local PDF paths, optional dpi (100-600), optional padding_points (default 6 PDF points, clamped to page edges), and figures metadata. Padding expands the stored Figure bounds and remaps panel coordinates consistently. The output is a registry, not a scientifically verified analysis. Merge it into the semantic graph only after review. Extraction success leaves extraction_status unverified.

Before marking any crop verified, inspect the actual rendered image against the source page. Check panel letters, every axis title and unit, outermost ticks, legend, scale bars, annotations, and shared axes/labels. A correct file signature or plausible bounding box is insufficient. Never crop to the plotting rectangle alone. Include surrounding labels plus a small safety margin. Panel boxes are normalized against the full Figure asset. The renderer adds padding and fits the entire image or panel stack to the viewer; verify the viewport itself does not hide the bottom of tall panels. Test long vertical panels explicitly.

When panel boundaries are uncertain, show the complete extracted Figure, not the article page. When the entire Figure boundary is uncertain, record the Figure as unavailable with its exact original locator, inspect the original page privately and retry extraction. Never attach the full body-text page as a replacement. For multi-page Figures register only the Figure regions from each page. A full-page asset is allowed only for a visually confirmed dedicated Figure page containing no article body text, explicitly listed in full_page_figure_ids in the local extraction manifest. Always offer Full Figure, Fit, zoom/pan, and an enlarged view. Hover previews unless pinned; clicking pins; Unpin restores preview behavior. No viewer action may change the analysis-column width.

Keep figure_registry assets as embedded PNG/JPEG data URIs with actual width/height, caption, page/bounds, extraction_status, note and verified panel bounds. Inline references name a figure_id and zero or more panel_ids. A range such as Figure 4d-f selects those panels from the same original asset. Do not fabricate panel boundaries. Preserve all source images privately and never publish user-derived assets or real-paper fixtures.

## Backward compatibility

assets/graph-v1.schema.json preserves the original contract. scripts/migrate.py OLD.json NEW.json creates a lossless reader copy, retaining stable IDs, original details, ordering and source records. It leaves attribution, source order and Figure extraction explicitly unresolved instead of guessing. The renderer accepts v1 and normalizes a copy internally. Never overwrite the input graph. Review migrated records before claiming source-order or attribution verification. Other reading modes retain their original output contracts.


## Independent evidence dimensions

Classify each evidence-to-claim connection independently, at the scope of the specific claim supported. Do not combine origin, logical direction, inferential directness, or sufficiency into one Model/Direct/Indirect label.

| Field | Values / content |
| --- | --- |
| evidence_origin | experiment, calculation, simulation, literature |
| evidence_type | observation, measurement, fitting, prediction, model_estimate |
| logical_relation | supports, refutes, limits, depends_on |
| directness | direct, indirect |
| evidence_sufficiency | sufficient, partial, insufficient |
| warrant | Why this evidence licenses the particular claim, including any model-dependent conversion |
| assumptions | Explicit or reconstructed premises required for the warrant |
| alternative_explanations | Competing mechanisms consistent with the same observation |

Store sufficiency_reason, assessment_attribution=analyst, assessment_status and assessment_note beside these fields. Sufficiency, reconstructed assumptions, alternatives and the relationship assessment are analytical annotations, not assertions that the paper itself makes. Sufficient means adequate for the stated, qualified claim under the stated conditions, not universal proof. Partial means some support with unresolved assumptions or alternatives. Insufficient means this connection does not adequately establish the specified claim. Explain each judgment and preserve exact source locations. Distinguish author-stated warrants from analyst reconstruction in the warrant text.

Use not_assessed for evidence type/sufficiency in unresolved imported records, and keep assessment_status=unreviewed. Never silently convert an old model_inference label into insufficient, or old direct_support into sufficient. Pure Argument dependencies use not_applicable for evidence-only dimensions, rather than inventing an experiment origin. Legacy relation_type is an import/routing compatibility field; the interface, filtering and interpretation use the independent dimensions. Computational or literature evidence can be direct for an appropriately scoped computational or literature claim. Evaluate directness against the exact target, not merely the source-node class.

Generate all edge assessment content before HTML creation. Display origin/type/logical relation/directness/sufficiency in the edge panel, with Warrant, Assumptions, Alternative explanations, rationale and analyst attribution. Tooltips show the independent categories. Keep the map compact and filter by each dimension; line patterns distinguish directness while logical direction remains separately labeled. Revisit sources for follow-up analysis, retaining edge IDs.

External literature verification follows a claim-evidence-rationale record inspired by SciFact. Retrieve original primary sources and record supports/refutes/unresolved with exact locators. SciFact is a design reference, not an installed verification service and not a substitute for full-text review. Do not upload user documents to a model or external verification API.

## Compact images and wheel zoom

Default original-region extraction uses local Poppler JPEG quality 82, 144 DPI and maximum long edge 1600 pixels. Inspect fine labels and line-art after compression. Use PNG or a higher-resolution override when JPEG harms relevant detail. Never change aspect ratio, axes or values to reduce file size. The extractor leaves new crops unverified until visually reviewed.

Before final rendering run scripts/optimize_assets.py GRAPH.json LOCAL_SOURCES.json COMPACT.json. LOCAL_SOURCES maps source IDs to local PDF paths. This keeps assets referenced by nodes, edges, CT, source locators, rich blocks, tables or explicit spans, then rerenders them from local originals. --quality, --max-dimension and --keep-all are explicit overrides. Render COMPACT.json using scripts/render.py. The renderer also drops unreferenced image assets by default; --all-figures keeps them. Preserve the complete local source PDFs. Do not remove scientific analysis, CT detail or references merely to reduce bytes. Registry definitions alone do not count as active references.

Record byte size and asset count before and after optimization, including base64 overhead. Inspect the actual standalone file, not only its ZIP size. Do not declare a fixed size target universally safe for every paper. If output exceeds combined source PDFs, investigate page fallbacks, duplicate assets and resolution before delivery.

Wheel or trackpad scroll over an image zooms around the pointer and prevents page scrolling only inside that image viewport. Drag pans; Fit resets; toolbar zoom remains available. Apply the same interaction to the original-Figure viewer and enlarged dialog. Ordinary scrolling outside the image remains unchanged. Verify axis labels after both compression and fitting.


### Figure-only extraction gate

Extract each referenced Figure/Table/Scheme from its actual page layout. Preserve all original panel letters, axes, units, ticks, legends, scale bars and shared labels. Exclude adjacent article body paragraphs and keep the caption as a separate text field. Do not remove Figure extraction, silently replace it with page screenshots, or crop out labels to avoid body text. Inspect actual rendered source regions. Use local PDF page previews only as private extraction inputs; they are not report assets. If a reliable Figure region cannot be found, keep the locator and an explicit unavailable extraction state, then retry against the source page. The default extractor rejects regions covering at least 90 percent of a page. Only explicitly reviewed dedicated Figure pages may override this gate through full_page_figure_ids; this override is not permission to attach body-text pages. The geometric gate cannot prove that a smaller crop is free of body text, so visual review remains required.
