import test from 'node:test';
import assert from 'node:assert/strict';
import { daypartKind, daypartIconMarkup } from '../src/daypart-icon.js';
import { readText } from './helpers/read-text.js';

const at = (h, m = 0) => new Date(2026, 11, 9, h, m, 0);

test('the mark follows the local hour and midday is not a crescent', () => {
  assert.equal(daypartKind(at(2)), 'night');
  assert.equal(daypartKind(at(5, 30)), 'dawn');
  assert.equal(daypartKind(at(8)), 'morning');
  assert.equal(daypartKind(at(12)), 'midday');
  assert.equal(daypartKind(at(15)), 'afternoon');
  assert.equal(daypartKind(at(18)), 'sunset');
  assert.equal(daypartKind(at(21)), 'night');
  const noon = daypartIconMarkup('midday');
  assert.match(noon, /<circle /);
  assert.doesNotMatch(noon, /M10\.6 1\.6/);
  assert.match(daypartIconMarkup('night'), /M10\.6 1\.6/);
  assert.match(daypartIconMarkup('afternoon'), /<circle /);
});

test('ephemeris diameters replace the mean jewel ratio when they are in the real range', () => {
  const app = readText('../src/app.js', import.meta.url);
  assert.match(app, /const radii = bodyRadii\(now, g\.plateR\);/);
  assert.match(app, /radii\.ratio = diameters\.moon \/ diameters\.sun;/);
  assert.match(app, /radii\.moon = radii\.sun \* radii\.ratio;/);
  assert.match(app, /preciseAngularDiameters\(now, state\.lat, state\.lon\)/);
});

test('v4.6.0 boot waits for the first paint and the expanded instruments share one size', () => {
  const rust = readText('../src-tauri/src/main.rs', import.meta.url);
  const css = readText('../src/styles.css', import.meta.url);
  const app = readText('../src/app.js', import.meta.url);
  assert.match(rust, /listen\("ui-ready"/);
  assert.match(rust, /from_millis\(1200\)/);
  assert.equal((rust.match(/show_main_window\(/g) || []).length, 4);
  assert.match(app, /function signalUiReady\(/);
  assert.match(app, /emit\('ui-ready'\)/);
  assert.match(css, /--instrument-big: clamp\(15rem, min\(52vh, 36vw\), 32rem\)/);
  assert.match(css, /--clock-big: var\(--instrument-big\)/);
  assert.match(css, /--astro-big: var\(--instrument-big\)/);
  assert.match(app, /const limb = \(raw > 48 \? raw : short\) \* \(381 \/ 400\)/);
  assert.match(app, /outsideOnly: true/);
  assert.match(css, /width: calc\(var\(--instrument-big\) \+ 8rem\) !important/);
  const added = css.slice(css.indexOf('v4.6.0:'));
  assert.doesNotMatch(added, /1\.1deg|transparent 0 67%/);
  assert.doesNotMatch(added, /\.instrument-row \{/);
});
