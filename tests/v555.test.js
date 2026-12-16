/* v5.6.0: star layers share an edge, the plate keeps its own stroke weights, and each layer is that prayer's colour. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { starPaint, figureSvg, starBandPath, CENTER } from '../src/progress-figure.js';
import { readText } from './helpers/read-text.js';

const css = readText('../src/styles.css', import.meta.url);
const app = readText('../src/app.js', import.meta.url);

test('v5.6.0 the four star layers meet, and a fifth does not change the outer tip', () => {
  const four = starPaint(false);
  const five = starPaint(true);
  for (const paint of [four, five]) {
    for (let i = 1; i < paint.layers.length; i++) {
      const a = paint.bands[paint.layers[i - 1]];
      const b = paint.bands[paint.layers[i]];
      const gap = (b.r - b.w / 2) - (a.r + a.w / 2);
      assert.ok(Math.abs(gap) < 0.05, `${paint.layers[i]} meets the layer inside it`);
      assert.equal(a.w, b.w);
    }
    const outer = paint.bands[paint.layers.at(-1)];
    assert.ok(Math.abs(outer.r + outer.w / 2 - 146) < 0.05);
  }
  const svg = figureSvg({
    fard: [true, true, true, true, true],
    sunnah: [true, true, true, true, true],
    nafl: [false, false, false, false, false],
    voluntary: [true, false]
  });
  assert.match(svg, /pf-disc/);
  assert.match(svg, /fill-rule="evenodd"/);
  const paths = [...svg.matchAll(/\sd="([^"]*)"/g)].map(m => m[1]);
  assert.ok(paths.length > 3);
  for (const d of paths) assert.doesNotMatch(d, /[QA]/);
  assert.doesNotMatch(svg, /<canvas|mountCrispStar/);
  assert.doesNotMatch(svg, /stroke-linecap="round"/);
  const band = starBandPath(four.bands.fard.r, 0, 5, four.bands.fard.w);
  const nums = [...band.matchAll(/-?\d+\.?\d*/g)].map(Number);
  let tip = 0;
  for (let i = 0; i < nums.length; i += 2) tip = Math.max(tip, Math.hypot(nums[i] - CENTER, nums[i + 1] - CENTER));
  assert.ok(tip > four.bands.fard.r + four.bands.fard.w * 0.4, 'the point stays sharp');
});

test('v5.6.0 the original plate weights stay, and each star layer is that prayer colour', () => {
  assert.doesNotMatch(css, /\.si-tick \{[^}]*vector-effect/);
  assert.doesNotMatch(css, /\.si-tick-minor \{[^}]*vector-effect/);
  assert.doesNotMatch(css, /\.av-d-limb path \{[^}]*vector-effect/);
  assert.doesNotMatch(css, /\.si-grid \{[^}]*vector-effect/);
  assert.doesNotMatch(css, /non-scaling-stroke/);
  assert.match(app, /const floor = 1 \/ devicePerUnit;/);
  assert.match(app, /Math\.max\(base, floor\)/);
  assert.doesNotMatch(app, /base \* 2\.5/);
  assert.match(app, /const factor = Math\.max\(unit, 7 \/ 4\.6\);/);
  assert.doesNotMatch(app, /Math\.min\(1\.4/);
  assert.match(css, /\.pf\.pf-v307 \.pf-seg\.fard \{[^}]*fill: var\(--ring-fard\)/);
  assert.match(css, /\.pf\.pf-v307 \.pf-seg\.sunnah \{[^}]*fill: var\(--ring-sunnah\)/);
  assert.match(css, /\.pf\.pf-v307 \.pf-seg\.nafl \{[^}]*fill: var\(--ring-nafl\)/);
  assert.match(css, /\.pf\.pf-v307 \.pf-seg\.voluntary \{[^}]*fill: var\(--ring-vol\)/);
  assert.doesNotMatch(css, /\.pf\.pf-v307 \.pf-seg\.voluntary \{[^}]*url\(#hillahStripes\)/);
  assert.doesNotMatch(css, /\.pf\.pf-v307 \.pf-track\.voluntary \{[^}]*opacity/);
  assert.match(css, /\.pf\.pf-v307 \.pf-seg\.seasonal \{[^}]*fill: var\(--ring-seasonal\)/);
  assert.doesNotMatch(css, /--ring-nafl-track: rgba\(20,20,20/);
});
