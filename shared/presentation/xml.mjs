// 작은 XML 도구: PowerPoint(OOXML) 파트를 읽고 고쳐 다시 쓰기 위한 최소 기능. DTD·엔티티 선언은 거부한다.
export class El{constructor(tag,attrs={},children=[]){this.tag=tag;this.attrs={...attrs};this.children=children;}
 find(tag){return this.children.find(c=>c instanceof El&&c.tag===tag)||null;}
 findAll(tag){return this.children.filter(c=>c instanceof El&&c.tag===tag);}
 path(...tags){let n=this;for(const t of tags){n=n?.find(t);if(!n)return null;}return n;}
 *iter(){yield this;for(const c of this.children)if(c instanceof El)yield* c.iter();}
 add(tag,attrs={}){const e=new El(tag,attrs);this.children.push(e);return e;}
 text(){return this.children.filter(c=>typeof c==='string').join('');}
 clone(){return new El(this.tag,this.attrs,this.children.map(c=>c instanceof El?c.clone():c));}}
const ENT={lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"};
const unesc=s=>s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):parseInt(e.slice(1),10)):ENT[e]??m);
export function parse(src){
 const s=Buffer.isBuffer(src)?src.toString('utf8').replace(/^\uFEFF/,''):String(src);
 if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('Unsafe XML');
 const root=new El('#doc');const stack=[root];let i=0;
 while(i<s.length){const lt=s.indexOf('<',i);if(lt<0){break;}
  if(lt>i){const t=s.slice(i,lt);if(stack.length>1)stack.at(-1).children.push(unesc(t));}
  if(s.startsWith('<?',lt)){i=s.indexOf('?>',lt)+2;continue;}
  if(s.startsWith('<!--',lt)){i=s.indexOf('-->',lt)+3;continue;}
  if(s.startsWith('<![CDATA[',lt)){const e=s.indexOf(']]>',lt);stack.at(-1).children.push(s.slice(lt+9,e));i=e+3;continue;}
  const gt=s.indexOf('>',lt);let body=s.slice(lt+1,gt);
  if(body[0]==='/'){stack.pop();i=gt+1;continue;}
  const self=body.endsWith('/');if(self)body=body.slice(0,-1);
  const m=body.match(/^([^\s]+)/);const el=new El(m[1]);
  for(const a of body.slice(m[1].length).matchAll(/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g))el.attrs[a[1]]=unesc(a[3]??a[4]);
  stack.at(-1).children.push(el);if(!self)stack.push(el);i=gt+1;}
 const top=root.children.find(c=>c instanceof El);if(!top)throw Error('Empty XML');return top;}
const escText=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const escAttr=s=>escText(s).replace(/"/g,'&quot;');
function ser(e){const a=Object.entries(e.attrs).map(([k,v])=>' '+k+'="'+escAttr(v)+'"').join('');if(!e.children.length)return '<'+e.tag+a+'/>';return '<'+e.tag+a+'>'+e.children.map(c=>c instanceof El?ser(c):escText(c)).join('')+'</'+e.tag+'>';}
export function serialize(e){return Buffer.from('<?xml version=\'1.0\' encoding=\'UTF-8\' standalone=\'yes\'?>\n'+ser(e),'utf8');}
