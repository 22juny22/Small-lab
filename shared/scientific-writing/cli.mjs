import {readFile,writeFile} from 'node:fs/promises';
import {Store} from '../workers/store.mjs';
import {createManuscript,saveVersion,getWorkspace,addRecord,importReaderEvidence,auditPreservation} from './workspace.mjs';
import {verifyDOI,saveReference,numberCitations,exportReferences} from './references.mjs';
import {discoverReferences} from './discovery.mjs';
import {generate} from './model.mjs';
const [command,file,...args]=process.argv.slice(2);
if(!command||command==='--help'){console.log('node shared/scientific-writing/cli.mjs <create|save|record|reader-import|show|generate|discover|doi|citations|export|audit> <input.json> [--state-dir PATH]\ndiscover accepts {query,limit} with public search terms only. Other workspace commands include manuscript_id; export also format and output. No command publishes manuscripts. Model generation creates a proposal, not a saved manuscript version.');}else{
 const i=args.indexOf('--state-dir'),s=new Store(i>=0?args[i+1]:undefined);
 try{const v=JSON.parse(await readFile(file,'utf8'));let result;
 switch(command){case'create':result=createManuscript(s,v);break;case'save':result=saveVersion(s,v);break;case'record':result=addRecord(s,v.manuscript_id,v.kind,v.record);break;case'reader-import':result=importReaderEvidence(s,v.manuscript_id,v.records,v.source_artifact);break;case'show':result=getWorkspace(s,v.manuscript_id);break;case'generate':result=await generate(s,v);break;case'discover':result=await discoverReferences(v.query,{limit:v.limit??10});break;case'doi':result=saveReference(s,v.manuscript_id,await verifyDOI(v.doi));break;case'citations':result=numberCitations(s,v.manuscript_id,v.text);break;case'export':{const text=exportReferences(getWorkspace(s,v.manuscript_id).reference,v.format);await writeFile(v.output,text,'utf8');result={saved:v.output};break;}case'audit':result=auditPreservation(v.source,v.revised,v);break;default:throw Error('Unknown command');}
 console.log(JSON.stringify(result,null,2));}catch(e){console.error(e.message);process.exitCode=1;}finally{s.close();}
}
