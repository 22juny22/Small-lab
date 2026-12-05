import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixture, raw } from '../tests/task-dispatcher/fixture.mjs';
import { buildPreview } from '../skills/small-lab-task-dispatcher/scripts/render-preview.mjs';

// Explicitly synthetic example only. Never substitute private request content here.
const directory = fileURLToPath(new URL('../examples/task-dispatcher-demo/', import.meta.url));
const result = buildPreview(await fixture());
await mkdir(directory, {recursive:true});
for (const [name, content] of [['request.txt',raw],['dispatch-plan.json',JSON.stringify(result.plan,null,2)+'\n'],['dispatch-preview.md',result.markdown]]) await writeFile(path.join(directory,name),content,{encoding:'utf8',flag:'wx'});
console.log('Synthetic preview generated. No research or assigned task was performed.');
