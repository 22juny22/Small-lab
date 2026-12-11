// 기존 콘티를 고친다. 손대지 않은 슬라이드는 그대로 두고, 번호·연결·요청·의존성·이력만 함께 갱신한다.
const clone=v=>JSON.parse(JSON.stringify(v));
const now=()=>new Date().toISOString();
function renumber(plan){plan.slides.forEach((s,i)=>{s.slide_number=i+1;});plan.slide_count=plan.slides.length;}
function relink(plan,touched){const out=[];plan.slides.forEach((s,i)=>{if(!touched.has(s.slide_id))return;const prev=plan.slides[i-1],next=plan.slides[i+1];
  const from=prev?`앞 슬라이드(${prev.slide_number}. ${prev.title}${prev.subtitle?' – '+prev.subtitle:''})에서 이어짐`:'발표 시작';const to=next?`다음 슬라이드(${next.slide_number}. ${next.title}${next.subtitle?' – '+next.subtitle:''})로 이어짐`:'';
  if(s.transition_from_previous!==from){s.transition_from_previous=from;out.push(s.slide_id+'.transition_from_previous');}if(s.transition_to_next!==to){s.transition_to_next=to;out.push(s.slide_id+'.transition_to_next');}});return out;}
// ops: {op:'update',slide_id,set:{...}} | {op:'delete',slide_id} | {op:'insert',after:slide_id|null,slide:{...}} | {op:'move',slide_id,after:slide_id|null}
export function applyRevision(input,ops,{summary='사용자 수정 요청 반영',at=now()}={}){
 const plan=clone(input);const changes=[];const touched=new Set();const neighbours=id=>{const i=plan.slides.findIndex(s=>s.slide_id===id);for(const k of [i-1,i,i+1])if(plan.slides[k])touched.add(plan.slides[k].slide_id);};
 const at_=id=>{const i=plan.slides.findIndex(s=>s.slide_id===id);if(i<0)throw Error('Unknown slide '+id);return i;};
 for(const op of ops){
  if(op.op==='update'){const s=plan.slides[at_(op.slide_id)];for(const [k,v] of Object.entries(op.set||{})){if(['slide_id','slide_number'].includes(k))throw Error('slide_id/slide_number는 직접 바꿀 수 없음');s[k]=clone(v);}changes.push({op:'update',slide_id:op.slide_id,fields:Object.keys(op.set||{})});}
  else if(op.op==='delete'){const i=at_(op.slide_id);neighbours(op.slide_id);plan.slides.splice(i,1);touched.delete(op.slide_id);
   for(const t of plan.pending_tasks)t.slide_ids=(t.slide_ids||[]).filter(id=>id!==op.slide_id);for(const a of plan.narrative_arc)a.slide_ids=a.slide_ids.filter(id=>id!==op.slide_id);plan.dependencies=plan.dependencies.filter(d=>d.from!==op.slide_id&&d.to!==op.slide_id);changes.push({op:'delete',slide_id:op.slide_id});}
  else if(op.op==='insert'){const s=clone(op.slide);if(plan.slides.some(x=>x.slide_id===s.slide_id))throw Error('Duplicate slide '+s.slide_id);const i=op.after==null?0:at_(op.after)+1;plan.slides.splice(i,0,s);neighbours(s.slide_id);changes.push({op:'insert',slide_id:s.slide_id,after:op.after??null});}
  else if(op.op==='move'){neighbours(op.slide_id);const [s]=plan.slides.splice(at_(op.slide_id),1);const i=op.after==null?0:at_(op.after)+1;plan.slides.splice(i,0,s);neighbours(op.slide_id);changes.push({op:'move',slide_id:op.slide_id,after:op.after??null});}
  else throw Error('Unknown revision op '+op.op);}
 renumber(plan);const relinked=relink(plan,touched);
 // 더 이상 어느 슬라이드도 쓰지 않는 그림은 제작 요청에서 표시만 한다(지우지 않음).
 const used=new Set(plan.slides.flatMap(s=>s.asset_ids));const orphan=plan.assets.filter(a=>!used.has(a.asset_id)).map(a=>a.asset_id);
 plan.revision_history=[...(plan.revision_history||[]),{revision:(plan.revision_history||[]).length+1,at,summary,changes:[...changes,...(relinked.length?[{op:'relink',fields:relinked}]:[]),...(orphan.length?[{op:'unused_assets',asset_ids:orphan}]:[])]}];
 plan.approval={status:'preview'};return plan;}
// AI가 새 콘티 전체를 돌려준 경우: 이전 콘티와 비교해 무엇이 바뀌었는지 이력에 남긴다.
export function diffPlans(before,after){const b=new Map(before.slides.map(s=>[s.slide_id,s])),a=new Map(after.slides.map(s=>[s.slide_id,s]));const changes=[];
 for(const id of b.keys())if(!a.has(id))changes.push({op:'delete',slide_id:id});
 for(const [id,s] of a){if(!b.has(id)){changes.push({op:'insert',slide_id:id});continue;}const o=b.get(id);const fields=Object.keys({...o,...s}).filter(k=>!['slide_number','transition_from_previous','transition_to_next'].includes(k)&&JSON.stringify(o[k])!==JSON.stringify(s[k]));if(fields.length)changes.push({op:'update',slide_id:id,fields});if(o.slide_number!==s.slide_number)changes.push({op:'move',slide_id:id,from:o.slide_number,to:s.slide_number});}
 return changes;}
export function mergeRevision(before,after,summary,at=now()){const plan=clone(after);plan.project_id=before.project_id;const prior=before.revision_history||[];const changes=diffPlans(before,plan);
 plan.revision_history=[...prior,{revision:prior.length+1,at,summary,changes}];plan.approval={status:'preview'};return plan;}
