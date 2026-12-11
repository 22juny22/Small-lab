// 채팅 첨부파일 보관함: Small Lab\Temp\첨부파일
// - 내용이 같은 파일은 한 번만 저장한다(SHA-256 지문). 다시 보내면 마지막 사용 시각만 갱신한다.
// - 마지막으로 쓴 지 N일(기본 15일)이 지난 파일은 정리한다. 결과물과 작업 기록은 건드리지 않는다.
// - 글자를 뽑을 수 있는 파일(txt/md/csv/json, docx/pptx/xlsx, pdf)은 text.txt로 함께 저장해 담당자에게 넘긴다.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {inflateRawSync} from 'node:zlib';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {existsSync} from 'node:fs';
import {findPython} from '../paper-scheduler/scheduler.mjs';

export const DEFAULT_DAYS=15;
export function attachmentRoot(projectRoot){return path.join(projectRoot,'Temp','첨부파일');}
const TEXT=new Set(['.txt','.md','.csv','.tsv','.json','.log','.xml','.html','.htm','.tex','.bib','.py','.m','.r','.yaml','.yml']);
const IMAGE=new Set(['.png','.jpg','.jpeg','.gif','.bmp','.tif','.tiff','.webp','.svg']);

async function sha256(file){const h=createHash('sha256');const fh=await fs.open(file,'r');try{const buf=Buffer.alloc(1<<20);let n;while((n=(await fh.read(buf,0,buf.length,null)).bytesRead)>0)h.update(buf.subarray(0,n));}finally{await fh.close();}return h.digest('hex');}
const readJSON=async(f,fb)=>{try{return JSON.parse(await fs.readFile(f,'utf8'));}catch{return fb;}};
const safeName=n=>String(n).replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').slice(0,120)||'file';

// ---- 글자 추출 ----
// zip(docx/pptx/xlsx) 안의 파일을 꺼낸다. 외부 라이브러리 없이 중앙 디렉터리를 직접 읽는다.
export function unzipEntries(buf,want){
 let eocd=-1;for(let i=buf.length-22;i>=Math.max(0,buf.length-65558);i--)if(buf.readUInt32LE(i)===0x06054b50){eocd=i;break;}
 if(eocd<0)throw Error('zip 형식이 아닙니다');
 const count=buf.readUInt16LE(eocd+10);let p=buf.readUInt32LE(eocd+16);const out=new Map();
 for(let k=0;k<count;k++){
  if(buf.readUInt32LE(p)!==0x02014b50)break;
  const method=buf.readUInt16LE(p+10),csize=buf.readUInt32LE(p+20),nlen=buf.readUInt16LE(p+28),xlen=buf.readUInt16LE(p+30),clen=buf.readUInt16LE(p+32),local=buf.readUInt32LE(p+42);
  const name=buf.toString('utf8',p+46,p+46+nlen);p+=46+nlen+xlen+clen;
  if(!want(name))continue;
  const lnlen=buf.readUInt16LE(local+26),lxlen=buf.readUInt16LE(local+28),start=local+30+lnlen+lxlen,data=buf.subarray(start,start+csize);
  out.set(name,method===0?Buffer.from(data):method===8?inflateRawSync(data):null);
 }
 return out;
}
const unxml=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&amp;/g,'&');
const runs=(xml,tag)=>[...xml.matchAll(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`,'g'))].map(m=>unxml(m[1]));
const num=n=>Number((n.match(/(\d+)\.xml$/)||[0,0])[1]);
export function officeText(buf,ext){
 if(ext==='.docx'){const x=unzipEntries(buf,n=>n==='word/document.xml').get('word/document.xml');if(!x)return '';return x.toString('utf8').split(/<\/w:p>/).map(p=>runs(p,'w:t').join('')).filter(Boolean).join('\n');}
 if(ext==='.pptx'){const files=unzipEntries(buf,n=>/^ppt\/(slides\/slide|notesSlides\/notesSlide)\d+\.xml$/.test(n));const slides=[...files.keys()].filter(n=>n.includes('/slides/')).sort((a,b)=>num(a)-num(b));
  return slides.map(n=>{const body=files.get(n).toString('utf8').split(/<\/a:p>/).map(p=>runs(p,'a:t').join('')).filter(Boolean).join('\n');const note=files.get(`ppt/notesSlides/notesSlide${num(n)}.xml`);const notes=note?note.toString('utf8').split(/<\/a:p>/).map(p=>runs(p,'a:t').join('')).filter(t=>t&&!/^\d+$/.test(t)).join('\n'):'';return `[슬라이드 ${num(n)}]\n${body}${notes?`\n(발표자 노트) ${notes}`:''}`;}).join('\n\n');}
 if(ext==='.xlsx'){const files=unzipEntries(buf,n=>n==='xl/sharedStrings.xml'||n==='xl/workbook.xml'||/^xl\/worksheets\/sheet\d+\.xml$/.test(n));
  const shared=files.get('xl/sharedStrings.xml')?files.get('xl/sharedStrings.xml').toString('utf8').split(/<\/si>/).map(si=>runs(si,'t').join('')):[];
  const names=files.get('xl/workbook.xml')?[...files.get('xl/workbook.xml').toString('utf8').matchAll(/<sheet [^>]*name="([^"]*)"/g)].map(m=>unxml(m[1])):[];
  return [...files.keys()].filter(n=>n.includes('worksheets/')).sort((a,b)=>num(a)-num(b)).map((n,i)=>{const rows=[...files.get(n).toString('utf8').matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map(r=>[...r[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map(c=>{const t=(c[1].match(/t="(\w+)"/)||[])[1];const v=((c[2]||'').match(/<v>([^<]*)<\/v>/)||[])[1];const is=(c[2]||'').includes('<is>')?runs(c[2],'t').join(''):null;return is!==null?is:t==='s'&&v!==undefined?(shared[+v]??''):v!==undefined?unxml(v):'';}).join('\t'));return `[시트: ${names[i]||i+1}]\n${rows.join('\n')}`;}).join('\n\n');}
 return '';
}
// 설치 파일에 함께 들어 있는 pdf.js(Mozilla, Apache-2.0)로 PDF 글자를 뽑는다. Python이 없어도 된다.
export const PDFJS_DIR=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','vendor','pdfjs');
export async function pdfjsText(file,dir=PDFJS_DIR){
 if(!existsSync(path.join(dir,'pdf.min.mjs')))return null;
 // pdf.js는 그림 그리기용 경고를 출력하는데, CLI의 JSON 출력이 깨지지 않도록 읽는 동안 막는다.
 const keep=[console.log,console.warn];console.log=console.warn=()=>{};
 try{const pdfjs=await import(pathToFileURL(path.join(dir,'pdf.min.mjs')).href);pdfjs.GlobalWorkerOptions.workerSrc=pathToFileURL(path.join(dir,'pdf.worker.min.mjs')).href;
  const doc=await pdfjs.getDocument({data:new Uint8Array(await fs.readFile(file)),cMapUrl:path.join(dir,'cmaps')+path.sep,cMapPacked:true,standardFontDataUrl:path.join(dir,'standard_fonts')+path.sep,isEvalSupported:false,useSystemFonts:false,verbosity:0}).promise;
  const pages=[];try{for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i);const tc=await page.getTextContent();pages.push(tc.items.map(x=>(x.str||'')+(x.hasEOL?'\n':'')).join('').replace(/[ \t]+\n/g,'\n'));page.cleanup();}}finally{await doc.destroy();}
  return pages;}
 finally{[console.log,console.warn]=keep;}
}
export async function pdfText(file,python=findPython()){
 try{const pages=await pdfjsText(file);if(pages)return {text:pages.map((t,i)=>`[${i+1}쪽]\n${t.trim()}`).join('\n\n'),pages:pages.length,note:pages.every(t=>t.trim().length<20)?'스캔된 PDF로 보여 글자가 거의 없습니다.':''};}catch(e){if(!python)return {text:'',note:'PDF 글자를 뽑지 못했습니다: '+e.message};}
 if(!python)return {text:'',note:'PDF 글자를 읽는 도구를 찾지 못했습니다. 담당자에게는 파일 이름만 전달했습니다.'};
 const code="import sys,json\nfrom pypdf import PdfReader\nsys.stdout.reconfigure(encoding='utf-8')\nr=PdfReader(sys.argv[1])\nprint(json.dumps([p.extract_text() or '' for p in r.pages],ensure_ascii=False))";
 const r=spawnSync(python,['-c',code,file],{encoding:'utf8',windowsHide:true,maxBuffer:256*1024*1024,timeout:120000});
 if(r.status!==0)return {text:'',note:'PDF 글자를 뽑지 못했습니다: '+String(r.stderr||'').trim().split('\n').pop()};
 const pages=JSON.parse(r.stdout);const text=pages.map((t,i)=>`[${i+1}쪽]\n${t.trim()}`).join('\n\n');
 return {text,pages:pages.length,note:pages.every(t=>t.trim().length<20)?'스캔된 PDF로 보여 글자가 거의 없습니다.':''};
}
export async function extractText(file,{python}={}){
 const ext=path.extname(file).toLowerCase();
 if(TEXT.has(ext))return {kind:'text',text:await fs.readFile(file,'utf8')};
 if(['.docx','.pptx','.xlsx'].includes(ext)){try{return {kind:ext.slice(1),text:officeText(await fs.readFile(file),ext)};}catch(e){return {kind:ext.slice(1),text:'',note:'글자를 뽑지 못했습니다: '+e.message};}}
 if(ext==='.pdf'){const r=await pdfText(file,python===undefined?findPython():python);return {kind:'pdf',...r};}
 if(IMAGE.has(ext))return {kind:'image',text:'',note:'이미지 파일입니다. 글자로 바꾸지 않았습니다.'};
 if(['.doc','.ppt','.xls','.hwp'].includes(ext))return {kind:ext.slice(1),text:'',note:'예전 형식 파일입니다. docx/pptx/xlsx로 저장해서 올리면 내용을 읽을 수 있습니다.'};
 return {kind:'file',text:'',note:'글자를 뽑을 수 없는 형식입니다.'};
}

// ---- 보관 ----
export async function storeAttachments(projectRoot,files,{now=Date.now(),python}={}){
 const root=attachmentRoot(projectRoot);await fs.mkdir(root,{recursive:true});const out=[];
 for(const file of files){
  const st=await fs.stat(file);if(!st.isFile())throw Error('파일이 아닙니다: '+file);
  const hash=await sha256(file),dir=path.join(root,hash.slice(0,16)),name=safeName(path.basename(file)),metaFile=path.join(dir,'meta.json');
  let meta=await readJSON(metaFile,null);const reused=!!meta;
  if(!meta){await fs.mkdir(dir,{recursive:true});await fs.copyFile(file,path.join(dir,name));const ex=await extractText(path.join(dir,name),{python});
   if(ex.text)await fs.writeFile(path.join(dir,'text.txt'),ex.text,'utf8');
   meta={hash,name,size:st.size,kind:ex.kind,pages:ex.pages??null,chars:ex.text.length,note:ex.note||'',first_seen:new Date(now).toISOString()};}
  meta.last_used=new Date(now).toISOString();meta.names=[...new Set([...(meta.names||[meta.name]),path.basename(file)])];
  await fs.writeFile(metaFile,JSON.stringify(meta,null,2));
  out.push({...meta,reused,stored:path.join(dir,meta.name),text_file:meta.chars?path.join(dir,'text.txt'):null,original:file});
 }
 return out;
}
export async function cleanupAttachments(projectRoot,{days=DEFAULT_DAYS,now=Date.now(),all=false}={}){
 const root=attachmentRoot(projectRoot);let names=[];try{names=await fs.readdir(root);}catch(e){if(e.code==='ENOENT')return {removed:0,kept:0,freed:0};throw e;}
 let removed=0,kept=0,freed=0;const limit=now-days*86400000;
 for(const n of names){const dir=path.join(root,n);const meta=await readJSON(path.join(dir,'meta.json'),null);let last=Date.parse(meta?.last_used||'');
  if(Number.isNaN(last)){try{last=(await fs.stat(dir)).mtimeMs;}catch{continue;}}
  if(all||last<limit){freed+=Number(meta?.size)||0;await fs.rm(dir,{recursive:true,force:true});removed++;}else kept++;}
 return {removed,kept,freed};
}
export async function attachmentUsage(projectRoot){const root=attachmentRoot(projectRoot);let names=[];try{names=await fs.readdir(root);}catch{return {count:0,bytes:0,root};}let bytes=0;for(const n of names){const m=await readJSON(path.join(root,n,'meta.json'),null);bytes+=Number(m?.size)||0;}return {count:names.length,bytes,root};}

// 총괄자에게 넘길 지시문 꼬리말: 파일마다 이름·종류와 뽑아낸 글자(길면 앞부분만).
export async function attachmentBrief(entries,{perFile=15000,total=40000}={}){
 let left=total;const parts=['','[첨부 파일 '+entries.length+'개]'];
 for(const e of entries){parts.push(`- ${e.names?.at(-1)||e.name} (${e.kind}${e.pages?`, ${e.pages}쪽`:''}${e.chars?`, 글자 ${e.chars.toLocaleString('ko-KR')}자`:''})${e.note?` — ${e.note}`:''}`);}
 for(const e of entries){if(!e.text_file||left<=0)continue;const t=await fs.readFile(e.text_file,'utf8');const take=Math.min(perFile,left,t.length);left-=take;
  parts.push('',`<<<첨부 내용: ${e.names?.at(-1)||e.name}${take<t.length?` (앞부분 ${take.toLocaleString('ko-KR')}자만, 전체 ${t.length.toLocaleString('ko-KR')}자)`:''}>>>`,t.slice(0,take),'<<<끝>>>');}
 return parts.join('\n');
}
