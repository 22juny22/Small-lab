import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import os from 'node:os';
import {randomUUID,createHash} from 'node:crypto';
export const hash=s=>createHash('sha256').update(typeof s==='string'||Buffer.isBuffer(s)?s:JSON.stringify(s)).digest('hex');
export const id=prefix=>prefix+'-'+randomUUID();
export const kstDate=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
export function stateRoot(){if(process.env.SMALL_LAB_DATA_DIR)return process.env.SMALL_LAB_DATA_DIR;const legacy=path.join(process.env.LOCALAPPDATA||os.homedir(),'SmallLab','workers');return existsSync(path.join(legacy,'workers.sqlite'))?legacy:fileURLToPath(new URL('../../.small-lab-runs/workers/',import.meta.url));}
export class Store{
 constructor(root=stateRoot()){
  mkdirSync(root,{recursive:true});this.root=root;this.db=new DatabaseSync(path.join(root,'workers.sqlite'));
  this.db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS records(kind TEXT NOT NULL,id TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(kind,id)); CREATE TABLE IF NOT EXISTS sources(id TEXT PRIMARY KEY,raw TEXT NOT NULL,actor TEXT NOT NULL,received_at TEXT NOT NULL); CREATE TABLE IF NOT EXISTS operations(id TEXT PRIMARY KEY,result TEXT NOT NULL); CREATE TABLE IF NOT EXISTS journal(seq INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT,id TEXT,before_json TEXT,after_json TEXT,source_id TEXT,at TEXT); PRAGMA user_version=1;");
 }
 get(kind,key){const r=this.db.prepare('SELECT data FROM records WHERE kind=? AND id=?').get(kind,key);return r?JSON.parse(r.data):null;}
 all(kind){return this.db.prepare('SELECT data FROM records WHERE kind=? ORDER BY rowid').all(kind).map(r=>JSON.parse(r.data));}
 put(kind,key,data,source=null){const before=this.get(kind,key);this.db.prepare('INSERT INTO records VALUES(?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data').run(kind,key,JSON.stringify(data));this.db.prepare('INSERT INTO journal(kind,id,before_json,after_json,source_id,at) VALUES(?,?,?,?,?,?)').run(kind,key,before?JSON.stringify(before):null,JSON.stringify(data),source,new Date().toISOString());return data;}
 tx(fn){this.db.exec('BEGIN IMMEDIATE');try{const result=fn();this.db.exec('COMMIT');return result;}catch(e){this.db.exec('ROLLBACK');throw e;}}
 source(s){if(!s||!s.id||typeof s.raw!=='string'||!['user','mail','model-proposal','legacy'].includes(s.actor))throw Error('Invalid immutable source');const old=this.db.prepare('SELECT * FROM sources WHERE id=?').get(s.id);if(old){if(old.raw!==s.raw||old.actor!==s.actor)throw Error('Source identity reused with different content');return;}this.db.prepare('INSERT INTO sources VALUES(?,?,?,?)').run(s.id,s.raw,s.actor,s.received_at||new Date().toISOString());}
 close(){this.db.close();}
}
