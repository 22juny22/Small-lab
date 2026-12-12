import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';import {randomUUID} from 'node:crypto';

// One isolated Claude Code request (`claude -p`) for a single Small Lab role.
// Runs in an empty job directory, with file-changing and network tools denied, and returns the
// same response shape as the Codex and ChatGPT adapters. Uses the user's existing Claude Code login.
export const deniedTools='Bash,Edit,Write,NotebookEdit,WebFetch,WebSearch,Task,Agent';
// 문헌팀(Paper Searcher=references, Paper Reader=reader)만 웹 검색·열람을 쓸 수 있다. 파일 수정·명령 실행은 모두 계속 막는다.
export const webToolsByRole={references:['WebSearch','WebFetch'],reader:['WebFetch']};
export function claudeArgs({prefixArgs=[],schema,model='',reasoning_effort='',role=''}){
 const web=webToolsByRole[role]||[];const denied=deniedTools.split(',').filter(t=>!web.includes(t)).join(',');
 const args=[...prefixArgs,'-p','--output-format','stream-json','--verbose','--include-partial-messages','--json-schema',JSON.stringify(schema),'--no-session-persistence','--permission-mode','dontAsk','--disallowedTools',denied];
 if(web.length)args.push('--allowedTools',web.join(','));
 if(model)args.push('--model',model);if(reasoning_effort)args.push('--effort',reasoning_effort);return args;
}
export function parseClaudeResult(stdout){
 let result=null;
 for(const line of String(stdout).split(/\r?\n/).reverse()){const t=line.trim();if(!t)continue;try{const v=JSON.parse(t);if(v&&v.type==='result'){result=v;break;}}catch{}}
 if(!result){try{const v=JSON.parse(String(stdout));if(v&&v.type==='result')result=v;}catch{}}
 if(!result)throw Error('Claude Code가 결과 메시지를 반환하지 않았습니다.');
 if(result.is_error||result.subtype!=='success'){const why=result.subtype==='error_max_structured_output_retries'?'요청한 JSON 형식을 만들지 못했습니다.':(result.result||result.subtype||'알 수 없는 오류');throw Error('Claude Code 실행 실패: '+String(why).slice(0,1500));}
 if(result.structured_output===undefined||result.structured_output===null)throw Error('Claude Code가 구조화된 결과(structured_output)를 저장하지 않았습니다.');
 return result;
}
// Claude 구독의 5시간·주간 사용량(0~1). stream-json의 rate_limit_event에 담겨 오며, 없으면 null.
export function extractRateLimits(stdout){let latest=null;for(const line of String(stdout).split(/\r?\n/)){const t=line.trim();if(!t.startsWith('{'))continue;try{const v=JSON.parse(t);if(v&&v.type==='rate_limit_event'&&v.rate_limit_info)latest=v.rate_limit_info;}catch{}}
 if(!latest)return null;const w=latest.unifiedWindows||{};const pick=k=>w[k]&&typeof w[k].utilization==='number'?{utilization:w[k].utilization,resets_at:w[k].resetsAt??null}:null;
 const out={status:latest.status||null,five_hour:pick('five_hour'),seven_day:pick('seven_day'),updated_at:new Date().toISOString()};
 if(!out.five_hour&&latest.rateLimitType==='five_hour'&&typeof latest.utilization==='number')out.five_hour={utilization:latest.utilization,resets_at:latest.resetsAt??null};
 if(!out.seven_day&&latest.rateLimitType==='seven_day'&&typeof latest.utilization==='number')out.seven_day={utilization:latest.utilization,resets_at:latest.resetsAt??null};
 return out;}
export async function claudeCompletion({executable,prefixArgs=[],cwd,role,instructions,prompt,schema,model='',reasoning_effort='',timeoutMs=60*60*1000,idleMs=0,onEvent=()=>{},spawnImpl=spawn,limitsFile=null,signal=null}){
 if(signal?.aborted)throw Error('작업이 취소되었습니다.');
 if(!executable)throw Error('Claude Code 실행 파일이 연결되지 않았습니다.');
 const job=path.join(cwd,'claude-jobs',randomUUID());await mkdir(job,{recursive:true});
 const args=claudeArgs({prefixArgs,schema,model,reasoning_effort,role});let stdout='',stderr='';
 await new Promise((resolve,reject)=>{const child=spawnImpl(executable,args,{cwd:job,windowsHide:true,shell:false,stdio:['pipe','pipe','pipe']});let ended=false,idle=null;const finish=err=>{if(ended)return;ended=true;clearTimeout(timer);clearTimeout(idle);err?reject(err):resolve();};
  // 예전에는 호출마다 5분 고정 제한이 있어, 긴 PPT 설계표처럼 출력이 많은 작업은 정상 진행 중에도 끊겼다.
  // 이제는 전체 상한(timeoutMs, 60분)에만 걸린다. idleMs(무응답 감지)는 기본으로 꺼져 있고, 호출하는 쪽이 원할 때만 켠다.
  const timer=setTimeout(()=>{child.kill();finish(Error('Claude Code 전체 실행 시간 상한('+Math.round(timeoutMs/60000)+'분)을 넘었습니다. 실제 실행 기록을 확인하세요.'));},timeoutMs);
  const touch=()=>{clearTimeout(idle);if(!idleMs)return;idle=setTimeout(()=>{child.kill();finish(Error('Claude Code가 '+Math.round(idleMs/60000)+'분 동안 아무 응답도 보내지 않아 중단했습니다. 사용 한도나 네트워크를 확인하세요.'));},idleMs);};touch();
  const finishBase=finish;
  const onAbort=()=>{try{child.kill();}catch{}finish(Error('작업이 취소되었습니다.'));};if(signal)signal.addEventListener('abort',onAbort,{once:true});child.on('close',()=>{if(signal)signal.removeEventListener('abort',onAbort);});child.on('error',e=>{clearTimeout(idle);finishBase(e);});child.stderr.on('data',b=>{touch();stderr=(stderr+b.toString()).slice(-12000);});
  let pending='';child.stdout.on('data',b=>{touch();pending+=b.toString();const lines=pending.split('\n');pending=lines.pop();for(const line of lines){if(line.includes('"type":"stream_event"'))continue;stdout+=line+'\n';}if(stdout.length>8000000){child.kill();finish(Error('Claude Code 출력 크기 제한을 초과했습니다.'));}});
  child.on('close',code=>{clearTimeout(idle);if(pending&&!pending.includes('"type":"stream_event"'))stdout+=pending;pending='';if(code===0||stdout.includes('"type":"result"'))finish(null);else finish(Error('Claude Code 실행 실패 ('+code+'): '+stderr.slice(-2500)));});
  child.stdin.on('error',()=>{});try{onEvent({type:'claude.started'});}catch{}
  child.stdin.end(instructions+'\n\nYou are the single assigned '+role+' worker for this request. Do not start additional agents, run commands or edit files. Return only the requested structured result.\n\n'+prompt);
 });
 const r=parseClaudeResult(stdout);
 if(limitsFile){const limits=extractRateLimits(stdout);if(limits){try{await mkdir(path.dirname(limitsFile),{recursive:true});await writeFile(limitsFile,JSON.stringify(limits,null,2));}catch{}}}
 const actualModel=r.modelUsage&&typeof r.modelUsage==='object'?Object.keys(r.modelUsage)[0]||model||null:model||null;
 const u=r.usage||{};const usage=Number.isInteger(u.input_tokens)&&Number.isInteger(u.output_tokens)?{input_tokens:u.input_tokens+(u.cache_read_input_tokens||0)+(u.cache_creation_input_tokens||0),output_tokens:u.output_tokens,cached_input_tokens:u.cache_read_input_tokens||0}:undefined;
 await writeFile(path.join(job,'receipt.json'),JSON.stringify({provider:'claude-code',session_id:r.session_id||null,selected_model:model||null,reasoning_effort:reasoning_effort||null,actual_model:actualModel,usage:r.usage||null,num_turns:r.num_turns??null,duration_ms:r.duration_ms??null,completed_at:new Date().toISOString()},null,2));
 return {id:r.session_id||'CLAUDE-'+path.basename(job),status:'completed',model:actualModel,usage,output:[{content:[{type:'output_text',text:JSON.stringify(r.structured_output)}]}],execution:{provider:'claude-code',session_id:r.session_id||null,selected_model:model||null,job_directory:job}};
}
