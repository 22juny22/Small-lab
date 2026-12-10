import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
// Reader HTML belongs to the managed Literature Library (install folder\Library\Papers), which the office's
// Literature room lists. PPT/Word deliverables use the separate output folder; they are not stored here.
export async function libraryRoot(){
 try{const ini=await fs.readFile(path.join(root,'config','settings.ini'),'utf8');const m=ini.match(/^\s*LibraryRoot\s*=\s*(.+?)\s*$/mi);if(m&&m[1])return m[1];}catch(e){if(e.code!=='ENOENT')throw e;}
 return path.join(root,'Library');
}
export async function paperDirectory(){
 const directory=path.join(await libraryRoot(),'Papers');await fs.mkdir(directory,{recursive:true});return directory;
}
export async function savePaper(record,{html,kind='reader'}={}){
 if(!record?.title)throw Error('Paper title required');
 const directory=await paperDirectory();const key=String(record.doi||record.title).replace(/[^a-zA-Z0-9가-힣._-]/g,'_').slice(0,120);
 const htmlFile=path.join(directory,key+'-'+kind+'.html');
 if(html!==undefined)await fs.writeFile(htmlFile,html,{flag:'wx'});
 const clean=v=>String(v??'').replace(/[\r\n]+/g,' ');
 const lines=['%0 Journal Article','%T '+clean(record.title),...(record.authors||[]).map(a=>'%A '+clean(typeof a==='string'?a:[a.family,a.given].filter(Boolean).join(', '))),...Object.entries({'%J':record.journal,'%D':record.year,'%V':record.volume,'%N':record.issue,'%P':record.pages,'%R':record.doi,'%U':record.url}).filter(([,v])=>v).map(([k,v])=>k+' '+clean(v))];
 if(html!==undefined)lines.push('%U '+pathToFileURL(htmlFile).href);
 await fs.writeFile(path.join(directory,key+'.enw'),lines.join('\r\n')+'\r\n',{flag:'wx'});
 await fs.writeFile(path.join(directory,key+'.json'),JSON.stringify({...record,html_file:html===undefined?null:htmlFile},null,2),{flag:'wx'});
 return {html_file:html===undefined?null:htmlFile,endnote_file:path.join(directory,key+'.enw')};
}
