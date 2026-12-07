"""Independent, conservative OOXML formatting inspection. No model/API execution.

The original implementation preserves package content on approved property fixes.
Rendered text bounds and raster graph typography are deliberately not fabricated.
"""
from __future__ import annotations
import argparse, collections, copy, functools, hashlib, json, math, os, posixpath, re, shutil, subprocess, sys, zipfile
from pathlib import Path
from lxml import etree as E
from PIL import Image, ImageDraw, ImageFont

BASE=Path(__file__).resolve().parents[1]
A='http://schemas.openxmlformats.org/drawingml/2006/main'; P='http://schemas.openxmlformats.org/presentationml/2006/main'; R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
N={'a':A,'p':P,'r':R}; EMU_PT=12700
PARSER=E.XMLParser(resolve_entities=False,no_network=True,huge_tree=False)
ROLES=json.loads((BASE/'config/formatting-rules.json').read_text(encoding='utf8'))['roles']
RULES=json.loads((BASE/'config/formatting-rules.json').read_text(encoding='utf8'))
THRESH=json.loads((BASE/'config/inspection-thresholds.json').read_text(encoding='utf8'))
DEFAULT_PROFILE=json.loads((BASE/'config/user-style-profile.json').read_text(encoding='utf8'))

def load(path):return json.loads(Path(path).read_text(encoding='utf-8-sig'))
def save(path,value):Path(path).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def sha(data):return hashlib.sha256(data).hexdigest()
def font_key(value):
 value=re.sub(r'\s+','',str(value or '')).casefold()
 return 'malgungothic' if value in ['맑은고딕','malgungothic'] else value
def local(e):return E.QName(e).localname
def xml(data):return E.fromstring(data,PARSER)
def serialize(e):return E.tostring(e,encoding='UTF-8',xml_declaration=True,standalone=True)
def rels(z,part):
 rp=posixpath.join(posixpath.dirname(part),'_rels',posixpath.basename(part)+'.rels')
 if rp not in z.namelist():return {}
 return {e.get('Id'):{'type':e.get('Type','').split('/')[-1],'target':posixpath.normpath(posixpath.join(posixpath.dirname(part),e.get('Target',''))),'external':e.get('TargetMode')=='External'} for e in xml(z.read(rp))}
def related(z,part,kind):
 return next((r['target'] for r in rels(z,part).values() if r['type']==kind and not r['external']),None)
def theme_data(z,master):
 part=related(z,master,'theme') if master else None
 if not part or part not in z.namelist():return {'fonts':{},'colors':{},'path':None}
 root=xml(z.read(part)); fonts={}
 for family in ['major','minor']:
  for language,tag in [('latin','latin'),('east_asian','ea'),('complex_script','cs')]:
   e=root.find(f'a:themeElements/a:fontScheme/a:{family}Font/a:{tag}',N);fonts[(family,language)]=e.get('typeface') if e is not None else None
 colors={}
 for e in root.findall('a:themeElements/a:clrScheme/*',N):
  c=next(iter(e),None)
  if c is not None:colors[local(e)]=c.get('val') if local(c)=='srgbClr' else c.get('lastClr')
 return {'fonts':fonts,'colors':colors,'path':part}
def resolve_font(value,lang,theme):
 if value and value.startswith('+'):
  family='major' if value.startswith('+mj') else 'minor'
  return theme['fonts'].get((family,lang)) or value
 return value
def color_value(element,theme,clrmap=None):
 if element is None:return None
 fill=element.find('a:solidFill',N)
 if fill is None:return None
 c=next(iter(fill),None)
 if c is None:return None
 if local(c)=='srgbClr':return c.get('val','').upper()
 if local(c)=='sysClr':return c.get('lastClr')
 if local(c)=='schemeClr':
  key=c.get('val');key=(clrmap or {'tx1':'dk1','bg1':'lt1','tx2':'dk2','bg2':'lt2'}).get(key,key)
  value=theme['colors'].get(key)
  # Transforms change the rendered color; do not silently equate it to the base.
  return value.upper() if value and len(c)==0 else 'scheme:'+str(key)+':transformed'
 return 'unresolved:'+local(c)
def run_props(e,theme,clrmap):
 if e is None:return {}
 out={}
 for attr,key in [('b','bold'),('i','italic')]:
  if e.get(attr) is not None:out[key]=e.get(attr) in ['1','true']
 for attr,key,mul in [('sz','font_size_pt',.01),('spc','character_spacing_pt',.01),('baseline','baseline',1)]:
  if e.get(attr) is not None:out[key]=float(e.get(attr))*mul
 if e.get('u') is not None:out['underline']=e.get('u')
 for tag,lang in [('latin','latin'),('ea','east_asian'),('cs','complex_script')]:
  f=e.find('a:'+tag,N)
  if f is not None:out['font_'+lang]=resolve_font(f.get('typeface'),lang,theme)
 color=color_value(e,theme,clrmap)
 if color is not None:out['color']=color
 return out
def paragraph_props(e):
 if e is None:return {}
 out={k:e.get(k) for k in ['algn','fontAlgn','lvl','marL','indent','latinLnBrk','eaLnBrk'] if e.get(k) is not None}
 for key in ['lnSpc','spcBef','spcAft']:
  c=e.find('a:'+key,N)
  if c is not None and len(c):out[key]={local(c[0]):c[0].get('val')}
 for tag in ['buChar','buFont','buAutoNum','buNone']:
  c=e.find('a:'+tag,N)
  if c is not None:out[tag]=dict(c.attrib)
 return out
def placeholder_key(shape):
 ph=shape.find('.//p:nvPr/p:ph',N)
 return (ph.get('idx','0'),ph.get('type','body')) if ph is not None else None
def match_placeholder(root,key):
 if root is None or key is None:return None
 candidates=[s for s in root.findall('.//p:sp',N) if placeholder_key(s)]
 return next((s for s in candidates if placeholder_key(s)[0]==key[0]),next((s for s in candidates if placeholder_key(s)[1]==key[1]),None))
def list_style(shape,level):
 return shape.find(f'p:txBody/a:lstStyle/a:lvl{level+1}pPr',N) if shape is not None else None
def placeholder_ppr(shape,index):
 if shape is None:return None
 ps=shape.findall('p:txBody/a:p',N)
 return ps[min(index,len(ps)-1)].find('a:pPr',N) if ps else None
def geometry(shape,inherit=None):
 x=shape.find('p:spPr/a:xfrm',N)
 if x is None:x=shape.find('p:xfrm',N)
 if x is None and inherit is not None:return geometry(inherit)
 if x is None:return None
 off=x.find('a:off',N);ext=x.find('a:ext',N)
 if off is None or ext is None:return None
 return [float(off.get('x',0))/EMU_PT,float(off.get('y',0))/EMU_PT,float(ext.get('cx',0))/EMU_PT,float(ext.get('cy',0))/EMU_PT],float(x.get('rot',0))/60000
def transform_box(bounds,transform):
 x,y,w,h=bounds;sx,sy,tx,ty=transform
 return [tx+x*sx,ty+y*sy,w*sx,h*sy]
def group_transform(shape,parent):
 x=shape.find('p:grpSpPr/a:xfrm',N)
 if x is None:return parent,False
 off=x.find('a:off',N);ext=x.find('a:ext',N);ch=x.find('a:chOff',N);ce=x.find('a:chExt',N)
 if any(e is None for e in [off,ext,ch,ce]):return parent,True
 sx=float(ext.get('cx',0))/max(float(ce.get('cx',0)),1);sy=float(ext.get('cy',0))/max(float(ce.get('cy',0)),1)
 tx=(float(off.get('x',0))-float(ch.get('x',0))*sx)/EMU_PT;ty=(float(off.get('y',0))-float(ch.get('y',0))*sy)/EMU_PT
 psx,psy,ptx,pty=parent
 return (psx*sx,psy*sy,ptx+tx*psx,pty+ty*psy),bool(float(x.get('rot',0)) or x.get('flipH')=='1' or x.get('flipV')=='1')
def infer_role(shape,name,text,slide_number,height,profile):
 overrides=profile.get('shape_overrides',{})
 override=overrides.get(f'{slide_number}:{shape}',overrides.get(name,{}))
 if override.get('role') in ROLES:return override['role'],'explicit',override
 s=name.lower()
 if not text.strip() and any(v in s for v in ['mask','container','box','background','decoration']):return 'Decorative element','name',override
 if any(v in s for v in ['reference','source','credit','citation']):return 'Reference','name',override
 if 'abbreviat' in s or 'footer' in s or s=='author':return 'Footer','name',override
 if 'slide number' in s or 'page number' in s:return 'Page number','name',override
 if 'section number' in s:return 'Section title','name',override
 if s in ['subtitle','sub-title'] or 'heading' in s:return 'Subheading','name',override
 if s=='title':return ('Presentation title' if slide_number==1 else 'Slide title'),'name',override
 if 'body' in s or 'explanation' in s or 'bullet' in s:return 'Body text','name',override
 if re.match(r'^(?:Nat\.|ACS |Science\b|J\.|Adv\.)',text) and re.search(r'\b(?:19|20)\d{2}\b',text):return 'Reference','inferred',override
 return 'Body text' if text.strip() else 'Decorative element','inferred',override

def extract(source,profile=None):
 profile=profile or {};source=Path(source);warnings=[];slides=[]
 with zipfile.ZipFile(source) as z:
  if z.testzip():raise ValueError('Corrupt ZIP package')
  pr=xml(z.read('ppt/presentation.xml'));sz=pr.find('p:sldSz',N);canvas=[float(sz.get('cx'))/EMU_PT,float(sz.get('cy'))/EMU_PT]
  presrels=rels(z,'ppt/presentation.xml');slide_ids=pr.findall('p:sldIdLst/p:sldId',N)
  for slide_num,sid in enumerate(slide_ids,1):
   part=presrels[sid.get('{'+R+'}id')]['target'];root=xml(z.read(part));layoutpart=related(z,part,'slideLayout');layout=xml(z.read(layoutpart)) if layoutpart and layoutpart in z.namelist() else None
   masterpart=related(z,layoutpart,'slideMaster') if layoutpart else None;master=xml(z.read(masterpart)) if masterpart and masterpart in z.namelist() else None;theme=theme_data(z,masterpart)
   cl=master.find('p:clrMap',N) if master is not None else None;clrmap=dict(cl.attrib) if cl is not None else None
   rows=[]
   def walk(parent,transform=(1,1,0,0),group_uncertain=False):
    for shape in parent:
     kind=local(shape)
     if kind=='grpSp':
      tr,uncertain=group_transform(shape,transform);walk(shape,tr,group_uncertain or uncertain);continue
     if kind not in ['sp','pic','graphicFrame','cxnSp']:continue
     nv=shape.find('.//p:cNvPr',N);shape_id=nv.get('id','') if nv is not None else '';name=nv.get('name','') if nv is not None else '';desc=nv.get('descr','') if nv is not None else ''
     key=placeholder_key(shape);ls=match_placeholder(layout,key);ms=match_placeholder(master,key)
     g=geometry(shape,ls if ls is not None else ms);bounds,rotation=(transform_box(g[0],transform),g[1]) if g else (None,0)
     uncertain=group_uncertain or abs(rotation)>0.01
     text='\n'.join(''.join(p.xpath('.//a:t/text()',namespaces=N)) for p in shape.findall('.//a:p',N));role,role_origin,override=infer_role(shape_id,name,text,slide_num,canvas[1],profile)
     if key and key[1] in ['title','ctrTitle']:role='Presentation title' if slide_num==1 else 'Slide title';role_origin='placeholder'
     if key and key[1]=='subTitle':role='Subheading';role_origin='placeholder'
     bodyprops={}
     for source_shape in [ms,ls,shape]:
      b=source_shape.find('p:txBody/a:bodyPr',N) if source_shape is not None else None
      if b is not None:bodyprops.update(b.attrib)
     # DrawingML defaults: left/right 0.1in, top/bottom 0.05in.
     margins={k:float(bodyprops.get(k,default))/EMU_PT for k,default in [('lIns',91440),('rIns',91440),('tIns',45720),('bIns',45720)]}
     row={'shape_id':shape_id,'shape_name':name,'kind':kind,'role':role,'role_origin':role_origin,'bounds_pt':bounds,'rotation':rotation,'geometry_uncertain':uncertain,'text':text,'paragraphs':[],'runs':[],'margins_pt':margins,'vertical_alignment':bodyprops.get('anchor','t'),'body_properties':bodyprops,'xpath':root.getroottree().getpath(shape),'part':part,'intentional_overlap':bool(override.get('intentional_overlap')) or (not text.strip() and any(t in name.lower() for t in ['mask','box','container','background'])) or 'intentional_overlap' in desc,'override':override}
     textbox=shape.find('.//p:cNvSpPr',N);row['is_textbox']=textbox is not None and textbox.get('txBox') in ['1','true']
     paint=shape.find('p:spPr',N);row['has_visible_paint']=bool(paint is not None and (paint.find('a:solidFill',N) is not None or paint.find('a:gradFill',N) is not None or paint.find('a:blipFill',N) is not None or any(ln.find('a:noFill',N) is None for ln in paint.findall('a:ln',N))))
     if kind=='pic':
      blip=shape.find('.//a:blip',N);rid=blip.get('{'+R+'}embed') if blip is not None else None;target=rels(z,part).get(rid,{}).get('target');row['image_part']=target;row['image_sha256']=sha(z.read(target)) if target and target in z.namelist() else None;row['raster_typography']='NOT VERIFIED (visual inspection required)'
      crop=shape.find('p:blipFill/a:srcRect',N);row['image_crop']=dict(crop.attrib) if crop is not None else {}
      fill=shape.find('p:blipFill',N);row['image_effects_sha256']=sha(E.tostring(fill,method='c14n')) if fill is not None else None
     if kind=='graphicFrame':
      if shape.find('.//a:tbl',N) is not None:row['role']='Table body'
      else:warnings.append(f'{slide_num}/{name}: native chart/embedded content requires dedicated visual/manual review; not all internal chart labels are slide runs.')
     # Native tables contain a:p too; cell inheritance and cell geometry are explicitly limited.
     ps=shape.findall('p:txBody/a:p',N) if kind!='graphicFrame' else shape.findall('.//a:tc/a:txBody/a:p',N)
     if kind=='graphicFrame' and ps:warnings.append(f'{slide_num}/{name}: table cell bounds/style inheritance NOT VERIFIED; cell text and direct runs extracted.')
     for pi,para in enumerate(ps):
      pp=para.find('a:pPr',N);level=int(pp.get('lvl','0')) if pp is not None else 0
      masterstyle='titleStyle' if role in ['Slide title','Presentation title'] else 'bodyStyle' if key and key[1]=='body' else 'otherStyle'
      pchain=[]
      default=pr.find(f'p:defaultTextStyle/a:lvl{level+1}pPr',N)
      if default is not None:pchain.append(('presentation default',default))
      masterp=master.find(f'p:txStyles/p:{masterstyle}/a:lvl{level+1}pPr',N) if master is not None else None
      if masterp is not None:pchain.append(('master text style',masterp))
      for tag,sh in [('master placeholder',ms),('layout placeholder',ls),('shape list style',shape)]:
       e=list_style(sh,level)
       if e is not None:pchain.append((tag,e))
       if tag!='shape list style':
        e=placeholder_ppr(sh,pi)
        if e is not None:pchain.append((tag+' paragraph',e))
      if pp is not None:pchain.append(('direct paragraph',pp))
      parprops={};baseprops={};origins={}
      for tag,pe in pchain:
       parprops.update(paragraph_props(pe))
       vals=run_props(pe.find('a:defRPr',N),theme,clrmap);baseprops.update(vals);origins.update({k:tag for k in vals})
      # Style fontRef supplies a theme font family where no text-specific value exists.
      for sh in [ms,ls,shape]:
       fr=sh.find('p:style/a:fontRef',N) if sh is not None else None
       if fr is not None:
        family=fr.get('idx','minor')
        for language in ['latin','east_asian','complex_script']:
         prop='font_'+language
         if prop not in baseprops and theme['fonts'].get((family,language)):baseprops[prop]=theme['fonts'][(family,language)];origins[prop]='theme fontRef'
        if 'color' not in baseprops:
         temp=E.Element('{'+A+'}rPr');fill=E.SubElement(temp,'{'+A+'}solidFill')
         for child in fr:fill.append(copy.deepcopy(child))
         value=color_value(temp,theme,clrmap)
         if value:baseprops['color']=value;origins['color']='theme fontRef'
      pruns=[]
      for ri,r in enumerate(child for child in para if local(child) in ['r','fld']):
       direct=r.find('a:rPr',N);values=dict(baseprops);rorigins=dict(origins);dv=run_props(direct,theme,clrmap);values.update(dv);rorigins.update({k:'direct run' for k in dv})
       for prop,defaultvalue in [('bold',False),('italic',False),('baseline',0)]:values.setdefault(prop,defaultvalue)
       record={'run_index':len(row['runs']),'paragraph_index':pi,'paragraph_run_index':ri,'text':''.join(r.xpath('./a:t/text()',namespaces=N)),'properties':values,'property_origins':rorigins,'direct_properties':dv,'xpath':root.getroottree().getpath(r)}
       row['runs'].append(record);pruns.append(record['run_index'])
      bullet=('buChar' in parprops or 'buAutoNum' in parprops) and 'buNone' not in parprops
      prole='Secondary bullet' if bullet and level>0 else 'Primary bullet' if bullet and role=='Body text' else role
      row['paragraphs'].append({'paragraph_index':pi,'text':''.join(para.xpath('.//a:t/text()',namespaces=N)),'run_indices':pruns,'properties':parprops,'role':prole,'level':level,'bullet':bullet})
     rows.append(row)
   tree=root.find('p:cSld/p:spTree',N)
   if tree is not None:walk(tree)
   types='Title Slide' if slide_num==1 and any(o['role']=='Presentation title' for o in rows) else 'Figure-oriented Slide' if sum(o['kind']=='pic' for o in rows)>0 else 'Content Slide'
   slides.append({'slide_number':slide_num,'slide_id':sid.get('id'),'part':part,'layout':layoutpart,'master':masterpart,'theme':theme['path'],'slide_type':types,'objects':rows})
  images={n:sha(z.read(n)) for n in z.namelist() if n.startswith('ppt/media/')}
  content_parts={n:sha(z.read(n)) for n in z.namelist() if n.startswith(('ppt/charts/','ppt/embeddings/'))}
 return {'schema_version':'1.0','source_pptx':str(source.resolve()),'source_sha256':sha(source.read_bytes()),'canvas_pt':canvas,'slides':slides,'media_sha256':images,'protected_parts_sha256':content_parts,'limitations':sorted(set(warnings+['Rendered text bounds are not native PowerPoint TextRange2 measurements.','Raster figure/graph internal font properties are NOT VERIFIED by OOXML.','Rotated/flipped groups have uncertain axis-aligned geometry and are not automatically aligned.']))}

def merge_profile(current=None,approved=None,references=None,extracted=None):
 """Lowest to highest; uncertain reference patterns never become repair rules."""
 result={'profile_id':'resolved-role-profile','roles':{},'uncertainties':[],'provenance':[]}
 for rank,source in [('generic',{}),('same_role_dominance',extracted or {}),('user_reference_patterns',references or {}),('approved_template',approved or {}),('current_user_instructions',current or {})]:
  if not source:continue
  result['provenance'].append({'priority':rank,'profile_id':source.get('profile_id'),'confirmed':source.get('confirmed',False)})
  for key,value in source.items():
   if key=='roles':
    for role,props in value.items():
     result['roles'].setdefault(role,{}).update(props)
   elif key not in ['profile_id','provenance','uncertainties']:result[key]=copy.deepcopy(value)
  result['uncertainties']+=source.get('uncertainties',[])
 return result
def extract_style_profile(decks):
 counts=collections.defaultdict(lambda:collections.defaultdict(collections.Counter));geometry=collections.defaultdict(list)
 for d in decks:
  for s in d['slides']:
   for o in s['objects']:
    for r in o['runs']:
     if not r['text'].strip():continue
     key=(s['slide_type'],o['role'])
     for p,v in r['properties'].items():
      if p in ['font_latin','font_east_asian','font_complex_script','font_size_pt','color','bold','italic','character_spacing_pt']:counts[key][p][str(v)]+=len(r['text'])
    if o['bounds_pt']:geometry[(s['slide_type'],o['role'])].append(o['bounds_pt'])
 result={'profile_id':'extracted-reference-patterns','confirmed':False,'roles':{},'by_slide_type':{},'uncertainties':[],'sources':[d['source_sha256'] for d in decks],'object_observations':[]};conflicted=set()
 for d in decks:
  for s in d['slides']:
   for o in s['objects']:
    result['object_observations'].append({'source_sha256':d['source_sha256'],'slide_number':s.get('slide_number'),'slide_type':s['slide_type'],'shape_id':o.get('shape_id'),'role':o['role'],'bounds_pt':o.get('bounds_pt'),'rotation':o.get('rotation'),'margins_pt':o.get('margins_pt'),'vertical_alignment':o.get('vertical_alignment'),'paragraphs':[{'role':p.get('role'),'properties':p.get('properties'),'level':p.get('level'),'bullet':p.get('bullet')} for p in o.get('paragraphs',[])]})
 for (kind,role),props in counts.items():
  bucket=result['by_slide_type'].setdefault(kind,{}).setdefault(role,{})
  for p,c in props.items():
   rows=[{'value':v,'character_weight':w} for v,w in c.most_common()];bucket[p]={'patterns':rows,'inferred':True}
   if len(c)>1:
    result['uncertainties'].append({'slide_type':kind,'role':role,'property':p,'patterns':rows,'status':'conflicting_or_intentional_patterns; no auto fix'});result['roles'].setdefault(role,{}).pop(p,None);conflicted.add((role,p))
   elif p not in ['bold','italic'] and (role,p) not in conflicted:
    val=rows[0]['value'];val=float(val) if p in ['font_size_pt','character_spacing_pt'] else val
    existing=result['roles'].setdefault(role,{})
    if p not in existing:existing[p]=val
    elif existing[p]!=val:existing.pop(p,None);conflicted.add((role,p));result['uncertainties'].append({'role':role,'property':p,'status':'cross-slide-type conflict; kept separate'})
 return result

def issue(slide,obj,category,severity,expected,actual,rule,run=None,confidence=.9,deviation=None,target=None,fix=None):
 return {'issue_id':None,'slide_number':slide['slide_number'],'slide_id':slide['slide_id'],'shape_id':obj['shape_id'],'shape_name':obj['shape_name'],'text_excerpt':obj['text'][:180],'text_run_index':run['run_index'] if run else None,'issue_category':category,'severity':severity,'confidence':confidence,'expected_value':expected,'actual_value':actual,'deviation':deviation,'comparison_target':target,'applicable_style_rule':rule,'evidence':{'part':obj['part'],'shape_xpath':obj['xpath'],'run_xpath':run['xpath'] if run else None,'property_origins':run.get('property_origins') if run else None},'recommended_fix':fix or '해당 역할·사용자 기준과 비교하여 확인 후 수정하세요.','auto_fix_allowed':False,'resolution_status':'open'}
@functools.lru_cache(maxsize=1)
def installed_fonts():
 dirs=[Path(os.environ.get('WINDIR','C:/Windows'))/'Fonts',Path('/usr/share/fonts'),Path.home()/'.fonts']
 names=set();found=False
 for d in dirs:
  if d.exists():
   found=True
   for p in d.rglob('*'):
    if p.suffix.lower() in ['.ttf','.otf','.ttc']:
     try:f=ImageFont.truetype(str(p),12);names.add(f.getname()[0].casefold())
     except (OSError,ValueError):pass
 return names,found

def inspect_typography(deck,profile,thresholds):
 out=[];fontnames,enumerated=installed_fonts();fontkeys={font_key(f) for f in fontnames}
 for s in deck['slides']:
  for o in s['objects']:
   expected=profile.get('roles',{}).get(o['role'],{});expected={**expected,**o['override'].get('properties',{})}
   for r in o['runs']:
    if not r['text'].strip():continue
    props=r['properties']
    for prop in ['font_latin','font_east_asian','font_complex_script','font_size_pt','color','bold','italic','character_spacing_pt']:
     if prop not in expected:continue
     if prop in ['bold','italic'] and o['role'] in ['Body text','Primary bullet','Secondary bullet','Reference']:continue
     val=props.get(prop);exp=expected[prop]
     # No effective property resolved != demonstrated incorrect formatting.
     if val is None:continue
     if prop=='font_latin' and not re.search(r'[A-Za-z0-9]',r['text']):continue
     if prop=='font_east_asian' and not re.search(r'[가-힣一-龯]',r['text']):continue
     if prop=='font_complex_script' and not re.search(r'[\u0600-\u06ff]',r['text']):continue
     bad=abs(val-exp)>thresholds['font_size_pt'] if prop=='font_size_pt' else font_key(val)!=font_key(exp) if prop.startswith('font_') else str(val).casefold()!=str(exp).casefold()
     if bad:
      i=issue(s,o,'typography.'+prop,'Major',exp,val,'해당 역할의 확인된 사용자 서식',r,deviation=round(val-exp,3) if isinstance(val,(float,int)) and not isinstance(val,bool) else None)
      i['auto_fix_allowed']=bool(profile.get('confirmed')) and prop in RULES['safe_fix_properties'] and o['role_origin']!='inferred';i['fix']={'property':prop,'value':exp} if i['auto_fix_allowed'] else None;out.append(i)
    langfonts=profile.get('language_fonts',{})
    for language,pattern,prop in [('latin',r'[A-Za-z0-9]','font_latin'),('east_asian',r'[가-힣]','font_east_asian'),('greek',r'[\u0370-\u03ff\u1f00-\u1fff]','font_latin')]:
     if language not in langfonts or not re.search(pattern,r['text']):continue
     actual=props.get(prop);wanted=langfonts[language]
     if language=='east_asian' and actual is None:actual=props.get('font_latin')
     equal=actual and font_key(actual)==font_key(wanted)
     if actual and not equal:
      i=issue(s,o,'typography.language_font.'+language,'Major',wanted,actual,'명시적 사용자 문자 종류별 폰트',r)
      # Mixed-language runs may require splitting. Do not rewrite their whole font.
      i['auto_fix_allowed']=bool(profile.get('confirmed')) and language!='greek' and not (language=='latin' and re.search(r'[\u0370-\u03ff]',r['text']))
      i['fix']={'property':prop,'value':wanted} if i['auto_fix_allowed'] else None;out.append(i)
    for prop in ['font_latin','font_east_asian','font_complex_script']:
     face=props.get(prop)
     if face and enumerated and not face.startswith('+') and font_key(face) not in fontkeys:
      if prop=='font_east_asian' and not re.search(r'[가-힣一-龯]',r['text']):continue
      if prop=='font_complex_script' and not re.search(r'[\u0600-\u06ff]',r['text']):continue
      out.append(issue(s,o,'typography.font_availability','Suggestion','설치된 폰트 또는 검증된 대체 폰트',face,'로컬 설치 목록에서 확인되지 않음; 실제 PowerPoint 대체 여부는 별도 확인',r,confidence=.55))
   # A word crossing a run boundary with mixed bold is accidental only as a review item.
   for a,b in zip(o['runs'],o['runs'][1:]):
    if a['paragraph_index']!=b['paragraph_index'] or not a['text'] or not b['text']:continue
    if a['text'][-1].isalnum() and b['text'][0].isalnum() and a['properties'].get('bold')!=b['properties'].get('bold') and not any(x['properties'].get('baseline') for x in [a,b]):out.append(issue(s,o,'typography.partial_word_bold','Major','단어 전체의 일관된 강조',a['text'][-20:]+'|'+b['text'][:20],'단어 내부 bold 경계; 자동 수정하지 않음',b,confidence=.9))
   total=sum(len(r['text'].strip()) for r in o['runs']);bold=sum(len(r['text'].strip()) for r in o['runs'] if r['properties'].get('bold'))
   if o['role']=='Body text' and total>50 and bold/max(total,1)>thresholds['excessive_bold_fraction']:out.append(issue(s,o,'typography.excessive_bold','Suggestion','선택적 핵심 강조',round(bold/total,3),'강조 위계 검토; 과학적 중요성을 자동 판단하지 않음',confidence=.6))
   for r in o['runs']:
    if r['text'].strip() and not any(ch.isalnum() for ch in r['text']) and r['properties'].get('bold') and o['role']=='Body text':out.append(issue(s,o,'typography.punctuation_bold','Suggestion','의도한 구두점 강조인지 확인',r['text'],'고립 구두점의 bold 검토',r,confidence=.5))
 return out

def inspect_scientific(deck,profile,thresholds):
 out=[]
 for s in deck['slides']:
  for o in s['objects']:
   bases=[r['properties'].get('font_size_pt') for r in o['runs'] if not r['properties'].get('baseline') and r['properties'].get('font_size_pt')]
   base=collections.Counter(bases).most_common(1)[0][0] if bases else None
   for r in o['runs']:
    p=r['properties']
    if re.search(r'[\u2070-\u209f¹²³]',r['text']):out.append(issue(s,o,'scientific.unicode_script','Major','일반 문자 + native baseline',r['text'],'사용자 native 위·아래첨자 규칙',r,fix='유니코드를 단순 치환하지 말고 의미와 baseline을 확인하세요.'))
    if base and p.get('baseline') and p.get('font_size_pt') is not None and p['font_size_pt']<base-thresholds['font_size_pt']:out.append(issue(s,o,'scientific.duplicate_script_shrink','Major',base,p['font_size_pt'],'native baseline에 별도 크기 축소를 중복 적용하지 않음',r,deviation=p['font_size_pt']-base,fix='화학적 의미를 보존하고 해당 run의 크기만 주변과 같게 지정할 수 있는지 검토하세요.'))
    if re.search(r'(?<!\w)-(?=\d)',r['text']):out.append(issue(s,o,'scientific.minus_sign','Suggestion','U+2212 mathematical minus',r['text'],'ASCII hyphen의 음수/범위 의미는 사람이 확인해야 함',r,confidence=.55))
    if re.search(r'\d\s*[xX]\s*10',r['text']):out.append(issue(s,o,'scientific.multiplication_sign','Suggestion','의미 확인 후 × 사용 검토',r['text'],'변수 x와 곱셈을 단순 패턴으로 자동 변경하지 않음',r,confidence=.5))
   if o['role']=='Reference':
    text=''.join(r['text'] for r in o['runs']);year=re.search(r'\b(?:19|20)\d{2}\b',text);offset=0
    for r in o['runs']:
     a,b=offset,offset+len(r['text']);offset=b
     if year and a<year.end() and b>year.start() and not r['properties'].get('bold'):out.append(issue(s,o,'reference.year_bold','Minor',True,False,'사용자 레퍼런스 연도 볼드',r))
    if year:
     volume=re.match(r'\s*,?\s*(\d+)',text[year.end():]);volspan=(year.end()+volume.start(1),year.end()+volume.end(1)) if volume else None;offset=0
     for r in o['runs']:
      a,b=offset,offset+len(r['text']);offset=b
      if a<year.start() and re.search(r'[A-Za-z]',r['text'][:max(0,year.start()-a)]) and not r['properties'].get('italic'):out.append(issue(s,o,'reference.journal_italic','Minor',True,False,'사용자 저널명 이탤릭',r))
      if volspan and a<volspan[1] and b>volspan[0] and not r['properties'].get('italic'):out.append(issue(s,o,'reference.volume_italic','Minor',True,False,'사용자 권 번호 이탤릭',r))
    if re.search(r'\[R\d+\]|\bFig\.?\s*\d',text):out.append(issue(s,o,'reference.visible_internal_label','Major','저널·연도·권·페이지만 표시',text,'내부 R/그림 locator는 화면의 출처 표기에서 제외'))
 return out

def inspect_alignment(deck,profile,thresholds):
 out=[];groups=collections.defaultdict(list)
 for s in deck['slides']:
  for o in s['objects']:
   b=o['bounds_pt']
   if not b or o['geometry_uncertain']:continue
   if b[0]<-.5 or b[1]<-.5 or b[0]+b[2]>deck['canvas_pt'][0]+.5 or b[1]+b[3]>deck['canvas_pt'][1]+.5:
    wholly=b[0]+b[2]<=0 or b[1]+b[3]<=0 or b[0]>=deck['canvas_pt'][0] or b[1]>=deck['canvas_pt'][1]
    important=o['role']!='Decorative element' and (o['text'].strip() or o['kind'] in ['pic','graphicFrame'])
    severity='Critical' if wholly and important else 'Major' if important else 'Suggestion'
    out.append(issue(s,o,'alignment.out_of_bounds' if important else 'alignment.decoration_outside',severity,deck['canvas_pt'],b,'완전히 화면 밖의 내용과 일부만 벗어난 텍스트 상자 여백을 구분; 부분 이탈만으로 정보 손실을 확정하지 않음',confidence=.9 if wholly else .6))
   group=o['override'].get('alignment_group')
   if group:groups[(group,o['override'].get('alignment_axis','left'))].append((s,o))
   elif o['role'] in ['Slide title','Page number']:groups[(s['slide_type']+':'+o['role'],'left')].append((s,o))
 for (group,axis),members in groups.items():
  if len(members)<2:continue
  def value(o):
   x,y,w,h=o['bounds_pt'];return {'left':x,'right':x+w,'top':y,'bottom':y+h,'hcenter':x+w/2,'vcenter':y+h/2}[axis]
  vals=[value(o) for _,o in members];rounded=collections.Counter(round(v,1) for v in vals);target=rounded.most_common(1)[0][0]
  if len(members)==2:target=min(vals)
  for s,o in members:
   deviation=value(o)-target
   if abs(deviation)>thresholds['alignment_pt']:out.append(issue(s,o,'alignment.'+axis,'Major' if abs(deviation)>thresholds['severe_alignment_pt'] else 'Minor',target,value(o),'동일 역할/명시적 정렬 그룹만 비교',deviation=round(deviation,3),target=group,confidence=.9 if o['override'].get('alignment_group') else .75))
 # Figure references are compared only where their identity is explicit by name/profile.
 for s in deck['slides']:
  pics=[o for o in s['objects'] if o['kind']=='pic' and o['bounds_pt']]
  for o in s['objects']:
   if o['role']!='Reference' or not o['bounds_pt'] or not any(v in o['shape_name'].lower() for v in ['figure','image','credit']):continue
   x,y,w,h=o['bounds_pt'];near=[p for p in pics if 0<=y-(p['bounds_pt'][1]+p['bounds_pt'][3])<28]
   if len(near)==1:
    p=near[0];expected=p['bounds_pt'][0]+p['bounds_pt'][2]
    if abs(x+w-expected)>thresholds['alignment_pt']:out.append(issue(s,o,'alignment.figure_credit','Minor',expected,x+w,'그림 오른쪽 아래 출처 정렬',deviation=x+w-expected,target=p['shape_id'],confidence=.75))
 return out

def inspect_spacing(deck,profile,thresholds):
 out=[]
 for s in deck['slides']:
  objects=[o for o in s['objects'] if o['bounds_pt'] and not o['geometry_uncertain'] and not (o.get('is_textbox') and not o['text'].strip() and not o.get('has_visible_paint'))]
  for i,a in enumerate(objects):
   if a['intentional_overlap'] or a['role']=='Decorative element':continue
   ax,ay,aw,ah=a['bounds_pt']
   for b in objects[i+1:]:
    if b['intentional_overlap'] or b['role']=='Decorative element':continue
    bx,by,bw,bh=b['bounds_pt'];iw=max(0,min(ax+aw,bx+bw)-max(ax,bx));ih=max(0,min(ay+ah,by+bh)-max(ay,by))
    if iw*ih>thresholds['overlap_fraction']*max(1,min(aw*ah,bw*bh)):out.append(issue(s,a,'spacing.overlap','Major','편집 객체 사이의 의도하지 않은 중첩 없음',{'other_shape_id':b['shape_id'],'intersection_pt':[iw,ih]},'선언된 마스크·컨테이너·배경은 제외; 도식 중첩은 사람 검토',target=b['shape_id'],confidence=.7))
  pics=sorted([o for o in objects if o['kind']=='pic'],key=lambda o:o['bounds_pt'][0])
  # Only homogeneous, same-row figures; asymmetry is otherwise not an error.
  if len(pics)>=3:
   ys=[o['bounds_pt'][1] for o in pics];ws=[o['bounds_pt'][2] for o in pics]
   if max(ys)-min(ys)<thresholds['alignment_pt'] and max(ws)-min(ws)<thresholds['repeated_size_pt']:
    gaps=[pics[i+1]['bounds_pt'][0]-(o['bounds_pt'][0]+o['bounds_pt'][2]) for i,o in enumerate(pics[:-1])]
    if max(gaps)-min(gaps)>thresholds['repeated_spacing_pt']:out.append(issue(s,pics[-1],'spacing.repeated_image_gap','Minor','반복 그림의 동일 간격',gaps,'동일 행·유사 크기 그림만 비교',deviation=max(gaps)-min(gaps),confidence=.85))
  for o in objects:
   if not o['text'].strip() or o['role']=='Decorative element':continue
   if '  ' in o['text']:out.append(issue(s,o,'spacing.double_space','Minor','단일 공백 또는 의도한 정렬',o['text'][:150],'수동 공백으로 정렬하지 않았는지 확인',confidence=.6))
   sizes=[r['properties'].get('font_size_pt') for r in o['runs'] if r['properties'].get('font_size_pt')];size=max(sizes) if sizes else None
   if not size:continue
   # Conservative geometric estimate, not a native rendered BoundWidth assertion.
   x,y,w,h=o['bounds_pt'];m=o['margins_pt'];width=max(w-m['lIns']-m['rIns'],1);height=max(h-m['tIns']-m['bIns'],1)
   try:
    f=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',round(size*10))
    lines=0
    for p in o['paragraphs']:
     line='';n=1
     for word in p['text'].split():
      candidate=(line+' '+word).strip()
      if f.getlength(candidate)>width*10 and line:n+=1;line=word
      else:line=candidate
     lines+=n
    estimated=lines*size*1.05
    if estimated>height*thresholds['overflow_estimate_ratio']:
     severity='Major' if estimated>height*3 and len(o['text'])>100 else 'Suggestion'
     out.append(issue(s,o,'spacing.text_overflow_risk',severity,height,round(estimated,2),'보수적 글자/줄 높이 추정; 실제 렌더로 확인 필요',deviation=round(estimated-height,2),confidence=.7 if severity=='Major' else .45,fix='본문 삭제 없이 상자 높이·너비·줄바꿈을 확인하세요.'))
   except OSError:pass
 return out

def inspect_consistency(deck,profile,thresholds):
 out=[];groups=collections.defaultdict(list)
 for s in deck['slides']:
  for o in s['objects']:
   expected=profile.get('roles',{}).get(o['role'],{})
   for prop in ['vertical_alignment','margins_pt']:
    if prop in expected and o.get(prop)!=expected[prop]:out.append(issue(s,o,'consistency.'+prop,'Minor',expected[prop],o.get(prop),'확인된 동일 역할의 텍스트 상자 속성',confidence=.9))
   if expected.get('paragraph_properties'):
    for p in o['paragraphs']:
     for prop,value in expected['paragraph_properties'].items():
      if p['properties'].get(prop)!=value:out.append(issue(s,o,'consistency.paragraph.'+prop,'Minor',value,p['properties'].get(prop),'확인된 역할별 문단·줄·글머리 속성',target='paragraph:'+str(p['paragraph_index']),confidence=.85))
   for r in o['runs']:
    if r['text'].strip():groups[(s['slide_type'],o['role'])].append((s,o,r))
 for (kind,role),members in groups.items():
  # Exclude intentional selected bold, scripts and role-specific reference grammar.
  for prop in ['font_latin','font_size_pt']:
   if profile.get('roles',{}).get(role,{}).get(prop) is not None:continue
   vals=[r['properties'].get(prop) for _,_,r in members if not r['properties'].get('baseline') and r['properties'].get(prop) is not None]
   count=collections.Counter(vals)
   if len(count)<2 or len(vals)<3:continue
   expected,n=count.most_common(1)[0]
   if n/len(vals)<.7:continue
   for s,o,r in members:
    actual=r['properties'].get(prop)
    if actual is not None and actual!=expected and not r['properties'].get('baseline'):out.append(issue(s,o,'consistency.'+prop,'Suggestion',expected,actual,'동일 역할·슬라이드 유형의 지배적 서식; 추론이며 자동 수정 불가',r,confidence=.65,target=kind+':'+role))
 return out

INSPECTORS={'typography':inspect_typography,'alignment':inspect_alignment,'spacing':inspect_spacing,'consistency':inspect_consistency,'scientific-notation':inspect_scientific}
def inspect(deck,profile,thresholds=None,categories=None):
 t={**THRESH,**(thresholds or {})};issues=[]
 for name,fn in INSPECTORS.items():
  if categories and name not in categories:continue
  issues+=fn(deck,profile,t)
 # Exact location/category unique; retained confidence and provenance.
 unique=[];seen=set()
 for i in issues:
  key=(i['slide_number'],i['shape_id'],i['text_run_index'],i['issue_category'],str(i['actual_value']))
  if key in seen:continue
  seen.add(key);i['issue_id']=f'FQA-{len(unique)+1:04}';i['evidence']['source_sha256']=deck['source_sha256'];unique.append(i)
 return unique

def compare(before,after):
 a=extract(before);b=extract(after);changes=[]
 def texts(d):return [(s['slide_id'],[(o['shape_id'],o['text']) for o in s['objects']]) for s in d['slides']]
 if texts(a)!=texts(b):changes.append({'category':'content.text_change','severity':'Critical','before':texts(a),'after':texts(b)})
 if a['media_sha256']!=b['media_sha256']:changes.append({'category':'content.image_change','severity':'Critical','before':a['media_sha256'],'after':b['media_sha256']})
 def scripts(d):return [(s['slide_id'],[(o['shape_id'],[(char,r['properties'].get('baseline',0)) for r in o['runs'] for char in r['text']]) for o in s['objects']]) for s in d['slides']]
 if scripts(a)!=scripts(b):changes.append({'category':'scientific.native_script_change','severity':'Critical','description':'Per-character native baseline changed; chemical notation or scientific meaning may be lost.'})
 def picture_effects(d):return [(s['slide_id'],[(o['shape_id'],o.get('image_crop'),o.get('image_effects_sha256')) for o in s['objects'] if o['kind']=='pic']) for s in d['slides']]
 if picture_effects(a)!=picture_effects(b):changes.append({'category':'content.image_crop_or_effect_change','severity':'Critical','description':'Picture crop, transparent-color/effect or blip fill changed with potentially identical image bytes.'})
 if a['protected_parts_sha256']!=b['protected_parts_sha256']:changes.append({'category':'content.chart_or_embedding_change','severity':'Critical'})
 if a['canvas_pt']!=b['canvas_pt']:changes.append({'category':'geometry.canvas_change','severity':'Major'})
 # Every shape, including pictures, retains geometry by default during formatting fixes.
 geom=lambda d:[(s['slide_id'],[(o['shape_id'],o['bounds_pt'],o['rotation']) for o in s['objects']]) for s in d['slides']]
 if geom(a)!=geom(b):changes.append({'category':'geometry.object_change','severity':'Major'})
 return {'before_sha256':a['source_sha256'],'after_sha256':b['source_sha256'],'content_preserved':not any(c['severity']=='Critical' for c in changes),'geometry_preserved':not any(c['category'].startswith('geometry') for c in changes),'changes':changes,'status':'FAIL' if changes else 'PASS','limitations':['Visual cropping/line wrapping can change even with identical content/geometry; rerender required.']}

def apply_fixes(source,destination,issues,approved_issue_ids):
 src=Path(source);dest=Path(destination)
 if dest.resolve()==src.resolve() or dest.exists():raise ValueError('Fix Mode requires a new output file; never overwrite the source')
 approved=set(approved_issue_ids);chosen=[i for i in issues if i['issue_id'] in approved]
 if approved-set(i['issue_id'] for i in issues):raise ValueError('Unknown approved issue ID')
 if chosen and any(i.get('evidence',{}).get('source_sha256')!=sha(src.read_bytes()) for i in chosen):raise ValueError('Stale audit/source hash: re-audit the exact source before applying fixes')
 if any(not i.get('auto_fix_allowed') or not i.get('fix') or i['fix']['property'] not in RULES['safe_fix_properties'] for i in chosen):raise ValueError('Selected issue is not an approved safe property fix')
 with zipfile.ZipFile(src) as z:parts={n:z.read(n) for n in z.namelist()}
 roots={};log=[]
 for i in chosen:
  part=i['evidence']['part'];root=roots.setdefault(part,xml(parts[part]));targets=root.xpath(i['evidence']['run_xpath'],namespaces=root.nsmap)
  if len(targets)!=1:raise ValueError('Stable run locator failed; re-audit exact source')
  r=targets[0];p=r.find('a:rPr',N)
  if p is None:p=E.Element('{'+A+'}rPr');r.insert(0,p)
  prop=i['fix']['property'];value=i['fix']['value']
  if prop.startswith('font_'):
   tag={'font_latin':'latin','font_east_asian':'ea','font_complex_script':'cs'}[prop];e=p.find('a:'+tag,N)
   if e is None:e=E.SubElement(p,'{'+A+'}'+tag)
   e.set('typeface',str(value))
  elif prop=='font_size_pt':p.set('sz',str(round(float(value)*100)))
  elif prop=='color':
   for old in p.findall('a:solidFill',N):p.remove(old)
   f=E.SubElement(p,'{'+A+'}solidFill');E.SubElement(f,'{'+A+'}srgbClr',val=value)
  log.append({'issue_id':i['issue_id'],'part':part,'shape_id':i['shape_id'],'text_run_index':i['text_run_index'],'property':prop,'before':i['actual_value'],'after':value,'scientific_text_changed':False})
 for p,r in roots.items():parts[p]=serialize(r)
 dest.parent.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
  for n,data in parts.items():z.writestr(n,data)
 regression=compare(src,dest)
 if not regression['content_preserved']:raise ValueError('Regression failed: content changed; output must not be delivered')
 return {'changes':log,'regression':regression}

def render(source,outdir,renderer=None,node=None):
 outdir=Path(outdir);outdir.mkdir(parents=True,exist_ok=True)
 renderer=renderer or os.environ.get('SMALL_LAB_PPT_RENDERER');node=node or os.environ.get('SMALL_LAB_NODE') or shutil.which('node')
 if not renderer:
  candidates=list(Path('C:/Users/user/.codex/plugins/cache/openai-primary-runtime/presentations').glob('*/skills/presentations/container_tools/render_presentation.mjs'))
  renderer=str(sorted(candidates)[-1]) if candidates else None
 if not node:
  candidates=list(Path('C:/Program Files/WindowsApps').glob('OpenAI.CodexPrimaryRuntime.*/dependencies/node/bin/node.exe'));node=str(sorted(candidates)[-1]) if candidates else None
 if not renderer or not node:return {'status':'NOT VERIFIED','reason':'Configure SMALL_LAB_PPT_RENDERER and SMALL_LAB_NODE or supply rendered slides.'}
 env=dict(os.environ)
 if 'RUNTIME_NODE_MODULES' not in env:
  p=Path(node).parents[1]/'node_modules'
  if p.exists():env['RUNTIME_NODE_MODULES']=str(p)
 try:
  r=subprocess.run([node,renderer,'--input',str(Path(source).resolve()),'--output_dir',str(outdir.resolve()),'--scale','1.2'],capture_output=True,text=True,encoding='utf8',errors='replace',timeout=180,env=env)
  paths=sorted(outdir.glob('slide-*.png'),key=lambda p:int(re.search(r'(\d+)\.png$',p.name)[1]))
  return {'status':'rendered' if r.returncode==0 and paths else 'NOT VERIFIED','paths':[str(p.resolve()) for p in paths],'renderer':renderer,'reason':r.stderr[-1000:] if r.returncode else None}
 except (OSError,subprocess.TimeoutExpired) as e:return {'status':'NOT VERIFIED','reason':str(e)}
def images(deck,renderdir,outdir,issues):
 out=Path(outdir);renderdir=Path(renderdir);annotated=out/'annotated-slides';annotated.mkdir(exist_ok=True)
 paths=sorted(renderdir.glob('slide-*.png'),key=lambda p:int(re.search(r'(\d+)\.png$',p.name)[1]));thumbs=[]
 for index,p in enumerate(paths,1):
  im=Image.open(p).convert('RGB');draw=ImageDraw.Draw(im);sx=im.width/deck['canvas_pt'][0];sy=im.height/deck['canvas_pt'][1]
  relevant=[i for i in issues if i['slide_number']==index and i['resolution_status']=='open']
  for i in relevant:
   obj=next((o for o in deck['slides'][index-1]['objects'] if o['shape_id']==i['shape_id']),None)
   if obj and obj['bounds_pt']:
    x,y,w,h=obj['bounds_pt'];draw.rectangle([x*sx,y*sy,(x+w)*sx,(y+h)*sy],outline='red' if i['severity'] in ['Critical','Major'] else 'orange',width=3);draw.text((x*sx,max(0,y*sy-13)),i['issue_id'],fill='red')
  im.save(annotated/p.name);thumb=Image.open(p).convert('RGB');thumb.thumbnail((480,360));thumbs.append((index,thumb.copy()))
 if thumbs:
  columns=2;rows=math.ceil(len(thumbs)/columns);sheet=Image.new('RGB',(columns*500,rows*390),'#eeeeee');d=ImageDraw.Draw(sheet)
  for k,(index,im) in enumerate(thumbs):x=(k%columns)*500+10;y=(k//columns)*390+25;sheet.paste(im,(x,y));d.text((x,y-18),f'Slide {index}',fill='black')
  sheet.save(out/'slide-contact-sheet.png')
 return {'rendered_slide_count':len(paths),'expected_slide_count':len(deck['slides']),'all_slides_rendered':len(paths)==len(deck['slides']),'contact_sheet':str((out/'slide-contact-sheet.png').resolve()) if thumbs else None}

def verdict(issues,verified):
 if any(i['severity'] in ['Critical','Major'] and i['resolution_status']=='open' for i in issues):return 'FAIL'
 if not verified:return 'NOT FULLY VERIFIED'
 return 'PASS WITH WARNINGS' if any(i['resolution_status']=='open' for i in issues) else 'PASS'
def markdown(report):
 lines=['# PPT 서식 검수 보고서','',f"최종 결과: **{report['status']}**",'',f"원본: `{Path(report['source_pptx']).name}`",f"검사 SHA-256: `{report['source_sha256']}`",'', '## 확인 범위','']
 for k,v in report['verification'].items():lines.append(f'- {k}: {v}')
 lines+=['','## 발견 항목','']
 if not report['issues']:lines+=['자동 검사에서 확인된 항목이 없습니다. 검사 미수행 항목을 PASS로 처리한 의미는 아닙니다.']
 for i in report['issues']:
  lines += [f"### {i['issue_id']} — {i['severity']} / {i['issue_category']}",'',f"슬라이드 {i['slide_number']}, 객체 `{i['shape_name']}` (ID {i['shape_id']}), run {i['text_run_index']}",f"- 실제 값: `{i['actual_value']}`",f"- 예상 값: `{i['expected_value']}`",f"- 근거: {i['applicable_style_rule']}",f"- 수정: {i['recommended_fix']}",f"- 자동 수정 허용: {i['auto_fix_allowed']}; 상태: {i['resolution_status']}",'']
 lines+=['','## 제한 및 미확인 항목','']+[f'- {v}' for v in report['limitations']]
 return '\n'.join(lines)+'\n'
def audit(source,outdir,profile=None,thresholds=None,reference_paths=None,mode='audit',approved_ids=None,before=None,render_dir=None,visual_review=None,do_render=False,task_id=None,requirement_ids=None,approved_profile=None):
 out=Path(outdir)
 if out.exists() and any(out.iterdir()):raise ValueError('Use a new/empty output directory to preserve audit history')
 out.mkdir(parents=True,exist_ok=True)
 refs=[extract(p) for p in reference_paths or []];refprofile=extract_style_profile(refs) if refs else None
 # Supplied profile is the current explicit rule set; project defaults are an approved baseline.
 resolved=merge_profile(current=profile,approved=approved_profile or DEFAULT_PROFILE,references=refprofile);deck=extract(source,resolved);issues=inspect(deck,resolved,thresholds)
 save(out/'extracted-formatting.json',deck);save(out/'style-profile.json',resolved)
 selected_render=render_dir
 rendered={'status':'NOT VERIFIED','reason':'No renderer invoked/rendered slides supplied'}
 if do_render:rendered=render(source,out/'rendered-slides');selected_render=out/'rendered-slides'
 elif render_dir:rendered={'status':'provided','directory':str(Path(render_dir).resolve())}
 image_info=images(deck,selected_render,out,issues) if selected_render and Path(selected_render).exists() else {'all_slides_rendered':False,'rendered_slide_count':0,'expected_slide_count':len(deck['slides'])}
 visual=load(visual_review) if isinstance(visual_review,(str,Path)) else visual_review
 visual_valid=bool(visual and visual.get('source_sha256')==deck['source_sha256'] and visual.get('reviewer_agent_id') and set(visual.get('inspected_slide_numbers',[]))==set(range(1,len(deck['slides'])+1)) and visual.get('status') in ['PASS','PASS WITH WARNINGS'])
 if visual_valid and visual.get('rendered_image_sha256') and selected_render:
  actual={p.name:sha(p.read_bytes()) for p in Path(selected_render).glob('slide-*.png')}
  if actual!=visual['rendered_image_sha256']:visual_valid=False
 if visual_valid:
  for resolution in visual.get('issue_resolutions',[]):
   finding=next((i for i in issues if i['issue_id']==resolution.get('issue_id')),None)
   if finding and resolution.get('resolution_status') in ['false_positive','intentional','resolved'] and isinstance(resolution.get('evidence'),str) and len(resolution['evidence'].strip())>15:
     if finding['severity']=='Critical':continue
     finding['resolution_status']=resolution['resolution_status'];finding['independent_resolution_evidence']=resolution['evidence'];finding['reviewer_agent_id']=visual['reviewer_agent_id']
  if selected_render and Path(selected_render).exists():image_info=images(deck,selected_render,out,issues)
 changes={'changes':[]};regression=None
 if mode=='fix':
  if approved_ids is None:raise ValueError('Fix Mode requires explicit approved issue IDs (may be empty)')
  changes=apply_fixes(source,out/'reviewed.pptx',issues,approved_ids)
  # Re-audit actual stored output. Source findings remain visible with resolution status.
  updated=extract(out/'reviewed.pptx',resolved);newissues=inspect(updated,resolved,thresholds);save(out/'post-fix-extracted-formatting.json',updated);save(out/'post-fix-issues.json',newissues)
  for i in issues:
   if i['issue_id'] in approved_ids:i['resolution_status']='fixed_pending_visual_recheck'
  regression=changes['regression'];visual_valid=False
  if do_render:
   render(out/'reviewed.pptx',out/'reviewed-rendered-slides')
  # Report no pass until all new findings and the new exact file have been reviewed.
 elif mode=='regression':
  if not before:raise ValueError('Regression Review Mode requires --before')
  regression=compare(before,source)
  if regression['status']=='FAIL':
   for c in regression['changes']:
    issues.append({'issue_id':f'FQA-{len(issues)+1:04}','slide_number':0,'slide_id':None,'shape_id':None,'shape_name':'presentation','text_excerpt':'','text_run_index':None,'issue_category':c['category'],'severity':c['severity'],'confidence':1.0,'expected_value':'콘텐츠·그림·과학적 의미 보존','actual_value':c,'deviation':None,'comparison_target':str(before),'applicable_style_rule':'수정 전후 회귀 검사','evidence':regression,'recommended_fix':'누락 또는 변경된 원문·그림을 복원하세요.','auto_fix_allowed':False,'resolution_status':'open'})
 elif mode!='audit':raise ValueError('Unknown inspection mode')
 save(out/'change-log.json',changes)
 if regression:save(out/'regression-comparison.json',regression)
 report={'schema_version':'1.0','inspection_mode':mode,'source_pptx':str(Path(source).resolve()),'source_sha256':deck['source_sha256'],'task_id':task_id,'linked_requirement_ids':requirement_ids or [],'issues':issues,'status':verdict(issues,False),'verification':{'OOXML 구조/속성':'CHECKED','모든 슬라이드 렌더링':image_info['all_slides_rendered'],'독립 시각 검수':visual_valid,'PowerPoint native TextRange2 bounds':'NOT VERIFIED','폰트 대체 실제 동작':'NOT VERIFIED','래스터 그래프 내부 글꼴 속성':'NOT VERIFIED; 시각 검수 구분'},'rendering':rendered,'image_outputs':image_info,'limitations':deck['limitations']+(['각 역할의 확인된 사용자 기준이 부족합니다.'] if not resolved.get('roles') else [])+(['승인 수정본의 재렌더와 독립 시각 검수를 완료하기 전 PASS로 처리하지 않습니다.'] if mode=='fix' else []),'builder_revision_requests':[{'issue_id':i['issue_id'],'owner':'PPT Builder','slide_number':i['slide_number'],'shape_id':i['shape_id'],'recommended_fix':i['recommended_fix'],'linked_requirement_ids':requirement_ids or []} for i in issues if i['resolution_status']=='open' and i['severity'] in ['Critical','Major']]}
 report['automated_and_visual_status']=verdict(issues,image_info['all_slides_rendered'] and visual_valid)
 report['capabilities']={'run_font_inheritance':'CHECKED for supported slide placeholders, master text styles and theme fonts','run_language_fonts':'CHECKED against explicit script-specific map; aliases allowed','group_coordinates':'CHECKED for nested scale/translation; rotated/flipped groups NOT VERIFIED','paragraph_spacing_bullets_margins':'EXTRACTED; compared when explicit same-role expected properties supplied','cross_role_visual_importance':'NOT VERIFIED automatically; independent storyboard/user review required','reference_year_journal_volume_style':'CHECKED for parseable journal/year/volume form; bibliography correctness not changed','chart_table_special_inheritance':'NOT VERIFIED; direct table text extracted, complex labels require visual/native checks','raster_graph_font_size_pt':'NOT VERIFIED from image bytes; independent visual comparison required','native_TextRange2_bound_width':'NOT VERIFIED; conservative overflow estimate only'}
 save(out/'formatting-qa-report.json',report);(out/'formatting-qa-report.md').write_text(markdown(report),encoding='utf8');return report

def cli(command=None):
 ap=argparse.ArgumentParser(description='Independent Small Lab PPT formatting QA')
 ap.add_argument('--source-pptx',required=True);ap.add_argument('--style-profile');ap.add_argument('--approved-template-profile');ap.add_argument('--thresholds');ap.add_argument('--output-directory',required=True);ap.add_argument('--user-reference-pptx',action='append',default=[]);ap.add_argument('--inspection-mode',choices=['audit','fix','regression'],default='audit');ap.add_argument('--approved-issue-ids',nargs='*');ap.add_argument('--before');ap.add_argument('--render-dir');ap.add_argument('--render',action='store_true');ap.add_argument('--visual-review');ap.add_argument('--task-id');ap.add_argument('--linked-requirement-ids',nargs='*',default=[]);ap.add_argument('--storyboard');ap.add_argument('--original-user-requirements')
 args=ap.parse_args();profile=load(args.style_profile) if args.style_profile else None;thresholds=load(args.thresholds) if args.thresholds else None;approved_profile=load(args.approved_template_profile) if args.approved_template_profile else None
 if command=='extract':
  out=Path(args.output_directory);out.mkdir(parents=True,exist_ok=True);d=extract(args.source_pptx,profile);save(out/'extracted-formatting.json',d);save(out/'style-profile.json',extract_style_profile([extract(p) for p in args.user_reference_pptx] or [d]));print(json.dumps({'status':'EXTRACTED','limitations':d['limitations']}));return
 if command=='render':print(json.dumps(render(args.source_pptx,args.output_directory),ensure_ascii=False));return
 if command=='compare':
  if not args.before:ap.error('--before required')
  out=Path(args.output_directory);out.mkdir(parents=True,exist_ok=True);r=compare(args.before,args.source_pptx);save(out/'regression-comparison.json',r);print(json.dumps(r,ensure_ascii=False));return
 if command in INSPECTORS:
  out=Path(args.output_directory);out.mkdir(parents=True,exist_ok=True);d=extract(args.source_pptx,profile);i=inspect(d,profile,thresholds,[command]);save(out/(command+'-issues.json'),i);print(json.dumps({'issues':len(i),'automated_checks_only':True}));return
 if command=='fix':args.inspection_mode='fix'
 report=audit(args.source_pptx,args.output_directory,profile,thresholds,args.user_reference_pptx,args.inspection_mode,args.approved_issue_ids,args.before,args.render_dir,args.visual_review,args.render,args.task_id,args.linked_requirement_ids,approved_profile)
 if args.storyboard or args.original_user_requirements:
  # Preserve input pointers, never pretend the deterministic checker semantically read them.
  report['context_inputs']={'storyboard':args.storyboard,'original_user_requirements':args.original_user_requirements,'semantic_comparison':'Requires independent host reviewer; not inferred by scripts'};save(Path(args.output_directory)/'formatting-qa-report.json',report)
 print(json.dumps({'status':report['status'],'issues':len(report['issues']),'report':str(Path(args.output_directory)/'formatting-qa-report.md')},ensure_ascii=False))
if __name__=='__main__':cli()
