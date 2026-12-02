import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const failures=[];
function check(name,fn){try{fn();console.log('PASS',name);}catch(error){failures.push(name);console.error('FAIL',name,error.message);}}
const settings=source.match(/<h2 id="habitAnchorsHeading">Daily schedule<\/h2>\s*<p>([^<]*)<\/p>/);
check('Daily schedule contains only approved shortened explanation',()=>assert.equal(settings?.[1],'Your scheduled wake time and bedtime guide suggestions. These times do not create notifications.'));
const renderStart=source.indexOf('function renderRecommendationFields('),renderEnd=source.indexOf('\nfunction recommendationDraftFromEditor(',renderStart);
const renderer=source.slice(renderStart,renderEnd);
check('Outdoor helper contains approved first sentence only',()=>assert.match(renderer,/<p class="eh-helper">For spending time outdoors, suggestions consider fresh forecasts, air quality and weather\.<\/p>/));
check('Outdoor helper omits policy implementation detail',()=>assert.doesNotMatch(renderer,/Sun protection is a separate purpose; a UV cue alone|Missing conditions do not make a suggestion urgent/));
const duration=source.match(/row\.querySelector\('\.eh-duration-help'\)\.textContent = linked\s*\?\s*'([^']*)'\s*:\s*'([^']*)'/);
check('Goal-linked Duration uses approved guidance',()=>assert.equal(duration?.[1],'Set by your goal. Edit the goal to change this.'));
check('Editable Duration uses approved guidance',()=>assert.equal(duration?.[2],'How long you plan to spend.'));
console.log(JSON.stringify({checks:5,failed:failures.length,failures}));if(failures.length)process.exitCode=1;
