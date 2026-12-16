/* Today's progress figure (v1.3.1): concentric circles, inside to outside,
   in the order of the colours the Prophet ﷺ is reported to have loved:
     1. Fard        — WHITE centre: a thin 5-segment ring that becomes a solid
                      white disc after the fifth Fard (ivory + neutral outline
                      on light themes).
     2. Sunnah      — GREEN ring (Sunnah mu’akkadah tied to the Fard).
     3. Nafl        — BLACK ring (Nafl tied to the Fard; faint light edge on
                      dark themes).
     4. Voluntary   — RED-AND-BLACK STRIPED ring (the striped Yemeni Hillah),
                      standalone voluntary prayers. Never solid red.
     5. Seasonal    — SAFFRON ring, outermost, only on days that have
                      date-specific prayers (Tarawih, Eid prayer). The whole
                      figure is scaled so its diameter stays the same.
   Every ring fills clockwise from 12 o'clock, one segment per item in
   prayer-time order, so an angle always means the same prayer. Unfinished
   segments are faded tracks; a ring closes (one solid circle) only when all
   of its segments are done. Pure helpers, no DOM, so the rules are testable.
   v4.6.5: each layer is a five-pointed star, nested the way the rings were nested.
   A tip points at 12 o'clock. Segments still run clockwise from there, one per
   item, from one point of the star to the next. A finished layer is one closed star.
   v5.5.5: the four layers (five when a date-specific prayer is present) are
   similar stars that share an edge. There is no radial gap and no round join.
   The centre of a finished Fard star is the same blue as the Fard band.
   v5.6.0: the painted colour of each layer is that prayer's colour
   (blue Fard, green Sunnah, yellow Nafl, solid red Voluntary, saffron seasonal). */

const STAR_RATIO = 0.62;
const STAR_OUTER = 146;
const STAR_HOLE = 38;

/** Ten vertices of a five-pointed star: a tip at 12 o'clock, then clockwise. */
export function starVertices(r, ratio = STAR_RATIO) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const theta = i * 36 * Math.PI / 180;
    const rad = i % 2 === 0 ? r : r * ratio;
    pts.push([CENTER + rad * Math.sin(theta), CENTER - rad * Math.cos(theta)]);
  }
  return pts;
}

const vsub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
const vmul = (a, s) => [a[0] * s, a[1] * s];
const vlen = a => Math.hypot(a[0], a[1]) || 1;
const vunit = a => vmul(a, 1 / vlen(a));

function lineHit(p, d, q, e) {
  const det = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(det) < 1e-8) return null;
  const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / det;
  return vadd(p, vmul(d, t));
}

function edgeGeom(a, b) {
  const d = vunit(vsub(b, a));
  return { d, n: [-d[1], d[0]] };
}

/** Where the stroke is cut: the line through the middle of a sharp point. */
function pointCut(prev, curr, next, edge, half) {
  const bis = vunit(vadd(vunit(vsub(prev, curr)), vunit(vsub(next, curr))));
  const left = lineHit(curr, bis, vadd(curr, vmul(edge.n, half)), edge.d);
  const right = lineHit(curr, bis, vadd(curr, vmul(edge.n, -half)), edge.d);
  return { left: left || vadd(curr, vmul(edge.n, half)), right: right || vadd(curr, vmul(edge.n, -half)) };
}

function joinAt(e0, e1, vertex, half) {
  const l0 = vadd(vertex, vmul(e0.n, half));
  const l1 = vadd(vertex, vmul(e1.n, half));
  const r0 = vadd(vertex, vmul(e0.n, -half));
  const r1 = vadd(vertex, vmul(e1.n, -half));
  return {
    left: lineHit(l0, e0.d, l1, e1.d) || l1,
    right: lineHit(r0, e0.d, r1, e1.d) || r1
  };
}

function bandPath(seq, edges, start, end, half) {
  const left = [start.left];
  const right = [start.right];
  for (let i = 0; i < edges.length - 1; i++) {
    const join = joinAt(edges[i], edges[i + 1], seq[i + 1], half);
    left.push(join.left);
    right.push(join.right);
  }
  left.push(end.left);
  right.push(end.right);
  const poly = left.concat(right.reverse());
  return `M${poly.map(p => `${r3(p[0])} ${r3(p[1])}`).join('L')}Z`;
}

function starPerimeter(pts) {
  const edges = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    edges.push({ a, b, len, start: total });
    total += len;
  }
  return { edges, total };
}

function pointAlong(per, dist) {
  const d = ((dist % per.total) + per.total) % per.total;
  for (const edge of per.edges) {
    if (d <= edge.start + edge.len + 1e-6) {
      const t = edge.len === 0 ? 0 : Math.min(1, Math.max(0, (d - edge.start) / edge.len));
      return [edge.a[0] + (edge.b[0] - edge.a[0]) * t, edge.a[1] + (edge.b[1] - edge.a[1]) * t];
    }
  }
  return per.edges[0].a;
}

function polyPath(pts) {
  return `M${pts.map(p => `${r3(p[0])} ${r3(p[1])}`).join('L')}Z`;
}

/** Closed outline of a five-point star of tip radius r. */
function starLoop(r) {
  if (!(r > 0.05)) return '';
  return polyPath(starVertices(r));
}

/** Points along a star from fraction t0 to t1, forward, including every vertex in between. */
function starWalk(r, t0, t1) {
  const pts = starVertices(r);
  const per = starPerimeter(pts);
  const n = pts.length;
  const d0 = Math.max(0, t0) * per.total;
  const d1 = Math.min(1, t1) * per.total;
  const seq = [pointAlong(per, d0)];
  for (let i = 0; i < n; i++) {
    const where = per.edges[i].start;
    if (where > d0 + 1e-4 && where < d1 - 1e-4) seq.push(pts[i]);
  }
  const endAt = d1 >= per.total - 1e-6 ? per.total - 1e-8 : d1;
  const end = pointAlong(per, endAt);
  const last = seq[seq.length - 1];
  if (Math.hypot(end[0] - last[0], end[1] - last[1]) > 1e-3) seq.push(end);
  return seq;
}

/** One prayer: the region between two similar stars, from fraction index/count to the next.
    The outer tip is width/2 past the centreline, so the point stays pointed and the next prayer meets it. */
export function starBandPath(r, index, count, width) {
  const countSafe = Math.max(1, count);
  const t0 = index / countSafe;
  const t1 = (index + 1) / countSafe;
  const outer = starWalk(r + width / 2, t0, t1);
  const innerR = r - width / 2;
  const inner = innerR > 0.05 ? starWalk(innerR, t0, t1) : [[CENTER, CENTER]];
  return polyPath(outer.concat(inner.slice().reverse()));
}

function offsetLoops(r, width) {
  const pts = starVertices(r);
  const n = pts.length;
  const half = width / 2;
  const edges = pts.map((p, i) => edgeGeom(p, pts[(i + 1) % n]));
  const left = [];
  const right = [];
  for (let i = 0; i < n; i++) {
    const join = joinAt(edges[(i + n - 1) % n], edges[i], pts[i], half);
    left.push(join.left);
    right.push(join.right);
  }
  return { left, right };
}

/** A short curve at each corner, so the stroke has no sharp join to alias. */
function filletPolyline(pts, { closed = false, frac = 0.32 } = {}) {
  const n = pts.length;
  if (n < 2) return '';
  const at = i => pts[(i % n + n) % n];
  const corner = (prev, curr, next) => {
    const vin = vsub(curr, prev);
    const vout = vsub(next, curr);
    const lenIn = vlen(vin);
    const lenOut = vlen(vout);
    const trim = Math.min(lenIn, lenOut) * frac;
    if (!(trim > 0.4)) return null;
    const d0 = vunit(vin);
    const d1 = vunit(vout);
    return { p: curr, a: vadd(curr, vmul(d0, -trim)), b: vadd(curr, vmul(d1, trim)) };
  };
  const xy = p => `${r3(p[0])} ${r3(p[1])}`;
  if (!closed) {
    let d = `M${xy(pts[0])}`;
    for (let i = 1; i < n - 1; i++) {
      const c = corner(pts[i - 1], pts[i], pts[i + 1]);
      if (!c) d += `L${xy(pts[i])}`;
      else d += `L${xy(c.a)}Q${xy(c.p)} ${xy(c.b)}`;
    }
    d += `L${xy(pts[n - 1])}`;
    return d;
  }
  const cuts = [];
  for (let i = 0; i < n; i++) cuts.push(corner(at(i - 1), pts[i], at(i + 1)));
  const first = cuts[0];
  if (!first) return `M${pts.map(xy).join('L')}Z`;
  let d = `M${xy(first.b)}`;
  for (let i = 1; i <= n; i++) {
    const c = cuts[i % n];
    if (!c) d += `L${xy(pts[i % n])}`;
    else d += `L${xy(c.a)}Q${xy(c.p)} ${xy(c.b)}`;
  }
  return d + 'Z';
}

/** Centerline of one segment, for a smooth stroked band with round joins. */
export function starCenterPath(r, index, count) {
  const pts = starVertices(r);
  const n = pts.length;
  const at = i => pts[((i % n) + n) % n];
  if (count === 5) {
    const i0 = index * 2;
    return filletPolyline([at(i0), at(i0 + 1), at(i0 + 2)]);
  }
  const [t0, t1] = [index / count, (index + 1) / count];
  const per = starPerimeter(pts);
  const seq = [pointAlong(per, t0 * per.total)];
  for (const edge of per.edges) {
    const atEnd = edge.start + edge.len;
    if (atEnd > t0 * per.total + 0.05 && atEnd < t1 * per.total - 0.05) seq.push(edge.b);
  }
  seq.push(pointAlong(per, t1 * per.total));
  return filletPolyline(seq);
}

/** Closed centerline of the whole star, for a finished layer. */
export function starClosedCenter(r) {
  return filletPolyline(starVertices(r), { closed: true });
}

/** Sharp closed band of one width. Two similar stars, filled with the even-odd rule. No gap. */
export function starClosedBand(r, width) {
  return starLoop(r + width / 2) + starLoop(Math.max(0, r - width / 2));
}

/** Perimeter fractions for item `index` of `count`. Five items land on the five points. */
export function starSegmentSpan(index, count) {
  const step = 1 / count;
  return [index * step, (index + 1) * step];
}

export const LAYER_COLORS = Object.freeze({
  fard: '#F7F4EC',
  fardOutline: '#BDB6A6',
  sunnah: '#1E8E5A',
  nafl: '#141414',
  hillahRed: '#B3122E',
  hillahDark: '#141414',
  seasonal: '#E8A33D'
});

export const LAYER_ORDER = Object.freeze(['fard', 'sunnah', 'nafl', 'voluntary', 'seasonal']);

/** Similar stars, one per layer, sharing an edge. Every layer has the same width.
    The outer tip stays on STAR_OUTER whether four layers are drawn or five. */
export function starPaint(hasSeasonal = false) {
  const layers = hasSeasonal ? LAYER_ORDER : LAYER_ORDER.slice(0, 4);
  const w = (STAR_OUTER - STAR_HOLE) / layers.length;
  const bands = {};
  layers.forEach((name, i) => {
    const inner = STAR_HOLE + i * w;
    const outer = STAR_HOLE + (i + 1) * w;
    bands[name] = { r: (inner + outer) / 2, w, inner, outer };
  });
  return { layers, fit: 1, bands };
}

export const VIEWBOX = 300;
export const CENTER = 150;
/** Outer edge of the outermost ring; constant whether 4 or 5 rings are drawn. */
export const OUTER_EDGE = 137;

// Base proportions (300 viewBox) from the approved mock-up: radii 72/89/108/129,
// even ~6–7 unit gaps, strokes 10–16. The saffron ring sits one gap further out.
const BASE_RINGS = Object.freeze({
  fard: { r: 72, w: 10 },
  sunnah: { r: 89, w: 12 },
  nafl: { r: 108, w: 12 },
  voluntary: { r: 129, w: 16 },
  seasonal: { r: 151, w: 12 }
});
const BASE_DISC = 77;     // solid white Fard disc radius (outer edge of the Fard ring)
const BASE_TEXT = 42;     // 23:1 verse font size inside the disc
const SEGMENT_GAP = 7;    // visible gap between segments, in viewBox units

/** Ring geometry. With a seasonal ring every radius/stroke is scaled so the
 *  outer edge stays at OUTER_EDGE. */
export function figureLayout(hasSeasonal = false) {
  const layers = hasSeasonal ? LAYER_ORDER : LAYER_ORDER.slice(0, 4);
  const outer = layers[layers.length - 1];
  const rawEdge = BASE_RINGS[outer].r + BASE_RINGS[outer].w / 2;
  const scale = OUTER_EDGE / rawEdge;
  const rings = {};
  for (const layer of layers) rings[layer] = { r: BASE_RINGS[layer].r * scale, w: BASE_RINGS[layer].w * scale };
  return { layers, scale, rings, discRadius: BASE_DISC * scale, textSize: BASE_TEXT * scale };
}

/** Clear space between two neighbouring rings (inner edge of the outer minus
 *  outer edge of the inner), in viewBox units. */
export function ringGaps(layout = figureLayout(false)) {
  const gaps = [];
  for (let i = 1; i < layout.layers.length; i++) {
    const inner = layout.rings[layout.layers[i - 1]];
    const outer = layout.rings[layout.layers[i]];
    gaps.push((outer.r - outer.w / 2) - (inner.r + inner.w / 2));
  }
  return gaps;
}

/**
 * (Before v3.0.7; kept for compatibility, no longer used by figureSvg.)
 * Segments for one ring, using pathLength 100 and round caps. The dash length
 * leaves room for both round caps plus a visible gap, so a ring can never look
 * closed before its last item (the v1.2.x early-closing artefact). When every
 * item is done the ring is drawn as one closed circle instead (no seams).
 */
export function arcSegments(flags, r, w, gap = SEGMENT_GAP) {
  const list = Array.isArray(flags) ? flags.map(Boolean) : [];
  const count = list.length;
  const done = list.filter(Boolean).length;
  const complete = count > 0 && done === count;
  const circumference = 2 * Math.PI * r;
  if (!count) return { count, done, complete: false, gapUnits: 0, segments: [] };
  const step = 100 / count;
  const capUnits = (w / 2) / circumference * 100;
  const gapUnits = Math.min(step * 0.6, 2 * capUnits + gap / circumference * 100);
  const length = Math.max(0.01, step - gapUnits);
  const segments = list.map((isDone, index) => ({
    index,
    done: isDone,
    length,
    dasharray: `${length.toFixed(3)} ${(100 - length).toFixed(3)}`,
    // Negative offset moves the dash clockwise; start just after 12 o'clock.
    dashoffset: (-(index * step + gapUnits / 2)).toFixed(3)
  }));
  return { count, done, complete, gapUnits, capUnits, segments };
}

const asLayer = value => ({ done: Math.max(0, Math.floor(Number(value?.done) || 0)), total: Math.max(0, Math.floor(Number(value?.total) || 0)) });

/**
 * Good Job = all five Fard. Great Job / Alhamdulillah = every layer present
 * that day is complete. Sunnah/Nafl layers always exist; the striped voluntary
 * ring needs at least one event (no location = no reward); the saffron ring
 * only counts on days that have date-specific prayers.
 */
export function progressSummary({ fard, sunnah, nafl, voluntary, seasonal } = {}) {
  const L = { fard: asLayer(fard), sunnah: asLayer(sunnah), nafl: asLayer(nafl), voluntary: asLayer(voluntary), seasonal: asLayer(seasonal) };
  const complete = {};
  for (const key of LAYER_ORDER) complete[key] = L[key].total > 0 && L[key].done >= L[key].total;
  const hasSeasonal = L.seasonal.total > 0;
  const fardDisc = L.fard.total === 5 && complete.fard;
  const reward = fardDisc && complete.sunnah && complete.nafl && complete.voluntary && (!hasSeasonal || complete.seasonal);
  return { layers: L, complete, hasSeasonal, fardDisc, good: fardDisc, great: reward, reward };
}

export const REWARD_TEXT = 'قَدْ أَفْلَحَ الْمُؤْمِنُونَ';

/* v3.0.7 F: ring widths in the 300 viewBox (radii unchanged), fixed angular gap between segments. */
export const RING_STROKES = Object.freeze({ fard: 11, sunnah: 11, nafl: 11, voluntary: 13, seasonal: 11 });
export const RING_GAP_DEG = 9;
const ringPoint = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [CENTER + r * Math.cos(a), CENTER + r * Math.sin(a)]; };
const r3 = n => Number(n.toFixed(3));
/** v3.0.7 F: an exact clockwise SVG arc from a0 to a1 degrees (0 = 12 o'clock) on radius r. */
export function ringArc(r, a0, a1) {
  const [x0, y0] = ringPoint(r, a0), [x1, y1] = ringPoint(r, a1);
  return `M${r3(x0)} ${r3(y0)}A${r3(r)} ${r3(r)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${r3(x1)} ${r3(y1)}`;
}
/** v3.0.7 F: segment angles for a ring of `count` items, each followed by the same 9° gap, starting just after 12 o'clock. */
export function ringSegmentAngles(count, gapDeg = RING_GAP_DEG) {
  if (!(count > 0)) return [];
  const step = 360 / count;
  return Array.from({ length: count }, (_, i) => ({ index: i, a0: i * step + gapDeg / 2, a1: (i + 1) * step - gapDeg / 2 }));
}

/**
 * Build the SVG markup for the figure.
 * v3.0.7 F (approved mock-up): every segment is an exact arc path with square (butt) ends and a fixed 9° gap; a ring
 * whose items are all done is one plain circle; no glow, no shadow, no sweep or close animation. Colours come from CSS
 * (white/ivory Fard on dark themes, blue Fard on light themes; the solid disc after the fifth Fard follows the same).
 * The `sweep`, `closing` and `rewardFade` options are accepted for compatibility and no longer animate anything.
 * @param {object} flagsByLayer {fard:boolean[], sunnah:[], nafl:[], voluntary:[], seasonal:[]}
 * @param {object} options {mini, showVerse}
 */
export function figureSvg(flagsByLayer = {}, options = {}) {
  const { mini = false, showVerse = true } = options;
  const flags = key => (Array.isArray(flagsByLayer[key]) ? flagsByLayer[key] : []);
  const hasSeasonal = flags('seasonal').length > 0;
  const layout = figureLayout(hasSeasonal);
  const count = key => ({ done: flags(key).filter(Boolean).length, total: flags(key).length });
  const summary = progressSummary({ fard: count('fard'), sunnah: count('sunnah'), nafl: count('nafl'), voluntary: count('voluntary'), seasonal: count('seasonal') });
  const c = CENTER;
  const f = n => Number(n.toFixed(2));
  const paint = starPaint(hasSeasonal);
  const parts = [];
  /* Similar filled stars. A later layer is drawn a hair inside the previous
     outer edge so anti-aliasing cannot open a gutter. The outermost tip is
     the true tip. No round join, no canvas. */
  const piece = (cls, d) => `<path class="${cls}" d="${d}" fill-rule="evenodd"/>`;
  const SEAM = 1.25;
  for (let li = 0; li < paint.layers.length; li++) {
    const layer = paint.layers[li];
    const band = paint.bands[layer];
    const inner = li === 0 ? band.inner : Math.max(0, band.inner - SEAM);
    const outer = band.outer;
    const rDrawn = (inner + outer) / 2;
    const w = outer - inner;
    if (layer === 'fard' && summary.fardDisc) {
      parts.push(`<path class="pf-disc" d="${starLoop(band.inner + SEAM)}"/>`);
      parts.push(`<g class="pf-ring ${layer} closed" data-layer="${layer}">${piece(`pf-seg ${layer} done`, starClosedBand(rDrawn, w))}</g>`);
      continue;
    }
    const list = flags(layer).map(Boolean);
    if (!list.length) { parts.push(piece(`pf-track ${layer}`, starClosedBand(rDrawn, w))); continue; }
    if (list.every(Boolean)) {
      parts.push(`<g class="pf-ring ${layer} closed" data-layer="${layer}">${piece(`pf-seg ${layer} done`, starClosedBand(rDrawn, w))}</g>`);
      continue;
    }
    const done = list.filter(Boolean).length;
    const bits = list.map((isDone, index) => piece(
      isDone ? `pf-seg ${layer} done` : `pf-track ${layer}`,
      starBandPath(rDrawn, index, list.length, w)
    )).join('');
    parts.push(`<g class="pf-ring ${layer}" data-layer="${layer}" data-done="${done}" data-total="${list.length}">${bits}</g>`);
  }
  if (!mini && summary.fardDisc && showVerse) {
    const rewardSize = Math.min(layout.textSize, 16.5 * layout.scale);
    parts.push(`<text class="pf-reward" x="${c}" y="${c}" fill="#1E8E5A" font-size="${f(rewardSize)}" text-anchor="middle" dominant-baseline="central" xml:lang="ar" direction="rtl">${REWARD_TEXT}</text>`);
  }
  const cls = `pf pf-v307${mini ? ' pf-mini' : ''}${summary.fardDisc ? ' fard-disc' : ''}${summary.fardDisc && showVerse ? ' rewarded' : ''}${hasSeasonal ? ' has-seasonal' : ''}`;
  return `<svg class="${cls}" viewBox="0 0 ${VIEWBOX} ${VIEWBOX}" aria-hidden="true" focusable="false" shape-rendering="geometricPrecision">${parts.join('')}</svg>`;
}

/** v3.0.7 F: the figure is rebuilt only when the day or a ring's ticks change (or the verse/seasonal state does). */
export function figureKey(day, flagsByLayer = {}, options = {}) {
  const bits = LAYER_ORDER.map(layer => (Array.isArray(flagsByLayer[layer]) ? flagsByLayer[layer].map(v => (v ? 1 : 0)).join('') : '-'));
  return `${day}|${bits.join('/')}|${options.showVerse ? 1 : 0}`;
}

/** Which segments just turned on / which rings just closed between two renders. */
export function figureChanges(before = {}, after = {}) {
  const sweep = new Set();
  const closing = new Set();
  for (const layer of LAYER_ORDER) {
    const a = Array.isArray(before[layer]) ? before[layer] : [];
    const b = Array.isArray(after[layer]) ? after[layer] : [];
    b.forEach((done, index) => { if (done && !a[index]) sweep.add(`${layer}:${index}`); });
    const wasComplete = a.length > 0 && a.length === b.length && a.every(Boolean);
    if (b.length && b.every(Boolean) && !wasComplete) closing.add(layer);
  }
  return { sweep, closing };
}
