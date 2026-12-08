# Paper Reader runtime resources

Canonical Chat command: `@small-paper-reader`. Existing DeepRead skill identity and resources remain unchanged; `@small-paper-mapper` selects the standalone cross-paper skill at ../../skills/small-lab-paper-mapper/SKILL.md.

The existing project skill remains at `skills/small-lab/scientific-reading/SKILL.md`. Its locally missing renderer, schemas, assets and references were recovered from the installed Scientific Paper Reader / dsh-deepread package, without replacing the existing skill instructions. Source package: `Plugin_8d4666b413488191bd49ad99fa236b8f/dsh-deepread`. The original MIT license and copyright are retained in `resources/LICENSE`.

`render.mjs` validates and renders the actual reader's semantic graph with the original Python renderer. It never fills a graph from the package's synthetic fixture. Missing source PDF/figure extraction is disclosed by the model adapter; the native text intake supplies only the original request and attached text. See `docs/execution-controls.md` for the available workflow and current validation scope.

## Deferred native library integration

Marker `SMALLLAB_NATIVE_STORAGE_V1 / LITERATURE_READER_MAPPER`: see [future native storage requirements](../../docs/future-native-storage.md). Future installed Small Lab should register persistent Reader HTML and graph JSON with shared analysis IDs and relative paths; the independent Mapper should read those structured graphs and link back to the original HTML. Standalone Mapper now accepts explicitly selected graph JSON/HTML; automatic native indexing and storage remain deferred and are not implemented by the current Reader renderer.

Paper Mapper production use is local Small Lab only. Web Chat retains individual Reader HTML/JSON and bibliography for later local import; it does not execute Mapper. The existing standalone engine is a developer component; automatic local library integration remains deferred.
