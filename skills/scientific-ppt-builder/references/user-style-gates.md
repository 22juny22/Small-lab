# Mandatory user style · latest specification

Latest layout correction: avoid a fixed side-by-side arrangement. When side columns create scattered gaps or inhibit reading, put the wide figure at top and explanatory sections underneath in order. Submitted decks without scripts need fuller scientific explanations on the slide and selective phrase-level bold. See layout-selection.md; this does not authorize filler or oversized statistics.

1. Native subscript and superscript baseline only, using the surrounding font size. No separate manual font reduction and no Unicode script substitutes. Verify `a:rPr@sz` stays equal to the base run.
2. Mathematical minus = U+2212; ranges and dashes = U+2013. Ordinary compound-word hyphens remain hyphens.
3. References: gray #808080; no authors, numbers, inline markers or visible figure/panel locators. Journal italic, year bold, volume italic, pages/article number regular. Example structure: *Nat. Commun.* **2026**, *17*, 6840. Use real bibliographic metadata, never example placeholder years.
4. Body references: bottom left, left aligned. Figure credits: directly below the figure at its right edge, right aligned. These are separate anchors. Keep full authors/DOI/figure IDs in the private manifest or source-only notes.
5. No filler captions. Preserve useful scientific interpretation; omit descriptions merely announcing that a figure contains structures/energy levels.
6. Justify body paragraphs, disable intra-word Latin wrapping, and adjust box width/height/wording at the same font size. Inspect actual render for broken words such as h / ole. Do not repair a single line by making its font inconsistent.
7. Single consistent body font and size. Keep numerical values at body size. Journal italics/year bold are intentional reference styling, not a different font face.
8. Put abbreviations together at bottom right. Give genuinely different topics clear native box/container boundaries.
9. Mix appropriate native bullet phrases and unbulleted statements. No mandatory bullet on every content slide. Preserve the source deck's native Wingdings v bullet where used.
10. Include an actual relevant paper overview/abstract figure on the cover with a figure credit. Include original paper evidence on content slides. Do not substitute a made-up diagram for unavailable evidence.
11. Mask unwanted original panel letters using editable white rectangles, preserving source bytes and leaving axes, scales and observations visible. Visually verify mask coordinates.
12. No scripts by default. `include_speaker_notes:false`; do not ask Scientific Writing for one or flag its absence. If explicitly requested later, Scientific Writing owns it. Source-only notes do not count as a script.

Latest user instructions supersede the earlier numbered-reference and all-bullet implementation. Evaluate these properties separately from scientific validity and package integrity.


## Palette, hierarchy and variety correction
Use the source palette deliberately: topic outlines use turquoise `44C1C4`, not unrelated gray. Use black `000000` for ordinary body copy; retain navy/turquoise in the template headers and gray for references. Align the cover subtitle's visible left edge with the cover title's visible left edge, accounting for native text margins. Set major slide titles in Title Case and subtitles/section headings in sentence case. Select native bullets for lists of conditions, results or alternatives; retain short prose for explanation. Vary compositions according to content (overview with paired explanations, evidence with results list, sequential synthesis, large primary plot); never repeat one layout across the whole deck. For figures, target labels only 1–2 pt below body type. Prefer one enlarged relevant panel over several miniature panels, preserve source pixels and scientific evidence, and disclose any remaining tiny original annotations rather than declaring them readable.
