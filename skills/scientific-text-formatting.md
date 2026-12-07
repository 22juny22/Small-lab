# Shared scientific text formatting

## Character-specific typefaces

Apply the latest explicit user mapping to editable scientific text: Latin/English letters and digits use `Arial`; Korean characters use `Malgun Gothic` (`맑은 고딕`); ordinary Greek characters use `Times New Roman`. Split mixed-language strings into native text runs while retaining their content, bold/italic emphasis and native superscript/subscript properties. Set East Asian and complex-script font properties where the output format supports them; do not infer an error just because a direct Latin font property is absent and a valid theme/layout font is inherited. Treat the intentional differences between these character families as correct formatting, not inconsistent typography.

Keep the specified role size unchanged across these typefaces and across scripted digits/signs. Preserve the approved template's special title/decorative treatments unless the user overrides them. Existing bitmap figure lettering cannot be changed by a native text-run font setting: flag its legibility for visual review rather than claiming it was converted. Preserve this character-to-font mapping as structured metadata in plain-text handoffs.

Use ordinary text characters plus true native superscript/subscript formatting in scientific writing and presentations. This user rule applies to drafts, translations, reviews, slide bodies, tables, captions, equations and speaker notes. Do not substitute Unicode script glyphs such as ₂, ³, ⁺, ⁻, ᵢ or ₙ.

Examples: CsPbI followed by ordinary `3` with subscript formatting; Pb followed by ordinary `2+` with superscript formatting; cm followed by ordinary `2` with superscript formatting. Keep Greek letters as ordinary Greek characters where appropriate. The degree sign is a normal unit symbol, not a script substitute.

PowerPoint: separate editable runs with baseline formatting. Word: native subscript/superscript run properties or a native equation. HTML: semantic `<sub>`/`<sup>`. Plain-text handoffs: ordinary characters plus explicit structured script metadata, such as `[{"text":"Pb"},{"text":"2+","script":"superscript"}]`. If the destination cannot display native formatting, say so and preserve metadata rather than using look-alike Unicode glyphs.

Verify the exported file: no Unicode script codepoints remain in scientific text and intended native run properties survive. Do not treat smaller type alone as superscript/subscript. Preserve original raw user quotes separately where exact source preservation is required.

Latest user rule: retain the surrounding specified font size for native superscripts/subscripts; do not apply additional size scaling. Use U+2212 for mathematical minus and U+2013 for ranges/dashes. PPT references follow the unnumbered gray journal-only style, independently of a manuscript journal’s own citation rules.
