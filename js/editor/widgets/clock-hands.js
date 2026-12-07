/**
 * @file     js/editor/widgets/clock-hands.js
 * @layer    Editor widgets (REAL watch widgets: written into the .bin)
 * @summary  Three widget types, one per clock hand: "handhour", "handminute", "handsecond". Each is ONE type 1 hand the watch rotates itself, drawn by us
 *           (own encoder js/dfu/hand-codec.js, max 31 px wide). The layer position IS the pivot (dial center), default 180,180; put all three on the same point.
 *
 * WATCH WIDGETS USED (measured on the user's watch, Hand probe, Nov 2 2026, docs/UNKNOWNS.md)
 *   type 1 sub 6 = hour hand, sub 7 = minute hand, sub 8 = SWEEPING seconds hand, subs 2 and 5 = TICKING seconds hand (two copies, difference unknown).
 *   Entry: x,y = top-left of the upright hand sprite, px,py = pivot, a = sprite, b = 0, sprite flag 4.
 * API      HT37.clockHands = { STYLES, defaultsFor, build, paintHand, sizeOf }
 */
(function () {
  window.HT37 = window.HT37 || {};
  const STYLES = [['baton', 'Baton (rounded bar)'], ['arrow', 'Arrow'], ['leaf', 'Leaf'], ['dagger', 'Dagger'], ['line', 'Thin line'], ['skeleton', 'Skeleton (outline only)']];
  const base = { style: 'baton', length: 90, width: 10, tail: 14, tailWidth: 6, color: '#ffffff', outline: false, outlineColor: '#000000', hub: 0, hubColor: '#ffffff' };
  const KIND = {
    hour:   { label: 'Hour Hand',    icon: '🕐', sub: 6, order: 12, o: { length: 70, width: 14, tail: 12, tailWidth: 8, color: '#ffffff' } },
    minute: { label: 'Minute Hand',  icon: '🕑', sub: 7, order: 13, o: { length: 105, width: 10, tail: 14, tailWidth: 6, color: '#e6edf3' } },
    second: { label: 'Seconds Hand', icon: '⏱️', sub: 8, order: 14, o: { style: 'line', length: 120, width: 4, tail: 24, tailWidth: 2, color: '#ff3b3b', hub: 6, hubColor: '#ff3b3b', motion: 'sweep' } }
  };
  const full = (kind, o) => Object.assign({}, base, KIND[kind].o, o || {});
  const MAX_TOTAL = 248;  // tallest hand sprite ever seen across 995 vendor hands (251 px incl. 2px margin, Nov 2 2026) - hard cap so the tool can never build taller than the watch has shown
  const dims = (o) => {
    const hub = Math.max(0, Math.round(o.hub));
    let len = Math.max(4, Math.round(o.length)), tail = Math.max(0, Math.round(o.tail));
    if (len + tail > MAX_TOTAL) { const scale = MAX_TOTAL / (len + tail); len = Math.max(4, Math.floor(len * scale)); tail = Math.max(0, MAX_TOTAL - len); } // scale both down together, keep the length/tail ratio
    const w = Math.max(2, Math.min(29, Math.round(Math.max(o.width, o.tailWidth, hub * 2))));
    const sw = Math.min(31, w + 2 + (w % 2)); // sprite width hard-capped at 31 px (the hand format's own limit)
    return { len, tail, hub: Math.min(hub, 14), w: sw, h: len + tail + 2 };
  };
  const sizeOf = (kind) => (wd) => { const d = dims(full(kind, wd && wd.opts)), s = 2 * Math.max(d.len, d.tail, 8); return { w: s, h: s }; };

  /** Draws an upright hand (tip at the top, pivot at row d.len + 1) into g at (ox, oy) = top-left of the d.w x d.h sprite. */
  function paintHand(g, o, d, ox, oy) {
    g.save(); g.translate(ox + d.w / 2, oy + 1); // x = hand axis, y = tip row
    const W = Math.max(2, o.width) / 2, L = d.len, T = d.tail, line = o.style === 'line', hw = line ? Math.max(1, W / 3) : W;
    const body = new Path2D();
    if (o.style === 'arrow') { const hl = Math.min(L * 0.4, W * 3), sw = Math.max(1.5, W * 0.35); body.moveTo(0, 0); body.lineTo(W, hl); body.lineTo(sw, hl); body.lineTo(sw, L); body.lineTo(-sw, L); body.lineTo(-sw, hl); body.lineTo(-W, hl); body.closePath(); }
    else if (o.style === 'leaf') { body.moveTo(0, 0); body.quadraticCurveTo(W * 1.9, L * 0.55, 0, L); body.quadraticCurveTo(-W * 1.9, L * 0.55, 0, 0); }
    else if (o.style === 'dagger') { body.moveTo(0, 0); body.lineTo(W, L * 0.6); body.lineTo(W * 0.45, L); body.lineTo(-W * 0.45, L); body.lineTo(-W, L * 0.6); body.closePath(); }
    else if (o.style === 'baton') { const r = Math.min(hw, 6); body.moveTo(-hw + r, 0); body.lineTo(hw - r, 0); body.quadraticCurveTo(hw, 0, hw, r); body.lineTo(hw, L); body.lineTo(-hw, L); body.lineTo(-hw, r); body.quadraticCurveTo(-hw, 0, -hw + r, 0); }
    else { body.rect(-hw, 0, hw * 2, L); }
    const tw = Math.max(1, (o.tailWidth || 4) / 2), tailP = new Path2D(); if (T > 0) tailP.rect(-tw, L, tw * 2, T);
    const paintOne = (path) => {
      if (o.style === 'skeleton') { g.lineWidth = 2; g.strokeStyle = o.color; g.stroke(path); return; }
      g.fillStyle = o.color; g.fill(path); if (o.outline) { g.lineWidth = 1.5; g.strokeStyle = o.outlineColor; g.stroke(path); }
    };
    paintOne(body); if (T > 0) paintOne(tailP);
    if (d.hub > 0) { g.fillStyle = o.hubColor; g.beginPath(); g.arc(0, L, d.hub, 0, Math.PI * 2); g.fill(); if (o.outline) { g.lineWidth = 1.5; g.strokeStyle = o.outlineColor; g.stroke(); } }
    g.restore();
  }

  function build(kind) {
    return function (opts, add, ox, oy) {
      const o = full(kind, opts), d = dims(o), H = HT37.diagFace.helpers, s = sizeOf(kind)({ opts }), cx = Math.round(ox + s.w / 2), cy = Math.round(oy + s.h / 2);
      const c = H.cv(d.w, d.h); paintHand(c.getContext('2d'), o, d, 0, 0);
      const rgba = H.pixels(c), id = add({ w: d.w, h: d.h, alpha: true, flag: 4, pa: window.encodePAHand(rgba, d.w, d.h, true), rgba });
      const sub = kind === 'second' ? ({ sweep: 8, tick2: 2, tick5: 5 }[o.motion] || 8) : KIND[kind].sub;
      return { widgets: [{ type: 1, sub, x: cx - Math.floor(d.w / 2), y: cy - (d.len + 1), px: cx, py: cy, a: id, b: 0 }], fonts: [], size: s };
    };
  }

  function drawFor(kind) {
    return function (c, w, now) {
      const o = full(kind, w.opts), d = dims(o), t = now || new Date(), s = w.scale || 1, ms = t.getMilliseconds(), sec = t.getSeconds() + ms / 1000, min = t.getMinutes() + sec / 60, hr = (t.getHours() % 12) + min / 60;
      const tick = kind === 'second' && o.motion && o.motion !== 'sweep';
      const deg = kind === 'hour' ? hr * 30 : kind === 'minute' ? min * 6 : (tick ? Math.floor(sec) : sec) * 6;
      c.save(); c.scale(1 / s, 1 / s); c.rotate(deg * Math.PI / 180); paintHand(c, o, d, -d.w / 2, -(d.len + 1)); c.restore();
    };
  }

  function cardIcon(kind) {
    try { const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#0f172a'; g.fillRect(0, 0, 40, 40);
      const o = full(kind), L = kind === 'hour' ? 11 : 16, d = { len: L, tail: 3, hub: 0, w: 12, h: L + 5 }; g.save(); g.translate(20, 22); g.rotate(kind === 'hour' ? 0.9 : kind === 'minute' ? -0.4 : 2.2); paintHand(g, Object.assign({}, o, { width: kind === 'second' ? 2 : 5 }), d, -6, -(L + 1)); g.restore();
      return '<img alt="" width="22" height="22" src="' + c.toDataURL() + '">'; } catch (e) { return KIND[kind].icon; }
  }

  const commonControls = [
    { key: 'style', label: 'Hand style', type: 'select', options: STYLES },
    { key: 'length', label: 'Length (px, pivot to tip)', type: 'range', min: 10, max: 180, step: 1 },
    // NOTE: length + tail is clamped to 248 px total in dims() - the tallest hand ever seen on a real vendor face (995 hands checked, Nov 2 2026). The slider can go higher; the build quietly scales both down together so the watch is never sent something untested.
    { key: 'width', label: 'Hand width (px, max 29)', type: 'range', min: 2, max: 29, step: 1 }, // width + tailWidth both capped so the combined sprite stays <= 31 px (dims() in this file enforces it)
    { key: 'tail', label: 'Tail length behind the pivot (px)', type: 'range', min: 0, max: 180, step: 1 },
    { key: 'tailWidth', label: 'Tail width (px, max 29)', type: 'range', min: 1, max: 29, step: 1 },
    { key: 'color', label: 'Color', type: 'color' },
    { key: 'outline', label: 'Outline', type: 'checkbox' },
    { key: 'outlineColor', label: 'Outline color', type: 'color' },
    { key: 'hub', label: 'Center cap radius (px, 0 = none)', type: 'range', min: 0, max: 14, step: 1 },
    { key: 'hubColor', label: 'Center cap color', type: 'color' }
  ];
  const NOTE = 'Real watch widget: the watch rotates this hand itself. The layer position is the PIVOT (dial center): put the hour, minute and seconds hands on the same point (default 180,180). Scale and Opacity do not apply. Each hand picture is at most 31 px wide.';

  Object.keys(KIND).forEach((kind) => {
    const K = KIND[kind], type = 'hand' + kind;
    const controls = kind === 'second' ? [{ key: 'motion', label: 'Seconds motion', type: 'select', options: [['sweep', 'Sweeping (smooth, sub 8)'], ['tick2', 'Ticking (sub 2)'], ['tick5', 'Ticking (sub 5)']] }].concat(commonControls) : commonControls;
    HT37.widgets.register({
      type, icon: cardIcon(kind), label: K.label, desc: 'Real watch hand you can style (real watch widget)', cardSpan: 1,
      quickAdd: { label: K.icon + ' ' + K.label + ' (real watch widget)', order: K.order },
      fw: { id: '0x02', label: 'Analog Hands' },
      size: { w: 180, h: 180 }, sizeOf: sizeOf(kind), hw: { build: build(kind), sizeOf: sizeOf(kind) },
      defaults: { pos: { x: 180, y: 180 }, name: K.icon + ' ' + K.label, color: K.o.color, accent: '#ffffff', text: '', fwId: '0x02', opts: Object.assign({}, base, K.o) },
      controls, note: NOTE, draw: drawFor(kind)
    });
  });
  HT37.clockHands = { STYLES, defaultsFor: full, build, paintHand, sizeOf };
})();
