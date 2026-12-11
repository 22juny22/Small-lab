// 승인된 콘티(deck_plan) → scientific-ppt-builder 의 slide spec. Builder가 내용·그림을 다시 고르지 않도록 콘티의 배치를 그대로 옮긴다.
import path from 'node:path';import {CANVAS,HEADER_BOTTOM} from './constants.mjs';import {textOf} from './validate.mjs';
const COVER_TITLE_BOTTOM=2.35;
const SIZE={body:12,bullet:12,caption:9,callout:12,equation:14,label:10,topic_item:14,date:14,presenter:14};
const GREEK=/([Ͱ-Ͽ]+)/;
function runs(el){const base=el.runs||[{text:el.text??''}];const out=[];for(const r of base){const parts=String(r.text??'').split(GREEK);for(const p of parts){if(!p)continue;out.push({...r,text:p,...(GREEK.test(p)?{font:'Times New Roman'}:{})});}}return out.length?out:[{text:''}];}
function paragraphs(el){const rs=runs(el);const lines=[[]];for(const r of rs){const bits=r.text.split('\n');bits.forEach((b,i)=>{if(i>0)lines.push([]);if(b)lines.at(-1).push({...r,text:b});});}return lines.map(l=>l.length?l:[{text:''}]);}
export function planToSlideSpec(plan,{baseDir=process.cwd()}={}){
 const assets=new Map(plan.assets.map(a=>[a.asset_id,a]));const sources=new Map(plan.sources.map(s=>[s.source_id,s]));const [W,H]=CANVAS[plan.aspect_ratio]||CANVAS['4:3'];
 const slides=plan.slides.map(s=>{const objects=[];
  const cover=s.slide_role==='title'||(s.slide_role==='progress_overview'&&s.slide_number===1);
  for(const r of s.layout_spec.regions){let [x,y,w,h]=r.bounds;
   // 표지 템플릿은 제목을 직접 그린다(약 1.8–2.2 inch). 같은 제목 글상자는 빼고, 그림은 제목 아래로 내린다.
   if(cover){const el=s.text_elements.find(e=>e.element_id===r.ref);if(el&&textOf(el).trim()===s.title.trim())continue;if(y<COVER_TITLE_BOTTOM&&y+h>1.7){const cut=COVER_TITLE_BOTTOM-y;y=COVER_TITLE_BOTTOM;h=Math.max(.3,h-cut);}}if(!cover&&y<HEADER_BOTTOM){const cut=HEADER_BOTTOM-y;y=HEADER_BOTTOM;h=Math.max(.2,h-cut);}if(x+w>W)w=W-x;if(y+h>H)h=H-y;const bounds=[x,y,w,h].map(v=>+v.toFixed(3));
   if(r.kind==='figure'||r.kind==='table'||(r.kind==='equation'&&assets.has(r.ref))){const a=assets.get(r.ref);const file=a?.path?path.resolve(baseDir,a.path):null;
    if(a&&a.status==='available'&&file&&/\.(png|jpe?g|gif)$/i.test(file)){const src=a.source_id?sources.get(a.source_id):null;const lit=a.kind==='literature_figure';const credit=a.citation||(lit&&src?`${src.title}${a.figure_number?', '+a.figure_number:''}`:'');
     objects.push({id:r.region_id,type:'image',path:file,bounds,...(a.aspect_ratio?{aspect_ratio:a.aspect_ratio}:{}),...(lit?{origin:'literature',citation:credit||'출처 확인 필요',citation_font_size:9}:credit?{citation:credit,citation_font_size:9}:{})});}
    else objects.push({id:r.region_id,type:'shape',geometry:'rect',fill:'FFF4DC',stroke:'B7791F',bounds,font_size:10,color:'7A4F0E',align:'ctr',paragraphs:[`[그림 필요] ${a?.asset_id||r.ref}`,a?.description||'',a?.production_spec?'제작 조건: '+a.production_spec:''].filter(Boolean)});
    continue;}
   const el=s.text_elements.find(e=>e.element_id===r.ref);if(!el)continue;const size=SIZE[el.role]||12;
   const base={id:r.region_id,bounds,font_size:size,role:'body',paragraphs:paragraphs(el)};
   if(r.kind==='callout')objects.push({...base,type:'shape',geometry:'roundRect',fill:'EAF4F0',stroke:'2B6F62',align:'ctr',role:'callout'});
   else if(r.kind==='equation')objects.push({...base,type:'text',align:'ctr',role:'equation',font_size:SIZE.equation});
   else if(r.kind==='caption')objects.push({...base,type:'text',color:'808080',align:'r',role:'caption'});
   else objects.push({...base,type:'text',bullet:el.role==='bullet',bullet_char:'❖'});}
  return {slide_id:s.slide_id,section_id:s.section_number||String(Math.max(1,s.slide_number-1)),section_title:s.title,slide_subtitle:s.subtitle||'',layout_archetype:cover?'cover':'content',linked_requirement_ids:s.requirement_ids,speaker_notes:s.speaker_notes||'',citations:s.references,objects};});
 return {title:plan.title||plan.core_message,design_profile_id:plan.aspect_ratio==='16:9'?'research_widescreen':'research_standard',include_speaker_notes:false,slides};}
export function baselineSummary(spec){return spec.slides.map((s,i)=>`${i+1}. ${s.section_title}${s.slide_subtitle?' – '+s.slide_subtitle:''}: ${s.objects.length} objects`).join('\n');}
