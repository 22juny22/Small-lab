import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {buildMap} from './mapper.mjs';
import {renderHTML} from './render.mjs';
const [manifestPath,outputPath]=process.argv.slice(2);
if(!manifestPath||!outputPath){console.error('Usage: node skills/small-lab-paper-mapper/scripts/cli.mjs manifest.json new-output-directory');process.exitCode=1;}
else try{
 const manifestReal=await fs.realpath(manifestPath),manifest=JSON.parse(await fs.readFile(manifestReal,'utf8'));
 const root=await fs.realpath(path.resolve(path.dirname(manifestReal),manifest.workspace_root??'.'));
 const within=(base,p)=>{const rel=path.relative(base,p);return rel!== '..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel)};
 const output=path.resolve(outputPath),parent=await fs.realpath(path.dirname(output));if(!within(root,parent))throw Error('Output parent must be inside authorized workspace_root');
 const final=path.join(parent,path.basename(output));
 const resolveInput=async rel=>{if(typeof rel!=='string'||!rel.trim()||path.isAbsolute(rel))throw Error('Use relative input paths within workspace_root');const real=await fs.realpath(path.resolve(root,rel));if(!within(root,real))throw Error('Input escapes authorized workspace');return real;};
 const papers=[];
 for(const p of manifest.papers??[]){
  const graphPath=await resolveInput(p.graph_path),raw=await fs.readFile(graphPath);
  if(raw.length>64*1024*1024)throw Error('Reader graph exceeds 64 MiB; narrow inputs or reduce image assets');
  const graph=JSON.parse(raw.toString('utf8'));let html_href=null;
  if(p.html_path){const hp=await resolveInput(p.html_path);if(!/\.html$/i.test(hp))throw Error('Reader report must be HTML');if(!(await fs.stat(hp)).isFile())throw Error('Reader HTML must be a file');html_href=path.relative(final,hp).split(path.sep).map(encodeURIComponent).join('/');}
  papers.push({...p,graph,html_href,graph_sha256:createHash('sha256').update(raw).digest('hex')});
 }
 const map=buildMap({...manifest,papers});map.input_manifest=papers.map(p=>({paper_id:p.paper_id,analysis_id:p.analysis_id,graph_sha256:p.graph_sha256,graph_path:p.graph_path,html_path:p.html_path??null}));
 const rendered=renderHTML(map);
 // exclusive new directory: never overwrite existing map or report. Cleanup only files created here on failure.
 await fs.mkdir(final);try{await fs.writeFile(path.join(final,'map.json'),JSON.stringify(map,null,2),{flag:'wx'});await fs.writeFile(path.join(final,'map.html'),rendered,{flag:'wx'});}catch(e){await fs.rm(final,{recursive:true,force:true});throw e;}
 console.log(JSON.stringify({map_file:path.join(final,'map.json'),html_file:path.join(final,'map.html'),papers:map.nodes.length,relations:map.edges.length,warnings:map.warnings},null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
