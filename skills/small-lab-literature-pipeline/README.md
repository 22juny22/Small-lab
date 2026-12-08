# Literature Pipeline v1
`@small-literature <research topic or requested corpus>` runs Searcher → per-paper Reader **deep** → Searcher citation verification → Mapper **integrated** (extend accessible existing map) → review. It is a team-level workflow, not a new seat. Default 3–5 relevant new papers, flexible by relevance/access and explicit count. All individual role commands remain unchanged.

Current implementation: Web Chat sequential skill orchestration and explicit entry routing. Read SKILL.md for exact rules and artifact boundaries. Existing Paper Mapper CLI constructs/render maps from explicit manifests; the host obtains real source content and prepares scientific relationship assessments. Not an autonomous local downloader, executable end-to-end runtime, or native agent launcher.

Future native implementation: SMALLLAB_NATIVE_STORAGE_V1 / LITERATURE_READER_MAPPER / LITERATURE_PIPELINE_ACCUMULATE. Existing reports and maps are accumulated within the selected project/library scope; output is versioned and deduplicated. Missing prior map or source access is explicit, not simulated.
