import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveWriterWorkflow,resolveWriterMode,normalizeStyleRequirements,validateWriterArtifact} from './writer-modes.mjs';
const mk=(changes={})=>({completed_text:"Synthetic manuscript",unresolved_questions:[],writer_workflow:{artifact_kind:"manuscript",operation:"draft",style_requested:false,style_status:"not_requested",style_source_refs:[],style_rules:[],...changes}});
const rejects=(a,opt)=>{try{validateWriterArtifact(a,opt);return false}catch{return true}};
const cases=[["compose style draft",()=>resolveWriterWorkflow("korean","@small-writing-korean style draft 작성").operation==="draft"&&resolveWriterWorkflow("korean","@small-writing-korean style draft 작성").style_requested],
["compose reverse order",()=>resolveWriterWorkflow("translator","@small-writing-english revise style 수정").operation==="revise"&&resolveWriterWorkflow("translator","@small-writing-english revise style 수정").style_requested],
["style only",()=>resolveWriterMode("translator","@small-writing-english style 분석")==="style"],
["natural request",()=>resolveWriterMode("korean","이 문체를 참고해서 작성해줘")===null],
["pipeline remains draft",()=>resolveWriterMode("translator","style 분석", {stageMode:"english"})==="draft"],
["normal style requirements",()=>JSON.stringify(normalizeStyleRequirements({english:true}))===JSON.stringify({korean:false,english:true})],
["plain draft accepted",()=>validateWriterArtifact(mk(),{requireManuscript:true}).operation==="draft"],
["style profile rejected by stage",()=>rejects(mk({artifact_kind:"style_profile",operation:"style",style_requested:true,style_status:"analysis_only"}),{requireManuscript:true})],
["requested style cannot skip",()=>rejects(mk(),{requireManuscript:true,requireStyle:true})],
["applied style accepted",()=>validateWriterArtifact(mk({style_requested:true,style_status:"applied",style_source_refs:["sample-1"],style_rules:["direct verbs"]}),{requireManuscript:true,requireStyle:true}).style_status==="applied"],
["fake applied no source rejected",()=>rejects(mk({style_requested:true,style_status:"applied",style_rules:["direct verbs"]}),{requireManuscript:true})],
["missing source cannot advance",()=>rejects({...mk({style_requested:true,style_status:"unavailable"}),unresolved_questions:["Missing sample"]},{requireManuscript:true})],
["direct missing source disclosed",()=>validateWriterArtifact({...mk({style_requested:true,style_status:"unavailable"}),unresolved_questions:["Missing sample"]}).style_status==="unavailable"],
["style analysis only direct accepted",()=>validateWriterArtifact(mk({artifact_kind:"style_profile",operation:"style",style_requested:true,style_status:"analysis_only"})).artifact_kind==="style_profile"],
["manuscript metadata missing rejected",()=>rejects({completed_text:"synthetic"},{requireManuscript:true})]];
for(const [name,fn] of cases)test(name,()=>assert.equal(fn(),true));
