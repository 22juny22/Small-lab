// ZIP 읽기/쓰기(Deflate). .pptx는 ZIP 안의 XML 묶음이다.
import {inflateRawSync,deflateRawSync} from 'node:zlib';
const TABLE=(()=>{const t=new Int32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c;}return t;})();
export function crc32(buf){let c=-1;for(let i=0;i<buf.length;i++)c=TABLE[(c^buf[i])&255]^(c>>>8);return (c^-1)>>>0;}
export function readZip(buf){
 let eocd=-1;for(let i=buf.length-22;i>=Math.max(0,buf.length-65557);i--)if(buf.readUInt32LE(i)===0x06054b50){eocd=i;break;}
 if(eocd<0)throw Error('Not a ZIP file');const count=buf.readUInt16LE(eocd+10);let p=buf.readUInt32LE(eocd+16);const out=new Map();
 for(let n=0;n<count;n++){if(buf.readUInt32LE(p)!==0x02014b50)throw Error('Bad ZIP directory');const method=buf.readUInt16LE(p+10),size=buf.readUInt32LE(p+20),nameLen=buf.readUInt16LE(p+28),extra=buf.readUInt16LE(p+30),comment=buf.readUInt16LE(p+32),off=buf.readUInt32LE(p+42);const name=buf.toString('utf8',p+46,p+46+nameLen);
  const lnl=buf.readUInt16LE(off+26),lel=buf.readUInt16LE(off+28);const data=buf.subarray(off+30+lnl+lel,off+30+lnl+lel+size);
  if(!name.endsWith('/'))out.set(name,method===0?Buffer.from(data):method===8?inflateRawSync(data):(()=>{throw Error('Unsupported ZIP method')})());p+=46+nameLen+extra+comment;}
 return out;}
export function writeZip(entries){const locals=[],central=[];let offset=0;
 for(const [name,value] of entries){const data=Buffer.isBuffer(value)?value:Buffer.from(value);const comp=deflateRawSync(data);const nm=Buffer.from(name,'utf8');const crc=crc32(data);
  const lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt16LE(0x0800,6);lh.writeUInt16LE(8,8);lh.writeUInt16LE(0,10);lh.writeUInt16LE(0x21,12);lh.writeUInt32LE(crc,14);lh.writeUInt32LE(comp.length,18);lh.writeUInt32LE(data.length,22);lh.writeUInt16LE(nm.length,26);lh.writeUInt16LE(0,28);
  const ch=Buffer.alloc(46);ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(0x0800,8);ch.writeUInt16LE(8,10);ch.writeUInt16LE(0,12);ch.writeUInt16LE(0x21,14);ch.writeUInt32LE(crc,16);ch.writeUInt32LE(comp.length,20);ch.writeUInt32LE(data.length,24);ch.writeUInt16LE(nm.length,28);ch.writeUInt32LE(offset,42);
  locals.push(lh,nm,comp);central.push(ch,nm);offset+=30+nm.length+comp.length;}
 const cd=Buffer.concat(central);const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length??[...entries].length,8);end.writeUInt16LE(entries.length??[...entries].length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...locals,cd,end]);}
