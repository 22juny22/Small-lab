"""Meaningful synthetic acceptance tests; no private research content."""
import copy,importlib.util,json,tempfile,unittest,zipfile
from pathlib import Path
import pptx_engine as engine
from validate_pptx import validate
from patch_text import patch

class Acceptance(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.path=Path(self.temp.name);self.spec={'title':'Synthetic layout check','include_speaker_notes':True,'slides':[{'slide_id':'S1','section_title':'Layout check','slide_subtitle':'Approved supplied content','objects':[{'id':'body','bounds':[.7,1.2,8,1],'text':'Editable supplied text'}],'speaker_notes':'Approved upstream script.','speaker_notes_provenance':{'owner':'scientific_writing','approved':True}}]}
 def tearDown(self):self.temp.cleanup()
 def build(self,spec=None):
  source=self.path/'spec.json';source.write_text(json.dumps(spec or self.spec),encoding='utf8');output=self.path/'output.pptx';manifest=engine.build(source,output);return output,manifest
 def test_default_canvas_and_integrity(self):
  f,m=self.build();self.assertEqual(m['canvas_inches'],[10,7.5]);self.assertTrue(validate(f)['passed'])
 def test_script_copied_verbatim(self):
  f,m=self.build()
  with zipfile.ZipFile(f) as z:self.assertIn(b'Approved upstream script.',z.read('ppt/notesSlides/notesSlide1.xml'))
 def test_missing_script_owned_by_writing(self):
  del self.spec['slides'][0]['speaker_notes'];f,m=self.build();self.assertEqual(m['missing_assets'][0]['owner'],'scientific_writing')
 def test_editable_text(self):
  f,m=self.build()
  with zipfile.ZipFile(f) as z:self.assertIn(b'Editable supplied text',z.read('ppt/slides/slide1.xml'));self.assertFalse(any(n.startswith('ppt/media/') for n in z.namelist()))
 def test_duplicate_ids_rejected(self):
  self.spec['slides'][0]['objects']*=2
  with self.assertRaises(ValueError):self.build()
 def test_off_canvas_rejected(self):
  self.spec['slides'][0]['objects'][0]['bounds']=[9,2,4,1]
  with self.assertRaises(ValueError):self.build()
 def test_family_lock(self):
  a=self.spec['slides'][0];a['slide_family_id']='F';b=copy.deepcopy(a);b.update(slide_id='S2',locked_geometry=['body']);b['objects'][0]['bounds']=[1,2,7,1];self.spec['slides'].append(b)
  with self.assertRaises(ValueError):self.build()
 def test_missing_figure_not_invented(self):
  self.spec['slides'][0]['objects'][0].update(type='image',path=str(self.path/'missing.png'))
  with self.assertRaises(ValueError):self.build()
 def test_patch_preserves_other_parts(self):
  f,m=self.build();dest=self.path/'patched.pptx';patch(f,[{'part':'ppt/slides/slide1.xml','old':'Editable supplied text','new':'Approved revision'}],dest)
  with zipfile.ZipFile(f) as a,zipfile.ZipFile(dest) as b:
   for n in a.namelist():
    if n!='ppt/slides/slide1.xml':self.assertEqual(a.read(n),b.read(n))
  self.assertTrue(validate(dest)['passed'])
 def test_templates_contain_no_research_media(self):
  for profile in ['research_standard','research_widescreen']:
   with zipfile.ZipFile(Path(engine.__file__).resolve().parents[1]/'profiles'/profile/'master.pptx') as z:
    self.assertFalse(any(n.startswith('ppt/media/') for n in z.namelist()));self.assertFalse(any(n.startswith('docProps/') for n in z.namelist()))
 def test_explicit_wide(self):
  self.spec['design_profile_id']='research_widescreen';f,m=self.build();self.assertAlmostEqual(m['canvas_inches'][0]/m['canvas_inches'][1],16/9,places=3);self.assertTrue(validate(f)['passed'])
if __name__=='__main__':unittest.main(verbosity=2)
