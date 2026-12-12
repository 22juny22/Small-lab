import {normalizeStyleRequirements,validateWriterArtifact} from '../writer-modes.mjs';

export const stages = [
  {
    "id": 1,
    "role": "references",
    "mode": "survey",
    "skill": "small-lab-reference-manager",
    "deliverable": "Research landscape; actual searches, sources, access levels, established knowledge, candidate questions and gaps."
  },
  {
    "id": 2,
    "role": "architect",
    "mode": "initial",
    "skill": "small-lab-writing-architect",
    "deliverable": "ArgumentMap v2 with central question, alternatives, paragraph/sentence roles, evidence needs and stable IDs."
  },
  {
    "id": 3,
    "role": "references",
    "mode": "novelty",
    "skill": "small-lab-reference-manager",
    "deliverable": "Closest predecessors, counterexamples, demonstrated capability comparison, bounded novelty claims and gaps keyed to ArgumentMap."
  },
  {
    "id": 4,
    "role": "architect",
    "mode": "refinement",
    "skill": "small-lab-writing-architect",
    "deliverable": "Revised ArgumentMap v2, decisions linked to survey and novelty findings; preserve lineage."
  },
  {
    "id": 5,
    "role": "evaluator",
    "mode": "architecture",
    "skill": "small-lab-writing-evaluator",
    "criteria": [
      "intent",
      "central_question",
      "logic",
      "novelty",
      "significance",
      "evidence_scope",
      "plan_usability"
    ]
  },
  {
    "id": 6,
    "role": "korean",
    "mode": "draft",
    "skill": "small-lab-korean-scientific-writer",
    "deliverable": "Complete Korean paragraphs following approved plan, stable paragraph/claim IDs, source boundaries and unresolved questions. If style matching requested, analyze and apply the reference in this same stage; submit manuscript plus writer_workflow, never a style-only profile."
  },
  {
    "id": 7,
    "role": "evaluator",
    "mode": "korean",
    "skill": "small-lab-writing-evaluator",
    "criteria": [
      "intent",
      "plan_fidelity",
      "logic",
      "information_flow",
      "conciseness",
      "specificity",
      "reader_engagement",
      "style_fidelity",
      "scientific_fidelity",
      "translation_readiness"
    ]
  },
  {
    "id": 8,
    "role": "translator",
    "mode": "english",
    "skill": "small-lab-scientific-english-translator",
    "deliverable": "Complete English draft preserving approved Korean meaning, identifiers, scientific qualifiers and citation placeholders. If style matching requested, analyze and apply the reference in this same stage; submit manuscript plus writer_workflow, never a style-only profile."
  },
  {
    "id": 9,
    "role": "evaluator",
    "mode": "english",
    "skill": "small-lab-writing-evaluator",
    "criteria": [
      "intent",
      "translation_fidelity",
      "information_flow",
      "conciseness",
      "academic_english",
      "terminology",
      "style_fidelity",
      "scientific_fidelity"
    ]
  },
  {
    "id": 10,
    "role": "references",
    "mode": "deep",
    "skill": "small-lab-reference-manager",
    "deliverable": "Exact final-English-claim evidence audit; source locators, access, support, limitations, claim boundaries, citation mapping and unresolved issues. Include English draft with verified citation mapping, no silent claim edits."
  },
  {
    "id": 11,
    "role": "evaluator",
    "mode": "final",
    "skill": "small-lab-writing-evaluator",
    "criteria": [
      "intent",
      "logic",
      "novelty",
      "scientific_fidelity",
      "evidence_sufficiency",
      "citation_accuracy",
      "translation_fidelity",
      "terminology",
      "academic_english",
      "journal_compliance",
      "final_artifact"
    ]
  }
];

export const auditCriteria = ["issue_validity","requirement_alignment","root_cause_accuracy","revision_necessity","revision_feasibility","revision_side_effect","evaluation_completeness","consistency"];

function requireThat(condition,message){if(!condition)throw Error(message);}

function nonempty(x){return typeof x==="string"&&x.trim().length>0;}

// 공통 실행 정책: Quick/Standard/Deep 작업 모드와 비용이 큰 판단만 감사하는 adaptive 감사.
// audit_policy "always"는 예전처럼 모든 평가를 감사한다(Deep 모드 최종 게이트 등 필요한 경우에만 쓰도록 권장).
const MODE_ROLLBACKS={quick:1,standard:2,deep:3};
export const ROUND_BUDGETS=[{relative:1,scope:"full",rewrite:"allowed",search:"allowed"},{relative:0.5,scope:"major_issues",rewrite:"limited",search:"if_needed"},{relative:0.25,scope:"changed_areas",rewrite:"forbidden",search:"limited"},{relative:0.1,scope:"required_fixes",rewrite:"forbidden",search:"required_only"}];
export function initPipeline(input){
 requireThat(nonempty(input.run_id)&&nonempty(input.original_user_prompt),"run_id and exact original_user_prompt required");
 requireThat(input.execution_mode==="production","Preview does not create or execute a pipeline");
 const quality=["quick","standard","deep"].includes(input.quality_mode)?input.quality_mode:"standard";const auditPolicy=["adaptive","always"].includes(input.audit_policy)?input.audit_policy:"adaptive";
 const limit=input.max_rollbacks??MODE_ROLLBACKS[quality];requireThat(Number.isInteger(limit)&&limit>=0&&limit<=10,"max_rollbacks must be 0..10");
 const auditLimit=input.max_re_evaluations??2;requireThat(Number.isInteger(auditLimit)&&auditLimit>=0&&auditLimit<=10,"max_re_evaluations must be 0..10");
 return {schema_version:3,quality_mode:quality,audit_policy:auditPolicy,minor_notes:[],style_requirements:normalizeStyleRequirements(input.style_requirements),max_re_evaluations:auditLimit,re_evaluation_count:0,pending_evaluation:null,audit_feedback:null,run_id:input.run_id,manuscript_id:input.manuscript_id??null,base_manuscript_version:input.base_manuscript_version??null,original_user_prompt:input.original_user_prompt,source_revision:input.source_revision??null,version:0,status:"ready",current_step:1,max_rollbacks:limit,rollback_count:0,active:{},history:[],feedback:null,blocker:null};
}

export function nextStage(run){
 requireThat(run.schema_version===3,"Legacy pipeline: start a new audited run with expanded final criteria; no automatic migration");
 if(!["ready","awaiting_audit"].includes(run.status))return {status:run.status,blocker:run.blocker,version:run.version};
 const gate=stages[run.current_step-1];
 const stage=run.status==="awaiting_audit"?{id:gate.id,role:"auditor",mode:gate.mode,skill:"small-lab-writing-pipeline",criteria:auditCriteria}:gate;
 return {status:run.status,style_requirements:normalizeStyleRequirements(run.style_requirements),gate, pending_evaluation:run.pending_evaluation,audit_feedback:run.audit_feedback,run_id:run.run_id,expected_version:run.version,stage,original_user_prompt:run.original_user_prompt,source_revision:run.source_revision,manuscript_id:run.manuscript_id,active_inputs:Object.values(run.active).sort((a,b)=>a.step-b.step),feedback:run.feedback,previous_attempts:run.history.filter(x=>x.step===stage.id),budget:run.status==="awaiting_audit"?null:{...ROUND_BUDGETS[Math.min(run.rollback_count||0,ROUND_BUDGETS.length-1)],round:run.rollback_count||0,revision_targets:run.feedback?[...new Set((run.feedback.issues||[]).flatMap(i=>i.affected_ids||[]))]:[],note:run.feedback?"수정 회차: 피드백에 적힌 문제와 영향받는 ID만 고치고, 나머지는 그대로 둔다.":"최초 작업: 충분히 깊게 수행한다."},minor_notes:run.minor_notes||[],instruction:run.status==="awaiting_audit"?"Launch a separate Evaluation Auditor; read references/evaluation-audit.md, inspect exact artifacts and the pending evaluation. Submit actual audit receipt; never alter the draft.":"Launch the actual role via available host tools. Supply exact active inputs, user requirements, feedback and any audit rejection. If unavailable, block; do not simulate. Submit actual output and observed receipt."};
}

function validateEvaluation(stage,run,e,agent){
 requireThat(e&&["pass","revision_required","blocked"].includes(e.verdict),"Invalid evaluation verdict");
 const required=stage.criteria,checks=e.checks;
 requireThat(Array.isArray(checks)&&checks.length===required.length,"Every stage criterion must be checked exactly once");
 requireThat(new Set(checks.map(c=>c.criterion)).size===required.length&&required.every(k=>checks.some(c=>c.criterion===k)),"Missing or duplicate criteria");
 for(const c of checks)requireThat(["pass","fail","unverified","not_applicable"].includes(c.status)&&nonempty(c.rationale),"Invalid criterion status or missing evidence rationale");
 const producers=Object.values(run.active).filter(x=>stages[x.step-1].role!=="evaluator");
 requireThat(!producers.some(x=>x.agent_id===agent),"Evaluator must be independent of active producers");
 const expected=producers.map(x=>x.receipt_id).sort();const actual=Array.isArray(e.reviewed_receipt_ids)?[...e.reviewed_receipt_ids].sort():[];
 requireThat(JSON.stringify(expected)===JSON.stringify(actual),"Evaluation must identify every exact active work receipt");
 requireThat(Array.isArray(e.issues),"issues array required");
 const issueIds=new Set();
 for(const i of e.issues){
  requireThat(nonempty(i.issue_id)&&!issueIds.has(i.issue_id),"Missing or duplicate issue ID");issueIds.add(i.issue_id);
  requireThat(required.includes(i.criterion),"Issue criterion outside this gate");
  requireThat(["Critical","Major","Minor","Suggestion"].includes(i.severity),"Invalid severity");
  requireThat(Number.isInteger(i.origin_step)&&i.origin_step<stage.id&&i.origin_step>0&&stages[i.origin_step-1].role!=="evaluator"&&run.active[i.origin_step],"Invalid causal origin step");
  for(const k of ["location","excerpt","problem","causal_rationale","revision_instruction"])requireThat(nonempty(i[k]),"Missing issue "+k);
  requireThat(Array.isArray(i.affected_ids)&&i.affected_ids.every(nonempty),"affected_ids must be an array of stable IDs");
 }
 const actionable=e.issues.filter(i=>i.severity!=="Suggestion");
 for(const c of checks.filter(c=>["fail","unverified"].includes(c.status)))requireThat(actionable.some(i=>i.criterion===c.criterion)||e.verdict==="blocked","Failed/unverified criterion needs an actionable issue");
 if(e.verdict==="pass")requireThat(!actionable.length&&!checks.some(c=>["fail","unverified"].includes(c.status)),"Pass cannot hide actionable or unverified issues");
 if(e.verdict==="revision_required")requireThat(actionable.length>0,"Revision requires actionable causal issues");
 if(e.verdict==="blocked")requireThat(nonempty(e.blocker),"Blocked verdict requires reason");
 return actionable;
}

function validateAudit(gate,run,a,agent){
 const e=run.pending_evaluation;
 requireThat(e&&a&&["accept","reject","request_clarification","request_re_evaluation","escalate"].includes(a.verdict),"Invalid audit verdict");
 requireThat(a.evaluation_receipt_id===e.receipt_id&&a.evaluation_artifact_hash===e.artifact_hash,"Audit must identify exact pending evaluation receipt and hash");
 requireThat(agent!==e.agent_id&&!Object.values(run.active).some(x=>x.role!=="evaluator"&&x.agent_id===agent),"Auditor must be independent of evaluator and active producers");
 const expected=Object.values(run.active).filter(x=>x.role!=="evaluator").map(x=>x.receipt_id).sort();
 const actual=Array.isArray(a.reviewed_receipt_ids)?[...a.reviewed_receipt_ids].sort():[];
 requireThat(JSON.stringify(expected)===JSON.stringify(actual),"Audit must identify all active producer receipts");
 requireThat(Array.isArray(a.checks)&&a.checks.length===auditCriteria.length&&new Set(a.checks.map(x=>x.criterion)).size===auditCriteria.length&&auditCriteria.every(k=>a.checks.some(x=>x.criterion===k)),"Every audit criterion must be checked once");
 for(const c of a.checks)requireThat(["pass","fail","unverified","not_applicable"].includes(c.status)&&nonempty(c.rationale),"Missing audit criterion rationale");
 requireThat(Array.isArray(a.issue_decisions),"Audit issue_decisions required");
 const ids=e.artifact.issues.map(x=>x.issue_id);
 requireThat(a.issue_decisions.length===ids.length&&new Set(a.issue_decisions.map(x=>x.issue_id)).size===ids.length&&ids.every(k=>a.issue_decisions.some(x=>x.issue_id===k)),"Every evaluator issue must have exactly one audit decision");
 for(const x of a.issue_decisions)requireThat(["accept","reject","unclear"].includes(x.decision)&&nonempty(x.rationale),"Invalid audit issue decision");
 requireThat(Array.isArray(a.missing_issues)&&a.missing_issues.every(x=>x&&nonempty(x.location)&&nonempty(x.problem)&&nonempty(x.rationale)),"Missing-issue findings need location, problem and rationale");
 requireThat(nonempty(a.rationale),"Audit rationale required");
 if(a.verdict==="accept"){
  requireThat(!a.checks.some(x=>["fail","unverified"].includes(x.status))&&a.issue_decisions.every(x=>x.decision==="accept")&&!a.missing_issues.length,"Accept cannot hide audit disagreements or omitted issues");
  const actionable=e.artifact.issues.filter(x=>x.severity!=="Suggestion");
  if(e.artifact.verdict==="revision_required"&&gate.id!==11)requireThat(actionable.every(x=>x.origin_step===gate.id-1),"Early gate cannot approve revision with upstream origin; request re-evaluation or escalate");
 }else if(a.verdict==="escalate"){requireThat(nonempty(a.blocker),"Escalation reason required");}
 else {requireThat(nonempty(a.re_evaluation_instruction),"Rejected audit requires concrete re-evaluation instruction");requireThat(a.checks.some(x=>["fail","unverified"].includes(x.status))||a.issue_decisions.some(x=>x.decision!=="accept")||a.missing_issues.length,"Re-evaluation requires a concrete audit disagreement");}
}

export function submitStage(run,input){
 requireThat(run.schema_version===3,"Legacy pipeline: start a new audited run with expanded final criteria; no automatic migration");
 requireThat(["ready","awaiting_audit"].includes(run.status),"Run is not accepting results");
 requireThat(input.expected_version===run.version&&input.step===run.current_step,"Stale or out-of-order result");
 const stage=stages[run.current_step-1],isAudit=run.status==="awaiting_audit";
 requireThat(input.role===(isAudit?"auditor":stage.role)&&input.mode===stage.mode,"Wrong role or mode");
 requireThat(nonempty(input.agent_id)&&nonempty(input.receipt_id)&&!run.history.some(x=>x.receipt_id===input.receipt_id),"Actual unique agent and receipt IDs required");
 requireThat(nonempty(input.artifact_hash)&&/^[a-f0-9]{64}$/.test(input.artifact_hash),"Artifact SHA-256 required");
 requireThat(input.artifact&&typeof input.artifact==="object"&&!Array.isArray(input.artifact),"Structured artifact required");
 const record={step:stage.id,role:input.role,mode:stage.mode,agent_id:input.agent_id,receipt_id:input.receipt_id,artifact_hash:input.artifact_hash,artifact:input.artifact,submitted_at:input.submitted_at??null};
 if(isAudit)validateAudit(stage,run,input.artifact,input.agent_id);
 else if(stage.role==="evaluator")validateEvaluation(stage,run,input.artifact,input.agent_id);
 else {requireThat(nonempty(input.artifact.completed_text),"Actual completed_text required");if([6,8].includes(stage.id))validateWriterArtifact(input.artifact,{requireManuscript:true,requireStyle:normalizeStyleRequirements(run.style_requirements)[stage.id===6?'korean':'english']});}
 const out={...run,version:run.version+1,active:{...run.active},history:[...run.history,record]};
 if(!isAudit){
  if(stage.role==="evaluator"){
   if(!needsGateAudit(run,stage,input.artifact))return applyGate(out,stage,record,null);
   out.pending_evaluation=record;out.status="awaiting_audit";return out;
  }
  out.active[stage.id]=record;out.current_step=stage.id+1;return out;
 }
 const evaluation=run.pending_evaluation,a=input.artifact,e=evaluation.artifact;
 out.pending_evaluation=null;
 if(a.verdict==="escalate"){out.status="blocked";out.blocker=a.blocker;out.audit_feedback={evaluation,audit:record};return out;}
 if(a.verdict!=="accept"){
  out.audit_feedback={evaluation,audit:record};
  if(out.re_evaluation_count>=out.max_re_evaluations){out.status="blocked";out.blocker="Audit re-evaluation limit exhausted; unresolved disagreement retained.";return out;}
  out.re_evaluation_count++;out.status="ready";return out;
 }
 out.audit_feedback=null;out.re_evaluation_count=0;out.status="ready";
 return applyGate(out,stage,evaluation,record);
}

// 평가 결과를 실제 행동으로 옮긴다. Minor·Suggestion만으로는 되돌아가지 않고, Critical·Major의 원인 단계로만 복귀한다.
function blockingIssues(e){return (e.issues||[]).filter(i=>i.severity==="Critical"||i.severity==="Major");}
function needsGateAudit(run,stage,e){
 if(run.audit_policy==="always")return true;
 if(e.verdict==="blocked")return true;
 const blocking=blockingIssues(e);
 if(e.verdict==="pass")return run.quality_mode==="deep"&&stage.id===11;
 if(!blocking.length)return false;
 if(blocking.some(i=>i.severity==="Critical"))return true;
 const target=stage.id===11?Math.min(...blocking.map(i=>i.origin_step)):stage.id-1;
 if(stage.id!==11&&blocking.some(i=>i.origin_step!==stage.id-1))return true;
 if(stage.id-target>=2&&run.quality_mode!=="quick")return true;
 return run.quality_mode==="deep";}
function applyGate(out,stage,evaluation,auditRecord){
 const e=evaluation.artifact;const approved={...evaluation,audit:auditRecord?{agent_id:auditRecord.agent_id,receipt_id:auditRecord.receipt_id,artifact_hash:auditRecord.artifact_hash,artifact:auditRecord.artifact}:{skipped:true,reason:"adaptive audit policy: not a costly decision"}};
 if(e.verdict==="blocked"){out.status="blocked";out.blocker=e.blocker;return out;}
 const blocking=e.verdict==="revision_required"?blockingIssues(e):[];
 if(e.verdict==="revision_required"&&!blocking.length){
  // Minor만 남음: 이후 결과물을 버리지 않고 국소 수정 메모로 넘긴 뒤 통과시킨다.
  out.minor_notes=[...(out.minor_notes||[]),...(e.issues||[]).filter(i=>i.severity==="Minor").map(i=>({gate:stage.id,issue_id:i.issue_id,origin_step:i.origin_step,location:i.location,revision_instruction:i.revision_instruction,affected_ids:i.affected_ids}))];
 }
 if(blocking.length){
  const target=stage.id===11?Math.min(...blocking.map(i=>i.origin_step)):stage.id-1;
  out.feedback={gate:stage.id,target_step:target,evaluation_receipt_id:evaluation.receipt_id,audit_receipt_id:auditRecord?.receipt_id??null,issues:blocking,minor_issues:(e.issues||[]).filter(i=>i.severity==="Minor")};
  if(out.rollback_count>=out.max_rollbacks){out.status="blocked";out.blocker="Rollback limit exhausted; unresolved issues retained.";return out;}
  out.rollback_count++;out.current_step=target;out.status="ready";
  for(const k of Object.keys(out.active))if(Number(k)>=target)delete out.active[k];
  return out;
 }
 out.active[stage.id]=approved;out.status="ready";
 if(stage.id===11){out.status="completed";out.current_step=null;out.feedback=null;}
 else {out.current_step=stage.id+1;out.feedback=null;}
 return out;
}

export function blockPipeline(run,input){
 requireThat(run.schema_version===3,"Legacy pipeline: start a new audited run with expanded final criteria; no automatic migration");
 requireThat(["ready","awaiting_audit"].includes(run.status)&&input.expected_version===run.version,"Stale or terminal run");
 requireThat(nonempty(input.reason),"Blocking reason required");
 return {...run,version:run.version+1,status:"blocked",blocker:input.reason};
}
