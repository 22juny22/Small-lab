// Small Lab 공통 실행·평가 정책.
// 작업 모드(Quick/Standard/Deep), 회차별 작업 예산(Adaptive Budget), 오류 등급별 처리, 종료 기준을 한곳에서 정한다.
// 개별 스킬의 작업 유형(deep, quick, draft, revise 등)과는 별개의 '실행 품질 모드'다.
export const QUALITY_MODES={
 quick:{label:'Quick',max_revisions:1,review:'brief',auditor:'never',rereview:'changed',style_polish:'minimal',reader_papers:2,dynamic_tasks:2},
 standard:{label:'Standard',max_revisions:2,review:'standard',auditor:'costly',rereview:'changed+affected',style_polish:'user_style',reader_papers:4,dynamic_tasks:4},
 deep:{label:'Deep',max_revisions:3,review:'deep',auditor:'important',rereview:'full_if_needed',style_polish:'detailed',reader_papers:6,dynamic_tasks:8}
};
export const DEFAULT_POLICY={quality_mode:'standard',parallel:true,max_concurrency:4,max_per_role:3,max_per_backend:{'claude-code':3,'codex-cli':2,'chatgpt-plan':2},max_revisions:null,adaptive_budget:true,budgets:[1,0.5,0.25,0.1],incremental_review:true,base_context_chars:60000,dynamic:{max_depth:1,max_tasks:null},run_token_budget:null};
export const BUDGET_TABLE=[
 {round:0,scope:'full',effort:'user',search:'allowed',rewrite:'allowed',rollback:'allowed'},
 {round:1,scope:'major_issues',effort:'down1',search:'if_needed',rewrite:'limited',rollback:'if_needed'},
 {round:2,scope:'changed_areas',effort:'low',search:'limited',rewrite:'forbidden',rollback:'major_only'},
 {round:3,scope:'required_fixes',effort:'minimum',search:'required_only',rewrite:'forbidden',rollback:'critical_only'}
];
const num=(v,d,min,max)=>{const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):d;};
export function normalizePolicy(input={}){
 const p={...DEFAULT_POLICY,...(input||{})};const mode=String(p.quality_mode||'standard').toLowerCase();p.quality_mode=QUALITY_MODES[mode]?mode:'standard';
 const m=QUALITY_MODES[p.quality_mode];p.parallel=p.parallel!==false;p.max_concurrency=num(p.max_concurrency,4,1,16);p.max_per_role=num(p.max_per_role,3,1,16);
 p.max_revisions=p.max_revisions==null||p.max_revisions===''?m.max_revisions:num(p.max_revisions,m.max_revisions,0,10);
 p.budgets=Array.isArray(p.budgets)&&p.budgets.length?p.budgets.map((x,i)=>num(x,DEFAULT_POLICY.budgets[i]??0.1,0.05,1)):DEFAULT_POLICY.budgets;
 p.adaptive_budget=p.adaptive_budget!==false;p.incremental_review=p.incremental_review!==false;p.base_context_chars=num(p.base_context_chars,60000,8000,400000);
 p.max_per_backend={...DEFAULT_POLICY.max_per_backend,...(input?.max_per_backend||{})};
 p.dynamic={max_depth:num(p.dynamic?.max_depth,1,0,3),max_tasks:p.dynamic?.max_tasks==null?m.dynamic_tasks:num(p.dynamic.max_tasks,m.dynamic_tasks,0,30)};
 p.reader_papers=num(input?.reader_papers,m.reader_papers,0,20);p.mode=m;return p;}
// 회차별 예산: 비율, 작업 범위, 추론 수준, 문헌 검색, 전체 재작성, 이전 단계 복귀.
export function budgetFor(policy,round){const r=Math.max(0,round|0);const row=BUDGET_TABLE[Math.min(r,BUDGET_TABLE.length-1)];const rel=policy.adaptive_budget?(policy.budgets[Math.min(r,policy.budgets.length-1)]??0.1):1;
 return {...row,round:r,relative:rel,context_chars:Math.round(policy.base_context_chars*rel)};}
const LEVELS=['minimal','low','medium','high','xhigh','max'];
// 사용자가 고른 모델은 바꾸지 않고, 같은 모델 안에서 추론 수준만 낮춘다. 그 모델이 지원하는 수준 목록이 있으면 그 안에서만 고른다.
export function effortFor(userEffort,round,{adaptive=true,supported=null,exception=false}={}){
 if(!userEffort||!adaptive||exception||round<=0)return userEffort||'';
 const allowed=(supported&&supported.length?supported:LEVELS.slice(1)).filter(x=>LEVELS.includes(x));let i=LEVELS.indexOf(userEffort);if(i<0)return userEffort;
 const target=round===1?i-1:LEVELS.indexOf('low');const want=Math.min(i,Math.max(target,0));
 const pick=allowed.filter(x=>LEVELS.indexOf(x)<=want).sort((a,b)=>LEVELS.indexOf(b)-LEVELS.indexOf(a))[0];return pick||allowed.sort((a,b)=>LEVELS.indexOf(a)-LEVELS.indexOf(b))[0]||userEffort;}
// 문맥을 예산에 맞게 줄인다. 큰 글은 앞부분과 함께 '생략됨(원본 산출물 ID·파일)'을 남긴다. 내용을 지어내거나 요약을 사실처럼 만들지 않는다.
export function fitContext(value,limit){const text=JSON.stringify(value);if(!limit||text.length<=limit)return {value,trimmed:false,chars:text.length};
 const clone=JSON.parse(text);const big=[];(function walk(o,pathName){if(!o||typeof o!=='object')return;for(const [k,v] of Object.entries(o)){const p=pathName?pathName+'.'+k:k;if(typeof v==='string'&&v.length>1200)big.push({o,k,p,len:v.length});else if(v&&typeof v==='object')walk(v,p);}})(clone,'');
 big.sort((a,b)=>b.len-a.len);let total=text.length;for(const b of big){if(total<=limit)break;const keep=Math.max(600,Math.floor(b.len-(total-limit)));if(keep>=b.len)continue;const cut=b.o[b.k].length-keep;b.o[b.k]=b.o[b.k].slice(0,keep)+'\n…[예산 때문에 '+cut+'자 생략: 원문은 해당 산출물 파일에 그대로 있음]';total-=cut;}
 return {value:clone,trimmed:true,chars:JSON.stringify(clone).length};}
// ---- 평가 정책 ----
export const SEVERITY_RANK={Critical:3,Major:2,Minor:1,Suggestion:0};
export function openIssues(review){return (review?.issues||[]).filter(i=>i.status!=='resolved');}
export function issueSignature(i){return [i.severity,i.owner_role,String(i.location||''),String(i.description||'').replace(/\s+/g,' ').slice(0,80)].join('|');}
// 검토 결과 → 다음 행동. 오류 발견 기준과 재작업 결정 기준을 분리한다.
export function decideReview(review,{policy,round,history=[],coverageGuard=true}={}){
 const open=openIssues(review);const by=s=>open.filter(i=>i.severity===s);const critical=by('Critical'),major=by('Major'),minor=by('Minor'),suggestion=by('Suggestion');
 const missing=(review?.coverage||[]).filter(c=>c.status==='missing');const unresolved=(review?.coverage||[]).filter(c=>c.status==='unresolved');
 const blocking=[...critical,...major];const reworkOwners=[...new Set(blocking.map(i=>i.owner_role))];
 const limitations=[...minor.map(i=>'Minor: '+i.description),...suggestion.map(i=>'Suggestion: '+i.description),...unresolved.map(c=>'확인 필요 요구사항 '+c.requirement_id+(c.evidence_excerpt?': '+c.evidence_excerpt:''))];
 const prior=history.map(h=>new Set(openIssues(h).filter(i=>SEVERITY_RANK[i.severity]>=2).map(issueSignature)));const now=new Set(blocking.map(issueSignature));
 const repeated=prior.length>0&&now.size>0&&[...now].every(s=>prior.at(-1).has(s));
 const noProgress=prior.length>0&&now.size>0&&now.size>=prior.at(-1).size&&repeated;
 if(review?.verdict==='blocked'&&!blocking.length&&!missing.length)return {action:'blocked',reason:review.blocker||'검토자가 진행 불가로 판정',critical,major,minor,suggestion,missing,limitations,reworkOwners:[]};
 if(!blocking.length&&!missing.length){return {action:limitations.length?'complete_with_limitations':'complete',critical,major,minor,suggestion,missing,limitations,reworkOwners:[],minorLocal:minor};}
 const maxRev=policy?.max_revisions??2;
 if(round>=maxRev)return {action:critical.length||missing.length?'blocked':'complete_with_limitations',reason:'최대 수정 횟수('+maxRev+'회) 도달',critical,major,minor,suggestion,missing,limitations:[...blocking.map(i=>i.severity+': '+i.description),...missing.map(c=>'누락된 요구사항 '+c.requirement_id),...limitations],reworkOwners:[]};
 if(noProgress)return {action:critical.length||missing.length?'blocked':'complete_with_limitations',reason:'이전 회차와 같은 오류가 반복되어 더 고치지 않음',critical,major,minor,suggestion,missing,limitations:[...blocking.map(i=>i.severity+': '+i.description),...limitations],reworkOwners:[]};
 // 수정 회차가 오를수록 복귀 범위를 줄인다(2차부터 Major 중심, 3차는 Critical 중심).
 const budget=budgetFor(policy||normalizePolicy(),round+1);const scopeIssues=budget.rollback==='critical_only'&&critical.length?critical:blocking;
 return {action:'revise',critical,major,minor,suggestion,missing,limitations,reworkOwners:[...new Set(scopeIssues.map(i=>i.owner_role))],reworkIssues:scopeIssues,budget};}
// 비용이 큰 판단만 감사(Auditor)한다: Critical, 이전 여러 단계로의 복귀, 대규모 재작업.
const UPSTREAM={references:3,reader:3,architect:2,planner:1,writer:1,presenter:0,formatter:0};
export function needsAudit(decision,policy){if(!decision||decision.action!=='revise')return false;const mode=policy?.mode?.auditor||'costly';if(mode==='never')return false;
 const deepest=Math.max(0,...decision.reworkOwners.map(r=>UPSTREAM[r]??0));const costly=decision.critical.length>0||deepest>=2||decision.reworkOwners.length>=3;return mode==='important'?costly||deepest>=1:costly;}
// 최종 상태: 결과물 파일 존재와 품질 검증 완료를 구분한다.
export function finalStatus({decision,deliverable=true,placeholders=0,unsupported=0,failedTasks=0}){
 if(!deliverable)return failedTasks?'failed':'partial';
 if(!decision)return 'partial';
 if(decision.action==='blocked')return 'blocked';
 if(decision.action==='complete'&&!placeholders&&!unsupported&&!failedTasks)return 'completed';
 if(['complete','complete_with_limitations'].includes(decision.action))return 'completed_with_limitations';
 return 'partial';}
export const STATUS_LABEL={completed:'완료',completed_with_limitations:'제한사항이 있는 완료',partial:'부분 완료',blocked:'차단',failed:'실패',cancelled:'취소'};
