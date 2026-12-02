import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const section=source.slice(source.indexOf('// BEGIN TRANSPARENT RULE MODEL'),source.indexOf('// END TRANSPARENT RULE MODEL'));
const fn=name=>{const start=source.indexOf('function '+name+'(');return source.slice(start,source.indexOf('\nfunction ',start+1));};
const box={};vm.createContext(box);vm.runInContext(section+'\n'+fn('normalizePreferenceWindow')+'\n'+fn('getCustomPreferredTimeSelection')+'\nthis.api={normalizeRecommendationPolicy,compileRecommendationPolicy,legacyRecommendationPolicy,getCustomPreferredTimeSelection}',box);
const a=box.api,plain=x=>JSON.parse(JSON.stringify(x)),base=a.legacyRecommendationPolicy({id:'custom',context:{idealStart:0}},false);
assert.equal(base.preference.mode,'any','Derived custom midnight is not authored Around');
for(let minute=0;minute<1440;minute++){
 const policy={...base,preference:{mode:'around',minute}};
 const normalized=a.normalizeRecommendationPolicy(policy),ctx=a.compileRecommendationPolicy(normalized);
 assert.equal(ctx.idealStart,Math.max(0,minute-15));assert.equal(ctx.idealEnd,Math.min(1440,minute+15));assert.equal(ctx.start,0);assert.equal(ctx.end,1440);assert.equal(ctx.urgencyStart,undefined);
 const time=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
 for(const raw of [undefined,null,{idealStart:0,idealEnd:15}])assert.deepEqual(plain(a.getCustomPreferredTimeSelection(raw,policy)),{mode:'specific',time});
}
for(const minute of [-1,1440,NaN,Infinity,1.5,'12',undefined])assert.throws(()=>a.normalizeRecommendationPolicy({...base,preference:{mode:'around',minute}}));
assert.throws(()=>a.normalizeRecommendationPolicy({...base,preference:{mode:'around',minute:720,extra:1}}));
for(const raw of [{idealStart:0,idealEnd:15},{idealStart:360,idealEnd:720},{idealStart:700},{idealEnd:1000}]){
 const p=a.legacyRecommendationPolicy({id:'old',preferenceWindow:raw},true);assert.equal(p.preference.mode,'legacy-window');assert.deepEqual(plain(a.getCustomPreferredTimeSelection(raw,p)),{mode:'saved',time:''});assert.deepEqual(plain(p.preference),{mode:'legacy-window',...raw});
}
assert.deepEqual(plain(a.getCustomPreferredTimeSelection({idealStart:720,idealEnd:721})),{mode:'specific',time:'12:00'});
assert.deepEqual(plain(a.getCustomPreferredTimeSelection(null,{...base,preference:{mode:'relative',anchor:'wake',offset:0,span:30}})),{mode:'relative',time:''});
assert.deepEqual(plain(a.getCustomPreferredTimeSelection(null,{...base,preference:{mode:'window',start:705,end:735}})),{mode:'saved',time:''});
assert.deepEqual(plain(a.legacyRecommendationPolicy({id:'goals',context:{idealStart:360}},true).preference),{mode:'around',minute:360});
console.log('PASS lossless Around all 1440 minutes, optional effective policy, strict rejection, frozen omitted legacy API and raw windows');
