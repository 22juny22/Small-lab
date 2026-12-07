import copy,json,sys,tempfile,unittest,zipfile
from pathlib import Path
from lxml import etree as E
from PIL import Image
ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT/'skills/scientific-ppt-builder/scripts'))
sys.path.insert(0,str(ROOT/'skills/ppt-formatting-qa/scripts'))
import pptx_engine as eng
import qa_core as qa
PROFILE=copy.deepcopy(qa.DEFAULT_PROFILE)
PROFILE['shape_overrides']={'Title':{'role':'Slide title','alignment_group':'synthetic-title-baseline'}}

class FormattingQA(unittest.TestCase):
 def fixture(self,base,bad=False):
  image=base/'synthetic.png';Image.new('RGB',(80,40),'#fff').save(image)
  body={'id':'Explanation-body','type':'text','bounds':[.5,1.6,8,1],'paragraphs':[[{'text':'A meaningful explanation with ','bold':False},{'text':'selected emphasis','bold':True},{'text':' remains readable.','bold':False}]],'font':'Arial','font_size':13,'color':'000000'}
  rows=[{'id':'Title','type':'text','bounds':[.5,.3,8,.5],'text':'Synthetic Title','font':'Arial','font_size':20,'bold':True},body]
  if bad:
   rows += [{'id':'Partial-body','type':'text','bounds':[.5,3.8,4,.4],'paragraphs':[[{'text':'ori','bold':True},{'text':'entation','bold':False}]],'font_size':13,'color':'000000'}, {'id':'Korean-body','type':'text','bounds':[.5,4.3,4,.4],'text':'한글','font':'Arial','font_size':13,'color':'000000'}, {'id':'Script-body','type':'text','bounds':[.5,4.8,4,.4],'paragraphs':[[{'text':'CsPbI','size':13},{'text':'3','size':9.1,'script':'subscript'}]],'font_size':13,'color':'000000'}, {'id':'Body-source','type':'text','bounds':[.5,6.7,5,.3],'text':'Nat. Commun. 2026, 17, 6840.','font_size':11,'color':'444444'}, {'id':'Overflow-body','type':'text','bounds':[5,3.8,1,.2],'text':'long explanatory content '*30,'font_size':13,'color':'000000'}, {'id':'TextBox 1','type':'text','bounds':[5,3.8,1,.2],'text':'Overlap','font':'Calibri','font_size':13,'color':'000000'}]
   for i,x in enumerate([.5,2,4.4]):rows.append({'id':'Picture'+str(i),'type':'image','path':str(image),'bounds':[x,2.8,1,.5]})
  else:
   rows += [{'id':'Language-body','type':'text','bounds':[.5,3,8,.5],'paragraphs':[[{'text':'English 123 ','font':'Arial'},{'text':'한글 ','font':'Arial'},{'text':'α','font':'Times New Roman'}]],'font':'Arial','font_size':13,'color':'000000'}, {'id':'Topic-box','type':'shape','bounds':[.4,1.5,8.2,1.2],'stroke':'44C1C4'}, {'id':'Panel-mask','type':'shape','bounds':[.5,1.6,.1,.1],'fill':'FFFFFF'}]
  spec={'title':'Synthetic fixture','slides':[{'slide_id':'S1','objects':rows},{'slide_id':'S2','objects':[{'id':'Title','type':'text','bounds':[.5+(2/72 if bad else 0),.3,8,.5],'text':'Synthetic Second Title','font':'Calibri' if bad else 'Arial','font_size':20,'bold':True}]}]}
  (base/'spec.json').write_text(json.dumps(spec),encoding='utf8');dest=base/'fixture.pptx';eng.build(base/'spec.json',dest)
  # Explicit EA font is independent of the Latin font in a multilingual run.
  with zipfile.ZipFile(dest) as z:parts={n:z.read(n) for n in z.namelist()}
  for name in [n for n in parts if n.startswith('ppt/slides/slide') and n.endswith('.xml')]:
   root=E.fromstring(parts[name]);tree=root.find('p:cSld/p:spTree',qa.N)
   for sh in list(tree):
    nv=sh.find('.//p:cNvPr',qa.N)
    if nv is not None and int(nv.get('id','99'))<6:tree.remove(sh)
   parts[name]=qa.serialize(root)
  root=E.fromstring(parts['ppt/slides/slide1.xml'])
  for r in root.xpath('//a:r[a:t[contains(text(),"한글")]]',namespaces=qa.N):
   p=r.find('a:rPr',qa.N);e=p.find('a:ea',qa.N)
   if e is None:e=E.SubElement(p,'{'+qa.A+'}ea')
   e.set('typeface','Arial' if bad else 'Malgun Gothic')
  parts['ppt/slides/slide1.xml']=qa.serialize(root)
  with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
   for n,v in parts.items():z.writestr(n,v)
  return dest
 def test_positive_injected_errors(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=self.fixture(Path(tmp),True);d=qa.extract(p,PROFILE);issues=qa.inspect(d,PROFILE);cats={i['issue_category'] for i in issues}
   for category in ['typography.font_latin','alignment.left','typography.partial_word_bold','typography.language_font.east_asian','scientific.duplicate_script_shrink','spacing.repeated_image_gap','typography.color','spacing.overlap','spacing.text_overflow_risk']:
    self.assertIn(category,cats)
   generic=next(o for o in d['slides'][0]['objects'] if o['shape_name']=='TextBox 1');self.assertEqual(generic['role'],'Body text');self.assertFalse(generic['intentional_overlap'])
 def test_negative_roles_emphasis_languages_and_intentional_overlap(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=self.fixture(Path(tmp));deck=qa.extract(p,PROFILE);issues=qa.inspect(deck,PROFILE)
   cats={i['issue_category'] for i in issues}
   self.assertFalse(cats & {'typography.font_latin','typography.partial_word_bold','typography.language_font.east_asian','typography.language_font.greek','spacing.overlap','scientific.duplicate_script_shrink'})
   for alias in ['맑은 고딕','맑은고딕','Malgun Gothic']:
    for o in deck['slides'][0]['objects']:
     for r in o['runs']:
      if '한글' in r['text']:r['properties']['font_east_asian']=alias
    aliases=qa.inspect(deck,PROFILE,categories=['typography']);self.assertFalse([i for i in aliases if i['issue_category'] in ['typography.font_east_asian','typography.language_font.east_asian','typography.font_availability']])
 def test_greek_wrong_font(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=self.fixture(Path(tmp));d=qa.extract(p,PROFILE);r=next(r for o in d['slides'][0]['objects'] for r in o['runs'] if r['text']=='α');r['properties']['font_latin']='Arial';issues=qa.inspect(d,PROFILE,categories=['typography']);self.assertIn('typography.language_font.greek',{i['issue_category'] for i in issues})
 def test_audit_preserves_source_and_not_fully_verified(self):
  with tempfile.TemporaryDirectory() as tmp:
   base=Path(tmp);p=self.fixture(base);before=p.read_bytes();report=qa.audit(p,base/'audit',PROFILE)
   self.assertEqual(p.read_bytes(),before);self.assertNotEqual(report['status'],'PASS');self.assertEqual(report['verification']['독립 시각 검수'],False)
 def test_fix_preserves_content_and_images(self):
  with tempfile.TemporaryDirectory() as tmp:
   base=Path(tmp);p=self.fixture(base,True);d=qa.extract(p,PROFILE);issues=qa.inspect(d,PROFILE);selected=[i['issue_id'] for i in issues if i['auto_fix_allowed'] and i['issue_category']=='typography.font_latin'];self.assertTrue(selected)
   result=qa.apply_fixes(p,base/'reviewed.pptx',issues,selected);self.assertTrue(result['regression']['content_preserved']);self.assertTrue(result['regression']['geometry_preserved'])
   with self.assertRaises(ValueError):qa.apply_fixes(p,p,issues,selected)
 def test_compare_detects_content_deletion(self):
  with tempfile.TemporaryDirectory() as tmp:
   base=Path(tmp);p=self.fixture(base);after=base/'deleted.pptx'
   with zipfile.ZipFile(p) as z:parts={n:z.read(n) for n in z.namelist()}
   root=E.fromstring(parts['ppt/slides/slide1.xml']);root.find('.//a:t',qa.N).text='';parts['ppt/slides/slide1.xml']=qa.serialize(root)
   with zipfile.ZipFile(after,'w') as z:
    for n,v in parts.items():z.writestr(n,v)
   report=qa.compare(p,after);self.assertFalse(report['content_preserved']);self.assertEqual(report['status'],'FAIL')
 def test_conflicting_profiles_never_reintroduce_global_rule(self):
  slides=[]
  for i,(kind,size) in enumerate([('Title Slide',13),('Content Slide',15),('Figure-oriented Slide',13)]):slides.append({'slide_type':kind,'objects':[{'role':'Body text','bounds_pt':[0,0,1,1],'runs':[{'text':'fixture','properties':{'font_size_pt':size}}]}]})
  p=qa.extract_style_profile([{'slides':slides,'source_sha256':'synthetic'}]);self.assertNotIn('font_size_pt',p['roles']['Body text']);self.assertTrue(p['uncertainties'])
 def test_compare_detects_script_crop_and_transparency_changes(self):
  for change in ['baseline','crop','transparent-color']:
   with self.subTest(change=change),tempfile.TemporaryDirectory() as tmp:
    base=Path(tmp);p=self.fixture(base,True);after=base/'changed.pptx'
    with zipfile.ZipFile(p) as z:parts={n:z.read(n) for n in z.namelist()}
    root=E.fromstring(parts['ppt/slides/slide1.xml'])
    if change=='baseline':root.xpath('//a:rPr[@baseline]',namespaces=qa.N)[0].attrib.pop('baseline')
    else:
     fill=root.find('.//p:pic/p:blipFill',qa.N)
     if change=='crop':E.SubElement(fill,'{'+qa.A+'}srcRect',l='10000')
     else:
      blip=fill.find('a:blip',qa.N);effect=E.SubElement(blip,'{'+qa.A+'}clrChange');E.SubElement(effect,'{'+qa.A+'}clrFrom');E.SubElement(effect,'{'+qa.A+'}clrTo')
    parts['ppt/slides/slide1.xml']=qa.serialize(root)
    with zipfile.ZipFile(after,'w') as z:
     for n,v in parts.items():z.writestr(n,v)
    result=qa.compare(p,after);self.assertEqual(result['status'],'FAIL');self.assertFalse(result['content_preserved'])
 def test_visual_review_must_match_exact_file(self):
  with tempfile.TemporaryDirectory() as tmp:
   base=Path(tmp);p=self.fixture(base);imdir=base/'images';imdir.mkdir()
   for i in [1,2]:Image.new('RGB',(800,600),'white').save(imdir/f'slide-{i}.png')
   v={'source_sha256':'wrong','reviewer_agent_id':'observed-reviewer','inspected_slide_numbers':[1,2],'status':'PASS'};report=qa.audit(p,base/'audit',PROFILE,render_dir=imdir,visual_review=v);self.assertFalse(report['verification']['独立 시각 검수'] if '独立 시각 검수' in report['verification'] else report['verification']['독립 시각 검수'])
   self.assertTrue((base/'audit/slide-contact-sheet.png').exists())
 def test_partially_outside_text_frame_is_not_proven_information_loss(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=self.fixture(Path(tmp));d=qa.extract(p,PROFILE);o=d['slides'][0]['objects'][0];o['bounds_pt']=[-20,20,300,40]
   issues=qa.inspect_alignment(d,PROFILE,qa.THRESH);partial=[i for i in issues if i['shape_id']==o['shape_id'] and i['issue_category']=='alignment.out_of_bounds'];self.assertTrue(partial);self.assertFalse(any(i['severity']=='Critical' for i in partial))
   o['bounds_pt']=[-400,20,300,40];issues=qa.inspect_alignment(d,PROFILE,qa.THRESH);self.assertTrue(any(i['severity']=='Critical' for i in issues if i['shape_id']==o['shape_id']))
   empty=copy.deepcopy(o);empty.update(shape_id='empty-fixture',text='',bounds_pt=[.5,1.6,8,1],runs=[],paragraphs=[],is_textbox=True,has_visible_paint=False);d['slides'][0]['objects'].append(empty)
   issues=qa.inspect_spacing(d,PROFILE,qa.THRESH);self.assertFalse(any(i['shape_id']=='empty-fixture' or i['comparison_target']=='empty-fixture' for i in issues))
if __name__=='__main__':unittest.main(verbosity=2)
