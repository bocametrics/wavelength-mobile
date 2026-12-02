import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
function extract(name){const start=source.indexOf(`function ${name}(`);assert.ok(start>=0,`${name} exists`);const next=source.indexOf('\nfunction ',start+1);return source.slice(start,next<0?undefined:next);}
const box={};vm.createContext(box);vm.runInContext(extract('decodeDurationComponents')+'\n'+extract('encodeDurationComponents')+'\nthis.api={decodeDurationComponents,encodeDurationComponents}',box);
const {decodeDurationComponents:d,encodeDurationComponents:e}=box.api;
const plain=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(plain(d(125)),{hours:'2',minutes:'5'});
assert.deepEqual(plain(d(null)),{hours:'',minutes:''});
for(const n of [0.25,1500,999999.99]){const parts=d(n);assert.equal(e(parts.hours,parts.minutes,{...parts,value:n}),n);}
assert.equal(e('1','30'),90);assert.equal(e('24','0'),1440);assert.equal(e('',''),null);
for(const [h,m] of [['0','0'],['25','0'],['1','60'],['-1','5'],['1.5','0'],['','2000000000000'],['Infinity','0']])assert.throws(()=>e(h,m));
console.log('PASS transparent Duration: components, changed-only 24h cap, legacy fractions/oversize, unset distinct from zero');
