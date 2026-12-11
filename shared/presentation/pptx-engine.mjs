// skills/scientific-ppt-builder/scripts/pptx_engine.py 의 build를 Node.js로 옮긴 것.
// 연구실 템플릿(master.pptx)을 그대로 열어 슬라이드 XML만 채워 넣는다. Python·외부 패키지 없이 동작한다.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
import {El,parse,serialize} from './xml.mjs';import {readZip,writeZip} from './zip.mjs';
const P='http://schemas.openxmlformats.org/presentationml/2006/main',A='http://schemas.openxmlformats.org/drawingml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',REL='http://schemas.openxmlformats.org/package/2006/relationships',CT='http://schemas.openxmlformats.org/package/2006/content-types',EMU=914400;
export const SKILL_DIR=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','..','skills','scientific-ppt-builder');
const NS={'xmlns:p':P,'xmlns:a':A,'xmlns:r':R};
const round=v=>{const f=Math.floor(v),d=v-f;return d>0.5||(d===0.5&&f%2!==0)?f+1:f;}; // Python round(): 반올림 짝수 규칙
const str=v=>String(v);
function relationships(rows){if(!rows.length)return serialize(new El('Relationships',{xmlns:REL}));return Buffer.from('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="'+REL+'">'+rows.map(([i,t,target])=>'<Relationship Id="'+i+'" Type="'+R+'/'+t+'" Target="'+target+'"/>').join('')+'</Relationships>','utf8');}
function tree(){const t=new El('p:spTree');const nv=t.add('p:nvGrpSpPr');nv.add('p:cNvPr',{id:'1',name:''});nv.add('p:cNvGrpSpPr');nv.add('p:nvPr');const xf=t.add('p:grpSpPr').add('a:xfrm');xf.add('a:off',{x:'0',y:'0'});xf.add('a:ext',{cx:'0',cy:'0'});xf.add('a:chOff',{x:'0',y:'0'});xf.add('a:chExt',{cx:'0',cy:'0'});return t;}
function blankSlide(tag='sld'){const root=new El('p:'+tag,{...NS});root.add('p:cSld').children.push(tree());return root;}
const KINDS={presentation:'presentation',slideMasters:'slideMaster',slideLayouts:'slideLayout',slides:'slide',notesSlides:'notesSlide',notesMasters:'notesMaster'};
const MEDIA={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',emf:'image/x-emf',wmf:'image/x-wmf',tif:'image/tiff',tiff:'image/tiff'};
function types(names){const root=new El('Types',{xmlns:CT});root.add('Default',{Extension:'rels',ContentType:'application/vnd.openxmlformats-package.relationships+xml'});root.add('Default',{Extension:'xml',ContentType:'application/xml'});
 for(const name of names){if(!(name.endsWith('.xml')&&name.startsWith('ppt/')))continue;const base=name.split('/')[1];const kind=KINDS[base];
  const mime=base==='theme'?'application/vnd.openxmlformats-officedocument.theme+xml':(kind||base==='presentation.xml')?'application/vnd.openxmlformats-officedocument.presentationml.'+(base==='presentation.xml'?'presentation.main':kind)+'+xml':null;
  if(mime)root.add('Override',{PartName:'/'+name,ContentType:mime});}
 for(const ext of new Set(names.filter(n=>n.startsWith('ppt/media/')).map(n=>path.extname(n).slice(1).toLowerCase()))){if(!MEDIA[ext])throw Error('Unsupported figure format: '+ext);root.add('Default',{Extension:ext,ContentType:MEDIA[ext]});}
 return serialize(root);}
// 유니코드 첨자 글자(², ₂ 등)를 보통 글자 + PowerPoint 첨자 서식으로 바꾼다.
function scriptKind(c){const code=c.codePointAt(0);return code>=0x2080&&code<=0x209f?'subscript':('¹²³'.includes(c)||(code>=0x2070&&code<=0x207f))?'superscript':null;}
export function splitScripts(text){const out=[];for(const c of text){const kind=scriptKind(c);const plain=kind?c.normalize('NFKC'):c;if(out.length&&out.at(-1).script===kind)out.at(-1).text+=plain;else out.push({text:plain,script:kind});}return out;}
function paragraph(text,size=14,color='000000',bold=false,font='Arial'){
 const p=new El('a:p');const pr=p.add('a:pPr',{marL:'0',indent:'0'});pr.add('a:buNone');
 const supplied=Array.isArray(text)?text:[{text:String(text)}];const runs=[];
 for(const item of supplied){const parts=splitScripts(String(item.text??''));for(const part of parts.length?parts:[{text:'',script:null}]){const run={...item,text:part.text};const script=part.script||item.script;if(script)run.baseline=script==='superscript'?30000:-25000;runs.push(run);}}
 for(const item of runs){const r=p.add('a:r');const rp=r.add('a:rPr',{lang:'en-US',sz:str(round((item.size??size)*100)),b:(item.bold??bold)?'1':'0'});
  if('baseline' in item)rp.attrs.baseline=str(item.baseline);if(item.italic)rp.attrs.i='1';
  rp.add('a:solidFill').add('a:srgbClr',{val:item.color??color});rp.add('a:latin',{typeface:item.font??font});rp.add('a:ea',{typeface:'Malgun Gothic'});const t=r.add('a:t',{'xml:space':'preserve'});t.children.push(item.text);}
 return p;}
function shape(objectId,spec){
 const sp=new El('p:sp');const nv=sp.add('p:nvSpPr');nv.add('p:cNvPr',{id:str(objectId),name:spec.id});nv.add('p:cNvSpPr');nv.add('p:nvPr');
 const pr=sp.add('p:spPr');const xf=pr.add('a:xfrm');const [x,y,w,h]=spec.bounds;xf.add('a:off',{x:str(round(x*EMU)),y:str(round(y*EMU))});xf.add('a:ext',{cx:str(round(w*EMU)),cy:str(round(h*EMU))});pr.add('a:prstGeom',{prst:spec.geometry||'rect'}).add('a:avLst');
 const fill=pr.add(spec.fill?'a:solidFill':'a:noFill');if(spec.fill)fill.add('a:srgbClr',{val:spec.fill});
 const ln=pr.add('a:ln',{w:'12700'});const lf=ln.add(spec.stroke?'a:solidFill':'a:noFill');if(spec.stroke)lf.add('a:srgbClr',{val:spec.stroke});
 const body=sp.add('p:txBody');body.add('a:bodyPr',{lIns:'0',rIns:'0',tIns:'0',bIns:'0',wrap:'square'});body.add('a:lstStyle');
 for(const text of spec.paragraphs??[spec.text??'']){const para=paragraph(text,spec.font_size??14,spec.color??'000000',spec.bold??false,spec.font??'Arial');const pp=para.find('a:pPr');pp.attrs.algn=spec.align??'l';pp.attrs.latinLnBrk='0';pp.attrs.eaLnBrk='0';
  if(spec.bullet){pp.children=pp.children.filter(c=>!(c instanceof El&&c.tag==='a:buNone'));pp.attrs.marL='171450';pp.attrs.indent='-171450';pp.add('a:buFont',{typeface:spec.bullet_font??'Arial'});pp.add('a:buChar',{char:spec.bullet_char??'•'});}
  body.children.push(para);}
 return sp;}
function fillHeader(slide,layout,values){
 for(const source of layout.path('p:cSld','p:spTree').findAll('p:sp')){const name=source.path('p:nvSpPr','p:cNvPr').attrs.name;if(!(name in values))continue;
  const sp=source.clone();const body=sp.find('p:txBody');const para=body.find('a:p');let original=null;if(para)for(const e of para.iter())if(e.tag==='a:rPr'){original=e;break;}
  body.children=body.children.filter(c=>!(c instanceof El&&c.tag==='a:p'));
  const p=paragraph(String(values[name]),name==='Title'?20:name==='Subtitle'?16:name==='Section number'?24:12,['Title','Subtitle'].includes(name)?'FFFFFF':'002856',true);
  if(original)for(const r of p.findAll('a:r')){const current=r.find('a:rPr');const baseline=current?.attrs.baseline;if(current)r.children=r.children.filter(c=>c!==current);const inherited=original.clone();if(baseline)inherited.attrs.baseline=baseline;r.children.unshift(inherited);}
  body.children.push(p);slide.path('p:cSld','p:spTree').children.push(sp);}}
// 그림 비율: PNG/JPEG/GIF 머리 정보에서 읽는다(Pillow 대체).
export function imageRatio(buf){
 if(buf.length>24&&buf.readUInt32BE(0)===0x89504e47)return buf.readUInt32BE(16)/buf.readUInt32BE(20);
 if(buf.length>10&&buf.toString('ascii',0,3)==='GIF')return buf.readUInt16LE(6)/buf.readUInt16LE(8);
 if(buf[0]===0xff&&buf[1]===0xd8){let i=2;while(i<buf.length){if(buf[i]!==0xff){i++;continue;}const m=buf[i+1];if(m>=0xc0&&m<=0xcf&&![0xc4,0xc8,0xcc].includes(m))return buf.readUInt16BE(i+7)/buf.readUInt16BE(i+5);i+=2+buf.readUInt16BE(i+2);}}
 throw Error('Vector assets require the original aspect_ratio');}
// 사용자 서식 규칙 검사(style_checks.py와 같은 규칙).
function objectText(o){const v=o.paragraphs??[o.text??''];return v.map(x=>typeof x==='string'?x:x.map(r=>r.text??'').join('')).join(' ');}
export function checkUserStyle(spec){const errors=[];
 for(const s of spec.slides??[]){const objects=s.objects??[];
  for(const o of objects){const text=objectText(o);if(/\[R\d/.test(text))errors.push(s.slide_id+': visible internal reference ID');if(/^\s*[≈~<>]?\s*[\d.,]+\s*(?:%|eV)?\s*$/.test(text)&&(o.font_size??14)>16)errors.push(s.slide_id+': oversized numeric callout');}
  if(spec.presentation_type==='literature_review'&&s.layout_archetype!=='cover'&&!objects.some(o=>o.type==='image'&&o.origin==='literature'))errors.push(s.slide_id+': missing paper figure');
  if(spec.user_style_version==='2.0'){if(spec.include_speaker_notes&&!spec.speaker_notes_explicitly_requested)errors.push('User-style v2 prohibits unsolicited scripts');
   for(const o of objects){if(o.role==='body'&&(o.font??'Arial')!=='Arial')errors.push(s.slide_id+': inconsistent body font');if(objectText(o).includes('  '))errors.push(s.slide_id+': duplicate spacing');if(objectText(o).includes('Published phase structures, device architecture and energy levels'))errors.push(s.slide_id+': filler figure caption');if(o.type==='image'&&o.origin==='literature'&&!o.citation_runs&&!o.citation_hidden)errors.push(s.slide_id+': missing journal-only figure credit formatting');}
   if(s.layout_archetype==='cover'&&!objects.some(o=>o.type==='image'&&o.origin==='literature'))errors.push(s.slide_id+': missing paper overview art on cover');}
  if(spec.standalone_submission&&s.layout_archetype!=='cover'){const bodies=objects.filter(o=>o.role==='body');if(!bodies.length)errors.push(s.slide_id+': missing visible standalone explanation');
   if(!bodies.some(o=>(o.paragraphs??[]).some(p=>Array.isArray(p)&&p.some(r=>r.bold))))errors.push(s.slide_id+': missing selective emphasis in visible body');
   if((s.layout_strategy??'').startsWith('figure_top')){const figs=objects.filter(o=>o.type==='image'),heads=objects.filter(o=>o.role==='section_heading');if(figs.length&&heads.length&&Math.max(...figs.map(o=>o.bounds[1]+o.bounds[3]))>Math.min(...heads.map(o=>o.bounds[1])))errors.push(s.slide_id+': figure is not above sequential sections');}}}
 return errors;}
const clone=v=>JSON.parse(JSON.stringify(v));
export function buildDeck(spec,output,{baseDir=process.cwd()}={}){
 const profile=spec.design_profile_id??'research_standard';const template=spec.reference_template?path.resolve(baseDir,spec.reference_template):path.join(SKILL_DIR,'profiles',profile,'master.pptx');
 const styleErrors=checkUserStyle(spec);if(styleErrors.length)throw Error('User style check: '+styleErrors.join('; '));
 if(fs.existsSync(output))throw Error('Output exists: '+output);
 const parts=readZip(fs.readFileSync(template));const pres=parse(parts.get('ppt/presentation.xml'));const ids=pres.find('p:sldIdLst');ids.children=[];
 const sz=pres.find('p:sldSz');const width=Number(sz.attrs.cx)/EMU,height=Number(sz.attrs.cy)/EMU;
 const manifest={version:'1.0',canvas_inches:[width,height],profile,slides:[],missing_assets:[],visual_review:'not_performed'};const prows=[['rId1','slideMaster','slideMasters/slideMaster1.xml']];const families={};
 (spec.slides??[]).forEach((record,idx)=>{const i=idx+1;let current=clone(record);const family=current.slide_family_id;
  if(family&&families[family]){const base=clone(families[family]);const objects=new Map((base.objects??[]).map(o=>[o.id,o]));for(const key of current.removed_objects??[])objects.delete(key);
   for(const item of current.objects??[]){if((current.locked_geometry??[]).includes(item.id)&&objects.has(item.id)&&JSON.stringify(item.bounds)!==JSON.stringify(objects.get(item.id).bounds))throw Error('Locked family geometry changed: '+item.id);objects.set(item.id,item);}
   Object.assign(base,current);base.objects=[...objects.values()];current=base;}
  if(family)families[family]=clone(current);
  const kind=current.layout_archetype==='cover'?1:2;const layout=parse(parts.get(`ppt/slideLayouts/slideLayout${kind}.xml`));const slide=blankSlide();
  fillHeader(slide,layout,{'Title':current.section_title??spec.title??'','Subtitle':current.slide_subtitle??'','Section number':current.section_id??'1','Slide number':String(i),'Author':spec.author??''});
  const st=slide.path('p:cSld','p:spTree');const srows=[['rId1','slideLayout',`../slideLayouts/slideLayout${kind}.xml`],['rId2','notesSlide',`../notesSlides/notesSlide${i}.xml`]];const seen=new Set(),sources=[],objects=[];
  (current.objects??[]).forEach((obj,k)=>{const j=k+100;if(seen.has(obj.id))throw Error('Duplicate object ID');seen.add(obj.id);
   const bounds=obj.bounds;if(!Array.isArray(bounds)||bounds.length!==4||!bounds.every(v=>typeof v==='number'&&Number.isFinite(v))||bounds[2]<=0||bounds[3]<=0)throw Error('Invalid object geometry');const [x,y,w,h]=bounds;
   if((x<0||y<0||x+w>width+.01||y+h>height+.01)&&!(obj.intentional_overlap&&obj.intentional_overlap.length))throw Error('Unintentional off-slide object: '+obj.id);
   const typ=obj.type??'text';const rec={id:obj.id,type:typ,bounds,linked_requirement_ids:obj.linked_requirement_ids??current.linked_requirement_ids??[],intentional_overlap:obj.intentional_overlap??[]};
   if(typ==='image'){const asset=path.resolve(baseDir,obj.path??'');if(!obj.path||!fs.existsSync(asset)||!fs.statSync(asset).isFile())throw Error('Missing required scientific asset: '+asset);if(obj.origin==='literature'&&!obj.citation)throw Error('Literature asset requires a local citation');
    const bytes=fs.readFileSync(asset);const media=`figure-${i}-${j}`+path.extname(asset).toLowerCase();parts.set('ppt/media/'+media,bytes);const rid='rId'+j;srows.push([rid,'image','../media/'+media]);
    const pic=new El('p:pic');const nvp=pic.add('p:nvPicPr');nvp.add('p:cNvPr',{id:str(j),name:obj.id});nvp.add('p:cNvPicPr').add('a:picLocks',{noChangeAspect:'1'});nvp.add('p:nvPr');const bf=pic.add('p:blipFill');bf.add('a:blip',{'r:embed':rid});bf.add('a:stretch').add('a:fillRect');
    const spPr=pic.add('p:spPr');const pxf=spPr.add('a:xfrm');const off=pxf.add('a:off',{x:'0',y:'0'}),ext=pxf.add('a:ext',{cx:'1',cy:'1'});spPr.add('a:prstGeom',{prst:'rect'}).add('a:avLst');
    let ratio=obj.aspect_ratio??imageRatio(bytes);
    if(obj.crop){const [l,t,r,b]=obj.crop;if(Math.min(l,t,r,b)<0||l+r>=1||t+b>=1)throw Error('Invalid native picture crop');ratio=ratio*(1-l-r)/(1-t-b);bf.children.splice(1,0,new El('a:srcRect',{l:str(round(l*100000)),t:str(round(t*100000)),r:str(round(r*100000)),b:str(round(b*100000))}));rec.crop=obj.crop;}
    const fw=Math.min(w,h*ratio),fh=fw/ratio;off.attrs.x=str(round((x+(w-fw)/2)*EMU));off.attrs.y=str(round((y+(h-fh)/2)*EMU));ext.attrs.cx=str(round(fw*EMU));ext.attrs.cy=str(round(fh*EMU));st.children.push(pic);rec.sha256=crypto.createHash('sha256').update(bytes).digest('hex');
    if(obj.citation){sources.push(obj.citation);if(!obj.citation_hidden){const credit={id:obj.id+'-citation',bounds:obj.citation_anchor??[x,y+h+.03,w,.3],font_size:obj.citation_font_size??9,color:'808080',align:'r'};if(obj.citation_runs)credit.paragraphs=[obj.citation_runs];else credit.text=obj.citation;st.children.push(shape(j+10000,credit));}}}
   else if(typ==='text'||typ==='shape')st.children.push(shape(j,obj));
   else throw Error('Unsupported native object type; provide approved source object: '+typ);
   objects.push(rec);});
  let n=0;for(const e of slide.iter())if(e.tag==='p:cNvPr')e.attrs.id=String(++n);
  parts.set(`ppt/slides/slide${i}.xml`,serialize(slide));parts.set(`ppt/slides/_rels/slide${i}.xml.rels`,relationships(srows));const rid='rId'+(i+1);prows.push([rid,'slide',`slides/slide${i}.xml`]);ids.add('p:sldId',{id:String(i+255),'r:id':rid});
  const scripts=spec.include_speaker_notes??false;if(scripts&&!current.speaker_notes)manifest.missing_assets.push({slide_id:current.slide_id,type:'speaker_notes',owner:'scientific_writing',action:'Request explicitly requested script'});
  const notes=blankSlide('notes');const ns=shape(2,{id:'Speaker notes',bounds:[0,0,7,9],paragraphs:[...(scripts?['Scientific Writing — supplied script',current.speaker_notes??'','']:[]),'Sources',...sources,...(current.citations??[])],font_size:12});ns.path('p:nvSpPr','p:nvPr').add('p:ph',{type:'body',idx:'1'});notes.path('p:cSld','p:spTree').children.push(ns);
  parts.set(`ppt/notesSlides/notesSlide${i}.xml`,serialize(notes));parts.set(`ppt/notesSlides/_rels/notesSlide${i}.xml.rels`,relationships([['rId1','slide',`../slides/slide${i}.xml`]]));
  manifest.slides.push({slide_id:current.slide_id,number:i,section_id:current.section_id,family_id:family,reference:current.reference_slide_number,objects,notes_present:!!(scripts&&current.speaker_notes)});});
 parts.set('ppt/presentation.xml',serialize(pres));parts.set('ppt/_rels/presentation.xml.rels',relationships(prows));
 const ct=types([...parts.keys()].filter(n=>n!=='[Content_Types].xml'));parts.delete('[Content_Types].xml');
 fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});fs.writeFileSync(output,writeZip([['[Content_Types].xml',ct],...parts.entries()]),{flag:'wx'});fs.writeFileSync(output+'.manifest.json',JSON.stringify(manifest,null,2));return manifest;}
