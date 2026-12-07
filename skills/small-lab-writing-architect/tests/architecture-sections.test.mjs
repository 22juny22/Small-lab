import test from 'node:test';
import assert from 'node:assert/strict';
import {SECTION_CHECKS,parseArchitectRequest,validateSectionDesign} from '../../../shared/scientific-writing/architecture-sections.mjs';
function fixture(section){return {mode:"deep",paragraphs:[{paragraph_id:"P1"}],evidence:[{id:"E1"}],unresolved_issues:[{question:"Data not supplied"}],section_design:{section_type:section,maturity:"provisional",scope:"Synthetic fixture",checks:SECTION_CHECKS[section].map(check_id=>({check_id,status:"unresolved",reason:"No original supplied",paragraph_ids:["P1"],evidence_ids:["E1"],unresolved_issue_indices:[0]}))}};}
for(const section of Object.keys(SECTION_CHECKS))test('profile '+section,()=>assert.deepEqual(validateSectionDesign(fixture(section),{required:true,expectedSection:section}),[]));
const mutations=[["missing check",p=>p.section_design.checks.pop()],
["duplicate check",p=>p.section_design.checks.push(p.section_design.checks[0])],
["unresolved without issue",p=>p.section_design.checks[0].unresolved_issue_indices=[]],
["unknown evidence",p=>p.section_design.checks[0].evidence_ids=["E999"]],
["addressed no paragraph",p=>{p.section_design.checks[0].status="addressed";p.section_design.checks[0].paragraph_ids=[]}],
["unsupported profile",p=>p.section_design.section_type="methods"],
["invalid maturity",p=>p.section_design.maturity="evidence-grounded"],
["unknown issue",p=>p.section_design.checks[0].unresolved_issue_indices=[9]]];
for(const [name,mut] of mutations)test(name,()=>{const p=fixture('results');mut(p);assert.ok(validateSectionDesign(p,{required:true}).length);});
test('legacy compatibility and new required profile',()=>{assert.deepEqual(validateSectionDesign({}),[]);assert.ok(validateSectionDesign({},{required:true}).length);});
test('explicit mismatches',()=>{assert.ok(validateSectionDesign(fixture('results'),{expectedSection:'discussion'}).length);assert.ok(validateSectionDesign(fixture('results'),{expectedMode:'compact'}).length);});
test('command parsing',()=>{assert.deepEqual(parseArchitectRequest('@small-writing-architect compact results-discussion 설명'),{section:'results-discussion',mode:'compact'});assert.deepEqual(parseArchitectRequest('@small-writing-architect results deep 설명'),{section:'results',mode:'deep'});assert.equal(parseArchitectRequest('논문의 결과 구조를 짜줘').section,null);assert.equal(parseArchitectRequest('@small-writing-architect methods').section,null);assert.throws(()=>parseArchitectRequest('@small-writing-architect results discussion'),/Conflicting/);});
