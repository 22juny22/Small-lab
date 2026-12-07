export const SECTION_CHECKS=Object.freeze({
  "abstract": [
    "study_identity",
    "purpose_and_gap",
    "evidence_and_key_findings",
    "contribution_boundary",
    "standalone_and_body_alignment"
  ],
  "introduction": [
    "established_knowledge",
    "specific_gap",
    "scientific_significance",
    "prior_work_and_novelty",
    "question_and_approach"
  ],
  "results": [
    "question_to_result",
    "figure_and_data_traceability",
    "measurement_vs_analysis",
    "comparison_and_uncertainty",
    "result_order_and_scope"
  ],
  "discussion": [
    "answer_and_mechanism",
    "evidence_to_inference",
    "alternative_explanations",
    "prior_work_comparison",
    "limitations_and_implications"
  ],
  "results-discussion": [
    "question_to_result",
    "figure_and_data_traceability",
    "observation_vs_inference",
    "model_alternatives_and_boundaries",
    "cumulative_argument"
  ],
  "conclusion": [
    "question_to_answer",
    "decisive_findings",
    "contribution_boundary",
    "no_new_results_and_alignment"
  ],
  "manuscript": [
    "central_thesis",
    "question_evidence_map",
    "figure_and_argument_order",
    "section_responsibilities",
    "cross_section_consistency",
    "unresolved_and_revision_impact"
  ],
  "proposal": [
    "need_and_hypothesis",
    "objective_aim_alignment",
    "approach_and_validation",
    "feasibility_and_risks",
    "milestones_and_deliverables",
    "expected_vs_observed",
    "call_and_evaluation_alignment"
  ],
  "general": [
    "purpose_and_scope",
    "claim_evidence_alignment",
    "logical_flow"
  ]
});

export function parseArchitectRequest(instruction){
 const tokens=String(instruction??'').trim().split(/\s+/);const tag=/^@(small-writing-architect|architect)$/i;
 if(tag.test(tokens[0]))tokens.shift();else if(tokens[0]?.toLowerCase()==='@smalllab'&&tokens[1]?.toLowerCase()==='architect')tokens.splice(0,2);
 let section=null,mode=null;
 for(const token of tokens.slice(0,2)){const v=token.toLowerCase();if(v==='deep'||v==='compact'){if(mode&&mode!==v)throw Error('Conflicting architecture depth');mode=v;}else if(v!=='general'&&Object.hasOwn(SECTION_CHECKS,v)){if(section&&section!==v)throw Error('Conflicting architecture section');section=v;}else break;}
 return {section,mode};
}

export function validateSectionDesign(plan,{required=false,expectedSection=null,expectedMode=null}={}){
 const errors=[],p=plan?.section_design;
 if(expectedMode&&plan?.mode!==expectedMode)errors.push('mode: expected '+expectedMode);
 if(!p){if(required||expectedSection)errors.push('section_design required');return errors;}
 if(typeof p!=='object'||Array.isArray(p)){errors.push('section_design: object required');return errors;}
 const section=p.section_type,checkIds=Object.hasOwn(SECTION_CHECKS,section)?SECTION_CHECKS[section]:null;
 if(!checkIds){errors.push('section_design.section_type: unknown profile');return errors;}
 if(expectedSection&&section!==expectedSection)errors.push('section_design.section_type: expected '+expectedSection);
 if(!['provisional','evidence-grounded'].includes(p.maturity))errors.push('section_design.maturity: invalid');
 if(typeof p.scope!=='string'||!p.scope.trim())errors.push('section_design.scope: nonempty text required');
 if(!Array.isArray(p.checks)){errors.push('section_design.checks: array required');return errors;}
 const paragraphs=new Set((Array.isArray(plan.paragraphs)?plan.paragraphs:[]).map(x=>x?.paragraph_id));
 const evidence=new Set((Array.isArray(plan.evidence)?plan.evidence:[]).map(x=>x?.id));
 const issues=Array.isArray(plan.unresolved_issues)?plan.unresolved_issues:[];
 const seen=new Set();
 for(const c of p.checks){
  if(!c||typeof c!=='object'||Array.isArray(c)){errors.push('section_design.checks: invalid entry');continue;}
  const key=c.check_id,label='section_design.checks.'+key;
  if(!checkIds.includes(key))errors.push(label+': unknown check');
  if(seen.has(key))errors.push(label+': duplicate');seen.add(key);
  if(!['addressed','unresolved','not_applicable'].includes(c.status))errors.push(label+': invalid status');
  if(typeof c.reason!=='string'||!c.reason.trim())errors.push(label+': reason required');
  for(const [k,set] of [['paragraph_ids',paragraphs],['evidence_ids',evidence]]){if(!Array.isArray(c[k]))errors.push(label+'.'+k+': array required');else for(const id of c[k])if(!set.has(id))errors.push(label+'.'+k+': unknown ID '+id);}
  if(c.status==='addressed'&&(!Array.isArray(c.paragraph_ids)||!c.paragraph_ids.length))errors.push(label+': addressed check needs a paragraph link');
  if(!Array.isArray(c.unresolved_issue_indices))errors.push(label+'.unresolved_issue_indices: array required');else {
   for(const i of c.unresolved_issue_indices)if(!Number.isInteger(i)||i<0||i>=issues.length)errors.push(label+': invalid unresolved issue index');
   if(c.status==='unresolved'&&!c.unresolved_issue_indices.length)errors.push(label+': unresolved check needs an issue link');
   if(c.status==='unresolved'&&p.maturity==='evidence-grounded')errors.push(label+': unresolved check requires provisional maturity');
  }
 }
 for(const id of checkIds)if(!seen.has(id))errors.push('section_design.checks: missing '+id);
 return errors;
}
