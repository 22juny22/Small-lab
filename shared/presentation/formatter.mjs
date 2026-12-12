// PPT Formatter (발표 제작팀 presentation-2): 실제 PPTX 제작 뒤 서식만 코드로 검사하고, 안전한 범위에서 직접 고친다.
// 고치는 것: 바깥 여백·화면 밖 객체, 거의 맞는 정렬, 겹침(아래 객체를 내림), 글상자 넘침(글자 크기 축소), 허용 밖 글꼴,
// 그리스 문자 글꼴, 유니코드 첨자 → 실제 위/아래 첨자, 숫자 앞 하이픈 → 마이너스, 숫자와 단위 사이 띄어쓰기.
// 과학적 내용(문장, 수치, 그림 선택, 순서)은 바꾸지 않는다. 바꿀 수 없는 문제는 보고만 하고 담당자를 적는다.
// 기준값은 skills/ppt-formatting-qa/config/inspection-thresholds.json 을 따른다.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {buildDeck} from './pptx-engine.mjs';import {readZip} from './zip.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
function thresholds(){try{return JSON.parse(fs.readFileSync(path.join(here,'..','..','skills','ppt-formatting-qa','config','inspection-thresholds.json'),'utf8'));}catch{return {alignment_pt:1,severe_alignment_pt:3,outer_margin_pt:10,overlap_fraction:0.12,overflow_estimate_ratio:1.25};}}
const PT=1/72;const CANVAS={research_standard:[10,7.5],research_widescreen:[13.333,7.5]};const HEADER_BOTTOM=1.15;
const ALLOWED_FONTS=new Set(['Arial','Times New Roman','맑은 고딕','Malgun Gothic','Cambria Math','Symbol','Wingdings']);
const SUB={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','₊':'+','₋':'−','ₓ':'x'},SUP={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'−','ⁿ':'n'};
const GREEK=/[Ͱ-Ͽ]/;const UNITS='nm|μm|µm|mm|cm|eV|meV|keV|MeV|fs|ps|ns|μs|ms|kV|mW|μJ|nJ|mJ|Hz|kHz|MHz|GHz|THz|Pa|mbar|Torr|°C';
const clone=v=>JSON.parse(JSON.stringify(v));
function paras(o){if(Array.isArray(o.paragraphs))return o.paragraphs.map(p=>typeof p==='string'?[{text:p}]:Array.isArray(p)?p:[{text:String(p?.text??'')}]);if(typeof o.text==='string')return [[{text:o.text}]];return null;}
const textOf=o=>(paras(o)||[]).map(p=>p.map(r=>r.text??'').join('')).join('\n');
// 글자 수와 글상자 크기로 줄 수를 어림한다(한글은 폭이 넓게 계산).
function overflowRatio(o,size){const ps=paras(o);if(!ps)return 0;const [,,w,h]=o.bounds;const pt=size||o.font_size||12;const width=Math.max(.1,w-0.2)*72,height=Math.max(.1,h-0.1)*72;let lines=0;
 for(const p of ps){const t=p.map(r=>r.text??'').join('');let wsum=0;for(const ch of t)wsum+=/[ㄱ-힝]/.test(ch)?pt*0.95:pt*0.52;lines+=Math.max(1,Math.ceil(wsum/width));}return lines*pt*1.2/height;}
function fixRuns(o,issues,where){const ps=paras(o);if(!ps)return;let changed=false;
 const out=ps.map(p=>{const runs=[];for(const r of p){let buf='';const flush=()=>{if(buf){runs.push({...r,text:buf});buf='';}};
   for(const ch of String(r.text??'')){if(SUB[ch]||SUP[ch]){flush();runs.push({...r,text:SUB[ch]||SUP[ch],script:SUB[ch]?'subscript':'superscript'});changed=true;issues.push({...where,check:'native_script',severity:'Minor',fixed:true,detail:'유니코드 첨자 '+ch+' → 실제 '+(SUB[ch]?'아래':'위')+'첨자'});}else buf+=ch;}flush();}
  return runs.map(r=>{let t=String(r.text??'');const before=t;
   t=t.replace(/(^|[\s(=,:/~≈])-(?=\d)/g,'$1−');t=t.replace(new RegExp('(\\d)(?=('+UNITS+')(?![A-Za-z]))','g'),'$1 ');
   if(t!==before){changed=true;issues.push({...where,check:'scientific_notation',severity:'Minor',fixed:true,detail:JSON.stringify(before)+' → '+JSON.stringify(t)});}
   let font=r.font;if(font&&!ALLOWED_FONTS.has(font)){issues.push({...where,check:'font',severity:'Minor',fixed:true,detail:'허용되지 않은 글꼴 '+font+' → 템플릿 기본(Arial/맑은 고딕)'});font=undefined;changed=true;}
   if(GREEK.test(t)&&font!=='Times New Roman'&&!/[A-Za-z가-힣0-9]/.test(t)){font='Times New Roman';changed=true;issues.push({...where,check:'greek_font',severity:'Minor',fixed:true,detail:'그리스 문자 '+t+' → Times New Roman'});}
   const nr={...r,text:t};if(font)nr.font=font;else delete nr.font;return nr;});});
 if(changed){o.paragraphs=out;delete o.text;}}
// 그리스 문자가 다른 글자와 같은 run에 섞여 있으면 나눠서 Times New Roman을 적용한다.
function splitGreek(o){const ps=paras(o);if(!ps)return false;let changed=false;const out=ps.map(p=>p.flatMap(r=>{const t=String(r.text??'');if(!GREEK.test(t)||r.font==='Times New Roman'||!/[^Ͱ-Ͽ]/.test(t))return [r];changed=true;return t.split(/([Ͱ-Ͽ]+)/).filter(Boolean).map(x=>GREEK.test(x)?{...r,text:x,font:'Times New Roman'}:{...r,text:x});}));if(changed){o.paragraphs=out;delete o.text;}return changed;}
const area=b=>b[2]*b[3];
function inter(a,b){const x=Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0])),y=Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));return x*y;}
export function formatSpec(input,{thresholds:t=thresholds()}={}){
 const spec=clone(input);const issues=[];const [W,H]=CANVAS[spec.design_profile_id]||CANVAS.research_standard;const margin=(t.outer_margin_pt??10)*PT;
 for(const [si,s] of (spec.slides||[]).entries()){const cover=s.layout_archetype==='cover';const objs=s.objects||[];
  for(const o of objs){const where={slide:si+1,slide_id:s.slide_id,object_id:o.id};if(!Array.isArray(o.bounds)||o.bounds.length!==4)continue;let [x,y,w,h]=o.bounds;const was=o.bounds.join(',');
   // 바깥 여백·화면 밖
   if(x<margin){w=Math.max(.2,w-(margin-x));x=margin;}if(x+w>W-margin){if(w>W-2*margin)w=W-2*margin;x=Math.min(x,W-margin-w);}
   if(!cover&&y<HEADER_BOTTOM){h=Math.max(.2,h-(HEADER_BOTTOM-y));y=HEADER_BOTTOM;}if(y+h>H-margin*0.5){if(h>H-y-margin*0.5)h=Math.max(.2,H-y-margin*0.5);}
   const nb=[x,y,w,h].map(v=>+v.toFixed(3));if(nb.join(',')!==was){o.bounds=nb;issues.push({...where,check:'margin',severity:'Minor',fixed:true,detail:'여백·화면 밖 위치 보정 ['+was+'] → ['+nb.join(',')+']'});}
   fixRuns(o,issues,where);if(splitGreek(o))issues.push({...where,check:'greek_font',severity:'Minor',fixed:true,detail:'그리스 문자를 Times New Roman으로 분리'});
   if(o.type!=='image'&&paras(o)){const min=o.role==='caption'?8:10;let size=o.font_size||12;const r0=overflowRatio(o,size);
    if(r0>(t.overflow_estimate_ratio??1.25)){while(size>min&&overflowRatio(o,size)>1.0)size--;if(size!==(o.font_size||12)){issues.push({...where,check:'text_overflow',severity:'Minor',fixed:true,detail:'글상자 넘침 추정('+r0.toFixed(2)+'배): 글자 '+(o.font_size||12)+'pt → '+size+'pt'});o.font_size=size;}
     if(overflowRatio(o,size)>(t.overflow_estimate_ratio??1.25))issues.push({...where,check:'text_overflow',severity:'Major',fixed:false,owner_role:'planner',detail:'글자를 '+min+'pt까지 줄여도 글상자를 넘칠 것으로 보임: 문구를 줄이거나 영역을 넓혀야 함'});}}
   if(o.type==='image'&&o.origin==='literature'&&!o.citation)issues.push({...where,check:'citation',severity:'Major',fixed:false,owner_role:'planner',detail:'문헌 그림에 출처 표기가 없음'});}
  // 거의 맞는 왼쪽·위쪽 정렬을 맞춘다(1~3pt 차이).
  const lo=(t.alignment_pt??1)*PT,hi=(t.severe_alignment_pt??3)*PT;
  for(const axis of [0,1])for(let i=0;i<objs.length;i++)for(let j=i+1;j<objs.length;j++){const a=objs[i].bounds,b=objs[j].bounds;if(!a||!b)continue;const d=Math.abs(a[axis]-b[axis]);if(d>=lo*0.5&&d<=hi){const v=Math.min(a[axis],b[axis]);const moved=a[axis]===v?objs[j]:objs[i];moved.bounds[axis]=+v.toFixed(3);issues.push({slide:si+1,slide_id:s.slide_id,object_id:moved.id,check:'alignment',severity:'Minor',fixed:true,detail:(axis?'위쪽':'왼쪽')+' 정렬 '+(d*72).toFixed(1)+'pt 차이 보정'});}}
  // 겹침: 위아래로 쌓인 객체면 아래 객체를 내린다(공간이 있을 때만).
  for(let i=0;i<objs.length;i++)for(let j=0;j<objs.length;j++){if(i===j)continue;const a=objs[i],b=objs[j];if(!a.bounds||!b.bounds)continue;if((a.intentional_overlap||[]).includes(b.id)||(b.intentional_overlap||[]).includes(a.id))continue;
   const ov=inter(a.bounds,b.bounds);if(!ov)continue;const frac=ov/Math.min(area(a.bounds),area(b.bounds));if(frac<=(t.overlap_fraction??0.12))continue;if(!(a.bounds[1]<b.bounds[1]))continue;
   const push=a.bounds[1]+a.bounds[3]+0.05-b.bounds[1];if(push>0&&b.bounds[1]+push+b.bounds[3]<=H-margin*0.5){b.bounds[1]=+(b.bounds[1]+push).toFixed(3);issues.push({slide:si+1,slide_id:s.slide_id,object_id:b.id,check:'overlap',severity:'Minor',fixed:true,detail:a.id+'와 겹쳐 '+(push).toFixed(2)+' inch 아래로 이동'});}
   else if(push>0&&b.bounds[3]-push>=0.3){b.bounds[1]=+(b.bounds[1]+push).toFixed(3);b.bounds[3]=+(b.bounds[3]-push).toFixed(3);issues.push({slide:si+1,slide_id:s.slide_id,object_id:b.id,check:'overlap',severity:'Minor',fixed:true,detail:a.id+'와 겹쳐 아래로 내리고 높이를 줄임'});}
   else issues.push({slide:si+1,slide_id:s.slide_id,object_id:b.id,check:'overlap',severity:'Major',fixed:false,owner_role:'planner',detail:a.id+'와 '+Math.round(frac*100)+'% 겹치지만 옮길 공간이 없음: 배치를 다시 정해야 함'});}}
 return {spec,issues};}
// 만든 PPTX가 스펙과 맞는지 확인한다(슬라이드 수, 그림 삽입, 실제 첨자, 그리스 문자 글꼴).
export function verifyDeck(file,spec){const out=[];let parts;try{parts=readZip(fs.readFileSync(file));}catch(e){return [{check:'pptx',severity:'Critical',fixed:false,owner_role:'presenter',detail:'PPTX를 열 수 없음: '+e.message}];}
 const slides=[...parts.keys()].filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k));if(slides.length!==(spec.slides||[]).length)out.push({check:'slide_count',severity:'Critical',fixed:false,owner_role:'presenter',detail:'슬라이드 수 '+slides.length+' ≠ 콘티 '+(spec.slides||[]).length});
 (spec.slides||[]).forEach((s,i)=>{const xml=parts.get('ppt/slides/slide'+(i+1)+'.xml')?.toString()||'';const imgs=(s.objects||[]).filter(o=>o.type==='image').length;const pics=(xml.match(/<p:pic>/g)||[]).length;if(pics<imgs)out.push({slide:i+1,slide_id:s.slide_id,check:'images',severity:'Major',fixed:false,owner_role:'presenter',detail:'그림 '+imgs+'개 중 '+pics+'개만 들어감'});
  const scripts=(s.objects||[]).some(o=>(paras(o)||[]).some(p=>p.some(r=>r.script)));if(scripts&&!/baseline="(-25000|30000)"/.test(xml))out.push({slide:i+1,slide_id:s.slide_id,check:'native_script',severity:'Minor',fixed:false,owner_role:'presenter',detail:'첨자가 실제 첨자로 저장되지 않음'});});
 return out;}
// 포매터 실행: 검사·수정 → (바뀐 게 있으면) PPTX 다시 만들기 → 결과 확인. 원래 PPTX는 .before-format.pptx로 보존한다.
export function runFormatter(spec,pptxFile,{baseDir=process.cwd()}={}){
 const {spec:fixed,issues}=formatSpec(spec);const changed=issues.some(i=>i.fixed);let file=pptxFile;
 if(changed){const backup=pptxFile.replace(/\.pptx$/i,'')+'.before-format.pptx';try{fs.rmSync(backup,{force:true});if(fs.existsSync(pptxFile))fs.renameSync(pptxFile,backup);fs.rmSync(pptxFile+'.manifest.json',{force:true});buildDeck(fixed,pptxFile,{baseDir});}catch(e){try{if(fs.existsSync(backup)&&!fs.existsSync(pptxFile))fs.renameSync(backup,pptxFile);}catch{}issues.push({check:'rebuild',severity:'Major',fixed:false,owner_role:'presenter',detail:'서식 수정본을 만들지 못해 원래 PPTX를 유지함: '+e.message});return finish(spec,pptxFile,issues,false);}}
 return finish(fixed,file,issues,changed);
 function finish(s,f,list,applied){const verify=fs.existsSync(f)?verifyDeck(f,s):[{check:'pptx',severity:'Critical',fixed:false,owner_role:'presenter',detail:'PPTX 파일이 없음'}];const all=[...list,...verify];
  return {pptx_file:f,spec:s,applied,issues:all,fixed:all.filter(i=>i.fixed).length,remaining:all.filter(i=>!i.fixed),visual_review:'not_performed (렌더링 도구 없음: 코드 검사만 수행)'};}}
export function formatterSummary(r){const rem=r.remaining;return 'PPT Formatter: 자동 수정 '+r.fixed+'건'+(rem.length?', 남은 문제 '+rem.length+'건\n'+rem.map(i=>'- ['+i.severity+'] '+(i.slide?i.slide+'번 슬라이드 ':'')+i.detail).join('\n'):', 남은 문제 없음')+'\n(화면 렌더링 검토는 하지 않았습니다: 코드 검사만 수행)';}
