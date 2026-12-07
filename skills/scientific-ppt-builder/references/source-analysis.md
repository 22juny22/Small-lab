# Source analysis and limits

## Correction after actual user review
The first homework implementation failed the user's style despite reusing the header: it had no paper images, no native bullets, internal R-tag citations and enlarged numerical callouts. Do not treat its earlier package/render checks as user-style approval. Re-read actual source paragraph properties and add mandatory style gates plus builder preflight checks. The corrected artifact uses native Wingdings bullet properties, native superscript citation runs, normal-size numerical text and cited original paper figures. Validate style separately from scientific factual review.

## User sources
Read both supplied prompt files in full (595 and 714 lines). Inspect 11 PPTX packages, 101 slides; render all 101 and inspect each deck contact sheet. The catalog records filenames, sizes, slide counts and SHA256, not private research content. Reference figures are not scientific evidence for new presentations. Some images/OLE objects are missing in the development renderer despite remaining in source PPTX: package preservation and native rendering must be checked separately.

Adopt: actual turquoise/navy custom geometry; 18 relationship-based archetypes; stable families; editable objects; local citations; profiles; rich scientific typography; approval and provenance handoffs. Override earlier interpretation: Scientific Writing owns the presentation script. PPT production only inserts the approved supplied script, and reports missing scripts upstream.

## External implementation references
No external implementation code was copied. The bundled Python helpers are original. User presentation style overrides generic design defaults.

|Source|Adopted principle|Excluded / verification limit|License checked|
|---|---|---|---|
|[Anthropic pptx](https://github.com/anthropics/skills/tree/main/skills/pptx)|Template and OOXML preservation, render/fix workflow|Generic design rules conflicting with user template|Apache-2.0 at skills/pptx/LICENSE.txt|
|[OpenAI pinned slides](https://github.com/openai/skills/tree/e6afb0d74cc75d220df2faf3dd6c635c2dc6a108/skills/.curated/slides)|Installed current Presentations guidance used for editable production/rendering|Exact pinned page unavailable; do not claim it was read|Pinned license not verified|
|[K-Dense scientific-slides](https://github.com/K-Dense-AI/scientific-agent-skills/tree/main/skills/scientific-slides)|Scientific evidence and references|Whole-slide image generation, forced image APIs, generic density|License not verified; no copied code|
|[MiniMax pptx-generator](https://github.com/MiniMax-AI/skills/tree/main/skills/pptx-generator)|Template reuse and production QA|Generic widescreen/fonts/cards|Root MIT|
|[siril9 presentation-skill](https://github.com/siril9/presentation-skill)|Source-first structured specification and rebuild/QA|Generic layouts conflicting with user deck|MIT|
|[DmcforSpc pptskill](https://github.com/DmcforSpc/pptskill)|No implementation principle claimed|Repository content could not be verified sufficiently|Not verified; no copied code|

## Privacy
Original decks, prompts, slide renders and research-text extraction remain in `.small-lab-runs/`, which is ignored by this project. Sanitized templates exclude source pictures, research text, speaker notes, author and company properties. Never auto-publish unpublished material. Local file handling does not mean cloud inference is on-device: sending sources to a hosted model still transmits them to that provider.

## Latest explicit user specification
The subsequent 16-point correction supersedes earlier source inferences: no automatic script-size scaling, no numbered visible references, gray journal-only references with italic journal/volume and bold year, separate source anchors, justified mixed prose/bullets, consistent body typography, bottom-right abbreviations, topic containers, paper overview cover, editable white panel-letter masks and no scripts by default. Earlier numerical-superscript-reference examples are historical and must not drive new output.
