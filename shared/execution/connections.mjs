import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {modelReasoning} from './reasoning.mjs';
import {accounts,planModels} from './chatgpt-plan.mjs';

export const executionRoles=['coordinator','reader','architect','references','writer','reviewer'];
const allowedBackends=new Set(['codex-cli','chatgpt-plan']);
const exists=async p=>{try{return (await fs.stat(p)).isFile();}catch{return false;}};

export async function candidateCodexPaths({env=process.env,home=env.USERPROFILE||os.homedir()}={}){
 const local=env.LOCALAPPDATA||path.join(home,'AppData','Local');
 const localRoots=[...new Set([local,path.join(home,'AppData','Local')])];
 const candidates=[env.SMALL_LAB_CODEX,path.join(home,'.codex','bin','codex.exe'),path.join(local,'Microsoft','WindowsApps','codex.exe')].filter(Boolean);
 for(const directory of (env.PATH||'').split(path.delimiter).filter(Boolean))candidates.push(path.join(directory,process.platform==='win32'?'codex.exe':'codex'));
 for(const localRoot of localRoots){const installed=path.join(localRoot,'OpenAI','Codex','bin');
 try{for(const entry of await fs.readdir(installed,{withFileTypes:true}))if(entry.isDirectory())candidates.push(path.join(installed,entry.name,'codex.exe'));}catch{}}
 return [...new Set(candidates)];
}

function runCommand(executable,args,{timeout=12000,env=process.env}={}){
 return new Promise(resolve=>{
  let child,stdout='',stderr='',done=false;
  const finish=value=>{if(done)return;done=true;clearTimeout(timer);resolve(value);};
  let timer=setTimeout(()=>{child?.kill();finish({ok:false,code:null,status:'timeout'});},timeout);
  try{child=spawn(executable,args,{windowsHide:true,shell:false,env,stdio:['ignore','pipe','pipe']});
   child.stdout.on('data',chunk=>{if(stdout.length<500000)stdout+=chunk;});child.stderr.on('data',chunk=>{if(stderr.length<500000)stderr+=chunk;});
   child.on('error',()=>finish({ok:false,code:null,status:'launch-failed'}));
   child.on('close',code=>finish({ok:code===0,code,stdout,stderr,status:code===0?'ok':'command-failed'}));
  }catch{finish({ok:false,code:null,status:'launch-failed'});}
 });
}

export async function probeCodex(executable,{env=process.env}={}){
 const help=await runCommand(executable,['--help'],{env});
 if(!help.ok||!/Codex CLI/.test(help.stdout||'')||!/\bexec\b/.test(help.stdout||''))return {available:false,status:'unrecognized-cli',auth_status:'unverified'};
 const auth=await runCommand(executable,['login','status'],{env});
 const text=(auth.stdout||'')+'\n'+(auth.stderr||'');
 if(auth.ok&&/Logged in using ChatGPT/i.test(text))return {available:true,status:'authenticated',auth_status:'chatgpt-login'};
 return {available:false,status:auth.status==='timeout'?'auth-check-timeout':'login-required',auth_status:'unverified'};
}

async function cachedModels(cachePaths,now){
 const catalogs=[];
 for(const file of cachePaths){try{const data=JSON.parse(await fs.readFile(file,'utf8'));if(!Array.isArray(data.models))continue;const fetched=data.fetched_at||null;const age=fetched?now.getTime()-new Date(fetched).getTime():NaN;
  const models=data.models.filter(m=>m.visibility==='list'&&typeof m.slug==='string').map(m=>({id:m.slug,label:m.display_name||m.slug,source:file,observed_at:fetched,reasoning_efforts:modelReasoning(m),default_reasoning_effort:m.default_reasoning_level||'',live_verified:false,cached:true,stale:!Number.isFinite(age)||age>86400000}));catalogs.push({source:file,fetched_at:fetched,models});}catch{}}
 const seen=new Set();return catalogs.flatMap(c=>c.models).filter(m=>{if(seen.has(m.id))return false;seen.add(m.id);return true;});
}

export async function discover({env=process.env,home=env.USERPROFILE||os.homedir(),now=new Date(),transport=fetch,candidatePaths,cachePaths,probe=probeCodex,projectRoot=fileURLToPath(new URL('../../',import.meta.url)),planAccounts=accounts,getPlanModels=planModels}={}){
 const checked_at=now.toISOString();
 const codex={id:'codex-cli',label:'Codex (현재 로그인)',available:false,status:'not-installed',message:'Codex CLI를 찾지 못했습니다.',executable:null,auth_status:'unverified',execution_verified:false,models:[]};
 const candidates=candidatePaths??await candidateCodexPaths({env,home});
 for(const executable of candidates){if(!await exists(executable))continue;const result=await probe(executable,{env});if(result.status==='unrecognized-cli')continue;Object.assign(codex,result,{executable});if(result.available)break;}
 const cache=cachePaths??[path.join(home,'.codex','models_cache.json'),path.join(home,'.codex','models_cache.codex_work_desktop.json')];
 const models=await cachedModels(cache,now);
 codex.models=[{id:'',label:'사용자 기본 모델 (Codex 설정 유지)',source:'codex-user-configuration',observed_at:checked_at,live_verified:false,cached:false},...models];
 codex.models_source='로컬 Codex 모델 캐시 · 계정별 실시간 모델 가용성은 실행 시 확인';
 codex.message=codex.available?'Codex CLI와 로그인 상태만 확인했습니다. 추론 실행은 아직 검증하지 않았으며, 모델 목록은 캐시입니다. 실제 요청 실패 시 다른 환경으로 자동 대체하지 않습니다.':codex.executable?'Codex 실행 파일은 찾았으나 로그인을 확인하지 못했습니다.':'Codex CLI를 찾지 못했습니다.';
 const plan={id:'chatgpt-plan',label:'Chat (ChatGPT 구독)',available:false,status:'login-required',message:'Continue with ChatGPT로 구독 사용 권한을 연결하세요. 별도 API 키는 필요하지 않습니다.',models:[],auth_status:'unverified',execution_verified:false};
 try{const saved=await planAccounts(projectRoot);plan.accounts=saved.accounts;plan.active_account=saved.active;if(saved.active){plan.models=await getPlanModels(projectRoot,{transport});plan.available=plan.models.length>0;plan.status=plan.available?'connected':'no-models';plan.auth_status='oauth-model-list-verified';plan.message='ChatGPT 구독 사용 · '+(saved.accounts.find(a=>a.client_id===saved.active)?.label||'')+' · 실제 모델 목록 조회 완료. 요청 성공 여부는 실행 시 확인합니다.';}}catch(e){plan.status='connection-failed';plan.message=e.message;}
 return {schema_version:1,checked_at,environments:[codex,plan],roles:executionRoles};
}

export function resolveSelection(settings,role,connections){
 if(!executionRoles.includes(role))throw Error('알 수 없는 담당 역할: '+role);
 const value=settings?.roles?.[role]??settings?.defaults;if(!value)throw Error('실행 환경을 선택하세요: '+role);
 const backend=value.environment??value.backend;if(!allowedBackends.has(backend))throw Error('지원하지 않는 실행 환경: '+backend);
 const connection=connections.environments?.find(e=>e.id===backend);if(!connection?.available)throw Error(connection?.message||'실행 환경이 연결되지 않았습니다: '+backend);
 const model=value.model;if(typeof model!=='string')throw Error('모델 ID는 문자열이어야 합니다. 기본 Codex 모델도 빈 문자열로 명시해 선택하세요.');
 if(!connection.models?.some(m=>m.id===model))throw Error('연결 목록에 없는 모델: '+model);
 const effort=value.reasoning_effort||'';const chosen=connection.models.find(m=>m.id===model);if(effort&&!chosen.reasoning_efforts?.some(e=>e.id===effort))throw Error('Unsupported reasoning effort for selected model: '+effort);return {backend,environment:backend,model,reasoning_effort:effort,connection};
}

export async function loadSettings(projectRoot){try{return validateSettings(JSON.parse(await fs.readFile(path.join(projectRoot,'.small-lab-runs','execution','settings.json'),'utf8')));}catch(e){if(e.code==='ENOENT')return {schema_version:1,defaults:null,roles:{}};throw e;}}
export function validateSettings(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid execution settings');
 const selection=v=>{if(!v||typeof v!=='object')throw Error('Invalid selection');for(const key of Object.keys(v))if(!['environment','backend','model','reasoning_effort'].includes(key))throw Error('Unexpected selection field; credentials do not belong in this file: '+key);const environment=v.environment??v.backend;if(!allowedBackends.has(environment)||typeof v.model!=='string')throw Error('Invalid environment/model');if(v.reasoning_effort!==undefined&&typeof v.reasoning_effort!=='string')throw Error('Invalid reasoning effort');return {environment,model:v.model,...v.reasoning_effort?{reasoning_effort:v.reasoning_effort}:{}};};
 for(const key of Object.keys(value))if(!['schema_version','defaults','roles','updated_at'].includes(key))throw Error('Unexpected setting field; credentials do not belong in this file: '+key);
 const roles={};for(const [role,v]of Object.entries(value.roles||{})){if(!executionRoles.includes(role))throw Error('Invalid role');roles[role]=selection(v);}
 return {schema_version:1,defaults:value.defaults?selection(value.defaults):null,roles,...value.updated_at?{updated_at:value.updated_at}:{}};
}
export async function saveSettings(projectRoot,value){const data=validateSettings(value);data.updated_at=new Date().toISOString();const directory=path.join(projectRoot,'.small-lab-runs','execution');await fs.mkdir(directory,{recursive:true});const file=path.join(directory,'settings.json'),temp=file+'.'+randomUUID()+'.tmp';await fs.writeFile(temp,JSON.stringify(data,null,2),{flag:'wx'});await fs.rename(temp,file);return data;}
