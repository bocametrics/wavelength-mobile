import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const builds = [
  ['mobile', path.resolve(here, '../index.html')],
  ['desktop', path.resolve(here, 'fixtures/friday_app_2026-07-12.html')],
];

async function assertStaleEnvironmentalResponses(html, label) {
  for (const change of ['generation','day','zone','offset']) {
    let day='2026-08-30', zone='America/New_York', offset=240, release, fetches=0, updates=0;
    const box={Date:class extends Date{getTimezoneOffset(){return offset;}},
      Intl:{DateTimeFormat:()=>({resolvedOptions:()=>({timeZone:zone})})}, dateKey:()=>day,
      AbortController, ENVIRONMENT_REQUEST_TIMEOUT_MS:1000, setTimeout:()=>1,clearTimeout:()=>{},
      getLocation:()=>new Promise(resolve=>release=resolve), fetch:()=>{fetches++;throw Error('stale request reached fetch');},
      refreshRhythmAnchorLabels:()=>{},renderNextWave:()=>{},updateRhythmAnchors:()=>updates++};
    vm.createContext(box);
    vm.runInContext(`let rhythmWeatherRefreshPromise=null,rhythmWeatherGeneration=1,rhythmWeatherReadyGeneration=1,rhythmWeatherController=null;\n`+
      ['getLocalClockSignature','renderInsights'].map(n=>extractFunction(html,n)).join('\n'),box);
    const pending=vm.runInContext('renderInsights(new Date())',box);
    if(change==='generation')vm.runInContext('rhythmWeatherGeneration++',box);
    else if(change==='day')day='2026-08-31';else if(change==='zone')zone='America/Chicago';else offset=300;
    release({lat:0,lon:0});await pending;
    assert.equal(fetches,0,`${label}: ${change} discards stale response before requests`);
    assert.equal(updates,0,`${label}: ${change} never publishes stale channels`);
    assert.equal(vm.runInContext('rhythmWeatherReadyGeneration',box),-1);
  }
}

function assertClockReconciliation(html, label, events = false) {
  let day='2026-08-30', zone='America/New_York', offset=240;
  const calls=[], handlers={};
  const box={Date:class extends Date { getTimezoneOffset(){return offset;} }, Intl:{DateTimeFormat:()=>({resolvedOptions:()=>({timeZone:zone})})},
    dateKey:()=>day, LOC_CACHE_KEY:'loc', localStorage:{removeItem:key=>calls.push(`cache:${key}`)},
    clearTimeout:id=>calls.push(`clear:${id}`),
    queueNativeNotificationSync:()=>calls.push('sync'),
    reloadHabits:()=>calls.push('reload'), updateDateDisplay:()=>calls.push('date'),
    renderHabits:()=>calls.push('habits'), renderInsights:()=>calls.push('insights'),
    scheduleNextDateRollover:()=>calls.push('dateTimer'), scheduleNextWaveContextRefresh:()=>calls.push('contextTimer'),
    document:{visibilityState:'visible',addEventListener:(n,f)=>handlers[n]=f}, window:{addEventListener:(n,f)=>handlers[n]=f},
    shouldRefreshEnvironmentalData:()=>false, renderNextWave:()=>calls.push('next'),
    abortSpy:()=>calls.push('abort'), now:{getTimezoneOffset:()=>offset}};
  vm.createContext(box);
  vm.runInContext(['getLocalClockSignature','refreshForDateRollover','reconcileLocalClock'].map(n=>extractFunction(html,n)).join('\n')+`
    let lastRenderedDateKey='2026-08-30', lastLocalClockSignature=getLocalClockSignature(now);
    let rhythmWeatherController, rhythmWeatherData, rhythmWeatherGeneration=4, rhythmWeatherReadyGeneration,
    rhythmWeatherRefreshPromise, environmentLifecycleRefreshAt, nextWaveFocusCue, recentNextWaveProgressCue,
    recentCompletionCue, nextWaveProgressCueTimer, completionCueTimer;
    function seed(){rhythmWeatherController={abort:abortSpy};rhythmWeatherData={uv:5,aqi:4,feel:80};
      rhythmWeatherReadyGeneration=4;rhythmWeatherRefreshPromise={};environmentLifecycleRefreshAt=99;
      nextWaveFocusCue={};recentNextWaveProgressCue={};recentCompletionCue={};nextWaveProgressCueTimer=7;completionCueTimer=8;}
    seed();`,box);
  if(events) for(const [target,event] of [['document','visibilitychange'],['window','pageshow']]) {
    const start=html.lastIndexOf(`${target}.addEventListener('${event}'`);
    assert.ok(start>=0, `${label}: ${event} exists`);
    const end=html.indexOf('\n  });',start);
    assert.ok(end>start);
    vm.runInContext(html.slice(start,end+7),box);
  }
  for(const change of ['day','zone','offset']) {
    vm.runInContext('seed()',box); calls.length=0;
    const generation=vm.runInContext('rhythmWeatherGeneration',box);
    if(change==='day')day='2026-08-31';else if(change==='zone')zone='America/Chicago';else offset=300;
    if(events) handlers[change==='zone'?'pageshow':'visibilitychange']();
    else assert.equal(vm.runInContext('reconcileLocalClock(now)',box),true);
    assert.deepEqual(calls.filter(x=>['abort','reload','date','habits','insights','sync','dateTimer','contextTimer'].includes(x)),
      ['abort','reload','date','habits','insights','sync','dateTimer','contextTimer'],`${label}: ${change} invalidates then rebuilds`);
    assert.equal(vm.runInContext('rhythmWeatherGeneration',box),generation+1);
    assert.equal(vm.runInContext('rhythmWeatherReadyGeneration',box),-1);
    assert.equal(vm.runInContext('environmentLifecycleRefreshAt',box),0);
    for(const name of ['rhythmWeatherController','rhythmWeatherData','rhythmWeatherRefreshPromise','nextWaveFocusCue','recentNextWaveProgressCue','recentCompletionCue','nextWaveProgressCueTimer','completionCueTimer'])
      assert.equal(vm.runInContext(name,box),null,`${label}: ${change} clears ${name}`);
    assert.ok(calls.includes('clear:7')&&calls.includes('clear:8'));
    if(change!=='day')assert.ok(calls.includes('cache:loc'));
  }
}

function extractFunction(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} is missing`);
  const brace = source.indexOf('{', start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let index = brace; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') { quote = char; continue; }
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  throw new Error(`${name} does not terminate`);
}

function loadFunctions(html) {
  const names = [
    'normalizeMeasurementConfig',
    'getHabitProgress',
    'isHabitProgressComplete',
    'dateKey',
    'normalizeHabitDays',
    'isHabitScheduledOn',
    'getScheduledHabits',
    'isConciseRhythmNote',
    'normalizeRhythmConfig',
    'getAqiCategory',
    'mergeRhythmWeatherData',
    'getNextDateRolloverDelay',
    'parseDisplayClockMinutes',
    'getDaylightState',
    'getEffectiveRecommendationContext',
    'getHabitRecommendationFit',
    'getHabitAdaptiveSuggestion',
    'isNextWaveProgressCueActive',
    'getNextWaveSuggestion',
  ];
  const rhythmPrelude = html.match(/const RHYTHM_TYPES\s*=\s*[^;]+;/);
  assert.ok(rhythmPrelude, 'rhythm constants are missing');
  const defaultsPrelude = html.match(/const DEFAULT_HABITS = (\[[\s\S]*?\n\]);/);
  const systemIdsPrelude = html.match(/const SYSTEM_HABIT_IDS\s*=\s*[^;]+;/);
  assert.ok(defaultsPrelude && systemIdsPrelude, 'actual shipped identity constants are missing');
  const generationPrelude = html.match(/let rhythmWeatherGeneration\s*=\s*0;/);
  assert.ok(generationPrelude, 'rhythm weather generation counter is missing');
  const context = {};
  vm.createContext(context);
  vm.runInContext(
    `${defaultsPrelude[0]}\n${systemIdsPrelude[0]}\n${rhythmPrelude[0]}\n${names.map(name => extractFunction(html, name)).join('\n')}\n` +
    `globalThis.exports = { ${names.join(', ')} };`,
    context,
  );
  return context.exports;
}

const indoorMovementVersion = {
  setting:'indoor', duration:10, conditions:{
    dark:{ reason:'after-dark-adapt', priority:'fallback', eyebrow:'Adapt tonight', detail:'Try 10 minutes of gentle indoor movement.' },
    'daylight-short':{ reason:'low-light-adapt', priority:'fallback', eyebrow:'Adapt tonight', detail:'Try 10 minutes of gentle indoor movement.' },
    'poor-air-sensitive':{ reason:'aqi-adapt', priority:'environmental', eyebrow:'Adapt today', detail:'AQI {aqi} · Move indoors if you’re sensitive.' },
    'poor-air':{ reason:'aqi-adapt', priority:'environmental', eyebrow:'Adapt today', detail:'AQI {aqi} · Move indoors today.' },
  },
};

const baseHabits = [
  { id:'daylight', cat:'morning', icon:'🌤️', text:'Get outdoor light after waking', note:'Morning light', rhythm:{ type:'sunrise' } },
  { id:'hydrate', cat:'morning', icon:'💧', text:'Drink water', note:'Water first', measurement:'amount', target:48, step:16, unit:'oz', rhythm:{ type:'temp-above', threshold:85, note:'Drink extra water' } },
  { id:'beach', cat:'movement', icon:'🌊', text:'Outdoor walk or movement', note:'Walk or roll', rhythm:{ type:'aqi-below', threshold:100 },
    context:{ setting:'outdoor', duration:20, goal:'Move every day', versions:{ indoor:indoorMovementVersion } } },
  { id:'sunscreen', cat:'hygiene', icon:'🧴', text:'Sun protection before outdoor time', note:'Protect your skin', rhythm:{ type:'uv-above', threshold:3, note:'Use sun protection' } },
  { id:'meditate', cat:'mind', icon:'🧠', text:'Meditate', note:'Breath focus' },
  { id:'winddown', cat:'evening', icon:'🌙', text:'Wind down', note:'Settle down' },
];

const atHour = hour => new Date(2026, 7, 28, hour, 0, 0, 0);
const doneFor = (date, ids) => ({
  [`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`]: Object.fromEntries(ids.map(id => [id, true])),
});
const plain = value => JSON.parse(JSON.stringify(value));

for (const [label, htmlPath] of builds) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const { getNextWaveSuggestion, mergeRhythmWeatherData, getNextDateRolloverDelay } = loadFunctions(html);

  const morning = atHour(8);
  const emptyDone = doneFor(morning, []);

  assert.deepEqual(
    plain(getNextWaveSuggestion(baseHabits, emptyDone, {}, morning, { aqi:121, uv:4, feel:96, sunrise:'6:58 AM' })),
    {
      habitId:'beach', category:'movement', icon:'🌊', reason:'aqi-adapt', eyebrow:'Adapt today',
      title:'Outdoor walk or movement', targetLabel:'',
      detail:'AQI 121 · Move indoors if you’re sensitive.', action:'View habit',
    },
    `${label}: unfavorable AQI adapts an incomplete outdoor habit before other cues`,
  );

  assert.equal(
    getNextWaveSuggestion(baseHabits, emptyDone, {}, morning, { aqi:160, uv:1 })?.title,
    'Outdoor walk or movement',
    `${label}: unhealthy AQI gives a direct indoor adaptation`,
  );

  assert.deepEqual(
    plain(getNextWaveSuggestion(baseHabits, emptyDone, {}, morning, { aqi:43, uv:4, feel:96, sunrise:'6:58 AM' })),
    {
      habitId:'sunscreen', category:'hygiene', icon:'🧴', reason:'uv-protect', eyebrow:'Suggested now',
      title:'Sun protection before outdoor time', detail:'UV 4 · Protection matters now', action:'View habit', targetLabel:'',
    },
    `${label}: active UV protection takes priority before an outdoor recommendation`,
  );

  assert.deepEqual(
    plain(getNextWaveSuggestion(baseHabits, doneFor(morning, ['sunscreen']), {}, morning, { aqi:43, uv:4, feel:96, sunrise:'6:58 AM' })),
    {
      habitId:'daylight', category:'morning', icon:'🌤️', reason:'sunrise-light', eyebrow:'Suggested now',
      title:'Get outdoor light after waking', detail:'Sunrise today · 6:58 AM', action:'View habit', targetLabel:'',
    },
    `${label}: morning light is offered near the start of the day when still incomplete`,
  );

  assert.deepEqual(
    plain(getNextWaveSuggestion(baseHabits, doneFor(morning, ['sunscreen','daylight']), {}, morning, { aqi:43, uv:4, feel:96, sunrise:'6:58 AM' })),
    {
      habitId:'beach', category:'movement', icon:'🌊', reason:'aqi-opportunity', eyebrow:'Suggested now',
      title:'Outdoor walk or movement', detail:'Good air quality · AQI 43', action:'View habit', targetLabel:'',
    },
    `${label}: favorable AQI connects directly to the incomplete outdoor habit`,
  );

  assert.equal(
    getNextWaveSuggestion(baseHabits, doneFor(morning, ['sunscreen','daylight']), {}, morning, { aqi:78, uv:1 })?.title,
    'Outdoor walk or movement',
    `${label}: moderate AQI uses appropriately cautious opportunity copy`,
  );

  assert.deepEqual(
    plain(getNextWaveSuggestion(baseHabits, doneFor(morning, ['sunscreen','daylight','beach']), {}, morning, { aqi:43, uv:4, feel:96 })),
    {
      habitId:'hydrate', category:'morning', icon:'💧', reason:'heat-hydrate', eyebrow:'Suggested now',
      title:'Drink water', detail:'Feels like 96°F · Extra water may help', action:'View habit', targetLabel:'',
    },
    `${label}: heat amplifies an incomplete hydration habit after higher priorities are covered`,
  );

  assert.equal(
    getNextWaveSuggestion(baseHabits, doneFor(morning, ['sunscreen','daylight','beach']), { '2026-08-28':{ hydrate:48 } }, morning, { feel:96 })?.habitId,
    'meditate',
    `${label}: measured habits at target are not recommended again`,
  );

  assert.deepEqual(
    plain(getNextWaveSuggestion(baseHabits, doneFor(morning, ['daylight']), {}, morning, null)),
    {
      habitId:'hydrate', category:'morning', icon:'💧', reason:'available-now', eyebrow:'Your next small win',
      title:'Drink water', detail:'One open habit that fits right now.', action:'View habit', targetLabel:'',
    },
    `${label}: missing location still yields a helpful morning habit rather than technical fallback copy`,
  );

  const afternoon = atHour(14);
  assert.deepEqual(
    plain(getNextWaveSuggestion(baseHabits, doneFor(afternoon, ['daylight','hydrate','beach','sunscreen']), {}, afternoon, null)),
    {
      habitId:'meditate', category:'mind', icon:'🧠', reason:'available-now', eyebrow:'Your next small win',
      title:'Meditate', detail:'One open habit that fits right now.', action:'View habit', targetLabel:'',
    },
    `${label}: a time-relevant incomplete habit becomes the fallback`,
  );

  const allDayHydrationHabits = baseHabits.map(habit => habit.id === 'hydrate'
    ? { ...habit, context:{ start:480, idealStart:480, idealEnd:600, end:1260, setting:'either', duration:2 } }
    : habit);
  assert.equal(
    getNextWaveSuggestion(
      allDayHydrationHabits,
      doneFor(afternoon, ['daylight','beach','sunscreen','meditate','winddown']),
      {},
      afternoon,
      null,
    )?.habitId,
    'hydrate',
    `${label}: hydration remains a Next Wave candidate after its two-hour ideal window`,
  );
  assert.equal(
    getNextWaveSuggestion(
      allDayHydrationHabits,
      doneFor(atHour(22), ['daylight','beach','sunscreen','meditate','winddown']),
      {},
      atHour(22),
      null,
    )?.habitId ?? null,
    null,
    `${label}: hydration's Next Wave eligibility ends at its evening boundary`,
  );

  const evening = atHour(20);
  assert.equal(
    getNextWaveSuggestion(baseHabits, doneFor(evening, ['daylight','hydrate','beach','sunscreen','meditate']), {}, evening, null)?.habitId,
    'winddown',
    `${label}: evening fallback prefers an evening habit`,
  );

  const allDone = doneFor(afternoon, baseHabits.map(habit => habit.id));
  assert.deepEqual(
    plain(getNextWaveSuggestion(baseHabits, allDone, {}, afternoon, { aqi:43, uv:4, feel:96 })),
    {
      habitId:null, category:null, icon:'✓', reason:'none', eyebrow:'You’re caught up',
      title:'Today’s habits are complete.', detail:'You followed through on every scheduled habit.', action:null,
    },
    `${label}: completed habits are never recommended and all-done copy is calm`,
  );

  const monday = new Date(2026, 7, 31, 8, 0, 0, 0);
  const weekendBeach = baseHabits.map(habit => habit.id === 'beach' ? { ...habit, days:[0,6] } : habit);
  assert.notEqual(
    getNextWaveSuggestion(weekendBeach, doneFor(monday, ['sunscreen','daylight']), {}, monday, { aqi:43, uv:1 })?.habitId,
    'beach',
    `${label}: an unscheduled habit is never recommended`,
  );

  const optedOutBeach = baseHabits.map(habit => habit.id === 'beach' ? { ...habit, rhythm:null } : habit);
  assert.notEqual(
    getNextWaveSuggestion(optedOutBeach, doneFor(morning, ['sunscreen','daylight']), {}, morning, { aqi:43, uv:1 })?.reason,
    'aqi-opportunity',
    `${label}: explicit No anchor prevents environmental opportunity copy`,
  );

  const optedOutDaylight = baseHabits.map(habit => habit.id === 'daylight' ? { ...habit, rhythm:null } : habit);
  const daylightOptOutSuggestion = getNextWaveSuggestion(
    optedOutDaylight,
    doneFor(morning, ['sunscreen']),
    {},
    morning,
    { sunrise:'7:00 AM', uv:1 },
  );
  assert.notEqual(daylightOptOutSuggestion?.reason, 'sunrise-light', `${label}: explicit daylight No anchor suppresses sunrise opportunity copy`);
  assert.doesNotMatch(daylightOptOutSuggestion?.detail || '', /Sunrise/, `${label}: daylight No anchor suppresses sunrise detail`);

  const loose150 = baseHabits.map(habit => habit.id === 'beach' ? { ...habit, rhythm:{ type:'aqi-below', threshold:150 } } : habit);
  const loose200 = baseHabits.map(habit => habit.id === 'beach' ? { ...habit, rhythm:{ type:'aqi-below', threshold:200 } } : habit);
  const outdoorReady = doneFor(morning, ['sunscreen','daylight']);
  assert.equal(
    getNextWaveSuggestion(loose150, outdoorReady, {}, morning, { aqi:121, uv:1 })?.title,
    'Outdoor walk or movement',
    `${label}: a loose custom threshold cannot override AQI sensitivity guidance`,
  );
  assert.equal(
    getNextWaveSuggestion(loose200, outdoorReady, {}, morning, { aqi:160, uv:1 })?.title,
    'Outdoor walk or movement',
    `${label}: a loose custom threshold cannot create an outdoor opportunity in unhealthy air`,
  );

  const aqiMatrix = [
    [50, 'Outdoor walk or movement', 'Good air quality · AQI 50'],
    [50.1, 'Outdoor walk or movement', 'Moderate air quality · AQI 50.1'],
    [100, 'Outdoor walk or movement', 'Moderate air quality · AQI 100'],
    [100.1, 'Outdoor walk or movement', 'AQI 100.1 · Move indoors if you’re sensitive.'],
    [150, 'Outdoor walk or movement', 'AQI 150 · Move indoors if you’re sensitive.'],
    [150.1, 'Outdoor walk or movement', 'AQI 150.1 · Move indoors today.'],
  ];
  for (const [aqi, title, detail] of aqiMatrix) {
    const suggestion = getNextWaveSuggestion(baseHabits, outdoorReady, {}, morning, { aqi, uv:1 });
    assert.equal(suggestion?.title, title, `${label}: AQI ${aqi} recommendation title`);
    assert.equal(suggestion?.detail, detail, `${label}: AQI ${aqi} recommendation detail`);
  }
  const negativeAqiSuggestion = getNextWaveSuggestion(baseHabits, outdoorReady, {}, morning, { aqi:-0.1, uv:1 });
  assert.doesNotMatch(negativeAqiSuggestion?.title || '', /outdoor walk|move indoors/i, `${label}: negative AQI cannot create environmental advice`);
  assert.doesNotMatch(negativeAqiSuggestion?.detail || '', /AQI/, `${label}: negative AQI stays out of supporting detail`);

  const strict50 = baseHabits.map(habit => habit.id === 'beach' ? { ...habit, rhythm:{ type:'aqi-below', threshold:50 } } : habit);
  const strictSuggestion = getNextWaveSuggestion(strict50, outdoorReady, {}, morning, { aqi:78, uv:1 });
  assert.notEqual(strictSuggestion?.reason, 'aqi-opportunity', `${label}: a stricter custom threshold suppresses the moderate-air opportunity`);
  assert.doesNotMatch(strictSuggestion?.detail || '', /AQI/, `${label}: a stricter custom threshold does not imply unsafe air below AQI 101`);

  const noScheduled = baseHabits.map(habit => ({ ...habit, days:[1] }));
  assert.deepEqual(
    plain(getNextWaveSuggestion(noScheduled, emptyDone, {}, morning, { aqi:43, uv:4, feel:96 })),
    {
      habitId:null, category:null, icon:'○', reason:'none', eyebrow:'A quiet day',
      title:'No habits are scheduled today.', detail:'Use the space in whatever way feels restorative.', action:null,
    },
    `${label}: a no-scheduled day has a calm state and no action`,
  );

  assert.deepEqual(
    plain(mergeRhythmWeatherData(mergeRhythmWeatherData(null, { feel:96, uv:4 }), { aqi:43 })),
    { feel:96, uv:4, aqi:43 },
    `${label}: forecast-first context merge preserves AQI`,
  );
  assert.deepEqual(
    plain(mergeRhythmWeatherData(mergeRhythmWeatherData(null, { aqi:43 }), { feel:96, uv:4 })),
    { aqi:43, feel:96, uv:4 },
    `${label}: AQI-first context merge preserves forecast data`,
  );
  assert.equal(getNextDateRolloverDelay(new Date(2026, 7, 28, 23, 59, 59, 900)), 150, `${label}: rollover timer reaches just after local midnight`);
  assert.equal(getNextDateRolloverDelay(new Date(2026, 7, 28, 12, 0, 0, 0)), 43200050, `${label}: rollover timer uses the next local date`);

  assert.match(html, /function refreshForDateRollover\(/, `${label}: a stale open app can refresh when the date changes`);
  assert.match(html, /function scheduleNextDateRollover\(/, `${label}: the app schedules its next local-day refresh`);
  assertClockReconciliation(html, label, true);
  assert.match(
    html,
    /function toggleHabit\(id\) \{\s*const now = new Date\(\);\s*if \(!ensureCurrentRenderedDate\(now\)\) return;\s*const todayKey = dateKey\(now\);[\s\S]*getDailyHabitStats\(state\.done \|\| \{\}, HABITS, now, 5, state\.progress \|\| \{\}\)/,
    `${label}: toggleHabit uses one timestamp for mutation and statistics`,
  );

  assert.match(html, /function renderInsights\(now = new Date\(\)\)[\s\S]*const generation = \+\+rhythmWeatherGeneration/, `${label}: renderInsights uses a generation guard`);
  await assertStaleEnvironmentalResponses(html, label);
  assertClockReconciliation(html, label);
  assert.match(html, /function toggleHabit\(id\) \{\s*const now = new Date\(\);\s*if \(!ensureCurrentRenderedDate\(now\)\) return;\s*const todayKey = dateKey\(now\);[\s\S]*renderHabits\(now\)/, `${label}: toggle threads its transaction timestamp through the rerender`);

  assert.match(html, /title\.textContent = suggestion\.title/, `${label}: recommendation titles render as text, not HTML`);
  assert.match(html, /detail\.textContent = suggestion\.detail/, `${label}: recommendation details render as text, not HTML`);
  assert.match(html, /id=["']nextWaveTitle["']/, `${label}: the Next Wave card exposes a primary action title`);
  assert.match(html, /id=["']nextWaveDetail["']/, `${label}: the Next Wave card keeps supporting conditions secondary`);
  assert.match(html, /id=["']nextWaveAction["']/, `${label}: the Next Wave card has a View habit action`);
  assert.match(html, /function renderNextWave\(/, `${label}: Next Wave rerenders from application state`);
  assert.match(html, /function focusNextWaveHabit\(/, `${label}: View habit can navigate to the suggested card`);
  assert.match(html, /renderHabits\(now\)[\s\S]*renderNextWave\(now\)/, `${label}: completing or changing a habit immediately advances Next Wave with the same timestamp`);
}

console.log('next wave regression tests passed for mobile and desktop');
