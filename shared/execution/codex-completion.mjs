import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';import {randomUUID} from 'node:crypto';
export async function codexCompletion({executable,cwd,role,instructions,prompt,schema,model='',reasoning_effort='',timeoutMs=180000,onEvent=()=>{},signal=null}){
 if(signal?.aborted)throw Error('작업이 취소되었습니다.');
 if(!executable)throw Error('Codex 실행 파일이 연결되지 않았습니다.');
 const job=path.join(cwd,'cli-jobs',randomUUID());await mkdir(job,{recursive:true});const schemaFile=path.join(job,'response.schema.json'),outputFile=path.join(job,'output.json');await writeFile(schemaFile,JSON.stringify(schema));
 const args=['--no-daemon','exec','--ephemeral','--skip-git-repo-check','--json','--color','never','--sandbox','read-only','-C',cwd,'--output-schema',schemaFile,'--output-last-message',outputFile];if(model)args.push('--model',model);if(reasoning_effort)args.push('-c','model_reasoning_effort='+JSON.stringify(reasoning_effort));args.push('-');
 const events=[];let stderr='',tail='',threadId=null,usage=null,actualModel=model||null;
 await new Promise((resolve,reject)=>{const child=spawn(executable,args,{cwd,windowsHide:true,shell:false,stdio:['pipe','pipe','pipe']});let ended=false;const finish=err=>{if(ended)return;ended=true;clearTimeout(timer);err?reject(err):resolve();};const timer=setTimeout(()=>{child.kill();finish(Error('Codex 응답 제한시간 초과. 실제 실행 기록을 확인하세요.'));},timeoutMs);
 const onAbort=()=>{try{child.kill();}catch{}finish(Error('작업이 취소되었습니다.'));};if(signal)signal.addEventListener('abort',onAbort,{once:true});child.on('close',()=>{if(signal)signal.removeEventListener('abort',onAbort);});
 child.on('error',finish);child.stderr.on('data',b=>{stderr=(stderr+b.toString()).slice(-12000);});
 const line=text=>{try{const e=JSON.parse(text);events.push(e);if(e.type==='thread.started')threadId=e.thread_id;if(e.type==='turn.completed')usage=e.usage;if(e.model)actualModel=e.model;try{onEvent({type:e.type,thread_id:threadId});}catch{}}catch{}};
 child.stdout.on('data',b=>{tail+=b.toString();let i;while((i=tail.indexOf('\n'))>=0){line(tail.slice(0,i));tail=tail.slice(i+1);}if(tail.length>4000000){child.kill();finish(Error('Codex 출력 크기 제한을 초과했습니다.'));}});
 child.on('close',code=>{if(tail.trim())line(tail);finish(code===0?null:Error('Codex 실행 실패 ('+code+'): '+stderr.slice(-2500)));});
 child.stdin.on('error',()=>{});child.stdin.end(instructions+'\n\nYou are the single assigned '+role+' worker for this request. Do not start additional agents or edit files. Emit only the requested final JSON.\n\n'+prompt);
 });
 let text;try{text=await readFile(outputFile,'utf8');JSON.parse(text);}catch{throw Error('Codex가 유효한 완료 결과를 저장하지 않았습니다.');}
 await writeFile(path.join(job,'receipt.json'),JSON.stringify({provider:'codex-cli',thread_id:threadId,selected_model:model||null,reasoning_effort:reasoning_effort||null,actual_model:actualModel,usage,events:events.map(e=>({type:e.type,thread_id:e.thread_id||null})),completed_at:new Date().toISOString()},null,2));
 return {id:threadId||'CODEX-'+path.basename(job),status:'completed',model:actualModel,usage:usage&&Number.isInteger(usage.input_tokens)&&Number.isInteger(usage.output_tokens)?usage:undefined,output:[{content:[{type:'output_text',text}]}],execution:{provider:'codex-cli',thread_id:threadId,selected_model:model||null,job_directory:job}};
}
