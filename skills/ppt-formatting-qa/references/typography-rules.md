# Typography rules

## Role and family first

Compare presentation titles, slide titles, section titles, subheadings, body, primary/secondary bullets, findings, captions, panel labels, graph labels, table cells, references, footers, page numbers and decoration in separate peer sets. Also separate cover, section divider, content, figure-oriented and comparison families. A white header, black body, gray reference and colored template stripe are intentional role differences.

Resolve actual font family for Latin, East Asian, complex script and symbol mappings where the package supports it. Preserve theme tokens and the property source as well as the resolved value. Inspect individual runs and paragraph defaults; track master/layout/placeholder/list-level inheritance. If the resolver cannot determine an effective value, record NOT VERIFIED. Do not force a typeface merely because `a:rPr` lacks a direct override. Installed-font availability and substitution require evidence from the current machine/native renderer.

## Bold and other emphasis

Inspect mixed formatting within words, isolated bold punctuation, accidental run transitions and same-level heading differences. Treat a mixed word as a candidate: chemical formatting, variables and intentional inline emphasis may justify it. Use storyboard/user emphasis spans as higher-priority evidence. Preserve important explanatory text in standalone submissions. Never decide scientific importance by counting bold characters. Excessive bold and parallel-emphasis differences are review suggestions unless the intended spans are explicit.

Inspect italic, underline, color, character spacing, line/paragraph spacing, bullet type and indentation as role-based properties. Each run's scientific baseline and font size are separate values. Reference journal/volume italics and year bold are expected, not inconsistent body styling.

## Confirmed current user style

- The latest explicit rule sets English letters/digits to Arial, Korean to 맑은 고딕 (Malgun Gothic), and Greek characters to Times New Roman. These intentional script-family differences are not inconsistent-font errors. Use native run/script mapping and preserve symbols that inherit a confirmed specialist font. Ordinary body is 13 pt and black; template title colors stay intentional.
- Main titles in Title Case; subtitles and subheadings in sentence case. Case decisions may involve scientific names and acronyms; report uncertain changes instead of rewriting text automatically.
- The current manually edited reference specifies 16 pt explanatory headings with 13 pt body and 10.5 pt total/content page marking. This replaces the older generated deck's 14 pt explanatory-heading baseline. Keep template header typography as a separate role; do not apply 16 pt to every title.
- Selected important phrases bold; combine real bullets for parallel statements with short prose for explanation.
- Topic outlines use source turquoise `44C1C4`; gray `808080` is for references, not a new topic palette.
- Justified body where appropriate; preserve Latin words intact and allow wider containers/reflow instead of artificial intra-word splitting.

User instructions later in the conversation override these stored values. Historical source PPTs are style evidence, not permission to publish their contents.
