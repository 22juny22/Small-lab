import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {deflateRawSync} from 'node:zlib';
import {storeAttachments,cleanupAttachments,attachmentBrief,officeText,attachmentRoot} from '../shared/attachments/store.mjs';

function zip(files){const locals=[],centrals=[];let offset=0;for(const [name,text] of Object.entries(files)){const data=deflateRawSync(Buffer.from(text));const n=Buffer.from(name);const l=Buffer.alloc(30);l.writeUInt32LE(0x04034b50,0);l.writeUInt16LE(8,8);l.writeUInt32LE(data.length,18);l.writeUInt16LE(n.length,26);locals.push(l,n,data);const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(8,10);c.writeUInt32LE(data.length,20);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);centrals.push(c,n);offset+=30+n.length+data.length;}
 const cd=Buffer.concat(centrals),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(Object.keys(files).length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(offset,16);return Buffer.concat([...locals,cd,e]);}

test('office text is read from docx, pptx and xlsx',()=>{
 assert.equal(officeText(zip({'word/document.xml':'<w:document><w:p><w:r><w:t>안녕</w:t></w:r><w:r><w:t> 세상</w:t></w:r></w:p><w:p><w:r><w:t>A &amp; B</w:t></w:r></w:p></w:document>'}),'.docx'),'안녕 세상\nA & B');
 const p=officeText(zip({'ppt/slides/slide2.xml':'<p:sld><a:p><a:r><a:t>둘째</a:t></a:r></a:p></p:sld>','ppt/slides/slide1.xml':'<p:sld><a:p><a:r><a:t>첫째</a:t></a:r></a:p></p:sld>','ppt/notesSlides/notesSlide1.xml':'<a:p><a:r><a:t>메모</a:t></a:r></a:p>'}),'.pptx');
 assert.match(p,/\[슬라이드 1\]\n첫째\n\(발표자 노트\) 메모\n\n\[슬라이드 2\]\n둘째/);
 const x=officeText(zip({'xl/workbook.xml':'<sheets><sheet name="데이터" sheetId="1"/></sheets>','xl/sharedStrings.xml':'<sst><si><t>온도</t></si><si><t>K</t></si></sst>','xl/worksheets/sheet1.xml':'<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2"><v>300</v></c><c r="B2" t="inlineStr"><is><t>ok</t></is></c></row></sheetData>'}),'.xlsx');
 assert.equal(x,'[시트: 데이터]\n온도\tK\n300\tok');
});

test('same file is stored once, text extracted, and old attachments are cleaned after the retention period',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'small-lab-att-'));try{
  const src=path.join(root,'src');await fs.mkdir(src);const a=path.join(src,'notes.md'),b=path.join(src,'copy of notes.md'),img=path.join(src,'fig.png');
  await fs.writeFile(a,'# 결과\n온도는 300 K');await fs.writeFile(b,'# 결과\n온도는 300 K');await fs.writeFile(img,Buffer.from([1,2,3]));
  const day=86400000,t0=Date.parse('2026-12-01T00:00:00Z');
  const first=await storeAttachments(root,[a,img],{now:t0,python:null});assert.equal(first[0].reused,false);assert.equal(first[1].kind,'image');assert.equal(first[1].text_file,null);
  const again=await storeAttachments(root,[b],{now:t0+10*day,python:null});assert.equal(again[0].reused,true);assert.equal(again[0].hash,first[0].hash);assert.deepEqual(again[0].names,['notes.md','copy of notes.md']);
  assert.equal((await fs.readdir(attachmentRoot(root))).length,2);
  const brief=await attachmentBrief(again);assert.match(brief,/\[첨부 파일 1개\]/);assert.match(brief,/온도는 300 K/);
  const c1=await cleanupAttachments(root,{days:15,now:t0+16*day});assert.deepEqual([c1.removed,c1.kept],[1,1]);
  const c2=await cleanupAttachments(root,{days:15,now:t0+26*day});assert.deepEqual([c2.removed,c2.kept],[1,0]);
  await storeAttachments(root,[a],{now:t0,python:null});assert.equal((await cleanupAttachments(root,{all:true})).removed,1);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('long attachments are trimmed in the brief',async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'small-lab-att-'));try{const f=path.join(root,'big.txt');await fs.writeFile(f,'가'.repeat(50000));const e=await storeAttachments(root,[f],{python:null});const brief=await attachmentBrief(e,{perFile:1000,total:5000});assert.match(brief,/앞부분 1,000자만, 전체 50,000자/);assert.ok(brief.length<1400);}finally{await fs.rm(root,{recursive:true,force:true});}});
