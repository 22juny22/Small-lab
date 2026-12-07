import {mkdir,writeFile,readFile,access} from 'node:fs/promises';
import path from 'node:path';
import {hash,kstDate,id} from './store.mjs';
const stamp=day=>new Date(day+'T00:00:00Z');
const dayString=d=>d.toISOString().slice(0,10);
export function slotsBetween(from,to){
 const slots=[];let d=stamp(kstDate(new Date(from)));const end=kstDate(new Date(to));
 if((new Date(to)-new Date(from))>366*86400000)throw Error('Recovery window exceeds one year; reconcile older archives explicitly');
 while(dayString(d)<=end){if(d.getUTCDay()>0&&d.getUTCDay()<6)for(const hour of ['09','13']){const at=dayString(d)+'T'+hour+':00:00+09:00';if(new Date(at)>new Date(from)&&new Date(at)<=new Date(to))slots.push({slot_id:dayString(d)+'T'+hour+'-Asia-Seoul',at,friday:d.getUTCDay()===5&&hour==='13'});}d.setUTCDate(d.getUTCDate()+1);}return slots;
}
export function nextSlot(now=new Date()){return slotsBetween(now,new Date(+now+7*86400000))[0]||null;}
export async function archiveWeek(store,cutoff,{write=writeFile}={}){
 const token=id('ARCHIVE-LEASE');store.tx(()=>{const old=store.get('lease','weekly-archive');if(old?.until&&new Date(old.until)>new Date())throw Error('Weekly archive already running');store.put('lease','weekly-archive',{token,until:new Date(Date.now()+120000).toISOString()});});
 try{return await archiveWeekInner(store,cutoff,{write});}finally{store.tx(()=>{if(store.get('lease','weekly-archive')?.token===token)store.put('lease','weekly-archive',{token,until:null});});}
}
async function archiveWeekInner(store,cutoff,{write=writeFile}={}){
 const archive_id='WEEK-'+kstDate(new Date(cutoff));const existing=store.get('archive',archive_id);if(existing?.status==='verified')return existing;
 const already=new Set(store.all('archive').filter(a=>a.status==='verified').flatMap(a=>a.completion_ids));
 const completions=store.all('completion').filter(c=>!already.has(c.completion_event_id)&&new Date(c.actual_completion_date+'T00:00:00+09:00')<=new Date(cutoff));
 const data=existing||{archive_id,cutoff,completion_ids:completions.map(c=>c.completion_event_id),completions,status:'pending',reset_baseline:'2026-10-16T13:00:00+09:00'};
 if(!existing)store.tx(()=>store.put('archive',archive_id,data));
 const dir=path.join(store.root,'research-report-archive','weeks');await mkdir(dir,{recursive:true});
 const payload=JSON.stringify(data,null,2)+'\n',markdown='# '+archive_id+'\n\n'+(data.completions.map(c=>`- ${c.project_id||'Unassigned'}: ${c.completed_work} (${c.actual_completion_date})`).join('\n')||'완료 항목 없음')+'\n';
 for(const [ext,body]of [['json',payload],['md',markdown]]){const file=path.join(dir,archive_id+'.'+ext);try{await access(file);}catch(e){if(e.code!=='ENOENT')throw e;await write(file,body,{flag:'wx'});}if(hash(await readFile(file))!==hash(Buffer.from(body)))throw Error('Archive verification failed: '+file);}
 return store.tx(()=>store.put('archive',archive_id,{...data,status:'verified',verified_at:new Date().toISOString(),sha256:hash(payload)}));
}
export function report(store,now=new Date()){
 const archived=new Set(store.all('archive').filter(a=>a.status==='verified').flatMap(a=>a.completion_ids));const tasks=store.all('task');const active=tasks.filter(t=>!['done','cancelled'].includes(t.status));
 return {report_id:id('REPORT'),generated_at:now.toISOString(),timezone:'Asia/Seoul',today:kstDate(now),new_updates:store.all('source-status'),high:active.filter(t=>t.priority==='high'),medium:active.filter(t=>t.priority==='medium'),low:active.filter(t=>t.priority==='low'),project_progress:store.all('project'),project_tasks:active.filter(t=>t.project_id),waiting:active.filter(t=>['held','waiting'].includes(t.status)),weekly_completed:store.all('completion').filter(c=>!archived.has(c.completion_event_id)),experiments:store.all('experiment'),measurement_runs:store.all('run'),pending_records:store.all('pending'),revisions:store.all('revision'),handoffs:store.all('handoff'),notebook_sync:store.all('outbox'),system:store.all('system'),source_failures:store.all('source-status').filter(s=>s.status!=='success'),next_slot:nextSlot(now),automation_enabled:false};
}
export async function runSlot(store,slot,collect,{dryRun=true}={}){
 if(dryRun)return {dry_run:true,slot,existing:store.get('slot',slot.slot_id),report:report(store,new Date(slot.at)),external_writes:false};
 const token=id('LEASE');const acquired=store.tx(()=>{const old=store.get('slot',slot.slot_id);if(old?.status==='success')return false;if(old?.lease_until&&new Date(old.lease_until)>new Date())throw Error('Slot is already running');store.put('slot',slot.slot_id,{...old,...slot,status:'running',lease_token:token,lease_until:new Date(Date.now()+600000).toISOString()});return true;});
 if(!acquired)return {replayed:true,slot_id:slot.slot_id};
 const heartbeat=setInterval(()=>{store.tx(()=>{const lease=store.get('slot',slot.slot_id);if(lease?.lease_token===token)store.put('slot',slot.slot_id,{...lease,lease_until:new Date(Date.now()+600000).toISOString()});});},60000);heartbeat.unref();
 try{await collect();if(slot.friday)await archiveWeek(store,slot.at);const result=report(store,new Date(slot.at));store.tx(()=>{const lease=store.get('slot',slot.slot_id);if(lease?.lease_token!==token)throw Error('Slot ownership lost');store.put('report',slot.slot_id,result);store.put('slot',slot.slot_id,{...slot,status:'success',completed_at:new Date().toISOString(),lease_until:null});});return result;}
 catch(e){store.tx(()=>store.put('slot',slot.slot_id,{...slot,status:'failed',last_error:'Source collection or persistence failed; see source-status',lease_until:null}));throw e;}finally{clearInterval(heartbeat);}
}
export async function collectSource(store,name,fn){try{const value=await fn();store.tx(()=>store.put('source-status',name,{name,status:'success',last_success_at:new Date().toISOString(),last_error:null}));return value;}catch(e){const old=store.get('source-status',name);store.tx(()=>store.put('source-status',name,{...old,name,status:'failed',last_attempt_at:new Date().toISOString(),last_error:'Source unavailable; credentials are never logged'}));throw e;}}
export function updatePause(store,state,now=new Date()){
 if(!state||!state.expires_at||!state.checked_at)return {status:'unverified',message:'Latest Windows Update state not available'};
 const expires=new Date(state.expires_at);if(isNaN(expires))throw Error('Invalid update expiry');const reminder=new Date(+expires-7*86400000);
 const item={id:'windows-update-pause',title:'Windows 업데이트 중지 연장 확인',expires_at:state.expires_at,paused:state.paused,checked_at:state.checked_at,verification_status:state.verification_status||'state-file-only',reminder_at:reminder.toISOString(),visible:state.paused===false||now>=reminder,next_action:'실제 중지 상태 및 연장 확인. 이 기능은 설정을 변경하지 않는다.'};store.tx(()=>store.put('system',item.id,item));return item;
}
