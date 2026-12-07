"""Inspect PPTX OOXML without importing scientific data into the reusable skill."""
import argparse, collections, hashlib, json, posixpath, re, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
N={'p':'http://schemas.openxmlformats.org/presentationml/2006/main','a':'http://schemas.openxmlformats.org/drawingml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
EMU=914400
def rels(z,part):
    name=posixpath.join(posixpath.dirname(part),'_rels',posixpath.basename(part)+'.rels')
    if name not in z.namelist(): return {}
    return {r.get('Id'):{'type':r.get('Type'),'target':posixpath.normpath(posixpath.join(posixpath.dirname(part),r.get('Target'))),'external':r.get('TargetMode')=='External'} for r in ET.fromstring(z.read(name))}
def inspect(file):
    with zipfile.ZipFile(file) as z:
        presentation=ET.fromstring(z.read('ppt/presentation.xml'));size=presentation.find('p:sldSz',N);w,h=int(size.get('cx'))/EMU,int(size.get('cy'))/EMU
        fonts=collections.Counter();sizes=collections.Counter();colors=collections.Counter();parts={};notes=[]
        links=rels(z,'ppt/presentation.xml');ordered=[links[s.get('{'+N['r']+'}id')]['target'] for s in presentation.findall('p:sldIdLst/p:sldId',N)]
        for part in z.namelist():
            if not re.match(r'ppt/(slides|slideMasters|slideLayouts|theme)/[^/]+\.xml$',part): continue
            tree=ET.fromstring(z.read(part));shapes=[]
            for shape in tree.findall('.//p:spTree/*',N):
                tag=shape.tag.split('}')[-1]
                if tag in ['nvGrpSpPr','grpSpPr']:continue
                text='\n'.join(''.join(p.itertext()) for p in shape.findall('.//a:t',N))
                name=shape.find('.//p:cNvPr',N);xf=shape.find('.//a:xfrm',N);bounds=None
                if xf is not None:
                    off=xf.find('a:off',N);ext=xf.find('a:ext',N)
                    if off is not None and ext is not None:bounds=[round(int(off.get('x'))/EMU,4),round(int(off.get('y'))/EMU,4),round(int(ext.get('cx'))/EMU,4),round(int(ext.get('cy'))/EMU,4)]
                runs=[]
                for run in shape.findall('.//a:r',N):
                    prop=run.find('a:rPr',N);t=run.find('a:t',N);runs.append({'text':t.text if t is not None else '', 'properties':ET.tostring(prop,encoding='unicode') if prop is not None else None})
                shapes.append({'name':name.get('name') if name is not None else '', 'id':name.get('id') if name is not None else None,'kind':tag,'bounds_inches':bounds,'text':text,'runs':runs,'groups':len(shape.findall('.//p:grpSp',N)),'images':len(shape.findall('.//a:blip',N)),'tables':len(shape.findall('.//a:tbl',N)),'equations':sum(1 for e in shape.iter() if e.tag.endswith('}oMath')),'crop':[dict(x.attrib) for x in shape.findall('.//a:srcRect',N)]})
            for e in tree.iter():
                if e.tag.endswith(('}latin','}ea','}cs')) and e.get('typeface'):fonts[e.get('typeface')]+=1
                if e.tag.endswith(('}rPr','}defRPr','}endParaRPr')) and e.get('sz'):sizes[str(int(e.get('sz'))/100)]+=1
                if e.tag.endswith('}srgbClr'):colors[e.get('val')]+=1
            parts[part]={'shapes':shapes,'relationships':rels(z,part)}
        slides=[]
        for i,part in enumerate(ordered,1):
            slide=parts[part];slide.update({'number':i,'part':part});slide['notes']=''
            for link in slide['relationships'].values():
                if link['type'].endswith('/notesSlide') and link['target'] in z.namelist():slide['notes']='\n'.join(e.text or '' for e in ET.fromstring(z.read(link['target'])).findall('.//a:t',N))
            slides.append(slide)
        return {'file':Path(file).name,'sha256':hashlib.sha256(Path(file).read_bytes()).hexdigest(),'dimensions_inches':[w,h],'profile':'research_standard' if abs(w/h-4/3)<.01 else 'research_widescreen','slide_count':len(slides),'fonts':dict(fonts.most_common()),'sizes_pt':dict(sizes.most_common()),'rgb':dict(colors.most_common()),'slides':slides,'parts':parts,'media':[{'part':p,'bytes':z.getinfo(p).file_size,'sha256':hashlib.sha256(z.read(p)).hexdigest()} for p in z.namelist() if p.startswith('ppt/media/')]}
def public_index(corpus):
    return [{'deck':d['file'],'sha256':d['sha256'],'profile':d['profile'],'slide_count':d['slide_count'],'dimensions_inches':d['dimensions_inches'],'fonts':d['fonts'],'sizes_pt':d['sizes_pt'],'rgb':d['rgb'],'slides':[{'number':s['number'],'object_count':len(s['shapes']),'figure_count':sum(x['images'] for x in s['shapes']),'table_count':sum(x['tables'] for x in s['shapes']),'equation_count':sum(x['equations'] for x in s['shapes']),'objects':[{'kind':x['kind'],'bounds_inches':x['bounds_inches']} for x in s['shapes']]} for s in d['slides']]} for d in corpus]
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('directory');p.add_argument('--private-output',required=True);p.add_argument('--public-output');a=p.parse_args();corpus=[inspect(f) for f in sorted(Path(a.directory).glob('*.pptx'))];Path(a.private_output).write_text(json.dumps(corpus,ensure_ascii=False,indent=2),encoding='utf8')
    if a.public_output:Path(a.public_output).write_text(json.dumps(public_index(corpus),ensure_ascii=False,indent=2),encoding='utf8')
    print(json.dumps([{'file':d['file'],'slides':d['slide_count'],'size':d['dimensions_inches'],'fonts':list(d['fonts'])[:4],'sizes':list(d['sizes_pt'])[:7],'rgb':list(d['rgb'])[:10]} for d in corpus],ensure_ascii=False,indent=2))
