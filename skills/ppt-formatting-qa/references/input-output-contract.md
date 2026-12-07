# Input, findings and ownership

## Input fields

| Field | Meaning |
| --- | --- |
| source_pptx | Actual saved local PPTX to inspect |
| user_reference_pptx | Zero or more actually located approved/historical PPTX files, labeled by authority and family |
| storyboard | Approved role/layout/emphasis/intentional-overlap evidence; never a substitute for inspecting source_pptx |
| original_user_requirements | Immutable request and later instructions with precedence/source IDs |
| style_profile | Confirmed and inferred role/family properties, uncertainties, overrides and provenance |
| inspection_mode | audit (default), fix (explicitly authorized), regression |
| output_directory | Private new output directory; avoid overwriting history |
| task_id | Dispatcher QA task ID |
| linked_requirement_ids | Many-to-many links to the user's requirements |

The CLI accepts `--source-pptx`, repeated `--user-reference-pptx`, `--storyboard`, `--original-user-requirements`, `--style-profile`, `--inspection-mode`, `--output-directory`, `--task-id` and `--linked-requirement-ids`. Storyboard and requirement paths are context pointers for the independent host reviewer; the deterministic script does not claim semantic understanding merely because it stores them. Record source hashes, mode, used profile and actual check coverage. Inspect `audit.py --help` before invoking new options.

`--style-profile` represents current explicit overrides, while `--approved-template-profile` supplies approved manual/template authority below those overrides. Without an explicit current profile, the project baseline is an approved baseline, not a new user instruction. Keep historical/source observations below the approved template. The extractor records detailed `object_observations` for paragraph/bullet/spacing, margins, vertical alignment, position, rotation and run properties; conflicting patterns remain visible by slide type rather than becoming one forced style.

## Role vocabulary

Presentation title; Slide title; Section title; Subheading; Body text; Primary bullet; Secondary bullet; Key finding; Figure caption; Figure panel label; Graph axis title; Graph tick label; Graph legend; Table header; Table body; Reference; Footer; Page number; Decorative element. Keep user role overrides. Unknown roles remain unknown/reviewable; geometry/name heuristics are inferred evidence, not certainty.

## Finding record

Every issue preserves `issue_id`, `slide_number`, `slide_id`, `shape_id`, `shape_name`, `text_excerpt`, `text_run_index`, `issue_category`, `severity`, `confidence`, `expected_value`, `actual_value`, `deviation`, `comparison_target`, `applicable_style_rule`, `evidence`, `recommended_fix`, `auto_fix_allowed`, `resolution_status`.

Use Critical for loss/clipping/scientific-meaning damage; Major for clear format/readability failures; Minor for small deviations; Suggestion for intent-dependent design choices. Evidence includes input hash, stable shape/part locator and the applicable style source. Explain whether geometry/fit evidence is exact, inferred or visual. A null run index applies to a shape-level issue, not an invented text run.

Return a structured handoff with issue IDs, assigned owner, exact source/hash, required change, linked requirements and whether it can be fixed without changing content. The PPT Builder owns format/layout production corrections. Writing owns meaningful text/emphasis decisions; Figures owns newly requested scientific diagrams; Reference Specialist owns bibliographic validity. Formatting QA checks the exact new file after the owning specialist saves it.

## Mode and result gates

Audit never writes a replacement deck. Fix writes a separate `reviewed.pptx` and `change-log.json` only for approved whitelist properties; regression compares before/after. Preserve source image hashes, slide order, object identities and exact science text. A user-authorized content/layout revision is a production step with explicit provenance; do not relabel it as a content-preserving QA fix.

Final labels: PASS, PASS WITH WARNINGS, FAIL, NOT FULLY VERIFIED. Critical/Major unresolved → FAIL; required checks absent/uncertain → NOT FULLY VERIFIED (unless a stronger FAIL already applies). A zero-error script result is not visual review. Record installation/font bounds/embedded graph text/Office-native validation and inaccessible style evidence as NOT VERIFIED where applicable.

For a `--visual-review` evidence file, record the exact `source_sha256`, observed `reviewer_agent_id`, all actually `inspected_slide_numbers`, and `status` of PASS or PASS WITH WARNINGS only after the independent host inspects the current renders. Retain concrete observations/issues separately. This JSON is a host attestation, not proof that the script looked at pixels or independently authenticated the reviewer. A synthetic fixture claiming review is a test input, not a real review. Supplied render filenames alone do not verify their relationship to the source file; the host must retain the source hash/rendering provenance. After Fix, prior-source visual evidence cannot approve the new file.

Use the visual evidence object's `issue_resolutions` array only for individually inspected findings on the exact file, with `issue_id`, `resolution_status` (false_positive, intentional, or resolved) and a concrete `evidence` explanation. The script does not dismiss Critical findings through this path. Include `rendered_image_sha256` (filename → SHA-256) where available. A bare PASS attestation does not automatically resolve every candidate. Preserve the separately reported `automated_and_visual_status` and overall `status`: native/unsupported checks can keep the latter NOT FULLY VERIFIED. Do not promote a partial pass in the final handoff.

Safe automatic fixes are narrowly limited to explicitly approved issue IDs and font-family/size/color changes where the correct value is confirmed. Position, bold intent, bibliography and scientific content are not silently rewritten. Regression checks can establish package text/image preservation within their implemented scope, but exact native rendering and meaningful authorization still require independent inspection.

Some renderers display PowerPoint's nonprinting editing guides. Preserve the user's view settings in the delivered deck. If a render-only copy hides guides, record both hashes and verify that only `ppt/viewProps.xml` changed; all slide, layout, master, media and image-effect parts must remain identical. Identify that derivation in the visual-review evidence instead of claiming a native PowerPoint rendering.

## Independent handoff prompt

```text
Inspect the actual saved file at source_pptx using ppt-formatting-qa. Read the original requirements, confirmed style profile and approved storyboard. Audit every editable run/object and render every slide. Preserve scientific text and intentional formatting. Report exact issue locations and observed/expected values in Korean, with task_id and linked_requirement_ids. Do not accept the builder's completion claim as evidence. Do not redesign or rewrite content. If fixes are explicitly requested, save a separate reviewed.pptx, record only approved property changes, rerender and compare before/after. Return unresolved issues and NOT VERIFIED checks; never declare PASS while Critical/Major findings or required unperformed checks remain.
```
