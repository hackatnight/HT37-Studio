/**
 * @file     js/editor/widgets/ms-counter.js
 * @layer    Editor widget (REAL watch widget: written into the .bin)
 * @summary  Widget type "mscounter": a fast "milliseconds" display under the seconds. The watch has no sub-second value, so this is a looping
 *           frame animation (type 7 sub 0) whose frames are number pictures ("000", "050", "100" ... "950"). Appears in "Add Widget Layer";
 *           options in the Selected Layer Inspector.
 *
 * WATCH WIDGET USED (measured on the user's watch from a video, Nov 1 2026, docs/UNKNOWNS.md)
 *   type 7 sub 0, n frames of consecutive sprites. One frame lasts (b >> 8) x ~50 ms, so b = 0x100 (50 ms) is the fastest the watch allows.
 *   type 7 SUB 1 draws nothing: always sub 0. Alpha sprites work. The loop runs by itself and is NOT synced to the real second.
 *   Loop time = frames x step. Default: 20 frames x 50 ms = 1 s.
 *   Timing (measured): frame time = max(1, b >> 8) x 50 ms, only the high byte counts. Build method 'digits' uses two animations (hundreds: 10 pictures at 0x200, tens+ones: 2 pictures at 0x100).
 * API      HT37.msCounterWidget = { defaults, sizeOf, build, frameText, cardIcon }
 */
(function () {
  window.HT37 = window.HT37 || {};
  const defaults = { mode: 'single', step: 50, digits: 3, suffix: '', size: 16, font: 'system', fontCustom: '', bold: true, color: '#ff2bd6', align: 'right' };
  const full = (o) => Object.assign({}, defaults, o || {});
  const famOf = (o) => (o.fontCustom && o.fontCustom.trim()) || o.font;
  const fontCss = (o) => HT37.fonts.css(famOf(o), o.bold ? 700 : 400, o.size);
  const mctx = document.createElement('canvas').getContext('2d');
  const frames = (o) => Math.max(2, Math.round(1000 / o.step));                 // one loop = 1 second
  /** Text of frame k: the elapsed milliseconds (k x step) cut to the chosen number of digits (3 = 000-950, 2 = 00-95, 1 = tenths). */
  const frameText = (o, k) => String(Math.min(999, k * o.step)).padStart(3, '0').slice(0, o.digits) + (o.suffix || '');
  function box(o) { // sprite size: widest digit x digits + suffix
    mctx.font = fontCss(o); const dw = Math.max.apply(null, '0123456789'.split('').map((d) => Math.ceil(mctx.measureText(d).width)));
    const sw = o.suffix ? Math.ceil(mctx.measureText(o.suffix).width) : 0;
    return { w: dw * o.digits + sw + 2, h: Math.ceil(o.size * 1.3) + 2, dw };
  }
  const sizeOf = (w) => { const b = box(full(w && w.opts)); return { w: b.w, h: b.h }; };

  function paint(g, o, text, b, ox, oy) {
    g.font = fontCss(o); g.fillStyle = o.color; g.textBaseline = 'middle';
    // digit cells keep every digit in the same place so the number does not jitter between frames
    const dw = b.dw, x0 = ox + 1; g.textAlign = 'center';
    text.split('').forEach((ch, i) => { const isDigit = i < o.digits; if (isDigit) g.fillText(ch, x0 + i * dw + dw / 2, oy + b.h / 2 + 1); });
    if (o.suffix) { g.textAlign = 'left'; g.fillText(o.suffix, x0 + o.digits * dw, oy + b.h / 2 + 1); }
  }

  /** Writes the frame sprites with add(sprite) -> id (consecutive). (ox, oy) = top-left on the 360x360 screen. */
  /** 'digits' build (step 50 only, 2-3 digits): hundreds digit = 10 pictures at 100 ms, tens+ones = 2 pictures ("00","50") at 50 ms. Much smaller than 20 pictures of the whole number,
   *  but the two animations must stay in step with each other (equal-speed animations did in the timing probe; different speeds are being tested). */
  function buildDigits(o, add, ox, oy) {
    const H = HT37.diagFace.helpers, b = box(o), sw = b.w - b.dw * o.digits - 2, hh = b.h, rest = o.digits - 1;
    const cell = (txt, w) => { const c = H.cv(w, hh), g = c.getContext('2d'); g.font = fontCss(o); g.fillStyle = o.color; g.textBaseline = 'middle'; g.textAlign = 'center';
      txt.split('').forEach((ch, i) => g.fillText(ch, b.dw * i + b.dw / 2, hh / 2 + 1)); if (o.suffix) { g.textAlign = 'left'; g.fillText(o.suffix, b.dw * txt.length, hh / 2 + 1); } return add({ w, h: hh, alpha: true, rgba: H.pixels(c) }); };
    let a0 = -1; for (let d = 0; d < 10; d++) { const id = cell(String(d), b.dw); if (d === 0) a0 = id; }
    const tailW = b.dw * rest + Math.max(0, sw); let b0 = -1;
    ['00', '50'].forEach((t, k) => { const id = cell(t.slice(0, rest), tailW); if (k === 0) b0 = id; });
    return { widgets: [{ type: 7, sub: 0, x: Math.round(ox) + 1, y: Math.round(oy), a: a0, b: 0x200, n: 10 }, { type: 7, sub: 0, x: Math.round(ox) + 1 + b.dw, y: Math.round(oy), a: b0, b: 0x100, n: 2 }], fonts: [], size: { w: b.w, h: b.h } };
  }

  function build(opts, add, ox, oy) {
    const o = full(opts), H = HT37.diagFace.helpers, b = box(o), n = frames(o); let first = -1;
    if (o.mode === 'digits' && o.step === 50 && o.digits >= 2) return buildDigits(o, add, ox, oy);
    for (let k = 0; k < n; k++) {
      const c = H.cv(b.w, b.h); paint(c.getContext('2d'), o, frameText(o, k), b, 0, 0);
      const id = add({ w: b.w, h: b.h, alpha: true, rgba: H.pixels(c) }); if (k === 0) first = id;
    }
    return { widgets: [{ type: 7, sub: 0, x: Math.round(ox), y: Math.round(oy), a: first, b: Math.min(0xff00, (Math.round(o.step / 50) << 8)), n }], fonts: [], size: { w: b.w, h: b.h } };
  }

  function draw(c, w) {
    const o = full(w.opts), s = w.scale || 1, fam = famOf(o); if (fam !== 'system') HT37.fonts.load(fam);
    const b = box(o), k = Math.floor((Date.now() % 1000) / o.step); // preview shows the computer's real milliseconds
    c.save(); c.scale(1 / s, 1 / s); paint(c, o, frameText(o, k), b, -b.w / 2, -b.h / 2); c.restore();
  }

  function cardIcon() {
    try { const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#0f172a'; g.fillRect(0, 0, 40, 40); g.font = '700 13px Arial'; g.fillStyle = defaults.color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('450', 20, 20); return '<img alt="" width="22" height="22" style="image-rendering:auto;border-radius:4px" src="' + c.toDataURL('image/png') + '">'; } catch (e) { return '⏱️'; }
  }

  HT37.msCounterWidget = { defaults, sizeOf, build, frameText, cardIcon };

  HT37.widgets.register({
    type: 'mscounter', icon: cardIcon(), label: 'Milliseconds Counter', desc: 'Fast 000-950 counter under the seconds (real watch widget)', cardSpan: 1,
    quickAdd: { label: '⏱️ Milliseconds Counter (real watch widget)', order: 10 },
    fw: { id: '0x07', label: 'Animation' },
    size: { w: 44, h: 22 }, sizeOf, hw: { build, sizeOf },
    defaults: { name: '⏱️ Milliseconds', color: '#ff2bd6', accent: '#ffffff', text: '', fwId: '0x07', opts: Object.assign({}, defaults) },
    controls: [
      { key: 'mode', label: 'Build method', type: 'select', options: [['single', 'One animation (20 pictures of the whole number)'], ['digits', 'Digit animations (smaller file; needs step 50 and 2-3 digits)']] },
      { key: 'step', label: 'Step (speed)', type: 'select', options: [[50, '50 ms (fastest the watch allows)'], [100, '100 ms'], [250, '250 ms'], [500, '500 ms']], num: true },
      { key: 'digits', label: 'Digits shown', type: 'select', options: [[3, '3 (000-950)'], [2, '2 (00-95)'], [1, '1 (tenths 0-9)']], num: true },
      { key: 'suffix', label: 'Text after digits', type: 'text', placeholder: 'e.g. ms' },
      { key: 'size', label: 'Number size', type: 'range', min: 10, max: 40, step: 1 },
      { key: 'font', label: 'Number font', type: 'select', options: HT37.fonts.LIST, previewFonts: true },
      { key: 'fontCustom', label: 'Any Google font', type: 'text', placeholder: 'type a font name' },
      { key: 'bold', label: 'Bold', type: 'checkbox' },
      { key: 'color', label: 'Color', type: 'color' }
    ],
    note: 'Real watch widget (a looping animation). The watch has no millisecond value, so this free-runs: one loop = one second (frames x step) and it is NOT synced to the real second. 50 ms is the fastest step the watch allows. Place it right under the seconds. Scale and Opacity do not apply.',
    draw
  });
})();
