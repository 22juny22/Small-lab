// Small Lab 실행 흐름에서 쓰는 진입점: AI가 쓴 콘티를 보정·검사해 저장하고, 승인 후 PPT로 넘긴다.
import fs from 'node:fs';import path from 'node:path';
import {autofix,validatePlan} from './validate.mjs';import {renderStoryboard} from './storyboard.mjs';import {planToSlideSpec} from './handoff.mjs';import {mergeRevision} from './revise.mjs';
import {buildDeck} from '../../../shared/presentation/pptx-engine.mjs';
export const MODE_WORDS=['auto','progress','research','paper','proposal','lecture','defense','revise'];
// "@small-ppt-planner [mode] [request]" 해석
export function parsePlannerCommand(text){const m=String(text||'').trim().match(/^@small-ppt-planner(?:\s+(\S+))?([\s\S]*)$/i);if(!m)return null;let mode='auto',rest=((m[1]||'')+(m[2]||'')).trim();if(m[1]&&MODE_WORDS.includes(m[1].toLowerCase())){mode=m[1].toLowerCase();rest=(m[2]||'').trim();}return {mode,request:rest};}
export function finalizePlan(plan,outDir,{baseDir=null,previous=null,revisionSummary=null}={}){
 if(previous)plan=mergeRevision(previous,plan,revisionSummary||'수정 요청 반영');
 // 그림 경로는 저장 위치가 바뀌어도 열리도록 절대 경로로 바꾼다.
 if(baseDir)for(const a of plan.assets||[])if(a.path&&!path.isAbsolute(a.path))a.path=path.resolve(baseDir,a.path);
 const fixes=autofix(plan);const result=validatePlan(plan,{baseDir});
 plan.validation_results={...(plan.validation_results||{checks:[]}),automatic:{ok:result.ok,errors:result.errors,warnings:result.warnings,autofix_tasks:fixes,checked_at:new Date().toISOString()}};
 fs.mkdirSync(outDir,{recursive:true});const deck_plan=path.join(outDir,'deck_plan.json'),storyboard=path.join(outDir,'storyboard.html');
 fs.writeFileSync(deck_plan,JSON.stringify(plan,null,2));fs.writeFileSync(storyboard,renderStoryboard(plan,{baseDir:baseDir||outDir}));
 return {ok:result.ok,plan,deck_plan,storyboard,errors:result.errors,warnings:result.warnings,autofix_tasks:fixes};}
export function planSummary(plan){return `[콘티] ${plan.title||''}\n핵심 메시지: ${plan.core_message}\n${plan.slides.map(s=>`${s.slide_number}. ${s.title}${s.subtitle?' – '+s.subtitle:''} — ${s.key_message}`).join('\n')}\n다른 팀 요청 ${plan.pending_tasks.length}건 · 가정 ${plan.assumptions.length}건`;}
export function buildApprovedDeck(plan,output,{baseDir=process.cwd()}={}){const r=validatePlan(plan,{baseDir});if(!r.ok)throw Error('콘티 검사를 통과하지 못해 PPT로 넘기지 않음: '+r.errors.slice(0,5).join('; '));const spec=planToSlideSpec(plan,{baseDir});fs.rmSync(output,{force:true});const manifest=buildDeck(spec,output,{baseDir});return {output,slides:manifest.slides.length,spec};}
