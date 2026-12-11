// node shared/presentation/cli.mjs build spec.json output.pptx
import fs from 'node:fs';import path from 'node:path';import {buildDeck} from './pptx-engine.mjs';
const [op,spec,out]=process.argv.slice(2);
try{if(op!=='build'||!spec||!out)throw Error('Usage: cli.mjs build spec.json output.pptx');const m=buildDeck(JSON.parse(fs.readFileSync(spec,'utf8')),out,{baseDir:path.dirname(path.resolve(spec))});console.log(JSON.stringify({output:out,slides:m.slides.length}));}catch(e){console.error(e.message);process.exitCode=1;}
