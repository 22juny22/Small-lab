# Shared scientific text formatting

Use ordinary text characters plus true native superscript/subscript formatting in scientific writing and presentations. This user rule applies to drafts, translations, reviews, slide bodies, tables, captions, equations and speaker notes. Do not substitute Unicode script glyphs such as ₂, ³, ⁺, ⁻, ᵢ or ₙ.

Examples: CsPbI followed by ordinary `3` with subscript formatting; Pb followed by ordinary `2+` with superscript formatting; cm followed by ordinary `2` with superscript formatting. Keep Greek letters as ordinary Greek characters where appropriate. The degree sign is a normal unit symbol, not a script substitute.

PowerPoint: separate editable runs with baseline formatting. Word: native subscript/superscript run properties or a native equation. HTML: semantic `<sub>`/`<sup>`. Plain-text handoffs: ordinary characters plus explicit structured script metadata, such as `[{"text":"Pb"},{"text":"2+","script":"superscript"}]`. If the destination cannot display native formatting, say so and preserve metadata rather than using look-alike Unicode glyphs.

Verify the exported file: no Unicode script codepoints remain in scientific text and intended native run properties survive. Do not treat smaller type alone as superscript/subscript. Preserve original raw user quotes separately where exact source preservation is required.

Latest user rule: retain the surrounding specified font size for native superscripts/subscripts; do not apply additional size scaling. Use U+2212 for mathematical minus and U+2013 for ranges/dashes. PPT references follow the unnumbered gray journal-only style, independently of a manuscript journal’s own citation rules.
