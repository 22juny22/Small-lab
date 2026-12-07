import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveWriterMode,writerModeInstruction} from './writer-modes.mjs';
const cases=[["korean draft",()=>resolveWriterMode("korean","@small-writing-korean draft 작성") === "draft"],
["english draft",()=>resolveWriterMode("translator","@small-writing-english draft 번역") === "draft"],
["english alias",()=>resolveWriterMode("translator","@small-translator revise text") === "revise"],
["korean alias",()=>resolveWriterMode("korean","@small-korean-writer compress text") === "compress"],
["style mode",()=>resolveWriterMode("translator","@small-writing-english style 비교") === "style"],
["bare mode",()=>resolveWriterMode("korean","revise 문단") === "revise"],
["natural inference",()=>resolveWriterMode("korean","이 문장을 다듬어") === null],
["embedded mode ignored",()=>resolveWriterMode("translator","이 문장에서 draft를 설명") === null],
["unrelated tag ignored",()=>resolveWriterMode("korean","@small-writing-architect draft text") === null],
["pipeline english",()=>resolveWriterMode("translator","@small-writing-pipeline 전체", {stageMode:"english"}) === "draft"],
["pipeline korean",()=>resolveWriterMode("korean","compress 관련 연구", {stageMode:"draft"}) === "draft"],
["role mismatch",()=>{try{resolveWriterMode("korean","@small-writing-english draft");return false}catch{return true}}],
["unknown stage",()=>{try{resolveWriterMode("translator","test",{stageMode:"style"});return false}catch{return true}}],
["style instruction",()=>writerModeInstruction("translator","@small-writing-english style").includes("mode style")]];
for(const [name,fn] of cases)test(name,()=>assert.equal(fn(),true));
