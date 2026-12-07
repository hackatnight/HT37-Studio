/**
 * @file     js/editor/widgets/time-text.js
 * @layer    Editor widgets (REAL watch widgets: written into the .bin)
 * @summary  The ways the watch can show the time as text, one Add Widget card each. All are the watch's own number widgets (type 2) with a font of glyph pictures
 *           drawn by us, so the watch fills in the live value:
 *             timehms   2/48 HH:MM:SS            timehm    2/49 HH:MM (steady colon)      timehmblink 2/51 HH:MM (blinking colon)
 *             timehour  2/2  HH                  timemin   2/3  MM                        timesec     2/4  SS
 *             timesect  2/10 seconds tens digit  timesecu  2/11 seconds ones digit        timecolon   2/50 blinking colon only
 *             timemincolon 2/27 ":MM"            timeampm  4/6 AM / PM label (picture set of 4: AM AM PM PM)
 *           Whether hours are 12 or 24 hour is decided by the watch (its own setting / an AM-PM label on the face); the editor preview has a 12/24 option.
 *           Alignment: left = layer box left edge is the anchor, center, right. Use LEFT for the blinking-colon variants (the width changes when the colon is off).
 * API      HT37.timeText = { KINDS, build, sizeOf, text }
 */
(function () {
  window.HT37 = window.HT37 || {};
  const KINDS = {
    timehms:      { label: 'Time HH:MM:SS', icon: '🕒', sub: 48, tpl: '00:00:00', desc: 'Hours, minutes, live seconds', order: 20 },
    timehm:       { label: 'Time HH:MM', icon: '🕓', sub: 49, tpl: '00:00', desc: 'Hours and minutes, steady colon', order: 21 },
    timehmblink:  { label: 'Time HH:MM (blinking colon)', icon: '🕔', sub: 51, tpl: '00:00', blink: true, align: 'left', desc: 'Colon blinks each second', order: 22 },
    timehour:     { label: 'Hour HH', icon: '🕕', sub: 2, tpl: '00', desc: 'Hours only', order: 23 },
    timemin:      { label: 'Minute MM', icon: '🕖', sub: 3, tpl: '00', desc: 'Minutes only', order: 24 },
    timesec:      { label: 'Seconds SS', icon: '🕗', sub: 4, tpl: '00', desc: 'Seconds only', order: 25 },
    timesect:     { label: 'Seconds tens digit', icon: '🕘', sub: 10, tpl: '0', desc: 'First digit of the seconds', order: 26 },
    timesecu:     { label: 'Seconds ones digit', icon: '🕙', sub: 11, tpl: '0', desc: 'Second digit of the seconds', order: 27 },
    timecolon:    { label: 'Blinking colon', icon: '⏸️', sub: 50, tpl: ':', blink: true, align: 'left', desc: 'Just the colon, blinks', order: 28 },
    timemincolon: { label: 'Minutes with colon :MM', icon: '🕚', sub: 27, tpl: ':00', desc: 'Colon then minutes (split clocks)', order: 29 }
  };
  const defaults = { font: 'system', fontCustom: '', size: 40, bold: true, color: '#ffffff', outline: false, outlineColor: '#000000', spacing: 0, align: 'center', hours: '12' };
  const full = (k, o) => Object.assign({}, defaults, KINDS[k] && KINDS[k].align ? { align: KINDS[k].align } : {}, o || {});
  const famOf = (o) => (o.fontCustom && o.fontCustom.trim()) || o.font;
  const fontCss = (o) => HT37.fonts.css(famOf(o), o.bold ? 700 : 400, o.size);
  const mctx = document.createElement('canvas').getContext('2d');
  /** glyph cell sizes: all digits share the widest digit width so numbers do not jitter; colon has its own */
  function metrics(o) {
    mctx.font = fontCss(o);
    const dw = Math.max.apply(null, '0123456789'.split('').map((d) => Math.ceil(mctx.measureText(d).width))) + 2 + (o.spacing | 0);
    const cw = Math.max(4, Math.ceil(mctx.measureText(':').width) + 2 + (o.spacing | 0));
    return { dw, cw, h: Math.ceil(o.size * 1.25) + 2 };
  }
  const widthOf = (tpl, m) => tpl.split('').reduce((a, ch) => a + (ch === ':' ? m.cw : m.dw), 0);
  const sizeOf = (k) => (wd) => { const o = full(k, wd && wd.opts), m = metrics(o); return { w: widthOf(KINDS[k].tpl, m), h: m.h }; };

  function glyph(ch, w, h, o) {
    const H = HT37.diagFace.helpers, c = H.cv(w, h), g = c.getContext('2d'); g.font = fontCss(o); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (o.outline) { g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = o.outlineColor; g.strokeText(ch, w / 2, h / 2 + 1); }
    g.fillStyle = o.color; g.fillText(ch, w / 2, h / 2 + 1); return { w, h, alpha: true, rgba: H.pixels(c) };
  }
  const ALIGN = { left: 0, center: 1, right: 2 };

  function build(k) {
    return function (opts, add, ox, oy) {
      const o = full(k, opts), m = metrics(o), w = widthOf(KINDS[k].tpl, m), glyphs = [];
      '0123456789:'.split('').forEach((ch) => glyphs.push({ ch: ch.charCodeAt(0), sprite: add(glyph(ch, ch === ':' ? m.cw : m.dw, m.h, o)) }));
      const ax = o.align === 'left' ? ox : o.align === 'right' ? ox + w : ox + w / 2;
      return { widgets: [{ type: 2, sub: KINDS[k].sub, x: Math.round(ax), y: Math.round(oy), a: 0, b: ALIGN[o.align] == null ? 1 : ALIGN[o.align] }], fonts: [glyphs], size: { w, h: m.h } };
    };
  }

  /** text of this kind for the preview (12/24 option); colon-blink kinds hide the colon on odd seconds */
  function text(k, o, now) {
    const t = now || new Date(), p2 = (n) => String(n).padStart(2, '0'), h24 = t.getHours(), hh = p2(o.hours === '24' ? h24 : (h24 % 12 || 12)), mm = p2(t.getMinutes()), ss = p2(t.getSeconds());
    const colon = KINDS[k].blink && t.getSeconds() % 2 ? ' ' : ':';
    return { timehms: hh + ':' + mm + ':' + ss, timehm: hh + ':' + mm, timehmblink: hh + colon + mm, timehour: hh, timemin: mm, timesec: ss, timesect: ss[0], timesecu: ss[1], timecolon: colon, timemincolon: ':' + mm }[k];
  }

  function drawFor(k) {
    return function (c, w, now) {
      const o = full(k, w.opts), s = w.scale || 1, fam = famOf(o); if (fam !== 'system') HT37.fonts.load(fam);
      const m = metrics(o), tw = widthOf(KINDS[k].tpl, m), txt = text(k, o, now);
      c.save(); c.scale(1 / s, 1 / s); c.font = fontCss(o); c.textAlign = 'center'; c.textBaseline = 'middle';
      let x = -tw / 2; // cells are placed from the left edge of the box: the watch aligns the real text, the box shows the maximum width
      const total = txt.split('').reduce((a, ch) => a + (ch === ':' || ch === ' ' ? m.cw : m.dw), 0);
      x = o.align === 'left' ? -tw / 2 : o.align === 'right' ? tw / 2 - total : -total / 2;
      txt.split('').forEach((ch) => { const cw = ch === ':' || ch === ' ' ? m.cw : m.dw;
        if (ch !== ' ') { if (o.outline) { c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = o.outlineColor; c.strokeText(ch, x + cw / 2, 1); } c.fillStyle = o.color; c.fillText(ch, x + cw / 2, 1); } x += cw; });
      c.restore();
    };
  }

  const controls = [
    { key: 'size', label: 'Size (px)', type: 'range', min: 12, max: 120, step: 1 },
    { key: 'font', label: 'Font', type: 'select', options: HT37.fonts.LIST, previewFonts: true },
    { key: 'fontCustom', label: 'Any Google font', type: 'text', placeholder: 'type a font name' },
    { key: 'bold', label: 'Bold', type: 'checkbox' },
    { key: 'color', label: 'Color', type: 'color' },
    { key: 'outline', label: 'Outline', type: 'checkbox' },
    { key: 'outlineColor', label: 'Outline color', type: 'color' },
    { key: 'spacing', label: 'Letter spacing (px)', type: 'range', min: 0, max: 16, step: 1 },
    { key: 'align', label: 'Alignment', type: 'select', options: [['left', 'Left'], ['center', 'Center'], ['right', 'Right']] },
    { key: 'hours', label: 'Editor preview hours', type: 'select', options: [['12', '12-hour'], ['24', '24-hour']] }
  ];
  const NOTE = 'Real watch widget: the watch fills in the live value using a font of pictures made from your choices. The watch decides 12 or 24 hour (preview only follows the option). Use Left alignment for blinking-colon variants. Scale and Opacity do not apply. Spacing adds pixels around each character.';

  function cardIcon(k) {
    try { const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#0f172a'; g.fillRect(0, 0, 40, 40); g.fillStyle = '#7dd3fc'; g.font = '700 ' + (KINDS[k].tpl.length > 5 ? 9 : 13) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(KINDS[k].tpl.replace(/0/g, '8'), 20, 20); return '<img alt="" width="22" height="22" src="' + c.toDataURL() + '">'; } catch (e) { return KINDS[k].icon; }
  }

  Object.keys(KINDS).forEach((k) => {
    const K = KINDS[k];
    HT37.widgets.register({
      type: k, icon: cardIcon(k), label: K.label, desc: K.desc + ' (real watch widget)', cardSpan: 1,
      quickAdd: { label: K.icon + ' ' + K.label + ' (real watch widget)', order: K.order },
      fw: { id: '0x01', label: 'Time Digital' },
      size: { w: 100, h: 50 }, sizeOf: sizeOf(k), hw: { build: build(k), sizeOf: sizeOf(k) },
      defaults: { name: K.icon + ' ' + K.label, color: '#ffffff', accent: '#ffffff', text: '', fwId: '0x01', opts: Object.assign({}, defaults, K.align ? { align: K.align } : {}) },
      controls, note: NOTE, draw: drawFor(k)
    });
  });

  // AM / PM label: picture set 4/6, 4 pictures (AM, AM, PM, PM: the watch interleaves two languages)
  const apDefaults = { am: 'AM', pm: 'PM', font: 'system', fontCustom: '', size: 18, bold: true, color: '#ffe600', outline: false, outlineColor: '#000000' };
  const apFull = (o) => Object.assign({}, apDefaults, o || {});
  const apBox = (o) => { mctx.font = HT37.fonts.css(famOf(o), o.bold ? 700 : 400, o.size); return { w: Math.max(8, Math.ceil(Math.max(mctx.measureText(o.am).width, mctx.measureText(o.pm).width)) + 4), h: Math.ceil(o.size * 1.25) + 2 }; };
  function apPaint(g, o, txt, b) { g.font = HT37.fonts.css(famOf(o), o.bold ? 700 : 400, o.size); g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.outline) { g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = o.outlineColor; g.strokeText(txt, b.w / 2, b.h / 2 + 1); } g.fillStyle = o.color; g.fillText(txt, b.w / 2, b.h / 2 + 1); }
  const apSize = (wd) => apBox(apFull(wd && wd.opts));
  HT37.widgets.register({
    type: 'timeampm', icon: '🌗', label: 'AM / PM label', desc: 'AM or PM (real watch widget)', cardSpan: 1,
    quickAdd: { label: '🌗 AM / PM label (real watch widget)', order: 30 },
    fw: { id: '0x01', label: 'Time Digital' },
    size: { w: 28, h: 16 }, sizeOf: apSize,
    hw: { sizeOf: apSize, build(opts, add, ox, oy) {
      const o = apFull(opts), b = apBox(o), H = HT37.diagFace.helpers; let first = -1;
      [o.am, o.am, o.pm, o.pm].forEach((t, i) => { const c = H.cv(b.w, b.h); apPaint(c.getContext('2d'), o, t, b); const id = add({ w: b.w, h: b.h, alpha: true, rgba: H.pixels(c) }); if (i === 0) first = id; });
      return { widgets: [{ type: 4, sub: 6, x: Math.round(ox), y: Math.round(oy), a: first }], fonts: [], size: b };
    } },
    defaults: { name: '🌗 AM / PM', color: '#ffe600', accent: '#ffffff', text: '', fwId: '0x01', opts: Object.assign({}, apDefaults) },
    controls: [
      { key: 'am', label: 'Text for AM', type: 'text', placeholder: 'AM' }, { key: 'pm', label: 'Text for PM', type: 'text', placeholder: 'PM' },
      { key: 'size', label: 'Size (px)', type: 'range', min: 8, max: 60, step: 1 },
      { key: 'font', label: 'Font', type: 'select', options: HT37.fonts.LIST, previewFonts: true }, { key: 'fontCustom', label: 'Any Google font', type: 'text', placeholder: 'type a font name' },
      { key: 'bold', label: 'Bold', type: 'checkbox' }, { key: 'color', label: 'Color', type: 'color' }, { key: 'outline', label: 'Outline', type: 'checkbox' }, { key: 'outlineColor', label: 'Outline color', type: 'color' }
    ],
    note: 'Real watch widget (picture set 4/6): the watch shows the AM or PM picture. The watch only shows it in 12-hour mode. Scale and Opacity do not apply.',
    draw(c, w, now) { const o = apFull(w.opts), s = w.scale || 1, b = apBox(o), t = now || new Date(); c.save(); c.scale(1 / s, 1 / s); c.translate(-b.w / 2, -b.h / 2); apPaint(c, o, t.getHours() < 12 ? o.am : o.pm, b); c.restore(); }
  });

  HT37.timeText = { KINDS, build, sizeOf, text };
})();
