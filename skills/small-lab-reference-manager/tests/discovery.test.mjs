import test from 'node:test';
import assert from 'node:assert/strict';
import {discoverReferences} from '../../../shared/scientific-writing/discovery.mjs';
const fixture={"message":{"total-results":4,"items":[{"DOI":"10.1234/ABC","title":["Synthetic paper"],"author":[{"family":"Test"}],"issued":{"date-parts":[[2025]]}},{"DOI":"10.1234/abc","title":["duplicate"]},{"DOI":"invalid","title":["invalid"]},{"DOI":"10.1234/xyz","title":["Other version"],"type":"posted-content"}]}};
test('bounded public query, deduplication, distinct versions and unverified claims',async()=>{const a=await discoverReferences('public query',{limit:3,transport:async url=>{assert.match(url,/query.bibliographic=public%20query&rows=3$/);return {ok:true,json:async()=>fixture};}});assert.equal(a.status,'completed');assert.equal(a.candidates.length,2);assert.ok(a.candidates.every(x=>x.claim_support==='unverified'&&x.verification_status==='metadata-candidate'));assert.equal(a.candidates[1].type,'posted-content');});
test('HTTP error',async()=>assert.equal((await discoverReferences('public query',{transport:async()=>({ok:false,status:429})})).status,'unavailable'));
test('malformed response',async()=>assert.equal((await discoverReferences('public query',{transport:async()=>({ok:true,json:async()=>({})})})).status,'invalid-response'));
test('network error',async()=>assert.equal((await discoverReferences('public query',{transport:async()=>{throw Error('network')}})).status,'unavailable'));
test('invalid input',async()=>{await assert.rejects(discoverReferences(''));await assert.rejects(discoverReferences('public query',{limit:51}));});
