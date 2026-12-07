/**
 * @file     js/editor/widgets/compass-needle.js
 * @layer    Editor widget (REAL watch widget: written into the .bin)
 * @summary  Widget type "compassneedle": a live compass made of a static ring (ticks, N E S W or 8 letters) plus ONE rotating needle that the watch itself turns.
 *           The ring is flattened into the background on a blank face ("static art costs almost nothing") or written as a small picture on a loaded face.
 *
 * WATCH WIDGET USED (measured on the user's watch from the Hand probe, Nov 2 2026, docs/UNKNOWNS.md)
 *   type 1 (clock hand) sub 10 = needle that always points AT NORTH (angle = 360 - heading); sub 9 = pointer at the HEADING (angle = heading, north up ring).
 *   Hand sprites are flag-4 PA sprites made by our own encoder (js/dfu/hand-codec.js, max 31 px wide). Widget entry: x,y = top-left of the upright needle,
 *   px,py = rotation centre = ring centre, a = needle sprite, b = 0. The ring is a type 6 sub 0 picture (two identical frames) when not baked into the background.
 * API      HT37.compassNeedleWidget = { defaults, sizeOf, build, drawRing, paintNeedle, cardIcon }
 */
(function () {
  window.HT37 = window.HT37 || {};
  const defaults = { mode: 'north', ring: 'degrees', size: 170, bake: 'flat', font: 'system', fontCustom: '', bold: true, ringColor: '#8aa0b8', letterColor: '#e6edf3', northColor: '#ff5252', eastColor: '#e6edf3', southColor: '#e6edf3', westColor: '#e6edf3',
    needleColor: '#ff3b3b', tailColor: '#d0d7de', hubColor: '#ffffff', needleLen: 66, tailLen: 40, needleWidth: 16, tailWidth: 16, hub: true };
  const full = (o) => Object.assign({}, defaults, o || {});
  const famOf = (o) => (o.fontCustom && o.fontCustom.trim()) || o.font;
  const RING_MAX = 240; // vendor icon sprites (type 6, the format used when the ring is its own picture) top out at 241x244 px across the whole library (Nov 2 2026 audit); kept under that
  const clampSize = (o) => Object.assign({}, o, { size: Math.min(o.size, RING_MAX) });
const sizeOf = (w) => { const o = clampSize(full(w && w.opts)); return { w: o.size, h: o.size }; };
  const NEEDLE_MAX_TOTAL = 248; // tallest hand sprite ever seen across 995 vendor hands (Nov 2 2026) - hard cap so the tool can never build taller than the watch has shown
  const needleDims = (o) => {
    let len = Math.max(0, Math.round(o.needleLen)), tail = Math.max(0, Math.round(o.tailLen));
    if (len + tail > NEEDLE_MAX_TOTAL) { const scale = NEEDLE_MAX_TOTAL / (len + tail); len = Math.max(0, Math.floor(len * scale)); tail = Math.max(0, NEEDLE_MAX_TOTAL - len); }
    const nw = Math.max(2, Math.min(30, o.needleWidth)), tw = Math.max(2, Math.min(30, o.tailWidth == null ? o.needleWidth : o.tailWidth)), w = Math.max(nw, tw, 4);
    if (len + tail < 4) len = 4 - tail;
    return { w, nw, tw, len, tail, h: len + tail };
  };

  /** Static ring centred on (cx, cy) in canvas g. */
  function drawRing(g, o, cx, cy) {
    if (o.ring === 'none') return;
    const R = o.size / 2 - 2, rad = Math.PI / 180;
    g.save(); g.translate(cx, cy);
    g.strokeStyle = o.ringColor; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke();
    const tick = (deg, len, wd) => { g.save(); g.rotate(deg * rad); g.lineWidth = wd; g.strokeStyle = o.ringColor; g.beginPath(); g.moveTo(0, -R + 1); g.lineTo(0, -R + 1 + len); g.stroke(); g.restore(); };
    const fam = famOf(o); if (fam !== 'system') HT37.fonts.load(fam);
    const letters = (names, step, radius, size) => {
      g.font = HT37.fonts.css(fam, o.bold ? 700 : 400, size); g.textAlign = 'center'; g.textBaseline = 'middle';
      names.forEach((n, i) => { const a = i * step * rad; g.fillStyle = { N: o.northColor, E: o.eastColor, S: o.southColor, W: o.westColor }[n] || o.letterColor; g.fillText(n, Math.sin(a) * radius, -Math.cos(a) * radius); });
    };
    if (o.ring === 'degrees') { for (let d = 0; d < 360; d += 10) tick(d, d % 90 === 0 ? 12 : d % 30 === 0 ? 9 : 5, d % 90 === 0 ? 2.5 : 1.5); letters(['N', 'E', 'S', 'W'], 90, R * 0.70, Math.max(12, R * 0.22)); }
    else if (o.ring === 'cardinal') { [0, 90, 180, 270].forEach((d) => tick(d, 12, 3)); letters(['N', 'E', 'S', 'W'], 90, R * 0.72, Math.max(14, R * 0.28)); }
    else if (o.ring === 'eight') { [0, 45, 90, 135, 180, 225, 270, 315].forEach((d) => tick(d, d % 90 === 0 ? 12 : 7, d % 90 === 0 ? 3 : 1.5)); letters(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], 45, R * 0.70, Math.max(10, R * 0.19)); }
    else { for (let d = 0; d < 360; d += 15) tick(d, d % 90 === 0 ? 12 : 6, d % 90 === 0 ? 3 : 1.5); } // 'ticks'
    g.restore();
  }

  /** The upright needle in a w x h canvas, pivot at row len. north half = needleColor, south half = tailColor. */
  function paintNeedle(g, o, d, ox, oy) {
    g.save(); g.translate(ox, oy);
    g.fillStyle = o.needleColor; g.beginPath(); g.moveTo(d.w / 2, 0); g.lineTo(d.w / 2 + d.nw / 2, d.len); g.lineTo(d.w / 2 - d.nw / 2, d.len); g.closePath(); g.fill();
    if (d.tail > 0) { g.fillStyle = o.tailColor; g.beginPath(); g.moveTo(d.w / 2 - d.tw / 2, d.len); g.lineTo(d.w / 2 + d.tw / 2, d.len); g.lineTo(d.w / 2, d.len + d.tail); g.closePath(); g.fill(); }
    if (o.hub) { g.fillStyle = o.hubColor; g.beginPath(); g.arc(d.w / 2, d.len, Math.max(2.5, Math.min(d.w / 2, 6)), 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  /** (ox, oy) = top-left of the ring box on the 360x360 screen. ctx.loaded = building onto a loaded face (no background to draw the ring into). */
  function build(opts, add, ox, oy, ctx) {
    const o = clampSize(full(opts)), H = HT37.diagFace.helpers, d = needleDims(o), cx = Math.round(ox + o.size / 2), cy = Math.round(oy + o.size / 2), widgets = [];
    const sprite = o.ring !== 'none' && !(o.bake === 'flat' && !(ctx && ctx.loaded));
    let drawStatic = null;
    if (o.ring !== 'none') {
      if (sprite) {
        const c = H.cv(o.size, o.size); drawRing(c.getContext('2d'), o, o.size / 2, o.size / 2);
        const rgba = H.pixels(c), id = add({ w: o.size, h: o.size, alpha: true, rgba }); add({ w: o.size, h: o.size, alpha: true, rgba }); // 6/0 shows frame a or a+1 (link state): both identical
        widgets.push({ type: 6, sub: 0, x: Math.round(ox), y: Math.round(oy), a: id });
      } else drawStatic = (g) => drawRing(g, o, cx, cy);
    }
    const c = H.cv(d.w, d.h); paintNeedle(c.getContext('2d'), o, d, 0, 0);
    const rgba = H.pixels(c), nid = add({ w: d.w, h: d.h, alpha: true, flag: 4, pa: window.encodePAHand(rgba, d.w, d.h, true), rgba });
    widgets.push({ type: 1, sub: o.mode === 'heading' ? 9 : 10, x: cx - Math.floor(d.w / 2), y: cy - d.len, px: cx, py: cy, a: nid, b: 0 });
    return { widgets, fonts: [], size: { w: o.size, h: o.size }, drawStatic };
  }

  function draw(c, w) {
    const o = clampSize(full(w.opts)), s = w.scale || 1, d = needleDims(o), hd = (typeof sensors !== 'undefined' && sensors.heading) || 0;
    c.save(); c.scale(1 / s, 1 / s);
    drawRing(c, o, 0, 0);
    c.rotate((o.mode === 'heading' ? hd : -hd) * Math.PI / 180); paintNeedle(c, o, d, -d.w / 2, -d.len);
    c.restore();
  }

  function cardIcon() {
    try { const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#0f172a'; g.fillRect(0, 0, 40, 40); const o = Object.assign(full(), { size: 36, ring: 'cardinal' });
      g.font = '700 9px Arial'; drawRing(g, o, 20, 20); const d = { w: 6, nw: 6, tw: 6, len: 11, tail: 4, h: 15 }; g.save(); g.translate(20, 20); g.rotate(0.5); paintNeedle(g, Object.assign(o, { hub: false }), d, -3, -11); g.restore();
      return '<img alt="" width="22" height="22" style="image-rendering:auto" src="' + c.toDataURL() + '">'; } catch (e) { return '🧭'; }
  }

  HT37.compassNeedleWidget = { defaults, sizeOf, build, drawRing, paintNeedle, cardIcon };

  HT37.widgets.register({
    type: 'compassneedle', icon: cardIcon(), label: 'Compass Needle', desc: 'Ring + needle the watch turns (real watch widget)', cardSpan: 1,
    quickAdd: { label: '🧭 Compass Needle (real watch widget)', order: 11 },
    fw: { id: '0x10', label: 'Compass Sensor' },
    size: { w: 170, h: 170 }, sizeOf, hw: { build, sizeOf },
    defaults: { pos: { x: 180, y: 180 }, name: '🧭 Compass Needle', color: '#ff3b3b', accent: '#ffffff', text: '', fwId: '0x10', opts: Object.assign({}, defaults) },
    controls: [
      { key: 'mode', label: 'Needle shows', type: 'select', options: [['north', 'Real north (needle points at north, sub 10)'], ['heading', 'The way I face (pointer at my heading, sub 9)']] },
      { key: 'ring', label: 'Ring', type: 'select', options: [['degrees', 'Degree ticks + N E S W'], ['cardinal', 'N E S W only'], ['eight', '8 directions (N NE E ...)'], ['ticks', 'Ticks only'], ['none', 'No ring (needle only)']] },
      { key: 'size', label: 'Ring size (px, capped at 240 - the largest icon any vendor face uses)', type: 'range', min: 40, max: 240, step: 2 },
      { key: 'needleLen', label: 'North needle length (px)', type: 'range', min: 0, max: 180, step: 1 },
      { key: 'needleWidth', label: 'North needle width (px, max 30)', type: 'range', min: 2, max: 30, step: 1 },
      { key: 'tailWidth', label: 'South needle width (px, max 30)', type: 'range', min: 2, max: 30, step: 1 },
      { key: 'tailLen', label: 'South needle length (px)', type: 'range', min: 0, max: 180, step: 1 },
      { key: 'hub', label: 'Center dot', type: 'checkbox' },
      { key: 'bake', label: 'Ring storage', type: 'select', options: [['flat', 'Flatten into background (blank faces; smallest)'], ['own', 'Always as its own picture']] },
      { key: 'font', label: 'Letter font', type: 'select', options: HT37.fonts.LIST, previewFonts: true },
      { key: 'fontCustom', label: 'Any Google font', type: 'text', placeholder: 'type a font name' },
      { key: 'bold', label: 'Bold letters', type: 'checkbox' },
      { key: 'ringColor', label: 'Ring and ticks', type: 'color' },
      { key: 'northColor', label: 'N letter', type: 'color' },
      { key: 'eastColor', label: 'E letter', type: 'color' },
      { key: 'southColor', label: 'S letter', type: 'color' },
      { key: 'westColor', label: 'W letter', type: 'color' },
      { key: 'letterColor', label: 'Other letters (NE SE SW NW)', type: 'color' },
      { key: 'needleColor', label: 'Needle (north half)', type: 'color' },
      { key: 'tailColor', label: 'Tail (south half)', type: 'color' },
      { key: 'hubColor', label: 'Center dot color', type: 'color' }
    ],
    note: 'Real watch widget: the watch itself turns the needle from its compass (measured Nov 2 2026). The ring is static art. On a blank face it is flattened into the background; on a loaded face it becomes a small picture. The preview follows the heading slider. Scale and Opacity do not apply.',
    draw
  });
})();
