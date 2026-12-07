// Pure cross-paper mapping. No network, filesystem or model calls.
export const MODES=["integrated","citation","similarity","argument"];
export const SCIENCE=["supports","contradicts","limits","extends","depends_on","similar_method","similar_topic"];
export const TYPES=["cites","bibliographic_coupling","co_citation","shared_concept",...SCIENCE];
const need=(x,m)=>{if(!x)throw Error(m)};
const str=x=>typeof x==="string"&&!!x.trim();
const norm=x=>String(x||"").normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
export function doi(x){const v=norm(x).replace(/^https?:\/\/(?:dx\.)?doi\.org\//,"").replace(/^doi:\s*/,"");return /^10\.\d{4,9}\/\S+$/.test(v)?v:"";}
const pair=(a,b)=>JSON.stringify([a,b].sort());
const hashSeed=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0)/4294967296};
export function visibleType(mode,t){return mode==="integrated"||mode==="citation"&&t==="cites"||mode==="similarity"&&["bibliographic_coupling","co_citation","shared_concept","similar_method","similar_topic"].includes(t)||mode==="argument"&&SCIENCE.includes(t)&&!["similar_method","similar_topic"].includes(t);}
export function buildMap(input){
 const {papers,relations=[],citing_works=[],mode="integrated",title="Paper Mapper"}=input;
 need(MODES.includes(mode),"Unknown map mode");need(Array.isArray(papers)&&papers.length>=2&&papers.length<=200,"Select 2–200 Reader analyses");
 const ids=new Set(),dois=new Set(),records=new Map(),warnings=[],nodes=[],edges=[];
 for(const p of papers){
  need(str(p.paper_id)&&!ids.has(p.paper_id),"Unique paper_id required");ids.add(p.paper_id);
  const g=p.graph;
  need(g&&["1.0","2.0"].includes(g.schema_version)&&str(g.paper?.title)&&Array.isArray(g.nodes)&&Array.isArray(g.edges),"Reader graph 1.0/2.0 required");
  const d=doi(g.paper.doi);need(!d||!dois.has(d),"Duplicate DOI: select one analysis revision per paper");if(d)dois.add(d);
  need(str(p.analysis_id),"analysis_id required");
  need(["complete","partial","unknown"].includes(p.reference_coverage??"unknown"),"Invalid reference coverage");
  const ref=new Map();
  for(const r of p.references??[]){const rd=doi(r.doi);if(rd&&r.status==="verified"&&str(r.locator))ref.set(rd,r.locator);else warnings.push(p.paper_id+": unverified or unresolved reference omitted");}
  const coverage=p.reference_coverage??"unknown";
  if(coverage!=="complete")warnings.push(p.paper_id+": reference coverage "+coverage+"; absence of edge is not absence of citation");
  const byNode=new Map();for(const n of g.nodes){need(str(n.id)&&!byNode.has(n.id),"Unique Reader node IDs required");byNode.set(n.id,n);}
  const concepts=[...new Set((g.core_concepts??[]).map(x=>norm(x.term)).filter(Boolean))];
  const paper={id:p.paper_id,analysis_id:p.analysis_id,title:g.paper.title,authors:g.paper.authors??[],year:g.paper.year??"",journal:g.paper.journal??"",doi:d,summary:g.summary??"",thesis:g.core_thesis??"",verification:g.source_verification?.status??"unverified",reference_coverage:coverage,html_href:p.html_href??null,concepts,arguments:g.nodes.filter(n=>n.type==="argument").map(n=>({id:n.id,title:n.title,summary:n.summary,locations:n.source_locations??[]})),experiments:g.nodes.filter(n=>["experiment","calculation","simulation"].includes(n.type)).map(n=>({id:n.id,title:n.title,summary:n.summary,locations:n.source_locations??[]}))};
  records.set(p.paper_id,{p,g,ref,byNode,concepts,paper});nodes.push(paper);
 }
 const keySet=new Set();
 function add(e){const key=JSON.stringify([e.type,e.source,e.target,e.source_node??"",e.target_node??""]);need(!keySet.has(key),"Duplicate relation: "+key);keySet.add(key);edges.push({id:"E"+(edges.length+1),...e});need(edges.length<=12000,"Too many relations: narrow the selected corpus");}
 for(const a of records.values())for(const b of records.values())if(a!==b&&b.paper.doi&&a.ref.has(b.paper.doi))add({source:a.paper.id,target:b.paper.id,type:"cites",directed:true,status:"verified",basis:"Explicit verified reference entry",evidence:[{paper_id:a.paper.id,locator:a.ref.get(b.paper.doi)}],layout_weight:0.85});
 const rs=[...records.values()];
 // co-citation witnesses are distinct citing works with explicit verified reference entries.
 const witnesses=new Map();
 function witness(id,refs,locator){if(!str(id)||!str(locator))return;const set=new Set(refs.map(doi).filter(Boolean));if(witnesses.has(id)){const w=witnesses.get(id);for(const x of set)w.refs.add(x);}else witnesses.set(id,{refs:set,locator});}
 for(const a of rs)witness(a.paper.doi||a.paper.id,[...a.ref.keys()],"Selected analysis "+a.paper.analysis_id+"; verified references");
 for(const w of citing_works){if(w.status==="verified"&&str(w.locator))witness(doi(w.doi)||w.work_id,(w.references??[]).filter(r=>r.status==="verified"&&str(r.locator)).map(r=>r.doi),w.locator);}
 for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){
  const a=rs[i],b=rs[j],source=a.paper.id,target=b.paper.id;
  const common=[...a.ref.keys()].filter(x=>b.ref.has(x));
  if(common.length){const score=common.length/Math.sqrt(a.ref.size*b.ref.size);add({source,target,type:"bibliographic_coupling",directed:false,status:"derived",basis:"Shared verified references; cosine overlap of observed sets",score,evidence:common.map(d=>({doi:d,source_locator:a.ref.get(d),target_locator:b.ref.get(d)})),layout_weight:0.3+0.5*score,limitations:"Observed reference sets only; incomplete coverage can bias score."});}
  if(a.paper.doi&&b.paper.doi){const ws=[...witnesses.entries()].filter(([k,w])=>w.refs.has(a.paper.doi)&&w.refs.has(b.paper.doi));if(ws.length)add({source,target,type:"co_citation",directed:false,status:"derived",basis:"Joint citation by observed citing works, not database-wide counts",count:ws.length,evidence:ws.map(([id,w])=>({work_id:id,locator:w.locator})),layout_weight:0.35+0.35*Math.min(1,ws.length/4)});}
  const terms=a.concepts.filter(x=>b.concepts.includes(x));if(terms.length){const score=terms.length/Math.sqrt(a.concepts.length*b.concepts.length);add({source,target,type:"shared_concept",directed:false,status:"candidate",basis:"Exact normalized Reader core-concept labels; not semantic or scientific support",score,evidence:terms.map(term=>({term})),layout_weight:0.15+0.25*score});}
 }
 for(const r of relations){
  need(SCIENCE.includes(r.type),"Unknown scientific relationship");need(r.source!==r.target&&records.has(r.source)&&records.has(r.target),"Invalid scientific endpoints");
  const a=records.get(r.source),b=records.get(r.target);
  need(a.byNode.has(r.source_node)&&b.byNode.has(r.target_node),"Scientific relationship requires real Reader node IDs");
  need(["reviewed","unverified"].includes(r.status)&&str(r.basis)&&str(r.warrant)&&str(r.conditions)&&str(r.limitations),"Scientific relationship requires assessment, warrant, comparability and limitations");
  need(["direct","indirect","not_assessed"].includes(r.directness)&&["sufficient","partial","insufficient","not_assessed"].includes(r.sufficiency),"Invalid evidence assessment");
  need(Array.isArray(r.evidence)&&r.evidence.length>=2,"Both endpoint evidence locations required");
  const ev=r.evidence.map(e=>{const q=records.get(e.paper_id);need(q&&[r.source,r.target].includes(e.paper_id)&&q.byNode.has(e.node_id)&&str(e.locator),"Invalid scientific evidence locator");need(e.node_id===(e.paper_id===r.source?r.source_node:r.target_node),"Evidence must match selected endpoint node");return {paper_id:e.paper_id,node_id:e.node_id,locator:e.locator};});
  need(ev.some(e=>e.paper_id===r.source)&&ev.some(e=>e.paper_id===r.target),"Both endpoint evidence locations required");
  if(r.status==="reviewed"){need(a.paper.verification==="verified"&&b.paper.verification==="verified","Reviewed relation requires verified Reader sources");}
  add({source:r.source,target:r.target,source_node:r.source_node,target_node:r.target_node,type:r.type,directed:!["similar_method","similar_topic"].includes(r.type),status:r.status,basis:r.basis,warrant:r.warrant,conditions:r.conditions,limitations:r.limitations,directness:r.directness,sufficiency:r.sufficiency,assumptions:Array.isArray(r.assumptions)?r.assumptions:[],evidence:ev,layout_weight:r.status==="reviewed"?0.65:0.2});
 }
 if(!relations.length)warnings.push("No supplied scientific relation assessments; scientific edges are not invented.");
 if(!edges.length)warnings.push("No observed connections in the selected inputs.");
 return {schema_version:"1.0",title,mode,nodes,edges,warnings:[...new Set(warnings)],layout_note:"Distance and node degree describe visualization, not scientific certainty. Citation arrows point from citing to cited paper. Reviewed is analyst assessment, not proof."};
}
// Deterministic, dependency-free spring layout. All relation weights are visual only.
export function initialLayout(graph,mode=graph.mode){
 const nodes=graph.nodes.map(n=>({...n,x:Math.cos(hashSeed(n.id)*Math.PI*2)*180+(hashSeed(n.id+"x")-.5)*180,y:Math.sin(hashSeed(n.id)*Math.PI*2)*180+(hashSeed(n.id+"y")-.5)*180,vx:0,vy:0}));
 const byId=new Map(nodes.map(n=>[n.id,n])),pairs=new Map();
 for(const e of graph.edges.filter(e=>visibleType(mode,e.type))){const k=pair(e.source,e.target),p=pairs.get(k)??{a:byId.get(e.source),b:byId.get(e.target),weight:0};p.weight=Math.min(1.8,p.weight+e.layout_weight);pairs.set(k,p);}
 const links=[...pairs.values()];
 for(let step=0;step<220;step++){
  const cool=1-step/250;
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const a=nodes[i],b=nodes[j];let dx=b.x-a.x,dy=b.y-a.y;let d=Math.hypot(dx,dy);if(d<.01){dx=.1;dy=.1;d=.1414;}const f=Math.min(9,1800/(d*d)+Math.max(0,34-d)*.11);a.vx-=dx/d*f;b.vx+=dx/d*f;a.vy-=dy/d*f;b.vy+=dy/d*f;}
  for(const {a,b,weight} of links){const dx=b.x-a.x,dy=b.y-a.y,d=Math.max(.1,Math.hypot(dx,dy)),f=(d-(105-25*Math.min(weight,1.5)))*.011*weight;a.vx+=dx/d*f;b.vx-=dx/d*f;a.vy+=dy/d*f;b.vy-=dy/d*f;}
  for(const n of nodes){n.vx=(n.vx-n.x*.0017)*.81;n.vy=(n.vy-n.y*.0017)*.81;n.x+=n.vx*cool;n.y+=n.vy*cool;}
 }
 return nodes.map(({id,x,y})=>({id,x,y}));
}
