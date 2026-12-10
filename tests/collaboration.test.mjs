import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRun,readRun,addTask,startTask,completeTask,submitReview,failTask} from '../shared/collaboration/engine.mjs';

// These identities are synthetic, test-only fixtures, never evidence of live agents.
const AUTHOR='test-only-author', REVIEWER='test-only-independent-reviewer';
function fixture(t,max_rounds=3){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'collaboration-test-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const run=createRun(root,{original_user_prompt:'Produce a sourced answer and verify every requirement.',requirements:[{requirement_id:'R1',text:'Answer the question'},{requirement_id:'R2',text:'Cite evidence'}],max_rounds});
  return {root,id:run.run_id};
}
function task(f,role,agent_id,dependencies=[]){
  const task=addTask(f.root,f.id,{role,prompt:`Standalone test-only ${role} task`,dependencies});
  startTask(f.root,f.id,task.task_id,{agent_id,provider:'test-only'});
  return task;
}
function draft(f,content='First immutable answer with evidence.'){
  const writer=task(f,'writer',AUTHOR);
  return completeTask(f.root,f.id,writer.task_id,{agent_id:AUTHOR,content});
}
function reviewInput(a,extra={}){return {reviewer_agent_id:REVIEWER,reviewed_artifact_id:a.artifact_id,verdict:'pass',issues:[],coverage:['R1','R2'].map(requirement_id=>({requirement_id,status:'satisfied',evidence_excerpt:'Evidence in answer'})),...extra};}
function issue(severity){return {issue_id:'test-only-issue',severity,owner_role:'writer',description:'Needs correction',status:'open'};}

test('review covers every original requirement exactly once',t=>{
  const f=fixture(t),a=draft(f),r=task(f,'reviewer',REVIEWER);
  for(const ids of [['R1'],['R1','R1'],['R1','R3'],['R1','R2','R2']]){
    assert.throws(()=>submitReview(f.root,f.id,r.task_id,reviewInput(a,{coverage:ids.map(requirement_id=>({requirement_id,status:'satisfied',evidence_excerpt:''}))})),/exactly once/);
    assert.equal(readRun(f.root,f.id).reviews.length,0);
  }
  submitReview(f.root,f.id,r.task_id,reviewInput(a));
  assert.equal(readRun(f.root,f.id).status,'completed');
});

test('author cannot review their own artifact',t=>{
  const f=fixture(t),a=draft(f),r=task(f,'reviewer',AUTHOR);
  assert.throws(()=>submitReview(f.root,f.id,r.task_id,reviewInput(a,{reviewer_agent_id:AUTHOR})),/Author cannot/);
  assert.equal(readRun(f.root,f.id).reviews.length,0);
});

test('completion requires the working task owner and cannot happen twice',t=>{
  const f=fixture(t),w=task(f,'writer',AUTHOR);
  assert.throws(()=>completeTask(f.root,f.id,w.task_id,{agent_id:REVIEWER,content:'Impersonated answer'}),/Wrong task owner/);
  assert.equal(readRun(f.root,f.id).artifacts.length,0);
  completeTask(f.root,f.id,w.task_id,{agent_id:AUTHOR,content:'Owned answer'});
  assert.throws(()=>completeTask(f.root,f.id,w.task_id,{agent_id:AUTHOR,content:'Replacement'}),/Wrong task owner/);
  assert.equal(readRun(f.root,f.id).artifacts.length,1);
});

test('unmet dependencies prevent a task from starting',t=>{
  const f=fixture(t),w=addTask(f.root,f.id,{role:'writer',prompt:'Write independently'});
  const r=addTask(f.root,f.id,{role:'reviewer',prompt:'Review independently',dependencies:[w.task_id]});
  assert.throws(()=>startTask(f.root,f.id,r.task_id,{agent_id:REVIEWER}),/Upstream tasks incomplete/);
  startTask(f.root,f.id,w.task_id,{agent_id:AUTHOR});
  completeTask(f.root,f.id,w.task_id,{agent_id:AUTHOR,content:'Answer'});
  startTask(f.root,f.id,r.task_id,{agent_id:REVIEWER});
  assert.equal(readRun(f.root,f.id).tasks.find(x=>x.task_id===r.task_id).status,'working');
});

test('stale artifact reviews are rejected and saved artifacts remain immutable',t=>{
  const f=fixture(t),first=draft(f),second=draft(f,'Second answer with corrected evidence.'),r=task(f,'reviewer',REVIEWER);
  assert.throws(()=>submitReview(f.root,f.id,r.task_id,reviewInput(first)),/Stale artifact/);
  const stored=readRun(f.root,f.id).artifacts.find(x=>x.artifact_id===first.artifact_id);
  assert.deepEqual(stored,first);
  assert.equal(fs.readFileSync(path.join(f.root,f.id,first.artifact_id+'.txt'),'utf8'),first.content);
  assert.equal(first.sha256,createHash('sha256').update(first.content).digest('hex'));
  submitReview(f.root,f.id,r.task_id,reviewInput(second));
  assert.equal(readRun(f.root,f.id).reviews[0].reviewed_sha256,second.sha256);
});

test('pass is blocked by Critical, Major, missing and unresolved coverage',t=>{
  const f=fixture(t),a=draft(f),r=task(f,'reviewer',REVIEWER);
  for(const severity of ['Critical','Major'])assert.throws(()=>submitReview(f.root,f.id,r.task_id,reviewInput(a,{issues:[issue(severity)]})),/Cannot pass/);
  for(const status of ['missing','unresolved']){
    const input=reviewInput(a);input.coverage[0].status=status;
    assert.throws(()=>submitReview(f.root,f.id,r.task_id,input),/Cannot pass/);
  }
  assert.equal(readRun(f.root,f.id).round,0);
});

test('revision creates a new artifact then a separate reviewer verifies it',t=>{
  const f=fixture(t),first=draft(f),r1=task(f,'reviewer',REVIEWER);
  submitReview(f.root,f.id,r1.task_id,reviewInput(first,{verdict:'revise',issues:[issue('Major')]}));
  assert.equal(readRun(f.root,f.id).status,'revision_required');
  const second=draft(f,'Revised answer addressing the major issue.');
  assert.notEqual(first.artifact_id,second.artifact_id);
  assert.equal(second.round,1);
  const r2=task(f,'reviewer',REVIEWER);
  submitReview(f.root,f.id,r2.task_id,reviewInput(second));
  const final=readRun(f.root,f.id);
  assert.equal(final.status,'completed');assert.equal(final.round,2);
  assert.equal(final.reviews.length,2);assert.equal(final.artifacts.length,2);
  assert.notEqual(second.agent_id,final.reviews[1].reviewer_agent_id);
});

test('max rounds stops unresolved work without claiming completion',t=>{
  const f=fixture(t,1),a=draft(f),r=task(f,'reviewer',REVIEWER);
  submitReview(f.root,f.id,r.task_id,reviewInput(a,{verdict:'revise',issues:[issue('Critical')]}));
  assert.equal(readRun(f.root,f.id).status,'blocked');
  assert.throws(()=>addTask(f.root,f.id,{role:'writer',prompt:'Continue past limit'}),/terminal/);
});

test('failed tasks fail the run and prevent new work',t=>{
  const f=fixture(t),w=task(f,'writer',AUTHOR);
  failTask(f.root,f.id,w.task_id,'test-only worker failure');
  const run=readRun(f.root,f.id);
  assert.equal(run.status,'failed');assert.equal(run.tasks[0].status,'failed');
  assert.equal(run.artifacts.length,0);
  assert.throws(()=>addTask(f.root,f.id,{role:'writer',prompt:'New work'}),/terminal/);
});

test('a concurrent reviewer cannot turn a failed run into success',t=>{
  const f=fixture(t),a=draft(f),r=task(f,'reviewer',REVIEWER);
  const other=task(f,'references','test-only-reference-worker');
  failTask(f.root,f.id,other.task_id,'test-only concurrent failure');
  assert.throws(()=>submitReview(f.root,f.id,r.task_id,reviewInput(a)),/terminal/i);
  assert.equal(readRun(f.root,f.id).status,'failed');
});

test('arbitrary and traversal run IDs cannot escape the run root',t=>{
  const f=fixture(t);
  for(const id of ['../escape','RUN-../escape','RUN-..\\escape','C:\\escape','arbitrary','RUN-deadbeef/../../escape']){
    assert.throws(()=>readRun(f.root,id),/Invalid run ID/);
    assert.throws(()=>addTask(f.root,id,{role:'writer',prompt:'Invalid target'}),/Invalid run ID/);
  }
  assert.deepEqual(fs.readdirSync(f.root).sort(),['current.json',f.id].sort());
});
