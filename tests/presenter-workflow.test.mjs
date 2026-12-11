import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {executeUnified} from '../shared/execution/workflow.mjs';import {readZip} from '../shared/presentation/zip.mjs';
const reply=obj=>({status:'completed',id:'resp-'+Math.random(),model:'fake',output:[{content:[{type:'output_text',text:JSON.stringify(obj)}]}]});
const deck={title:'캐소드 검토',design_profile_id:'research_standard',user_style_version:'2.0',include_speaker_notes:false,slides:[{slide_id:'S1',section_id:'1',section_title:'캐소드 선택',slide_subtitle:'기준',objects:[{id:'body',role:'body',bounds:[.6,1.4,8.8,2],bullet:true,font_size:14,paragraphs:['LaB₆ 가드링 캐소드',[{text:'기준선 ',bold:true},{text:'확인 필요'}]]}]}]};
function fake(calls,{badFirstDeck=false}={}){let decks=0;return async({role})=>{calls.push(role);
 if(role==='coordinator')return reply({project_goal:'UEM 캐소드 검토 PPT',requirements:[{requirement_id:'R1',description:'PPT 제작',original_source_excerpt:'PPT로 만들어',explicit_or_inferred:'explicit',inference_reason:''}],assigned_roles:['writer','presenter','reviewer'],unassigned_tasks:[],questions:[],team_prompts:[]});
 if(role==='writer')return reply({completed_text:'S1 캐소드 선택\n- LaB6 가드링 캐소드',unresolved_questions:[],writer_workflow:{artifact_kind:'manuscript',operation:'draft',style_requested:false,style_status:'not_requested',style_source_refs:[],style_rules:[]}});
 if(role==='presenter'){decks++;if(badFirstDeck&&decks===1)return reply({completed_text:JSON.stringify({title:'x',slides:[{slide_id:'S1',objects:[{id:'b',bounds:[9,2,4,1],text:'off'}]}]}),unresolved_questions:[]});return reply({completed_text:JSON.stringify(deck),unresolved_questions:[]});}
 if(role==='reviewer')return reply({verdict:'pass',issues:[],coverage:[{requirement_id:'R1',status:'satisfied',evidence_excerpt:'S1'}]});
 throw Error('unexpected role '+role);};}
const sel={environment:'claude-code',model:'sonnet'};
const connections={environments:[{id:'claude-code',backend:'claude-code',available:true,models:[{id:'sonnet'}],executable:'claude'}],roles:[]};
async function run(opts){const root=fs.mkdtempSync(path.join(os.tmpdir(),'sl-'));const out=path.join(root,'out'),outputRoot=path.join(root,'결과물');const calls=[];
 const final=await executeUnified({original_user_prompt:'캐소드 비교 PPT로 만들어 줘',mode:'execute',roles:{coordinator:sel,writer:sel,reviewer:sel},output_root:outputRoot},out,{connections,completionOverride:fake(calls,opts),projectRoot:root});return {final,calls,outputRoot};}
test('a PPT request goes writer → presenter → reviewer and delivers a .pptx to the output folder',async()=>{const {final,calls,outputRoot}=await run();
 assert.equal(final.status,'completed',final.error||final.output);assert.deepEqual(calls,['coordinator','writer','presenter','reviewer']);
 const file=final.output_files.pptx_file;assert.ok(file.startsWith(outputRoot)&&file.endsWith('.pptx'),file);assert.match(final.output,/PPT 파일/);
 const z=readZip(fs.readFileSync(file));assert.match(z.get('ppt/slides/slide1.xml').toString(),/가드링/);});
test('an invalid slide spec is retried once with the build error',async()=>{const {final,calls}=await run({badFirstDeck:true});assert.equal(calls.filter(c=>c==='presenter').length,2);assert.ok(final.output_files.pptx_file);});
