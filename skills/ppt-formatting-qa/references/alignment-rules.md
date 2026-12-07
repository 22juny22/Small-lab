# Alignment and spacing rules

Use points for comparisons and preserve source EMUs for exact patches. Extract left/right/top/bottom/centers, width/height, rotation, text margins and vertical alignment. Transform nested group coordinates to slide coordinates. For unsupported rotations/affine paths or unresolved chart bounds, mark the affected result NOT VERIFIED instead of pretending axis-aligned bounds are exact native text geometry.

Only compare objects intended to share alignment: an approved title rail, repeat-family footer, an explicitly aligned row, or figure/credit pair. Thresholds: 1 pt alignment deviation; 3 pt severe alignment; 2 pt repeated spacing; 2 pt or 2% repeated size; 0.5 pt font size. A raw coordinate difference between arbitrary shapes is not an error. Never snap all objects to a grid merely because they are near one another.

Treat containers surrounding text, white panel masks, process arrows, background decoration and asymmetrical layouts as intentional overlap where supported by the storyboard/profile. Distinguish those from text covering text, text spilling past a box, or figures hiding labels/data. Preserve graph axes, scale bars and legends.

Render every slide individually and inspect its final composition. The contact sheet supports cross-page inspection but cannot establish tiny-label readability. Record image dimensions and actual display scale. The user's target is graph labels approximately 1–2 pt smaller than the 13 pt body, but a raster image contains no trustworthy PPT font-point metadata: judge the visible result and state this limitation.

For synthesis, support editable process boxes/arrows and simple native pictograms based on approved scientific steps. QA checks their labels/flow/spacing and flags content doubts; QA does not invent the synthesis. Preserve standalone-slide explanations when a figure is reduced or a box moves. Varied page layouts are expected; repeated headers and references can share rails without forcing every body into identical columns.

Text source credits sit bottom left; figure credits sit directly beneath the relevant picture's right edge and are right aligned. Abbreviations gather bottom right. Cover subtitle and title visible left edges account for their separate text-box margins.
