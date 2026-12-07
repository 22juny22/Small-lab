"""Fail concrete regressions in the user's scientific presentation style."""
import re
def object_text(obj):
 value=obj.get('paragraphs',[obj.get('text','')]);return ' '.join(v if isinstance(v,str) else ''.join(r.get('text','') for r in v) for v in value)
def check(spec):
 errors=[]
 for s in spec.get('slides',[]):
  objects=s.get('objects',[])
  for o in objects:
   text=object_text(o)
   if re.search(r'\[R\d',text):errors.append(s['slide_id']+': visible internal reference ID')
   if re.fullmatch(r'\s*[≈~<>]?\s*[\d.,]+\s*(?:%|eV)?\s*',text) and o.get('font_size',14)>16:errors.append(s['slide_id']+': oversized numeric callout')
  if spec.get('presentation_type')=='literature_review' and s.get('layout_archetype')!='cover':
   if not any(o.get('type')=='image' and o.get('origin')=='literature' for o in objects):errors.append(s['slide_id']+': missing paper figure')
  if spec.get('user_style_version')=='2.0':
   if spec.get('include_speaker_notes',False) and not spec.get('speaker_notes_explicitly_requested',False):errors.append('User-style v2 prohibits unsolicited scripts')
   for o in objects:
    if o.get('role')=='body' and o.get('font','Arial')!='Arial':errors.append(s['slide_id']+': inconsistent body font')
    if '  ' in object_text(o):errors.append(s['slide_id']+': duplicate spacing')
    if 'Published phase structures, device architecture and energy levels' in object_text(o):errors.append(s['slide_id']+': filler figure caption')
    if o.get('type')=='image' and o.get('origin')=='literature' and not o.get('citation_runs') and not o.get('citation_hidden'):errors.append(s['slide_id']+': missing journal-only figure credit formatting')
   if s.get('layout_archetype')=='cover' and not any(o.get('type')=='image' and o.get('origin')=='literature' for o in objects):errors.append(s['slide_id']+': missing paper overview art on cover')
  if spec.get('standalone_submission') and s.get('layout_archetype')!='cover':
   bodies=[o for o in objects if o.get('role')=='body']
   if not bodies:errors.append(s['slide_id']+': missing visible standalone explanation')
   emphasized=any(isinstance(p,list) and any(r.get('bold') for r in p) for o in bodies for p in o.get('paragraphs',[]))
   if not emphasized:errors.append(s['slide_id']+': missing selective emphasis in visible body')
   if s.get('layout_strategy','').startswith('figure_top'):
    figures=[o for o in objects if o.get('type')=='image'];headings=[o for o in objects if o.get('role')=='section_heading']
    if figures and headings and max(o['bounds'][1]+o['bounds'][3] for o in figures)>min(o['bounds'][1] for o in headings):errors.append(s['slide_id']+': figure is not above sequential sections')
 return errors
