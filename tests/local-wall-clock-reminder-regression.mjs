import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const extract=name=>{const start=source.indexOf('function '+name+'(');assert.notEqual(start,-1);return source.slice(start,source.indexOf('\n}',start)+2);};
const box={};vm.createContext(box);vm.runInContext(extract('normalizeNativeNotificationSettings')+'\n'+extract('getNextWaveNotificationRequests')+'\n'+extract('dateKey')+'\nfunction getDailyHabitStats(){return {scheduledCount:1,doneCount:0};}',box);
const rows=vm.runInContext(`getNextWaveNotificationRequests({enabled:true,time:'13:00'},[],{},{},new Date(2026,5,15,8,0),3).map(r=>({id:r.id,schedule:r.schedule,route:r.extra.route}))`,box);assert.equal(rows.length,3);
for(const row of rows){assert.ok(row.schedule.on,'Pending daily reminders use calendar wall-clock components, not absolute intervals');assert.equal(row.schedule.at,undefined);assert.equal(row.schedule.every,undefined);assert.equal(row.schedule.repeats,false);assert.equal(row.schedule.on.hour,13);assert.equal(row.schedule.on.minute,0);assert.equal(row.schedule.on.second,0);assert.equal(row.schedule.on.timeZone,undefined);assert.equal(row.route,'home');}
const bridge=fs.readFileSync(new URL('../native/native-bridge.js',import.meta.url),'utf8');assert.match(bridge,/getPending/,'Reconciliation can discover owned pending requests after missing/corrupt ID storage');
console.log('Device-local reminder calendar construction and pending-discovery contracts passed; no native delivery claim.');
