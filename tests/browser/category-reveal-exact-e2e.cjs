'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { launch } = require('puppeteer-core');

const theme = process.env.WAVELENGTH_THEME || 'light';
const origin = process.env.WAVELENGTH_ORIGIN;

async function main() {
  const browser = await launch({ executablePath:process.env.WAVELENGTH_BROWSER ||
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless:true, args:['--no-sandbox','--disable-gpu','--disable-renderer-backgrounding'] });
  try {
    console.log(JSON.stringify({ browser:await browser.version(), theme }));
    const page = await browser.newPage();
    await page.setViewport({ width:390, height:844, isMobile:true, hasTouch:true });
    await page.setBypassServiceWorker(true);
    await page.setRequestInterception(true);
    page.on('request', request => request.url().startsWith(origin) ||
      !/^https?:/.test(request.url()) ? request.continue() : request.abort());
    await page.evaluateOnNewDocument(theme => localStorage.setItem('wavelength_theme', theme), theme);
    const response = await page.goto(origin, { waitUntil:'load' });
    assert.equal(response.status(), 200);
    const sha = createHash('sha256').update(await response.buffer()).digest('hex');
    if (process.env.WAVELENGTH_SOURCE_SHA256) assert.equal(sha, process.env.WAVELENGTH_SOURCE_SHA256);
    console.log(JSON.stringify({ html:sha }));
    assert.equal(await page.$eval('html', el => el.dataset.theme), theme);
    await page.evaluate(() => {
      const rail = document.getElementById('categoryTabRail');
      const button = id => rail.querySelector(`[data-cat="${id}"]`);
      const frame = () => new Promise(requestAnimationFrame);
      const read = id => {
        const tab = button(id), rect = tab.getBoundingClientRect(), r = rail.getBoundingClientRect();
        const style = getComputedStyle(rail), start = r.left + rail.clientLeft;
        const paddedLeft = start + parseFloat(style.paddingLeft);
        const paddedRight = start + rail.clientWidth - parseFloat(style.paddingRight);
        const [highlight] = document.querySelectorAll('.habit.next-wave-focus');
        const focus = highlight?.getBoundingClientRect();
        return { left:rail.scrollLeft, scrollMax:rail.scrollWidth-rail.clientWidth, y:scrollY, x:scrollX,
          pillLeft:rect.left, pillRight:rect.right, paddedLeft, paddedRight, snap:style.scrollSnapType,
          current:currentCat, active:rail.querySelector('.active')?.dataset.cat, history:JSON.stringify(history.state),
          highlight:highlight && { id:highlight.dataset.id, inViewport:focus.top >= 0 && focus.bottom <= innerHeight } };
      };
      const settle = async (id, minMs = 550) => {
        const start = performance.now(), frames = [];
        let previous, stable = 0;
        do {
          await frame();
          const state = read(id);
          const { left,y,highlight } = state;
          frames.push({ t:Math.round(performance.now()-start),left,y,highlight });
          stable = previous && left === previous.left && y === previous.y ? stable+1 : 0;
          if (performance.now()-start >= minMs && stable >= 10) return { after:state,frames };
          previous = state;
        } while (performance.now()-start <= 3500);
        throw Error(`scroll did not settle: ${JSON.stringify(frames)}`);
      };
      const setup = async ({ end = false, y = 0 } = {}) => {
        rail.querySelector('[data-cat="all"]').click();
        rail.scrollTo({ left:end ? rail.scrollWidth : 0, behavior:'instant' });
        window.scrollTo({ top:y, behavior:'instant' });
        await settle('all', 180);
      };
      window.categoryProbe = { rail, button, frame, read, settle, setup };
    });

    const cases = [];
    async function run(name, preview, verify) {
      try {
        const result = await page.evaluate(preview);
        console.log(JSON.stringify({ name, ...result }));
        verify(result);
        cases.push({ name, pass:true });
      } catch (error) {
        cases.push({ name, pass:false });
        console.error(error.stack);
      }
    }
    function exact(before, after, id) {
      assert.equal(after.current, id);
      assert.equal(after.active, id);
      assert.ok(after.pillLeft >= after.paddedLeft-1 && after.pillRight <= after.paddedRight+1,
        `Active ${id} clipped: ${after.pillLeft}..${after.pillRight} padded ${after.paddedLeft}..${after.paddedRight}`);
      const delta = Math.min(0,before.pillLeft-before.paddedLeft) + Math.max(0,before.pillRight-before.paddedRight);
      const expected = Math.max(0, Math.min(before.scrollMax, before.left + delta));
      assert.ok(Math.abs(after.left-expected) <= 1, `minimum reveal expected ${expected}, got ${after.left}`);
      assert.equal(after.x,before.x);
      assert.equal(after.history,before.history);
    }
    function movedSmoothly(before, after, frames) {
      assert.ok(frames.some(({left}) => left > Math.min(before.left,after.left) && left < Math.max(before.left,after.left)),
        'expected intermediate native horizontal animation frames');
    }

    await run('Next Up Fuel: minimum rightward movement plus independent habit focus', async () => {
      const {setup,read,settle} = categoryProbe;
      await setup();
      const habit = HABITS.find(h => h.cat === 'fuel');
      const action = document.getElementById('nextWaveAction');
      action.dataset.habitId = habit.id;
      action.hidden = false;
      const before = read('fuel');
      action.click();
      return { habit:habit.id, before, ...await settle('fuel') };
    }, ({ habit,before,after,frames }) => {
      assert.ok(before.pillRight > before.paddedRight);
      exact(before,after,'fuel');
      movedSmoothly(before,after,frames);
      assert.ok(after.y > before.y);
      assert.ok(frames.some(({highlight}) => highlight?.id === habit && highlight.inViewport), 'seeded habit focused in viewport');
    });
    await run('Ordinary Morning activation: minimum leftward movement, no page motion', async () => {
      const {setup,read,button,settle} = categoryProbe;
      await setup({ end:true, y:120 });
      const before = read('morning');
      button('morning').click();
      return { before, ...await settle('morning') };
    }, ({ before,after,frames }) => {
      assert.ok(before.pillLeft < before.paddedLeft);
      exact(before,after,'morning');
      movedSmoothly(before,after,frames);
      assert.ok(frames.every(({y}) => y === before.y));
    });
    await run('Already-visible category keeps the exact in-flight position when it takes over', async () => {
      const {setup,read,button,frame,rail,settle} = categoryProbe;
      await setup({ y:120 });
      const last = rail.lastElementChild.dataset.cat;
      const candidate = 'fuel';
      const from = read(candidate);
      button(last).click();
      const start = performance.now();
      let before;
      do {
        await frame();
        before = read(candidate);
        if (before.left > from.left + 1 && before.left < before.scrollMax &&
            before.pillLeft >= before.paddedLeft && before.pillRight <= before.paddedRight) break;
        if (performance.now()-start > 1200) throw Error(`did not observe moving rail with Fuel visible: ${JSON.stringify(before)}`);
      } while (true);
      button(candidate).click();
      return { from, before, ...await settle(candidate) };
    }, ({ from,before,after,frames }) => {
      assert.ok(before.left > from.left+1 && before.left < before.scrollMax &&
        before.pillLeft >= before.paddedLeft && before.pillRight <= before.paddedRight);
      exact(before,after,'fuel');
      assert.equal(after.left,before.left);
      assert.ok(frames.every(({left,y}) => left === before.left && y === before.y));
    });
    await page.emulateMediaFeatures([{ name:'prefers-reduced-motion',value:'reduce' }]);
    await run('Reduced motion: Fuel minimum reveal is immediate and rail-only', async () => {
      const {setup,read,button,settle} = categoryProbe;
      await setup({ y:120 });
      const before = read('fuel');
      button('fuel').click();
      return { before,immediate:read('fuel'),...await settle('fuel') };
    }, ({ before,immediate,after,frames }) => {
      assert.ok(before.pillRight > before.paddedRight);
      exact(before,immediate,'fuel');
      exact(before,after,'fuel');
      assert.ok(frames.every(({left,y}) => left === immediate.left && y === before.y));
    });
    console.log(JSON.stringify({ cases }));
    if (cases.some(({pass}) => !pass)) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });
