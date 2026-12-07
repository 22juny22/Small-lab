# Paper Mapper v1 — input and relation contract

Manifest JSON is private. All paths relative to an explicitly selected `workspace_root` (relative to manifest directory; default "."), no arbitrary disk scan. Output must be a new directory within the authorized root. Example (synthetic IDs only):
```json
{
 "workspace_root": ".",
 "title": "Research map",
 "mode": "integrated",
 "papers": [
  {"paper_id":"P1","analysis_id":"A1","graph_path":"reader/p1.json","html_path":"reader/p1.html","reference_coverage":"partial","references":[{"doi":"10.1234/example2","status":"verified","locator":"Reference 12, inspected list"}]},
  {"paper_id":"P2","analysis_id":"A2","graph_path":"reader/p2.json","html_path":"reader/p2.html","reference_coverage":"unknown","references":[]}
 ],
 "citing_works": [],
 "relations": []
}
```
Select two to 200 actual Reader analyses; duplicate normalized DOI is rejected, select one analysis version. DOI-less records need stable paper IDs; no invented DOI. Preprint/final versions are distinct unless explicitly reconciled. If HTML path not supplied, show unavailable. Reader graphs carry their actual title, DOI, core thesis, concepts, node IDs, source verification. Actual references are supplemental inputs because the Reader schema does not contain a full bibliography.

## Bibliographic and similarity edges

- cites: directed from citing paper to cited paper, from a reference entry marked verified with actual locator. No assertion that citations endorse conclusions.
- bibliographic_coupling: common verified DOI references; score = intersection size / sqrt(observed reference counts product), not scientific confidence. Partial reference sets can bias it.
- co_citation: distinct observed citing works referencing both papers. Selected papers themselves can serve as witnesses. Optional citing_works entries {work_id,doi,status:"verified",locator,references:[{doi,status:"verified",locator}]}; source inspect actual. Count is bounded to observed corpus, not global citation counts.
- shared_concept: exact normalized Reader core-concept labels, candidate only. Not embedding semantic similarity or quantitative correlation. No automatic scientific inference from it.
- scientific relation: supplied by actual analyst/host based on inspected evidence, not automatic from graph degree, text similarity or citation.

Scientific example shape (synthetic placeholders; not actual evidence):
```json
{"source":"P1","target":"P2","source_node":"E1","target_node":"A1","type":"supports","status":"unverified","basis":"Specific comparison","warrant":"Why the evidence addresses the claim","conditions":"Comparable conditions and differences","limitations":"Scope of the evidence","directness":"indirect","sufficiency":"partial","assumptions":["explicit assumption"],"evidence":[{"paper_id":"P1","node_id":"E1","locator":"Figure 2"},{"paper_id":"P2","node_id":"A1","locator":"Discussion"}]}
```
Use actual node IDs and source locators. Allowed scientific types: supports, contradicts, limits, extends, depends_on (directed from source toward target), similar_method, similar_topic (undirected). For depends_on, source relies on target; for extends, source extends target; for supports, source evidence supports target claim. Multiple relation types or distinct endpoint node pairs can link two papers. Reviewed requires both Reader source-verification statuses verified; this is a structural check, not independent verification of the cited locator. Directness direct/indirect/not_assessed; sufficiency sufficient/partial/insufficient/not_assessed. Unverified is visibly dashed; claims may remain unverified despite a verified Reader. Store actual reviewer reasoning, not fabricated proof. No scientific relationship if no adequate basis.

## Output and visualization
Map JSON retains analysis IDs, SHA-256 of input graphs, paper and relation records, source locators, warnings and HTML paths. HTML embeds only map data, no figures/full PDF by default; local report links resolve relative to the output directory. Offline without CDN or API access. Automatic deterministic spring/repulsion/centering and collision avoidance, fixed defaults; animated initial convergence and reset. No force settings, no gravity sliders. Four modes, filters, search, pan/zoom, drag, node/edge details. Node sizes reflect incident relation counts, not external citation counts. Multiple edges rendered as arcs. Layout weights are visual only. Map up to 200 selected papers and 12,000 edges; large/dense SVG maps can be slow; narrow corpus. Avoid exposing private data in shared artifacts. Persist native storage and path migration later per existing marker.
