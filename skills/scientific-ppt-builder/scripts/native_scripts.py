"""Convert legacy Unicode script glyphs to ordinary characters with native run formatting."""
import copy,unicodedata,zipfile
from pathlib import Path
from lxml import etree as E
A='http://schemas.openxmlformats.org/drawingml/2006/main'
def script_kind(c):
 code=ord(c)
 return 'subscript' if 0x2080<=code<=0x209f else 'superscript' if c in '¹²³' or 0x2070<=code<=0x207f else None
def split_scripts(text):
 result=[]
 for c in text:
  kind=script_kind(c);plain=unicodedata.normalize('NFKC',c) if kind else c
  if result and result[-1]['script']==kind:result[-1]['text']+=plain
  else:result.append({'text':plain,'script':kind})
 return result
def convert_pptx(source,destination):
 if Path(destination).exists():raise FileExistsError(destination)
 changed=0
 with zipfile.ZipFile(source) as z:parts={n:z.read(n) for n in z.namelist()}
 for name,data in list(parts.items()):
  if not name.endswith('.xml'):continue
  root=E.fromstring(data,E.XMLParser(resolve_entities=False,no_network=True));count=0
  for run in list(root.iter('{'+A+'}r')):
   t=run.find('{'+A+'}t')
   if t is None or not any(script_kind(c) for c in t.text or ''):continue
   parent=run.getparent();idx=parent.index(run)
   for part in split_scripts(t.text):
    new=copy.deepcopy(run);nt=new.find('{'+A+'}t');nt.text=part['text'];pr=new.find('{'+A+'}rPr')
    if pr is None:pr=E.Element('{'+A+'}rPr');new.insert(0,pr)
    if part['script']:
     pr.set('baseline','30000' if part['script']=='superscript' else '-25000')
    parent.insert(idx,new);idx+=1
   parent.remove(run);count+=1
  if count:parts[name]=E.tostring(root,xml_declaration=True,encoding='UTF-8',standalone=True);changed+=count
 Path(destination).parent.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(destination,'w',zipfile.ZIP_DEFLATED) as z:
  for n,data in parts.items():z.writestr(n,data)
 return changed
if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');a=p.parse_args();print(convert_pptx(a.source,a.output))
