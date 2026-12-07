/**
 * @file     js/editor/gauge-probe-face.js
 * @layer    Developer test face
 * @summary  "Gauge probe" in the developer test-face list: finds out which type 5 (gauge) subs are fed by WHAT, looking for one driven by the compass heading
 *           (so a live compass could be drawn as pictures). Every sub we have not decoded gets a 32-picture set whose pictures are numbered 0-31, so the
 *           watch shows which frame it picked. 5/0 (battery) and 5/1 (steps) are the known controls. Number widgets 3/61 (heading), 3/15 (battery %)
 *           and 3/0 (steps) sit at the bottom as references.
 *           HOW TO READ IT: flash, then (1) turn slowly through north, east, south, west and see which tile's number follows the heading shown at the
 *           bottom; (2) walk / shake the watch; (3) charge it or change the battery; note every tile that changes. Report the tile labels and values.
 * Vendor library scan (351 faces, Nov 1 2026): type 5 picture sets come in many lengths: 5/8 = 31 pictures (day of month?), 5/5 = 24 (hour?), 5/10 = 12 (month?), 5/9 = 7 (weekday?), 5/3 = 11, 5/2 = 11/17/22, 5/4 = 5, 5/13 = 6, 5/29 = 6, 5/32 = 2. Tiles 5/5, 5/8, 5/9, 5/10 should therefore show the hour, day, weekday and month numbers.
 * Gauge facts: 5/0 and 5/1 show frame (a + round(percent / 10)). A tile that stays at "0" never moved.
 */
(function () {
  window.HT37 = window.HT37 || {};
  const SUBS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 29, 32];
  const FR = 32; // pictures per tile (0-31): vendor faces use 11 (gauges), 7 (weekday), 12 (month), 24 (hour), 31 (day) pictures for these subs, so 32 covers them all
  function buildSpec() {
    const H = HT37.diagFace.helpers, sprites = [], fonts = [], widgets = [], add = (s) => { sprites.push(s); return sprites.length - 1; };
    const dw = 11, gh = 16, gl = []; '0123456789'.split('').forEach((ch) => { const c = H.cv(dw, gh), g = c.getContext('2d'); g.font = '700 14px Arial'; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, dw / 2, gh / 2 + 1); gl.push({ ch: ch.charCodeAt(0), sprite: add({ w: dw, h: gh, alpha: true, rgba: H.pixels(c) }) }); });
    fonts.push(gl);
    const TW = 46, TH = 28, COLS = 4, X0 = 62, DX = 62, Y0 = 66, DY = 52, runs = [];
    SUBS.forEach((sub) => {
      let first = -1;
      for (let f = 0; f < FR; f++) {
        const c = H.cv(TW, TH), g = c.getContext('2d'); g.fillStyle = '#1b1030'; g.fillRect(0, 0, TW, TH); g.strokeStyle = '#ff2bd6'; g.strokeRect(0.5, 0.5, TW - 1, TH - 1);
        g.font = '700 20px Arial'; g.fillStyle = '#ffe600'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(f), TW / 2, TH / 2 + 1);
        const id = add({ w: TW, h: TH, alpha: false, rgba: H.pixels(c) }); if (f === 0) first = id;
      }
      runs.push(first);
    });
    const bg = H.cv(360, 360), g = bg.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 360, 360);
    g.fillStyle = '#9ca3af'; g.font = '700 11px Arial'; g.textAlign = 'center'; g.fillText('GAUGE PROBE  (type 5, number = picture picked)', 180, 36);
    g.textAlign = 'left'; g.font = '700 11px Arial'; g.fillStyle = '#ffffff';
    SUBS.forEach((sub, i) => { const x = X0 + (i % COLS) * DX, y = Y0 + Math.floor(i / COLS) * DY; g.fillText('5/' + sub, x, y - 3); });
    g.textAlign = 'right'; g.fillText('HDG 3/61', 150, 308); g.fillText('BAT 3/15', 150, 324); g.textAlign = 'left'; g.fillText('STEPS 3/0', 215, 324);
    H.stampVer(g);
    const bgId = add({ w: 360, h: 360, alpha: false, rgba: H.pixels(bg), flag: 1 });
    const pv = H.cv(240, 240); pv.getContext('2d').drawImage(bg, 0, 0, 240, 240);
    const pvId = add({ w: 240, h: 240, alpha: false, rgba: H.pixels(pv), flag: 1 });
    widgets.push({ type: 0, sub: 0, x: 0, y: 0, a: bgId });
    SUBS.forEach((sub, i) => widgets.push({ type: 5, sub, x: X0 + (i % COLS) * DX, y: Y0 + Math.floor(i / COLS) * DY, a: runs[i], b: 0 }));
    widgets.push({ type: 3, sub: 61, x: 190, y: 300, a: 0, b: 0 }, { type: 3, sub: 15, x: 190, y: 316, a: 0, b: 0 }, { type: 3, sub: 0, x: 260, y: 316, a: 0, b: 0 });
    widgets.push({ type: 6, sub: 1, x: 0, y: 0, a: pvId });
    return { widgets, sprites, fonts, previewSprite: pvId };
  }
  if (HT37.diagFace && HT37.diagFace.addFace) HT37.diagFace.addFace('gaugeprobe', { name: 'HT37_GaugeProbe_Face.bin', label: '🧭 Gauge probe (find a heading-driven gauge)', spec: buildSpec });
  HT37.gaugeProbeFace = { buildSpec };
})();
