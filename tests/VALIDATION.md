# Validation record

Date: 2026-12-04. Environment: Windows, Python 3.10.9, Node.js 24.22.3 and actual Chrome controlled through the available browser tool. Tests used synthetic fixtures only. No user paper, extracted paper text or private report was published or sent to the preview server.

## Automated regressions

```sh
python -m unittest discover -s tests -v
python tests/make_browser_fixtures.py <temporary-output-directory>
python scripts/verify_html.py <temporary-output-directory>/standard.html
```

Result: **27 tests passed**. All five fixture variants rendered and passed the static packager and Node.js syntax check. Covered many-to-many relationships, typed details, inventory omissions, invalid/duplicate IDs, unknown endpoints, self-links, dependency cycles, missing conditions/evidence/review records, main/SI mismatches, unreviewed direct evidence, computational evidence classification, overlapping/nonconsecutive groups, unknown fields, theory-only papers, explicit incomplete review, atomic failure behavior, deterministic rendering and hostile-string JSON round trips.

Fixtures: standard (8 nodes/8 edges/one CT item), hostile text, theory-only (4 Arguments/no evidence edges), unavailable SI, and dense (36 nodes/24 evidence edges/four groups). These are software fixtures and establish no scientific conclusion.

## Actual browser results

The browser policy blocked direct `file:` URLs. Browser interaction tests therefore used an HTTP preview bound to loopback only, serving explicitly whitelisted generated synthetic files. The delivered HTML itself has no server dependency. This preview did not expose the repository or any user document.

| Check | Result | Observed evidence |
| --- | --- | --- |
| Node pointer hover | Pass | A1 tooltip showed its one-sentence claim and connected-neighborhood emphasis |
| Node keyboard focus tooltip | Pass | A2 claim tooltip was visible after Tab navigation |
| Edge pointer hover/click | Pass | E1 → A1 showed relation, rationale, Figure locator and limitation, then opened its panel |
| Edge keyboard activation | Pass | R2 Enter opened E1 → A2 indirect-evidence details |
| Experiment/Argument navigation | Pass | E1 → A1 → E1; labels, conditions and source locations matched fixture data |
| Computation details | Pass | C1 and S1 panels showed computed/simulated outputs separately from derived quantities |
| Unsupported outlook | Pass | A4 retained outlook classification and displayed no established supporting relationship |
| CT expansion | Pass | CT1 revealed detailed explanation, alternatives, relevance, verification method, IDs and locator |
| Zoom/reset | Pass | ViewBox changed with zoom and returned to the complete overview on reset |
| Panning | Pass | Native drag and keyboard ArrowRight changed the ViewBox |
| Relation/group filters | Pass | Model inference selected R4/R5; incompatible group/relation produced the empty-state message |
| Dense group fitting | Pass | First group displayed 12 visible nodes, 6 edges; nodes approximately 48 px high on desktop; no node bounding-box overlap |
| Reset shortcut | Pass | Key 0 restored all 36 nodes and the original full view |
| Detail close/focus restoration | Pass | A1 → E1 → close restored the hint and focus to A1 |
| Desktop rendering | Pass | Inspected actual screenshots of overview, panels and dense-group view; labels, arrows and stage brackets readable |
| 390 × 844 narrow-screen rendering | Pass | Inspected actual screenshots of initial page and drawer; no document horizontal overflow |
| Drawer accessibility | Pass | aria-modal true, Shift+Tab contained focus, Escape closed and restored graph focus |
| Hostile text | Pass | Literal closing-script/image/event strings appeared as text; DOM had zero injected images and exactly two intended script elements |
| Theory-only graph | Pass | Four Arguments, zero edges, explicit absence of support; no fabricated Experiment |
| Unavailable SI | Pass | Incomplete-review message, SI document type and unavailable Figure S1 locator were visible |
| JavaScript console | Pass | Browser log collection returned no application console errors after tested interactions |
| Standalone packaging | Pass | Inline CSS/JS/data, no runtime network API or external assets, restrictive network CSP, JavaScript syntax valid |
| Physical network-disconnected browser execution | Unrun | Offline-emulation control was unavailable through the browser interface used |
| Direct local-file execution | Unrun | The browser URL policy rejected the file protocol |
| Physical touchscreen hardware | Unrun | Narrow-screen click and keyboard behavior tested; no hardware touch device used |
| Real-paper scientific fidelity | Unrun | No paper analysis was requested in this implementation task; requires fresh main/SI review on each use |

Final browser checks repeated the corrected dense-group labels/reset and the 390 px drawer after the last behavior changes. Static checks and all 27 tests were rerun after formatting. No automatic machine check is claimed to establish the truth of a scientific interpretation.

## Preserved modes and provenance

The quick, map, feynman and book output definitions remain as before. Shared English analysis/Korean delivery and evidence-first rules remain in force. Map/Feynman references and LICENSE retained their previous Git blob hashes:

- `references/knowledge-map.md` — `74e15002cef699a2ec583c4b73f8362502190694`
- `references/feynman.md` — `ad6e3788d33c5f69f72d3af385e9b526e6404e2b`
- `LICENSE` — `74c9ecbbd0e17fd3bf29bbf724003a3457876b8f`

The new template has a fixed two-column SVG layout with target-barycenter ordering and separate dependency lanes. This reduces common crossings but does not mathematically minimize crossings for arbitrary graphs. Dense full overviews intentionally show all nodes; stage filtering refits the selected neighborhood to a readable size. Inspect each new paper's actual layout before delivery.

External design sources and license reviews are recorded in `references/design-sources.md`. The implementation copies no code from those five projects. A temporary official js-beautify v1.15.4 formatter was used for readability; it is not shipped or required by the skill/runtime.


## Version 1.0 reading-interface validation (2026-12-04)

This section supersedes v1 layout, barycenter ordering, and default Figure restrictions above. The old matrix is retained as historical evidence, not a claim that every old browser check was repeated on v1.

Automated result: **51 tests passed** with Python 3.10 and local Poppler. Includes the 27 original semantic/security tests, legacy migration, v1 assets/panel/source validation, structured references and tables, local original-PDF rasterization with safety padding, image failure handling, stable numbering, lossless payloads, duplicate-table rejection, and plugin ZIP manifest/layout checks. Standard, hostile, theory-only, missing-SI and dense fixtures rendered. Static checks and Node.js syntax validation passed for the private real-paper HTML. These are structural checks, not scientific validation.

| Browser or source check | Result | Observed evidence |
| --- | --- | --- |
| Fixed 3-column desktop layout | Pass | Desktop screenshot showed independent map, analysis and reserved Figure viewer; center width 732.59 px at 1680 px viewport before and after Figure selection |
| Structured tables and attribution | Pass | E6 conditions had separate value/unit columns; Author's Work and Analytical Assessment separated; sources were the final detail section |
| Source-based E ordering | Pass | E1-E7 vertical coordinates increased; intervening C/S nodes retained, no target-barycenter reorder |
| Group backgrounds | Pass | Three subtle Argument group containers rendered behind the graph |
| Figure click/pin/unpin | Pass | Synthetic original-image fixture updated viewer; click pinned, unpin restored preview behavior |
| Multiple-panel view | Pass | Synthetic two-panel view and enlargement used embedded original asset |
| Figure registry | Pass | Original Figure/Table selector displayed in reserved viewer |
| Figure 4c clipping regression | Pass | Reproduced missing lower content in fixed-height viewport; corrected inspected bounds, added padding and whole-content fitting; desktop screenshot showed Time (ps), all lower ticks, and no neighboring panel |
| Figure zoom, Fit and enlarged view | Pass | Zoom changed transform; Fit restored whole panel; enlarged screenshot retained complete axes and labels |
| Narrow-screen Figure 4c | Pass | 390 x 844 screenshot showed entire panel and Time (ps); no document horizontal overflow |
| Keyboard column resizing | Pass | ArrowRight on separator changed column widths while maintaining 3-column layout |
| CT detail navigation | Pass | CT1 opened its stored explanation, alternatives, importance, verification method and final source table |
| JavaScript console | Pass | Browser logs empty after tested real-paper interactions |
| Runtime offline dependencies | Static pass | Inline CSS/JS/JSON/images, no runtime API/CDN dependency; static verifier passed |
| Physical offline, direct file protocol, touchscreen | Unrun | Browser offline control unavailable; file protocol blocked by browser policy; no physical touch device used |
| All real-paper Figures individually cropped | Partial | Main Figures 1-4 inspected as extracted images; selected SI pages inspected. Other SI entries use explicitly unverified whole-page fallback rather than guessed crops |
| Independent scientific re-review | Partial | Main/SI source identities matched existing analysis hashes; 20 nodes, 30 relations and 8 CT items retained. Full independent scientific re-analysis and cross-document ordering verification are not claimed |

The private regression used the supplied main paper and SI for DOI 10.1021/acsnano.6c18235. It embeds 29 original Figure/Table assets. PDFs, images, graph JSON, private importer and real-paper HTML were kept outside the public repository and plugin archive. Only synthetic fixtures are public. New papers still require visual crop review and source-fidelity validation.

The crop correction addresses both source-region bounds and viewer clipping. Automatic margin expansion is not proof that a difficult multi-column or irregular Figure was correctly identified. Use full Figure/page context with unresolved status whenever a boundary cannot be inspected reliably.


## Current v1: wheel zoom, compact images and independent evidence dimensions

Plugin/package version is 1.0.0 and newly generated graph/report version is v1. Earlier private draft schema inputs remain readable but normalize to v1. Old version labels above describe historical test runs only.

Automated result: **59 tests passed**. Added coverage for independent evidence origin/directness/sufficiency, invalid categories, logical-relation consistency, required sufficiency rationale, directly supported computational claims in the modern contract, source-only asset pruning without analysis loss, no sufficiency guessing during import, and v1 plugin version. Existing local JPEG extraction and original-page crop checks passed. Static standalone packaging and JavaScript syntax verification passed. Synthetic variants regenerated successfully.

Actual Chrome tests exercised pointer-centered wheel zoom in both the Figure viewer and enlarged dialog. The viewer transform changed from scale 0.963719 to 1.73819 on wheel-up while page and viewer scroll remained zero. Reverse wheel and Fit worked. Enlarged-dialog wheel changed scale 0.384698 to 0.628891. JPEG Figure 4c was inspected visually: Time (ps), tick labels and the complete panel remained visible. Independent Calculation + Partial filters selected the intended R21 connection. Edge details displayed separate Origin, Evidence type, Logical relation, Directness and Sufficiency, plus stored Warrant, Assumptions, Alternative explanations and analyst attribution. Main Figure 4c and SI Figures S19/S20 were separate source-table rows.

At 390 px width, additional map filters initially exceeded the old fixed mobile map height. The map now sizes to its controls plus a 300 px graph; checked map bottom 860.25 px and analysis start 870.25 px, without overlap or horizontal document overflow. Browser console logs were empty. Temporary viewport override was reset.

Private source-preserving compact regression: prior HTML 20,562,850 bytes; current compact HTML approximately 5.13 MB (exact bytes may vary slightly with final template text). Source PDFs total 16,422,022 bytes. Asset inventory went from 29 to 23: all structured and manually reconciled text-only CT Figure references were retained. An intermediate 16-asset result was rejected because CT referenced additional SI Figures in prose. All 20 nodes, 30 edges and 8 CT items remain. Twenty-three original assets use locally rendered JPEG quality 82, 144 DPI, max long edge 1600 px, deduplicated in one registry. Base64 overhead is included in the reported standalone HTML size. No paper-derived content was placed in the public repository or plugin ZIP.

The requested 15 ps example is qualified on its particular connection: Experiment / Model-dependent estimate / Supports / Indirect / Partial. Related calculation and limiting connections preserve their own origins. Other private edge categories were reviewed against the retained evidence and qualifications; these are analyst annotations, not experimental reproduction or independent validation. Earlier scientific source-order and crop-review limitations remain explicit. Physical network-disconnected execution, direct file-protocol execution, and hardware touch remain unrun as previously recorded.


## Figure-only extraction correction

Removed the default full-body-page fallback from the current instructions. The extractor now rejects unapproved regions covering at least 90 percent of a page and retains an unavailable state with no image. A regression exercises rejection plus explicit approval of a synthetic dedicated Figure page. The 59-test suite passes. Smaller crop geometry does not establish freedom from body text; visual Figure-only review remains mandatory. Older page-fallback records above are historical, not the current delivery policy.
