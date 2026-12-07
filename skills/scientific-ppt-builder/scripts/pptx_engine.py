"""Original template-preserving OOXML builder. No python-pptx or model/API calls."""
import argparse, copy, hashlib, json, math, posixpath, uuid, zipfile
from pathlib import Path
from lxml import etree as E
from PIL import Image
from native_scripts import split_scripts
from style_checks import check as check_user_style
P='http://schemas.openxmlformats.org/presentationml/2006/main'; A='http://schemas.openxmlformats.org/drawingml/2006/main'; R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'; REL='http://schemas.openxmlformats.org/package/2006/relationships'; CT='http://schemas.openxmlformats.org/package/2006/content-types'; N={'p':P,'a':A,'r':R};EMU=914400
PARSER=E.XMLParser(resolve_entities=False,no_network=True)
def xml(s):return E.fromstring(s.encode() if isinstance(s,str) else s,PARSER)
def out(e):return E.tostring(e,xml_declaration=True,encoding='UTF-8',standalone=True)
def node(tag,**attrs):return E.Element(tag,{k:str(v) for k,v in attrs.items()})
def relationships(rows):return out(E.Element('{'+REL+'}Relationships',nsmap={None:REL})) if not rows else ('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="'+REL+'">'+''.join('<Relationship Id="'+i+'" Type="'+R+'/'+t+'" Target="'+target+'"/>' for i,t,target in rows)+'</Relationships>').encode()
def tree():return xml('<p:spTree xmlns:p="'+P+'" xmlns:a="'+A+'" xmlns:r="'+R+'"><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree>')
def blank_slide(tag='sld'):
    root=E.Element('{'+P+'}'+tag,nsmap={'p':P,'a':A,'r':R});cs=E.SubElement(root,'{'+P+'}cSld');cs.append(tree());return root
def types(parts):
    root=E.Element('{'+CT+'}Types',nsmap={None:CT});E.SubElement(root,'{'+CT+'}Default',Extension='rels',ContentType='application/vnd.openxmlformats-package.relationships+xml');E.SubElement(root,'{'+CT+'}Default',Extension='xml',ContentType='application/xml')
    kinds={'presentation':'presentation','slideMasters':'slideMaster','slideLayouts':'slideLayout','slides':'slide','notesSlides':'notesSlide','notesMasters':'notesMaster'}
    for name in parts:
        if name.endswith('.xml') and name.startswith('ppt/'):
            base=name.split('/')[1];kind=kinds.get(base)
            mime='application/vnd.openxmlformats-officedocument.theme+xml' if base=='theme' else 'application/vnd.openxmlformats-officedocument.presentationml.'+('presentation.main' if base=='presentation.xml' else kind)+ '+xml' if kind or base=='presentation.xml' else None
            if mime:E.SubElement(root,'{'+CT+'}Override',PartName='/'+name,ContentType=mime)
    media={'png':'image/png','jpg':'image/jpeg','jpeg':'image/jpeg','gif':'image/gif','svg':'image/svg+xml','emf':'image/x-emf','wmf':'image/x-wmf','tif':'image/tiff','tiff':'image/tiff'}
    for ext in {Path(n).suffix[1:].lower() for n in parts if n.startswith('ppt/media/')}:
        if ext not in media:raise ValueError('Unsupported figure format: '+ext)
        E.SubElement(root,'{'+CT+'}Default',Extension=ext,ContentType=media[ext])
    return out(root)
def write(parts,file):
    if Path(file).exists():raise FileExistsError(file)
    Path(file).parent.mkdir(parents=True,exist_ok=True);parts['[Content_Types].xml']=types(parts)
    with zipfile.ZipFile(file,'w',zipfile.ZIP_DEFLATED) as z:
        for name,value in parts.items():z.writestr(name,value)
def make_template(source,destination):
    with zipfile.ZipFile(source) as z:
        src=xml(z.read('ppt/presentation.xml'));size=copy.deepcopy(src.find('p:sldSz',N));master=xml(z.read('ppt/slideMasters/slideMaster1.xml'));st=master.find('p:cSld/p:spTree',N)
        for child in list(st)[2:]:st.remove(child)
        ids=master.find('p:sldLayoutIdLst',N)
        if ids is not None:master.remove(ids)
        ids=E.Element('{'+P+'}sldLayoutIdLst');master.insert(2,ids)
        parts={};chosen=[]
        for name in sorted(n for n in z.namelist() if n.startswith('ppt/slideLayouts/') and n.endswith('.xml')):
            layout=xml(z.read(name));text=' '.join(layout.xpath('//a:t/text()',namespaces=N));is_cover='Name' in text and any(e.tag=='{'+P+'}pic' for e in layout.iter());is_body=layout.xpath('//a:custGeom',namespaces=N) and '#' in text
            if (is_cover and not any(k=='cover' for k,_ in chosen)) or (is_body and not any(k=='body' for k,_ in chosen)):chosen.append(('cover' if is_cover else 'body',layout))
        if len(chosen)!=2:
            chosen=[]
            # Wide references keep their decoration in slide objects, not layouts.
            # Retain only native header/footer shapes; never scale standard artwork.
            for kind,index in [('cover',1),('body',3)]:
                source_slide=xml(z.read(f'ppt/slides/slide{index}.xml'));layout=blank_slide('sldLayout');layout.set('type','blank');layout.set('preserve','1');target=layout.find('p:cSld/p:spTree',N)
                canvas_h=int(size.get('cy'))
                for obj in source_slide.findall('p:cSld/p:spTree/p:sp',N):
                    xf=obj.find('p:spPr/a:xfrm',N)
                    if xf is None:continue
                    y=int(xf.find('a:off',N).get('y'));h=int(xf.find('a:ext',N).get('cy'))
                    if y+h<canvas_h*.15 or y>canvas_h*.97:
                        retained=copy.deepcopy(obj);texts=retained.findall('.//a:t',N)
                        if texts:
                            x=int(xf.find('a:off',N).get('x'));cw=int(size.get('cx'))
                            role='#' if x<cw*.06 else 'Sub-title' if y>canvas_h*.08 else 'Title'
                            texts[0].text=role
                            for extra in texts[1:]:extra.text=''
                        target.append(retained)
                chosen.append((kind,layout))
        chosen.sort(key=lambda x:x[0]!='cover')
        for i,(kind,layout) in enumerate(chosen,1):
            st=layout.find('p:cSld/p:spTree',N)
            for shape in list(st)[2:]:
                if shape.tag=='{'+P+'}pic':st.remove(shape);continue
                texts=shape.xpath('.//a:t/text()',namespaces=N);name=shape.find('.//p:cNvPr',N)
                role='Title' if 'Title' in texts else 'Subtitle' if 'Sub-title' in texts else 'Section number' if '#' in texts else 'Slide number' if '‹#›' in texts else 'Author' if 'Name' in texts else None
                if role and name is not None:name.set('name',role)
                for t in shape.findall('.//a:t',N):t.text=''
            parts[f'ppt/slideLayouts/slideLayout{i}.xml']=out(layout);parts[f'ppt/slideLayouts/_rels/slideLayout{i}.xml.rels']=relationships([('rId1','slideMaster','../slideMasters/slideMaster1.xml')]);E.SubElement(ids,'{'+P+'}sldLayoutId',id=str(2147483648+i),attrib={'{'+R+'}id':'rId'+str(i+1)})
        parts['ppt/slideMasters/slideMaster1.xml']=out(master);parts['ppt/slideMasters/_rels/slideMaster1.xml.rels']=relationships([('rId1','theme','../theme/theme1.xml'),('rId2','slideLayout','../slideLayouts/slideLayout1.xml'),('rId3','slideLayout','../slideLayouts/slideLayout2.xml')]);parts['ppt/theme/theme1.xml']=z.read('ppt/theme/theme1.xml')
        pres=E.Element('{'+P+'}presentation',nsmap={'p':P,'a':A,'r':R});ml=E.SubElement(pres,'{'+P+'}sldMasterIdLst');E.SubElement(ml,'{'+P+'}sldMasterId',id='2147483648',attrib={'{'+R+'}id':'rId1'});E.SubElement(pres,'{'+P+'}sldIdLst');pres.append(size);E.SubElement(pres,'{'+P+'}notesSz',cx='6858000',cy='9144000');parts['ppt/presentation.xml']=out(pres);parts['ppt/_rels/presentation.xml.rels']=relationships([('rId1','slideMaster','slideMasters/slideMaster1.xml')]);parts['_rels/.rels']=relationships([('rId1','officeDocument','ppt/presentation.xml')]);write(parts,destination)
def paragraph(text,size=14,color='000000',bold=False,font='Arial',baseline=None):
    p=E.Element('{'+A+'}p');pr=E.SubElement(p,'{'+A+'}pPr');pr.set('marL','0');pr.set('indent','0');E.SubElement(pr,'{'+A+'}buNone')
    supplied=text if isinstance(text,list) else [{'text':str(text)}]
    runs=[]
    for item in supplied:
        for part in split_scripts(item['text']) or [{'text':'','script':None}]:
            run={**item,'text':part['text']}
            script=part['script'] or item.get('script')
            if script:
                run['baseline']=30000 if script=='superscript' else -25000
            runs.append(run)
    for item in runs:
        r=E.SubElement(p,'{'+A+'}r');rp=E.SubElement(r,'{'+A+'}rPr',lang='en-US',sz=str(round(item.get('size',size)*100)),b='1' if item.get('bold',bold) else '0')
        if 'baseline' in item:rp.set('baseline',str(item['baseline']))
        if item.get('italic'):rp.set('i','1')
        fill=E.SubElement(rp,'{'+A+'}solidFill');E.SubElement(fill,'{'+A+'}srgbClr',val=item.get('color',color));E.SubElement(rp,'{'+A+'}latin',typeface=item.get('font',font));E.SubElement(rp,'{'+A+'}ea',typeface='Malgun Gothic');t=E.SubElement(r,'{'+A+'}t');t.text=item['text'];t.set('{http://www.w3.org/XML/1998/namespace}space','preserve')
    return p
def shape(object_id,spec):
    sp=E.Element('{'+P+'}sp');nv=E.SubElement(sp,'{'+P+'}nvSpPr');E.SubElement(nv,'{'+P+'}cNvPr',id=str(object_id),name=spec['id']);E.SubElement(nv,'{'+P+'}cNvSpPr');E.SubElement(nv,'{'+P+'}nvPr');pr=E.SubElement(sp,'{'+P+'}spPr');xf=E.SubElement(pr,'{'+A+'}xfrm');x,y,w,h=spec['bounds'];E.SubElement(xf,'{'+A+'}off',x=str(round(x*EMU)),y=str(round(y*EMU)));E.SubElement(xf,'{'+A+'}ext',cx=str(round(w*EMU)),cy=str(round(h*EMU)));geo=E.SubElement(pr,'{'+A+'}prstGeom',prst=spec.get('geometry','rect'));E.SubElement(geo,'{'+A+'}avLst')
    fill=E.SubElement(pr,'{'+A+'}solidFill' if spec.get('fill') else '{'+A+'}noFill')
    if spec.get('fill'):E.SubElement(fill,'{'+A+'}srgbClr',val=spec['fill'])
    ln=E.SubElement(pr,'{'+A+'}ln',w='12700');lf=E.SubElement(ln,'{'+A+'}solidFill' if spec.get('stroke') else '{'+A+'}noFill')
    if spec.get('stroke'):E.SubElement(lf,'{'+A+'}srgbClr',val=spec['stroke'])
    body=E.SubElement(sp,'{'+P+'}txBody');E.SubElement(body,'{'+A+'}bodyPr',lIns='0',rIns='0',tIns='0',bIns='0',wrap='square');E.SubElement(body,'{'+A+'}lstStyle')
    for text in spec.get('paragraphs',[spec.get('text','')]):
        para=paragraph(text,spec.get('font_size',14),spec.get('color','000000'),spec.get('bold',False),spec.get('font','Arial'))
        pp=para.find('a:pPr',N);pp.set('algn',spec.get('align','l'));pp.set('latinLnBrk','0');pp.set('eaLnBrk','0')
        if spec.get('bullet'):
            pp=para.find('a:pPr',N)
            for no in pp.findall('a:buNone',N):pp.remove(no)
            pp.set('marL','171450');pp.set('indent','-171450')
            E.SubElement(pp,'{'+A+'}buFont',typeface=spec.get('bullet_font','Arial'))
            E.SubElement(pp,'{'+A+'}buChar',char=spec.get('bullet_char','•'))
        body.append(para)
    return sp
def fill_header(slide,layout,values):
    for source in layout.findall('p:cSld/p:spTree/p:sp',N):
        name=source.find('p:nvSpPr/p:cNvPr',N).get('name')
        if name not in values:continue
        sp=copy.deepcopy(source);body=sp.find('p:txBody',N);para=body.find('a:p',N);original=para.find('.//a:rPr',N) if para is not None else None
        for p in body.findall('a:p',N):body.remove(p)
        p=paragraph(str(values[name]),20 if name=='Title' else 16 if name=='Subtitle' else 24 if name=='Section number' else 12,'FFFFFF' if name in ['Title','Subtitle'] else '002856',True)
        if original is not None:
            for r in p.findall('a:r',N):
                current=r.find('a:rPr',N);baseline=current.get('baseline') if current is not None else None
                if current is not None:r.remove(current)
                inherited=copy.deepcopy(original)
                if baseline:
                    inherited.set('baseline',baseline)
                r.insert(0,inherited)
        body.append(p);slide.find('p:cSld/p:spTree',N).append(sp)
def build(spec_file,output):
    spec=json.loads(Path(spec_file).read_text(encoding='utf8'));root=Path(__file__).resolve().parents[1];profile=spec.get('design_profile_id','research_standard');template=Path(spec.get('reference_template',root/'profiles'/profile/'master.pptx'))
    style_errors=check_user_style(spec)
    if style_errors:raise ValueError('User style check: '+'; '.join(style_errors))
    with zipfile.ZipFile(template) as z:parts={n:z.read(n) for n in z.namelist()}
    pres=xml(parts['ppt/presentation.xml']);ids=pres.find('p:sldIdLst',N)
    for e in list(ids):ids.remove(e)
    width,height=[int(pres.find('p:sldSz',N).get(k))/EMU for k in ['cx','cy']];manifest={'version':'1.0','canvas_inches':[width,height],'profile':profile,'slides':[],'missing_assets':[],'visual_review':'not_performed'};prows=[('rId1','slideMaster','slideMasters/slideMaster1.xml')]
    families={}
    for i,record in enumerate(spec['slides'],1):
        current=copy.deepcopy(record);family=current.get('slide_family_id')
        if family and family in families:
            base=copy.deepcopy(families[family]);objects={o['id']:o for o in base.get('objects',[])}
            for key in current.get('removed_objects',[]):objects.pop(key,None)
            for item in current.get('objects',[]):
                if item['id'] in current.get('locked_geometry',[]) and item['id'] in objects and item['bounds']!=objects[item['id']]['bounds']:raise ValueError('Locked family geometry changed: '+item['id'])
                objects[item['id']]=item
            base.update(current);base['objects']=list(objects.values());current=base
        if family:families[family]=copy.deepcopy(current)
        kind=1 if current.get('layout_archetype')=='cover' else 2;layout=xml(parts[f'ppt/slideLayouts/slideLayout{kind}.xml']);slide=blank_slide();fill_header(slide,layout,{'Title':current.get('section_title',spec.get('title','')),'Subtitle':current.get('slide_subtitle',''),'Section number':current.get('section_id','1'),'Slide number':str(i),'Author':spec.get('author','')});st=slide.find('p:cSld/p:spTree',N);srows=[('rId1','slideLayout',f'../slideLayouts/slideLayout{kind}.xml'),('rId2','notesSlide',f'../notesSlides/notesSlide{i}.xml')];seen=set();sources=[];objects=[]
        for j,obj in enumerate(current.get('objects',[]),100):
            if obj['id'] in seen:raise ValueError('Duplicate object ID')
            seen.add(obj['id'])
            bounds=obj['bounds'];x,y,w,h=bounds
            if not all(isinstance(v,(int,float)) and math.isfinite(v) for v in bounds) or w<=0 or h<=0:raise ValueError('Invalid object geometry')
            if (x<0 or y<0 or x+w>width+.01 or y+h>height+.01) and not obj.get('intentional_overlap'):raise ValueError('Unintentional off-slide object: '+obj['id'])
            typ=obj.get('type','text');object_record={'id':obj['id'],'type':typ,'bounds':bounds,'linked_requirement_ids':obj.get('linked_requirement_ids',current.get('linked_requirement_ids',[])),'intentional_overlap':obj.get('intentional_overlap',[])}
            if typ=='image':
                asset=Path(obj['path'])
                if not asset.is_file():raise ValueError('Missing required scientific asset: '+str(asset))
                if obj.get('origin')=='literature' and not obj.get('citation'):raise ValueError('Literature asset requires a local citation')
                media=f'figure-{i}-{j}'+asset.suffix.lower();parts['ppt/media/'+media]=asset.read_bytes();rid='rId'+str(j);srows.append((rid,'image','../media/'+media));pic=xml('<p:pic xmlns:p="'+P+'" xmlns:a="'+A+'" xmlns:r="'+R+'"><p:nvPicPr><p:cNvPr id="'+str(j)+'" name="'+obj['id']+'"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1" cy="1"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>')
                ratio=obj.get('aspect_ratio')
                if ratio is None:
                    try:
                        with Image.open(asset) as image:ratio=image.width/image.height
                    except Exception:raise ValueError('Vector assets require the original aspect_ratio')
                if obj.get('crop'):
                    left,top,right,bottom=obj['crop']
                    if min(left,top,right,bottom)<0 or left+right>=1 or top+bottom>=1:raise ValueError('Invalid native picture crop')
                    ratio=ratio*(1-left-right)/(1-top-bottom)
                    bf=pic.find('p:blipFill',N);bf.insert(1,node('{'+A+'}srcRect',l=round(left*100000),t=round(top*100000),r=round(right*100000),b=round(bottom*100000)))
                    object_record['crop']=obj['crop']
                fitted_w=min(w,h*ratio);fitted_h=fitted_w/ratio;xf=pic.find('p:spPr/a:xfrm',N);xf[0].set('x',str(round((x+(w-fitted_w)/2)*EMU)));xf[0].set('y',str(round((y+(h-fitted_h)/2)*EMU)));xf[1].set('cx',str(round(fitted_w*EMU)));xf[1].set('cy',str(round(fitted_h*EMU)));st.append(pic);object_record['sha256']=hashlib.sha256(asset.read_bytes()).hexdigest()
                if obj.get('citation'):
                    sources.append(obj['citation'])
                    if not obj.get('citation_hidden'):
                        credit={'id':obj['id']+'-citation','bounds':obj.get('citation_anchor',[x,y+h+.03,w,.3]),'font_size':obj.get('citation_font_size',9),'color':'808080','align':'r'}
                        if obj.get('citation_runs'):credit['paragraphs']=[obj['citation_runs']]
                        else:credit['text']=obj['citation']
                        st.append(shape(j+10000,credit))
            elif typ=='native_xml':
                data=Path(obj['path']).read_bytes()
                if b'<!DOCTYPE' in data or b'<!ENTITY' in data:raise ValueError('Unsafe XML')
                native=xml(data);nv=native.find('.//p:cNvPr',N)
                if nv is None:raise ValueError('Native object must be a complete PowerPoint shape')
                if native.xpath('//@r:embed | //@r:link | //@r:id',namespaces=N):raise ValueError('Native object has external package relationships; use an existing-package editor')
                nv.set('id',str(j));nv.set('name',obj['id']);st.append(native)
            elif typ in ['text','shape']:st.append(shape(j,obj))
            else:raise ValueError('Unsupported native object type; provide approved source object: '+typ)
            objects.append(object_record)
        # Ensure all newly authored object IDs are unique, including inherited placeholders.
        for j,nv in enumerate(slide.findall('.//p:cNvPr',N),1):nv.set('id',str(j))
        parts[f'ppt/slides/slide{i}.xml']=out(slide);parts[f'ppt/slides/_rels/slide{i}.xml.rels']=relationships(srows);rid='rId'+str(i+1);prows.append((rid,'slide',f'slides/slide{i}.xml'));E.SubElement(ids,'{'+P+'}sldId',id=str(i+255),attrib={'{'+R+'}id':rid})
        scripts_requested=spec.get('include_speaker_notes',False)
        if scripts_requested and not current.get('speaker_notes'):manifest['missing_assets'].append({'slide_id':current['slide_id'],'type':'speaker_notes','owner':'scientific_writing','action':'Request explicitly requested script'})
        notes=blank_slide('notes');notes.find('p:cSld/p:spTree',N).append(shape(2,{'id':'Speaker notes','bounds':[0,0,7,9],'paragraphs':(['Scientific Writing — supplied script',current.get('speaker_notes',''),''] if scripts_requested else [])+['Sources',*sources,*current.get('citations',[])],'font_size':12}));notes.find('p:cSld/p:spTree/p:sp/p:nvSpPr/p:nvPr',N).append(node('{'+P+'}ph',type='body',idx='1'));parts[f'ppt/notesSlides/notesSlide{i}.xml']=out(notes);parts[f'ppt/notesSlides/_rels/notesSlide{i}.xml.rels']=relationships([('rId1','slide',f'../slides/slide{i}.xml')]);manifest['slides'].append({'slide_id':current['slide_id'],'number':i,'section_id':current.get('section_id'),'family_id':family,'reference':current.get('reference_slide_number'),'objects':objects,'notes_present':scripts_requested and bool(current.get('speaker_notes'))})
    parts['ppt/presentation.xml']=out(pres);parts['ppt/_rels/presentation.xml.rels']=relationships(prows);write(parts,output);Path(str(output)+'.manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8');return manifest
if __name__=='__main__':
    p=argparse.ArgumentParser();sp=p.add_subparsers(dest='op',required=True);t=sp.add_parser('template');t.add_argument('source');t.add_argument('output');b=sp.add_parser('build');b.add_argument('spec');b.add_argument('output');a=p.parse_args();make_template(a.source,a.output) if a.op=='template' else build(a.spec,a.output)
