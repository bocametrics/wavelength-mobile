import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
process.env.TZ = 'Pacific/Honolulu';
const source = fs.readFileSync(process.env.PROOF_SOURCE || new URL('../index.html', import.meta.url), 'utf8');
const start = source.indexOf('const INSIGHT_STORAGE_KEY =');
const end = source.indexOf('function normalizeProgressByDate', start);
const box = {dateKey:d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
vm.createContext(box);
vm.runInContext(source.slice(start,end)+'\nthis.normalize=normalizeInsightHistory;',box);
const habit = {id:'beach',context:{duration:20}};
function fixture(instant, day, from, to, timezone='America/New_York') {
  const shownAt = Date.parse(instant);
  return {version:2,days:{[day]:{recommendations:[{evidenceType:'forecast',habitId:'beach',reason:'forecast-conditions',shownAt,lastShownAt:shownAt,habitLabel:'Walk',measurementType:'check',forecast:{acquiredAt:shownAt-1000,timezone,policyVersion:1,kind:'interval',candidate:{start:`${day}T${from}`,end:`${day}T${to}`,readings:{precipitationProbability:60}},materialReasons:['rain'],limits:{rainSoftThreshold:50,rainStrongThreshold:70,rainMaterialDrop:30},sources:{weather:'open-meteo'}}}],completions:{}}}};
}
const good = fixture('2026-09-30T00:18:00-04:00','2026-09-30','00:30','00:50');
assert.deepEqual(JSON.parse(JSON.stringify(box.normalize(good,[habit],true))),good,'Named-zone day survives a different device date');
for (const [name,raw] of [
  ['DST gap',fixture('2026-03-08T01:58:00-05:00','2026-03-08','02:00','02:20')],
  ['DST overlap',fixture('2026-11-01T01:18:00-04:00','2026-11-01','01:30','01:50')],
  ['invalid zone',fixture('2026-09-30T00:18:00-04:00','2026-09-30','00:30','00:50','Not/AZone')],
]) assert.throws(()=>box.normalize(raw,[habit],true),/interval|timestamp|timezone/i,name);
for (const mutate of [
  r=>r.forecast.acquiredAt=r.shownAt+1,
  r=>r.forecast.acquiredAt=r.shownAt-90*60000-1,
  r=>r.forecast.sources.weather='untrusted',
  r=>r.forecast.candidate.end='2026-09-30T00:49',
  r=>r.forecast.limits.rainSoftThreshold=49,
  r=>delete r.forecast.candidate.readings.precipitationProbability,
]) {
  const raw=structuredClone(good); mutate(raw.days['2026-09-30'].recommendations[0]);
  assert.throws(()=>box.normalize(raw,[habit],true));
}
console.log('PASS named-zone cross-date preservation; gap/overlap/invalid-zone and six strict negatives');
