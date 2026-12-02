'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),puppeteer=require('puppeteer-core');
const theme=process.env.WAVELENGTH_THEME||'light',origin=process.env.WAVELENGTH_ORIGIN||'http://127.0.0.1:8791',out=process.env.WAVELENGTH_SHOT_DIR||'C:\\Temp';
let browser;
(async()=>{
  browser=await puppeteer.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true,defaultViewport:{width:390,height:844},args:['--no-sandbox','--disable-gpu']});
  const page=await browser.newPage(); const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.evaluateOnNewDocument(theme=>{if(/^https?:$/.test(location.protocol))localStorage.setItem('wavelength_theme',theme); navigator.geolocation.getCurrentPosition=(_ok,fail)=>fail?.({code:1,message:'Owned regression fixture'});},theme);
  await page.goto(origin,{waitUntil:'networkidle0'});
  await page.evaluate(()=>{
    openNewHabitEditorPage('movement','home');
    const input=document.querySelector('#habitEditorBody .eh-text');
    input.value='Guard return probe';
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await page.waitForFunction(()=>!document.getElementById('habitEditorView').hidden&&getComputedStyle(document.getElementById('habitEditorView')).opacity==='1');
  assert.equal(await page.$eval('#habitEditorSave',b=>b.disabled),false);
  await page.evaluate(()=>{
    window.__guardTrace=[];window.__originalRenderNextWave=renderNextWave;
    renderNextWave=function(...args){window.__guardTrace.push({guard:renderingCommittedHabitEditorSnapshot,editorHidden:document.getElementById('habitEditorView').hidden});return window.__originalRenderNextWave.apply(this,args);};
  });
  await page.click('#habitEditorSave');
  await page.waitForFunction(()=>document.getElementById('habitEditorView').hidden,{timeout:5000});
  await new Promise(r=>setTimeout(r,250));
  const result=await page.evaluate(()=>{
    const trace=window.__guardTrace.slice();renderNextWave=window.__originalRenderNextWave;
    return {trace,guard:renderingCommittedHabitEditorSnapshot,management:document.documentElement.dataset.managementOpen||null,added:habitCatalogState.customDefinitions.some(h=>h.text==='Guard return probe')};
  });
  fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'management-committed-return-evidence.json'),JSON.stringify({theme,result,errors},null,2));
  assert.ok(result.added,'actual Save committed the new habit');
  assert.ok(result.trace.length>0,'actual save-return renders were observed');
  assert.deepEqual(result.trace.filter(r=>!r.guard),[],'All synchronous committed save-return recommendation renders must be guarded');
  assert.equal(result.guard,false,'guard is released after return');
  assert.equal(result.management,null);assert.deepEqual(errors,[]);
  console.log('PASS management committed-return '+theme);
  await browser.close();
})().catch(async e=>{console.error(e);if(browser)await browser.close();process.exitCode=1;});
