import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {prepare,attachPlan,createWritingBridge} from './entry.mjs';
const project=fileURLToPath(new URL('../../',import.meta.url));
const [command,input,arg]=process.argv.slice(2);
try{let out;if(command==='prepare'){
 const config=JSON.parse(await fs.readFile(arg?path.resolve(arg):fileURLToPath(new URL('./source.json',import.meta.url)),'utf8'));
 out=await prepare(project,await fs.readFile(path.resolve(input),'utf8'),{config});
}else if(command==='attach')out=await attachPlan(path.resolve(input),JSON.parse(await fs.readFile(path.resolve(arg),'utf8')));
else if(command==='writing-run')out=await createWritingBridge(project,path.resolve(input),arg?JSON.parse(await fs.readFile(path.resolve(arg),'utf8')):{});
else throw Error('Usage: cli.mjs prepare raw.txt [source-config.json] | attach ENTRY-DIR analyzed-plan.json | writing-run ENTRY-DIR [options.json]');
console.log(JSON.stringify(out,null,2));}catch(e){console.error(e.message);process.exitCode=1;}
