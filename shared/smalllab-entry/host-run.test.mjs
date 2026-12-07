import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';
import {createHostRun,recordHostOutput,recordMeeting} from './host-run.mjs';
test('actual output, independent meeting and revised output are required; round limit blocks',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'smalllab-host-'));
 try{
 await fs.writeFile(path.join(root,'intake.json'),JSON.stringify({max_rounds:2,requested_execution_mode:'production'}));
 await fs.writeFile(path.join(root,'dispatch-plan.json'),JSON.stringify({requirements:[{requirement_id:'R1',disposition:'represented'}],tasks:[{task_id:'T1',assigned_team_id:'presentation'}],open_questions:[]}));
 const dir=await createHostRun(root),out=path.join(root,'deck.txt');await fs.writeFile(out,'First output');
 const review={reviewer_agent_id:'reviewer-real',review_tool_call_id:'review-call',verdict:'revise',coverage:[{requirement_id:'R1',status:'missing',evidence:'First output omits requested content'}],issues:[{owner_task_id:'T1',description:'Add missing content',status:'open'}],summary:'Compare original requirement with output'};
 await assert.rejects(()=>recordMeeting(dir,review),/actual output/);
 await recordHostOutput(dir,{task_id:'T1',agent_id:'author-real',worker_tool_call_id:'author-call',source_file:out});
 await assert.rejects(()=>recordMeeting(dir,{...review,reviewer_agent_id:'author-real'}),/independent/);
 await recordMeeting(dir,review);
 await assert.rejects(()=>recordMeeting(dir,{...review,verdict:'pass',coverage:[{requirement_id:'R1',status:'satisfied',evidence:'No revision'}],issues:[]}),/new output/);
 await fs.writeFile(out,'Revised output');await recordHostOutput(dir,{task_id:'T1',agent_id:'author-real',worker_tool_call_id:'revision-call',source_file:out});
 const last=await recordMeeting(dir,review);assert.equal(last.verdict,'blocked');
 await assert.rejects(()=>recordHostOutput(dir,{task_id:'T1',agent_id:'author-real',worker_tool_call_id:'too-late',source_file:out}),/terminal/);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
