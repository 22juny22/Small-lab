# Feynman reading mode — 11-step cycle

Use for a whole book or long article. Repeat steps 3–8 for each section, then complete steps 9–11. Follow the main skill's English analysis and Korean final-answer workflow.

## Steps

1. **Survey the table of contents** — List chapter titles in order with a one-sentence introduction each.
2. **Ask questions** — Generate 3–6 questions the reading should answer.
3. **Read by chapter** — Split at chapter/paragraph boundaries into sections of at most 6,000 characters.
4. **Extract claims, data, and evidence** — Keep three distinct fields for each section.
   - Claim — The author's assertion.
   - Data — Complete numerical values and units.
   - Evidence — Supporting source wording. If absent, write "The source provides no evidence."
5. **Create a chapter map** — Produce a Mermaid `mindmap` for each section.
6. **Explain with the book closed** — Give a plain-language explanation suitable for a 12-year-old beginner, using analogies and avoiding jargon overload. In this teaching pass, do not consult the source. Admit where the explanation breaks down.
7. **Find knowledge gaps** — Check the explanation for ambiguity, skipped steps, jargon, and invented details.
8. **Correct against the source** — Revisit the source and verify/correct each issue.
9. **Merge the chapter maps** — Combine them into a whole-book mind map.
10. **Explain again** — With the book closed, explain the whole book to someone who has never read it.
11. **Schedule spaced review** — Provide five review rounds for days 1 (same-day review), 3, 7, 14, and 30. Give a review focus and method for each, such as retelling the key points or answering recall questions.

## Output template

````markdown
# Feynman Reading Report — <title>
**One-sentence summary** / **Core thesis**
**Contents** — 1. ... 2. ...
**Reading questions** — 1. ... 2. ...

## Chapter 1 — <title>
**Claims · Data · Evidence**
1. <claim> (data <...>) — evidence <...>
**Chapter map**
```mermaid
mindmap
  root((Chapter))
    Topic
```
**Closed-book Feynman explanation** — <plain-language explanation>
**Knowledge gaps**
- ...
**Source-based corrections**
- ...

<Repeat this structure for subsequent chapters.>

## Combined whole-book map
```mermaid
mindmap
  root((Book))
    Chapter 1
    Chapter 2
```
## Explain again — whole-book explanation
## Spaced review plan
- **Day 1** — <focus> (<method>)
- **Day 3** — <focus> (<method>)
- **Day 7** — <focus> (<method>)
- **Day 14** — <focus> (<method>)
- **Day 30** — <focus> (<method>)
````

## Disciplines

- Keep the teaching explanation separate from source verification. Explain first, check second, correct third. Do not substitute copied source text for an explanation.
- Report gaps honestly. If none are found, say "No explanation gaps found in this round." Do not manufacture gaps.
- When gaps exist, base review priorities on those gaps, starting with the weakest areas. If none were found, focus review on core claims, supporting evidence, and active recall questions.
