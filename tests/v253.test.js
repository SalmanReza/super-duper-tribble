import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_VERSION } from '../src/branding.js';
import { verseSeconds, VERSE_SECONDS_DEFAULT, rewardSeconds } from '../src/recognition.js';
import { AV } from '../src/astrolabe-view.js';
import { readText } from './helpers/read-text.js';

const app = readText('../src/app.js', import.meta.url);
const html = readText('../index.html', import.meta.url);

test('[changed in v3.0.8 item 7] v3.0.8 version, verse timer, hour band and voluntary begin reminders', () => {
  assert.equal(APP_VERSION, '5.6.0'); // [changed in v3.0.8 item 7] // [changed in v4.0.0] // [changed in v4.1.0]
  assert.equal(VERSE_SECONDS_DEFAULT, 12);
  assert.equal(verseSeconds({}), 12);
  assert.equal(verseSeconds({ verse: 20 }), 20);
  assert.equal(verseSeconds({ verse: 0 }), 12);
  assert.equal(rewardSeconds({ voluntary: 8 }), 8);
  // Hour numerals (ring − 10) stay outside the clipped tympan, even where a curve is allowed to 1.18×.
  assert.ok(AV.plateR * 1.18 < AV.ring - 10, `plate ${AV.plateR} overlaps hour numerals at ${AV.ring - 10}`);
  assert.ok(AV.ring + 8 < AV.limb - 6, 'hour band stays inside the degree limb');
  assert.match(app, /PRE_BEGIN_KEYS = \[[^\]]*duha/);
  assert.match(app, /Remaining in this prohibited time/);
  assert.match(app, /function recordedRakahTotal/);
  assert.match(app, /id="fardVerseCard"|fardVerseCard/);
  assert.doesNotMatch(html, /id="verseSeconds"/); // INTENDED v3.0.10 item 4: the 23:1 verse timer control is removed; the reward toggle stays
  assert.match(html, /id="showRewardText"/);
  assert.match(html, /id="prayerView"/);
  assert.match(app, /includeFard: true/);
});
