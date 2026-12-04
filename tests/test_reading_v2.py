"""Source-order, original-asset, structured-table, and migration regressions."""

import copy
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from render import build, validate
from migrate import migrate
from extract_figures import extract
from v2_fixture import fixture


class ReadingTests(unittest.TestCase):
    def setUp(self):
        self.data = fixture()

    def reject(self, change):
        change(self.data)
        with self.assertRaises(ValueError):
            validate(self.data)

    def test_v2_contract(self):
        validate(self.data)

    def test_no_remote_figure(self):
        self.reject(lambda d: d['figure_registry'][0]['image'].update(data_uri='https://example.com/image.png'))

    def test_no_scriptable_svg_asset(self):
        self.reject(lambda d: d['figure_registry'][0]['image'].update(data_uri='data:image/svg+xml;base64,PHN2Zz4='))

    def test_invalid_asset_signature(self):
        self.reject(lambda d: d['figure_registry'][0]['image'].update(data_uri='data:image/png;base64,YWJj'))

    def test_unknown_panel(self):
        self.reject(lambda d: d['inline_references'][0].update(panel_ids=['missing']))

    def test_unknown_figure(self):
        self.reject(lambda d: d['inline_references'][0].update(figure_id='missing'))

    def test_negative_figure_bounds(self):
        self.reject(lambda d: d['figure_registry'][0]['bbox'].update(x=-1))

    def test_panel_outside_image(self):
        self.reject(lambda d: d['figure_registry'][0]['panels'][0]['bbox'].update(width=2))

    def test_duplicate_figure(self):
        self.reject(lambda d: d['figure_registry'].append(copy.deepcopy(d['figure_registry'][0])))

    def test_missing_original_image(self):
        self.reject(lambda d: d['figure_registry'][0]['image'].update(data_uri=''))

    def test_unknown_node_reference(self):
        self.reject(lambda d: d['nodes'][0].update(figure_reference_ids=['unknown']))

    def test_ragged_table(self):
        self.reject(lambda d: d['nodes'][0]['presentation']['tables'][0]['rows'][0]['values'].pop())

    def test_unknown_quantity_kind(self):
        self.reject(lambda d: d['nodes'][0]['presentation']['tables'][0]['rows'][0].update(quantity_kind='measured_and_assumed'))

    def test_duplicate_source_sequence(self):
        self.reject(lambda d: d['nodes'][1]['source_order'].update(sequence=d['nodes'][0]['source_order']['sequence']))

    def test_evidence_numbering_cannot_be_reversed(self):
        first, second = self.data['nodes'][:2]
        first['source_order']['sequence'], second['source_order']['sequence'] = second['source_order']['sequence'], first['source_order']['sequence']
        with self.assertRaisesRegex(ValueError, 'order conflicts'):
            validate(self.data)

    def test_invalid_reference_span(self):
        self.reject(lambda d: d['nodes'][0].update(reference_spans=[{'field':'objective','start':0,'end':999,'reference_id':'F1a'}]))

    def test_migration_idempotent_and_nonmutating(self):
        original = copy.deepcopy(self.data)
        self.assertEqual(migrate(self.data), original)
        self.assertEqual(self.data, original)

    def test_unavailable_original_is_explicit(self):
        self.data['figure_registry'][0]['image'] = {'data_uri':'', 'width':0, 'height':0}
        self.data['figure_registry'][0]['extraction_status'] = 'unavailable'
        validate(self.data)

    def test_figure_source_mismatch(self):
        self.reject(lambda d: d['figure_registry'][0].update(document='si'))

    def test_build_contains_all_original_semantic_records(self):
        from verify_html import Page, verify
        import json
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'reader.html'
            build(self.data, path)
            page = Page()
            page.feed(path.read_text(encoding='utf-8'))
            payload = next(code for attrs,code in page.scripts if attrs.get('id')=='graph-data')
            self.assertEqual(json.loads(payload), self.data)
            verify(path)

    def test_extraction_failure_does_not_invent_image(self):
        figure = copy.deepcopy(self.data['figure_registry'][0])
        figure.pop('image')
        result = extract({'source_files':{'main':'missing.pdf'},'figures':[figure]}, ROOT)
        self.assertEqual(result[0]['extraction_status'],'unavailable')
        self.assertEqual(result[0]['image']['data_uri'],'')

    def test_duplicate_table_id(self):
        self.reject(lambda d: d['nodes'][0]['presentation']['tables'].append(copy.deepcopy(d['nodes'][0]['presentation']['tables'][0])))

    def test_plugin_archive_contract(self):
        from package_plugin import package
        import json, zipfile
        with tempfile.TemporaryDirectory() as folder:
            path = package(Path(folder) / 'plugin.zip')
            with zipfile.ZipFile(path) as archive:
                manifest = json.loads(archive.read('.codex-plugin/plugin.json'))
                self.assertIsInstance(manifest['interface']['capabilities'],list)
                self.assertIn('skills/scientific-paper-reader/assets/reading-ui.js', archive.namelist())
                self.assertFalse(any('private-regression' in name or name.endswith('.pdf') for name in archive.namelist()))

    def test_local_original_pdf_rasterization(self):
        import shutil
        if not shutil.which('pdftoppm'):
            self.skipTest('Local Poppler unavailable')
        objects = [b'<< /Type /Catalog /Pages 2 0 R >>',
            b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 300] /Contents 4 0 R >>',
            b'<< /Length 29 >>\nstream\n0 0 1 rg 10 10 180 280 re f\nendstream']
        raw = b'%PDF-1.4\n'; offsets=[0]
        for index, content in enumerate(objects,1):
            offsets.append(len(raw)); raw += str(index).encode()+b' 0 obj\n'+content+b'\nendobj\n'
        xref=len(raw); raw+=b'xref\n0 5\n0000000000 65535 f \n'
        raw+=b''.join(('%010d 00000 n \n'%offset).encode() for offset in offsets[1:])
        raw+=b'trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n'+str(xref).encode()+b'\n%%EOF'
        with tempfile.TemporaryDirectory() as folder:
            Path(folder,'source.pdf').write_bytes(raw)
            figure=copy.deepcopy(self.data['figure_registry'][0]);figure.pop('image')
            figure['bbox']={'x':5,'y':5,'width':190,'height':290}
            result=extract({'source_files':{'main':'source.pdf'},'dpi':144,'figures':[figure]},folder)[0]
            self.assertEqual(result['extraction_status'],'unverified')
            self.assertEqual((result['image']['width'],result['image']['height']),(400,600))


if __name__ == '__main__':
    unittest.main()
