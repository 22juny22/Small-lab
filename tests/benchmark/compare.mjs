// 이전 엔진(runner-legacy.mjs)과 새 엔진(runner.mjs)을 같은 작업으로 비교한다.
// 가상 응답 벤치마크다: 실제 AI를 부르지 않으며, 응답 지연(ms)과 토큰(입력 글자 수/3)은 시뮬레이션 값이다.
// 실행: node tests/benchmark/compare.mjs [지연ms]  → tests/benchmark/results.md, results.json
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createRun,readRun} from '../../shared/collaboration/engine.mjs';
import {executeRun as legacyRun} from '../../shared/collaboration/runner-legacy.mjs';import {executeRun as newRun} from '../../shared/collaboration/runner.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));const SKILL=path.join(here,'..','..','skills','small-ppt-planner');const FIG=path.join(SKILL,'examples','sample-figure.png');
const LATENCY=Number(process.argv[2]||80);const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const example=()=>{const p=JSON.parse(fs.readFileSync(path.join(SKILL,'examples','research-plan.json'),'utf8'));for(const a of p.assets)if(a.path)a.path=FIG;return p;};
const issue=(severity,owner,location)=>({issue_id:'I-'+severity+'-'+location,severity,owner_role:owner,description:severity+' 문제 '+location,status:'open',location,requirement_ids:['R1'],evidence:'x',fix:'y',needs_fix:true});
const cov=s=>[{requirement_id:'R1',status:s,evidence_excerpt:'x'}];
const SCENARIOS={
 'A. 조사+PPT, 검토 Minor만':{papers:4,reviews:[{verdict:'revise',issues:[issue('Minor','formatter','S02')],coverage:cov('satisfied')},{verdict:'pass',issues:[],coverage:cov('satisfied')}]},
 'B. 조사+PPT, 검토 Major 1건(S04) 후 통과':{papers:4,reviews:[{verdict:'revise',issues:[issue('Major','planner','S04')],coverage:cov('satisfied')},{verdict:'pass',issues:[],coverage:cov('satisfied')}]},
 'C. 조사+PPT, 같은 Major가 계속 반복':{papers:4,reviews:[{verdict:'revise',issues:[issue('Major','planner','S04')],coverage:cov('satisfied')}]}
};
function fake(sc){let ri=0;const t={calls:{},tokens:0,reviewer:0,auditor:0};const fn=async({role,prompt,instructions})=>{t.calls[role]=(t.calls[role]||0)+1;t.tokens+=Math.round(((prompt||'').length+(instructions||'').length)/3);await sleep(LATENCY);let obj;
  if(role==='references')obj={completed_text:'논문 목록',unresolved_questions:[],papers:Array.from({length:sc.papers},(_,i)=>({title:'P'+i,url:'https://doi.org/10.0/'+i,doi:'10.0/'+i,year:'2020',why:'',opened:true}))};
  else if(role==='reader'||role==='architect')obj={completed_text:role+' 결과',unresolved_questions:[]};
  else if(role==='planner'){const p=JSON.parse(prompt);const h=p.handoffs||p.context?.handoffs||{};if(h.affected_slides||h.previous_plan_outline){const s=h.affected_slides?.[0];obj={completed_text:JSON.stringify({updates:s?[{...s,subtitle:(s.subtitle||'')+' (수정)'}]:[]}),unresolved_questions:[]};}else obj={completed_text:JSON.stringify(example()),unresolved_questions:[]};}
  else if(role==='auditor'){t.auditor++;const p=JSON.parse(prompt);obj={accepted_issue_ids:(p.handoffs.decision.issues||[]).map(i=>i.issue_id),rejected:[],rationale:'ok'};}
  else if(role==='reviewer'){t.reviewer++;obj=sc.reviews[Math.min(ri++,sc.reviews.length-1)];}
  else throw Error('unexpected '+role);
  return {status:'completed',id:'r'+Math.random(),model:'fake',usage:{input_tokens:Math.round(((prompt||'').length+(instructions||'').length)/3),output_tokens:200},output:[{content:[{type:'output_text',text:JSON.stringify(obj)}]}]};};fn.t=t;return fn;}
const sel={backend:'fake',model:'m',reasoning_effort:'high'};
async function once(engine,name,sc){const root=fs.mkdtempSync(path.join(os.tmpdir(),'bench-'));const runs=path.join(root,'runs');const run=createRun(runs,{title:name,original_user_prompt:'UEM 캐소드 조사해서 구매 후보 PPT 만들어줘',requirements:[{requirement_id:'R1',description:'조사 후 PPT'}],max_rounds:3,execution_mode:'selected-runtime'});
 const f=fake(sc);const t0=Date.now();let error=null;
 try{await (engine==='legacy'?legacyRun:newRun)(runs,run.run_id,{usageStateDir:path.join(root,'w'),usageFile:path.join(root,'u.json'),completion:f,roleSelections:Object.fromEntries(['references','reader','architect','planner','presenter','reviewer','auditor'].map(r=>[r,sel])),enabledRoles:['references','reader','architect','planner','presenter','reviewer'],policy:{quality_mode:'standard'}});}catch(e){error=e.message;}
 const r=readRun(runs,run.run_id);const firstDeck=r.artifacts.find(a=>a.role==='planner');const planners=r.artifacts.filter(a=>a.role==='planner');
 return {engine,status:r.status,error,elapsed_ms:Date.now()-t0,first_deliverable_ms:firstDeck?Date.parse(firstDeck.created_at)-Date.parse(r.created_at):null,calls:f.t.calls,total_calls:Object.values(f.t.calls).reduce((a,b)=>a+b,0),reviewer_calls:f.t.reviewer,auditor_calls:f.t.auditor,rework_rounds:Math.max(0,r.reviews.length-1),slides_changed:planners.slice(1).reduce((n,a)=>n+(a.metadata?.changed_units?.length??(a.metadata?.rendered?.slides||0)),0),simulated_input_tokens:f.t.tokens,final_issues:(r.reviews.at(-1)?.issues||[]).filter(i=>i.status!=='resolved').length,requirements_met:(r.reviews.at(-1)?.coverage||[]).every(c=>c.status==='satisfied'),peak_concurrency:r.execution?.peak_concurrency??1};}
const results=[];for(const [name,sc] of Object.entries(SCENARIOS))for(const engine of ['legacy','new'])results.push({scenario:name,...await once(engine,name,sc)});
const md=['# 엔진 비교 벤치마크 (가상 응답)','',`- 실제 AI 실행 결과가 아닙니다. 모든 응답은 가상이며, 호출당 지연 ${LATENCY}ms, 토큰은 (입력 글자 수/3)으로 시뮬레이션했습니다.`,'- 이전 엔진: v0.4.12까지의 순차 실행(runner-legacy.mjs). 새 엔진: DAG·병렬·평가 정책(runner.mjs, Standard 모드).','',
 '| 시나리오 | 엔진 | 최종 상태 | 전체 시간(ms) | 첫 콘티(ms) | AI 호출 | 검토자 | 감사 | 재작업 회차 | 수정 슬라이드 | 입력 토큰(시뮬) | 남은 오류 | 요구사항 충족 | 최대 동시 |','|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
 ...results.map(r=>`| ${r.scenario} | ${r.engine==='legacy'?'이전':'새'} | ${r.status} | ${r.elapsed_ms} | ${r.first_deliverable_ms??'-'} | ${r.total_calls} (${Object.entries(r.calls).map(([k,v])=>k+' '+v).join(', ')}) | ${r.reviewer_calls} | ${r.auditor_calls} | ${r.rework_rounds} | ${r.slides_changed} | ${r.simulated_input_tokens} | ${r.final_issues} | ${r.requirements_met?'예':'아니오'} | ${r.peak_concurrency} |`)];
fs.writeFileSync(path.join(here,'results.md'),md.join('\n')+'\n');fs.writeFileSync(path.join(here,'results.json'),JSON.stringify({latency_ms:LATENCY,simulated:true,results},null,2));console.log(md.join('\n'));
