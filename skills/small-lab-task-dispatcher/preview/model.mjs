import {selectedCompletion} from '../../../shared/execution/completion.mjs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { modelPlanSchema } from '../scripts/schema.mjs';
import { buildPreview } from '../scripts/render-preview.mjs';

const base=fileURLToPath(new URL('../',import.meta.url));
export function connectionStatus(){return {configured:false,connected:false,provider:'Chat / Codex',model:null,message:'모델 미연결: EXE 업무 실행 창에서 환경과 모델을 선택하세요.'};}
export async function generateDispatch(raw,registry,{env=process.env,transport=fetch,completion}={}){
  if(typeof raw!=='string'||!raw.trim()||raw.length>40000)throw new Error('1~40,000자의 업무 지시를 입력하세요.');
  const guidance=await Promise.all(['SKILL.md','references/data-contract.md','references/routing.md','references/prompt-contract.md'].map(name=>readFile(path.join(base,name),'utf8')));
  const instruction=guidance.join('\n\n')+'\nReturn only the structured model plan JSON. Do not call any tools or execute any task. Sources are USER-001, whose text is the exact original_user_prompt supplied below. Do not return the registry or rewrite the original. The host adds those immutable records. Classify semantically, preserve all source quotes, and perform the coordinator self-check before answering. Never claim independent team-leader review.';
  const body=await selectedCompletion({role:'coordinator',schema:modelPlanSchema,instructions:instruction,prompt:JSON.stringify({original_user_prompt:raw,registry_snapshot:registry})},{completion,transport});
  if(body.status!=='completed')throw new Error(`모델 응답이 완료되지 않았습니다 (${body.status||'unknown'}).`);
  const content=(body.output||[]).flatMap(x=>x.content||[]);
  if(content.some(x=>x.type==='refusal'))throw new Error('모델이 응답을 거절했습니다.');
  const text=content.filter(x=>x.type==='output_text').map(x=>x.text).join('');
  if(!text)throw new Error('모델이 계획 JSON을 반환하지 않았습니다.');
  const payload=JSON.parse(text);
  const result=buildPreview({...payload,schema_version:'1.0',mode:'preview',original_user_prompt:raw,sources:[{source_id:'USER-001',kind:'original',text:raw}],registry_snapshot:registry});
  result.plan.generation={kind:'live-model',provider:body.execution?.provider||'selected-runtime',model:body.model,response_id:body.id,generated_at:new Date().toISOString(),staff_executed:false};
  return result;
}
