// 사용자 참고 PPT의 발표 스타일(비율, 제목 구조, 그림·글 밀도, 글꼴, 첨자, 콜아웃)을 수치로 뽑는다.
// 과학적 내용은 뽑지 않는다: 참고 PPT는 '디자인 참고 자료'이지 새 발표의 근거가 아니다.
import fs from 'node:fs';import path from 'node:path';
import {readZip} from '../../../shared/presentation/zip.mjs';import {parse} from '../../../shared/presentation/xml.mjs';
const EMU=914400;const GREEK=/[Ͱ-Ͽ]/;
const rels=(parts,file)=>{const r=parts.get(path.posix.join(path.posix.dirname(file),'_rels',path.posix.basename(file)+'.rels'));if(!r)return {};const out={};for(const e of parse(r).findAll('Relationship'))out[e.attrs.Id]=path.posix.normalize(path.posix.join(path.posix.dirname(file),e.attrs.Target));return out;};
function shapes(tree,out=[]){for(const c of tree.children){if(typeof c==='string')continue;if(c.tag==='p:grpSp')shapes(c,out);else if(['p:sp','p:pic','p:graphicFrame','p:cxnSp'].includes(c.tag))out.push(c);}return out;}
function box(sh){const xf=[...sh.iter()].find(e=>e.tag==='a:xfrm'||e.tag==='p:xfrm');const x=xf?.find('a:off'),e=xf?.find('a:ext');const b=x&&e?{x:+x.attrs.x/EMU,y:+x.attrs.y/EMU,w:+e.attrs.cx/EMU,h:+e.attrs.cy/EMU}:null;return b&&Object.values(b).every(Number.isFinite)?b:null;}
const median=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)];};
export function analyzeDeck(file){
 const parts=readZip(fs.readFileSync(file));const pres=parse(parts.get('ppt/presentation.xml'));const sz=pres.find('p:sldSz');const W=+sz.attrs.cx/EMU,H=+sz.attrs.cy/EMU;
 const prel=rels(parts,'ppt/presentation.xml');const order=pres.find('p:sldIdLst').findAll('p:sldId').map(s=>prel[s.attrs['r:id']]);
 const slides=order.map((sf,idx)=>{const doc=parse(parts.get(sf));const r=rels(parts,sf);const layoutFile=Object.values(r).find(t=>t.includes('slideLayouts/'));const layout=layoutFile&&parts.get(layoutFile)?parse(parts.get(layoutFile)).find('p:cSld')?.attrs.name||'':'';
  const all=shapes(doc.path('p:cSld','p:spTree'));const inherited={};if(layoutFile&&parts.get(layoutFile))for(const sh of shapes(parse(parts.get(layoutFile)).path('p:cSld','p:spTree'))){const ph=[...sh.iter()].find(e=>e.tag==='p:ph');const b=box(sh);if(ph&&b){inherited['t:'+(ph.attrs.type||'body')]=b;if(ph.attrs.idx)inherited['i:'+ph.attrs.idx]=b;}}let pics=0,tables=0,charts=0,textArea=0,callouts=0;const fonts={},sizes={},greekFonts={},bullets={};let title='',subtitle='',sectionNo='',scripts=0,chars=0;
  for(const sh of all){if(sh.tag==='p:pic'){pics++;continue;}if(sh.tag==='p:graphicFrame'){const uri=[...sh.iter()].find(e=>e.tag==='a:graphicData')?.attrs.uri||'';if(uri.includes('table'))tables++;else if(uri.includes('chart'))charts++;continue;}
   const ph=[...sh.iter()].find(e=>e.tag==='p:ph');const name=[...sh.iter()].find(e=>e.tag==='p:cNvPr')?.attrs.name||'';const geom=[...sh.iter()].find(e=>e.tag==='a:prstGeom')?.attrs.prst||'';
   const text=[...sh.iter()].filter(e=>e.tag==='a:t').map(e=>e.text()).join('').trim();if(!text)continue;chars+=text.length;
   if(ph&&['title','ctrTitle'].includes(ph.attrs.type))title=text;else if(ph&&ph.attrs.type==='body'&&/^\d+$/.test(text))sectionNo=text;else if(ph&&ph.attrs.type==='sldNum'){}else if(ph&&!subtitle&&text.length<80&&!/^\d+$/.test(text))subtitle=text;
   if(['roundRect','flowChartAlternateProcess'].includes(geom))callouts++;
   const b=box(sh)||(ph?inherited['i:'+ph.attrs.idx]||inherited['t:'+(ph.attrs.type||'body')]:null);if(b&&!(ph&&['title','ctrTitle','sldNum'].includes(ph.attrs.type)))textArea+=b.w*b.h;
   for(const r of [...sh.iter()].filter(e=>e.tag==='a:r')){const rp=r.find('a:rPr');const t=r.find('a:t')?.text()||'';const latin=rp?.find('a:latin')?.attrs.typeface;if(latin)fonts[latin]=(fonts[latin]||0)+t.length;if(rp?.attrs.sz)sizes[rp.attrs.sz/100]=(sizes[rp.attrs.sz/100]||0)+t.length;if(rp?.attrs.baseline&&rp.attrs.baseline!=='0')scripts++;if(GREEK.test(t))greekFonts[latin||'(theme)']=(greekFonts[latin||'(theme)']||0)+1;}
   for(const bu of [...sh.iter()].filter(e=>e.tag==='a:buChar')){const p=[...sh.iter()].find(e=>e.tag==='a:buFont')?.attrs.typeface;const k=(p&&/wingdings/i.test(p)&&bu.attrs.char==='v')?'❖ (Wingdings v)':bu.attrs.char;bullets[k]=(bullets[k]||0)+1;}}
  const notesFile=Object.values(r).find(t=>t.includes('notesSlides/'));const notes=notesFile&&parts.get(notesFile)?[...parse(parts.get(notesFile)).iter()].filter(e=>e.tag==='a:t').map(e=>e.text()).join('').trim().length:0;
  return {number:idx+1,layout,title,subtitle,section_number:sectionNo,pictures:pics,tables,charts,callouts,text_area_ratio:+(textArea/(W*H)).toFixed(3),characters:chars,fonts,sizes,greek_fonts:greekFonts,bullets,native_scripts:scripts,notes_characters:notes};});
 return {file:path.basename(file),canvas_inches:[+W.toFixed(2),+H.toFixed(2)],aspect:Math.abs(W/H-4/3)<.02?'4:3':Math.abs(W/H-16/9)<.02?'16:9':(W/H).toFixed(2),slides};}
export function summarizeStyle(decks){const all=decks.flatMap(d=>d.slides);const content=all.filter(s=>s.number>1);const sum=k=>{const o={};for(const s of all)for(const [a,n] of Object.entries(s[k]))o[a]=(o[a]||0)+n;return Object.fromEntries(Object.entries(o).sort((a,b)=>b[1]-a[1]));};
 const sizes=sum('sizes');const body=Object.entries(sizes).filter(([s])=>+s<=16).sort((a,b)=>b[1]-a[1])[0]?.[0];
 return {decks:decks.map(d=>({file:d.file,slides:d.slides.length,aspect:d.aspect})),aspects:[...new Set(decks.map(d=>d.aspect))],
  cover:decks.map(d=>{const c=d.slides[0];return {file:d.file,title:c.title,pictures:c.pictures,topic_list:/\n|1\./.test(c.subtitle)||c.characters>120};}),
  two_level_titles:+(content.filter(s=>s.title&&s.subtitle).length/Math.max(1,content.length)).toFixed(2),
  numbered_sections:+(content.filter(s=>s.section_number).length/Math.max(1,content.length)).toFixed(2),
  median_pictures_per_content_slide:median(content.map(s=>s.pictures)),median_text_area_ratio:median(content.map(s=>s.text_area_ratio)),
  text_only_content_slides:content.filter(s=>!s.pictures&&!s.tables&&!s.charts).length,callout_slides:content.filter(s=>s.callouts).length,
  fonts:sum('fonts'),font_sizes:sizes,body_size_pt:body?+body:null,greek_fonts:sum('greek_fonts'),bullets:sum('bullets'),native_script_runs:all.reduce((a,s)=>a+s.native_scripts,0),slides_with_notes:all.filter(s=>s.notes_characters>0).length,
  topic_titles:[...new Set(content.map(s=>s.title).filter(Boolean))]};}
if(import.meta.url===`file://${process.argv[1]}`||process.argv[1]?.endsWith('analyze-style.mjs')){const files=process.argv.slice(2);if(!files.length){console.error('Usage: analyze-style.mjs deck.pptx [...]');process.exit(1);}const decks=files.map(analyzeDeck);console.log(JSON.stringify({summary:summarizeStyle(decks),decks},null,1));}
