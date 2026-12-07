import {readFileSync,statSync} from 'node:fs';
import path from 'node:path';
import {id,hash,kstDate} from './store.mjs';
const need=(v,m)=>{if(!v)throw Error(m);};
const text=(v,name)=>{need(typeof v==='string'&&v.trim(),name+' required');return v;};
const get=(s,k,i)=>{const v=s.get(k,i);need(v,`${k} not found: ${i}`);return v;};
const priorities=['high','medium','low'];
const taskStates=['active','waiting','held','cancelled','done'];
export const operationNames=['project','task','complete','experiment','run','record','correct','finish','file','followup','sync_request','resolve_pending','sync_task'];
export function applyEvents(store,envelope,{approvedSync=false}={}){
 const {source,events}=envelope;need(Array.isArray(events)&&events.length>0&&events.length<=100,'1..100 events required');
 return store.tx(()=>{
  store.source(source);const key=hash([source.id,events]);const previous=store.db.prepare('SELECT result FROM operations WHERE id=?').get(key);if(previous)return {...JSON.parse(previous.result),replayed:true};
  const results=events.map((event,index)=>{
   need(event&&operationNames.includes(event.op),'Unsupported operation');text(event.source_excerpt,'source_excerpt');need(source.raw.includes(event.source_excerpt),'Source excerpt is not an exact substring');
   const a=event.args||{};const now=new Date().toISOString();const provenance={source_message_id:source.id,recorded_at:now,source_excerpt:event.source_excerpt,actor:source.actor};
   const user=()=>need(source.actor==='user','Only a user instruction can perform this operation');
   const write=(kind,key,value)=>store.put(kind,key,value,source.id);
   if(event.op==='project'){
    user();const key=a.project_id||id('PROJECT');const old=store.get('project',key);const status=a.status||old?.status||'active';need(['active','closed','exploratory','held'].includes(status),'Invalid project status');
    return write('project',key,{...old,project_id:key,title:text(a.title||old?.title,'project title'),status,updated_at:now,...provenance});
   }
   if(event.op==='task'){
    const key=a.task_id||id('TASK');const old=store.get('task',key);
    if(source.actor==='mail'&&(!a.is_personal||a.is_announcement||a.assignee!=='self'||['travel','seminar','other-security'].includes(a.category)))return {ignored:true,reason:'Not an eligible personal mail task'};
    if(a.project_id){const p=get(store,'project',a.project_id);if(p.status==='closed')return {ignored:true,reason:'Closed project'};}
    const duplicate=!old&&a.source_key&&store.all('task').find(t=>t.source_key===a.source_key);
    const existing=old||duplicate;const target=existing?.task_id||key;
    const experimentId=Object.hasOwn(a,'experiment_id')?a.experiment_id:existing?.experiment_id||null;
    const experiment=experimentId?get(store,'experiment',experimentId):null;
    const projectId=a.project_id||existing?.project_id||experiment?.project_id||null;
    need(!experiment||experiment.project_id===projectId,'Task project and experiment project differ');
    if(existing?.status==='done'&&source.actor!=='user')return {ignored:true,reason:'Completed task cannot be reopened by mail'};
    if(existing?.user_locked&&source.actor==='mail')return {ignored:true,reason:'User correction takes precedence'};
    const status=a.status||existing?.status||'active';need(taskStates.includes(status)&&status!=='done','Use complete for confirmed completion');
    const priority=a.priority||existing?.priority||'medium';need(priorities.includes(priority),'Invalid priority');
    const researchStage=a.research_stage||(existing?.status==='done'&&status!=='done'?null:existing?.research_stage)||null;
    need(researchStage===null||['idea','preparation','code_created','running','automatic_waiting','results_inspected','analysis_complete','interpretation_validation','held','closed'].includes(researchStage),'Invalid research stage; confirmed completion uses complete');
    if(a.deadline)need(/^\d{4}-\d{2}-\d{2}(?:T.*(?:Z|[+-]\d{2}:\d{2}))?$/.test(a.deadline)&&!isNaN(Date.parse(a.deadline)),'Deadline must be an explicit absolute ISO date/time');
    const title=text(a.title||existing?.title,'task title');
    return write('task',target,{...existing,task_id:target,source_type:source.actor,source_id:source.id,source_key:a.source_key||existing?.source_key||null,source_link:a.source_link||existing?.source_link||null,original_source_excerpt:event.source_excerpt,title,category:a.category||existing?.category||'research',research_stage:researchStage,project_id:projectId,experiment_id:experimentId,assignee:a.assignee||existing?.assignee||'self',priority,deadline:a.deadline===null?null:a.deadline||existing?.deadline||null,next_action:a.next_action||existing?.next_action||title,status,created_at:existing?.created_at||now,updated_at:now,completed_at:null,notion_page_id:existing?.notion_page_id||null,user_locked:source.actor==='user',...provenance});
   }
   if(event.op==='complete'){
    user();const task=get(store,'task',a.task_id);if(task.status==='done')return {task_id:task.task_id,already_complete:true};
    const date=a.actual_completion_date||kstDate();need(/^\d{4}-\d{2}-\d{2}$/.test(date),'Completion date required');
    const completion_event_id='COMPLETE-'+hash([task.task_id,date]);
    write('task',task.task_id,{...task,status:'done',research_stage:task.category==='research'?'user_confirmed_complete':task.research_stage,completed_at:date,updated_at:now,user_locked:true});
    const completion={completion_event_id,task_id:task.task_id,project_id:task.project_id,experiment_id:task.experiment_id,actual_completion_date:date,completed_work:task.title,source_excerpt:event.source_excerpt,supporting_files:a.supporting_files||[],notebook_sync_requested:task.category==='research',...provenance};
    write('completion',completion_event_id,completion);
    if(completion.notebook_sync_requested){
     const exp=task.experiment_id&&store.get('experiment',task.experiment_id);
     write('handoff',completion_event_id,{...completion,owner:'recorder',status:exp?'ready':'needs_clarification'});
     if(exp){write('entry',completion_event_id,{entry_id:completion_event_id,experiment_id:exp.experiment_id,run_id:null,kind:'result',field:'confirmed_completion',value:task.title,experiment_date:date,...provenance});enqueueSync(store,completion_event_id,exp.experiment_id,provenance,true);}
    }
    return completion;
   }
   if(event.op==='experiment'){
    user();if(!a.project_id||!a.experiment_date||!a.title){const pending_id=id('PENDING');return write('pending',pending_id,{pending_id,proposed_event:event,reason:'Project, experiment date and title required; no arbitrary session selected',raw:source.raw,...provenance});}
    get(store,'project',a.project_id);need(/^\d{4}-\d{2}-\d{2}$/.test(a.experiment_date),'Absolute experiment date required');
    const key=a.experiment_id||id('EXP');const old=store.get('experiment',key);need(!old||old.project_id===a.project_id,'Do not move experiment across projects');
    return write('experiment',key,{...old,experiment_id:key,project_id:a.project_id,experiment_title:a.title,experiment_date:a.experiment_date,started_at:old?.started_at||now,completed_at:old?.completed_at||null,experiment_status:old?.experiment_status||'running',experimental_objective:a.objective||old?.experimental_objective||null,sample_information:a.sample||old?.sample_information||null,equipment:a.equipment||old?.equipment||null,working_directory:a.working_directory||old?.working_directory||null,...provenance});
   }
   if(event.op==='run'){
    user();const exp=get(store,'experiment',a.experiment_id);const key=a.run_id||id('RUN');need(!store.get('run',key),'Run already exists; use record or correct');
    need(['measured','planned'].includes(a.status),'Run must be measured or planned');
    const previous=a.previous_run_id?get(store,'run',a.previous_run_id):null;need(!previous||previous.experiment_id===exp.experiment_id,'Previous run belongs to another experiment');
    const conditions=a.conditions||{};need(conditions&&typeof conditions==='object'&&!Array.isArray(conditions),'Condition map required');
    return write('run',key,{run_id:key,experiment_id:exp.experiment_id,measurement_time:a.measurement_time||null,planned_for:a.status==='planned'?a.planned_for||null:null,status:a.status,condition_snapshot:{...(previous?.condition_snapshot||{}),...conditions},changed_parameters:Object.keys(conditions),raw_data_files:[],observations:[],measured_results:[],verification_status:'user-recorded',...provenance});
   }
   if(event.op==='record'){
    user();if(!a.experiment_id){const pending_id=id('PENDING');return write('pending',pending_id,{pending_id,proposed_event:event,reason:'Experiment association uncertain',raw:source.raw,...provenance});}
    const exp=get(store,'experiment',a.experiment_id);if(a.run_id)need(get(store,'run',a.run_id).experiment_id===exp.experiment_id,'Run belongs to another experiment');
    need(['objective','condition','observation','result','user_interpretation','ai_hypothesis','problem','next_step','planned'].includes(a.kind),'Invalid evidence kind');
    if(a.kind==='condition'&&a.run_id)throw Error('Run conditions are immutable; use new run or explicit correction');
    if(a.kind==='ai_hypothesis')need(a.explicit_or_inferred==='inferred','AI hypothesis must be marked inferred');
    const key='ENTRY-'+hash([source.id,exp.experiment_id,a.run_id||null,a.kind,a.field||null,a.value,event.source_excerpt]);
    return write('entry',key,{entry_id:key,experiment_id:exp.experiment_id,run_id:a.run_id||null,experiment_date:exp.experiment_date,kind:a.kind,field:a.field||null,value:text(a.value,'record value'),normalized_value:a.normalized_value??null,explicit_or_inferred:a.explicit_or_inferred||'explicit',...provenance});
   }
   if(event.op==='correct'){
    user();need(a.reason,'Correction reason required');const old=get(store,a.target_kind,a.target_id);need(['run','entry'].includes(a.target_kind),'Correction target must be run or entry');text(a.field,'field');
    if(a.target_kind==='run'){need(Object.hasOwn(old.condition_snapshot,a.field),'Cannot correct a condition that was not recorded');const updated={...old,condition_snapshot:{...old.condition_snapshot,[a.field]:a.value}};write('revision',id('REV'),{target_kind:'run',target_id:a.target_id,field:a.field,old_value:old.condition_snapshot[a.field],new_value:a.value,reason:a.reason,...provenance});return write('run',a.target_id,updated);}
    need(a.field==='value','Entry correction only changes value');write('revision',id('REV'),{target_kind:'entry',target_id:a.target_id,old_value:old.value,new_value:a.value,old_normalized_value:old.normalized_value||null,reason:a.reason,...provenance});return write('entry',a.target_id,{...old,value:a.value,normalized_value:null});
   }
   if(event.op==='finish'){
    user();const exp=get(store,'experiment',a.experiment_id);return write('experiment',exp.experiment_id,{...exp,experiment_status:'finished',completed_at:now});
   }
   if(event.op==='file'){
    user();const exp=get(store,'experiment',a.experiment_id);if(a.run_id)need(get(store,'run',a.run_id).experiment_id===exp.experiment_id,'File/run experiment mismatch');
    need(['raw','preprocessed','fit','figure','presentation','photo','log'].includes(a.file_role),'Invalid file role');const original_path=text(a.original_path,'file path');let metadata={verification_status:'expected',file_size:null,file_hash:null};
    try{const stat=statSync(original_path);if(stat.isFile())metadata={verification_status:'verified-local',file_size:stat.size,file_hash:hash(readFileSync(original_path))};}catch(e){if(!['ENOENT','EACCES'].includes(e.code))throw e;}
    const key='FILE-'+hash([exp.experiment_id,a.run_id||null,original_path]);return write('file',key,{file_id:key,file_name:path.basename(original_path),original_path,relative_path:null,file_type:path.extname(original_path),linked_experiment_id:exp.experiment_id,linked_run_id:a.run_id||null,file_role:a.file_role,...metadata,...provenance});
   }
   if(event.op==='followup'){
    user();get(store,'experiment',a.experiment_id);need(['explicit','inferred'].includes(a.explicit_or_inferred),'Follow-up origin required');
    return write('handoff',id('FOLLOWUP'),{owner:'scheduler',experiment_id:a.experiment_id,title:text(a.title,'followup title'),reason:a.reason||null,deadline:a.deadline||null,explicit_or_inferred:a.explicit_or_inferred,status:a.explicit_or_inferred==='inferred'?'proposal':'ready',...provenance});
   }
   if(event.op==='resolve_pending'){
    user();const pending=get(store,'pending',a.pending_id);const exp=get(store,'experiment',a.experiment_id);text(a.reason,'resolution reason');
    return write('pending',a.pending_id,{...pending,status:'resolved',resolved_experiment_id:exp.experiment_id,resolved_at:now,resolution_source_id:source.id,resolution_excerpt:event.source_excerpt,resolution_reason:a.reason});
   }
   if(event.op==='sync_task'){
    user();need(approvedSync,'Calendar sync requires explicit host-recorded user approval');get(store,'task',a.task_id);const sync_id='CALENDAR-'+hash([source.id,a.task_id]);return write('outbox',sync_id,{sync_id,task_id:a.task_id,destination:'notion-calendar',owner:'scheduler',approved:true,status:'pending',attempts:0,...provenance});
   }
   if(event.op==='sync_request'){
    user();need(approvedSync,'Sync requires explicit host-recorded user approval, not model self-approval');get(store,'experiment',a.experiment_id);return enqueueSync(store,'SYNC-'+hash([source.id,a.experiment_id]),a.experiment_id,provenance,true);
   }
  });
  const result={source_message_id:source.id,results};store.db.prepare('INSERT INTO operations VALUES(?,?)').run(key,JSON.stringify(result));return result;
 });
}
export function enqueueSync(s,key,experiment_id,provenance,approved){
 const old=s.get('outbox',key);if(old)return old;
 return s.put('outbox',key,{sync_id:key,experiment_id,owner:'recorder',destination:'notion-notebook',approved,status:approved?'pending':'unapproved',attempts:0,notion_page_id:null,last_error:null,...provenance},provenance.source_message_id);
}
export function notebook(s,experiment_id){
 const exp=get(s,'experiment',experiment_id);const runs=s.all('run').filter(r=>r.experiment_id===experiment_id);const entries=s.all('entry').filter(e=>e.experiment_id===experiment_id);
 let md=`# ${exp.experiment_title}\n\n${exp.experiment_date} · ${exp.project_id} · ${experiment_id}\n`;
 for(const [label,value]of [['Research Objective',exp.experimental_objective],['Sample and Materials',exp.sample_information],['Instrument and Experimental Setup',exp.equipment]])if(value)md+=`\n## ${label}\n\n${value}\n`;
 if(runs.length)md+='\n## Measurement Runs\n\n'+runs.map(r=>`### ${r.run_id} (${r.status})\n\n${Object.entries(r.condition_snapshot).map(([k,v])=>`- ${k}: ${typeof v==='string'?v:JSON.stringify(v)}`).join('\n')}\n\n원문: ${r.source_excerpt}`).join('\n\n')+'\n';
 for(const kind of [...new Set(entries.map(e=>e.kind))])md+=`\n## ${kind}\n\n`+entries.filter(e=>e.kind===kind).map(e=>`- ${e.value}\n  - 근거: ${e.source_message_id} / ${e.source_excerpt}`).join('\n')+'\n';
 const files=s.all('file').filter(f=>f.linked_experiment_id===experiment_id);if(files.length)md+='\n## Raw Data and Related Files\n\n'+files.map(f=>`- ${f.file_role}: ${f.original_path} (${f.verification_status})`).join('\n')+'\n';
 const revisions=s.all('revision').filter(r=>runs.some(x=>x.run_id===r.target_id)||entries.some(x=>x.entry_id===r.target_id));if(revisions.length)md+='\n## Revision History\n\n'+revisions.map(r=>`- ${r.recorded_at}: ${r.target_id} ${r.field||'value'}: ${JSON.stringify(r.old_value)} → ${JSON.stringify(r.new_value)} / ${r.reason}`).join('\n')+'\n';
 return md;
}
