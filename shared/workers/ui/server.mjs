import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {Store,id,kstDate} from '../store.mjs';
import {applyEvents,notebook} from '../engine.mjs';
import {report} from '../scheduler.mjs';
import {modelStatus,interpret} from '../model.mjs';
import {readdir,mkdir,writeFile} from 'node:fs/promises';
import {createManuscript,saveVersion,getWorkspace,addRecord} from '../../scientific-writing/workspace.mjs';
import {generate} from '../../scientific-writing/model.mjs';
import {captureUsage,exportUsage,usageSummary} from '../../office/usage.mjs';
import {listRuns,readRun,createRun} from '../../collaboration/engine.mjs';
import {executeRun} from '../../collaboration/runner.mjs';
import {PaperScheduler} from '../../paper-scheduler/scheduler.mjs';
const collaborationRoot=fileURLToPath(new URL('../../../.small-lab-runs/collaboration/',import.meta.url));
const inboxDir=fileURLToPath(new URL('../../../.small-lab-runs/office/inbox/',import.meta.url));
async function inbox(){try{const files=(await readdir(inboxDir)).filter(f=>f.endsWith('.json'));return (await Promise.all(files.map(f=>readFile(path.join(inboxDir,f),'utf8').then(JSON.parse).catch(()=>null)))).filter(Boolean);}catch{return [];}}
export function createWorkersServer({stateDir,env=process.env,transport=fetch,modelCompletion,collaborationDir=collaborationRoot,paperScheduler=new PaperScheduler(stateDir?{stateDir:path.join(stateDir,'paper-scheduler')}:{})}={}){
 const store=new Store(stateDir),token=randomBytes(24).toString('hex');const folder=fileURLToPath(new URL('./',import.meta.url));
 const snapshot=()=>Object.fromEntries(['project','task','experiment','run','entry','revision','file','pending','handoff','outbox','report','slot','system'].map(k=>[k,store.all(k)]));
 const server=http.createServer(async(req,res)=>{
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'");res.setHeader('X-Content-Type-Options','nosniff');
  try{
   const host=req.headers.host||'';if(!/^(127\.0\.0\.1|localhost):\d+$/.test(host))return reply(403,{error:'Local host only'});const u=new URL(req.url,'http://'+host);
   if(req.method==='GET'&&u.pathname==='/api/collaboration'){const run=u.searchParams.get('run');if(run&&!/^[A-Za-z0-9_-]+$/.test(run))return reply(400,{error:'Invalid run id'});return reply(200,run?readRun(collaborationDir,run):{csrf:token,runs:listRuns(collaborationDir),model:{configured:false,message:'실행은 EXE의 업무 지시 창을 사용하세요.'}});}
   if(req.method==='GET'&&u.pathname==='/api/state')return reply(200,{csrf:token,model:modelStatus(env),kst_today:kstDate(),state:snapshot(),report:report(store)});
   if(req.method==='GET'&&u.pathname==='/api/papers')return reply(200,{csrf:token,...await paperScheduler.status()});
   if(req.method==='GET'&&u.pathname==='/api/papers/models')return reply(200,await paperScheduler.models());
   if(req.method==='GET'&&u.pathname==='/api/notebook')return reply(200,{markdown:notebook(store,u.searchParams.get('experiment'))});
   if(req.method==='GET'&&u.pathname==='/api/writing')return reply(200,u.searchParams.has('manuscript')?getWorkspace(store,u.searchParams.get('manuscript')):{csrf:token,model:modelStatus(env),manuscripts:store.all('manuscript'),inbox:await inbox(),usage:usageSummary(store)});
   if(req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-small-lab-token']!==token)return reply(403,{error:'Origin/token mismatch'});
    let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>1000000)return reply(413,{error:'Request too large'});}const data=JSON.parse(raw);
    if(u.pathname==='/api/collaboration/start'){
     return reply(410,{error:'별도 API 실행 기능은 제거되었습니다. EXE 업무 실행 창에서 Chat 또는 Codex를 사용하세요.'});
    }
    if(u.pathname==='/api/writing/create')return reply(200,createManuscript(store,data));
    if(u.pathname==='/api/papers/enabled')return reply(200,await paperScheduler.setEnabled(data.enabled));
    if(u.pathname==='/api/papers/model')return reply(200,await paperScheduler.setModel(data));
    if(u.pathname==='/api/writing/save')return reply(200,saveVersion(store,data));
    if(u.pathname==='/api/writing/record')return reply(200,addRecord(store,data.manuscript_id,data.kind,data.record));
    if(u.pathname==='/api/writing/generate')return reply(200,await generate(store,data,{env,transport,completion:modelCompletion}));
    if(u.pathname==='/api/propose'){
     if(typeof data.text!=='string'||!data.text.trim()||data.text.length>30000)throw Error('1..30000 characters required');
     const source={id:id('MSG'),raw:data.text,actor:'user',received_at:new Date().toISOString()};
     store.tx(()=>{store.source(source);store.put('pending',source.id,{source,reason:'Awaiting semantic interpretation',status:'pending'});});
     try{const proposal=await interpret(data.worker,source,{...snapshot(),kst_today:kstDate(),selected_experiment_id:data.experiment_id||null},{env,transport,completion:modelCompletion,onUsage:r=>captureUsage(store,r,data.worker==='scheduler'?'operations-2':'experiment-0')});await exportUsage(store);return reply(200,{source,...proposal});}catch(e){return reply(503,{error:e.message,source_message_id:source.id,preserved:true});}
    }
    if(u.pathname==='/api/apply'){
     if(data.source?.actor!=='user')throw Error('This panel accepts direct user sources only');const result=applyEvents(store,{source:data.source,events:data.events},{approvedSync:data.approved_sync===true});
     if(store.get('pending',data.source.id))store.tx(()=>store.put('pending',data.source.id,{...store.get('pending',data.source.id),status:'applied'}));return reply(200,result);
    }
    if(u.pathname==='/api/report'){const result=report(store);store.tx(()=>store.put('report',result.report_id,result));return reply(200,result);}return reply(404,{error:'Not found'});
   }
   const file={'/':'index.html','/app.js':'app.js','/style.css':'style.css','/writing':'writing.html','/writing.js':'writing.js','/collaboration':'collaboration.html','/collaboration.js':'collaboration.js','/papers':'papers.html','/papers.js':'papers.js'}[u.pathname];if(req.method!=='GET'||!file)return reply(404,{error:'Not found'});const bytes=await readFile(path.join(folder,file));res.writeHead(200,{'Content-Type':file.endsWith('js')?'text/javascript; charset=utf-8':file.endsWith('css')?'text/css; charset=utf-8':'text/html; charset=utf-8'});res.end(bytes);
  }catch(e){reply(400,{error:e.message});}
 });server.on('listening',()=>paperScheduler.start());server.on('close',()=>{paperScheduler.stop();store.close();});return server;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const i=process.argv.indexOf('--port');const port=i<0?4318:Number(process.argv[i+1]);createWorkersServer().listen(port,'127.0.0.1',()=>console.log('Small Lab workers: http://127.0.0.1:'+port));}
