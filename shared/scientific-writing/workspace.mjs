import {id,hash} from '../workers/store.mjs';
export const roles={
 architect:{skill:'small-lab-writing-architect',member_id:'writing-0',label:'논리 구조 설계'},
 korean:{skill:'small-lab-korean-scientific-writer',member_id:'writing-1',label:'한국어 과학 원고 작성'},
 translator:{skill:'small-lab-scientific-english-translator',member_id:'writing-2',label:'학술 영어 번역'},
 reviewer:{skill:'small-lab-manuscript-reviewer',member_id:'writing-3',label:'원고 품질 검수'},
 references:{skill:'small-lab-reference-manager',member_id:'literature-0',label:'문헌·인용 관리'}
};
const need=(value,message)=>{if(!value)throw Error(message);};
const read=(s,kind,key)=>{const value=s.get(kind,key);need(value,kind+' not found: '+key);return value;};
const nonempty=(value,name)=>need(typeof value==='string'&&value.trim(),name+' required');
export function createManuscript(s,input){
 nonempty(input.original_user_prompt,'original_user_prompt');nonempty(input.manuscript_title,'manuscript_title');
 if(input.project_id)read(s,'project',input.project_id);
 const key=input.manuscript_id||id('MS');need(!s.get('manuscript',key),'Manuscript ID already exists');
 const value={manuscript_id:key,project_id:input.project_id||null,manuscript_title:input.manuscript_title,document_type:input.document_type||'scientific_manuscript',target_journal:input.target_journal||null,language:input.language||'ko',manuscript_status:'draft',current_version:0,original_user_prompt:input.original_user_prompt,created_at:new Date().toISOString()};
 return s.tx(()=>s.put('manuscript',key,value));
}
export function saveVersion(s,input){
 need(roles[input.modified_by],'Unknown writing role');need(Array.isArray(input.paragraphs)&&input.paragraphs.length>0,'Complete paragraphs required');nonempty(input.reason,'revision reason');
 return s.tx(()=>{
 const manuscript=read(s,'manuscript',input.manuscript_id);need(input.expected_version===manuscript.current_version,'Version conflict: reload before revising');
 const previous=manuscript.current_version?s.get('manuscript-version',manuscript.manuscript_id+':'+manuscript.current_version):null;
 const priorIds=new Set(previous?.paragraphs.map(p=>p.paragraph_id)||[]);const seen=new Set();
 const paragraphs=input.paragraphs.map(p=>{nonempty(p.text,'paragraph text');const key=p.paragraph_id||id('PAR');need(!seen.has(key),'Duplicate paragraph ID');seen.add(key);const ancestors=p.previous_paragraph_ids||(priorIds.has(key)?[key]:[]);for(const a of ancestors)need(priorIds.has(a),'Unknown paragraph lineage');return {paragraph_id:key,section_id:p.section_id||'main',text:p.text,previous_paragraph_ids:ancestors,linked_argument_ids:p.linked_argument_ids||[],linked_evidence_ids:p.linked_evidence_ids||[]};});
 const version=manuscript.current_version+1;const value={manuscript_id:manuscript.manuscript_id,version,previous_version:manuscript.current_version,revision_id:id('REV'),modified_by:input.modified_by,modified_at:new Date().toISOString(),revision_type:input.revision_type||'draft',reason:input.reason,linked_issue_ids:input.linked_issue_ids||[],paragraphs,content:paragraphs.map(p=>p.text).join('\n\n'),provenance:input.provenance||{kind:'agent-or-user-supplied',live_model_verified:false}};
 need(!s.get('manuscript-version',manuscript.manuscript_id+':'+version),'Version already exists');
 s.put('manuscript-version',manuscript.manuscript_id+':'+version,value);s.put('manuscript',manuscript.manuscript_id,{...manuscript,current_version:version,manuscript_status:'draft'});return value;
 });
}
export function latest(s,manuscript_id){const m=read(s,'manuscript',manuscript_id);return m.current_version?read(s,'manuscript-version',manuscript_id+':'+m.current_version):null;}
export function addRecord(s,manuscript_id,kind,input){
 read(s,'manuscript',manuscript_id);need(['argument','evidence','terminology','writing-profile','review-issue','citation-request','writing-handoff'].includes(kind),'Unsupported writing record');
 if(kind==='evidence'){
  need(['Experiment','Calculation','Simulation','Literature','UserProvided'].includes(input.origin),'Evidence origin required');
  need(['Observation','Measurement','Fitting','Prediction','Statement'].includes(input.evidence_type),'Evidence type required');
  need(['Supports','Refutes','Limits','Depends on'].includes(input.logical_relation),'Evidence relation required');
  need(['Direct','Indirect','Unverified'].includes(input.directness),'Evidence directness required');need(['Sufficient','Partial','Insufficient','Unverified'].includes(input.sufficiency),'Evidence sufficiency required');
  nonempty(input.source_artifact,'evidence source');if(input.experiment_id)read(s,'experiment',input.experiment_id);if(input.run_id){const run=read(s,'run',input.run_id);need(run.experiment_id===input.experiment_id,'Evidence experiment/run mismatch');}
  need(input.verification_status!=='verified'||(input.supporting_excerpt&&input.source_location),'Verified evidence needs exact support and location');
 }
 if(kind==='review-issue'){need(['Critical','Major','Minor','Suggestion'].includes(input.severity),'Invalid severity');nonempty(input.original_excerpt,'issue source excerpt');if(input.revision_status==='resolved'){need(input.revised_version,'Resolved issue needs revised version');read(s,'manuscript-version',manuscript_id+':'+input.revised_version);}}
 if(kind==='writing-profile'){need(['user-explicit','observed','ai-proposed','journal-mandatory','journal-observed'].includes(input.rule_origin),'Profile origin required');need(!(input.rule_origin==='observed'||input.rule_origin==='ai-proposed')||input.approved!==true,'Observed/proposed styles need a separate explicit user promotion');if(input.rule_origin==='journal-mandatory')need(input.source_url&&input.checked_at&&input.verified===true,'Journal rule needs a checked official source');}
 const key=input.record_id||id(kind.toUpperCase());const existing=s.get(kind,key);need(!existing||existing.manuscript_id===manuscript_id,'Record ID belongs to another manuscript');return s.tx(()=>s.put(kind,key,{...input,record_id:key,manuscript_id,recorded_at:new Date().toISOString()}));
}
export function importReaderEvidence(s,manuscript_id,records,source_artifact){
 need(Array.isArray(records),'Reader evidence records required');return records.map(r=>addRecord(s,manuscript_id,'evidence',{...r,source_artifact,external_record_id:r.evidence_id||r.id||null,verification_status:r.verification_status||'unverified',directness:r.directness||'Unverified',sufficiency:r.sufficiency||'Unverified'}));
}
export function getWorkspace(s,manuscript_id){const manuscript=read(s,'manuscript',manuscript_id);return {manuscript,latest:latest(s,manuscript_id),versions:s.all('manuscript-version').filter(v=>v.manuscript_id===manuscript_id),...Object.fromEntries(['argument','evidence','terminology','writing-profile','review-issue','citation-request','writing-handoff','reference'].map(k=>[k,s.all(k).filter(r=>r.manuscript_id===manuscript_id)]))};}
export function auditPreservation(source,revised,{protected_terms=[],required_citations=[]}={}){
 const numbers=text=>text.match(/(?<![\p{L}\p{N}])[-+−]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?(?:\s*±\s*\d+(?:\.\d+)?)?\s*(?:mW|kHz|MHz|Hz|nm|μm|µm|um|ps|ns|fs|eV|mV|K|°C|%|M|mM)?/gu)||[];
 const counts=values=>{const m=new Map();for(const v of values)m.set(v.trim(),(m.get(v.trim())||0)+1);return m;};
 const a=counts(numbers(source)),b=counts(numbers(revised));const flags=[];for(const [value,count]of a)if((b.get(value)||0)<count)flags.push({type:'numerical-change',value,source_count:count,revised_count:b.get(value)||0});for(const [value,count]of b)if(!a.has(value))flags.push({type:'new-number',value,count});
 for(const term of protected_terms)if(source.includes(term)&&!revised.includes(term))flags.push({type:'missing-terminology',value:term});for(const cite of required_citations)if(!revised.includes(cite))flags.push({type:'missing-citation',value:cite});
 if(/suggest|may|might|could|시사|가능/.test(source)&&/demonstrates?|proves?|입증|확증/.test(revised))flags.push({type:'claim-strength-review',message:'Check modality in context; this heuristic is not a semantic verdict.'});
 return {flags,automated_scope:'Token/term/citation leads only. Semantic equivalence, unit conversions, claim support and scientific truth require source review.',scientific_validation_performed:false};
}
export function fingerprint(value){return hash(value);}
