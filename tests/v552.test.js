/* v5.6.0: sharp progress stars, tray words, boot that waits for the real window size. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRemaining, trayTooltipText } from '../src/tray-tooltip.js';
import { figureSvg, starBandPath, starPaint } from '../src/progress-figure.js';
import { readText } from './helpers/read-text.js';

const app = readText('../src/app.js', import.meta.url);
const css = readText('../src/styles.css', import.meta.url);
const rust = readText('../src-tauri/src/main.rs', import.meta.url);

test('v5.6.0 the tray says hours and minutes, and never a clock', () => {
  assert.equal(formatRemaining((10 * 60 + 26) * 60000), '10 hours 26 min');
  assert.equal(formatRemaining(60 * 60000), '1 hour');
  assert.equal(formatRemaining(26 * 60000), '26 min');
  assert.equal(
    trayTooltipText({ available: [{ name: 'Isha', msLeft: (10 * 60 + 26) * 60000 }], lang: 'en' }),
    'Isha: 10 hours 26 min left'
  );
  assert.doesNotMatch(formatRemaining((2 * 60 + 5) * 60000 + 40000), /\d:\d/);
});

test('v5.6.0 a progress segment is a sharp band with no rounded join', () => {
  const paint = starPaint(false);
  const band = starBandPath(paint.bands.fard.r, 0, 5, paint.bands.fard.w);
  assert.match(band, /^M/);
  assert.match(band, /Z$/);
  assert.doesNotMatch(band, /[QA]/);
  const svg = figureSvg({ fard: [true, false, false, false, false], sunnah: [false], nafl: [], voluntary: [] });
  assert.match(svg, /fill-rule="evenodd"/);
  assert.doesNotMatch(svg, /stroke-linecap="round"/);
  assert.match(css, /\.pf\.pf-v307 \.pf-seg\.fard \{[^}]*fill: var\(--ring-fard\)/);
  assert.match(css, /stroke-miterlimit: 3\.4/);
});

test('v5.6.0 the boot zoom waits until the window size has settled', () => {
  assert.match(app, /function whenLayoutSettled/);
  assert.match(app, /shell\.classList\.add\('is-posed'\)/);
  assert.match(app, /shell\.classList\.add\('is-armed'\)/);
  assert.match(app, /bootAnimating/);
  assert.match(app, /bootMotion/);
  assert.match(app, /if \(bootMotion\) return;/);
  assert.match(app, /if \(document\.hidden \|\| bootMotion\) return;/);
  assert.match(css, /\.app-shell\.is-posed \{/);
  assert.match(css, /\.app-shell\.is-armed \{/);
  assert.match(css, /\.app-shell\.is-opening \{[^}]*will-change: auto/);
  assert.match(css, /translate3d\(0, 0, 0\) scale\(0\.88\)/);
  assert.doesNotMatch(css, /html\.is-booting \.app-shell \{ transition: none/);
  const html = readText('../index.html', import.meta.url);
  assert.doesNotMatch(html, /is-opening\{[^}]*will-change/);
  assert.doesNotMatch(html, /is-opening\{[^}]*scale/);
  assert.match(rust, /now == last/);
  assert.match(rust, /fn present_fitted/);
});
