import json,tempfile,unittest,zipfile
from pathlib import Path
from lxml import etree as E
from PIL import Image
from style_checks import check
from pptx_engine import paragraph,shape,build,N,fill_header,blank_slide

class UserStyle(unittest.TestCase):
 def test_standalone_requires_visible_emphasis(self):
  spec={'standalone_submission':True,'slides':[{'slide_id':'S','objects':[{'role':'body','paragraphs':[[{'text':'Explanation'}]]}]}]}
  self.assertTrue(any('emphasis' in e for e in check(spec)))
  spec['slides'][0]['objects'][0]['paragraphs'][0][0]['bold']=True
  self.assertEqual(check(spec),[])
 def test_figure_top_rejects_side_by_side_sections(self):
  spec={'standalone_submission':True,'slides':[{'slide_id':'S','layout_strategy':'figure_top_sequential_sections','objects':[{'type':'image','bounds':[1,1,4,3]},{'role':'section_heading','bounds':[6,1,3,1]},{'role':'body','paragraphs':[[{'text':'Visible explanation','bold':True}]]}]}]}
  self.assertTrue(any('not above' in e for e in check(spec)))
  spec['slides'][0]['objects'][1]['bounds'][1]=4.2
  self.assertEqual(check(spec),[])
 def test_cover_mixed_runs_preserve_template_color(self):
  source=Path(__file__).resolve().parents[1]/'profiles/research_standard/master.pptx'
  with zipfile.ZipFile(source) as z:layout=E.fromstring(z.read('ppt/slideLayouts/slideLayout1.xml'))
  slide=blank_slide();fill_header(slide,layout,{'Title':'CsPbI₃ Solar Cells'})
  runs=slide.xpath('//a:r',namespaces=N);self.assertEqual(''.join(slide.xpath('//a:t/text()',namespaces=N)),'CsPbI3 Solar Cells')
  fills=[r.find('a:rPr/a:solidFill',N) for r in runs];colors=[E.tostring(c) if c is not None else b'inherited' for c in fills];self.assertTrue(all(c==colors[0] for c in colors))
 def test_reject_internal_reference_tags(self):
  self.assertTrue(check({'slides':[{'slide_id':'S','objects':[{'text':'claim [R1]'}]}]}))
 def test_reject_oversized_scalar(self):
  self.assertTrue(check({'slides':[{'slide_id':'S','objects':[{'text':'20.35%','font_size':32}]}]}))
 def test_paper_figures_and_bullets_required(self):
  self.assertEqual(len(check({'presentation_type':'literature_review','slides':[{'slide_id':'S','objects':[]}]})),1)
 def test_native_script_run(self):
  p=paragraph([{'text':'Pb'},{'text':'2+','script':'superscript'}]);self.assertEqual(p.findall('a:r/a:rPr',N)[1].get('baseline'),'30000');self.assertEqual(''.join(p.xpath('.//a:t/text()',namespaces=N)),'Pb2+')
  self.assertEqual(p.findall('a:r/a:rPr',N)[0].get('sz'),p.findall('a:r/a:rPr',N)[1].get('sz'))
 def test_reference_grammar(self):
  from reference_format import journal_reference
  p=paragraph(journal_reference('Nat. Commun.',2026,17,6840));props=p.findall('a:r/a:rPr',N)
  self.assertEqual(props[0].get('i'),'1');self.assertEqual(props[2].get('b'),'1');self.assertEqual(props[4].get('i'),'1')
  self.assertTrue(all(r.find('a:solidFill/a:srgbClr',N).get('val')=='808080' for r in props))
 def test_justified_no_word_break(self):
  s=shape(2,{'id':'body','bounds':[1,1,3,1],'text':'hole-transport layer','align':'just'});pp=s.find('.//a:pPr',N);self.assertEqual(pp.get('algn'),'just');self.assertEqual(pp.get('latinLnBrk'),'0')
 def test_minus_preserved(self):
  p=paragraph('mL⁻¹');self.assertEqual(''.join(p.xpath('.//a:t/text()',namespaces=N)),'mL−1')
 def test_no_script_by_default(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=Path(tmp);spec={'title':'Fixture','slides':[{'slide_id':'S','speaker_notes':'Unrequested narrative','objects':[]}]};source=p/'spec.json';source.write_text(json.dumps(spec),encoding='utf8');dest=p/'deck.pptx';m=build(source,dest)
   self.assertFalse(m['missing_assets']);self.assertFalse(m['slides'][0]['notes_present'])
   with zipfile.ZipFile(dest) as z:self.assertNotIn(b'Unrequested narrative',z.read('ppt/notesSlides/notesSlide1.xml'))
 def test_legacy_scripts_convert_to_native(self):
  p=paragraph('CsPbI₃');self.assertEqual(''.join(p.xpath('.//a:t/text()',namespaces=N)),'CsPbI3');self.assertTrue(p.xpath('.//a:rPr[@baseline="-25000"]',namespaces=N))
 def test_native_bullet(self):
  s=shape(2,{'id':'bullet','bounds':[1,1,4,1],'text':'Concise phrase','bullet':True,'bullet_font':'Wingdings','bullet_char':'v'});self.assertTrue(s.xpath('.//a:pPr/a:buChar[@char="v"]',namespaces=N));self.assertFalse(s.xpath('.//a:buNone',namespaces=N))
 def test_native_crop_preserves_source_bytes(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=Path(tmp);asset=p/'synthetic-test-only.png';Image.new('RGB',(64,32),'white').save(asset)
   spec={'title':'Synthetic test fixture','slides':[{'slide_id':'S','speaker_notes':'Supplied fixture script','objects':[{'id':'image','type':'image','path':str(asset),'bounds':[1,1,5,3],'crop':[.1,.1,.2,.1]}]}]};source=p/'spec.json';source.write_text(json.dumps(spec),encoding='utf8');dest=p/'test.pptx';build(source,dest)
   with zipfile.ZipFile(dest) as z:
    media=[n for n in z.namelist() if n.startswith('ppt/media/')];self.assertEqual(z.read(media[0]),asset.read_bytes());r=E.fromstring(z.read('ppt/slides/slide1.xml'));self.assertTrue(r.xpath('//a:srcRect[@l="10000"]',namespaces=N))
if __name__=='__main__':unittest.main(verbosity=2)
