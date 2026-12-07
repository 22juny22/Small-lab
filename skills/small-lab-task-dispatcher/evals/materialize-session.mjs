// Replay the saved current-session model analyses. This script does NOT call a model.
import { readFile,writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPreview } from '../scripts/render-preview.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));
const cases=JSON.parse(await readFile(path.join(dir,'test-cases.json'),'utf8'));
const recorded=JSON.parse(await readFile(path.join(dir,'session-analyses.json'),'utf8'));
const registry=JSON.parse(await readFile(path.resolve(dir,'../../../config/team-registry.json'),'utf8'));
const rid=n=>'REQ-'+String(n).padStart(3,'0'),tid=n=>'TASK-'+String(n).padStart(3,'0'),aid=n=>'ART-'+String(n).padStart(3,'0');
const results=[];
for(const a of recorded.analyses){
 const raw=cases.find(c=>c.id===a.id).input; // Only raw input is consumed. Gold expectations are not used to generate results.
 const requirements=a.requirements.map(([type,excerpt,description,scope='linked',flags={}],i)=>({requirement_id:rid(i+1),description,requirement_type:type,source_id:'USER-001',original_source_excerpt:excerpt,additional_sources:(flags.additional||[]).map(text=>({source_id:'USER-001',original_source_excerpt:text})),explicit_or_inferred:flags.inferred?'inferred':'explicit',inference_reason:flags.inferred||null,scope,disposition:flags.disposition||(type==='Context'?'context':'represented'),treatment_reason:flags.reason||(type==='Context'?'업무에 전달할 원문 배경 정보이다.':null),superseded_by:flags.superseded_by?rid(flags.superseded_by):null}));
 const tasks=a.tasks.map((t,i)=>({task_id:tid(i+1),title:t.title,objective:t.title,explicit_or_inferred:'explicit',inference_reason:null,assigned_team_id:t.team,routing_reason:t.routing_reason||`${registry.teams.find(x=>x.team_id===t.team).name}의 등록된 역량에 해당한다.`,linked_requirement_ids:t.reqs.map(rid),inputs:[{name:'사용자 원문과 관련 요청',kind:'provided',location:null,producer_task_id:null,artifact_id:null,description:'이 미리보기의 원문에 제시된 지시와 배경이다.'},...(t.missing||[]).map(name=>({name,kind:'missing',location:null,producer_task_id:null,artifact_id:null,description:'실제 자료 또는 조건이 아직 제공되지 않았다.'})),...(t.depends||[]).map(n=>({name:a.tasks[n-1].output,kind:'upstream',location:null,producer_task_id:tid(n),artifact_id:aid(n),description:'선행 업무가 만든 뒤 전달할 예정인 결과이다.'}))],outputs:[{artifact_id:aid(i+1),name:t.output,format:null,location:null,description:'현재 생성된 연구 결과가 아니라 이 업무의 예정 산출물이다.'}],acceptance_criteria:t.acceptance,must_do:[],must_not_do:[],dependencies:(t.depends||[]).map(n=>({task_id:tid(n),reason:`원문이 ${a.tasks[n-1].output}를 다음 결과의 입력으로 지정했다.`,explicit_or_inferred:'explicit',artifact_ids:[aid(n)]})),unresolved_questions:t.questions||[]}));
 const plan={schema_version:'1.0',mode:'preview',original_user_prompt:raw,sources:[{source_id:'USER-001',kind:'original',text:raw}],project_goal:a.goal,registry_snapshot:registry,requirements,tasks,open_questions:tasks.flatMap(t=>t.unresolved_questions.map((q,i)=>({question_id:`Q-${t.task_id}-${i+1}`,question:q,linked_requirement_ids:t.linked_requirement_ids,affected_task_ids:[t.task_id]}))),coordinator_notes:[...(a.notes||[]),'현재 Codex 개발 대화에서 스킬을 적용한 기록이다. 별도 API 실행이나 독립적인 팀장 검수가 아니다.']};
 const result=buildPreview(plan);result.plan.generation={...recorded.provenance,case_id:a.id};results.push({case_id:a.id,...result});
}
await writeFile(path.join(dir,'actual-results.json'),JSON.stringify({provenance:recorded.provenance,results},null,2)+'\n','utf8');
console.log(`Replayed ${results.length} recorded current-session analyses. No live model was called by this replay script.`);
