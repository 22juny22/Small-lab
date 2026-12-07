# Paper Mapper v1

Standalone offline cross-paper map builder. `@small-paper-mapper` defaults to integrated; citation, similarity, argument select views of the same map. No force settings in UI.

```bash
node skills/small-lab-paper-mapper/scripts/cli.mjs /private/work/manifest.json /private/work/map-output
node --test skills/small-lab-paper-mapper/tests/mapper.test.mjs
```

Read references/relationship-contract.md for manifest. Use selected actual Paper Reader graphs and optional HTML, verified reference lists, and analyst-assessed cross-paper relations. Input and output must stay in authorized workspace. Produces map.html + map.json, refuses existing output directory. No network or model calls in CLI. Host skill performs evidence assessment and prepares manifest with actual source access. No automatic full bibliography extraction, OpenAlex integration, semantic embeddings, or scientific relation inference in the deterministic engine. No native EXE integration yet. Existing reader graph schema accepted 1.0/2.0 (basic shape checked; original full schema verification remains Reader responsibility). Fixed custom spring layout, no external dependencies. Conceptual references: [D3 force simulation](https://d3js.org/d3-force/simulation), [Obsidian Graph View](https://help.obsidian.md/plugins/graph), [ForceAtlas2 paper](https://doi.org/10.1371/journal.pone.0098679), [Connected Papers](https://www.connectedpapers.com/). No third-party source copied or packaged; custom implementation, not D3 or ForceAtlas2 itself. Synthetic tests are not scientific validation. Native shared library storage and automatic file indexing are deferred under SMALLLAB_NATIVE_STORAGE_V1 / LITERATURE_READER_MAPPER.
