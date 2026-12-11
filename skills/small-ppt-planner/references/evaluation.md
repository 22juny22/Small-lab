# Self-evaluation (fix, then record)

Answer each question; if the answer is no, change the storyboard and record `fixed` with what changed. Use `warn` only for issues that need the user (e.g. missing data).

| ID | Question |
|---|---|
| E01 | Are the purpose and the core message clear? |
| E02 | Does the first slide's single image represent the study (or is the topic-list cover justified)? |
| E03 | Is the introduction no longer than needed (1–2 slides, reason if more)? |
| E04 | Is the slide order logical (narrative_arc matches narrative_prose)? |
| E05 | Does every slide have a clear reason to exist (deletion test)? |
| E06 | Do figures and data support each key message? |
| E07 | Does every scientific claim have appropriate evidence or a pending request? |
| E08 | Are observation, interpretation, hypothesis and plan kept apart? |
| E09 | Is unnecessary repetition removed (figure vs body vs conclusion)? |
| E10 | Is the user's existing PPT style reflected (references/user-style.md)? |
| E11 | Is the information density per slide appropriate (text ≈ 20–40 % of area, figures first)? |
| E12 | Can the Builder implement it without new content decisions? |

The automatic validator (`scripts/validate.mjs`) covers the mechanical part of E02, E03, E07, E08 and E12 and writes its result to `validation_results.automatic`.
