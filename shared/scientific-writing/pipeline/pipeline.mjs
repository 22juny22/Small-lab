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
    "deliverable": "Complete Korean paragraphs following approved plan, stable paragraph/claim IDs, source boundaries and unresolved questions."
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
    "deliverable": "Complete English draft preserving approved Korean meaning, identifiers, scientific qualifiers and citation placeholders."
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
      "final_artifact"
    ]
  }
];

function requireThat(condition,message){if(!condition)throw Error(message);}

function nonempty(x){return typeof x==="string"&&x.trim().length>0;}

export function initPipeline(input){
 requireThat(nonempty(input.run_id)&&nonempty(input.original_user_prompt),"run_id and exact original_user_prompt required");
 requireThat(input.execution_mode==="production","Preview does not create or execute a pipeline");
 const limit=input.max_rollbacks??3;requireThat(Number.isInteger(limit)&&limit>=0&&limit<=10,"max_rollbacks must be 0..10");
 return {schema_version:1,run_id:input.run_id,manuscript_id:input.manuscript_id??null,base_manuscript_version:input.base_manuscript_version??null,original_user_prompt:input.original_user_prompt,source_revision:input.source_revision??null,version:0,status:"ready",current_step:1,max_rollbacks:limit,rollback_count:0,active:{},history:[],feedback:null,blocker:null};
}

export function nextStage(run){
 if(run.status!=="ready")return {status:run.status,blocker:run.blocker,version:run.version};
 const stage=stages[run.current_step-1];
 return {status:"ready",run_id:run.run_id,expected_version:run.version,stage,original_user_prompt:run.original_user_prompt,source_revision:run.source_revision,manuscript_id:run.manuscript_id,active_inputs:Object.values(run.active).sort((a,b)=>a.step-b.step),feedback:run.feedback,previous_attempts:run.history.filter(x=>x.step===stage.id),instruction:"Launch the actual role via available host tools. Supply exact active inputs, user requirements, and feedback. If unavailable, block; do not simulate. Submit the actual output and observed receipt."};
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

export function submitStage(run,input){
 requireThat(run.status==="ready","Run is not accepting results");
 requireThat(input.expected_version===run.version&&input.step===run.current_step,"Stale or out-of-order result");
 const stage=stages[run.current_step-1];
 requireThat(input.role===stage.role&&input.mode===stage.mode,"Wrong role or mode");
 requireThat(nonempty(input.agent_id)&&nonempty(input.receipt_id)&&!run.history.some(x=>x.receipt_id===input.receipt_id),"Actual unique agent and receipt IDs required");
 requireThat(nonempty(input.artifact_hash)&&/^[a-f0-9]{64}$/.test(input.artifact_hash),"Artifact SHA-256 required");
 requireThat(input.artifact&&typeof input.artifact==="object"&&!Array.isArray(input.artifact),"Structured artifact required");
 const record={step:stage.id,role:stage.role,mode:stage.mode,agent_id:input.agent_id,receipt_id:input.receipt_id,artifact_hash:input.artifact_hash,artifact:input.artifact,submitted_at:input.submitted_at??null};
 let action=null;
 if(stage.role==="evaluator")action=validateEvaluation(stage,run,input.artifact,input.agent_id);
 else requireThat(nonempty(input.artifact.completed_text),"Actual completed_text required");
 const out={...run,version:run.version+1,active:{...run.active},history:[...run.history,record]};
 if(stage.role==="evaluator"&&input.artifact.verdict==="blocked"){out.status="blocked";out.blocker=input.artifact.blocker;return out;}
 if(stage.role==="evaluator"&&input.artifact.verdict==="revision_required"){
  const target=stage.id===11?Math.min(...action.map(i=>i.origin_step)):stage.id-1;
  out.feedback={gate:stage.id,target_step:target,evaluation_receipt_id:record.receipt_id,issues:action};
  if(out.rollback_count>=out.max_rollbacks){out.status="blocked";out.blocker="Rollback limit exhausted; unresolved issues retained.";return out;}
  out.rollback_count++;out.current_step=target;
  for(const k of Object.keys(out.active))if(Number(k)>=target)delete out.active[k];
  return out;
 }
 out.active[stage.id]=record;
 if(stage.id===11){out.status="completed";out.current_step=null;out.feedback=null;}else{out.current_step=stage.id+1;}
 return out;
}

export function blockPipeline(run,input){
 requireThat(run.status==="ready"&&input.expected_version===run.version,"Stale or terminal run");
 requireThat(nonempty(input.reason),"Blocking reason required");
 return {...run,version:run.version+1,status:"blocked",blocker:input.reason};
}
