import test from 'node:test';
import assert from 'node:assert/strict';
import { qiyamBreakdown } from '../src/voluntary-ticks.js';
import { siSunMarkup, siRuleMarkup } from '../src/sky-instrument.js';
import { readText } from './helpers/read-text.js';

test('v4.6.3 the sun has no arrow and no halo past the photosphere', () => {
  const sun = siSunMarkup();
  const rule = siRuleMarkup();
  assert.equal(rule, '');
  assert.doesNotMatch(sun, /si-pointer|si-sun-glow|si-sun-ray/);
  assert.match(sun, /sky\/sun\.png/);
  assert.match(sun, /r="10\.7"/);
  const app = readText('../src/app.js', import.meta.url);
  assert.match(app, /radii\.moon = radii\.sun \* radii\.ratio/);
  assert.match(app, /preciseAngularDiameters\(now, state\.lat, state\.lon\)/);
});

test('v4.6.3 Qiyam rak‘ahs stay Qiyam; Tahajjud is only the Tahajjud card', () => {
  assert.deepEqual(qiyamBreakdown({ qiyam: 2, witr: 3 }), { total: 5, tahajjud: 0, witr: 3, other: 2 });
  assert.deepEqual(qiyamBreakdown({ qiyam: 2, tahajjud: 4, witr: 1 }), { total: 7, tahajjud: 4, witr: 1, other: 2 });
  const app = readText('../src/app.js', import.meta.url);
  assert.match(app, /record\.qiyamPart = 'other';/);
  assert.doesNotMatch(app, /qiyamPart = night && inTahajjudTime/);
  const done = app.slice(app.indexOf('function voluntaryEventDone'), app.indexOf('function qiyamBreakdownText'));
  assert.match(done, /key === 'qiyam'/);
  assert.doesNotMatch(done, /key === 'tahajjud'/);
});
