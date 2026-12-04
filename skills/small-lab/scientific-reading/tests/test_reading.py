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
from reading_fixture import fixture


class ReadingTests(unittest.TestCase):
    def setUp(self):
        self.data = fixture()

    def reject(self, change):
        change(self.data)
        with self.assertRaises(ValueError):
            validate(self.data)

    def test_reader_contract(self):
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
            blocked=extract({'source_files':{'main':'source.pdf'},'figures':[figure]},folder)[0]
            self.assertEqual(blocked['extraction_status'],'unavailable')
            self.assertIn('Full-page replacement rejected',blocked['note'])
            self.assertEqual(blocked['image']['data_uri'],'')
            result=extract({'source_files':{'main':'source.pdf'},'dpi':144,'figures':[figure],'full_page_figure_ids':[figure['id']]},folder)[0]
            self.assertEqual(result['extraction_status'],'unverified')
            self.assertEqual((result['image']['width'],result['image']['height']),(400,600))

    def test_independent_origin_directness_and_sufficiency(self):
        edge=self.data['edges'][0]
        edge.update(evidence_origin='literature',evidence_type='prediction',directness='direct',
          evidence_sufficiency='insufficient',sufficiency_reason='Synthetic claim scope is not established by this evidence.')
        validate(self.data)

    def test_unknown_origin(self):
        self.reject(lambda d:d['edges'][0].update(evidence_origin='model'))

    def test_logical_relation_is_independent_but_consistent(self):
        self.reject(lambda d:d['edges'][0].update(logical_relation='refutes'))

    def test_sufficiency_requires_rationale(self):
        self.reject(lambda d:d['edges'][0].update(evidence_sufficiency='partial',sufficiency_reason=''))

    def test_modern_computational_claim_can_have_direct_evidence(self):
        node=next(n for n in self.data['nodes'] if n['type']=='calculation')
        edge=next(e for e in self.data['edges'] if e['source']==node['id'])
        edge.update(relation_type='direct_support',evidence_origin='calculation',directness='direct',
          evidence_type='prediction',evidence_classification='source_facts')
        validate(self.data)

    def test_prune_only_unused_assets_not_analysis(self):
        from optimize_assets import referenced_assets
        data=copy.deepcopy(self.data)
        unused=copy.deepcopy(data['figure_registry'][0]);unused['id']='unused'
        data['figure_registry'].append(unused)
        data['inline_references'].append({'id':'unused-ref','label':'Unused','figure_id':'unused','panel_ids':[]})
        result=referenced_assets(data)
        self.assertEqual(len(result['figure_registry']),1)
        self.assertEqual(result['nodes'],data['nodes'])
        self.assertEqual(result['edges'],data['edges'])
        self.assertEqual(len(referenced_assets(data,True)['figure_registry']),2)
        self.assertEqual(len(data['figure_registry']),2)

    def test_legacy_draft_normalizes_to_v1_without_sufficiency_guess(self):
        data=copy.deepcopy(self.data);data['schema_version']='2.0'
        for edge in data['edges']:
            for key in ['evidence_sufficiency','sufficiency_reason']:edge.pop(key,None)
        result=migrate(data)
        self.assertEqual(result['schema_version'],'1.0')
        self.assertTrue(all(e['evidence_sufficiency'] in ['not_assessed','not_applicable'] for e in result['edges']))

    def test_plugin_version_is_v1(self):
        import json
        manifest=json.loads((ROOT/'assets/plugin-manifest.json').read_text(encoding='utf-8'))
        self.assertEqual(manifest['version'],'1.0.0')


if __name__ == '__main__':
    unittest.main()
