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

// AI가 낸 section_design을 규칙에 맞게 고친다(내용은 지우지 않음). 모르는 글 종류는 가까운 종류나 general로,
// 빠진 점검 항목은 "미해결"로 채우고 그 사실을 unresolved_issues에 적어 숨기지 않는다.
const SECTION_ALIASES=[[/abstract|초록|요약/,'abstract'],[/intro|서론/,'introduction'],[/result|결과/,'results'],[/discuss|고찰|논의/,'discussion'],[/conclu|결론/,'conclusion'],[/proposal|grant|plan|계획|제안/,'proposal'],[/manuscript|paper|article|논문|원고/,'manuscript']];
export function repairSectionDesign(plan,{expectedSection=null}={}){
 const p=plan?.section_design;if(!p||typeof p!=='object'||Array.isArray(p))return plan;
 let type=String(p.section_type??'').trim().toLowerCase().replace(/[\s-]+/g,'_');
 if(!Object.hasOwn(SECTION_CHECKS,type))type=expectedSection||SECTION_ALIASES.find(([re])=>re.test(type))?.[1]||'general';
 p.section_type=type;if(!['provisional','evidence-grounded'].includes(p.maturity))p.maturity='provisional';
 if(typeof p.scope!=='string'||!p.scope.trim())p.scope=String(plan.scope_boundary||plan.central_question||'전체 문서');
 if(!Array.isArray(plan.unresolved_issues))plan.unresolved_issues=[];
 const issues=plan.unresolved_issues,paragraphs=new Set((plan.paragraphs||[]).map(x=>x?.paragraph_id)),evidence=new Set((plan.evidence||[]).map(x=>x?.id));
 const addIssue=q=>{issues.push({question:q,evidence_ids:[]});return issues.length-1;};
 const ids=SECTION_CHECKS[type],seen=new Set(),checks=[];
 for(const c of Array.isArray(p.checks)?p.checks:[]){if(!c||typeof c!=='object'||!ids.includes(c.check_id)||seen.has(c.check_id))continue;seen.add(c.check_id);
  const x={...c,paragraph_ids:(Array.isArray(c.paragraph_ids)?c.paragraph_ids:[]).filter(i=>paragraphs.has(i)),evidence_ids:(Array.isArray(c.evidence_ids)?c.evidence_ids:[]).filter(i=>evidence.has(i)),unresolved_issue_indices:(Array.isArray(c.unresolved_issue_indices)?c.unresolved_issue_indices:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<issues.length)};
  if(!['addressed','unresolved','not_applicable'].includes(x.status))x.status='unresolved';
  if(typeof x.reason!=='string'||!x.reason.trim())x.reason='설계자가 이유를 적지 않음';
  if(x.status==='addressed'&&!x.paragraph_ids.length)x.status='unresolved';
  if(x.status==='unresolved'&&!x.unresolved_issue_indices.length)x.unresolved_issue_indices=[addIssue('점검 항목 '+x.check_id+' 확인 필요: '+x.reason)];
  checks.push(x);}
 for(const id of ids)if(!seen.has(id))checks.push({check_id:id,status:'unresolved',reason:'설계자가 이 점검 항목을 보고하지 않음',paragraph_ids:[],evidence_ids:[],unresolved_issue_indices:[addIssue('점검 항목 '+id+'이(가) 설계에서 다뤄지지 않음')]});
 if(checks.some(c=>c.status==='unresolved'))p.maturity='provisional';
 p.checks=checks;return plan;
}
