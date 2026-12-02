const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer-core');
const theme = process.env.WAVELENGTH_THEME || 'light';
const origin = process.env.WAVELENGTH_ORIGIN || 'http://127.0.0.1:8791';
const out = process.env.WAVELENGTH_SHOT_DIR || 'C:\\Temp';
let browser;
(async () => {
  browser = await puppeteer.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu']});
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(theme=>{if(/^https?:$/.test(location.protocol))localStorage.setItem('wavelength_theme',theme);},theme);
  await page.goto(origin+'/',{waitUntil:'networkidle0'});
  await page.evaluate(()=>openCategoriesPage());
  await new Promise(r=>setTimeout(r,450));
  const bar=await page.evaluate(()=>{
    const el=document.querySelector('.app-dock'),r=el.getBoundingClientRect();
    return {display:getComputedStyle(el).display,left:r.left,right:r.right,bottom:r.bottom,width:innerWidth,height:innerHeight,managementVisible:!document.getElementById('categoriesView').hidden};
  });
  assert.equal(bar.managementVisible,true,'Manage Habits is actually open');
  assert.notEqual(bar.display,'none','Manage Habits exposes primary navigation');
  assert.equal(bar.left,0);assert.equal(bar.right,bar.width);assert.equal(bar.bottom,bar.height);
  await page.click('#navInsights');
  await new Promise(r=>setTimeout(r,450));
  const exit=await page.evaluate(()=>({management:document.documentElement.dataset.managementOpen||null,insights:!document.getElementById('insightsView').hidden,selected:document.getElementById('navInsights').getAttribute('aria-selected'),allManagementHidden:[...document.querySelectorAll('.management-view')].every(v=>v.hidden&&v.inert)}));
  assert.deepEqual(exit,{management:null,insights:true,selected:'true',allManagementHidden:true},'Dock tab exits management cleanly');
  const settle=()=>new Promise(r=>setTimeout(r,300));
  const stateOf=()=>page.evaluate(()=>({main:document.documentElement.dataset.activeView,management:document.documentElement.dataset.managementView||null,selected:[...document.querySelectorAll('.dock-button[aria-selected="true"]')].map(b=>b.dataset.view),current:[...document.querySelectorAll('.dock-button[aria-current]')].map(b=>b.dataset.view),tabbable:[...document.querySelectorAll('.dock-button')].filter(b=>b.tabIndex===0).map(b=>b.dataset.view),focus:document.activeElement.id}));
  await page.goto(origin+'/?initial-main-history',{waitUntil:'networkidle0'});
  await page.click('#navSettings');await settle();await page.evaluate(()=>history.back());await settle();assert.equal((await stateOf()).main,'home','Back restores initial main destination');
  await page.evaluate(()=>history.forward());await settle();assert.equal((await stateOf()).main,'settings');
  const cases=[];
  // Both entry points, every list boundary, every main destination, actual asynchronous traversal.
  for(const from of ['home','settings'])for(const list of ['categoriesView','manageCategoryView','archivedHabitsView'])for(const target of ['home','insights','settings']){
    await page.reload({waitUntil:'networkidle0'});
    await page.evaluate(from=>{setActiveView(from);},from);await settle();
    await page.evaluate(list=>{openCategoriesPage();if(list!=='categoriesView')openManageCategoryPage('all','categories');if(list==='archivedHabitsView')openArchivedHabitsPage('all','manage');},list);
    await settle();
    let snapshot=await stateOf();
    assert.equal(snapshot.management,list);assert.deepEqual(snapshot.selected,[],'No main page falsely selected in management');assert.deepEqual(snapshot.current,[]);assert.deepEqual(snapshot.tabbable,[from]);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.app-dock')).display),'grid');
    assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.management-view:not([hidden]) .management-back')].every(b=>b.getBoundingClientRect().width>=44)),true,'Back chevrons retained');
    const id='nav'+target[0].toUpperCase()+target.slice(1);
    await page.click('#'+id);await settle();snapshot=await stateOf();
    assert.equal(snapshot.management,null);assert.equal(snapshot.main,target);assert.deepEqual(snapshot.selected,[target]);assert.deepEqual(snapshot.current,[target]);assert.deepEqual(snapshot.tabbable,[target]);assert.equal(snapshot.focus,id);
    await page.evaluate(()=>history.back());await settle();snapshot=await stateOf();assert.equal(snapshot.management,list,'Back restores exact nested list');assert.deepEqual(snapshot.selected,[]);
    await page.evaluate(()=>history.forward());await settle();snapshot=await stateOf();assert.equal(snapshot.management,null);assert.equal(snapshot.main,target,'Forward restores chosen destination');
    // Repeat without accumulating an asynchronous management pop that can undo the destination.
    await page.evaluate(()=>history.back());await settle();await page.click('#'+id);await settle();assert.equal((await stateOf()).main,target);assert.equal((await stateOf()).management,null);
    cases.push({from,list,target});
  }
  // Management enters from Settings without claiming Home; arrow and boundary keys activate destinations.
  for(const [key,target] of [['Home','home'],['End','settings'],['ArrowRight','home'],['ArrowLeft','insights']]){
    await page.evaluate(()=>{setActiveView('settings');openCategoriesPage();});await settle();await page.focus('#navSettings');await page.keyboard.press(key);await settle();
    assert.equal((await stateOf()).main,target);assert.deepEqual((await stateOf()).selected,[target]);
  }
  // Editors remain distraction-free, and even synthetic dock activation cannot discard a dirty draft.
  for(const editor of ['habit-create','habit-edit','category-create','category-edit']){
    await page.reload({waitUntil:'networkidle0'});await page.evaluate(editor=>{openCategoriesPage();if(editor==='habit-create')openNewHabitEditorPage('all','manage');else if(editor==='habit-edit')openHabitEditorPage(HABITS[0].id);else openCategoryEditorPage(editor==='category-edit'?getActiveCategoryDefinitions(categoryState)[0].id:null);},editor);await settle();
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.app-dock')).display),'none');
    const input=editor==='habit-edit'?'#habitEditorView .eh-note':editor==='habit-create'?'#habitNameInput':'#categoryNameInput';
    if(await page.$eval(input,el=>!el.readOnly&&!el.disabled)){
      await page.$eval(input,el=>{el.value='Unsaved management dock draft';el.dispatchEvent(new Event('input',{bubbles:true}));});
      const before=await stateOf();let dialogs=0;const reject=async dialog=>{dialogs++;await dialog.dismiss();};page.on('dialog',reject);
      const keepHabitDraft=async()=>{if(editor.startsWith('habit-')){await page.waitForSelector('#habitDiscardDialog[open]');assert.equal(await page.evaluate(()=>document.activeElement.id),'habitDiscardKeep');await page.click('#habitDiscardKeep');}};
      await page.evaluate(()=>document.getElementById('navInsights').click());await keepHabitDraft();await settle();assert.equal((await stateOf()).management,before.management);assert.equal(await page.$eval(input,el=>el.value),'Unsaved management dock draft');
      await page.evaluate(()=>history.back());await keepHabitDraft();await settle();assert.equal((await stateOf()).management,before.management);assert.equal(await page.$eval(input,el=>el.value),'Unsaved management dock draft');assert.equal(dialogs,editor.startsWith('habit-')?0:2,'Both dock and browser Back protect drafts: explicit habit modal, unchanged category confirm');page.off('dialog',reject);
    }
  }
  // Narrow iPhone viewport stress; safe-area below is simulated CSS, not native acceptance.
  const layouts=[];
  for(const width of [320,375,390])for(const safe of [0,34])for(const list of ['categoriesView','manageCategoryView','archivedHabitsView']){
    await page.setViewport({width,height:667,isMobile:true,hasTouch:true,deviceScaleFactor:1});await page.reload({waitUntil:'networkidle0'});
    await page.evaluate(list=>{openCategoriesPage();if(list!=='categoriesView')openManageCategoryPage('all','categories');if(list==='archivedHabitsView')openArchivedHabitsPage('all','manage');},list);
    if(safe)await page.addStyleTag({content:`.app-dock{padding-bottom:${6+safe}px!important}#categoriesView,#manageCategoryView,#archivedHabitsView{padding-bottom:${90+safe}px!important}`});
    await settle();await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await settle();
    const geometry=await page.evaluate(()=>{const v=document.querySelector('.management-view:not([hidden])'),bar=document.querySelector('.app-dock').getBoundingClientRect(),actions=[...v.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().height>0),last=actions.at(-1)?.getBoundingClientRect();return {left:bar.left,right:bar.right,bottom:bar.bottom,width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,lastBottom:last?.bottom,barTop:bar.top};});
    assert.equal(geometry.left,0);assert.equal(geometry.right,width);assert.equal(geometry.bottom,667);assert.equal(geometry.overflow,false);assert.ok(geometry.lastBottom<=geometry.barTop,'Last reachable list action clears dock');
    layouts.push({width,safe,list,...geometry});
    if(width===375)await page.screenshot({path:path.join(out,`management-${list}-${safe}.png`),fullPage:false});
  }
  await page.reload({waitUntil:'networkidle0'});await page.evaluate(()=>{setActiveView('home');window.scrollTo(0,300);});await settle();
  const savedScroll=await page.evaluate(()=>scrollY);await page.evaluate(()=>openCategoriesPage());await settle();await page.click('#navHome');await settle();assert.equal(await page.evaluate(()=>scrollY),savedScroll,'Management scroll never contaminates saved Home position');
  await page.evaluate(()=>{openCategoriesPage();openManageCategoryPage('all','categories');});await settle();await page.evaluate(()=>window.scrollTo(0,320));await settle();
  const listScroll=await page.evaluate(()=>scrollY);assert.ok(listScroll>0);
  await page.click('#navSettings');await settle();await page.evaluate(()=>history.back());await settle();assert.equal(await page.evaluate(()=>scrollY),listScroll,'Back restores browsing list scroll');
  assert.deepEqual(errors,[]);
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'management-bottom-nav-evidence.json'),JSON.stringify({theme,bar,exit,cases,layouts,errors},null,2));
  console.log('PASS management bottom navigation '+theme);
  await browser.close();
})().catch(async e=>{console.error(e);if(browser)await browser.close();process.exitCode=1;});
