// node skills/small-ppt-planner/scripts/cli.mjs <command> ...
//   validate deck_plan.json                 형식·규칙 검사 (오류가 있으면 종료 코드 1)
//   render deck_plan.json storyboard.html    콘티 HTML 만들기
//   finalize deck_plan.json OUTDIR           자동 보정 → 검사 → deck_plan.json + storyboard.html 저장
//   revise deck_plan.json ops.json OUT.json  수정 요청(ops) 적용 + 이력 기록
//   handoff deck_plan.json OUT.pptx          승인된 콘티로 PPT 만들기(scientific-ppt-builder 엔진)
//   analyze-style deck.pptx [...]            사용자 참고 PPT 스타일 요약
import fs from 'node:fs';import path from 'node:path';
import {validatePlan} from './validate.mjs';import {renderStoryboard} from './storyboard.mjs';import {applyRevision} from './revise.mjs';import {finalizePlan,buildApprovedDeck} from './planner.mjs';import {analyzeDeck,summarizeStyle} from './analyze-style.mjs';
const [cmd,...args]=process.argv.slice(2);const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
try{
 if(cmd==='validate'){const r=validatePlan(read(args[0]),{baseDir:path.dirname(path.resolve(args[0]))});console.log(JSON.stringify(r,null,2));if(!r.ok)process.exitCode=1;}
 else if(cmd==='render'){fs.writeFileSync(args[1],renderStoryboard(read(args[0]),{baseDir:path.dirname(path.resolve(args[0]))}));console.log(args[1]);}
 else if(cmd==='finalize'){const r=finalizePlan(read(args[0]),args[1],{baseDir:path.dirname(path.resolve(args[0]))});console.log(JSON.stringify({ok:r.ok,deck_plan:r.deck_plan,storyboard:r.storyboard,errors:r.errors,warnings:r.warnings.length},null,2));if(!r.ok)process.exitCode=1;}
 else if(cmd==='revise'){const plan=applyRevision(read(args[0]),read(args[1]));fs.writeFileSync(args[2],JSON.stringify(plan,null,2));console.log(args[2]);}
 else if(cmd==='handoff'){const r=buildApprovedDeck(read(args[0]),args[1],{baseDir:path.dirname(path.resolve(args[0]))});console.log(JSON.stringify({output:r.output,slides:r.slides}));}
 else if(cmd==='analyze-style'){const decks=args.map(analyzeDeck);console.log(JSON.stringify({summary:summarizeStyle(decks),decks},null,1));}
 else throw Error('Commands: validate | render | finalize | revise | handoff | analyze-style');
}catch(e){console.error(e.message);process.exitCode=1;}
