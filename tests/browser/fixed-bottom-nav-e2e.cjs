const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const puppeteer = require('puppeteer-core');
const origin = process.env.WAVELENGTH_ORIGIN || 'http://127.0.0.1:8791';
const theme = process.env.WAVELENGTH_THEME || 'light';
const out = process.env.WAVELENGTH_SHOT_DIR || 'C:\\Temp';
let browser;
(async () => {
  browser = await puppeteer.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless:true, args:['--no-sandbox','--disable-gpu']});
  const page = await browser.newPage();
  const errors = [], checks = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.evaluateOnNewDocument(theme => {
    if (!/^https?:$/.test(location.protocol)) return;
    localStorage.setItem('wavelength_theme', theme);
    Object.defineProperty(navigator, 'geolocation', {value:{getCurrentPosition(_ok, fail){fail({code:1,message:'Isolated geometry fixture'});}},configurable:true});
  }, theme);
  async function geometry(label) {
    await new Promise(r => setTimeout(r, 450));
    const g = await page.evaluate(() => {
      const bar = document.querySelector('.app-dock'), r = bar.getBoundingClientRect(), s = getComputedStyle(bar);
      return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,
        background:s.backgroundColor,surface:getComputedStyle(document.documentElement).getPropertyValue('--surface').trim(),radius:s.borderRadius,position:s.position,
        paddingBottom:parseFloat(s.paddingBottom),paddingTop:parseFloat(s.paddingTop),
        ancestor:bar.parentElement.tagName,theme:document.documentElement.dataset.theme,
        buttons:[...bar.querySelectorAll('button')].map(b=>({height:b.getBoundingClientRect().height,width:b.getBoundingClientRect().width}))};
    });
    checks.push({label,...g});
    assert.equal(g.left,0, `${label}: bar seals left card gap`);
    assert.equal(g.right,g.width, `${label}: bar seals right card gap`);
    assert.equal(g.bottom,g.height, `${label}: bar anchors to viewport bottom`);
    assert.equal(g.scrollWidth,g.width, `${label}: no horizontal overflow`);
    assert.equal(g.position,'fixed'); assert.equal(g.radius,'0px'); assert.equal(g.ancestor,'BODY'); assert.equal(g.theme,theme);
    assert.match(g.background,/^rgb\(/, `${label}: fully opaque background`);
    assert.ok(g.buttons.every(b=>b.height>=44 && b.width>=44),'all targets retain the approved 44px minimum');
    assert.ok(g.buttons.every(b=>b.height===44),'compact visible controls are 44px high');
    assert.equal(g.paddingTop,4,'only the top padding tightens');
    assert.equal(g.height-g.top,49+g.paddingBottom,'compact bar retains border, 44px controls and full bottom safe area');
    return g;
  }
  for (const [width,height] of [[390,844],[320,568],[1440,900],[844,390],[390,500],[390,844]]) {
    await page.setViewport({width,height,deviceScaleFactor:1,isMobile:width<900,hasTouch:width<900});
    const response = await page.goto(origin+'/?fixed-bottom-nav=stress', {waitUntil:'networkidle0'});
    const sourceHash = crypto.createHash('sha256').update(await response.buffer()).digest('hex');
    if (process.env.WAVELENGTH_SOURCE_SHA256) assert.equal(sourceHash,process.env.WAVELENGTH_SOURCE_SHA256);
    await geometry(`launch ${width}x${height}`);
    if (width===320 || width===1440 || (width===390 && height===844)) await page.screenshot({path:path.join(out,`fixed-bottom-nav-${theme}-${width}x${height}.png`)});
    await page.evaluate(() => window.scrollTo(0,document.body.scrollHeight));
    await geometry(`scroll ${width}x${height}`);
    await page.reload({waitUntil:'networkidle0'});
    await geometry(`reload ${width}x${height}`);
  }
  await page.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await page.goto(origin+'/',{waitUntil:'networkidle0'});
  // Simulate nonzero env() values in disposable page styles, NOT native iOS safe-area acceptance.
  await page.evaluate(() => {
    for (const style of document.querySelectorAll('style')) style.textContent=style.textContent.replaceAll('env(safe-area-inset-bottom)','34px').replaceAll('env(safe-area-inset-left)','20px').replaceAll('env(safe-area-inset-right)','20px');
  });
  const simulated = await geometry('simulated safe area bottom34 sides20');
  assert.equal(simulated.paddingBottom,40,'bottom 6px + simulated 34px safe area is unchanged');
  assert.equal(simulated.height-simulated.top,89,'compact bar fully contains simulated safe area');
  // Place a REAL habit beneath gutter/padding clicks. Its ordinary handler remains live.
  await page.evaluate(() => {
    state.done[dateKey(new Date())]={breakfast:true};
    saveState(); renderHabits(new Date());
    window.scrollTo(0,0);
    const habit=document.querySelector('.habit[data-id="breakfast"]');
    if (!habit) throw new Error('fixture requires a real habit');
    habit.style.cssText='position:fixed!important;inset:auto 0 0 0!important;width:100vw!important;height:150px!important;z-index:219!important;animation:none!important;transform:none!important';
    window.__dockHabit = habit.dataset.id;
    window.__dockClicks = 0;
    habit.addEventListener('click',()=>window.__dockClicks++);
  });
  const before = await page.evaluate(() => ({state:JSON.stringify(state),raw:localStorage.getItem('wavelength_wpb')}));
  const gutters = await page.evaluate(()=>{
    const buttons=[...document.querySelectorAll('.dock-button')].map(b=>b.getBoundingClientRect());
    return buttons.slice(0,-1).map((r,i)=>[(r.right+buttons[i+1].left)/2,r.top+r.height/2]);
  });
  const clickPoints = [[1,843],[389,843],[195,843],[1,simulated.top+2],[389,simulated.top+2],[130,simulated.top+3],[260,simulated.top+3],...gutters];
  for (const [x,y] of clickPoints) {
    const hit = await page.evaluate(({x,y})=>!!document.elementFromPoint(x,y)?.closest('.app-dock'),{x,y});
    assert.ok(hit,`bar owns hit at ${x},${y}`);
    await page.mouse.click(x,y);
  }
  await page.touchscreen.tap(1,843);
  const after = await page.evaluate(() => ({state:JSON.stringify(state),raw:localStorage.getItem('wavelength_wpb'),clicks:window.__dockClicks}));
  assert.equal(after.clicks,0); assert.equal(after.state,before.state); assert.equal(after.raw,before.raw);
  checks.push({label:'real gutter/padding clicks',clicks:clickPoints.length,taps:1,clickPoints,habitClicks:after.clicks,stateUnchanged:true});
  await page.evaluate(()=>document.querySelector('.habit[data-id="'+window.__dockHabit+'"]').removeAttribute('style'));
  for (const [button,view] of [['navInsights','insightsView'],['navSettings','settingsView'],['navHome','homeView']]) {
    await page.click('#'+button);
    assert.equal(await page.$eval('#'+view,el=>el.hidden),false);
    assert.equal(await page.$eval('#'+button,el=>el.getAttribute('aria-selected')),'true');
    await geometry('route '+view);
  }
  await geometry('Home route settled before reset scroll');
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
  await geometry('Home reset scroll settled');
  const reset = await page.evaluate(() => {
    const el=document.getElementById('resetBtn');
    const r=el?.getBoundingClientRect(), bar=document.querySelector('.app-dock').getBoundingClientRect();
    return {exists:!!el,top:r?.top,bottom:r?.bottom,barTop:bar.top};
  });
  assert.ok(reset.exists,'Home reset remains available');
  assert.ok(reset.top>=0 && reset.bottom<=reset.barTop,JSON.stringify(reset));
  await page.evaluate(()=>{state.done[dateKey(new Date())]={breakfast:true};saveState();renderHabits(new Date());window.scrollTo(0,document.body.scrollHeight);});
  await page.click('#resetBtn');
  assert.equal(await page.evaluate(()=>Object.keys(state.done[dateKey(new Date())]||{}).length),0,'real click resets today');
  await page.click('#navSettings');
  await page.screenshot({path:path.join(out,`fixed-bottom-nav-${theme}-safe-settings.png`)});
  await page.click('#navHome');
  await geometry('final Home route settled');
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
  await geometry('final Home bottom clearance');
  const clearance=await page.evaluate(()=>({content:document.getElementById('homeView').getBoundingClientRect().bottom,bar:document.querySelector('.app-dock').getBoundingClientRect().top}));
  assert.ok(clearance.content<=clearance.bar,JSON.stringify(clearance));
  await page.screenshot({path:path.join(out,`fixed-bottom-nav-${theme}-safe-home.png`)});
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'fixed-bottom-nav-evidence.json'),JSON.stringify({theme,checks,reset,clearance,errors,safeArea:'simulated CSS env replacement; not iOS'},null,2));
  console.log(`PASS fixed bottom navigation ${theme}: ${checks.length} geometry/click checkpoints, ${clickPoints.length} real shield clicks + 1 touch tap, reset and content clearance; errors=0`);
  await browser.close();
})().catch(async e => {console.error(e);if(browser)await browser.close();process.exitCode=1;});
