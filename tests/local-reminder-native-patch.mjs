import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fs.mkdtempSync(path.join(process.env.TMPDIR||os.tmpdir(),'reminder-native-'));
const rel='node_modules/@capacitor/local-notifications';
fs.mkdirSync(path.join(root,rel,'ios/Sources/LocalNotificationsPlugin'),{recursive:true});
for(const name of ['package.json','ios/Sources/LocalNotificationsPlugin/LocalNotificationsPlugin.swift'])fs.copyFileSync(new URL('../'+rel+'/'+name,import.meta.url),path.join(root,rel,name));
const apply=()=>spawnSync(process.execPath,[fileURLToPath(new URL('../scripts/patch-local-notifications.mjs',import.meta.url)),'--root',root],{encoding:'utf8'});
try{
 let r=apply();assert.equal(r.status,0,r.stderr);
 const file=path.join(root,rel,'ios/Sources/LocalNotificationsPlugin/LocalNotificationsPlugin.swift');const patched=fs.readFileSync(file,'utf8');assert.match(patched,/schedule\["repeats"\] as\? Bool \?\? true/);assert.match(patched,/group\.notify/);assert.match(patched,/noPrompt/);
 r=apply();assert.equal(r.status,0,r.stderr);assert.equal(fs.readFileSync(file,'utf8'),patched,'idempotent');
 const pkg=path.join(root,rel,'package.json'),original=fs.readFileSync(pkg,'utf8');fs.writeFileSync(pkg,JSON.stringify({version:'8.3.2'}));r=apply();assert.notEqual(r.status,0,'strict version mismatch');assert.equal(fs.readFileSync(file,'utf8'),patched);fs.writeFileSync(pkg,original);
 fs.appendFileSync(file,'\n// unexpected drift\n');r=apply();assert.notEqual(r.status,0,'strict source mismatch');
 console.log('Actual installed Swift scratch fixture: pinned patch/idempotence/version+source mismatch PASS; Swift NOT compiled.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
