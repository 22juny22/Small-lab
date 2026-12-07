import test from 'node:test';
import assert from 'node:assert/strict';
import {doi,buildMap,visibleType,initialLayout} from '../scripts/mapper.mjs';
import {renderHTML} from '../scripts/render.mjs';
function g(title,doi,terms){return {schema_version:"2.0",paper:{title,doi,authors:["Synthetic author"],year:"2026",journal:"Synthetic"},summary:"Synthetic only",core_thesis:"Synthetic only",nodes:[{id:"A1",type:"argument",title:"Claim",summary:"Example",source_locations:[]},{id:"E1",type:"experiment",title:"Experiment",summary:"Example",source_locations:[]}],edges:[],core_concepts:terms.map(term=>({term})),source_verification:{status:"verified"}}}
const fixture=()=>({mode:"integrated",papers:[
 {paper_id:"P1",analysis_id:"A1",reference_coverage:"partial",references:[{doi:"10.1234/two",status:"verified",locator:"Ref 2"},{doi:"10.1234/shared",status:"verified",locator:"Ref 3"}],graph:g("One","10.1234/one",["alpha","beta"])},
 {paper_id:"P2",analysis_id:"A2",reference_coverage:"complete",references:[{doi:"10.1234/shared",status:"verified",locator:"Ref 1"}],graph:g("Two","10.1234/two",["alpha"])},
 {paper_id:"P3",analysis_id:"A3",reference_coverage:"complete",references:[{doi:"10.1234/one",status:"verified",locator:"Ref 1"},{doi:"10.1234/two",status:"verified",locator:"Ref 2"}],graph:g("Three","10.1234/three",["gamma"])}
],relations:[{source:"P1",target:"P2",source_node:"E1",target_node:"A1",type:"supports",status:"reviewed",basis:"Synthetic assessment",warrant:"Synthetic warrant",conditions:"Synthetic conditions",limitations:"Synthetic limitations",directness:"indirect",sufficiency:"partial",assumptions:[],evidence:[{paper_id:"P1",node_id:"E1",locator:"Figure 1"},{paper_id:"P2",node_id:"A1",locator:"Section 2"}]}]});
test("DOI normalization",()=>assert.equal(doi("https://doi.org/10.1234/Two"),"10.1234/two"));
test("direct citation direction",()=>assert.ok(buildMap(fixture()).edges.some(e=>e.type==="cites"&&e.source==="P1"&&e.target==="P2"&&e.directed)));
test("common refs",()=>{const e=buildMap(fixture()).edges.find(e=>e.type==="bibliographic_coupling"&&e.source==="P1"&&e.target==="P2");assert.ok(e);assert.ok(Math.abs(e.score-1/Math.sqrt(2))<1e-10)});
test("co-citation count",()=>{const e=buildMap(fixture()).edges.find(e=>e.type==="co_citation"&&e.source==="P1"&&e.target==="P2");assert.equal(e.count,1)});
test("concept candidate not scientific support",()=>assert.equal(buildMap(fixture()).edges.find(e=>e.type==="shared_concept").status,"candidate"));
test("reviewed relation has endpoint provenance",()=>assert.equal(buildMap(fixture()).edges.find(e=>e.type==="supports").evidence.length,2));
test("unverified reference omitted",()=>{const x=fixture();x.papers[0].references[0].status="unverified";assert.ok(!buildMap(x).edges.some(e=>e.type==="cites"&&e.source==="P1"&&e.target==="P2"))});
test("duplicate DOI rejected",()=>{const x=fixture();x.papers[1].graph.paper.doi=x.papers[0].graph.paper.doi;assert.throws(()=>buildMap(x),/Duplicate DOI/)});
test("unknown node rejected",()=>{const x=fixture();x.relations[0].source_node="missing";assert.throws(()=>buildMap(x),/node IDs/)});
test("missing both endpoint evidence rejected",()=>{const x=fixture();x.relations[0].evidence.pop();assert.throws(()=>buildMap(x),/Both endpoint/)});
test("reviewed requires verified sources",()=>{const x=fixture();x.papers[0].graph.source_verification.status="unverified";assert.throws(()=>buildMap(x),/verified Reader/)});
test("no fabricated scientific relationships",()=>{const x=fixture();x.relations=[];assert.ok(!buildMap(x).edges.some(e=>e.type==="supports"));assert.ok(buildMap(x).warnings.some(x=>x.includes("not invented")))});
test("mode filtering",()=>{assert.equal(visibleType("citation","supports"),false);assert.equal(visibleType("argument","supports"),true);assert.equal(visibleType("similarity","co_citation"),true)});
test("finite deterministic layout",()=>{const map=buildMap(fixture());assert.deepEqual(initialLayout(map),initialLayout(map));assert.ok(initialLayout(map).every(n=>Number.isFinite(n.x)&&Number.isFinite(n.y)))});
test("HTML offline, no force settings, safe embedded JSON",()=>{const x=fixture();x.papers[0].graph.paper.title="</script><img src=x onerror=alert(1)>";const html=renderHTML(buildMap(x));assert.ok(html.includes("connect-src 'none'"));assert.ok(!html.includes("</script><img"));assert.ok(!html.includes('type="range"'));const data=html.match(/<script id="map-data" type="application\/json">([\s\S]*?)<\/script>/)[1];assert.equal(JSON.parse(data).nodes[0].title,x.papers[0].graph.paper.title);const js=html.match(/<\/script><script>([\s\S]*?)<\/script>/)[1];new Function(js)});
