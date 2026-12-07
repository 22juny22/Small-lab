import {readFile,stat,mkdir,copyFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {hash} from './store.mjs';
export const legacyFiles=['AGENTS.md','dooray-collect.ps1','dooray-notion-sync-rules.md','dooray-user-task-overrides.json','dooray-gap-recovery-2026-11-30.json','research-project-reporting-rules.md','research-report-sync-rules.md','research-report-state.json','research-notebook-sync-rules.md','research-notebook-sync-state.json','windows-update-pause-state.json'];
export async function inspectLegacy(root){
 const files=[];for(const name of legacyFiles){try{const p=path.join(root,name);const info=await stat(p);files.push({name,exists:true,size:info.size,sha256:hash(await readFile(p))});}catch(e){if(!['ENOENT','EACCES'].includes(e.code))throw e;files.push({name,exists:false,reason:e.code});}}
 return {root,current_user:os.userInfo().username,files,read_only:true,token_read:false,dpapi_verified:false,scripts_executed:false,ready:files.every(f=>f.exists),migration_approved:false};
}
export async function backupLegacy(root,destination){
 const resolved=path.resolve(destination);if(resolved===path.resolve(root)||resolved.startsWith(path.resolve(root)+path.sep))throw Error('Backup must not be inside legacy source');await mkdir(destination,{recursive:true});
 const manifest=await inspectLegacy(root);for(const f of manifest.files.filter(f=>f.exists)){const dest=path.join(destination,f.name);await copyFile(path.join(root,f.name),dest,1);if(hash(await readFile(dest))!==f.sha256)throw Error('Backup hash mismatch');}return {...manifest,backup_verified:true};
}
// Execution is deliberately unavailable until the actual script, its parameters,
// account context and read-only effects have been inspected on the legacy host.
export function legacyCollection(){throw Error('Legacy host/script contract not verified; existing Dooray collector was not executed. No token requested.');}
