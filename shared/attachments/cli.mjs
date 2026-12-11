import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {storeAttachments,cleanupAttachments,attachmentUsage,attachmentBrief,DEFAULT_DAYS} from './store.mjs';
// EXE에서 부르는 첨부파일 명령. store: 복사(중복은 재사용)+글자 추출, cleanup: 오래된 첨부 정리, usage: 보관함 크기.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..');
const args=process.argv.slice(2),op=args[0],get=n=>{const i=args.indexOf(n);return i>=0?args[i+1]:null;};
const out=v=>process.stdout.write(JSON.stringify(v));
try{
 if(op==='store'){const files=JSON.parse(await fs.readFile(get('--input'),'utf8'));if(!Array.isArray(files)||!files.length)throw Error('첨부할 파일이 없습니다.');const entries=await storeAttachments(root,files);out({entries,brief:await attachmentBrief(entries)});}
 else if(op==='cleanup'){const days=Number(get('--days')??DEFAULT_DAYS);if(!(days>=1&&days<=3650))throw Error('--days 1~3650');out(await cleanupAttachments(root,{days,all:args.includes('--all')}));}
 else if(op==='usage')out(await attachmentUsage(root));
 else throw Error('Usage: cli.mjs store --input FILE | cleanup --days N [--all] | usage');
}catch(e){console.error(e.message);process.exitCode=1;}
