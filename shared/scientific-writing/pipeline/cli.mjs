import {readFile} from 'node:fs/promises';
import {Store,id,hash} from '../../workers/store.mjs';
import {getWorkspace} from '../workspace.mjs';
import {initPipeline,nextStage,submitStage,blockPipeline} from './pipeline.mjs';
const [cmd,file,...args]=process.argv.slice(2);
if(!cmd||cmd==='--help'){console.log('node shared/scientific-writing/pipeline/cli.mjs <create|show|next|submit|block> input.json [--state-dir PATH]');}
else {
 const i=args.indexOf('--state-dir');const s=new Store(i>=0?args[i+1]:undefined);
 try {
  const v=JSON.parse(await readFile(file,'utf8'));const kind='writing-pipeline';let result;
  if(cmd==='create'){
   const workspace=v.manuscript_id?getWorkspace(s,v.manuscript_id):null;
   if(workspace&&workspace.manuscript.original_user_prompt!==v.original_user_prompt)throw Error('Original prompt differs from linked manuscript');
   const r=initPipeline({...v,run_id:id('WP'),base_manuscript_version:workspace?.manuscript.current_version??null});
   result=s.tx(()=>s.put(kind,r.run_id,r));
  }else {
   const load=()=>{const r=s.get(kind,v.run_id);if(!r)throw Error('Pipeline not found');return r;};
   if(cmd==='show')result=load();
   else if(cmd==='next')result=nextStage(load());
   else if(cmd==='submit'||cmd==='block')result=s.tx(()=>{
    const run=load();
    if(cmd==='submit'&&run.manuscript_id&&getWorkspace(s,run.manuscript_id).manuscript.current_version!==run.base_manuscript_version)throw Error('Linked manuscript changed; inspect conflict before starting a new run');
    const actualHash=cmd==='submit'?hash(v.artifact):null;
    if(cmd==='submit'&&v.artifact_hash&&v.artifact_hash!==actualHash)throw Error('Artifact hash mismatch');
    const out=cmd==='submit'?submitStage(run,{...v,artifact_hash:actualHash,submitted_at:new Date().toISOString()}):blockPipeline(run,v);
    const eventKey=out.run_id+':'+out.version;
    if(s.get('writing-pipeline-event',eventKey))throw Error('Pipeline event already exists');
    s.put('writing-pipeline-event',eventKey,cmd==='submit'?out.history.at(-1):{type:'blocked',reason:v.reason});
    return s.put(kind,out.run_id,out);
   });
   else throw Error('Unknown command');
  }
  console.log(JSON.stringify(result,null,2));
 }catch(e){console.error(e.message);process.exitCode=1;}finally{s.close();}
}
