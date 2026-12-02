import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');const start=source.indexOf('function getDailyStreakTargetCopy(');assert.ok(start>=0,'One shared daily streak target explanation exists');const end=source.indexOf('\n}',start)+2;const box={};vm.createContext(box);vm.runInContext(source.slice(start,end)+'\nthis.copy=getDailyStreakTargetCopy;',box);
for(const n of [2,3,4])assert.match(box.copy({scheduledCount:n,target:n}),new RegExp('all '+n+' scheduled habits','i'));
for(const n of [5,8])assert.match(box.copy({scheduledCount:n,target:5}),/any 5 scheduled habits/i);
assert.match(box.copy({scheduledCount:0,target:0}),/rest|no habits scheduled/i);
console.log('Shared adaptive streak explanation handles rest, all fewer-than-five, and any-five schedules.');
