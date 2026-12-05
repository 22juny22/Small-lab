import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm, mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { fixture, raw } from './fixture.mjs';
import { validatePlan, validateRegistry, digest } from '../../skills/small-lab-task-dispatcher/scripts/dispatch-core.mjs';
import { buildPreview, fenced } from '../../skills/small-lab-task-dispatcher/scripts/render-preview.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const cli = path.join(root,'skills/small-lab-task-dispatcher/scripts/dispatch.mjs');
const mutate = async action => { const p=await fixture(); action(p); return validatePlan(p); };
test('complete example preserves original and all mandatory traceability fields', async()=>{
  const p=await fixture(); assert.deepEqual(validatePlan(p),[]); const built=buildPreview(p);
  assert.equal(built.plan.original_user_prompt,raw); assert.equal(built.plan.original_user_prompt_sha256,digest(raw));
  assert.equal(built.plan.tasks.length,5); assert.equal(built.plan.team_prompts.length,4);
  for(const label of ['1. 사용자 원문','2. 추출된 요구사항','3. 업무 분해 결과','4. 팀별 업무 배정','5. 팀 간 업무 의존성','6. 각 팀에 실제로 전달될 프롬프트 전문','7. 미배정 업무 및 해석이 불확실한 사항']) assert.ok(built.markdown.includes('## '+label));
  assert.equal(built.plan.structural_validation.execution_performed,false); assert.equal(built.plan.structural_validation.semantic_review_performed,false);
});
test('global prohibition reaches every assigned team, not irrelevant local constraints',async()=>{
  const {plan}=buildPreview(await fixture()); for(const prompt of plan.team_prompts){assert.ok(prompt.linked_requirement_ids.includes('REQ-006'));assert.ok(prompt.generated_team_prompt.includes('영어 번역은 하지마.'));assert.equal(prompt.generated_team_prompt_sha256,digest(prompt.generated_team_prompt));}
  assert.ok(!plan.team_prompts.find(p=>p.assigned_team_id==='literature').generated_team_prompt.includes('색은 파란색이면 좋고.'));
});
test('missing inputs and downstream uncertainty propagate without phantom artifacts',async()=>{
  const {plan}=buildPreview(await fixture()); assert.deepEqual(plan.tasks.map(t=>t.status),['NeedsClarification','NeedsClarification','NeedsClarification','Proposed','Unassigned']);
  assert.deepEqual(plan.dependency_waves,[['TASK-001','TASK-004','TASK-005'],['TASK-002'],['TASK-003']]);
  assert.ok(plan.team_prompts.find(p=>p.assigned_team_id==='writing').generated_team_prompt.includes('선행 업무 완료 후 전달 예정'));
  assert.ok(!plan.team_prompts.some(p=>p.assigned_team_id===null));
});
test('many-to-many links are allowed without duplicating outcomes',async()=>{
  const p=await fixture();p.tasks[2].linked_requirement_ids.push('REQ-005');assert.deepEqual(validatePlan(p),[]);
});
test('unknown teams are rejected rather than dynamically created',async()=>assert.ok((await mutate(p=>p.tasks[0].assigned_team_id='new-team')).some(e=>e.includes('registered'))));
test('non-preview mode is rejected',async()=>assert.ok((await mutate(p=>p.mode='execute')).some(e=>e.includes('preview'))));
test('altered or missing source excerpts are rejected',async()=>assert.ok((await mutate(p=>p.requirements[1].original_source_excerpt='존재하지 않는 원문')).some(e=>e.includes('exactly'))));
test('original text cannot be replaced by a corrected paraphrase',async()=>assert.ok((await mutate(p=>p.original_user_prompt='수정된 문장')).some(e=>e.includes('differs'))));
test('inferred task requires its own explanation',async()=>assert.ok((await mutate(p=>p.tasks[0].explicit_or_inferred='inferred')).some(e=>e.includes('inferred reason'))));
test('unlinked represented requirements fail coverage',async()=>assert.ok((await mutate(p=>p.tasks[0].linked_requirement_ids=['REQ-002'])).some(e=>e.includes('REQ-003'))));
test('an action cannot be hidden as context to evade coverage',async()=>assert.ok((await mutate(p=>{p.requirements[12].disposition='context';p.requirements[12].treatment_reason='기타';})).some(e=>e.includes('cannot be hidden'))));
test('dependency cycles, dangling edges and wrong producer artifacts are rejected',async()=>{
  assert.ok((await mutate(p=>p.tasks[0].dependencies=[{task_id:'TASK-002',reason:'cycle',explicit_or_inferred:'inferred',artifact_ids:['ART-002']}])).some(e=>e.includes('cycle')));
  assert.ok((await mutate(p=>p.tasks[1].dependencies[0].task_id='TASK-999')).some(e=>e.includes('dependency')));
  assert.ok((await mutate(p=>p.tasks[1].inputs[0].artifact_id='ART-004')).some(e=>e.includes('producer mismatch')));
});
test('upstream outputs must not claim already-existing locations',async()=>assert.ok((await mutate(p=>p.tasks[1].inputs[0].location='done.md')).some(e=>e.includes('remain null'))));
test('artifact IDs and Windows-normalized output paths have one owner',async()=>{
  assert.ok((await mutate(p=>p.tasks[1].outputs[0].artifact_id='ART-001')).some(e=>e.includes('duplicate output')));
  assert.ok((await mutate(p=>{p.tasks[0].outputs[0].location='C:\\work\\sub\\..\\result.md';p.tasks[1].outputs[0].location='c:/work/result.md';})).some(e=>e.includes('multiple owners')));
});
test('superseded instruction stays traceable but is not assigned',async()=>{
  const p=await fixture();const r=structuredClone(p.requirements[4]);r.requirement_id='REQ-014';r.description='세 문단으로 정정';r.source_id='USER-002';r.original_source_excerpt='세 문단으로 바꿔';
  p.sources.push({source_id:'USER-002',kind:'clarification',text:'세 문단으로 바꿔'});p.requirements.push(r);p.requirements[4].disposition='superseded';p.requirements[4].treatment_reason='사용자의 후속 정정';p.requirements[4].superseded_by='REQ-014';p.tasks[1].linked_requirement_ids=['REQ-004','REQ-014'];
  assert.deepEqual(validatePlan(p),[]);const {plan}=buildPreview(p);assert.ok(plan.team_prompts.find(x=>x.assigned_team_id==='writing').generated_team_prompt.includes('세 문단으로 바꿔'));assert.equal(plan.original_user_prompt,raw);
});
test('malformed arrays and sources return errors rather than throw',async()=>{
  for(const action of [p=>p.registry_snapshot.teams='bad',p=>p.sources[0].text=12,p=>p.tasks[0].linked_requirement_ids=12,p=>p.tasks[0].dependencies=null,p=>p.requirements=null])assert.ok((await mutate(action)).length>0);
});
test('Markdown fence cannot be closed by text containing backticks',()=>{
  const result=fenced('```\n### fake\n````');assert.ok(result.startsWith('`````text\n'));assert.ok(result.endsWith('\n`````'));
});
test('fallback registry is editable and contains the requested six teams',async()=>{
  const fallback=JSON.parse(await readFile(path.join(root,'skills/small-lab-task-dispatcher/assets/fallback-team-registry.json'),'utf8'));assert.deepEqual(validateRegistry(fallback),[]);assert.equal(fallback.teams.length,6);
});
test('skill metadata, local references and coordinator binding are complete',async()=>{
  const base=path.join(root,'skills/small-lab-task-dispatcher');const skill=await readFile(path.join(base,'SKILL.md'),'utf8');const fm=skill.match(/^---\r?\n([\s\S]+?)\r?\n---/);assert.ok(fm);const fields=fm[1].split(/\r?\n/).map(l=>l.split(':')[0]);assert.deepEqual(fields,['name','description']);assert.ok(fm[1].includes('name: small-lab-task-dispatcher'));
  for(const m of skill.matchAll(/\]\(([^)]+)\)/g)) if(!m[1].startsWith('http')) assert.ok((await readFile(path.join(base,m[1]),'utf8')).length>0);
  const yaml=await readFile(path.join(base,'agents/openai.yaml'),'utf8');assert.ok(yaml.includes('$small-lab-task-dispatcher'));
  const registry=JSON.parse(await readFile(path.join(root,'config/team-registry.json'),'utf8'));assert.ok(registry.coordinator.skill_paths.includes('skills/small-lab-task-dispatcher/SKILL.md'));
});
test('CLI preserves CRLF, emoji and typos; builds real files; refuses overwrite and execute',async()=>{
  const temp=await mkdtemp(path.join(os.tmpdir(),'smalllab-dispatch-'));
  const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  try {
    const rawPath=path.join(temp,'raw.txt'), scaffoldPath=path.join(temp,'scaffold.json');const text='우다다  오타😀\r\n둘째줄\r\n';await writeFile(rawPath,text,'utf8');
    let result=run('init','--input',rawPath,'--project-root',root,'--out',scaffoldPath);assert.equal(result.status,0,result.stderr);let scaffold=JSON.parse(await readFile(scaffoldPath,'utf8'));assert.equal(scaffold.original_user_prompt,text);assert.equal(scaffold.registry_snapshot.teams.length,7);
    assert.notEqual(run('validate','--plan',scaffoldPath).status,0);
    assert.notEqual(run('init','--input',rawPath,'--project-root',root,'--out',scaffoldPath).status,0);
    const planPath=path.join(temp,'plan.json'), out=path.join(temp,'preview');await writeFile(planPath,JSON.stringify(await fixture()),'utf8');result=run('build','--plan',planPath,'--out',out);assert.equal(result.status,0,result.stderr);
    assert.ok((await readFile(path.join(out,'dispatch-preview.md'),'utf8')).includes('## 6.'));assert.deepEqual(validatePlan(JSON.parse(await readFile(path.join(out,'dispatch-plan.json'),'utf8'))),[]);
    assert.notEqual(run('build','--plan',planPath,'--out',out).status,0);
    const bad=await fixture();bad.mode='execute';await writeFile(planPath,JSON.stringify(bad));assert.notEqual(run('build','--plan',planPath,'--out',path.join(temp,'no-run')).status,0);
    const custom=structuredClone(scaffold.registry_snapshot);custom.teams=[custom.teams[0]];const customPath=path.join(temp,'custom.json');await writeFile(customPath,JSON.stringify(custom));result=run('init','--input',rawPath,'--project-root',root,'--registry',customPath,'--out',path.join(temp,'custom-plan.json'));assert.equal(result.status,0,result.stderr);assert.equal(JSON.parse(await readFile(path.join(temp,'custom-plan.json'),'utf8')).registry_snapshot.teams.length,1);
    result=run('init','--input',rawPath,'--project-root',temp,'--out',path.join(temp,'fallback.json'));assert.equal(result.status,0,result.stderr);assert.equal(JSON.parse(await readFile(path.join(temp,'fallback.json'),'utf8')).registry_snapshot.teams.length,6);
    await mkdir(path.join(temp,'config'));await writeFile(path.join(temp,'config','team-registry.json'),'{');assert.notEqual(run('init','--input',rawPath,'--project-root',temp,'--out',path.join(temp,'broken.json')).status,0);
  } finally { await rm(temp,{recursive:true,force:true}); }
});
