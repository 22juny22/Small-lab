import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,writeFile,readFile,readdir,rm} from 'node:fs/promises';import path from 'node:path';import os from 'node:os';
import {discover,resolveSelection,validateSettings} from '../shared/execution/connections.mjs';
import {claudeCompletion,claudeArgs,parseClaudeResult,extractRateLimits} from '../shared/execution/claude-completion.mjs';

// A stand-in for the `claude` CLI, run with Node like an npm install of Claude Code. No network, no real model.
const fake=`import fs from 'node:fs';const a=process.argv.slice(2);const mode=process.env.FAKE_CLAUDE_MODE||'ok';
if(a[0]==='--version'){console.log('2.1.400 (Claude Code)');process.exit(0);}
if(a[0]==='auth'&&a[1]==='status'){if(mode==='logged-out'){console.log(JSON.stringify({loggedIn:false,authMethod:'none'}));process.exit(1);}console.log(JSON.stringify({loggedIn:true,authMethod:'claude.ai'}));process.exit(0);}
let input='';process.stdin.on('data',d=>input+=d);process.stdin.on('end',()=>{fs.writeFileSync(process.env.FAKE_CLAUDE_LOG,JSON.stringify({args:a,cwd:process.cwd(),files:fs.readdirSync(process.cwd()),input}));
 if(mode==='error'){console.log(JSON.stringify({type:'result',subtype:'error_max_structured_output_retries',is_error:true,result:'schema not satisfied'}));process.exit(1);}
 console.log(JSON.stringify({type:'result',subtype:'success',is_error:false,result:'',structured_output:{answer:'synthetic'},session_id:'sess-1',num_turns:1,usage:{input_tokens:100,cache_read_input_tokens:20,cache_creation_input_tokens:0,output_tokens:30},modelUsage:{'claude-sonnet-test':{}}}));});`;
async function fixture(fn){const dir=await mkdtemp(path.join(os.tmpdir(),'small-lab-claude-'));const cli=path.join(dir,'cli.mjs');await writeFile(cli,fake);const log=path.join(dir,'log.json');const before={...process.env};process.env.FAKE_CLAUDE_LOG=log;try{await fn({dir,cli,log});}finally{for(const k of ['FAKE_CLAUDE_LOG','FAKE_CLAUDE_MODE'])if(before[k]===undefined)delete process.env[k];else process.env[k]=before[k];await rm(dir,{recursive:true,force:true});}}
const base={candidatePaths:[],cachePaths:[],planAccounts:async()=>({active:null,accounts:[]})};

test('logged-in Claude Code is discovered with model aliases, without calling a model',()=>fixture(async({dir,cli})=>{
 const r=await discover({...base,env:process.env,home:dir,claudeCandidates:[{executable:process.execPath,prefixArgs:[cli]}]});
 const c=r.environments.find(e=>e.id==='claude-code');assert.equal(c.available,true);assert.equal(c.auth_status,'claude.ai');assert.equal(c.execution_verified,false);
 assert.deepEqual(c.models.map(m=>m.id),['','haiku','sonnet','opus']);assert.deepEqual(c.prefix_args,[cli]);
}));
test('logged-out Claude Code stays unavailable and is never selected silently',()=>fixture(async({dir,cli})=>{
 process.env.FAKE_CLAUDE_MODE='logged-out';
 const r=await discover({...base,env:process.env,home:dir,claudeCandidates:[{executable:process.execPath,prefixArgs:[cli]}]});
 const c=r.environments.find(e=>e.id==='claude-code');assert.equal(c.available,false);assert.equal(c.status,'login-required');
 assert.throws(()=>resolveSelection({roles:{writer:{environment:'claude-code',model:'sonnet'}}},'writer',r),/로그인/);
}));
test('per-role Claude model and effort are checked against the alias list',()=>{
 const connections={environments:[{id:'claude-code',available:true,executable:'claude',models:[{id:''},{id:'haiku',reasoning_efforts:[]},{id:'sonnet',reasoning_efforts:[{id:'high'}]}]}]};
 assert.equal(resolveSelection({roles:{reviewer:{environment:'claude-code',model:'sonnet',reasoning_effort:'high'}}},'reviewer',connections).backend,'claude-code');
 assert.throws(()=>resolveSelection({roles:{reviewer:{environment:'claude-code',model:'haiku',reasoning_effort:'high'}}},'reviewer',connections),/Unsupported reasoning effort/);
 assert.equal(validateSettings({roles:{writer:{environment:'claude-code',model:'haiku'}}}).roles.writer.environment,'claude-code');
});
test('one Claude request runs isolated, denies tools, passes schema/model/effort and returns the shared response shape',()=>fixture(async({dir,cli,log})=>{
 const schema={type:'object',properties:{answer:{type:'string'}},required:['answer']};
 const r=await claudeCompletion({executable:process.execPath,prefixArgs:[cli],cwd:dir,role:'writer',instructions:'INSTR',prompt:'PROMPT',schema,model:'sonnet',reasoning_effort:'high'});
 assert.equal(r.status,'completed');assert.equal(r.id,'sess-1');assert.equal(r.model,'claude-sonnet-test');assert.deepEqual(JSON.parse(r.output[0].content[0].text),{answer:'synthetic'});
 assert.deepEqual(r.usage,{input_tokens:120,output_tokens:30,cached_input_tokens:20});assert.equal(r.execution.provider,'claude-code');
 const seen=JSON.parse(await readFile(log,'utf8'));const a=seen.args;
 assert(a.includes('-p'));assert.equal(a[a.indexOf('--output-format')+1],'stream-json');assert(a.includes('--verbose'));assert.deepEqual(JSON.parse(a[a.indexOf('--json-schema')+1]),schema);
 assert.equal(a[a.indexOf('--model')+1],'sonnet');assert.equal(a[a.indexOf('--effort')+1],'high');assert(a.includes('--no-session-persistence'));
 assert.match(a[a.indexOf('--disallowedTools')+1],/Bash/);assert.match(a[a.indexOf('--disallowedTools')+1],/Edit/);assert.equal(a[a.indexOf('--permission-mode')+1],'dontAsk');
 assert.deepEqual(seen.files,[]);assert(seen.input.includes('INSTR')&&seen.input.includes('PROMPT'));
 const receipt=JSON.parse(await readFile(path.join(r.execution.job_directory,'receipt.json'),'utf8'));assert.equal(receipt.provider,'claude-code');assert.equal(receipt.session_id,'sess-1');
}));
test('a failed structured result is an error, never a completed response',()=>fixture(async({dir,cli})=>{
 process.env.FAKE_CLAUDE_MODE='error';
 await assert.rejects(claudeCompletion({executable:process.execPath,prefixArgs:[cli],cwd:dir,role:'writer',instructions:'I',prompt:'P',schema:{type:'object'}}),/JSON 형식/);
 assert.throws(()=>parseClaudeResult('{"type":"result","subtype":"success","is_error":false,"result":"text only"}'),/structured_output/);
}));
test('default model and effort are not forced on the CLI',()=>{const a=claudeArgs({schema:{type:'object'}});assert(!a.includes('--model'));assert(!a.includes('--effort'));});

test('rate limit windows are read from stream-json events',()=>{const out=['{"type":"system","subtype":"init"}','{"type":"rate_limit_event","rate_limit_info":{"status":"allowed","rateLimitType":"five_hour","unifiedWindows":{"five_hour":{"utilization":0.09,"resetsAt":1790578200},"seven_day":{"utilization":0.15,"resetsAt":1791036000}}}}','{"type":"result","subtype":"success","is_error":false,"structured_output":{"a":1}}'].join('\n');const l=extractRateLimits(out);assert.equal(l.five_hour.utilization,0.09);assert.equal(l.seven_day.resets_at,1791036000);assert.equal(extractRateLimits('{"type":"result"}'),null);const w=extractRateLimits('{"type":"rate_limit_event","rate_limit_info":{"status":"allowed_warning","rateLimitType":"seven_day","utilization":0.85,"resetsAt":5}}');assert.equal(w.seven_day.utilization,0.85);assert.equal(w.five_hour,null);});
test('a long call keeps running while output streams; only silence triggers the stop',async()=>{const {EventEmitter}=await import('node:events');const {PassThrough}=await import('node:stream');const os=await import('node:os');const fsm=await import('node:fs');const pathm=await import('node:path');
 const fake=()=>{const c=new EventEmitter();c.stdout=new PassThrough();c.stderr=new PassThrough();c.stdin=new PassThrough();c.kill=()=>{c.killed=true;};let n=0;const t=setInterval(()=>{c.stdout.write('{"type":"stream_event","event":{"delta":"x"}}\n');if(++n===6){clearInterval(t);c.stdout.write('{"type":"result","subtype":"success","is_error":false,"structured_output":{"ok":true},"result":"","usage":{"input_tokens":1,"output_tokens":1}}\n');c.stdout.end();setTimeout(()=>c.emit('close',0),5);}},20);return c;};
 const cwd=fsm.mkdtempSync(pathm.join(os.tmpdir(),'cc-'));const r=await claudeCompletion({executable:'claude',cwd,role:'presenter',instructions:'',prompt:'',schema:{type:'object'},idleMs:60,spawnImpl:fake});assert.ok(r);
 const silent=()=>{const c=new EventEmitter();c.stdout=new PassThrough();c.stderr=new PassThrough();c.stdin=new PassThrough();c.kill=()=>{setTimeout(()=>c.emit('close',null),1);};return c;};
 await assert.rejects(claudeCompletion({executable:'claude',cwd,role:'presenter',instructions:'',prompt:'',schema:{type:'object'},idleMs:50,spawnImpl:silent}),/아무 응답도/);});
