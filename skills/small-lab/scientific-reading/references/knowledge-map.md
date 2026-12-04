# Knowledge-map mode (map) — complete template

Organize the source into a claims–evidence–data–relations knowledge map. Follow the main skill's English analysis and Korean final-answer workflow.

## Output order

1. **Summary** — At most 100 characters.
2. **Core question** — The question the author attempts to answer, beyond the general topic.
3. **Core conclusions** — 1–3 claims.
4. **Claims and evidence table** — Use the fields below.
5. **Key data table** — Use the format below.
6. **Objections and limitations**
7. **Mermaid mind map** — Use `mindmap` syntax.
8. **XMind outline** — Tab-indented Markdown suitable for XMind import.
9. **Active recall questions** — Five questions.

## Claims and evidence — ten content categories

Classify each claim and provide evidence, location, confidence, and relations.

| Field | Requirement |
| --- | --- |
| type | One of core conclusion, supporting argument, cause/mechanism, fact, data, example, implicit premise, objection, limiting condition, actionable recommendation |
| claim | One-sentence claim or factual statement |
| evidence | Source evidence. If absent, write "The source provides no evidence." |
| source | Page or paragraph location, such as paragraph 3 or page 2 |
| confidence | Author intent, source facts and data, reasonable inference, or unverifiable |
| relations | Optional multiple relations chosen from supports, refutes, causes, explains, depends on, exemplifies, contrasts with, or limits. Identify the target using the opening words of its claim |

Markdown presentation example using placeholders only.

```markdown
1. [Supporting argument] <claim>
   Evidence — <source evidence and location> [Author intent]
   Relation — supports → <target claim's opening words>
```

## Key data table

Preserve the value with units, time, object, baseline, source, and location.

```markdown
- <value and units> · Time <range or unavailable> · Object <sample/system> · Baseline <comparison> · Source <document> · Location <page/paragraph>
```

## Four confidence categories and HTML colors

- **Author intent — green** — A claim explicitly expressed by the author.
- **Source facts and data — blue** — Facts or numbers directly reported in the source.
- **Reasonable inference — amber** — A source-based inference that is not explicitly stated.
- **Unverifiable — red** — Material without support in the source or originating outside it.
