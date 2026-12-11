// deck_plan.json 검사: 형식(스키마 필수 항목) + Small Lab 규칙(표지·Introduction·근거 구분·누락 근거·첨자 등).
// fatal(errors)은 PPT Builder로 넘기기 전에 반드시 고쳐야 하고, warnings는 콘티에 표시해 사람이 판단한다.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {MODES,SOURCE_KINDS,EVIDENCE_KINDS,CLAIM_STATUS,ASSET_KINDS,ASSET_STATUS,SLIDE_ROLES,LAYOUTS,REGION_KINDS,TEAMS,CANVAS,SCRIPT_GLYPHS} from './constants.mjs';
const SCHEMA=JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'..','schemas','deck-plan.schema.json'),'utf8'));
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
function shape(plan,errors){
 if(!isObj(plan)){errors.push('deck_plan must be a JSON object');return false;}
 for(const k of SCHEMA.required)if(!(k in plan))errors.push('missing field: '+k);
 for(const k of SCHEMA.$defs.slide.required)for(const s of Array.isArray(plan.slides)?plan.slides:[])if(!(k in s))errors.push(`${s.slide_id||'slide?'}: missing field ${k}`);
 const arr=['requirements','narrative_arc','sources','evidence_ledger','assets','slides','pending_tasks','dependencies','assumptions','revision_history'];for(const k of arr)if(k in plan&&!Array.isArray(plan[k]))errors.push(k+' must be an array');
 return errors.length===0;}
export function textOf(el){return el.text??(el.runs||[]).map(r=>r.text??'').join('');}
// 가벼운 자동 보정: 근거 없는 과학 주장 → 문헌팀 요청, 아직 없는 그림 → 담당 팀 요청. 사람이 보는 결과에 그대로 남긴다.
export function autofix(plan){const added=[];if(!isObj(plan)||!Array.isArray(plan.slides))return added;
 plan.pending_tasks??=[];plan.assumptions??=[];const tasks=plan.pending_tasks;const has=(pred)=>tasks.some(pred);let n=tasks.length;const next=()=>'TASK-'+String(++n).padStart(3,'0');
 const slidesFor=(key,id)=>plan.slides.filter(s=>(s[key]||[]).includes(id)).map(s=>s.slide_id);
 for(const c of plan.evidence_ledger||[]){if(['textbook','plan','hypothesis'].includes(c.status))continue;if((c.source_ids||[]).length)continue;
  if(!has(t=>t.team==='literature'&&(t.claim_ids||[]).includes(c.claim_id))){const t={task_id:next(),team:'literature',role:'Paper Searcher',skill:'skills/small-lab-reference-manager/SKILL.md',purpose:`주장 ${c.claim_id}의 근거 문헌 찾기: "${c.text}"`,requirements:'원문 확인된 논문(DOI·Figure/Table 위치 포함)만. 찾지 못하면 찾지 못했다고 보고.',output_format:'source 항목(source_id, title, doi, locator) + 해당 주장을 뒷받침하는 문장 위치',status:'pending',slide_ids:slidesFor('claim_ids',c.claim_id),claim_ids:[c.claim_id]};tasks.push(t);added.push(t.task_id);}}
 for(const a of plan.assets||[]){if(a.status==='available')continue;if(has(t=>(t.asset_ids||[]).includes(a.asset_id)))continue;
  const team=a.kind==='user_data_graph'?'experiment':a.kind==='literature_figure'?'literature':'figures';const role=team==='experiment'?'Origin Plotter':team==='literature'?'Paper Reader':'Figure 제작';
  const t={task_id:next(),team,role,purpose:`${a.asset_id} 제작/확보: ${a.description}`,requirements:a.production_spec||'콘티의 레이아웃 영역 비율에 맞춤',output_format:a.kind==='user_data_graph'?'편집 가능한 그래프(.opju 또는 .png 300 dpi)와 원본 데이터 경로':'PNG 300 dpi 또는 SVG, 출처·Figure 번호 기록',status:'pending',slide_ids:slidesFor('asset_ids',a.asset_id),asset_ids:[a.asset_id]};tasks.push(t);added.push(t.task_id);}
 for(const s of plan.slides){const mine=tasks.filter(t=>(t.slide_ids||[]).includes(s.slide_id)).map(t=>t.task_id);s.delegated_tasks=[...new Set([...(s.delegated_tasks||[]),...mine])];s.missing_assets=[...new Set([...(s.missing_assets||[]),...(s.asset_ids||[]).filter(id=>(plan.assets||[]).find(a=>a.asset_id===id&&a.status!=='available'))])];}
 return added;}
export function validatePlan(plan,{baseDir=null}={}){
 const errors=[],warnings=[];if(!shape(plan,errors))return {ok:false,errors,warnings};
 const ids=new Set();const uniq=(id,what)=>{if(ids.has(what+':'+id))errors.push('duplicate '+what+' id: '+id);ids.add(what+':'+id);};
 if(!MODES.includes(plan.presentation_mode))errors.push('unknown presentation_mode');
 const mode=plan.presentation_mode==='auto'||plan.presentation_mode==='revise'?(plan.resolved_mode||'research'):plan.presentation_mode;
 const canvas=CANVAS[plan.aspect_ratio];if(!canvas)errors.push('aspect_ratio must be 4:3 or 16:9');
 const src=new Map(),claims=new Map(),assets=new Map(),tasks=new Map(),slides=new Map(),reqs=new Set((plan.requirements||[]).map(r=>r.requirement_id));
 for(const s of plan.sources){uniq(s.source_id,'source');if(!SOURCE_KINDS.includes(s.kind))errors.push(`${s.source_id}: unknown source kind ${s.kind}`);src.set(s.source_id,s);}
 for(const c of plan.evidence_ledger){uniq(c.claim_id,'claim');if(!CLAIM_STATUS.includes(c.status))errors.push(`${c.claim_id}: unknown status`);claims.set(c.claim_id,c);
  for(const id of c.source_ids||[]){const s=src.get(id);if(!s){errors.push(`${c.claim_id}: unknown source ${id}`);continue;}
   if(['design_reference','previous_presentation'].includes(s.kind)&&c.status!=='plan')errors.push(`${c.claim_id}: ${s.kind} 자료(${id})는 디자인·형식 참고용이므로 과학적 근거로 쓸 수 없음`);
   if(s.kind==='user_instruction'&&['observation','literature_result'].includes(c.status))errors.push(`${c.claim_id}: 사용자 지시문은 관찰·문헌 결과의 근거가 될 수 없음`);}
  if(c.status==='observation'&&(c.source_ids||[]).length&&!(c.source_ids||[]).some(id=>['user_experimental_data','scientific_evidence'].includes(src.get(id)?.kind)))errors.push(`${c.claim_id}: 관찰 결과는 실험 데이터나 과학 자료 출처가 필요함`);
  if(c.status==='literature_result'&&(c.source_ids||[]).length&&!(c.source_ids||[]).some(id=>src.get(id)?.kind==='literature_reference'))errors.push(`${c.claim_id}: 문헌 결과는 literature_reference 출처가 필요함`);
  if(c.status==='literature_result'&&(c.source_ids||[]).length&&!c.locator)warnings.push(`${c.claim_id}: 문헌 결과의 위치(Fig./Table/쪽)가 없음`);}
 for(const a of plan.assets){uniq(a.asset_id,'asset');assets.set(a.asset_id,a);if(!ASSET_KINDS.includes(a.kind))errors.push(`${a.asset_id}: unknown asset kind`);if(!ASSET_STATUS.includes(a.status))errors.push(`${a.asset_id}: unknown asset status`);
  if(a.kind==='literature_figure'&&(!a.source_id||!a.figure_number))errors.push(`${a.asset_id}: 문헌 그림은 원문 출처(source_id)와 Figure 번호가 필요함`);
  if(a.source_id&&!src.has(a.source_id))errors.push(`${a.asset_id}: unknown source ${a.source_id}`);
  if(a.status==='available'&&a.path&&baseDir&&!fs.existsSync(path.resolve(baseDir,a.path)))warnings.push(`${a.asset_id}: 파일을 찾을 수 없음 (${a.path})`);
  if(a.status==='available'&&!a.path&&!['equation','table'].includes(a.kind))warnings.push(`${a.asset_id}: available인데 파일 경로가 없음`);
  if(a.source_id&&src.get(a.source_id)?.kind==='design_reference'&&['user_figure','user_data_graph','literature_figure'].includes(a.kind))errors.push(`${a.asset_id}: 디자인 참고 자료의 그림을 연구 근거 그림으로 쓸 수 없음`);}
 for(const t of plan.pending_tasks){uniq(t.task_id,'task');tasks.set(t.task_id,t);if(!(t.team in TEAMS))errors.push(`${t.task_id}: unknown team ${t.team}`);if(t.status==='done')warnings.push(`${t.task_id}: done으로 표시됨 — 실제 결과물이 콘티에 반영됐는지 확인`);}
 const list=plan.slides;list.forEach((s,i)=>{uniq(s.slide_id,'slide');slides.set(s.slide_id,s);if(s.slide_number!==i+1)errors.push(`${s.slide_id}: slide_number ${s.slide_number} ≠ 순서 ${i+1}`);if(!SLIDE_ROLES.includes(s.slide_role))errors.push(`${s.slide_id}: unknown slide_role`);});
 if(plan.slide_count!==list.length)errors.push(`slide_count ${plan.slide_count} ≠ 실제 ${list.length}장`);
 for(const s of list){const where=s.slide_id;
  for(const id of s.claim_ids)if(!claims.has(id))errors.push(`${where}: unknown claim ${id}`);
  for(const id of s.evidence_ids)if(!src.has(id))errors.push(`${where}: unknown evidence/source ${id}`);
  for(const id of s.asset_ids)if(!assets.has(id))errors.push(`${where}: unknown asset ${id}`);
  for(const id of s.delegated_tasks)if(!tasks.has(id))errors.push(`${where}: unknown task ${id}`);
  for(const id of s.requirement_ids)if(reqs.size&&!reqs.has(id))errors.push(`${where}: unknown requirement ${id}`);
  for(const id of s.missing_assets)if(!assets.has(id))errors.push(`${where}: unknown missing asset ${id}`);
  for(const id of s.evidence_ids)if(['design_reference','previous_presentation'].includes(src.get(id)?.kind))errors.push(`${where}: 디자인 참고·이전 발표(${id})를 근거로 연결함`);
  for(const id of s.asset_ids){const a=assets.get(id);if(a?.ai_generated&&s.evidence_ids.includes(a.source_id))errors.push(`${where}: AI 생성 모식도(${id})를 실험 근거로 사용함`);}
  for(const c of s.claim_ids){const cl=claims.get(c);if(!cl)continue;for(const id of cl.source_ids||[])if(!s.evidence_ids.includes(id))warnings.push(`${where}: 주장 ${c}의 출처 ${id}가 evidence_ids에 없음`);}
  if(!LAYOUTS.includes(s.layout_spec.template))errors.push(`${where}: unknown layout template ${s.layout_spec.template}`);
  const elems=new Set(s.text_elements.map(e=>e.element_id));
  for(const r of s.layout_spec.regions){if(!REGION_KINDS.includes(r.kind))errors.push(`${where}/${r.region_id}: unknown region kind`);
   if(['figure','table'].includes(r.kind)&&!assets.has(r.ref))errors.push(`${where}/${r.region_id}: figure region이 asset(${r.ref})을 가리키지 않음`);
   if(['text','callout','caption','label'].includes(r.kind)&&!elems.has(r.ref))errors.push(`${where}/${r.region_id}: text region이 text_element(${r.ref})를 가리키지 않음`);
   if(r.kind==='equation'&&!elems.has(r.ref)&&!assets.has(r.ref))errors.push(`${where}/${r.region_id}: equation region ref 없음`);
   const [x,y,w,h]=r.bounds;if(canvas&&(x<0||y<0||w<=0||h<=0||x+w>canvas[0]+.01||y+h>canvas[1]+.01))errors.push(`${where}/${r.region_id}: 영역이 슬라이드 밖으로 나감`);}
  const placed=new Set(s.layout_spec.regions.map(r=>r.ref));for(const e of s.text_elements)if(!placed.has(e.element_id)&&textOf(e).trim())warnings.push(`${where}: text_element ${e.element_id}가 레이아웃에 배치되지 않음`);for(const id of s.asset_ids)if(!placed.has(id))warnings.push(`${where}: asset ${id}가 레이아웃에 배치되지 않음`);
  for(const e of s.text_elements)if(SCRIPT_GLYPHS.test(textOf(e)))errors.push(`${where}/${e.element_id}: 유니코드 첨자 글자 대신 runs의 script(subscript/superscript)를 써야 함`);
  if(['result','comparison'].includes(s.slide_role)&&!s.asset_ids.length)warnings.push(`${where}: 결과 슬라이드에 그림·그래프·표가 없음 (그림 중심 규칙)`);
  if(s.slide_number<list.length&&!s.transition_to_next.trim())warnings.push(`${where}: 다음 슬라이드로의 연결이 비어 있음`);}
 // 표지 규칙
 const first=list[0];
 if(mode==='progress'){if(!['title','progress_overview'].includes(first.slide_role))warnings.push('Progress Meeting 첫 장은 표지(연구 목록) 권장');}
 else{if(first.slide_role!=='title')errors.push('첫 장은 title 슬라이드여야 함');else{const reps=first.asset_ids.map(id=>assets.get(id)).filter(Boolean);if(reps.length!==1)errors.push('단일 주제 발표의 표지에는 연구를 대표하는 이미지가 정확히 1개 필요함');const words=first.text_elements.filter(e=>['body','bullet'].includes(e.role)).map(textOf).join(' ').length;if(words>120)warnings.push('표지에 설명이 많음: 배경·결과는 본문으로');}}
 // Introduction 1–2장
 const intro=list.filter(s=>s.slide_role==='introduction').length;
 if(intro>2&&!(plan.intro_extension_reason||'').trim())errors.push(`Introduction이 ${intro}장: 3장 이상은 intro_extension_reason이 필요함`);
 if(intro===0&&['research','paper','proposal','defense'].includes(mode))warnings.push('Introduction 슬라이드가 없음 (progress 이외에는 1–2장 권장)');
 // 근거 없는 과학 주장
 for(const c of plan.evidence_ledger){if(['textbook','plan','hypothesis'].includes(c.status)||(c.source_ids||[]).length)continue;if(!plan.pending_tasks.some(t=>t.team==='literature'&&(t.claim_ids||[]).includes(c.claim_id)))errors.push(`${c.claim_id}: 근거 없는 ${c.status} 주장 — 문헌팀 요청(pending task)이 필요함`);}
 for(const a of plan.assets)if(a.status!=='available'&&!plan.pending_tasks.some(t=>(t.asset_ids||[]).includes(a.asset_id)))errors.push(`${a.asset_id}: 아직 없는 자료인데 제작 요청이 없음`);
 // 시간
 const total=list.reduce((n,s)=>n+(s.estimated_duration||0),0)/60;if(plan.duration_minutes>0&&Math.abs(total-plan.duration_minutes)>Math.max(2,plan.duration_minutes*.2))warnings.push(`예상 발표 시간 합 ${total.toFixed(1)}분 ≠ 목표 ${plan.duration_minutes}분`);
 const fonts=plan.user_style?.fonts||{};if(fonts.latin&&fonts.latin!=='Arial')warnings.push('영어 글꼴이 Arial이 아님(사용자 지정이면 무시)');if(fonts.greek&&fonts.greek!=='Times New Roman')warnings.push('그리스 문자 글꼴이 Times New Roman이 아님');
 for(const d of plan.dependencies)for(const id of [d.from,d.to])if(![slides,tasks,assets,claims].some(m=>m.has(id))&&!src.has(id))errors.push(`dependency: unknown id ${id}`);
 return {ok:errors.length===0,errors,warnings,intro_slides:intro,total_minutes:+total.toFixed(1)};}
