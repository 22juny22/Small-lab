import {mkdir,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {kstDate} from '../workers/store.mjs';
const project=fileURLToPath(new URL('../../',import.meta.url));
export function captureUsage(store,response,member_id){
 const usage=response?.usage;if(!response?.id||!member_id||!usage||!Number.isSafeInteger(usage.input_tokens)||!Number.isSafeInteger(usage.output_tokens)||usage.input_tokens<0||usage.output_tokens<0||!Number.isSafeInteger(usage.input_tokens+usage.output_tokens))return null;
 const existing=store.get('token-receipt',response.id);if(existing)return existing;
 const receipt={response_id:response.id,member_id,provider:response.execution?.provider||'selected-runtime',model:response.model||null,date:kstDate(),recorded_at:new Date().toISOString(),input_tokens:usage.input_tokens,output_tokens:usage.output_tokens,total_tokens:usage.input_tokens+usage.output_tokens,cached_input_tokens:usage.input_tokens_details?.cached_tokens??usage.cached_input_tokens??null};
 store.tx(()=>{if(!store.get('token-receipt',response.id))store.put('token-receipt',response.id,receipt);});return receipt;
}
export function usageSummary(store,date=kstDate()){
 const receipts=store.all('token-receipt').filter(r=>r.date===date);const by_member={};for(const r of receipts)by_member[r.member_id]=(by_member[r.member_id]||0)+r.total_tokens;
 let defaults={dark_circle_threshold:50000,heavy_threshold:100000};try{const configured=JSON.parse(readFileSync(path.join(project,'config','office-settings.json'),'utf8')).fatigue;if(Number.isSafeInteger(configured.dark_circle_threshold)&&configured.dark_circle_threshold>0&&Number.isSafeInteger(configured.heavy_threshold)&&configured.heavy_threshold>=configured.dark_circle_threshold)defaults=configured;}catch{}
 const settings=store.get('office-settings','fatigue')||defaults;
 return {schema_version:1,date,recorded_at:new Date().toISOString(),observed:receipts.length>0,total_tokens:receipts.reduce((s,r)=>s+r.total_tokens,0),by_member,dark_circle_threshold:settings.dark_circle_threshold,heavy_threshold:settings.heavy_threshold,account_quota_label:store.get('account-usage','latest')?.display_label||'계정 토큰: 조회 불가',account_quota_observed_at:store.get('account-usage','latest')?.observed_at||null,scope:'Only locally observed Chat and Codex response usage. Not ChatGPT account token balance or all Codex usage.'};
}
export async function exportUsage(store,file=path.join(project,'.small-lab-runs','office','usage-summary.json')){const value=usageSummary(store);await mkdir(path.dirname(file),{recursive:true});const temporary=file+'.'+randomUUID()+'.tmp';await writeFile(temporary,JSON.stringify(value,null,2));await rename(temporary,file);return value;}
