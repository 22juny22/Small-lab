import base64
import importlib.util
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location('extract_ppt', ROOT / 'skills/small-lab-research-recorder/scripts/extract-ppt.py')
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class PptExtractionTest(unittest.TestCase):
    def test_selected_original_images_and_chart_xml_are_preserved_and_deduplicated(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = root / 'synthetic.pptx'
            image = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=')
            with ZipFile(source, 'w') as archive:
                for n in (1, 2, 3):
                    archive.writestr(f'ppt/slides/slide{n}.xml', '<slide xmlns:a="urn:a"><a:t>2026-12-01 axis 15 eV</a:t></slide>')
                    archive.writestr(f'ppt/slides/_rels/slide{n}.xml.rels', '<Relationships><Relationship Id="r1" Type="x/image" Target="../media/image1.png"/><Relationship Id="r2" Type="x/chart" Target="../charts/chart1.xml"/></Relationships>')
                archive.writestr('ppt/media/image1.png', image)
                archive.writestr('ppt/charts/chart1.xml', '<chart><axis>eV</axis></chart>')
            manifest = MODULE.extract(source, root / 'selected', [1, 3])
            self.assertEqual([s['slide_number'] for s in manifest['slides']], [1, 3])
            paths = [s['media'][0]['file'] for s in manifest['slides']]
            self.assertEqual(paths[0], paths[1])
            self.assertEqual((root / 'selected' / paths[0]).read_bytes(), image)
            self.assertFalse(manifest['visual_axis_preservation_verified'])
            self.assertFalse(manifest['date_inferred'])
            self.assertFalse(manifest['notion_upload_performed'])
            self.assertIn('axis 15 eV', manifest['slides'][0]['text'][0])
            self.assertEqual(len(list((root / 'selected').glob('*.png'))), 1)

    def test_external_relationships_are_not_downloaded(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = root / 'external.pptx'
            with ZipFile(source, 'w') as archive:
                archive.writestr('ppt/slides/slide1.xml', '<slide/>')
                archive.writestr('ppt/slides/_rels/slide1.xml.rels', '<Relationships><Relationship Id="x" Type="x/image" TargetMode="External" Target="https://example.invalid/image.png"/></Relationships>')
            result = MODULE.extract(source, root / 'out', [1])
            self.assertEqual(result['slides'][0]['external_relationships_skipped'], 1)


if __name__ == '__main__':
    unittest.main()
