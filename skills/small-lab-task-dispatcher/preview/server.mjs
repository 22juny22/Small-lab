import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { connectionStatus,generateDispatch } from './model.mjs';
import { buildPreview } from '../scripts/render-preview.mjs';
import { resolveRegistry } from '../scripts/registry.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const defaultRoot=path.resolve(here,'../../..');
export async function createPreviewServer({root=defaultRoot,registryPath,env=process.env,transport=fetch}={}){
  const {registry}=await resolveRegistry(root,registryPath);
  const token=randomBytes(24).toString('hex');let busy=false;
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'");
    const reply=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
    try{
      const host=req.headers.host||'';if(!/^(127\.0\.0\.1|localhost):\d+$/.test(host))return reply(403,{error:'Local host only'});
      const url=new URL(req.url,'http://'+host);
      if(req.method==='GET'&&url.pathname==='/api/status')return reply(200,{...connectionStatus(env),csrf:token,registry});
      if(req.method==='POST'){
        if(req.headers.origin!=='http://'+host||req.headers['x-small-lab-token']!==token)return reply(403,{error:'Origin/token mismatch'});
        let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>2000000){reply(413,{error:'Request too large'});req.destroy();return;}}
        const data=JSON.parse(raw);
        if(url.pathname==='/api/import'){const result=buildPreview(data.plan);result.plan.generation={kind:'imported-json',model_execution_verified:false};return reply(200,result);}
        if(url.pathname==='/api/dispatch'){
          if(busy)return reply(409,{error:'배정 분석이 진행 중입니다.'});if(!connectionStatus(env).configured)return reply(503,{error:connectionStatus(env).message});
          busy=true;try{return reply(200,await generateDispatch(data.original_user_prompt,registry,{env,transport}));}finally{busy=false;}
        }
        return reply(404,{error:'Not found'});
      }
      const assets={'/':'index.html','/app.js':'app.js','/style.css':'style.css'};const name=assets[url.pathname];if(req.method!=='GET'||!name)return reply(404,{error:'Not found'});
      const content=await readFile(path.join(here,name));res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript; charset=utf-8':name.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8'});res.end(content);
    }catch(error){reply(400,{error:error.message});}
  });return server;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2);const root=args.includes('--root')?path.resolve(args[args.indexOf('--root')+1]):defaultRoot;const port=args.includes('--port')?Number(args[args.indexOf('--port')+1]):4317;
  const server=await createPreviewServer({root});server.listen(port,'127.0.0.1',()=>console.log('Small Lab Preview: http://127.0.0.1:'+port));
}
