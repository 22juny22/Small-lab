import {validateSectionDesign,repairSectionDesign} from './architecture-sections.mjs';

export function validateArchitecturePlan(plan,sectionOptions={}) {
 const errors=[], bad=(p,m)=>errors.push(p+': '+m);
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const str=v=>typeof v==='string'&&v.trim().length>0;
 const list=(v,p,min=0)=>{if(!Array.isArray(v)||v.length<min){bad(p,'array with at least '+min+' entries required');return [];}return v;};
 const req=(v,p)=>{if(!str(v))bad(p,'nonempty text required');};
 const strings=(v,p,min=0)=>list(v,p,min).forEach((x,i)=>req(x,p+'['+i+']'));
 const ids=new Set(), unique=(v,p)=>{req(v,p);if(str(v)){if(ids.has(v))bad(p,'duplicate ID '+v);ids.add(v);}};
 if(!obj(plan))return ['plan: object required'];
 if(plan.schema_version!==2)bad('schema_version','must be 2');
 if(!['compact','deep'].includes(plan.mode))bad('mode','compact or deep required');
 for(const k of ['original_user_prompt','document_type','central_question','why_it_matters','scope_boundary','writer_handoff'])req(plan[k],k);
 const alternatives=list(plan.alternatives,'alternatives',plan.mode==='deep'?2:1), optionIds=new Set();
 alternatives.forEach((a,i)=>{const p='alternatives['+i+']';if(!obj(a)){bad(p,'object required');return;}unique(a.id,p+'.id');optionIds.add(a.id);for(const k of ['thesis','logical_route','scientific_value','evidence_fit','limitations','decision_reason'])req(a[k],p+'.'+k);});
 if(!optionIds.has(plan.selected_alternative_id))bad('selected_alternative_id','must identify a listed alternative');
 req(plan.selection_reason,'selection_reason');
 const evidenceIds=new Set(), missingIds=new Set();
 list(plan.evidence,'evidence').forEach((e,i)=>{const p='evidence['+i+']';if(!obj(e)){bad(p,'object required');return;}unique(e.id,p+'.id');evidenceIds.add(e.id);req(e.claim,p+'.claim');req(e.needed_source,p+'.needed_source');if(!['missing','unverified','supplied','verified'].includes(e.status))bad(p+'.status','invalid source status');if(['missing','unverified'].includes(e.status))missingIds.add(e.id);if(['supplied','verified'].includes(e.status)){req(e.source_locator,p+'.source_locator');req(e.support_excerpt,p+'.support_excerpt');}if(e.status==='verified')req(e.verification_scope,p+'.verification_scope');});
 const refs=(v,p,set)=>list(v,p).forEach((x,i)=>{if(!set.has(x))bad(p+'['+i+']','unknown reference '+x);});
 const paragraphIds=new Set(), sentenceIds=new Set(), paragraphs=list(plan.paragraphs,'paragraphs',1), relations=['context','elaboration','cause','contrast','evidence','example','limitation','gap','purpose','method','result','interpretation','transition','sequence'];
 paragraphs.forEach((a,i)=>{const p='paragraphs['+i+']';if(!obj(a)){bad(p,'object required');return;}unique(a.paragraph_id,p+'.paragraph_id');paragraphIds.add(a.paragraph_id);unique(a.argument_id,p+'.argument_id');for(const k of ['section_id','paragraph_purpose','main_claim','previous_context','next_context'])req(a[k],p+'.'+k);refs(a.evidence_ids,p+'.evidence_ids',evidenceIds);list(a.sentences,p+'.sentences',1).forEach((s,j)=>{const q=p+'.sentences['+j+']';if(!obj(s)){bad(q,'object required');return;}unique(s.id,q+'.id');sentenceIds.add(s.id);for(const k of ['role','planned_content','given_information','new_information','necessity_reason'])req(s[k],q+'.'+k);if(!relations.includes(s.relation))bad(q+'.relation','unknown relation');refs(s.evidence_ids,q+'.evidence_ids',evidenceIds);if(!['retain','merge','remove'].includes(s.necessity_decision))bad(q+'.necessity_decision','invalid decision');if(s.necessity_decision!=='retain')bad(q+'.necessity_decision','final plan must contain retained sentences only; record changes in revision_notes');});});
 const unresolved=new Set();
 list(plan.unresolved_issues,'unresolved_issues').forEach((u,i)=>{const p='unresolved_issues['+i+']';if(!obj(u)){bad(p,'object required');return;}req(u.question,p+'.question');refs(u.evidence_ids,p+'.evidence_ids',evidenceIds);for(const x of Array.isArray(u.evidence_ids)?u.evidence_ids:[])unresolved.add(x);});
 for(const x of missingIds)if(!unresolved.has(x))bad('unresolved_issues','missing/unverified evidence not disclosed: '+x);
 strings(plan.revision_notes,'revision_notes');errors.push(...validateSectionDesign(plan,sectionOptions));return errors;
}

export function parseArchitecturePlan(text,sectionOptions={}) {
 const plan=repairSectionDesign(JSON.parse(text),sectionOptions); const errors=validateArchitecturePlan(plan,sectionOptions); if(errors.length)throw Error('Invalid ArgumentMap v2: '+errors.join('; ')); return plan;
}
