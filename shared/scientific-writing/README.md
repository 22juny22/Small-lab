# Scientific Writing Team

Four writing roles and the literature team's Paper Searcher (formerly Reference Manager) share a local manuscript store. Legacy worker identity writing-4 is unchanged for history and native office compatibility. Open the office, select a writing employee, then choose **전문 작업 패널 열기**. Or run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/start-workers.ps1 -Worker reviewer
```


`node shared/scientific-writing/cli.mjs --help` lists create/save/show/record/reader-import/generate/discover/doi/citations/export/audit. Each command reads a UTF-8 input JSON; `--state-dir` selects an isolated private directory. Default is SMALL_LAB_DATA_DIR if set, otherwise an existing LOCALAPPDATA/SmallLab/workers database if present, otherwise .small-lab-runs/workers inside this project. No public template writes private manuscripts into skills/. SQLite preserves original sources, manuscript versions and journal of record changes. Copies and backups of the runtime directory must be treated as private too.

Create example (synthetic):

```json
{"manuscript_title":"Synthetic draft","original_user_prompt":"한국어 초안을 작성해줘","document_type":"proposal","language":"ko"}
```

Save example (use the actual returned manuscript_id):

```json
{"manuscript_id":"MS-returned-id","expected_version":0,"modified_by":"korean","reason":"Initial draft","paragraphs":[{"paragraph_id":"P1","section_id":"plan","text":"제공된 조건을 비교할 예정이다."}]}
```

For exact split/merge lineage use the CLI's previous_paragraph_ids for each paragraph. The simple textarea UI conservatively links each new paragraph to all previous paragraphs and labels this as a whole-text revision, not exact sentence alignment. Role outputs can be imported manually; an imported provenance label is not proof of live generation. The model runner records actual proposal response IDs server-side; model proposals are reviewed/saved separately.

Evidence and argument records are added through `record`. `reader-import` accepts normalized EvidenceLedger JSON, not arbitrary Reader HTML. Recorder experiment/run IDs are validated against the same store. A supplied evidence verification label is a recorded assertion, not an independent source-verification engine. Current UI displays these records but detailed editing/import is via CLI/Codex. Reference manager v2 uses claim-level search instructions, Crossref metadata discovery (discover CLI) and DOI metadata lookup, stable reference IDs, final-order citation rendering and BibTeX/RIS/CSL JSON exports. Word/Zotero field modification and OpenAlex/Semantic Scholar adapters are not implemented. Journal profiles are explicitly unverified publisher templates until exact official instructions are checked.

Read contract.md, style-guide.md and source-analysis.md for boundaries. Preview dispatcher never runs these workers. Writer/reviewer selection does not automatically run all five.

For metadata discovery, use `node shared/scientific-writing/cli.mjs discover input.json` with `{"query":"public search terms","limit":10}`. Never submit private drafts or experimental data as search queries. Results are metadata candidates, not verified scientific evidence. Test with `node --test skills/small-lab-reference-manager/tests/discovery.test.mjs`.

Writing Architect v3 supports abstract, introduction, results, discussion, results-discussion, conclusion, manuscript and proposal profiles. New Architect outputs include section_design; the old schema_version 2 ArgumentMap is still readable. The section validator checks declared profile, explicit options, required checks and references, not scientific truth. See `skills/small-lab-writing-architect/references/architecture-v3-sections.md` and run `node --test skills/small-lab-writing-architect/tests/*.test.mjs`.

Bilingual Writer v2 uses shared `bilingual-writer-v2.md` and language-specific guides. Direct commands: `@small-writing-korean` / `@small-writing-english` with draft, revise, compress or style. `style` returns a candidate profile, not approved rules; the existing private profile record mechanism remains explicit. Standalone generate includes `explicit_writer_mode` (null when inferred) and saves a proposal only. Pipeline 6/draft and 8/english keep their original modes and use draft operation. The existing collaboration bridge remains Korean-only; English is supported by standalone translator and the receipt-driven pipeline when actual host specialists are available. Run `node --test shared/scientific-writing/writer-modes.test.mjs` for explicit routing checks; this does not establish semantic writing quality.

Paper Searcher owns all literature search and citation verification. New public command `@small-paper-searcher`; legacy `@small-writing-reference` remains a compatibility alias. Existing references role, skill path, schemas, and writing-4 history are unchanged.
