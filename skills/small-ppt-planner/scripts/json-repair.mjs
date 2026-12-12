// AI가 긴 deck_plan JSON을 쓰다 흔히 내는 실수를 고쳐서 읽는다.
// 고치는 것: 코드 펜스(```), 앞뒤 설명문, 빠진 쉼표, 끝에 남은 쉼표, 문자열 안의 이스케이프 안 된 따옴표·줄바꿈, 잘려서 닫히지 않은 괄호.
// 내용을 지어내지 않는다: 구두점만 고치고, 고친 뒤에도 못 읽으면 원래 오류를 그대로 알린다.
function strip(text){let t=String(text??'').trim();const fence=t.match(/^```[a-zA-Z]*\s*\n([\s\S]*?)\n?```\s*$/);if(fence)t=fence[1].trim();const a=t.indexOf('{');if(a>0)t=t.slice(a);const b=t.lastIndexOf('}');if(b>=0&&b<t.length-1&&!t.slice(b+1).includes('"'))t=t.slice(0,b+1);return t;}
const VALUE_END=new Set(['"','}',']','e','l','0','1','2','3','4','5','6','7','8','9','.']); // e: true/false, l: null
export function repairJson(text){
 const s=strip(text);let out='';const stack=[];let inStr=false,last='';
 const nextSig=i=>{for(let k=i;k<s.length;k++)if(!/\s/.test(s[k]))return s[k];return '';};
 const needComma=()=>stack.length&&VALUE_END.has(last);
 for(let i=0;i<s.length;i++){const c=s[i];
  if(inStr){
   if(c==='\\'){const n=s[i+1];if(n===undefined){i++;continue;}if('"\\/bfnrtu'.includes(n)){out+=c+n;i++;}else out+='\\\\';continue;}
   if(c==='"'){const n=nextSig(i+1);const top=stack.at(-1);
    // 닫는 따옴표인지: 뒤에 구분자가 오면 닫고, 아니면 글자 안의 따옴표로 본다.
    if(n===''||n===','||n==='}'||n===']'||n==='"'||(n===':'&&top==='{')){out+='"';inStr=false;last='"';}else out+='\\"';continue;}
   if(c==='\n'){out+='\\n';continue;}if(c==='\r'){out+='\\r';continue;}if(c==='\t'){out+='\\t';continue;}
   if(c<' '){out+='\\u'+c.charCodeAt(0).toString(16).padStart(4,'0');continue;}
   out+=c;continue;}
  if(/\s/.test(c)){out+=c;continue;}
  if(c==='"'){if(needComma()&&!(stack.at(-1)==='{'&&last===':'))out+=',';inStr=true;out+=c;last='';continue;}
  if(c==='{'||c==='['){if(needComma())out+=',';stack.push(c);out+=c;last=c;continue;}
  if(c==='}'||c===']'){out=out.replace(/,\s*$/,m=>m.slice(1));const want=c==='}'?'{':'[';
   while(stack.length&&stack.at(-1)!==want){out+=stack.pop()==='{'?'}':']';}
   if(stack.length){stack.pop();out+=c;last=c==='}'?'}':']';}continue;}
  if(c===','){if(last===','||last==='['||last==='{')continue;out+=c;last=',';continue;}
  if(c===':'){out+=c;last=':';continue;}
  // 숫자·true/false/null
  const m=s.slice(i).match(/^(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/);
  if(m){if(needComma()&&last!==':')out+=',';out+=m[1];i+=m[1].length-1;last=m[1].at(-1);continue;}
  // 알 수 없는 글자(설명문 등)는 버린다.
 }
 if(inStr)out+='"';out=out.replace(/,\s*$/,'');while(stack.length)out+=stack.pop()==='{'?'}':']';
 return out;}
export function parseDeckPlanText(text){
 if(text&&typeof text==='object')return {plan:text,repaired:false};
 try{return {plan:JSON.parse(text),repaired:false};}catch(first){
  try{return {plan:JSON.parse(repairJson(text)),repaired:true};}catch{const e=new Error(first.message);e.context=errorContext(text,first.message);throw e;}}}
export function errorContext(text,message){const m=String(message).match(/position (\d+)/);if(!m)return '';const p=+m[1],t=String(text);return '…'+t.slice(Math.max(0,p-160),p)+' ⟪여기⟫ '+t.slice(p,p+80)+'…';}
