// 의존성 그래프(DAG) 기반 업무 실행기.
// - 선행 업무가 끝난 업무부터, 서로 의존하지 않는 업무는 동시에 실행한다(전체 동기화 장벽 없음).
// - 동시 실행 수를 전체·역할(담당자)·실행 환경(AI 서비스)별로 제한한다.
// - 실행 중에도 업무를 추가할 수 있고(동적 배정), 같은 key의 업무는 한 번만 만든다(중복 실행 방지).
// - 순환 의존성은 추가 시점에 거부한다. 개별 업무 실패는 그 업무에 '꼭 필요한' 후속 업무만 멈추고,
//   독립 업무와 '있으면 쓰는' 후속 업무(soft dependency)는 계속 진행한다.
// - 전체 취소·개별 취소를 지원한다. 이미 실행 중인 업무는 취소 신호(AbortSignal)를 받고, 결과는 보존한다.
export const TERMINAL=new Set(['completed','failed','skipped','cancelled']);
export class TaskGraph{
 constructor({maxConcurrent=4,perRole=3,perBackend={},roleLimits={},onChange=()=>{},sequential=false}={}){
  this.limits={total:sequential?1:Math.max(1,maxConcurrent|0),perRole:Math.max(1,perRole|0),perBackend,roleLimits};
  this.nodes=new Map();this.keys=new Map();this.onChange=onChange;this.controller=new AbortController();this.waiters=[];this.running=0;this.peak=0;this.started=false;this.followups=0;this.log=[];
 }
 get signal(){return this.controller.signal;}
 // node: {id,key?,role,backend?,deps:[ids],softDeps:[ids],priority?,run:async(ctx)=>value,label?}
 add(node){
  if(this.controller.signal.aborted)throw Error('전체 업무가 취소되었습니다.');
  if(node.key&&this.keys.has(node.key))return this.nodes.get(this.keys.get(node.key));
  const id=node.id||('N'+(this.nodes.size+1));if(this.nodes.has(id))throw Error('중복 업무 ID: '+id);
  const deps=[...new Set(node.deps||[])],soft=[...new Set(node.softDeps||[])];
  for(const d of [...deps,...soft])if(!this.nodes.has(d))throw Error('알 수 없는 선행 업무: '+d);
  const n={...node,id,deps,softDeps:soft,status:'waiting',priority:node.priority??0,result:undefined,error:null,added_at:Date.now(),started_at:null,ended_at:null,controller:new AbortController()};
  this.nodes.set(id,n);if(node.key)this.keys.set(node.key,id);this.emit(n,'added');this.pump();return n;
 }
 // 실행 전인 업무에 선행 업무를 더한다(예: 문헌 검색 뒤 새로 생긴 논문별 Reader를 Architect가 기다리게).
 addDependency(id,dep,{soft=false}={}){const n=this.nodes.get(id);if(!n)throw Error('알 수 없는 업무: '+id);if(!this.nodes.has(dep))throw Error('알 수 없는 선행 업무: '+dep);if(n.status!=='waiting')return false;
  if(this.reaches(dep,id))throw Error('순환 의존성: '+id+' ↔ '+dep);(soft?n.softDeps:n.deps).includes(dep)||(soft?n.softDeps:n.deps).push(dep);return true;}
 reaches(from,to){const seen=new Set(),stack=[from];while(stack.length){const x=stack.pop();if(x===to)return true;if(seen.has(x))continue;seen.add(x);const n=this.nodes.get(x);if(n)stack.push(...n.deps,...n.softDeps);}return false;}
 cancel(id,reason='사용자 취소'){const n=this.nodes.get(id);if(!n||TERMINAL.has(n.status))return false;if(n.status==='running'){n.controller.abort(reason);n.cancel_requested=reason;return true;}n.status='cancelled';n.error=reason;n.ended_at=Date.now();this.emit(n,'cancelled');this.pump();return true;}
 cancelAll(reason='전체 취소'){this.controller.abort(reason);for(const n of this.nodes.values())if(!TERMINAL.has(n.status))this.cancel(n.id,reason);this.pump();}
 emit(n,event){this.log.push({at:Date.now(),id:n.id,role:n.role,event,status:n.status});try{this.onChange(n,event,this);}catch{}}
 runningBy(f){let k=0;for(const n of this.nodes.values())if(n.status==='running'&&f(n))k++;return k;}
 depsState(n){for(const d of n.deps){const s=this.nodes.get(d).status;if(s==='failed'||s==='skipped'||s==='cancelled')return 'broken';if(s!=='completed')return 'wait';}for(const d of n.softDeps)if(!TERMINAL.has(this.nodes.get(d).status))return 'wait';return 'ready';}
 canStart(n){if(this.running>=this.limits.total)return false;const roleCap=this.limits.roleLimits[n.role]??this.limits.perRole;if(this.runningBy(x=>x.role===n.role)>=roleCap)return false;const b=n.backend&&this.limits.perBackend[n.backend];if(b&&this.runningBy(x=>x.backend===n.backend)>=b)return false;return true;}
 pump(){if(!this.started)return;let changed=true;while(changed){changed=false;
   const waiting=[...this.nodes.values()].filter(n=>n.status==='waiting').sort((a,b)=>b.priority-a.priority||a.added_at-b.added_at);
   for(const n of waiting){const st=this.depsState(n);if(st==='broken'){n.status='skipped';n.error='선행 업무가 완료되지 않아 실행하지 않음: '+n.deps.filter(d=>this.nodes.get(d).status!=='completed').join(', ');n.ended_at=Date.now();this.emit(n,'skipped');changed=true;continue;}
    if(st==='ready'&&this.canStart(n)){this.start(n);changed=true;}}}
  if(!this.followups&&this.running===0&&[...this.nodes.values()].every(n=>TERMINAL.has(n.status))){const w=this.waiters;this.waiters=[];for(const f of w)f();}}

 start(n){n.status='running';n.started_at=Date.now();this.running++;this.peak=Math.max(this.peak,this.running);this.emit(n,'started');
  const deps=Object.fromEntries([...n.deps,...n.softDeps].map(d=>[d,this.nodes.get(d)]));const signal=n.controller.signal;
  Promise.resolve().then(()=>n.run({deps,graph:this,signal,node:n})).then(async v=>{n.result=v;
   // 후속 처리(예: 찾은 논문별 Reader 추가)가 끝날 때까지 '실행 중'으로 둔다. 그래야 뒤 업무가 새 선행 업무를 놓치지 않는다.
   if(!n.cancel_requested&&n.onComplete){this.followups++;try{await n.onComplete(v,this,n);}catch(e){n.followup_error=e.message;}finally{this.followups--;}}
   n.status=n.cancel_requested?'cancelled':'completed';},e=>{n.error=e?.message||String(e);n.status=n.cancel_requested||signal.aborted?'cancelled':'failed';})
   .then(()=>{n.ended_at=Date.now();this.running--;this.emit(n,n.status);this.pump();});}
 run(){this.started=true;return new Promise(resolve=>{this.waiters.push(()=>resolve(this.summary()));this.pump();});}
 summary(){const nodes=[...this.nodes.values()];return {peak_concurrency:this.peak,counts:nodes.reduce((m,n)=>(m[n.status]=(m[n.status]||0)+1,m),{}),nodes:nodes.map(n=>({id:n.id,role:n.role,label:n.label||'',status:n.status,error:n.error,deps:n.deps,soft_deps:n.softDeps,ms:n.started_at&&n.ended_at?n.ended_at-n.started_at:null}))};}
}
