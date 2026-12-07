"""Exact text-run replacements; preserve every other ZIP part and original canvas."""
import argparse,json,zipfile
from pathlib import Path
from lxml import etree as E

def patch(source,mapping,output):
 if Path(output).exists():raise FileExistsError(output)
 changes=[]
 with zipfile.ZipFile(source) as z:
  parts={n:z.read(n) for n in z.namelist()}
 for rule in mapping:
  part=rule['part'];root=E.fromstring(parts[part],E.XMLParser(resolve_entities=False,no_network=True));matches=[t for t in root.iter('{http://schemas.openxmlformats.org/drawingml/2006/main}t') if t.text==rule['old']]
  if len(matches)!=rule.get('expected_count',1):raise ValueError('Unexpected exact-run match count: '+part)
  for t in matches:t.text=rule['new']
  parts[part]=E.tostring(root,xml_declaration=True,encoding='UTF-8',standalone=True);changes.append({'part':part,'count':len(matches)})
 Path(output).parent.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED) as z:
  for n,data in parts.items():z.writestr(n,data)
 return changes
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('mapping');p.add_argument('output');a=p.parse_args();print(json.dumps(patch(a.source,json.loads(Path(a.mapping).read_text(encoding='utf8')),a.output)))
