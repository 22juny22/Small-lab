import {readFile,writeFile} from 'node:fs/promises';
import {Store} from './store.mjs';
import {applyEvents,notebook} from './engine.mjs';
import {report,runSlot,slotsBetween} from './scheduler.mjs';
import {inspectLegacy} from './legacy.mjs';
import {syncApproved,NotionNotebookProvider} from './sync.mjs';
import {syncCalendar,NotionCalendarProvider} from './calendar.mjs';
const [command,...args]=process.argv.slice(2);const value=name=>{const i=args.indexOf(name);return i>=0?args[i+1]:undefined;};
const commands=['apply','report','notebook','inspect-legacy','slots','dry-run','sync-notebook','sync-calendar'];
if(!commands.includes(command)){console.log('Commands: apply --input JSON [--approve-sync], report, notebook --experiment ID, inspect-legacy --root PATH, slots --from ISO --to ISO, dry-run, sync-notebook --config JSON; optional --state-dir PATH');process.exit(command==='--help'?0:1);}
const store=['inspect-legacy','slots'].includes(command)?null:new Store(value('--state-dir'));
try{
 let result;
 if(command==='apply'){const file=value('--input');if(!file)throw Error('--input required');result=applyEvents(store,JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,'')),{approvedSync:args.includes('--approve-sync')});}
 else if(command==='report')result=report(store);
 else if(command==='notebook'){if(!value('--experiment'))throw Error('--experiment required');result=notebook(store,value('--experiment'));}
 else if(command==='inspect-legacy'){if(!value('--root'))throw Error('--root required; use the actual verified legacy host');result=await inspectLegacy(value('--root'));}
 else if(command==='slots')result=slotsBetween(value('--from'),value('--to'));
 else if(command==='dry-run')result=await runSlot(store,{slot_id:'manual-'+Date.now(),at:new Date().toISOString(),friday:false},async()=>{},{dryRun:true});
 else if(command==='sync-notebook'){const file=value('--config');if(!file)throw Error('--config required; existing Notion schema mapping must be inspected first');const config=JSON.parse(await readFile(file,'utf8'));result=await syncApproved(store,new NotionNotebookProvider(config));}
 else if(command==='sync-calendar'){const file=value('--config');if(!file)throw Error('--config required; existing calendar schema mapping must be inspected first');const config=JSON.parse(await readFile(file,'utf8'));result=await syncCalendar(store,new NotionCalendarProvider(config));}
 else throw Error('Commands: apply --input JSON [--approve-sync], report, notebook --experiment ID, inspect-legacy --root PATH, slots --from ISO --to ISO, dry-run, sync-notebook --config JSON; optional --state-dir PATH');
 const content=typeof result==='string'?result:JSON.stringify(result,null,2);if(value('--out'))await writeFile(value('--out'),content+'\n',{flag:'wx'});else console.log(content);
}catch(e){console.error(e.message);process.exitCode=1;}finally{store?.close();}
