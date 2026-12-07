"""Package integrity checks. Does not certify visual or scientific correctness."""
import argparse,json,posixpath,zipfile
from lxml import etree as E

def validate(path):
 errors=[]
 with zipfile.ZipFile(path) as z:
  names=set(z.namelist())
  for name in names:
   if not name.endswith(('.xml','.rels')):continue
   try:r=E.fromstring(z.read(name),E.XMLParser(resolve_entities=False,no_network=True))
   except E.XMLSyntaxError as e:errors.append(f'{name}: {e}');continue
   if name.endswith('.rels'):
    base=posixpath.dirname(posixpath.dirname(name))
    for rel in r:
     if rel.get('TargetMode')=='External':continue
     target=rel.get('Target','');full=posixpath.normpath(posixpath.join(base,target)).lstrip('/') if not target.startswith('/') else target.lstrip('/')
     if full not in names:errors.append(f'{name}: missing {full}')
   if name.startswith('ppt/slides/') and name.endswith('.xml'):
    ids=r.xpath('//*[local-name()="cNvPr"]/@id')
    if len(ids)!=len(set(ids)):errors.append(f'{name}: duplicate shape IDs')
  p=E.fromstring(z.read('ppt/presentation.xml'));sizes=p.xpath('//*[local-name()="sldSz"]')
  if not sizes or any(int(sizes[0].get(k,'0'))<=0 for k in ['cx','cy']):errors.append('Invalid canvas')
 return {'passed':not errors,'errors':errors,'visual_review':'not_performed','scientific_review':'not_performed'}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('pptx');a=p.parse_args();result=validate(a.pptx);print(json.dumps(result,indent=2));raise SystemExit(0 if result['passed'] else 1)
