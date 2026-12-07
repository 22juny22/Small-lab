import fs from 'node:fs/promises';import path from 'node:path';import {createHash,randomUUID} from 'node:crypto';
import {requireProduction} from './entry.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const save=(f,v)=>fs.writeFile(f,JSON.stringify(v,null,2)+'\n',{flag:'wx'});
async function events(dir){const names=(await fs.readdir(dir)).filter(n=>/^event-\d+\.json$/.test(n)).sort();return Promise.all(names.map(n=>read(path.join(dir,n))));}
async function append(dir,value){const prior=await events(dir);await save(path.join(dir,`event-${String(prior.length+1).padStart(5,'0')}.json`),{...value,at:new Date().toISOString()});}
export async function createHostRun(entryDir){
 const plan=await read(path.join(entryDir,'dispatch-plan.json')),intake=await read(path.join(entryDir,'intake.json'));
 requireProduction(intake);
 if(plan.open_questions.length||plan.tasks.some(t=>!t.assigned_team_id||t.status==='NeedsClarification'))throw Error('Resolve dispatch blockers first');
 const dir=path.join(entryDir,'host-'+randomUUID());await fs.mkdir(dir);await save(path.join(dir,'run.json'),{plan,max_rounds:intake.max_rounds,execution_mode:'host-tools',execution_started:false});return dir;
}
export async function recordHostOutput(dir,{task_id,agent_id,source_file,worker_tool_call_id}){
 const {plan,max_rounds}=await read(path.join(dir,'run.json')),history=await events(dir),meetings=history.filter(e=>e.type==='meeting');
 if(meetings.at(-1)?.verdict==='pass'||meetings.length>=max_rounds||meetings.at(-1)?.verdict==='blocked')throw Error('Run is terminal');
 if(!plan.tasks.some(t=>t.task_id===task_id)||!agent_id||!worker_tool_call_id)throw Error('Known task, observed worker and actual tool-call identity required');
 const content=await fs.readFile(source_file),sha256=hash(content),artifact='artifact-'+randomUUID()+path.extname(source_file);await fs.writeFile(path.join(dir,artifact),content,{flag:'wx'});
 const record={type:'output',round:meetings.length+1,task_id,agent_id,worker_tool_call_id,source_file,artifact,sha256};await append(dir,record);return record;
}
export async function recordMeeting(dir,{reviewer_agent_id,review_tool_call_id,verdict,coverage,issues,summary}){
 const {plan,max_rounds}=await read(path.join(dir,'run.json')),history=await events(dir),meetings=history.filter(e=>e.type==='meeting'),outputs=history.filter(e=>e.type==='output');
 if(meetings.at(-1)?.verdict==='pass'||meetings.at(-1)?.verdict==='blocked'||meetings.length>=max_rounds)throw Error('Run is terminal');
 if(!reviewer_agent_id||!review_tool_call_id||outputs.some(o=>o.agent_id===reviewer_agent_id))throw Error('Actual independent reviewer/tool identity required');
 if(plan.tasks.some(t=>!outputs.some(o=>o.task_id===t.task_id)))throw Error('Every assigned task needs an actual output before review');
 const previous=meetings.at(-1),lastMeetingIndex=history.findLastIndex(e=>e.type==='meeting');
 if(previous?.verdict==='revise')for(const issue of previous.issues.filter(i=>i.status==='open'))if(!history.slice(lastMeetingIndex+1).some(e=>e.type==='output'&&e.task_id===issue.owner_task_id))throw Error('An issue owner must supply a new output before re-review');
 const active=plan.requirements.filter(r=>!['superseded','deferred','context'].includes(r.disposition));
 if(!Array.isArray(coverage)||coverage.length!==active.length||new Set(coverage.map(c=>c.requirement_id)).size!==active.length||active.some(r=>!coverage.some(c=>c.requirement_id===r.requirement_id&&['satisfied','missing','unresolved'].includes(c.status)&&typeof c.evidence==='string')))throw Error('Review must cover every active requirement with evidence');
 if(!['pass','revise','blocked'].includes(verdict)||!Array.isArray(issues)||!summary)throw Error('Structured verdict, issues and discussion summary required');
 if(issues.some(i=>!plan.tasks.some(t=>t.task_id===i.owner_task_id)||!i.description||!['open','resolved'].includes(i.status)))throw Error('Each concrete issue needs a registered owning task');
 if(verdict==='pass'&&(issues.some(i=>i.status==='open')||coverage.some(c=>c.status!=='satisfied')))throw Error('Cannot pass unresolved issues or missing requirements');
 const round=meetings.length+1,record={type:'meeting',round,reviewer_agent_id,review_tool_call_id,verdict:verdict==='revise'&&round>=max_rounds?'blocked':verdict,coverage,issues,summary,reviewed_outputs:Object.fromEntries(plan.tasks.map(t=>{const o=outputs.filter(o=>o.task_id===t.task_id).at(-1);return [t.task_id,{artifact:o.artifact,sha256:o.sha256,agent_id:o.agent_id}];}))};await append(dir,record);return record;
}
