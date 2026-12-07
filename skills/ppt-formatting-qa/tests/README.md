# Executed synthetic verification

Run from the Small Lab project root:

```text
python -m unittest discover -s skills/ppt-formatting-qa/tests -v
```

Ten test methods passed on 2026-12-07. They create actual synthetic PPTX packages; these are not fixture research results or model responses.

| Case | Verification |
| --- | --- |
| Mixed same-role title font | Arial/Calibri mismatch detected at run level |
| Title displaced by 2 pt | Explicit same-baseline group detected |
| Bold split inside word | Mixed `ori` / `entation` detected, no automatic semantic fix |
| Korean font mismatch | Wrong effective `a:ea` detected; explicit Malgun Gothic accepted |
| Greek font mismatch | Arial Greek run detected; Times New Roman accepted |
| Native script double shrink | 13 pt base / 9.1 pt native subscript detected |
| Three figures with unequal gaps | Same-row homogeneous picture spacing detected |
| Reference color and size | Wrong gray and role-size detected |
| Overflow and overlap | Severe synthetic overflow risk and real generic TextBox overlap detected |
| Intentional differences | Different title/body roles, whole-phrase emphasis, multilingual fonts, white masks and topic containers not treated as those errors |
| Audit immutability | Source bytes unchanged; missing visual/native checks never become a full PASS |
| Approved safe fixes | New PPTX only; text, image bytes and geometry retained |
| Content deletion regression | Same package with deleted text fails |
| Native notation regression | Removing baseline with identical chemical text fails |
| Picture transformation regression | Changed crop or transparent-color effects with identical image bytes fail |
| Conflicting historical profiles | A/B/A slide-type patterns remain separated, no false global rule |
| Visual evidence version | Wrong PPTX SHA cannot authorize review; contact sheet generation tested |
| Geometry risk versus content loss | Partial off-canvas text-frame bounds do not prove Critical information loss; wholly outside content remains Critical and invisible empty text boxes are excluded from overlaps |

These tests do not certify PowerPoint-native TextRange2 bounds, actual font substitution, complex chart/table inheritance, scientific interpretation, or exact raster graph font points. Reports preserve those as NOT VERIFIED and the current adapter's overall outcome is NOT FULLY VERIFIED unless an unresolved Critical/Major issue requires FAIL.
