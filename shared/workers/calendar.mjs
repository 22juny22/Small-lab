import {NotionNotebookProvider} from './sync.mjs';
import {hash} from './store.mjs';
const fields=['title','deadline','priority','status','category'];
export function mergeCalendar(local,remote,base){
 const merged={};const conflicts=[];
 for(const key of fields){
  const l=local[key]??null,r=remote[key]??null,b=base?.[key]??null;
  // With no baseline, preserve all current remote user fields; never infer
  // that a changed remote value is stale just because local disagrees.
  if(!base){if(key==='status'&&l==='done'&&r!=='done')conflicts.push(key);merged[key]=r;continue;}
  const lc=l!==b,rc=r!==b;if(lc&&rc&&l!==r){conflicts.push(key);merged[key]=r;}else merged[key]=rc?r:l;
 }
 return {merged,conflicts};
}
export async function syncCalendar(store,provider){
 const old=store.get('lease','calendar-sync');if(old?.until&&new Date(old.until)>new Date())throw Error('Calendar sync already running');
 const token=crypto.randomUUID();store.tx(()=>{const lease=store.get('lease','calendar-sync');if(lease?.until&&new Date(lease.until)>new Date())throw Error('Calendar sync already running');store.put('lease','calendar-sync',{token,until:new Date(Date.now()+600000).toISOString()});});
 const results=[];
 try{for(const item of store.all('outbox').filter(x=>x.destination==='notion-calendar'&&x.approved&&['pending','failed'].includes(x.status))){
  const task=store.get('task',item.task_id);let uncertain=false;
  try{
   const remote=await provider.find(task);const base=store.get('calendar-map',task.task_id)?.last_synced;const plan=remote?mergeCalendar(task,remote.values,base):{merged:Object.fromEntries(fields.map(k=>[k,task[k]??null])),conflicts:[]};
   if(plan.conflicts.length){store.tx(()=>store.put('outbox',item.sync_id,{...item,status:'conflict',fields:plan.conflicts}));results.push({task_id:task.task_id,status:'conflict'});continue;}
   if(hash(store.get('task',task.task_id))!==hash(task))throw Error('Local task changed during reconciliation');
   uncertain=true;const page=await provider.upsert(task,remote,plan.merged);const actual=await provider.read(page.id);if(fields.some(k=>(actual.values[k]??null)!==(plan.merged[k]??null)))throw Error('Calendar readback mismatch');
   if(hash(store.get('task',task.task_id))!==hash(task))throw Error('Local task changed while external update was in progress');
   store.tx(()=>{store.put('calendar-map',task.task_id,{task_id:task.task_id,page_id:page.id,last_synced:actual.values});store.put('task',task.task_id,{...task,...actual.values,notion_page_id:page.id});store.put('outbox',item.sync_id,{...item,status:'synced',notion_page_id:page.id,notion_url:page.url||null,attempts:item.attempts+1});});results.push({task_id:task.task_id,status:'synced'});
  }catch(e){store.tx(()=>store.put('outbox',item.sync_id,{...item,status:uncertain||e.uncertain?'needs_reconciliation':'failed',attempts:item.attempts+1,last_error:'Calendar operation unverified; existing completion history preserved'}));results.push({task_id:task.task_id,status:'failed'});}
 }}finally{store.tx(()=>{if(store.get('lease','calendar-sync')?.token===token)store.put('lease','calendar-sync',{token,until:null});});}return results;
}
export class NotionCalendarProvider extends NotionNotebookProvider{
 async schema(){const c=this.config;const schema=await this.request('GET','data_sources/'+c.data_source_id);const expected={task_id:'rich_text',title:'title',deadline:'date',priority:'select',status:'status',category:'select'};for(const [field,type]of Object.entries(expected)){if(schema.properties[c.properties?.[field]]?.type!==type)throw Error('Map actual calendar properties and types first: '+field);}this.remoteSchema=schema;return schema;}
 decode(page){const p=page.properties,c=this.config.properties;return {id:page.id,url:page.url,values:{title:(p[c.title].title||[]).map(t=>t.plain_text||t.text?.content||'').join(''),deadline:p[c.deadline].date?.start||null,...Object.fromEntries(['priority','status','category'].map(k=>{const val=p[c[k]][k==='status'?'status':'select']?.name||null;const map=this.config.options?.[k]||{};return [k,Object.keys(map).find(x=>map[x]===val)||null];}))}};}
 async read(id){return this.decode(await this.request('GET','pages/'+id));}
 async find(task){await this.schema();if(task.notion_page_id)return this.read(task.notion_page_id);const c=this.config;let cursor;const pages=[];do{const r=await this.request('POST','data_sources/'+c.data_source_id+'/query',{filter:{property:c.properties.task_id,rich_text:{equals:task.task_id}},...(cursor?{start_cursor:cursor}:{})});pages.push(...r.results);cursor=r.has_more?r.next_cursor:null;}while(cursor);if(pages.length>1)throw Error('Duplicate calendar task IDs require reconciliation');return pages[0]?this.decode(pages[0]):null;}
 async upsert(task,remote,values){const c=this.config;const props={[c.properties.task_id]:{rich_text:[{text:{content:task.task_id}}]},[c.properties.title]:{title:[{text:{content:values.title||task.title}}]},[c.properties.deadline]:{date:values.deadline?{start:values.deadline}:null}};
 for(const k of ['priority','status','category']){const type=k==='status'?'status':'select',name=c.options?.[k]?.[values[k]];if(!name||!this.remoteSchema.properties[c.properties[k]][type].options.some(o=>o.name===name))throw Error('Actual option not mapped: '+k);props[c.properties[k]]={[type]:{name}};}
 try{return remote?await this.request('PATCH','pages/'+remote.id,{properties:props}):await this.request('POST','pages',{parent:{type:'data_source_id',data_source_id:c.data_source_id},properties:props});}catch(e){e.uncertain=true;throw e;}
 }
}
