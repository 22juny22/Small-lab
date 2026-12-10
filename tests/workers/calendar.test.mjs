import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {Store} from '../../shared/workers/store.mjs';
import {mergeCalendar,syncCalendar} from '../../shared/workers/calendar.mjs';
const values={title:'task',deadline:'2026-12-10',priority:'medium',status:'active',category:'research'};
async function fixture(fn){const dir=await mkdtemp(path.join(os.tmpdir(),'small-lab-calendar-'));const s=new Store(dir);try{s.put('task','T1',{...values,task_id:'T1'});s.put('outbox','C1',{sync_id:'C1',task_id:'T1',approved:true,destination:'notion-calendar',status:'pending',attempts:0});await fn(s);}finally{s.close();await rm(dir,{recursive:true,force:true});}}
test('calendar preserves actual remote user changes when no baseline exists',()=>{const result=mergeCalendar(values,{...values,deadline:'2026-12-12'},null);assert.equal(result.merged.deadline,'2026-12-12');assert.equal(result.conflicts.length,0);});
test('calendar detects conflicting local and remote corrections',()=>{const result=mergeCalendar({...values,deadline:'2026-12-11'},{...values,deadline:'2026-12-12'},values);assert.deepEqual(result.conflicts,['deadline']);});
test('an unknown remote baseline cannot reopen an explicitly completed task',()=>{assert.ok(mergeCalendar({...values,status:'done'},values,null).conflicts.includes('status'));});
test('calendar sync verifies write and records actual page mapping, no duplicate request',()=>fixture(async s=>{let writes=0;const provider={find:async()=>({id:'page',values:{...values,deadline:'2026-12-12'}}),upsert:async()=>{writes++;return {id:'page',url:'https://example.invalid'};},read:async()=>({id:'page',values:{...values,deadline:'2026-12-12'}})};await syncCalendar(s,provider);await syncCalendar(s,provider);assert.equal(writes,1);assert.equal(s.get('task','T1').deadline,'2026-12-12');assert.equal(s.get('calendar-map','T1').page_id,'page');}));
test('calendar conflict never overwrites remote or local values',()=>fixture(async s=>{s.put('calendar-map','T1',{last_synced:values});s.put('task','T1',{...s.get('task','T1'),deadline:'2026-12-11'});let writes=0;await syncCalendar(s,{find:async()=>({id:'page',values:{...values,deadline:'2026-12-12'}}),upsert:async()=>{writes++;}});assert.equal(writes,0);assert.equal(s.get('outbox','C1').status,'conflict');assert.equal(s.get('task','T1').deadline,'2026-12-11');}));
test('calendar does not clobber a local user edit made during the remote request',()=>fixture(async s=>{await syncCalendar(s,{find:async()=>null,upsert:async()=>{s.put('task','T1',{...s.get('task','T1'),deadline:'2026-12-15'});return {id:'page'};},read:async()=>({id:'page',values})});assert.equal(s.get('task','T1').deadline,'2026-12-15');assert.equal(s.get('outbox','C1').status,'needs_reconciliation');}));
