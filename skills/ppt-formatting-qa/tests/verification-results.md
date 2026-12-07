# Executed implementation verification — 2026-12-07

The following ten Python unittest methods passed against actual synthetic PPTX packages:

1. `test_positive_injected_errors`: same-role title font mismatch; 2 pt title displacement in an explicit baseline group; partial-word bold; wrong effective East Asian font; native subscript with duplicate size reduction; unequal same-row image spacing; reference color/size mismatch; excessive text-box overflow risk; generic TextBox overlap.
2. `test_negative_roles_emphasis_languages_and_intentional_overlap`: intentional title/body differences, whole-phrase emphasis, valid English/Korean/Greek fonts, topic containers and panel masks.
3. `test_greek_wrong_font`: Greek characters in Arial are identified against an explicit Times New Roman requirement.
4. `test_audit_preserves_source_and_not_fully_verified`: Audit Mode leaves source bytes unchanged; unperformed checks cannot become full PASS.
5. `test_fix_preserves_content_and_images`: approved property fixes create a separate package while preserving text, image bytes and object geometry; source overwrite is rejected.
6. `test_compare_detects_content_deletion`: loss of editable text is Critical.
7. `test_compare_detects_script_crop_and_transparency_changes`: removing native baseline, altering image crop or altering transparent-color effects fails regression even when plain text/image bytes remain identical.
8. `test_conflicting_profiles_never_reintroduce_global_rule`: A/B/A patterns in three slide types remain separate instead of reintroducing a discarded global value.
9. `test_visual_review_must_match_exact_file`: an independent visual record for another file hash is rejected; annotated/contact-sheet output is generated.
10. `test_partially_outside_text_frame_is_not_proven_information_loss`: partial text-frame boundary deviation is a reviewable risk rather than proven Critical content loss; wholly outside content remains Critical, and empty invisible text boxes do not create overlap findings.

The final complete run passed all ten methods in 1.076 s. Timings are environment-specific and are not a quality metric.

## Failures encountered and corrected

- A synthetic Korean-font injection initially appended a second `a:ea` element. The fixture was corrected to change the one effective element rather than weakening the positive test.
- Negative fixtures initially included source-template headers overlapping their test titles. Those unrelated headers were removed from the synthetic fixture; real overlap detection remains active.
- A generic `TextBox` name initially matched the decorative `box` shortcut. Classification now exempts only appropriate empty decorative containers/masks; ordinary text boxes retain typography and overlap inspection.
- Historical-profile conflict handling could reintroduce a value when a third slide type matched the first. A conflict set now preserves separated patterns.
- Regression comparison initially checked only plain text, media and geometry. It now checks per-character native baseline and picture blip-fill effects, including crop and transparent-color behavior.
- Safe fixes now require the exact source SHA recorded during inspection. Render-image hashes, when supplied, are checked before accepting per-issue independent visual resolutions.
- Localized Korean font names now share one canonical comparison across role, script-specific font and installation checks; `맑은 고딕`, `맑은고딕` and `Malgun Gothic` are accepted aliases.
- Actual slide review found partially outside text frames whose right-aligned/visible text remained fully readable. These geometry-only findings are now risks rather than fabricated Critical information loss. Valid independent per-issue resolutions are reflected in regenerated annotations; only unresolved findings remain highlighted.

## Limits retained in reports

Native PowerPoint TextRange2 bounds, actual font substitution, exact raster graph font points, rotated/flipped group bounds and complex chart/table inheritance are NOT VERIFIED by this adapter. Text overflow estimation is identified as an estimate. Visual review and resolved issue evidence remain separate from script completion; semantic changes to numbers, formulas, units, bibliography or scientific claims are not automatically applied. No test execution is represented as a real model or office worker run.
