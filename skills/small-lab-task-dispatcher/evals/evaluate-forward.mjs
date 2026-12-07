// Fresh-context skill results are evaluated against separately maintained expectations.
// No model or assigned research task is run by this scorer.
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {validatePlan} from '../scripts/dispatch-core.mjs';
const dir=fileURLToPath(new URL('./',import.meta.url));
const cases=JSON.parse(await readFile(path.join(dir,'test-cases.json'),'utf8'));
const review=JSON.parse(await readFile(path.join(dir,'forward-review.json'),'utf8'));
const rate=(n,d)=>({numerator:n,denominator:d,percent:d?Math.round(n/d*10000)/100:null});
async function score(filename){
 const actual=JSON.parse(await readFile(path.join(dir,filename),'utf8'));
 let recall=0,classifications=0,route=0,constraints=0,prohibitions=0,ng=0,nt=0,nc=0,np=0,duplicate=0,unsupported=0,depTP=0,depGold=0,depPred=0,prompts=0,nprompts=0;
 const rows=[];
 for(const c of cases){
  const p=actual.results.find(r=>r.case_id===c.id)?.plan;
  if(!p)throw Error('Missing live evaluation artifact: '+c.id);
  const checks=c.expected_requirements.map(([quote,type,team])=>{
   const matching=p.requirements.filter(r=>[r.original_source_excerpt,...r.additional_sources.map(s=>s.original_source_excerpt)].some(s=>s.includes(quote)||quote.includes(s)));
   const applied=r=>team==='superseded'?r.disposition==='superseded':team==='global'?r.scope==='global'&&p.team_prompts.every(pr=>pr.generated_team_prompt.includes(r.original_source_excerpt)):p.tasks.some(t=>t.assigned_team_id===team&&t.effective_requirement_ids.includes(r.requirement_id));
   const covered=matching.some(applied);
   const classified=matching.some(r=>applied(r)&&(r.requirement_type===type||(['Task','Deliverable'].includes(type)&&['Task','Deliverable'].includes(r.requirement_type))));
   ng++;if(covered)recall++;if(classified)classifications++;
   if(type==='Constraint'&&team!=='superseded'){nc++;if(classified&&p.team_prompts.some(pr=>pr.assigned_team_id===team&&pr.generated_team_prompt.includes(quote)))constraints++;}
   if(type==='Prohibition'){np++;if(classified)prohibitions++;}
   return {quote,expected_type:type,covered,classified,matching_requirement_ids:matching.map(r=>r.requirement_id)};
  });
  // The coordinator reads each task and records semantic correspondence explicitly.
  const mapping=review.cases.find(r=>r.id===c.id);
  if(!mapping)throw Error('Missing human-readable correspondence review: '+c.id);
  for(let i=0;i<c.expected_tasks.length;i++){nt++;const t=p.tasks.find(t=>t.task_id===mapping.expected_task_ids[i]);if(t?.assigned_team_id===c.expected_tasks[i][1])route++;}
  duplicate+=mapping.duplicate_task_ids.length;unsupported+=mapping.unsupported_task_ids.length;
  const gold=new Set(c.expected_dependencies.map(([a,b])=>mapping.expected_task_ids[a]+'->'+mapping.expected_task_ids[b]));
  const pred=new Set(p.tasks.flatMap(t=>t.dependencies.map(d=>d.task_id+'->'+t.task_id)));
  depTP+=[...gold].filter(e=>pred.has(e)).length;depGold+=gold.size;depPred+=pred.size;
  for(const pr of p.team_prompts){nprompts++;if(Array.from({length:10},(_,i)=>`## ${i+1}.`).every(h=>pr.generated_team_prompt.includes(h))&&!mapping.incomplete_prompt_team_ids.includes(pr.assigned_team_id))prompts++;}
  rows.push({id:c.id,structural_errors:validatePlan(p),requirements:checks,review_note:mapping.note});
 }
 return {provenance:actual.provenance,metrics:{RequirementRecall:rate(recall,ng),RequirementClassification:rate(classifications,ng),RoutingAccuracy:rate(route,nt),ConstraintPreservation:rate(constraints,nc),ProhibitionPreservation:rate(prohibitions,np),DuplicateAssignmentRate:rate(duplicate,actual.results.reduce((n,r)=>n+r.plan.tasks.length,0)),UnsupportedTaskRate:rate(unsupported,actual.results.reduce((n,r)=>n+r.plan.tasks.length,0)),DependencyAccuracy:rate(2*depTP,depGold+depPred),PromptCompleteness:rate(prompts,nprompts)},cases:rows};
}
const baseline=await score('forward-baseline.json'),retest=await score('forward-retest.json');
const report={method:'Fresh-context skill invocation; gold hidden from generators; coordinator semantic task correspondence and source-quote checks. Not a human review or an independent team-leader review. Task/Deliverable interchangeable for requested outcomes; mandatory rules require exact Constraint/Prohibition type.',baseline,retest};
await writeFile(path.join(dir,'forward-evaluation.json'),JSON.stringify(report,null,2)+'\n');
await writeFile(path.join(dir,'evaluation-results.json'),JSON.stringify(report,null,2)+'\n');
let md='# 별도 문맥 스킬 적용 평가\n\n15개 원문만 전달한 별도 문맥에서 스킬을 적용했습니다. 기대 결과와 이전 출력은 생성자에게 제공하지 않았습니다. 수정 전·후 각 15개 결과를 보존했습니다. 실제 직원·연구 업무는 실행하지 않았으며 Preview API 실시간 호출 테스트와는 별개입니다.\n\n| 지표 | 수정 전 | 수정 후 |\n| --- | --- | --- |\n';
for(const key of Object.keys(retest.metrics)){const show=x=>`${x.percent??'N/A'}% (${x.numerator}/${x.denominator})`;md+=`| ${key} | ${show(baseline.metrics[key])} | ${show(retest.metrics[key])} |\n`;}
md+='\n## 판정 기준과 한계\n\nRequirement Recall은 기대 구절이 원문 근거와 배정에 남았는지 검사합니다. 분류 정확도는 별도 행이며 Task/Deliverable은 요청 산출물 표현에 따라 동등하게 취급합니다. Constraint와 Prohibition은 서로 대체하지 않습니다. Routing은 총괄자가 실제 업무 제목·목적·산출물을 읽고 기록한 대응표를 사용하며 배열 순서를 정답으로 간주하지 않습니다. 중복·근거 없는 업무·프롬프트 이해 가능성은 총괄자의 의미 검토와 형식 검사를 결합했습니다. 인간 독립 검수나 일반화 성능 보증은 아닙니다.\n\n## 발견한 실패와 반영한 개선\n\n수정 전에는 분량·프로그램 조건이 업무 설명 안에만 들어가 별도 Constraint로 추출되지 않았고, 직접 지정한 디자인을 Preference로, 분량 제외 금지를 Constraint로 분류했습니다. SKILL.md에 독립적으로 검증 가능한 조건의 별도 추출, 명령형 디자인 조건의 강제성, 금지 표현의 우선 분류, 변경된 수량의 활성 Constraint 보존을 명시했습니다. 동일 문장이 여러 요구 유형을 지원할 수 있습니다. 원문은 변경하지 않았습니다.\n\n';
for(const [label,data] of [['수정 전',baseline],['수정 후',retest]]){md+=`### ${label} 미충족 항목\n\n`;const fail=data.cases.flatMap(c=>c.requirements.filter(r=>!r.covered||!r.classified).map(r=>`- ${c.id}: ${r.expected_type} / ${r.quote} — 내용 ${r.covered?'보존':'미충족'}, 분류 ${r.classified?'일치':'미충족'}`));md+=fail.join('\n')||'- 이 평가 기준에서 미충족 항목 없음';md+='\n\n';}
md+='## 재현\n\n`node skills/small-lab-task-dispatcher/evals/evaluate-forward.mjs`는 저장된 실제 결과를 다시 채점합니다. 새 모델 호출이 아닙니다. 입력만 분리해 새 문맥에서 SKILL.md를 적용하고 forward-retest.json을 새 결과로 교체한 뒤 채점하면 새 평가가 됩니다.\n';
await writeFile(path.join(dir,'forward-evaluation.md'),md);
await writeFile(path.join(dir,'evaluation-results.md'),md+'\n## 구현 검증 상태\n\n구조·CLI·팀 설정 테스트 21개와 모델 어댑터의 미연결/mock 테스트 2개가 통과했습니다. Preview 실제 HTTP 왕복 테스트 1개는 로컬 연결 EACCES로 완료하지 못했습니다. API 키와 모델 설정이 없어 실제 Responses API 호출 및 브라우저 실시간 생성은 미검증입니다. 개인 스킬 설치·저장은 지정 경로 쓰기 실패 및 대체 저장소 호스트 이름 확인 실패로 완료하지 못했습니다. 프로젝트 내 경로 호출은 사용할 수 있습니다. skill-creator quick_validate 실행 완료로 표시하지 않습니다.\n');
console.log(JSON.stringify({baseline:baseline.metrics,retest:retest.metrics,structural_errors:retest.cases.flatMap(c=>c.structural_errors)},null,2));
