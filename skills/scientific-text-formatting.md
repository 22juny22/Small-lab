# Shared scientific text formatting

Mandatory for all Korean and English scientific documents, manuscripts, reports, proposals, cover letters, SI, figures, tables, slides, captions, and editable equations. Read this rule before composing and again before checking the actual exported artifact.

## Character-specific typefaces

Apply the latest explicit user mapping to editable scientific text: Latin/English letters and digits use Arial; Korean characters use Malgun Gothic (맑은 고딕); ordinary Greek letters use Times New Roman. Split mixed-language strings into native text runs while retaining their content and bold/italic emphasis. Set East Asian and complex-script font properties where supported. A valid inherited font is not an error. Preserve approved template-specific title/decorative treatments unless overridden. Existing bitmap lettering is not editable text; report any unverified or incorrect embedded lettering and do not claim it was changed.

## Native superscript and subscript — both Korean and English

Type ordinary baseline characters (e.g. digits 0–9, letters, signs) and apply the application's actual superscript/subscript property to the relevant character runs. Never substitute precomposed Unicode superscript/subscript digits, signs or letters, or merely decrease the font size to imitate scripts. Keep the surrounding specified font size in the run; let the native property control script placement and rendering. Retain script semantics during copy, revision, translation, conversion and export. Preserve ordinary Greek letters and degree symbols; these are not substitutes for scripts.

Examples, using plain-text script metadata:
- water: H + subscript("2") + O
- ionic charge: Fe + superscript("3+"); I + superscript("−")
- area: cm + superscript("2"); reciprocal time: ns + superscript("−1")
- indexed variables: k + subscript("1"); exponent: 10 + superscript("−3").
- For combined scripts, fractions, integrals and other structured mathematics, use a native equation object when appropriate; ordinary digits and true structural subscripts/superscripts inside equations.

Destination-specific implementation:
- DOCX / Word: separate editable runs with native superscript/subscript properties (e.g. python-docx run.font.superscript/subscript or OOXML w:vertAlign with superscript/subscript); use native equations for appropriate mathematics. Do not set an extra reduced font size for scripts.
- HWP/HWPX / Hancom Hangul: apply actual Hangul character-format superscript/subscript or native equation functions through the supported editor/format API. Verify the exported file retains the actual character property. If unable to create or inspect native properties, disclose the limitation; do not substitute Unicode scripts or claim success.
- PPTX / PowerPoint: native run baseline formatting or editable native equation structure.
- XLSX / spreadsheet: rich-text runs with native vertical alignment where supported; do not change numeric cell values into text just for appearance.
- HTML: semantic sub/sup elements or structured math, not Unicode look-alikes. Plain-text handoffs: ordinary characters plus explicit structured script metadata, e.g. [{"text":"Fe"},{"text":"3+","script":"superscript"}]. Preserve metadata and state limitations if the format cannot express native scripts. PDF is a rendering of source formatting; prefer a correctly formatted editable source when editable delivery is requested.

## Distinguish hyphen, minus sign and en dash

| Character | Unicode | Use | Examples |
| --- | --- | --- | --- |
| - | U+002D | Hyphen in compound words, prefixes, fixed identifiers and literal strings | time-resolved; pump-probe when used as a conventional hyphenated modifier; X-ray; p-type |
| − | U+2212 | Mathematical minus: negative values, subtraction, negative exponents and negative ionic charge | −5 ps; 3 − 2; exponent("−1"); Fe charge("2−") |
| – | U+2013 | En dash: numerical/temporal ranges, page and reference ranges, paired terms/relationships of equal weight | 20–60 °C; 420–530 nm; 1–3; electron–phonon interaction; acid–base reaction |

Word entry: type 2212 and press Alt+X for U+2212; Alt+0150 (numeric keypad) or 2013 + Alt+X for U+2013. Hyphen is the ordinary keyboard U+002D. Do not use a hyphen or en dash as a mathematical minus. For ranges containing negative endpoints, write e.g. −5 to +5 ps or −5–+5 ps if unambiguous and venue-appropriate; distinguish endpoint signs from the range separator. Preserve the literal spelling of official names, DOI, URLs, file paths, code, quoted source strings and identifiers; do not globally replace characters. Choose hyphen versus en dash in compound terminology by semantic function and established nomenclature/verified journal convention, not by appearance. If journal formatting conflicts with the user's explicit rule, flag it instead of silently changing it. Existing PPT reference style (unnumbered gray journal-only) remains independent from manuscript reference rules.

## Output verification

Inspect the actual saved editable file (text, native runs or equation structure, relevant tables/captions/headers/footnotes, and editable figure labels) and render where possible. Check each intended script occurrence and its normal baseline characters, no Unicode script look-alikes in newly authored scientific text, ordinary Greek letters, no unnecessary size scaling, correct U+002D/U+2212/U+2013 by context, and consistent font properties. Do not equate a screenshot with proof of native properties or a text scan with verification of a bitmap/embedded chart. Verify again after conversion or edits. Report scope, exact file/version, findings, what was actually inspected and NOT VERIFIED for unsupported/missing checks. Preserve original raw quotations/source data verbatim and report exceptions. For manuscripts also read [manuscript checklist](../shared/scientific-writing/manuscript-checklist.md).
