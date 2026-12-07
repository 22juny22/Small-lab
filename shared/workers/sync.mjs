import {notebook} from './engine.mjs';
import {hash} from './store.mjs';
export async function syncApproved(store,provider){
 const token=hash([Date.now(),Math.random()]);
 store.tx(()=>{const old=store.get('lease','notebook-sync');if(old?.until&&new Date(old.until)>new Date())throw Error('Notebook sync already running');store.put('lease','notebook-sync',{token,until:new Date(Date.now()+600000).toISOString()});});
 try{return await syncApprovedInner(store,provider);}finally{store.tx(()=>{if(store.get('lease','notebook-sync')?.token===token)store.put('lease','notebook-sync',{token,until:null});});}
}
async function syncApprovedInner(store,provider){
 const outcomes=[];
 for(const item of store.all('outbox').filter(x=>x.destination==='notion-notebook'&&x.approved&&['pending','failed'].includes(x.status))){
  const exp=store.get('experiment',item.experiment_id);const content=item.attempted_content||notebook(store,item.experiment_id);const marker=item.attempted_marker||'small-lab:'+item.experiment_id+':'+hash(content);
  store.tx(()=>store.put('outbox',item.sync_id,{...item,attempted_content:content,attempted_marker:marker}));
  let writeMayHaveHappened=false;
  try{
   // A provider must find existing date/project pages and reconcile a marker
   // before every retry. Uncertain writes are not automatically retried.
   const page=await provider.findOrCreateNotebook(exp);writeMayHaveHappened=true;await provider.appendOnce(page,marker,content);const verified=await provider.verify(page,marker);if(!verified)throw Error('Readback did not confirm marker');
   store.tx(()=>store.put('outbox',item.sync_id,{...item,attempted_content:content,attempted_marker:marker,status:'synced',attempts:item.attempts+1,notion_page_id:page.id,notion_url:page.url||null,last_error:null}));outcomes.push({sync_id:item.sync_id,status:'synced'});
  }catch(e){const uncertain=e.uncertain===true||writeMayHaveHappened;store.tx(()=>store.put('outbox',item.sync_id,{...item,attempted_content:content,attempted_marker:marker,status:uncertain?'needs_reconciliation':'failed',attempts:item.attempts+1,last_error:'Provider unavailable or write unverified; research completion unchanged'}));outcomes.push({sync_id:item.sync_id,status:uncertain?'needs_reconciliation':'failed'});}
 }
 return outcomes;
}
export class NotionNotebookProvider{
 constructor(config,{env=process.env,transport=fetch}={}){this.config=config;this.env=env;this.transport=transport;}
 async request(method,route,body){if(!this.env.NOTION_API_KEY)throw Error('Notion connection missing');const r=await this.transport('https://api.notion.com/v1/'+route,{method,headers:{Authorization:'Bearer '+this.env.NOTION_API_KEY,'Notion-Version':this.config.api_version||'2026-12-01','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Notion HTTP '+r.status);return r.json();}
 async children(page){const all=[];let cursor;do{const r=await this.request('GET',`blocks/${page.id}/children?page_size=100${cursor?'&start_cursor='+encodeURIComponent(cursor):''}`);all.push(...r.results);cursor=r.has_more?r.next_cursor:null;}while(cursor);return all;}
 async findOrCreateNotebook(exp){
  const c=this.config;const schema=await this.request('GET','data_sources/'+c.data_source_id);for(const prop of [c.title_property,c.date_property,c.project_property])if(!schema.properties[prop])throw Error('Actual Notion properties must be mapped first');
  if(schema.properties[c.date_property].type!=='date'||schema.properties[c.project_property].type!=='select')throw Error('Notion property types differ; inspect legacy mapping');
  const projectName=c.project_options?.[exp.project_id];if(!projectName||!schema.properties[c.project_property].select.options.some(x=>x.name===projectName))throw Error('Existing project option not mapped');
  let cursor;const pages=[];do{const query=await this.request('POST','data_sources/'+c.data_source_id+'/query',{filter:{and:[{property:c.date_property,date:{equals:exp.experiment_date}},{property:c.project_property,select:{equals:projectName}}]},...(cursor?{start_cursor:cursor}:{})});pages.push(...query.results);cursor=query.has_more?query.next_cursor:null;}while(cursor);
  if(pages.length>1)throw Error('Multiple existing notebook pages need reconciliation');if(pages.length)return pages[0];
  try{return await this.request('POST','pages',{parent:{type:'data_source_id',data_source_id:c.data_source_id},properties:{[c.title_property]:{title:[{text:{content:exp.experiment_date+' '+projectName}}]},[c.date_property]:{date:{start:exp.experiment_date}},[c.project_property]:{select:{name:projectName}}}});}catch(e){e.uncertain=true;throw e;}
 }
 async appendOnce(page,marker,content){
  if(await this.verify(page,marker))return;
  const chunks=Array.from({length:Math.ceil(content.length/1600)},(_,i)=>content.slice(i*1600,(i+1)*1600));if(chunks.length>98)throw Error('Notebook section too large; batch/reconciliation required');
  const block=s=>({object:'block',type:'paragraph',paragraph:{rich_text:[{type:'text',text:{content:s}}]}});
  try{await this.request('PATCH','blocks/'+page.id+'/children',{children:[...chunks.map(block),block(marker)]});}catch(e){e.uncertain=true;throw e;}
 }
 async verify(page,marker){return (await this.children(page)).some(b=>(b[b.type]?.rich_text||[]).map(t=>t.plain_text||t.text?.content||'').join('')===marker);}
}
