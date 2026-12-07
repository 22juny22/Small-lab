# Scientific Reading runtime resources

The existing project skill remains at `skills/small-lab/scientific-reading/SKILL.md`. Its locally missing renderer, schemas, assets and references were recovered from the installed Scientific Paper Reader / dsh-deepread package, without replacing the existing skill instructions. Source package: `Plugin_8d4666b413488191bd49ad99fa236b8f/dsh-deepread`. The original MIT license and copyright are retained in `resources/LICENSE`.

`render.mjs` validates and renders the actual reader's semantic graph with the original Python renderer. It never fills a graph from the package's synthetic fixture. Missing source PDF/figure extraction is disclosed by the model adapter; the native text intake supplies only the original request and attached text. See `docs/execution-controls.md` for the available workflow and current validation scope.
