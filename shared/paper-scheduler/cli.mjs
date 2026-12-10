import fs from 'node:fs/promises';
import {PaperScheduler,pythonStatus} from './scheduler.mjs';
// EXE에서 논문 자동 읽기를 다루는 명령. 웹 서버 없이 EXE가 이 명령을 실행해 상태를 읽고 설정을 바꾼다.
const args=process.argv.slice(2),op=args[0];const get=n=>{const i=args.indexOf(n);return i>=0?args[i+1]:null;};
const scheduler=new PaperScheduler();const out=v=>process.stdout.write(JSON.stringify(v));
try{
 if(op==='status')out(await scheduler.status());
 else if(op==='doctor')out({...pythonStatus(),node:process.execPath});
 else if(op==='models')out(await scheduler.models());
 else if(op==='set-model')out(await scheduler.setModel(JSON.parse(await fs.readFile(get('--input'),'utf8'))));
 else if(op==='enable'){const v=get('--value');if(v!=='on'&&v!=='off')throw Error('--value on|off');out(await scheduler.setEnabled(v==='on'));}
 else if(op==='run'){
  // EXE가 켜져 있는 동안만 돈다. 부모 EXE가 끝나면 함께 끝난다. OFF일 때는 설정만 확인하고 아무 요청도 보내지 않는다.
  const parent=Number(get('--parent-pid'));scheduler.start();
  setInterval(()=>{if(parent){try{process.kill(parent,0);}catch{scheduler.stop();process.exit(0);}}},5000);
 }
 else throw Error('Usage: cli.mjs status | doctor | models | set-model --input FILE | enable --value on|off | run [--parent-pid PID]');
}catch(e){console.error(e.message);process.exitCode=1;}
