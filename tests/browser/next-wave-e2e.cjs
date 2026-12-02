const assert = require('node:assert/strict');
const path = require('node:path');
const puppeteer = require('puppeteer-core');

const ORIGIN = process.env.WAVELENGTH_ORIGIN || 'http://127.0.0.1:8773';
const URL = process.env.WAVELENGTH_URL || `${ORIGIN}/?next-wave-e2e=local`;
const SHOT_DIR = process.env.WAVELENGTH_SHOT_DIR || 'C:\\Temp';
let browser;

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

(async () => {
  browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const context = browser.defaultBrowserContext();
  await context.overridePermissions(ORIGIN, []);
  const page = await browser.newPage();
  await page.setViewport({ width:390, height:844, deviceScaleFactor:3, isMobile:true, hasTouch:true });
  const runtimeErrors = collectErrors(page);
  await page.emulateTimezone('America/New_York');
  await page.evaluateOnNewDocument(() => {
    // Explicitly synthetic provider fixtures, never live environmental evidence.
    const RealDate = Date;
    window.__clock = new RealDate('2026-10-25T12:00:00-04:00').getTime();
    window.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : [window.__clock])); }
      static now() { return window.__clock; }
    };
  });
  await page.evaluateOnNewDocument(() => {
    window.__synthetic = { uv:1, feel:96, aqi:43, first:'weather' };
    Object.defineProperty(navigator, 'geolocation', { configurable:true, value:{ getCurrentPosition(success) {
      success({ coords:{ latitude:26.7153, longitude:-80.0534 } });
    } } });
    const originalFetch = window.fetch.bind(window);
    window.fetch = async input => {
      const url = String(input), f = window.__synthetic;
      const aqi = url.includes('air-quality-api.open-meteo.com');
      const weather = url.includes('api.open-meteo.com/v1/forecast');
      if (!aqi && !weather) return originalFetch(input);
      if ((aqi ? 'aqi' : 'weather') !== f.first) await new Promise(resolve => setTimeout(resolve, 25));
      const time = `2026-10-25T${String(new Date().getHours()).padStart(2,'0')}:00`, timezone = 'America/New_York';
      return new Response(JSON.stringify(aqi ? { timezone, current:{ time, us_aqi:f.aqi } } : {
        timezone, current:{ time, apparent_temperature:f.feel, uv_index:f.uv, is_day:1 },
        daily:{ time:['2026-10-25'], sunrise:['2026-10-25T06:58'], sunset:['2026-10-25T19:42'] },
      }), { status:200, headers:{ 'Content-Type':'application/json' } });
    };
  });


  await page.goto(URL, { waitUntil:'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil:'networkidle0' });
  await page.waitForSelector('#nextWaveCard');
  await page.evaluate(() => {
    const midday = new Date();
    midday.setHours(12, 0, 0, 0);
    renderHabits(midday);
  });

  const neutral = await page.evaluate(() => ({
    heading:document.getElementById('nextWaveHeading').textContent,
    title:document.getElementById('nextWaveTitle').textContent,
    detail:document.getElementById('nextWaveDetail').textContent,
    actionHidden:document.getElementById('nextWaveAction').hidden,
    viewportWidth:innerWidth,
    documentWidth:document.documentElement.scrollWidth,
    cardHeights:[...document.querySelectorAll('.habit')].map(card => Math.round(card.getBoundingClientRect().height)),
  }));
  assert.equal(neutral.heading, '🧭 Next Up');
  assert.ok(neutral.title.length > 0);
  assert.ok(neutral.detail.length > 0);
  assert.equal(neutral.actionHidden, false);
  assert.equal(neutral.documentWidth, neutral.viewportWidth);
  assert.ok(neutral.cardHeights.every(height => height === 104), JSON.stringify(neutral.cardHeights));
  assert.equal(await page.evaluate(() => !!document.querySelector('#insightSunrise, #insightHeat, .insight-grid')), false);

  const mergeOrders = await page.evaluate(async () => {
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    const key = dateKey(now);
    state.done[key] = { daylight:true, sunscreen:true };
    state.progress = state.progress || {};
    saveState();
    renderHabits(now);
    const capture = () => ({
      title:document.getElementById('nextWaveTitle').textContent,
      targetLabel:document.getElementById('nextWaveTarget')?.textContent || '',
      detail:document.getElementById('nextWaveDetail').textContent,
      snapshot:{ ...rhythmWeatherData },
    });
    rhythmWeatherData = null;
    window.__synthetic.first = 'weather';
    await renderInsights(now);
    const forecastFirst = capture();
    rhythmWeatherData = null;
    window.__synthetic.first = 'aqi';
    await renderInsights(now);
    const aqiFirst = capture();
    return { forecastFirst, aqiFirst };
  });
  assert.deepEqual(mergeOrders.forecastFirst, mergeOrders.aqiFirst);
  assert.equal(mergeOrders.forecastFirst.title, 'Outdoor walk or movement');
  assert.equal(mergeOrders.forecastFirst.detail, 'AQI 43 · Good air quality.');
  const provenance = await page.evaluate(() => {
    const now = new Date();
    const beach = HABITS.find(habit => habit.id === 'beach');
    const valid = JSON.parse(JSON.stringify(rhythmWeatherData));
    const active = data => getAuthoredHabitCueState(beach.rhythm, 'outdoor', now, data).active;
    const results = { valid:active(valid), ready:rhythmWeatherReadyGeneration === rhythmWeatherGeneration };
    for (const name of ['missing','stale','future','timezone','day','value']) {
      const data = JSON.parse(JSON.stringify(valid));
      const source = data.authoredCueSources.aqi;
      if (name === 'missing') delete data.authoredCueSources.aqi;
      if (name === 'stale') source.observedAt = now.getTime() - FORECAST_COPY_MAX_AGE_MS - 1;
      if (name === 'future') source.observedAt = now.getTime() + 1;
      if (name === 'timezone') source.timezone = 'UTC';
      if (name === 'day') source.dayKey = '2026-10-24';
      if (name === 'value') source.value += 1;
      results[name] = active(data);
    }
    return results;
  });
  assert.deepEqual(provenance, { valid:true, ready:true, missing:false, stale:false, future:false, timezone:false, day:false, value:false });

  const safety = await page.evaluate(async () => {
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    const key = dateKey(now);
    const beach = HABITS.find(habit => habit.id === 'beach');
    const daylight = HABITS.find(habit => habit.id === 'daylight');
    const originalBeachRhythm = JSON.parse(JSON.stringify(beach.rhythm));
    const originalDaylightRhythm = JSON.parse(JSON.stringify(daylight.rhythm));
    const capture = () => {
      const suggestion = getNextWaveSuggestion(HABITS, state.done, state.progress, now, rhythmWeatherData);
      return {
        reason:suggestion.reason,
        habitId:suggestion.habitId,
        aqi:rhythmWeatherData.aqi,
        outdoorFit:getHabitRecommendationFit(beach,now,rhythmWeatherData),
        versions:beach.context.versions || null,
        ready:rhythmWeatherReadyGeneration === rhythmWeatherGeneration,
        title:document.getElementById('nextWaveTitle').textContent,
        detail:document.getElementById('nextWaveDetail').textContent,
      };
    };

    state.done[key] = { daylight:true, sunscreen:true };
    beach.rhythm = { type:'aqi-below', threshold:150 };
    rhythmWeatherData = null;
    renderHabits(now);
    Object.assign(window.__synthetic, { aqi:121, uv:1 });
    await renderInsights(now);
    const loose150 = capture();

    beach.rhythm = { type:'aqi-below', threshold:200 };
    rhythmWeatherData = null;
    renderHabits(now);
    Object.assign(window.__synthetic, { aqi:160, uv:1 });
    await renderInsights(now);
    const loose200 = capture();

    beach.rhythm = { type:'aqi-below', threshold:50 };
    rhythmWeatherData = null;
    renderHabits(now);
    Object.assign(window.__synthetic, { aqi:78, uv:1 });
    await renderInsights(now);
    const strict50 = capture();

    state.done[key] = { sunscreen:true };
    beach.rhythm = null;
    daylight.rhythm = null;
    rhythmWeatherData = null;
    renderHabits(now);
    Object.assign(window.__synthetic, { aqi:43, uv:1 });
    await renderInsights(now);
    const daylightOptOut = capture();

    beach.rhythm = originalBeachRhythm;
    daylight.rhythm = originalDaylightRhythm;
    state.done[key] = { daylight:true, sunscreen:true };
    state.progress[key] = {};
    rhythmWeatherData = null;
    saveState();
    renderHabits(now);
    Object.assign(window.__synthetic, { aqi:43, uv:4, feel:96 });
    await renderInsights(now);
    return { loose150, loose200, strict50, daylightOptOut };
  });
  for (const [name,aqi,reason] of [['loose150',121,'poor-air-sensitive'],['loose200',160,'poor-air']]) {
    const observed=safety[name];
    assert.notEqual(observed.habitId,'beach','unsafe outdoor work cannot be a retired indoor alternative');
    assert.notEqual(observed.reason,'aqi-adapt');
    assert.doesNotMatch(observed.detail,/indoor activity/);
    assert.equal(observed.outdoorFit.eligible,false);
    assert.equal(observed.outdoorFit.reason,reason);
    assert.equal(observed.versions,null);
    assert.deepEqual([observed.aqi,observed.ready],[aqi,true]);
  }
  assert.notEqual(safety.strict50.reason, 'aqi-opportunity');
  assert.doesNotMatch(safety.strict50.detail, /AQI/);
  assert.notEqual(safety.daylightOptOut.reason, 'sunrise-light');
  assert.doesNotMatch(safety.daylightOptOut.detail, /Sunrise/);

  await page.waitForFunction(() => document.getElementById('nextWaveTitle').textContent === 'Outdoor walk or movement');
  const favorable = await page.evaluate(() => {
    const card = document.getElementById('nextWaveCard');
    const action = document.getElementById('nextWaveAction');
    return {
      eyebrow:document.getElementById('nextWaveEyebrow').textContent,
      title:document.getElementById('nextWaveTitle').textContent,
      targetLabel:document.getElementById('nextWaveTarget')?.textContent || '',
      detail:document.getElementById('nextWaveDetail').textContent,
      icon:document.getElementById('nextWaveIcon').textContent,
      habitId:action.dataset.habitId,
      actionHeight:Math.round(action.getBoundingClientRect().height),
      cardWidth:Math.round(card.getBoundingClientRect().width),
      bodyWidth:document.body.getBoundingClientRect().width,
    };
  });
  assert.deepEqual({
    eyebrow:favorable.eyebrow,
    title:favorable.title,
    targetLabel:favorable.targetLabel,
    detail:favorable.detail,
    icon:favorable.icon,
    habitId:favorable.habitId,
    actionHeight:favorable.actionHeight,
  }, {
    eyebrow:'Suggested now',
    title:'Outdoor walk or movement', targetLabel:'',
    detail:'AQI 43 · Good air quality.',
    icon:'🌊',
    habitId:'beach',
    actionHeight:40,
  });
  assert.ok(favorable.cardWidth <= favorable.bodyWidth, JSON.stringify(favorable));
  await page.$eval('#nextWaveCard', element => element.scrollIntoView({ block:'center' }));
  await page.screenshot({ path:path.join(SHOT_DIR, 'wavelength-next-wave.png') });

  await page.emulateMediaFeatures([{ name:'prefers-reduced-motion', value:'reduce' }]);
  await page.evaluate(() => {
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function(options) {
      window.__nextWaveScrollBehavior = options && options.behavior;
      return original.call(this, options);
    };
  });
  await page.click('#nextWaveAction');
  await page.waitForFunction(() => document.querySelector('.cat-tab.active')?.dataset.cat === 'movement');
  await page.waitForFunction(() => document.querySelector('.habit[data-id="beach"]')?.classList.contains('next-wave-focus'));
  await page.waitForFunction(() => {
    const cards = [...document.querySelectorAll('.habit[data-id]')];
    return cards.length > 0 && cards.every(card => getComputedStyle(card).opacity === '1');
  });
  const jump = await page.evaluate(() => {
    const target = document.querySelector('.habit[data-id="beach"]');
    const rect = target.getBoundingClientRect();
    return {
      activeCategory:document.querySelector('.cat-tab.active').dataset.cat,
      visibleHabits:[...document.querySelectorAll('.habit[data-id]')].map(card => ({ id:card.dataset.id, category:card.dataset.cat })),
      highlighted:target.classList.contains('next-wave-focus'),
      verticallyVisible:rect.bottom > 0 && rect.top < innerHeight,
      scrollBehavior:window.__nextWaveScrollBehavior,
    };
  });
  assert.equal(jump.activeCategory, 'movement');
  assert.ok(jump.visibleHabits.some(habit => habit.id === 'beach'), JSON.stringify(jump.visibleHabits));
  assert.ok(jump.visibleHabits.every(habit => habit.category === 'movement'), JSON.stringify(jump.visibleHabits));
  assert.equal(jump.highlighted, true);
  assert.equal(jump.verticallyVisible, true);
  assert.equal(jump.scrollBehavior, 'auto');
  await page.screenshot({ path:path.join(SHOT_DIR, 'wavelength-next-wave-focus.png') });

  await page.evaluate(async () => {
    const now = new Date();
    now.setHours(8, 0, 0, 0);
    window.__clock = now.getTime();
    const key = dateKey(now);
    state.done[key] = { sunscreen:true, daylight:true, beach:true };
    state.progress[key] = {};
    saveState();
    renderHabits(now);
  });
  await page.evaluate(async () => { await renderInsights(new Date()); });
  await page.waitForFunction(() => document.getElementById('nextWaveTitle').textContent === 'Drink water');
  const advanced = await page.evaluate(() => {
    const title = document.getElementById('nextWaveTitle');
    const target = document.getElementById('nextWaveTarget');
    return {
      title:title.textContent,
      reason:getNextWaveSuggestion(HABITS,state.done,state.progress,new Date(),rhythmWeatherData).reason,
      feel:rhythmWeatherData.feel,
      titleOverflow:title.scrollWidth > title.clientWidth,
      target:{
        label:target?.textContent || '',
        hidden:target?.hidden || false,
        overflow:target ? target.scrollWidth > target.clientWidth : true,
      },
      detail:document.getElementById('nextWaveDetail').textContent,
      habitId:document.getElementById('nextWaveAction').dataset.habitId,
      walkDone:document.querySelector('.habit[data-id="beach"]')?.classList.contains('done') || false,
    };
  });
  assert.deepEqual(advanced, {
    title:'Drink water',
    reason:'heat-hydrate',
    feel:96,
    titleOverflow:false,
    target:{ label:'16 oz', hidden:false, overflow:false },
    detail:'Drink extra water',
    habitId:'hydrate',
    walkDone:true,
  });
  await page.screenshot({ path:path.join(SHOT_DIR, 'wavelength-next-wave-hydrate-target.png') });

  await page.evaluate(() => {
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    window.__clock = now.getTime();
    const key = dateKey(now);
    const custom = HABITS.find(habit => habit.id === 'meditate');
    custom.text = '<img id="next-wave-injection" src=x onerror=alert(1)>';
    state.done[key] = Object.fromEntries(getScheduledHabits(HABITS, now)
      .filter(habit => habit.id !== 'meditate')
      .map(habit => [habit.id, true]));
    saveState();
    renderHabits(now);
  });
  await page.waitForFunction(() => document.getElementById('nextWaveAction').dataset.habitId === 'meditate');
  const safeCustomText = await page.evaluate(() => ({
    title:document.getElementById('nextWaveTitle').textContent,
    injectedNode:!!document.getElementById('next-wave-injection'),
  }));
  assert.equal(safeCustomText.title, '<img id="next-wave-injection" src=x onerror=alert(1)>');
  assert.equal(safeCustomText.injectedNode, false);

  await page.evaluate(async () => {
    HABITS.find(habit => habit.id === 'meditate').text = 'Meditate';
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    const key = dateKey(now);
    state.done[key] = { daylight:true, sunscreen:true };
    state.progress[key] = {};
    saveState();
    renderHabits(now);
    Object.assign(window.__synthetic, { aqi:121, uv:1, feel:72 });
    await renderInsights(now);
  });
  await page.waitForFunction(() => document.getElementById('nextWaveAction').dataset.habitId !== 'beach');
  const unfavorable = await page.evaluate(() => ({
    eyebrow:document.getElementById('nextWaveEyebrow').textContent,
    title:document.getElementById('nextWaveTitle').textContent,
    targetLabel:document.getElementById('nextWaveTarget')?.textContent || '',
    detail:document.getElementById('nextWaveDetail').textContent,
    habitId:document.getElementById('nextWaveAction').dataset.habitId,
  }));
  assert.notEqual(unfavorable.habitId,'beach','poor-air outdoor habit is no longer disguised as an indoor fallback');
  assert.notEqual(unfavorable.eyebrow,'Indoor alternative');
  assert.ok(unfavorable.detail.length>0);
  assert.doesNotMatch(unfavorable.detail,/indoor activity/);
  assert.equal(await page.evaluate(()=>{const now=new Date();now.setHours(12,0,0,0);return getHabitRecommendationFit(HABITS.find(h=>h.id==='beach'),now,rhythmWeatherData).eligible;}),false);

  await page.evaluate(() => {
    const now = new Date();
    const key = dateKey(now);
    state.done[key] = Object.fromEntries(getScheduledHabits(HABITS, now).map(habit => [habit.id, true]));
    saveState();
    renderHabits();
  });
  await page.waitForFunction(() => document.getElementById('nextWaveTitle').textContent === 'Today’s habits are complete.');
  const complete = await page.evaluate(() => ({
    eyebrow:document.getElementById('nextWaveEyebrow').textContent,
    title:document.getElementById('nextWaveTitle').textContent,
    targetLabel:document.getElementById('nextWaveTarget')?.textContent || '',
    detail:document.getElementById('nextWaveDetail').textContent,
    actionHidden:document.getElementById('nextWaveAction').hidden,
    runtimeWidth:document.documentElement.scrollWidth,
    viewportWidth:innerWidth,
  }));
  assert.deepEqual(complete, {
    eyebrow:'You’re caught up',
    title:'Today’s habits are complete.', targetLabel:'',
    detail:'You followed through on every scheduled habit.',
    actionHidden:true,
    runtimeWidth:390,
    viewportWidth:390,
  });

  const noScheduled = await page.evaluate(() => {
    const now = new Date();
    const originalDays = HABITS.map(habit => ({ id:habit.id, days:habit.days ? [...habit.days] : null }));
    const excludedDay = (now.getDay() + 1) % 7;
    HABITS.forEach(habit => { habit.days = [excludedDay]; });
    renderHabits(now);
    const result = {
      eyebrow:document.getElementById('nextWaveEyebrow').textContent,
      title:document.getElementById('nextWaveTitle').textContent,
      targetLabel:document.getElementById('nextWaveTarget')?.textContent || '',
      actionHidden:document.getElementById('nextWaveAction').hidden,
    };
    originalDays.forEach(original => {
      const habit = HABITS.find(item => item.id === original.id);
      if (original.days) habit.days = original.days;
      else delete habit.days;
    });
    renderHabits(now);
    return result;
  });
  assert.deepEqual(noScheduled, {
    eyebrow:'A quiet day',
    title:'No habits are scheduled today.', targetLabel:'',
    actionHidden:true,
  });

  await page.$eval('#resetBtn', button => button.scrollIntoView({ block:'center' }));
  await page.click('#resetBtn');
  await page.waitForFunction(() => Object.keys(state.done[dateKey(new Date())] || {}).length === 0);

  const generation = await page.evaluate(async () => {
    if (rhythmWeatherRefreshPromise) await rhythmWeatherRefreshPromise;
    if (nextWaveContextTimer !== null) {
      clearTimeout(nextWaveContextTimer);
      nextWaveContextTimer = null;
    }
    const originalFetch = window.fetch;
    const originalGetLocation = getLocation;
    const counts = { location:0, forecast:0, aqi:0 };
    const requestBody = url => {
      const now = new Date();
      const day = dateKey(now);
      const hour = String(now.getHours()).padStart(2, '0');
      if (String(url).includes('air-quality')) {
        return { current:{ time:`${day}T${hour}:00`, us_aqi:43 }, hourly:{ time:[`${day}T${hour}:00`], us_aqi:[43] }, timezone:Intl.DateTimeFormat().resolvedOptions().timeZone };
      }
      return {
        current:{ time:`${day}T${hour}:00`, apparent_temperature:72, uv_index:1, is_day:1 },
        hourly:{ time:[`${day}T${hour}:00`], apparent_temperature:[72], uv_index:[1], is_day:[1], precipitation_probability:[20] },
        daily:{ time:[day], sunrise:[`${day}T06:58`], sunset:[`${day}T19:42`] },
        timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,
      };
    };
    getLocation = () => {
      counts.location += 1;
      return Promise.resolve({ lat:26.7153, lon:-80.0534 });
    };
    const installFetch = (delay = 20) => {
      window.fetch = url => {
        const key = String(url).includes('air-quality') ? 'aqi' : 'forecast';
        counts[key] += 1;
        return new Promise(resolve => setTimeout(() => resolve({
          ok:true,
          json:() => Promise.resolve(requestBody(url)),
        }), delay));
      };
    };
    installFetch();
    try {
      const first = rhythmWeatherGeneration;
      const firstPromise = renderInsights(new Date());
      const secondPromise = renderInsights(new Date());
      const samePromise = firstPromise === secondPromise;
      const afterDouble = rhythmWeatherGeneration;
      await firstPromise;
      const singleFlight = {
        first,
        afterDouble,
        samePromise,
        location:counts.location,
        forecast:counts.forecast,
        aqi:counts.aqi,
        settled:rhythmWeatherRefreshPromise === null,
        ready:rhythmWeatherReadyGeneration === rhythmWeatherGeneration,
        finalAqi:rhythmWeatherData?.aqi ?? null,
      };

      const runRecovery = async (kind, dispatch) => {
        counts.location = 0;
        counts.forecast = 0;
        counts.aqi = 0;
        environmentLifecycleRefreshAt = 0;
        if (kind === 'missing') {
          rhythmWeatherData = null;
          rhythmWeatherReadyGeneration = rhythmWeatherGeneration;
        } else {
          rhythmWeatherData.hourlyForecastFetchedAt = Date.now() - ENVIRONMENT_SOFT_REFRESH_MS;
          rhythmWeatherReadyGeneration = rhythmWeatherGeneration;
        }
        dispatch();
        await Promise.resolve();
        const promise = rhythmWeatherRefreshPromise;
        if (promise) await promise;
        return {
          refreshStarted:!!promise,
          location:counts.location,
          forecast:counts.forecast,
          aqi:counts.aqi,
          ready:rhythmWeatherReadyGeneration === rhythmWeatherGeneration,
        };
      };
      const softDue = shouldRefreshEnvironmentalData(
        rhythmWeatherData,
        new Date(rhythmWeatherData.hourlyForecastFetchedAt + ENVIRONMENT_SOFT_REFRESH_MS),
        rhythmWeatherReadyGeneration,
        rhythmWeatherGeneration,
      );
      const missingDue = shouldRefreshEnvironmentalData(null, new Date(), rhythmWeatherGeneration, rhythmWeatherGeneration);
      const onlineRecovery = await runRecovery('soft', () => {
        window.dispatchEvent(new Event('online'));
        window.dispatchEvent(new Event('pageshow'));
        document.dispatchEvent(new Event('visibilitychange'));
      });
      const lifecycleRecovery = await runRecovery('missing', () => {
        window.dispatchEvent(new Event('pageshow'));
        document.dispatchEvent(new Event('visibilitychange'));
        window.dispatchEvent(new Event('online'));
      });

      counts.location = 0;
      counts.forecast = 0;
      counts.aqi = 0;
      rhythmWeatherData = { aqi:17 };
      rhythmWeatherReadyGeneration = rhythmWeatherGeneration;
      installFetch(40);
      const guardStart = rhythmWeatherGeneration;
      const guardedPromise = renderInsights(new Date());
      await Promise.resolve();
      rhythmWeatherGeneration += 1;
      await guardedPromise;
      const generationGuard = {
        generationDelta:rhythmWeatherGeneration - guardStart,
        location:counts.location,
        forecast:counts.forecast,
        aqi:counts.aqi,
        finalAqi:rhythmWeatherData?.aqi ?? null,
        staleGenerationNotReady:rhythmWeatherReadyGeneration !== rhythmWeatherGeneration,
        settled:rhythmWeatherRefreshPromise === null,
      };
      return { singleFlight, softDue, missingDue, onlineRecovery, lifecycleRecovery, generationGuard };
    } finally {
      window.fetch = originalFetch;
      getLocation = originalGetLocation;
    }
  });
  assert.deepEqual(generation.singleFlight, {
    first:generation.singleFlight.first,
    afterDouble:generation.singleFlight.first + 1,
    samePromise:true,
    location:1,
    forecast:1,
    aqi:1,
    settled:true,
    ready:true,
    finalAqi:43,
  }, 'two overlapping render requests share one settled generation and one request per endpoint');
  assert.equal(generation.softDue, true, 'a snapshot becomes refreshable exactly at the 30-minute soft due time');
  assert.equal(generation.missingDue, true, 'missing environmental data is immediately refreshable');
  assert.deepEqual(generation.onlineRecovery, {
    refreshStarted:true, location:1, forecast:1, aqi:1, ready:true,
  }, 'online plus lifecycle recovery coalesces a soft-due snapshot into one refresh');
  assert.deepEqual(generation.lifecycleRecovery, {
    refreshStarted:true, location:1, forecast:1, aqi:1, ready:true,
  }, 'lifecycle plus online recovery coalesces missing data into one refresh');
  assert.deepEqual(generation.generationGuard, {
    generationDelta:2,
    location:1,
    forecast:1,
    aqi:1,
    finalAqi:17,
    staleGenerationNotReady:true,
    settled:true,
  }, 'an invalidated generation cannot apply its settled response without starting a competing refresh');

  const rollover = await page.evaluate(() => {
    rhythmWeatherData = { sunrise:'6:00 AM', sunset:'8:00 PM', feel:72, uv:4, aqi:43 };
    const currentKey = dateKey(new Date());
    lastRenderedDateKey = '1900-01-01';
    rhythmWeatherGeneration = 0;
    window.dispatchEvent(new Event('pageshow'));
    return {
      snapshotCleared: rhythmWeatherData === null,
      generationBumped: rhythmWeatherGeneration > 0,
      keyUpdated: lastRenderedDateKey === currentKey,
    };
  });
  assert.equal(rollover.snapshotCleared, true, 'rollover clears every stale environmental channel');
  assert.equal(rollover.generationBumped, true, 'rollover bumps the generation');
  assert.equal(rollover.keyUpdated, true, 'rollover updates the rendered date key');

  const resetState = await page.evaluate(() => {
    const key = dateKey(new Date());
    return {
      doneCount:Object.keys(state.done[key] || {}).length,
      title:document.getElementById('nextWaveTitle').textContent,
      detail:document.getElementById('nextWaveDetail').textContent,
    };
  });
  assert.equal(resetState.doneCount, 0);
  assert.notEqual(resetState.title, 'Today\u2019s habits are complete.');
  assert.ok(resetState.detail.length > 0, JSON.stringify(resetState));

  const lifecycleRollover = await page.evaluate(() => {
    const currentKey = dateKey(new Date());
    document.getElementById('dateDay').textContent = 'stale date';
    lastRenderedDateKey = '1900-01-01';
    window.dispatchEvent(new Event('pageshow'));
    const pageshowRecovered = lastRenderedDateKey === currentKey && document.getElementById('dateDay').textContent !== 'stale date';
    lastRenderedDateKey = '1900-01-01';
    document.dispatchEvent(new Event('visibilitychange'));
    const visibilityRecovered = lastRenderedDateKey === currentKey;
    return {
      pageshowRecovered,
      visibilityRecovered,
      duplicateRefresh:refreshForDateRollover(new Date()),
      timerScheduled:dateRolloverTimer !== null,
    };
  });
  assert.deepEqual(lifecycleRollover, {
    pageshowRecovered:true,
    visibilityRecovered:true,
    duplicateRefresh:false,
    timerScheduled:true,
  });

  assert.deepEqual(runtimeErrors, [], `runtime errors: ${JSON.stringify(runtimeErrors)}`);
  console.log('next wave 390px Edge flow passed');
})().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
}).finally(async () => {
  if (browser) await browser.close();
});
