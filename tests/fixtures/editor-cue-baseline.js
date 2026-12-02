const DEFAULT_HABITS = [
  { id:'wake',       cat:'morning',  icon:'⏰', text:'Wake',                               note:'Keep the wake time consistent', weight:2, context:{ recommend:false } },
  { id:'daylight',   cat:'morning',  icon:'🌤️', text:'Get outdoor light after waking',       note:'Step outside for 10 minutes', weight:1, activeFrom:'2026-08-28', rhythm:{ type:'sunrise' }, context:{ start:360, idealStart:390, urgencyStart:540, end:660, setting:'outdoor', daylight:'required', duration:10 } },
  { id:'affirm',     cat:'morning',  icon:'💬', text:'Say an affirmation',                   note:'Choose words that encourage you', weight:1, context:{ start:360, idealStart:420, end:660, setting:'indoor', duration:2 } },
  { id:'hydrate',    cat:'morning',  icon:'💧', text:'Drink water',                          note:'Set an amount that works for you', weight:2, rhythm:{ type:'temp-above', threshold:85, note:'Drink extra water' }, context:{ start:300, idealStart:360, end:1260, setting:'either', duration:2 } },
  { id:'stretch',    cat:'morning',  icon:'🧘', text:'Mobility',                             note:'Sun salutation or joint circles', weight:1, context:{ start:360, idealStart:420, idealEnd:720, lateStart:1230, end:1290, setting:'indoor', duration:10, flexibleDetail:'A mobility session can still work later in the day.', lateEyebrow:'Keep it gentle', lateDetail:'A lighter session can still work tonight.' } },
  { id:'beach',      cat:'movement', icon:'🌊', text:'Outdoor walk or movement',             note:'Walk, roll, hike, swim or paddle', weight:2, rhythm:{ type:'aqi-below', threshold:100 }, context:{ start:390, idealStart:480, end:1260, setting:'outdoor', daylight:'required', daylightClosing:true, duration:20, goal:'Move every day', versions:{ indoor:{ setting:'indoor', duration:10, conditions:{ dark:{ reason:'after-dark-adapt', priority:'fallback', eyebrow:'Adapt tonight', detail:'Try 10 minutes of gentle indoor movement.' }, 'daylight-short':{ reason:'low-light-adapt', priority:'fallback', eyebrow:'Adapt tonight', detail:'Try 10 minutes of gentle indoor movement.' }, 'poor-air-sensitive':{ reason:'aqi-adapt', priority:'environmental', eyebrow:'Adapt today', detail:'AQI {aqi} · Move indoors if you’re sensitive.' }, 'poor-air':{ reason:'aqi-adapt', priority:'environmental', eyebrow:'Adapt today', detail:'AQI {aqi} · Move indoors today.' } } } }, afterCompletion:['lunch'], completionCue:{ eyebrow:'A good time to move', detail:'{source} is done. A 5–10 minute walk can fit here.', requiresEligibility:true } } },
  { id:'strength',   cat:'movement', icon:'🏋️', text:'Strength Training',                    note:'Use bodyweight or bands', weight:2, context:{ start:480, idealStart:600, end:1260, setting:'indoor', duration:20 } },
  { id:'cardio',     cat:'movement', icon:'🏃', text:'Cardio',                               note:'Run, bike, dance or do intervals', weight:1, context:{ start:480, idealStart:600, end:1260, setting:'either', duration:15 } },
  { id:'meditate',   cat:'mind',     icon:'🧠', text:'Meditate',                             note:'Breath focus or body scan', weight:1, context:{ start:360, idealStart:720, end:1350, setting:'either', duration:5 } },
  { id:'learn',      cat:'mind',     icon:'📖', text:'Focused learning',                     note:'Practice, recall or research', weight:1, context:{ start:420, idealStart:720, end:1320, setting:'indoor', duration:20 } },
  { id:'journal',    cat:'mind',     icon:'✍️', text:'Journal',                              note:'One insight, sentence, or page', weight:1, context:{ start:1080, idealStart:1140, end:1350, setting:'indoor', duration:5 } },
  { id:'goals',      cat:'mind',     icon:'🎯', text:'Write down goals for today',           note:'Name the outcomes that matter', weight:1, context:{ start:300, idealStart:360, urgencyStart:600, end:720, setting:'indoor', duration:5 } },
  { id:'breakfast',  cat:'fuel',     icon:'🥑', text:'Have a balanced breakfast',            note:'Choose what suits your morning', weight:1, context:{ start:300, idealStart:390, urgencyStart:570, end:630, setting:'indoor', duration:20 } },
  { id:'supplements',cat:'fuel',     icon:'🧬', text:'Take supplements',                      note:'Follow your usual routine', weight:1, activeFrom:'2026-08-28', context:{ recommend:false } },
  { id:'medication', cat:'fuel',     icon:'💊', text:'Take medication as prescribed',        note:'Follow prescribed directions', weight:2, context:{ recommend:false } },
  { id:'lunch',      cat:'fuel',     icon:'🥗', text:'Have a balanced lunch',                note:'Choose what works for your day', weight:1, context:{ start:660, idealStart:690, urgencyStart:780, end:840, setting:'indoor', duration:20 } },
  { id:'dinner',     cat:'fuel',     icon:'🍳', text:'Finish dinner',                        note:'Leave time to wind down for bed', weight:1, context:{ start:960, idealStart:1020, urgencyStart:1080, end:1140, setting:'indoor', duration:30, timelyDetail:'Your dinner window is open.', urgentDetail:'Your dinner window is closing.' } },
  { id:'sunscreen',  cat:'hygiene',  icon:'🧴', text:'Use sun protection outdoors',   note:'Shade, clothing, hat, sunscreen', weight:2, rhythm:{ type:'uv-above', threshold:3, note:'Use sun protection' }, context:{ start:390, idealStart:480, end:1140, setting:'outdoor', daylight:'required', duration:2 } },
  { id:'floss',      cat:'hygiene',  icon:'🦷', text:'Floss',                                note:'Clean between teeth once a day', weight:1, context:{ start:1080, idealStart:1200, end:1380, setting:'indoor', duration:2, afterCompletion:['breakfast','dinner'], completionCue:{ eyebrow:'An easy next step', detail:'{source} is done. Take two minutes to floss.' } } },
  { id:'winddown',   cat:'evening',  icon:'🌙', text:'Wind down',                            note:'Dim lights and put screens away', weight:2, context:{ start:1230, idealStart:1275, urgencyStart:1290, end:1320, setting:'indoor', duration:30, timelyDetail:'Your wind-down window before bed is open.', urgentDetail:'Bedtime is approaching.' } },
  { id:'gratitude',  cat:'evening',  icon:'✨', text:'Name good things',                     note:'Notice what went well today', weight:1, context:{ start:1140, idealStart:1200, end:1380, setting:'indoor', duration:5 } },
  { id:'sleep',      cat:'evening',  icon:'🛌', text:'In bed',                               note:'Allow a full night\'s sleep', weight:2, context:{ start:1290, idealStart:1305, urgencyStart:1310, end:1320, setting:'indoor', duration:30 } },
];
const OPPORTUNITY_WINDOW_POLICY = Object.freeze({
  candidateStepMinutes:15,
  maxHorizonMinutes:180,
  aqiSafetyCeiling:100,
  rainSoftThreshold:50,
  rainStrongThreshold:70,
  rainMaterialDrop:30,
  heatCueThreshold:85,
  heatMaterialDrop:5,
  uvCueThreshold:3,
});
const FORECAST_COPY_MAX_AGE_MS = 90 * 60 * 1000;
const ENVIRONMENT_SOFT_REFRESH_MS = 30 * 60 * 1000;
const RHYTHM_TYPES = ['none', 'sunrise', 'sunset', 'temp-above', 'temp-below', 'uv-above', 'aqi-below'];
function normalizeMeasurementConfig(habit) {
  const fallback = { type:'check', target:1, step:1, unit:'' };
  if (!habit || typeof habit !== 'object') return fallback;
  if (habit.measurement === undefined || habit.measurement === 'check') return fallback;
  if (habit.measurement === 'count') {
    if (!Number.isInteger(habit.target) || habit.target < 1 || habit.target > 999) return fallback;
    return { type:'count', target:habit.target, step:1, unit:'' };
  }
  if (habit.measurement === 'amount') {
    if (typeof habit.target !== 'number' || typeof habit.step !== 'number') return fallback;
    const target = habit.target;
    const step = habit.step;
    const unit = typeof habit.unit === 'string' ? habit.unit.trim() : '';
    const hasSupportedPrecision = value => Math.abs(value * 100 - Math.round(value * 100)) < 0.000000001;
    if (!Number.isFinite(target) || target < 0.01 || target > 1000000 || !hasSupportedPrecision(target) ||
        !Number.isFinite(step) || step < 0.01 || step > target || !hasSupportedPrecision(step) ||
        unit.length < 1 || unit.length > 12 || /[\u0000-\u001f\u007f]/.test(unit)) {
      return fallback;
    }
    return { type:'amount', target, step, unit };
  }
  return fallback;
}
function getHabitProgress(dayDone, dayProgress, habit) {
  const config = normalizeMeasurementConfig(habit);
  if (config.type === 'check') return dayDone && dayDone[habit.id] ? 1 : 0;
  const stored = dayProgress && dayProgress[habit.id];
  if (Number.isFinite(stored) && stored >= 0) return stored;
  return dayDone && dayDone[habit.id] ? null : 0;
}
function isHabitProgressComplete(habit, progress) {
  const config = normalizeMeasurementConfig(habit);
  return progress === null || progress >= config.target;
}
function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,'0');
  const day = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
}
function normalizeHabitDays(days) {
  if (!Array.isArray(days)) return [0,1,2,3,4,5,6];
  return [...new Set(days.filter(day => Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b);
}
function isHabitScheduledOn(habit, date) {
  if (typeof habit === 'string') return true;
  if (typeof habit.activeFrom === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(habit.activeFrom) && dateKey(date) < habit.activeFrom) return false;
  return normalizeHabitDays(habit.days).includes(date.getDay());
}
function getScheduledHabits(habits, date) {
  return habits.filter(habit => isHabitScheduledOn(habit, date));
}
function isConciseRhythmNote(note) {
  if (typeof note !== 'string') return false;
  const text = note.trim();
  return text.length <= 60 && !/[;—]|Anchor:|is at most|exceeds|reached/i.test(text);
}
function normalizeRhythmConfig(rhythm, strict = false) {
  if (!rhythm || typeof rhythm !== 'object') return null;
  const type = RHYTHM_TYPES.includes(rhythm.type) ? rhythm.type : 'none';
  if (type === 'none') return null;
  const clean = { type };
  if (type === 'temp-above' || type === 'temp-below' || type === 'uv-above' || type === 'aqi-below') {
    if (typeof rhythm.threshold !== 'number' || !Number.isFinite(rhythm.threshold) || rhythm.threshold <= 0) return null;
    clean.threshold = rhythm.threshold;
  }
  if (Object.hasOwn(rhythm, 'note')) {
    if (!isConciseRhythmNote(rhythm.note)) {
      if (strict) return null;
    } else {
      const note = rhythm.note.trim();
      if (note) clean.note = note;
    }
  }
  return clean;
}
function getAqiCategory(aqi) {
  if (!Number.isFinite(aqi) || aqi < 0) return '';
  if (aqi <= 50) return 'Good air quality';
  if (aqi <= 100) return 'Moderate air quality';
  if (aqi <= 150) return 'Unhealthy for sensitive groups';
  if (aqi <= 200) return 'Unhealthy air quality';
  if (aqi <= 300) return 'Very unhealthy air quality';
  return 'Hazardous air quality';
}
function parseDisplayClockMinutes(value) {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
  if (hour === 12) hour = 0;
  if (match[3].toUpperCase() === 'PM') hour += 12;
  return hour * 60 + minute;
}
function getDaylightState(date, data) {
  const snapshot = data && typeof data === 'object' ? data : {};
  const minute = date.getHours() * 60 + date.getMinutes();
  const sunrise = parseDisplayClockMinutes(snapshot.sunrise);
  const sunset = parseDisplayClockMinutes(snapshot.sunset);
  if (sunrise !== null && sunset !== null) return minute >= sunrise && minute < sunset;
  if (snapshot.isDay === true || snapshot.isDay === 1) return true;
  if (snapshot.isDay === false || snapshot.isDay === 0) return false;
  return null;
}
function getEffectiveRecommendationContext(habit, preferenceWindow = null) {
  let context = habit && habit.context && typeof habit.context === 'object' ? habit.context : null;
  if (context?.transparent === true) return context;
  // Omitted-projection API: translate the shipped legacy contract into policy
  // data once. Explicit transparent policy never infers intent from identity.
  if (context || (habit && typeof SYSTEM_HABIT_IDS !== 'undefined' && SYSTEM_HABIT_IDS.has(habit.id))) {
    context = context || {};
    const shipped = typeof SYSTEM_HABIT_IDS !== 'undefined' ? SYSTEM_HABIT_IDS.has(habit.id) :
      ['daylight','hydrate','beach','sunscreen','meditate','winddown'].includes(habit.id);
    context = { ...context,
      purpose:context.purpose || (shipped && habit.id === 'sunscreen' ? 'protection' : context.setting === 'outdoor' ? 'exposure' : 'none'),
      cueEffect:context.cueEffect || (shipped && (['daylight','hydrate','beach','sunscreen'].includes(habit.id) || habit.rhythm?.type === 'sunset') ? 'favor' : 'advisory'),
      legacyBriefExposure:shipped && habit.id === 'daylight',
    };
  }
  if (!context || !preferenceWindow || typeof preferenceWindow !== 'object' || Array.isArray(preferenceWindow)) return context;
  const keys = ['eligibleStart', 'idealStart', 'idealEnd', 'lateStart', 'eligibleEnd'];
  const values = keys.map(key => preferenceWindow[key]);
  if (values.some(value => !Number.isInteger(value) || value < 0 || value > 1440)) return context;
  const [start, idealStart, idealEnd, lateStart, end] = values;
  if (!(start <= idealStart && idealStart < idealEnd && idealEnd <= lateStart && lateStart <= end)) return context;
  return { ...context, start, idealStart, idealEnd, lateStart, end };
}
function evaluateOpportunityWindows(habit, now, data, preferenceWindow = null) {
  const forecast = data && typeof data === 'object' ? data.hourlyForecast : null;
  const timezone = typeof forecast?.timezone === 'string' && forecast.timezone ? forecast.timezone : null;
  const emptyResult = () => ({ timezone, candidates:[], windows:[], betterWindow:null });
  const dateMethods = ['getTime','getFullYear','getMonth','getDate','getDay','getHours','getMinutes','getSeconds','getMilliseconds'];
  if (!now || dateMethods.some(method => typeof now[method] !== 'function') || !Number.isFinite(now.getTime()) ||
      !forecast || !Array.isArray(forecast.entries)) return emptyResult();

  const context = getEffectiveRecommendationContext(habit, preferenceWindow);
  if (!context || context.recommend === false || context.setting !== 'outdoor') {
    return emptyResult();
  }
  if (typeof habit.activeFrom === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(habit.activeFrom) &&
      dateKey(now) < habit.activeFrom) return emptyResult();
  if (Array.isArray(habit.days) && !habit.days.includes(now.getDay())) return emptyResult();

  const duration = Number.isInteger(context.duration) && context.duration > 0 ? context.duration : null;
  if (duration === null || duration > 1440) return emptyResult();
  const eligibleStart = Number.isInteger(context.start) && context.start >= 0 && context.start <= 1440
    ? context.start
    : 0;
  const eligibleEnd = Number.isInteger(context.end) && context.end >= 0 && context.end <= 1440
    ? context.end
    : 1440;
  if (eligibleStart >= eligibleEnd || duration > eligibleEnd - eligibleStart) return emptyResult();

  const policy = OPPORTUNITY_WINDOW_POLICY;
  const rhythm = normalizeRhythmConfig(habit.rhythm);
  const configuredAqiLimit = rhythm?.type === 'aqi-below' ? rhythm.threshold : policy.aqiSafetyCeiling;
  const aqiLimit = Math.min(configuredAqiLimit, policy.aqiSafetyCeiling);
  const day = dateKey(now);
  const rowsByTime = new Map();
  forecast.entries.forEach(entry => {
    if (!entry || typeof entry !== 'object' || typeof entry.time !== 'string') return;
    if (!entry.time.startsWith(`${day}T`) || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):00$/.test(entry.time)) return;
    if (!rowsByTime.has(entry.time)) rowsByTime.set(entry.time, entry);
  });

  const parseClockMinutes = value => {
    if (typeof value !== 'string') return null;
    const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/i);
    if (!match) return null;
    let hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour < 1 || hour > 12 || minute > 59) return null;
    if (hour === 12) hour = 0;
    if (match[3].toUpperCase() === 'PM') hour += 12;
    return hour * 60 + minute;
  };
  const sunrise = parseClockMinutes(data.sunrise);
  const sunset = parseClockMinutes(data.sunset);
  const daylightRequired = context.daylight === 'required';
  const pad = value => String(value).padStart(2, '0');
  const timestampForMinute = minute => {
    if (minute < 1440) return `${day}T${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
    const followingDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return `${dateKey(followingDay)}T00:00`;
  };
  const rowsForInterval = (start, end) => {
    const rows = [];
    for (let hour = Math.floor(start / 60); hour <= Math.floor((end - 1) / 60); hour += 1) {
      const row = rowsByTime.get(`${day}T${pad(hour)}:00`);
      if (!row) return null;
      rows.push(row);
    }
    return rows;
  };
  const maximumReading = (rows, key, minimum = -Infinity, maximum = Infinity) => {
    const readings = rows.map(row => row[key]);
    if (readings.some(value => typeof value !== 'number' || !Number.isFinite(value) ||
        value < minimum || value > maximum)) return null;
    return Math.max(...readings);
  };

  const minuteNow = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 + now.getMilliseconds() / 60000;
  const firstStart = Math.max(
    Math.ceil(minuteNow / policy.candidateStepMinutes) * policy.candidateStepMinutes,
    Math.ceil(eligibleStart / policy.candidateStepMinutes) * policy.candidateStepMinutes
  );
  const lastStart = Math.min(
    minuteNow + policy.maxHorizonMinutes,
    eligibleEnd - duration,
    1440 - duration,
    daylightRequired && sunset !== null ? sunset - duration : Infinity
  );
  const evaluated = [];
  for (let start = firstStart; start <= lastStart; start += policy.candidateStepMinutes) {
    const end = start + duration;
    const rows = rowsForInterval(start, end);
    if (!rows) continue;
    if (daylightRequired) {
      if (sunrise !== null && start < sunrise) continue;
      if (sunset !== null && end > sunset) continue;
      if (rows.some(row => row.isDay === false || row.isDay === 0)) continue;
      if ((sunrise === null || sunset === null) &&
          !rows.every(row => row.isDay === true || row.isDay === 1)) continue;
    }

    const apparentTemperature = maximumReading(rows, 'apparentTemperature');
    const uv = maximumReading(rows, 'uv', 0);
    const precipitationProbability = maximumReading(rows, 'precipitationProbability', 0, 100);
    const aqi = maximumReading(rows, 'aqi', 0);
    if (aqi === null) continue;
    const publicCandidate = {
      start:timestampForMinute(start),
      end:timestampForMinute(end),
      apparentTemperature,
      uv,
      aqi,
      precipitationProbability,
      rainRisk:precipitationProbability === null
        ? null
        : precipitationProbability >= policy.rainStrongThreshold ? 'strong'
        : precipitationProbability >= policy.rainSoftThreshold ? 'soft' : 'none',
      heatCue:apparentTemperature !== null && apparentTemperature > policy.heatCueThreshold,
      uvCue:uv !== null && uv >= policy.uvCueThreshold,
    };
    evaluated.push({
      startMinute:start,
      viable:aqi <= aqiLimit,
      candidate:publicCandidate,
    });
  }

  const viable = evaluated.filter(item => item.viable);
  const candidates = viable.map(item => item.candidate);
  const windows = [];
  viable.forEach(item => {
    const previous = windows.at(-1);
    if (previous && item.startMinute === previous.latestStartMinute + policy.candidateStepMinutes) {
      previous.latestStart = item.candidate.start;
      previous.latestStartMinute = item.startMinute;
      previous.end = item.candidate.end;
      return;
    }
    windows.push({
      start:item.candidate.start,
      latestStart:item.candidate.start,
      end:item.candidate.end,
      latestStartMinute:item.startMinute,
    });
  });
  windows.forEach(window => { delete window.latestStartMinute; });

  let betterWindow = null;
  const baseline = evaluated[0];
  if (baseline) {
    for (const item of evaluated.slice(1)) {
      if (!item.viable) continue;
      const reasons = [];
      const current = baseline.candidate;
      const later = item.candidate;
      if (current.apparentTemperature !== null && later.apparentTemperature !== null &&
          current.apparentTemperature > policy.heatCueThreshold &&
          later.apparentTemperature <= policy.heatCueThreshold &&
          current.apparentTemperature - later.apparentTemperature >= policy.heatMaterialDrop) reasons.push('heat');
      if (current.precipitationProbability !== null && later.precipitationProbability !== null &&
          later.precipitationProbability < policy.rainSoftThreshold &&
          current.precipitationProbability - later.precipitationProbability >= policy.rainMaterialDrop) reasons.push('rain');
      if (current.aqi > aqiLimit && later.aqi <= aqiLimit) reasons.push('aqi');
      if (reasons.length === 0) continue;
      betterWindow = {
        start:later.start,
        end:later.end,
        reasons,
        apparentTemperature:later.apparentTemperature,
        uv:later.uv,
        aqi:later.aqi,
        precipitationProbability:later.precipitationProbability,
      };
      break;
    }
  }

  const result = { timezone, candidates, windows, betterWindow };
  Object.defineProperty(result, 'baselineCandidate', {
    value:evaluated.length > 0 ? evaluated[0].candidate : null,
    enumerable:false,
  });
  return result;
}
function getHabitRecommendationFit(habit, date, data, preferenceWindow = null) {
  const snapshot = typeof getFreshEnvironmentalSnapshot === 'function'
    ? getFreshEnvironmentalSnapshot(data, date)
    : data && typeof data === 'object' ? data : {};
  const context = getEffectiveRecommendationContext(habit, preferenceWindow);
  if (!context) return { eligible:true, reason:'available', phase:'available', nextBoundary:null };
  if (context.recommend === false) return { eligible:false, reason:'manual', phase:'unavailable', nextBoundary:null };
  const minute = date.getHours() * 60 + date.getMinutes();
  const start = Number.isInteger(context.start) ? context.start : null;
  const end = Number.isInteger(context.end) ? context.end : null;
  const sunrise = context.daylight === 'required' ? parseDisplayClockMinutes(snapshot.sunrise) : null;
  const futureSunrise = sunrise !== null && sunrise > minute ? sunrise : null;
  if (start !== null && minute < start) {
    const nextBoundary = futureSunrise === null ? start : Math.max(start, futureSunrise);
    return { eligible:false, reason:'early', phase:'unavailable', nextBoundary };
  }
  if (end !== null && minute >= end) return { eligible:false, reason:'late', phase:'unavailable', nextBoundary:null };
  if (context.authoredDuration === true && Number.isFinite(context.duration) &&
      minute + date.getSeconds() / 60 + date.getMilliseconds() / 60000 + context.duration > (end ?? 1440)) {
    return { eligible:false, reason:'duration-short', phase:'unavailable', nextBoundary:null };
  }
  const rhythm = normalizeRhythmConfig(habit?.rhythm);
  const aqi = Number.isFinite(snapshot.aqi) && snapshot.aqi >= 0 ? snapshot.aqi : null;
  const airReason = aqi !== null && aqi > 100 && aqi <= 150
    ? 'poor-air-sensitive'
    : aqi !== null && aqi > 150 ? 'poor-air' : null;
  const adaptiveVersions = context.versions && typeof context.versions === 'object'
    ? Object.values(context.versions)
    : [];
  const supportsAirReason = airReason && adaptiveVersions.some(version =>
    version && typeof version === 'object' && version.conditions?.[airReason]);
  if (context.setting === 'outdoor' && rhythm?.type === 'aqi-below' && supportsAirReason) {
    return { eligible:false, reason:airReason, phase:'unavailable', nextBoundary:null, aqi };
  }
  const isDay = getDaylightState(date, snapshot);
  if (context.daylight === 'required' && isDay === false) {
    return { eligible:false, reason:'dark', phase:'unavailable', nextBoundary:futureSunrise };
  }
  const sunset = parseDisplayClockMinutes(snapshot.sunset);
  const duration = Number.isInteger(context.duration) && context.duration > 0 ? context.duration : null;
  const daylightRemaining = context.daylight === 'required' && isDay === true && sunset !== null
    ? sunset - minute
    : null;
  if (daylightRemaining !== null && duration !== null && daylightRemaining <= duration) {
    return { eligible:false, reason:'daylight-short', phase:'unavailable', nextBoundary:null };
  }
  const urgencyStart = Number.isInteger(context.urgencyStart) ? context.urgencyStart : null;
  const idealStart = Number.isInteger(context.idealStart) ? context.idealStart : null;
  const idealEnd = Number.isInteger(context.idealEnd) ? context.idealEnd : null;
  const lateStart = Number.isInteger(context.lateStart) ? context.lateStart : null;
  const daylightClosing = context.daylightClosing === true && duration !== null && daylightRemaining !== null && daylightRemaining <= duration + 15;
  const phase = daylightClosing || urgencyStart !== null && minute >= urgencyStart
    ? 'urgent'
    : lateStart !== null && minute >= lateStart ? 'late'
    : idealStart !== null && minute >= idealStart && (idealEnd === null || minute < idealEnd) ? 'ideal'
    : idealEnd !== null && minute >= idealEnd ? 'flexible' : 'available';
  const daylightEnd = context.daylight === 'required' && sunset !== null
    ? sunset - (duration || 0)
    : null;
  const daylightClosingStart = context.daylightClosing === true && daylightEnd !== null
    ? daylightEnd - 15
    : null;
  const planningEnd = context.authoredDuration === true && duration !== null ? (end ?? 1440) - duration + 1 / 60000 : null;
  const boundaries = [idealStart, idealEnd, lateStart, urgencyStart, end, daylightClosingStart, daylightEnd, planningEnd]
    .filter(value => value !== null && value > minute);
  return {
    eligible:true,
    reason:daylightClosing ? 'daylight-closing' : 'available',
    phase,
    nextBoundary:boundaries.length ? Math.min(...boundaries) : null,
    ...(daylightClosing ? { daylightRemaining } : {}),
  };
}
function getHabitAdaptiveSuggestion(habit, fit) {
  if (!habit || !fit || fit.eligible || typeof fit.reason !== 'string') return null;
  const versions = habit.context?.versions;
  if (!versions || typeof versions !== 'object') return null;
  for (const version of Object.values(versions)) {
    if (!version || typeof version !== 'object') continue;
    const condition = version.conditions?.[fit.reason];
    if (!condition || typeof condition !== 'object' ||
        typeof condition.reason !== 'string' || typeof condition.priority !== 'string' ||
        typeof condition.eyebrow !== 'string' || typeof condition.detail !== 'string') continue;
    const reason = condition.reason.trim();
    const priority = condition.priority.trim();
    const eyebrow = condition.eyebrow.trim();
    let detail = condition.detail.trim();
    if (detail.includes('{aqi}')) {
      if (!Number.isFinite(fit.aqi)) continue;
      detail = detail.split('{aqi}').join(String(fit.aqi));
    }
    if (!reason || !priority || !eyebrow || !detail || detail.length > 100) continue;
    return { reason, priority, eyebrow, detail };
  }
  return null;
}
function isHourlyForecastFresh(data, now) {
  const forecast = data && typeof data === 'object' ? data.hourlyForecast : null;
  const fetchedAt = data && typeof data === 'object' ? data.hourlyForecastFetchedAt : null;
  const dateMethods = ['getTime','getFullYear','getMonth','getDate','getHours','getMinutes','getSeconds','getMilliseconds'];
  if (!forecast || typeof forecast !== 'object' || !Array.isArray(forecast.entries) ||
      forecast.entries.length === 0 || typeof forecast.timezone !== 'string' || !forecast.timezone ||
      typeof fetchedAt !== 'number' || !Number.isFinite(fetchedAt) ||
      !now || dateMethods.some(method => typeof now[method] !== 'function') || !Number.isFinite(now.getTime())) return false;
  const age = now.getTime() - fetchedAt;
  return age >= 0 && age <= FORECAST_COPY_MAX_AGE_MS;
}
function getFreshEnvironmentalSnapshot(data, now) {
  const snapshot = data && typeof data === 'object' ? { ...data } : {};
  const nowTime = now && typeof now.getTime === 'function' ? now.getTime() : NaN;
  const isFreshObservedAt = observedAt => {
    if (!Number.isFinite(nowTime) || typeof observedAt !== 'number' || !Number.isFinite(observedAt)) return false;
    const age = nowTime - observedAt;
    return age >= 0 && age <= FORECAST_COPY_MAX_AGE_MS;
  };
  if (Object.hasOwn(snapshot, 'weatherObservedAt') && !isFreshObservedAt(snapshot.weatherObservedAt)) {
    ['uv','feel','isDay','sunrise','sunset','weatherObservedAt'].forEach(key => { delete snapshot[key]; });
  }
  if (Object.hasOwn(snapshot, 'aqiObservedAt') && !isFreshObservedAt(snapshot.aqiObservedAt)) {
    ['aqi','aqiObservedAt'].forEach(key => { delete snapshot[key]; });
  }
  return snapshot;
}
function formatForecastClock(timestamp) {
  if (typeof timestamp !== 'string') return '';
  const match = timestamp.match(/^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const parsed = new Date(0);
  parsed.setUTCHours(hour, Number(match[5]), 0, 0);
  parsed.setUTCFullYear(year, month - 1, day);
  if (month < 1 || month > 12 || parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return '';
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${match[5]} ${suffix}`;
}
function getForecastAwareOutdoorSuggestion(habit, now, data, preferenceWindow = null) {
  if (!habit || habit.rhythm === null || !isHourlyForecastFresh(data, now)) return null;
  const context = getEffectiveRecommendationContext(habit, preferenceWindow);
  if (!context || context.recommend === false || context.setting !== 'outdoor') return null;

  const forecast = data.hourlyForecast;
  let deviceTimezone = null;
  try { deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
  if (typeof forecast?.timezone !== 'string' || !forecast.timezone ||
      typeof deviceTimezone !== 'string' || !deviceTimezone || forecast.timezone !== deviceTimezone) return null;
  const day = dateKey(now);
  const pad = value => String(value).padStart(2, '0');
  const rhythm = normalizeRhythmConfig(habit.rhythm);
  const readingsFor = (candidate, reasons) => {
    const readings = {};
    if (reasons.includes('rain') && Number.isFinite(candidate?.precipitationProbability)) readings.precipitationProbability = candidate.precipitationProbability;
    if (reasons.includes('heat') && Number.isFinite(candidate?.apparentTemperature)) readings.apparentTemperature = candidate.apparentTemperature;
    if (reasons.includes('uv') && Number.isFinite(candidate?.uv)) readings.uv = candidate.uv;
    if (reasons.includes('aqi') && Number.isFinite(candidate?.aqi)) readings.aqi = candidate.aqi;
    return readings;
  };
  const limitsFor = reasons => {
    const limits = Object.create(Object.getPrototypeOf(habit));
    if (reasons.includes('rain')) {
      limits.rainSoftThreshold = OPPORTUNITY_WINDOW_POLICY.rainSoftThreshold;
      limits.rainStrongThreshold = OPPORTUNITY_WINDOW_POLICY.rainStrongThreshold;
      limits.rainMaterialDrop = OPPORTUNITY_WINDOW_POLICY.rainMaterialDrop;
    }
    if (reasons.includes('heat')) {
      limits.heatCueThreshold = OPPORTUNITY_WINDOW_POLICY.heatCueThreshold;
      limits.heatMaterialDrop = OPPORTUNITY_WINDOW_POLICY.heatMaterialDrop;
    }
    if (reasons.includes('uv')) limits.uvCueThreshold = rhythm?.threshold ?? OPPORTUNITY_WINDOW_POLICY.uvCueThreshold;
    if (reasons.includes('aqi')) {
      const configuredLimit = rhythm?.type === 'aqi-below'
        ? rhythm.threshold
        : OPPORTUNITY_WINDOW_POLICY.aqiSafetyCeiling;
      limits.aqiSafetyCeiling = Math.min(configuredLimit, OPPORTUNITY_WINDOW_POLICY.aqiSafetyCeiling);
    }
    return limits;
  };
  const withEvidence = (suggestion, kind, reasons, candidate, baseline = null) => {
    const sources = {};
    if (reasons.some(reason => ['rain','heat','uv'].includes(reason))) sources.weather = 'open-meteo';
    if (reasons.includes('aqi')) sources.aqi = 'open-meteo';
    const forecastEvidence = {
      acquiredAt:data.hourlyForecastFetchedAt,
      timezone:forecast.timezone,
      policyVersion:1,
      kind,
      ...(baseline ? { baseline:{ start:baseline.start, end:baseline.end, readings:readingsFor(baseline, reasons) } } : {}),
      candidate:{ start:candidate.start, end:candidate.end, readings:readingsFor(candidate, reasons) },
      materialReasons:[...reasons],
      limits:limitsFor(reasons),
      sources,
    };
    Object.defineProperty(suggestion, 'habitId', { value:habit.id, enumerable:false });
    Object.defineProperty(suggestion, 'forecastEvidence', { value:forecastEvidence, enumerable:false });
    return suggestion;
  };

  // Sun protection is a two-minute protection task, not outdoor exposure.
  // It may use weather-only hourly UV and is never deferred to a later window.
  if (context.purpose === 'protection') {
    // Do not fabricate an hourly protection proof for a different/unset authored budget.
    if (!Number.isSafeInteger(context.duration) || context.duration <= 0 || context.duration > 60) return null;
    const currentHour = `${day}T${pad(now.getHours())}:00`;
    const current = forecast.entries.find(entry => entry && entry.time === currentHour);
    const threshold = rhythm?.type === 'uv-above' ? rhythm.threshold : OPPORTUNITY_WINDOW_POLICY.uvCueThreshold;
    if (current && Number.isFinite(current.uv) && current.uv >= threshold) {
      const endMinute = Math.min(59, context.duration || 2);
      const candidate = { start:current.time, end:`${day}T${pad(now.getHours())}:${pad(endMinute)}`, uv:current.uv };
      return withEvidence({
        reason:'forecast-uv',
        eyebrow:'Suggested now',
        detail:`Forecast UV ${current.uv} · Protect before going out.`,
      }, 'hour', ['uv'], candidate);
    }
    return null;
  }

  const evaluation = evaluateOpportunityWindows(habit, now, data, preferenceWindow);
  const better = evaluation.betterWindow;
  if (better) {
    const betterClock = formatForecastClock(better.start);
    const startMatch = better.start.match(/T(\d{2}):(\d{2})$/);
    const betterMinute = startMatch ? Number(startMatch[1]) * 60 + Number(startMatch[2]) : null;
    const urgencyStart = Number.isInteger(context.urgencyStart) ? context.urgencyStart : null;
    const canDefer = habit.id !== 'daylight' || urgencyStart === null ||
      betterMinute !== null && betterMinute < urgencyStart;
    if (!canDefer) return null;
    if (betterClock) {
      let detail = `Outdoor conditions may improve around ${betterClock}.`;
      const includesRain = better.reasons.includes('rain') && Number.isFinite(better.precipitationProbability);
      const includesHeat = better.reasons.includes('heat') && Number.isFinite(better.apparentTemperature);
      if (includesRain && includesHeat) {
        detail = `Feels like ${better.apparentTemperature}°F · Rain chance ${better.precipitationProbability}% around ${betterClock}.`;
      } else if (includesRain) {
        detail = `Rain chance drops to ${better.precipitationProbability}% around ${betterClock}.`;
      } else if (includesHeat) {
        detail = `Feels like ${better.apparentTemperature}°F around ${betterClock}.`;
      } else if (better.reasons.includes('aqi')) {
        detail = `Air may be more favorable around ${betterClock}.`;
      }
      const baseline = evaluation.baselineCandidate;
      if (!baseline) return null;
      return withEvidence({ reason:'forecast-window', eyebrow:'Better window ahead', detail },
        'comparison', better.reasons, better, baseline);
    }
  }

  const minuteNow = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 + now.getMilliseconds() / 60000;
  const expectedStartMinute = Math.ceil(minuteNow / OPPORTUNITY_WINDOW_POLICY.candidateStepMinutes) *
    OPPORTUNITY_WINDOW_POLICY.candidateStepMinutes;
  const current = evaluation.candidates.find(candidate => {
    const match = candidate.start.match(/T(\d{2}):(\d{2})$/);
    return match && Number(match[1]) * 60 + Number(match[2]) === expectedStartMinute;
  });
  if (!current) return null;
  if (current.heatCue && (current.rainRisk === 'soft' || current.rainRisk === 'strong')) {
    return withEvidence({
      reason:'forecast-conditions', eyebrow:'Suggested now',
      detail:`Feels like ${current.apparentTemperature}°F · Rain chance ${current.precipitationProbability}%.`,
    }, 'interval', ['heat','rain'], current);
  }
  if (current.rainRisk === 'strong') {
    return withEvidence({
      reason:'forecast-conditions', eyebrow:'Suggested now',
      detail:`Rain chance ${current.precipitationProbability}% · Keep plans flexible.`,
    }, 'interval', ['rain'], current);
  }
  if (current.rainRisk === 'soft') {
    return withEvidence({
      reason:'forecast-conditions', eyebrow:'Suggested now',
      detail:`Rain chance ${current.precipitationProbability}%`,
    }, 'interval', ['rain'], current);
  }
  if (current.heatCue) {
    return withEvidence({
      reason:'forecast-conditions', eyebrow:'Suggested now',
      detail:`Feels like ${current.apparentTemperature}°F · ${context.legacyBriefExposure ? 'Keep it brief.' : 'Keep it easy.'}`,
    }, 'interval', ['heat'], current);
  }
  if (current.uvCue) {
    return withEvidence({
      reason:'forecast-conditions', eyebrow:'Suggested now',
      detail:`UV ${current.uv} · Protection still matters.`,
    }, 'interval', ['uv'], current);
  }
  return null;
}
function getNextWaveRefreshDelay(habits, date, data, preferenceWindows = null) {
  const minute = date.getHours() * 60 + date.getMinutes();
  const elapsedMs = ((minute * 60 + date.getSeconds()) * 1000) + date.getMilliseconds();
  const boundaries = [];
  const authoredDelays = [];
  const snapshot = data && typeof data === 'object' ? data : {};
  const sunrise = parseDisplayClockMinutes(snapshot.sunrise);
  const sunset = parseDisplayClockMinutes(snapshot.sunset);
  (Array.isArray(habits) ? habits : []).forEach(habit => {
    if (habit.authoredCue === true && typeof getAuthoredHabitCueState === 'function') {
      const cue = getAuthoredHabitCueState(habit.rhythm, habit.authoredCueSetting, date, snapshot);
      if (Number.isFinite(cue.nextBoundaryAt) && cue.nextBoundaryAt > date.getTime()) {
        authoredDelays.push(cue.nextBoundaryAt - date.getTime());
      }
    }
    const context = getEffectiveRecommendationContext(habit, preferenceWindows?.[habit.id]);
    if (!context || context.recommend === false) return;
    if (habit.authoredCue === true && typeof authoredCueSelectionSourceDeadlines === 'function' &&
        isHabitScheduledOn(habit, date)) {
      authoredCueSelectionSourceDeadlines(habit, date, snapshot, preferenceWindows?.[habit.id])
        .forEach(deadline => { if (deadline > date.getTime()) authoredDelays.push(deadline - date.getTime()); });
    }
    [context.start, context.idealStart, context.idealEnd, context.lateStart, context.urgencyStart, context.end].forEach(value => {
      if (Number.isInteger(value) && value > minute) boundaries.push(value);
    });
    const duration = Number.isInteger(context.duration) && context.duration > 0 ? context.duration : null;
    if (context.authoredDuration === true && duration !== null) {
      const cutoffMs = ((Number.isInteger(context.end) ? context.end : 1440) - duration) * 60000;
      if (cutoffMs >= elapsedMs) authoredDelays.push(Math.max(50, cutoffMs - elapsedMs + 1));
    }
    if (context.daylight === 'required' && duration !== null && sunset !== null) {
      const durationBoundary = sunset - duration;
      if (durationBoundary > minute) boundaries.push(durationBoundary);
      const closingBoundary = durationBoundary - 15;
      if (context.daylightClosing === true && closingBoundary > minute) boundaries.push(closingBoundary);
    }
  });
  [sunrise, sunset].forEach(value => {
    if (value !== null && value > minute) boundaries.push(value);
  });
  const delays = authoredDelays.concat(boundaries.map(boundary => Math.max(50, boundary * 60000 - elapsedMs + 50)));
  const hasForecastHabit = (Array.isArray(habits) ? habits : []).some(habit => {
    const context = getEffectiveRecommendationContext(habit, preferenceWindows?.[habit.id]);
    return context && context.recommend !== false && context.setting === 'outdoor' &&
      habit.rhythm !== null && isHabitScheduledOn(habit, date);
  });
  if (hasForecastHabit && typeof isHourlyForecastFresh === 'function' && isHourlyForecastFresh(snapshot, date)) {
    const stepMs = OPPORTUNITY_WINDOW_POLICY.candidateStepMinutes * 60000;
    const nextCandidateBoundary = (Math.floor(elapsedMs / stepMs) + 1) * stepMs;
    if (nextCandidateBoundary <= 24 * 60 * 60000) delays.push(nextCandidateBoundary - elapsedMs + 50);
    const softRefreshRemaining = snapshot.hourlyForecastFetchedAt + ENVIRONMENT_SOFT_REFRESH_MS - date.getTime();
    delays.push(Math.max(50, softRefreshRemaining + 50));
    const freshnessRemaining = snapshot.hourlyForecastFetchedAt + FORECAST_COPY_MAX_AGE_MS - date.getTime();
    delays.push(Math.max(50, freshnessRemaining + 50));
  }
  return delays.length === 0 ? null : Math.min(...delays);
}
function createNextWaveProgressCue(focusCue, habitId, direction, complete, now = new Date()) {
  if (direction <= 0 || complete) return null;
  return { habitId, dateKey:dateKey(now), actedAt:now.getTime() };
}
function isNextWaveProgressCueActive(progressCue, now = new Date()) {
  if (!progressCue || progressCue.dateKey !== dateKey(now)) return false;
  const age = now.getTime() - Number(progressCue.actedAt);
  return typeof progressCue.habitId === 'string' && Number.isFinite(progressCue.actedAt) &&
    age >= 0 && age <= 60 * 60 * 1000;
}
function getNextWaveSuggestion(habits, doneByDate, progressByDate, date, data, completionCue = null, preferenceWindows = null, progressCue = null) {
  habits = habits.map(habit => habit.context?.transparent === true ? habit :
    { ...habit, context:getEffectiveRecommendationContext(habit, preferenceWindows?.[habit.id]) });
  doneByDate = doneByDate || {};
  progressByDate = progressByDate || {};
  const key = dateKey(date);
  const dayDone = doneByDate[key] || {};
  const dayProgress = progressByDate[key] || {};
  const scheduled = getScheduledHabits(habits, date);
  const snapshot = typeof getFreshEnvironmentalSnapshot === 'function'
    ? getFreshEnvironmentalSnapshot(data, date)
    : data && typeof data === 'object' ? data : {};
  const dayBoundary = new Date(date.getTime());
  dayBoundary.setHours(24, 0, 0, 0);
  const withRecommendationBoundary = (suggestion, boundaryAt = dayBoundary.getTime()) => {
    Object.defineProperty(suggestion, 'recommendationBoundaryAt', {
      value:Number.isFinite(boundaryAt) ? boundaryAt : dayBoundary.getTime(),
      enumerable:false,
    });
    return suggestion;
  };
  const incompleteHabits = scheduled.filter(habit => {
    const progress = getHabitProgress(dayDone, dayProgress, habit);
    return dayDone[habit.id] !== true && !isHabitProgressComplete(habit, progress);
  });
  const pauses = progressCue?.pauses || (progressCue ? [progressCue] : []);
  const activePauses = pauses.filter(cue => isNextWaveProgressCueActive(cue,date));
  const openHabits = incompleteHabits.filter(habit => !activePauses.some(cue=>cue.habitId===habit.id));

  if (scheduled.length === 0) {
    return withRecommendationBoundary({ habitId:null, category:null, icon:'○', reason:'none', eyebrow:'A quiet day', title:'No habits are scheduled today.', detail:'Use the space in whatever way feels restorative.', action:null });
  }
  if (incompleteHabits.length === 0) {
    return withRecommendationBoundary({ habitId:null, category:null, icon:'✓', reason:'none', eyebrow:'You’re caught up', title:'Today’s habits are complete.', detail:'You followed through on every scheduled habit.', action:null });
  }
  if (openHabits.length === 0) {
    return withRecommendationBoundary(
      { habitId:null, category:null, icon:'≈', reason:'progress-pause', eyebrow:'Progress made', title:'Nice work taking a step.', detail:'Give it some room before the next nudge.', action:null },
      Math.min(...activePauses.map(cue=>cue.actedAt + 60 * 60 * 1000)),
    );
  }

  const fitById = new Map(openHabits.map(habit => [habit.id,
    getHabitRecommendationFit(habit, date, snapshot, preferenceWindows?.[habit.id])]));
  const currentMinute = date.getHours() * 60 + date.getMinutes();
  const boundaryAtMinute = boundary => {
    if (!Number.isFinite(boundary) || boundary <= currentMinute) return null;
    const boundaryDate = new Date(date.getTime());
    boundaryDate.setHours(Math.floor(boundary / 60), Math.floor(boundary % 60), 0,
      Math.round((boundary - Math.floor(boundary)) * 60000));
    return boundaryDate.getTime();
  };
  const boundaryForHabit = habit => {
    const fit = fitById.get(habit.id);
    const fitBoundary = boundaryAtMinute(fit?.nextBoundary);
    if (Number.isFinite(fitBoundary)) return fitBoundary;
    const context = getEffectiveRecommendationContext(habit, preferenceWindows?.[habit.id]);
    return boundaryAtMinute(context?.end);
  };
  const futureHabitBoundaries = openHabits.map(boundaryForHabit).filter(Number.isFinite);
  const globalHabitBoundary = futureHabitBoundaries.length
    ? Math.min(...futureHabitBoundaries)
    : dayBoundary.getTime();
  const sourceFreshnessWindow = typeof FORECAST_COPY_MAX_AGE_MS === 'number'
    ? FORECAST_COPY_MAX_AGE_MS
    : 90 * 60 * 1000;
  const sourceDeadlines = [];
  const hasObservedDaylight = Number.isFinite(snapshot.weatherObservedAt) &&
    (snapshot.isDay === true || snapshot.isDay === false || snapshot.isDay === 1 || snapshot.isDay === 0 ||
      parseDisplayClockMinutes(snapshot.sunrise) !== null || parseDisplayClockMinutes(snapshot.sunset) !== null);
  const daylightSourceHabits = hasObservedDaylight ? openHabits.filter(habit => {
    const context = getEffectiveRecommendationContext(habit, preferenceWindows?.[habit.id]);
    if (!context || context.recommend === false || context.daylight !== 'required') return false;
    return !Number.isInteger(context.end) || currentMinute < context.end;
  }) : [];
  if (daylightSourceHabits.length) sourceDeadlines.push(snapshot.weatherObservedAt + sourceFreshnessWindow);
  const hasObservedAqi = Number.isFinite(snapshot.aqiObservedAt) && Number.isFinite(snapshot.aqi) && snapshot.aqi >= 0;
  const aqiSourceHabits = hasObservedAqi ? openHabits.filter(habit => {
    const context = getEffectiveRecommendationContext(habit, preferenceWindows?.[habit.id]);
    const rhythm = normalizeRhythmConfig(habit?.rhythm);
    if (!context || context.recommend === false || context.setting !== 'outdoor' || rhythm?.type !== 'aqi-below') return false;
    return !Number.isInteger(context.end) || currentMinute < context.end;
  }) : [];
  if (aqiSourceHabits.length) sourceDeadlines.push(snapshot.aqiObservedAt + sourceFreshnessWindow);
  const recommendationSourceFreshUntil = sourceDeadlines.length ? Math.min(...sourceDeadlines) : null;
  const withPostFitMetadata = (suggestion, boundaryAt = globalHabitBoundary, includeGlobalBoundary = true) => {
    const applicableBoundaries = [boundaryAt, includeGlobalBoundary ? globalHabitBoundary : null].filter(Number.isFinite);
    const applicableSources = [recommendationSourceFreshUntil].filter(Number.isFinite);
    const selectedHabit = suggestion.habitId ? scheduled.find(habit => habit.id === suggestion.habitId) : null;
    if (selectedHabit?.authoredCue === true) {
      Object.defineProperty(suggestion, 'authoredCue', { value:true, enumerable:false });
      applicableSources.length = 0;
      if (daylightSourceHabits.some(habit => habit.id !== selectedHabit.id)) applicableSources.push(snapshot.weatherObservedAt + sourceFreshnessWindow);
      if (aqiSourceHabits.some(habit => habit.id !== selectedHabit.id)) applicableSources.push(snapshot.aqiObservedAt + sourceFreshnessWindow);
      if (typeof authoredCueSelectionSourceDeadlines === 'function') {
        applicableSources.push(...authoredCueSelectionSourceDeadlines(
          selectedHabit, date, snapshot, preferenceWindows?.[selectedHabit.id], suggestion.reason
        ));
      }
      const cue = typeof getAuthoredHabitCueState === 'function'
        ? getAuthoredHabitCueState(selectedHabit.rhythm, selectedHabit.authoredCueSetting, date, data) : null;
      if (cue?.active && cue.message) suggestion.detail = cue.message;
      else if (SYSTEM_HABIT_IDS.has(selectedHabit.id) && typeof resolveHabitCardContext === 'function') {
        const context = resolveHabitCardContext(selectedHabit, date, data, preferenceWindows?.[selectedHabit.id]);
        if (context?.text) suggestion.detail = context.text;
      }
      if (Number.isFinite(cue?.nextBoundaryAt) && cue.nextBoundaryAt > date.getTime()) applicableBoundaries.push(cue.nextBoundaryAt);
      if (Number.isFinite(cue?.sourceFreshUntil) && cue.sourceFreshUntil > date.getTime()) applicableSources.push(cue.sourceFreshUntil);
    }
    withRecommendationBoundary(suggestion,
      applicableBoundaries.length ? Math.min(...applicableBoundaries) : dayBoundary.getTime());
    if (applicableSources.length) {
      Object.defineProperty(suggestion, 'recommendationSourceFreshUntil', {
        value:Math.min(...applicableSources),
        enumerable:false,
      });
    }
    return suggestion;
  };
  const result = (habit, reason, eyebrow, detail, boundaryAt = boundaryForHabit(habit)) =>
    withPostFitMetadata({
      habitId:habit.id,
      category:habit.cat,
      icon:habit.icon,
      reason,
      eyebrow,
      title:habit.text,
      targetLabel:habit.targetLabel || '',
      detail,
      action:'View habit',
    }, boundaryAt, reason !== 'window-closing' && reason !== 'daylight-closing');
  const eligibleHabits = openHabits.filter(habit => fitById.get(habit.id).eligible);
  const cueAge = date.getTime() - Number(completionCue?.completedAt);
  const completionCueHabit = completionCue && completionCue.dateKey === key &&
    Number.isFinite(completionCue.completedAt) && cueAge >= 0 && cueAge <= 15 * 60 * 1000 &&
    (habits.some(habit => habit.id === completionCue.habitId) || openHabits.some(habit => habit.context?.transparent !== true)) &&
    dayDone[completionCue.habitId] === true
      ? openHabits.find(habit => {
          if (habit.context?.transparent === true && !habits.some(source => source.id === completionCue.habitId)) return false;
          if (!Array.isArray(habit.context?.afterCompletion) ||
              !habit.context.afterCompletion.includes(completionCue.habitId)) return false;
          const cueContext = getEffectiveRecommendationContext(habit, preferenceWindows?.[habit.id]);
          if (cueContext?.authoredDuration === true && Number.isFinite(cueContext.duration) &&
              currentMinute + date.getSeconds() / 60 + date.getMilliseconds() / 60000 + cueContext.duration >
                (Number.isInteger(cueContext.end) ? cueContext.end : 1440)) return false;
          const cueConfig = habit.context?.completionCue || {};
          return habit.context?.transparent === true || cueConfig.requiresEligibility
            ? eligibleHabits.includes(habit) : true;
        }) || null
      : null;
  const completionCueResult = () => {
    const sourceLabel = completionCueHabit.context?.transparent !== true
      ? completionCue.habitId.charAt(0).toUpperCase() + completionCue.habitId.slice(1)
      : habits.find(h=>h.id===completionCue.habitId)?.text || completionCue.sourceLabel || 'Your related habit';
    const cueConfig = completionCueHabit.context?.completionCue || {};
    const eyebrow = cueConfig.eyebrow || 'An easy next step';
    const detail = completionCueHabit.context?.transparent !== true && typeof cueConfig.detail === 'string'
      ? cueConfig.detail.replace('{source}', sourceLabel)
      : `${sourceLabel} is done. A good moment for ${completionCueHabit.text}.`;
    return result(completionCueHabit, 'completion-cue', eyebrow, detail,
      Number(completionCue.completedAt) + 15 * 60 * 1000);
  };
  const adaptiveCandidates = openHabits.map(habit => ({
    habit,
    suggestion:getHabitAdaptiveSuggestion(habit, fitById.get(habit.id)),
  })).filter(candidate => candidate.suggestion);
  const adaptiveByPriority = priority => adaptiveCandidates.find(candidate => candidate.suggestion.priority === priority) || null;
  const adaptiveResult = candidate => result(
    candidate.habit,
    candidate.suggestion.reason,
    candidate.suggestion.eyebrow,
    candidate.suggestion.detail,
  );
  const pickPhase = phase => eligibleHabits
    .filter(habit => fitById.get(habit.id).phase === phase)
    .sort((left, right) => (left.context?.end ?? 1440) - (right.context?.end ?? 1440))[0] || null;
  const urgentHabit = pickPhase('urgent');
  if (urgentHabit) {
    const urgentFit = fitById.get(urgentHabit.id);
    if (urgentFit.reason === 'daylight-closing') {
      const minutes = urgentFit.daylightRemaining;
      return result(urgentHabit, 'daylight-closing', 'Daylight closing', `About ${minutes} minutes of daylight remain.`);
    }
    const detail = urgentHabit.context?.urgentDetail || 'This habit’s useful window is closing.';
    return result(urgentHabit, 'window-closing', 'Window closing', detail);
  }

  if (completionCueHabit) return completionCueResult();

  const environmentalAdaptation = adaptiveByPriority('environmental');
  if (environmentalAdaptation) return adaptiveResult(environmentalAdaptation);

  const fallbackAdaptation = adaptiveByPriority('fallback');
  if (eligibleHabits.length === 0) {
    if (fallbackAdaptation) return adaptiveResult(fallbackAdaptation);
    const noun = openHabits.length === 1 ? 'habit' : 'habits';
    return withPostFitMetadata(
      { habitId:null, category:null, icon:'○', reason:'not-timely', eyebrow:'A quiet moment', title:'Nothing stands out right now.', detail:`You still have ${openHabits.length} ${noun} open today.`, action:null },
      globalHabitBoundary,
    );
  }

  const hour = date.getHours();
  const minute = hour * 60 + date.getMinutes();
  const forecastResult = habit => {
    if (!habit || !['exposure','protection'].includes(habit.context?.purpose) || typeof getForecastAwareOutdoorSuggestion !== 'function') return null;
    const suggestion = getForecastAwareOutdoorSuggestion(habit,date,snapshot,preferenceWindows?.[habit.id]);
    if(!suggestion)return null;
    const visible=result(habit,suggestion.reason,suggestion.eyebrow,suggestion.detail);
    if(suggestion.forecastEvidence && visible.authoredCue !== true)Object.defineProperty(visible,'forecastEvidence',{value:suggestion.forecastEvidence,enumerable:false});
    return visible;
  };
  const withForecastCopy = (baseResult, habit) => baseResult.reason === 'uv-protect' ? baseResult : forecastResult(habit) || baseResult;
  const cuePriority = habit => habit.context?.purpose === 'protection' ? 0 :
    ({sunrise:1,'aqi-below':2,'temp-above':3,'temp-below':3,sunset:4}[habit.rhythm?.type] ?? 5);
  for(const habit of [...eligibleHabits].sort((a,b)=>cuePriority(a)-cuePriority(b))){
    if(habit.context?.cueEffect!=='favor')continue;
    let cue=typeof getAuthoredHabitCueState==='function'?getAuthoredHabitCueState(habit.rhythm, 'outdoor', date, data):null;
    const rhythm = normalizeRhythmConfig(habit.rhythm);
    const legacy = habit.context?.transparent !== true;
    let legacyDetail = '';
    if (legacy && rhythm) {
      let active = false;
      if (rhythm.type === 'uv-above' && Number.isFinite(snapshot.uv) && snapshot.uv >= 0) {
        active = snapshot.uv >= rhythm.threshold; legacyDetail = `UV ${snapshot.uv} · Protection matters now`;
      } else if (rhythm.type === 'aqi-below' && Number.isFinite(snapshot.aqi) && snapshot.aqi >= 0) {
        active = snapshot.aqi <= Math.min(100,rhythm.threshold); legacyDetail = `${snapshot.aqi <= 50 ? 'Good' : 'Moderate'} air quality · AQI ${snapshot.aqi}`;
      } else if (rhythm.type === 'temp-above' && Number.isFinite(snapshot.feel)) {
        active = snapshot.feel > rhythm.threshold; legacyDetail = `Feels like ${snapshot.feel}°F · Extra water may help`;
      } else if (rhythm.type === 'sunrise') {
        active = hour < 12 && typeof snapshot.sunrise === 'string'; legacyDetail = `Sunrise today · ${snapshot.sunrise}`;
      } else if (rhythm.type === 'sunset') {
        active = hour >= 16; legacyDetail = snapshot.sunset ? `Sunset today · ${snapshot.sunset}` : 'Your evening window is still open.';
      }
      cue = { active, message:legacyDetail };
    }
    if(!cue?.active)continue;
    const reason = {sunrise:'sunrise-light',sunset:'sunset-rhythm','uv-above':'uv-protect','aqi-below':'aqi-opportunity','temp-above':'heat-hydrate'}[rhythm?.type] || 'cue-active';
    const visible=withForecastCopy(result(habit,reason,'Suggested now',cue.message || 'Your configured cue is active.'),habit);
    if(Number.isFinite(cue.sourceFreshUntil)&&!Object.hasOwn(visible,'recommendationSourceFreshUntil'))Object.defineProperty(visible,'recommendationSourceFreshUntil',{value:cue.sourceFreshUntil,enumerable:false});
    return visible;
  }

  const idealHabit = pickPhase('ideal');
  if (idealHabit) {
    const detail = idealHabit.context?.timelyDetail || 'This is a good time for it.';
    return withForecastCopy(result(idealHabit, 'ideal-now', 'Ideal now', detail), idealHabit);
  }

  const flexibleHabit = pickPhase('flexible');
  if (flexibleHabit) {
    const detail = flexibleHabit.context?.flexibleDetail || 'There’s still room for this today.';
    return withForecastCopy(result(flexibleHabit, 'still-fits', 'Still fits today', detail), flexibleHabit);
  }

  const lateHabit = pickPhase('late');
  if (lateHabit) {
    const isSystemHabit = SYSTEM_HABIT_IDS.has(lateHabit.id);
    const eyebrow = isSystemHabit ? lateHabit.context?.lateEyebrow || 'Still fits tonight' : 'Still fits now';
    const detail = isSystemHabit ? lateHabit.context?.lateDetail || 'A lighter version can still work tonight.' : 'There’s still room for this now.';
    return withForecastCopy(result(lateHabit, 'late-form', eyebrow, detail), lateHabit);
  }

  const availableHabit = pickPhase('available');
  const availableContext = getEffectiveRecommendationContext(availableHabit, preferenceWindows?.[availableHabit.id]);
  const idealComesLater = Number.isInteger(availableContext?.idealStart) && minute < availableContext.idealStart;
  const availableResult = idealComesLater
    ? result(availableHabit, 'available-now', 'Available now', 'It fits now, though its ideal window comes later.')
    : result(availableHabit, 'available-now', 'Your next small win', 'One open habit that fits right now.');
  return withForecastCopy(availableResult, availableHabit);
}
function getAuthoredHabitCueState(rhythm, setting, now, data) {
  const inactive = { active: false, message: '', nextBoundaryAt: null, sourceFreshUntil: null };
  try {
    const clean = normalizeRhythmConfig(rhythm);
    if (!clean || !['indoor', 'outdoor', 'either'].includes(setting)) return inactive;
    const solar = clean.type === 'sunrise' || clean.type === 'sunset';
    if (!solar && setting !== 'outdoor') return inactive;
    if (!now || ['getTime', 'getFullYear', 'getMonth', 'getDate'].some(method => typeof now[method] !== 'function')) return inactive;
    const time = now.getTime();
    if (!Number.isFinite(time)) return inactive;
    const date = new Date(time);
    const day = dateKey(now);
    if (!Number.isFinite(date.getTime()) || dateKey(date) !== day) return inactive;
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (typeof timezone !== 'string' || !timezone) return inactive;
    const field = solar ? clean.type : clean.type === 'uv-above' ? 'uv' : clean.type === 'aqi-below' ? 'aqi' : 'feel';
    const source = data && data.authoredCueSources && data.authoredCueSources[field];
    if (!source || typeof source !== 'object' || data[field] !== source.value) return inactive;
    if (!Number.isFinite(source.observedAt) || source.observedAt > time || time - source.observedAt > FORECAST_COPY_MAX_AGE_MS) return inactive;
    const observedDate = new Date(source.observedAt);
    if (!Number.isFinite(observedDate.getTime()) || source.timezone !== timezone || source.dayKey !== day || dateKey(observedDate) !== day) return inactive;
    const dayStart = new Date(time);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(time);
    dayEnd.setHours(24, 0, 0, 0);
    const sourceFreshUntil = source.observedAt + FORECAST_COPY_MAX_AGE_MS + 1;
    let nextBoundaryAt = Math.min(sourceFreshUntil, dayEnd.getTime());
    let active = false;
    if (solar) {
      if (typeof source.value !== 'string' || !Number.isFinite(source.eventAt)) return inactive;
      const event = new Date(source.eventAt);
      const minute = parseDisplayClockMinutes(data[field]);
      if (!Number.isFinite(event.getTime()) || dateKey(event) !== day || minute === null || event.getHours() * 60 + event.getMinutes() !== minute) return inactive;
      const start = Math.max(dayStart.getTime(), source.eventAt - 60 * 60 * 1000);
      const end = Math.min(dayEnd.getTime(), source.eventAt + 60 * 60 * 1000);
      active = time >= start && time < end;
      if (start > time) nextBoundaryAt = Math.min(nextBoundaryAt, start);
      if (end > time) nextBoundaryAt = Math.min(nextBoundaryAt, end);
    } else {
      const value = source.value;
      if (!Number.isFinite(value) || ((field === 'uv' || field === 'aqi') && value < 0)) return inactive;
      if (clean.type === 'temp-above') active = value > clean.threshold;
      else if (clean.type === 'temp-below') active = value < clean.threshold;
      else if (clean.type === 'uv-above') active = value >= clean.threshold;
      else if (clean.type === 'aqi-below') active = value <= clean.threshold;
    }
    return { active, message: active ? clean.note || '' : '', nextBoundaryAt: nextBoundaryAt > time ? nextBoundaryAt : null, sourceFreshUntil };
  } catch {
    return inactive;
  }
}
function resolveHabitCardContext(habit, now, data, preferenceWindow = null) {
  const rhythm = normalizeRhythmConfig(habit?.rhythm);
  if (!rhythm) return null;
  if (habit.authoredCue === true) {
    const cue = typeof getAuthoredHabitCueState === 'function'
      ? getAuthoredHabitCueState(rhythm, habit.authoredCueSetting, now, data) : null;
    let text = cue?.active && cue.message ? cue.message : '';
    if (!text) {
      if (rhythm.type === 'temp-above') text = `When feels-like exceeds ${rhythm.threshold}°F`;
      else if (rhythm.type === 'temp-below') text = `When feels-like is below ${rhythm.threshold}°F`;
      else if (rhythm.type === 'uv-above') text = `When UV index reaches ${rhythm.threshold}`;
      else if (rhythm.type === 'aqi-below') text = `When US AQI is at most ${rhythm.threshold}`;
      else text = RHYTHM_LABELS[rhythm.type] || '';
    }
    return { text, ariaLabel:text };
  }
  const snapshot = getFreshEnvironmentalSnapshot(data, now);
  const baseText = getRhythmAnchorText(rhythm, snapshot);
  const base = { text:baseText, ariaLabel:baseText };
  const context = getEffectiveRecommendationContext(habit, preferenceWindow);

  // Only real outdoor exposure habits receive rain context. Protection tasks
  // remain UV-only, and an indoor-capable habit is never presented as outdoor.
  if (!context || context.setting !== 'outdoor' || context.daylight !== 'required' ||
      context.purpose === 'protection') return base;
  if (rhythm.type === 'aqi-below') {
    if (!Number.isFinite(snapshot.aqi) || snapshot.aqi < 0 || snapshot.aqi > 100 ||
        snapshot.aqi > rhythm.threshold) return base;
  }
  if (!isHourlyForecastFresh(snapshot, now)) return base;
  let deviceTimezone = null;
  try { deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
  if (!deviceTimezone || snapshot.hourlyForecast?.timezone !== deviceTimezone) return base;

  const evaluation = evaluateOpportunityWindows(habit, now, snapshot, preferenceWindow);
  const minuteNow = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 + now.getMilliseconds() / 60000;
  const expectedStartMinute = Math.ceil(minuteNow / OPPORTUNITY_WINDOW_POLICY.candidateStepMinutes) *
    OPPORTUNITY_WINDOW_POLICY.candidateStepMinutes;
  const current = evaluation.candidates.find(candidate => {
    const match = candidate.start.match(/T(\d{2}):(\d{2})$/);
    return match && Number(match[1]) * 60 + Number(match[2]) === expectedStartMinute;
  });
  const forecastAqiLimit = rhythm.type === 'aqi-below'
    ? Math.min(rhythm.threshold, OPPORTUNITY_WINDOW_POLICY.aqiSafetyCeiling)
    : OPPORTUNITY_WINDOW_POLICY.aqiSafetyCeiling;
  if (!current || !Number.isFinite(current.aqi) || current.aqi > forecastAqiLimit) return base;
  const observedPrefix = rhythm.type === 'aqi-below' ? `AQI ${snapshot.aqi}` :
    snapshot.sunrise ? `Sunrise ${snapshot.sunrise}` : (RHYTHM_LABELS[rhythm.type] || baseText);
  const later = evaluation.betterWindow;
  if (later?.reasons?.includes('rain') && Number.isFinite(later.precipitationProbability)) {
    const clock = formatForecastClock(later.start);
    if (clock) {
      return {
        text:`${observedPrefix} · Rain ${later.precipitationProbability}% ${clock}`,
        ariaLabel:`${observedPrefix} · Rain chance drops to ${later.precipitationProbability}% around ${clock}`,
      };
    }
  }
  if (current.rainRisk === 'soft' || current.rainRisk === 'strong') {
    return {
      text:`${observedPrefix} · Rain ${current.precipitationProbability}%`,
      ariaLabel:`${observedPrefix} · Rain chance ${current.precipitationProbability}%`,
    };
  }
  return base;
}
function legacyRecommendationPolicy(habit, shipped = false, legacyEntry = null) {
  const context = habit.context || {};
  const relative = { daylight:60, hydrate:120, meditate:30 };
  const anchors = ['wake','sleep'].includes(habit.id);
  let preference = { mode:'any' };
  if (Object.hasOwn(habit,'preferenceWindow') && habit.preferenceWindow === null) preference = {mode:'any'};
  else if (habit.preferenceWindow) preference = { mode:'legacy-window', ...JSON.parse(JSON.stringify(habit.preferenceWindow)) };
  else if (shipped && relative[habit.id]) preference = { mode:'relative', anchor:'wake', offset:0, span:relative[habit.id] };
  else if (shipped && habit.id === 'winddown') preference = { mode:'relative', anchor:'bedtime', offset:-45, span:30 };
  else if (shipped && Number.isInteger(context.idealStart) && context.idealStart >= 0 && context.idealStart < 1440) preference = { mode:'around', minute:context.idealStart };
  return { included:anchors ? false : shipped ? true : legacyEntry?.enabled === true,
    anchor:anchors, setting:context.setting || legacyEntry?.setting || (shipped ? null : 'either'), preference,
    constraints:{ daylight:context.daylight === 'required', finishBy:shipped && habit.id === 'dinner' ? { clock:context.end || 1140 } : shipped && habit.id === 'winddown' ? { anchor:'bedtime', offset:0 } : null },
    rhythm:habit.rhythm ? JSON.parse(JSON.stringify(habit.rhythm)) : null,
    cueEffect:habit.authoredCue === true ? 'advisory' : shipped && (['daylight','hydrate','beach','sunscreen'].includes(habit.id) || habit.rhythm?.type === 'sunset') ? 'favor' : 'advisory',
    purpose:shipped && habit.id === 'sunscreen' ? 'protection' : context.setting === 'outdoor' ? 'exposure' : 'none',
    afterAny:[...(context.afterCompletion || [])], alternative:context.versions?.indoor ? { duration:context.versions.indoor.duration } : null };
}
function normalizeRecommendationPolicy(raw) {
  const fail = () => { throw new Error('Invalid recommendation rule.'); };
  const exact = (obj, keys) => obj && typeof obj === 'object' && !Array.isArray(obj) && Object.keys(obj).every(k => keys.includes(k));
  if (!exact(raw,['included','anchor','setting','preference','constraints','rhythm','cueEffect','purpose','afterAny','alternative']) ||
      Object.keys(raw).length !== 10 || typeof raw.included !== 'boolean' || typeof raw.anchor !== 'boolean' || raw.anchor && raw.included ||
      ![null,'indoor','outdoor','either'].includes(raw.setting) || !['advisory','favor'].includes(raw.cueEffect) ||
      !['none','exposure','protection'].includes(raw.purpose) || !Array.isArray(raw.afterAny) || raw.afterAny.some(id => typeof id !== 'string') || new Set(raw.afterAny).size !== raw.afterAny.length) fail();
  const p=raw.preference, c=raw.constraints;
  const minute=v=>Number.isInteger(v)&&v>=0&&v<=1440;
  if (!p || !['any','around','window','relative','legacy-window'].includes(p.mode)) fail();
  if (p.mode==='around' && (!exact(p,['mode','minute']) || Object.keys(p).length!==2 || !Number.isInteger(p.minute) || p.minute<0 || p.minute>=1440)) fail();
  if (p.mode==='legacy-window' && (!exact(p,['mode','eligibleStart','eligibleEnd','idealStart','idealEnd','lateStart']) || Object.keys(p).length<2 || Object.entries(p).some(([key,value])=>key!=='mode'&&!minute(value)))) fail();
  if (p.mode==='any' && !exact(p,['mode'])) fail();
  if (p.mode==='window' && (!exact(p,['mode','start','end']) || !('start' in p || 'end' in p) || 'start' in p&&!minute(p.start) || 'end' in p&&!minute(p.end) || 'start' in p&&'end' in p&&p.start>=p.end)) fail();
  if (p.mode==='relative' && (!exact(p,['mode','anchor','offset','span']) || !['wake','bedtime'].includes(p.anchor) || !Number.isInteger(p.offset) || Math.abs(p.offset)>1440 || !Number.isInteger(p.span)||p.span<=0||p.span>1440)) fail();
  if (!exact(c,['daylight','finishBy']) || typeof c.daylight!=='boolean' || !Object.hasOwn(c,'finishBy')) fail();
  if(c.finishBy!==null){const f=c.finishBy;if(!exact(f,['clock','anchor','offset']))fail();if('clock' in f){if(Object.keys(f).length!==1||!minute(f.clock))fail();}else if(!['wake','bedtime'].includes(f.anchor)||Object.keys(f).length!==2||!Number.isInteger(f.offset)||Math.abs(f.offset)>1440)fail();}
  if(raw.rhythm!==null){const r=raw.rhythm;if(!exact(r,['type','threshold','note'])||!['sunrise','sunset','temp-above','temp-below','uv-above','aqi-below'].includes(r.type)||('note' in r&&typeof r.note!=='string'))fail();if(!['sunrise','sunset'].includes(r.type)&&(!Number.isFinite(r.threshold)||r.threshold<=0))fail();}
  if(raw.alternative!==null&&(!exact(raw.alternative,['duration'])||!Number.isInteger(raw.alternative.duration)||raw.alternative.duration<=0||raw.alternative.duration>1440))fail();
  return JSON.parse(JSON.stringify(raw));
}
function compileRecommendationPolicy(policy, clocks = {}, duration = null) {
  const p=normalizeRecommendationPolicy(policy), pref=p.preference, constraint=p.constraints;
  const end=constraint.finishBy===null?1440:Math.max(0,Math.min(1440,'clock' in constraint.finishBy?constraint.finishBy.clock:(clocks[constraint.finishBy.anchor]??0)+constraint.finishBy.offset));
  const result={recommend:p.included&&!p.anchor,start:0,end,setting:p.setting,duration:Number.isFinite(duration)?Math.ceil(duration):undefined,
    authoredDuration:true,daylight:constraint.daylight?'required':undefined,daylightClosing:constraint.daylight,cueEffect:p.cueEffect,purpose:p.purpose,
    afterCompletion:[...p.afterAny],completionCue:{requiresEligibility:true},transparent:true};
  if(pref.mode==='around'){result.idealStart=Math.max(0,pref.minute-15);result.idealEnd=Math.min(1440,pref.minute+15);}
  if(pref.mode==='window'){if('start' in pref)result.idealStart=pref.start;if('end' in pref)result.idealEnd=pref.end;}
  if(pref.mode==='legacy-window'){
    if('eligibleStart' in pref)result.start=pref.eligibleStart;
    if('eligibleEnd' in pref)result.end=Math.min(result.end,pref.eligibleEnd);
    for(const key of ['idealStart','idealEnd','lateStart'])if(key in pref)result[key]=pref[key];
  }
  if(pref.mode==='relative'){result.idealStart=Math.max(0,Math.min(1439,(clocks[pref.anchor]??0)+pref.offset));result.idealEnd=Math.max(result.idealStart+1,Math.min(1440,result.idealStart+pref.span));}
  if(constraint.finishBy!==null)result.urgencyStart=Math.max(0,end-(result.duration||0)-15);
  if(p.alternative){const detail=`Try ${p.alternative.duration} minutes of indoor activity.`;result.versions={indoor:{setting:'indoor',duration:p.alternative.duration,conditions:Object.fromEntries(['dark','daylight-short','poor-air','poor-air-sensitive'].map(reason=>[reason,{reason:reason.startsWith('poor-air')?'aqi-adapt':reason==='dark'?'after-dark-adapt':'low-light-adapt',priority:reason.startsWith('poor-air')?'environmental':'fallback',eyebrow:'Indoor alternative',detail}]))}};}
  return result;
}
function projectRecommendationCatalog(habits, configuration, customNextWave) {
  const clocks={wake:parseSystemClockTime(habits.find(h=>h.id==='wake')?.params?.targetTime || '06:30'),bedtime:parseSystemClockTime(habits.find(h=>h.id==='sleep')?.params?.targetTime || '22:00')};
  return habits.map(h=>{
    const entry=configuration?.settings?.find(e=>e.habitId===h.id);
    const policy=entry ? normalizeRecommendationPolicy(entry.policy) : legacyRecommendationPolicy(h,SYSTEM_HABIT_IDS.has(h.id),customNextWave?.settings?.find(e=>e.habitId===h.id));
    if(configuration?.invalid)policy.included=false;
    // Anchors cannot be opted into suggestions by a forged document.
    if(['wake','sleep'].includes(h.id)){policy.anchor=true;policy.included=false;}
    // Modern finish-by copy follows the policy, not retained legacy clock params.
    // Keep anchor targets and independent measurement/duration labels intact.
    let targetLabel=h.targetLabel || '';
    if(!policy.anchor){
      targetLabel=targetLabel.replace(/(?:^| · )by \d{1,2}:\d{2} (?:AM|PM)$/, '');
      const finish=policy.constraints.finishBy;
      if(finish!==null){
        const minute=Math.max(0,Math.min(1440,'clock' in finish?finish.clock:clocks[finish.anchor]+finish.offset)) % 1440;
        const clock=`${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
        targetLabel=[targetLabel,`by ${formatSystemClockTime(clock)}`].filter(Boolean).join(' · ');
      }
    }
    return {...h,targetLabel,recommendationPolicy:policy,recommendationHistory:entry?.history || [],rhythm:policy.rhythm,
      authoredCue:policy.cueEffect==='advisory'&&!!policy.rhythm,authoredCueSetting:policy.setting,
      context:compileRecommendationPolicy(policy,clocks,h.context?.duration)};
  });
}
function parseSystemClockTime(value) {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
}
function formatSystemClockTime(value) {
  const total = parseSystemClockTime(value);
  if (total === null) return '';
  const hour = Math.floor(total / 60);
  const minute = total % 60;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${suffix}`;
}
function authoredCueNowDate(now) {
  try {
    const time = Date.prototype.getTime.call(now);
    if (!Number.isFinite(time)) return null;
    const date = new Date(time);
    const methods = ['getTime', 'getFullYear', 'getMonth', 'getDate', 'getDay', 'getHours', 'getMinutes', 'getSeconds', 'getMilliseconds', 'getTimezoneOffset'];
    if (methods.some(method => typeof now[method] !== 'function' || now[method]() !== date[method]())) return null;
    return date;
  } catch {
    return null;
  }
}
function authoredCueSelectionSourceDeadlines(habit, date, data, preferenceWindow = null, selectedReason = null) {
  if (habit?.authoredCue !== true || typeof getHabitRecommendationFit !== 'function') return [];
  const context = getEffectiveRecommendationContext(habit, preferenceWindow);
  if (!context || context.recommend === false) return [];
  const snapshot = typeof getFreshEnvironmentalSnapshot === 'function'
    ? getFreshEnvironmentalSnapshot(data, date) : data && typeof data === 'object' ? data : {};
  const now = date.getTime();
  const maxAge = typeof FORECAST_COPY_MAX_AGE_MS === 'number' ? FORECAST_COPY_MAX_AGE_MS : 90 * 60 * 1000;
  const deadlines = [];
  const addSource = observedAt => {
    if (Number.isFinite(observedAt) && observedAt <= now && now - observedAt <= maxAge) {
      const deadline = observedAt + maxAge + 1;
      if (Number.isFinite(deadline) && deadline > now) deadlines.push(deadline);
    }
  };
  const fit = getHabitRecommendationFit(habit, date, snapshot, preferenceWindow);
  // Compare actual fit footprints, not context flags or the authored message.
  // These fields drive eligibility, phase priority and the next phase boundary.
  const changesFit = without => {
    const other = getHabitRecommendationFit(habit, date, without, preferenceWindow);
    return ['eligible','reason','phase','nextBoundary'].some(key => fit[key] !== other[key]);
  };
  const withoutWeather = { ...snapshot };
  ['uv','feel','isDay','sunrise','sunset','weatherObservedAt'].forEach(key => { delete withoutWeather[key]; });
  if (changesFit(withoutWeather)) addSource(snapshot.weatherObservedAt);
  const withoutAqi = { ...snapshot };
  ['aqi','aqiObservedAt'].forEach(key => { delete withoutAqi[key]; });
  if (changesFit(withoutAqi)) addSource(snapshot.aqiObservedAt);

  // Preserve the observed priority beneath a forecast wrapper as well as an
  // observed label. Urgent/completion/adaptive paths do not use these branches.
  const ordinary = fit.eligible && fit.phase !== 'urgent' && selectedReason !== 'completion-cue';
  const system = typeof SYSTEM_HABIT_IDS !== 'undefined' && SYSTEM_HABIT_IDS.has(habit.id);
  const rhythm = normalizeRhythmConfig(habit.rhythm);
  if (ordinary && system) {
    if (habit.id === 'sunscreen' && rhythm?.type === 'uv-above' &&
        Number.isFinite(snapshot.uv) && snapshot.uv >= 0 && snapshot.uv >= rhythm.threshold) addSource(snapshot.weatherObservedAt);
    if (habit.id === 'beach' && rhythm?.type === 'aqi-below' &&
        Number.isFinite(snapshot.aqi) && snapshot.aqi >= 0 && snapshot.aqi <= 100 && snapshot.aqi <= rhythm.threshold) addSource(snapshot.aqiObservedAt);
    if (habit.id === 'hydrate' && rhythm?.type === 'temp-above' &&
        Number.isFinite(snapshot.feel) && snapshot.feel > rhythm.threshold) addSource(snapshot.weatherObservedAt);
  }
  // Authored detail/evidence is suppressed, but a retained real forecast reason
  // and eyebrow still depend on the hourly receipt. Do not fabricate evidence.
  const usesForecast = selectedReason === null ? ordinary : selectedReason.startsWith('forecast-');
  if (system && usesForecast && typeof getForecastAwareOutdoorSuggestion === 'function' &&
      getForecastAwareOutdoorSuggestion(habit, date, snapshot, preferenceWindow)) addSource(snapshot.hourlyForecastFetchedAt);
  return deadlines;
}
