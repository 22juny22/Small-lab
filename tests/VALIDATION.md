# Validation record

Date: 2026-12-04. Environment: Windows, Python 3.10.9, Node.js 24.22.3 and actual Chrome controlled through the available browser tool. Tests used synthetic fixtures only. No user paper, extracted paper text or private report was published or sent to the preview server.

## Automated regressions

```sh
python -m unittest discover -s tests -v
python tests/make_browser_fixtures.py <temporary-output-directory>
python scripts/verify_html.py <temporary-output-directory>/standard.html
```

Result: **26 tests passed**. All five fixture variants rendered and passed the static packager and Node.js syntax check. Covered many-to-many relationships, typed details, inventory omissions, invalid/duplicate IDs, unknown endpoints, self-links, dependency cycles, missing conditions/evidence/review records, main/SI mismatches, unreviewed direct evidence, computational evidence classification, overlapping/nonconsecutive groups, unknown fields, theory-only papers, explicit incomplete review, atomic failure behavior, deterministic rendering and hostile-string JSON round trips.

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

Final browser checks repeated the corrected dense-group labels/reset and the 390 px drawer after the last behavior changes. Static checks and all 26 tests were rerun after formatting. No automatic machine check is claimed to establish the truth of a scientific interpretation.

## Preserved modes and provenance

The quick, map, feynman and book output definitions remain as before. Shared English analysis/Korean delivery and evidence-first rules remain in force. Map/Feynman references and LICENSE retained their previous Git blob hashes:

- `references/knowledge-map.md` — `74e15002cef699a2ec583c4b73f8362502190694`
- `references/feynman.md` — `ad6e3788d33c5f69f72d3af385e9b526e6404e2b`
- `LICENSE` — `74c9ecbbd0e17fd3bf29bbf724003a3457876b8f`

The new template has a fixed two-column SVG layout with target-barycenter ordering and separate dependency lanes. This reduces common crossings but does not mathematically minimize crossings for arbitrary graphs. Dense full overviews intentionally show all nodes; stage filtering refits the selected neighborhood to a readable size. Inspect each new paper's actual layout before delivery.

External design sources and license reviews are recorded in `references/design-sources.md`. The implementation copies no code from those five projects. A temporary official js-beautify v1.15.4 formatter was used for readability; it is not shipped or required by the skill/runtime.
