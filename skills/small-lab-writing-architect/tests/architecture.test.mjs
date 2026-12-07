import test from 'node:test';
import assert from 'node:assert/strict';
import {validateArchitecturePlan,parseArchitecturePlan} from '../../../shared/scientific-writing/architecture.mjs';
function sample(){return {schema_version:2,mode:"deep",original_user_prompt:"Design a synthetic introduction",document_type:"manuscript",central_question:"Why distinguish X from Y?",why_it_matters:"Different questions require different evidence.",scope_boundary:"No measured results supplied.",alternatives:[{id:"ALT1",thesis:"Pathway",logical_route:"X then Y",scientific_value:"Separate events",evidence_fit:"Missing",limitations:"No data",decision_reason:"Selected provisionally"},{id:"ALT2",thesis:"Structure",logical_route:"Y then X",scientific_value:"Describe endpoint",evidence_fit:"Missing",limitations:"Does not resolve pathway",decision_reason:"Less aligned"}],selected_alternative_id:"ALT1",selection_reason:"Directly matches request",evidence:[{id:"E1",claim:"X relates to Y",needed_source:"Original source",status:"missing"}],paragraphs:[{paragraph_id:"P1",argument_id:"A1",section_id:"introduction",paragraph_purpose:"Establish question",main_claim:"Distinguish X from Y",previous_context:"Opening",next_context:"Approach",evidence_ids:["E1"],sentences:[{id:"S1",role:"gap",planned_content:"Identify question",given_information:"X",new_information:"Y",relation:"gap",necessity_reason:"Defines scope",necessity_decision:"retain",evidence_ids:["E1"]}]}],unresolved_issues:[{question:"Need original source",evidence_ids:["E1"]}],revision_notes:[],writer_handoff:"Draft only supported content; keep gap conditional."};}
const cases=[["valid deep",p=>{},true],
["valid compact",p=>{p.mode="compact";p.alternatives.pop()},true],
["missing alternative",p=>p.alternatives.pop(),false],
["unknown selection",p=>p.selected_alternative_id="none",false],
["duplicate ID",p=>p.paragraphs[0].sentences[0].id="P1",false],
["dangling evidence",p=>p.paragraphs[0].sentences[0].evidence_ids=["E2"],false],
["undisclosed gap",p=>p.unresolved_issues=[],false],
["fake verified source fields missing",p=>p.evidence[0].status="verified",false],
["missing necessity",p=>delete p.paragraphs[0].sentences[0].necessity_reason,false],
["removed sentence still present",p=>p.paragraphs[0].sentences[0].necessity_decision="remove",false],
["invalid relation",p=>p.paragraphs[0].sentences[0].relation="therefore",false],
["no paragraphs",p=>p.paragraphs=[],false]];
for(const [name,mut,expected] of cases)test(name,()=>{const p=sample();mut(p);assert.equal(validateArchitecturePlan(p).length===0,expected);if(expected)assert.deepEqual(parseArchitecturePlan(JSON.stringify(p)),p);else assert.throws(()=>parseArchitecturePlan(JSON.stringify(p)),/Invalid ArgumentMap/);});
test('non-JSON rejected',()=>assert.throws(()=>parseArchitecturePlan('ordinary prose')));
