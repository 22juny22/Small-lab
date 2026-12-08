import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {randomUUID,createHash} from 'node:crypto';
import {validatePlan} from '../../skills/small-lab-task-dispatcher/scripts/dispatch-core.mjs';
import {buildPreview} from '../../skills/small-lab-task-dispatcher/scripts/render-preview.mjs';
import {createRun} from '../collaboration/engine.mjs';

export const defaults={repository:null,ref:'main',max_rounds:3};
const hash=s=>createHash('sha256').update(s).digest('hex');
const save=(file,data)=>fs.writeFile(file,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
export function isTagged(text){return /(^|\s)@smalllab(?=\s|$|[,:;.!?])/iu.test(text);}
export function entryRoute(text){if(/^\s*@small-literature(?=\s|$|[,:;.!?])/iu.test(text))return 'literature-pipeline';return /^\s*@small-writing(?:-pipeline)?(?=\s|$|[,:;.!?])/iu.test(text)?'writing-pipeline':'dispatcher';}
export function executionPolicy(text,requestedMode){
 if(requestedMode!==undefined&&!['preview','production'].includes(requestedMode))throw Error('requestedMode must be preview or production');
 const explicitPreview=/\bpreview\b|미리보기|실행\s*(?:하지\s*마|금지|하지\s*않)|do\s+not\s+execute|don['’]t\s+execute/iu.test(text);
 return {requested_execution_mode:explicitPreview||requestedMode==='preview'?'preview':'production',execution_policy_source:explicitPreview?'explicit-no-execution-in-original':requestedMode?'host-semantic-policy':'project-production-default'};
}
export function requireProduction(intake){if(intake.requested_execution_mode!=='production')throw Error('Preview or missing intake execution policy cannot create a production run');}
export function checkedConfig(value={}){
 const c={...defaults,...value};
 if(c.repository!==null&&!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\.git)?$/.test(c.repository))throw Error('Configure one exact HTTPS GitHub repository; arbitrary hosts, credentials and discovery are not accepted.');
 if(typeof c.ref!=='string'||!c.ref||c.ref.startsWith('-')||/[\s\\]/.test(c.ref))throw Error('Invalid repository ref');
 if(!Number.isInteger(c.max_rounds)||c.max_rounds<1||c.max_rounds>10)throw Error('max_rounds must be 1..10');
 return c;
}
export async function prepare(projectRoot,original,{config={},git=spawnSync,requestedMode}={}){
 if(typeof original!=='string'||!original.trim())throw Error('Original instruction is required');
 const c=checkedConfig(config),id='ENTRY-'+randomUUID(),dir=path.join(projectRoot,'.small-lab-runs','smalllab-entry',id);await fs.mkdir(dir,{recursive:true});
 const source={status:'not-configured',repository:c.repository,ref:c.ref,commit:null,skill_root:path.join(projectRoot,'skills'),error:null};
 if(c.repository){
  const checkout=path.join(dir,'source');
  const result=git('git',['clone','--depth','1','--branch',c.ref,'--single-branch','--',c.repository,checkout],{encoding:'utf8',timeout:45000,windowsHide:true});
  if(result.status===0){const commit=git('git',['-C',checkout,'rev-parse','HEAD'],{encoding:'utf8',timeout:10000,windowsHide:true});if(commit.status===0){source.status='fetched';source.commit=commit.stdout.trim();source.skill_root=path.join(checkout,'skills');}else{source.status='failed';source.error='Git commit verification failed';}}
  else{source.status='failed';source.error=result.error?.message||'Configured repository fetch failed; check connection/access.';}
 }
 const registry=JSON.parse(await fs.readFile(path.join(projectRoot,'config','team-registry.json'),'utf8'));
 const intake={schema_version:'1.0',entry_id:id,tagged:isTagged(original)||['writing-pipeline','literature-pipeline'].includes(entryRoute(original)),entry_route:entryRoute(original),original_user_prompt:original,original_sha256:hash(original),...executionPolicy(original,requestedMode),created_at:new Date().toISOString(),source,max_rounds:c.max_rounds,registry_snapshot:registry,status:'awaiting-semantic-dispatch',execution_started:false,notes:['No worker has been launched. Repository code was not executed or copied over local skills.','A coordinator must read the source skill documents, resolve applicable local corrections, then produce a semantically complete dispatch plan.','If fetch fails, disclose local fallback; never claim current GitHub skills were loaded.']};
 await save(path.join(dir,'intake.json'),intake);await fs.writeFile(path.join(dir,'original.txt'),original,{flag:'wx'});return {dir,intake};
}
export async function attachPlan(entryDir,plan){
 const intake=JSON.parse(await fs.readFile(path.join(entryDir,'intake.json'),'utf8'));
 if(plan.original_user_prompt!==intake.original_user_prompt)throw Error('Plan must preserve the exact intake');
 const errors=validatePlan(plan);if(errors.length)throw Error(errors.join('\n'));
 const rendered=buildPreview(plan);await save(path.join(entryDir,'dispatch-plan.json'),rendered.plan);await fs.writeFile(path.join(entryDir,'dispatch-preview.md'),rendered.markdown,{flag:'wx'});
 return {status:'dispatch-ready',plan_file:path.join(entryDir,'dispatch-plan.json'),execution_started:false};
}
export async function createWritingBridge(projectRoot,entryDir,{source_paths=[],previewOnly=false}={}){
 if(previewOnly)throw Error('Preview never creates a production run');
 const intake=JSON.parse(await fs.readFile(path.join(entryDir,'intake.json'),'utf8'));requireProduction(intake);
 if(intake.entry_route==='writing-pipeline'||entryRoute(intake.original_user_prompt??'')==='writing-pipeline')throw Error('Use explicit Writing Pipeline, not the generic writing bridge');
 if(intake.entry_route==='literature-pipeline'||entryRoute(intake.original_user_prompt??'')==='literature-pipeline')throw Error('Use explicit Literature Pipeline, not the generic writing bridge');
 const plan=JSON.parse(await fs.readFile(path.join(entryDir,'dispatch-plan.json'),'utf8'));
 if(plan.tasks.some(t=>!['writing','literature'].includes(t.assigned_team_id)))throw Error('This adapter supports writing/literature only. Use real host specialist tools for other registered teams; no silent reassignment.');
 if(plan.tasks.some(t=>t.status==='NeedsClarification'||t.assigned_team_id===null)||plan.open_questions.length)throw Error('Resolve dispatch blockers before execution');
 const run=createRun(path.join(projectRoot,'.small-lab-runs','collaboration'),{title:plan.project_goal,original_user_prompt:plan.original_user_prompt,requirements:plan.requirements.filter(r=>!['superseded','deferred','context'].includes(r.disposition)),source_paths,max_rounds:intake.max_rounds,execution_mode:'codex-bridge'});
 await save(path.join(entryDir,'production-link.json'),{run_id:run.run_id,execution_started:false,dispatch_sha256:hash(JSON.stringify(plan)),instruction:'Use the collaboration CLI or real host agents; creation alone does not launch workers.'});return run;
}
