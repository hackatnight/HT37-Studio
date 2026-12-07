/**
 * @file     js/editor/timing-probe-face.js
 * @layer    Developer test face
 * @summary  "Timing probe" in the developer test-face list: 16 small 10-frame animations (type 7 sub 0), each with a different timing value b, to learn the
 *           real limits of the animation speed. Known so far (video, Nov 1 2026): frame time = (b >> 8) x ~50 ms for 0x100 / 0x300 / 0x500. UNKNOWN: values below
 *           0x100 (low byte only: does the watch run faster than 50 ms, freeze, or ignore them?), b = 0, odd multiples, and very large values (0x8000, 0xFF00).
 *           Each tile counts 0-9 and is labeled with its b in hex. A seconds counter (2/4) at the bottom is the clock for timing.
 *           HOW TO USE: flash, film the watch for 15 s (slow motion if the phone has it), send the video. Fast tiles blur: that is information too.
 */
(function () {
  window.HT37 = window.HT37 || {};
  const B = [0x0000, 0x0001, 0x0010, 0x0040, 0x0080, 0x00ff, 0x0100, 0x0180, 0x0200, 0x0300, 0x0800, 0x1000, 0x2000, 0x4000, 0x8000, 0xff00];
  function buildSpec() {
    const H = HT37.diagFace.helpers, sprites = [], fonts = [], widgets = [], add = (s) => { sprites.push(s); return sprites.length - 1; };
    const dw = 12, gh = 20, gl = []; '0123456789'.split('').forEach((ch) => { const c = H.cv(dw, gh), g = c.getContext('2d'); g.font = '700 16px Arial'; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, dw / 2, gh / 2 + 1); gl.push({ ch: ch.charCodeAt(0), sprite: add({ w: dw, h: gh, alpha: true, rgba: H.pixels(c) }) }); });
    fonts.push(gl);
    const TW = 34, TH = 28, COLS = 4, X0 = 70, DX = 62, Y0 = 70, DY = 56, runs = [];
    B.forEach(() => {
      let first = -1;
      for (let d = 0; d < 10; d++) {
        const c = H.cv(TW, TH), g = c.getContext('2d'); g.font = '700 24px Arial'; g.fillStyle = '#ff2bd6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d), TW / 2, TH / 2 + 1);
        const id = add({ w: TW, h: TH, alpha: true, rgba: H.pixels(c) }); if (d === 0) first = id;
      }
      runs.push(first);
    });
    const bg = H.cv(360, 360), g = bg.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 360, 360);
    g.fillStyle = '#9ca3af'; g.font = '700 11px Arial'; g.textAlign = 'center'; g.fillText('TIMING PROBE  (label = timing b in hex)', 180, 36);
    g.textAlign = 'left'; g.font = '700 11px Arial'; g.fillStyle = '#ffffff';
    B.forEach((b, i) => { const x = X0 + (i % COLS) * DX - 6, y = Y0 + Math.floor(i / COLS) * DY; g.fillText(b.toString(16).toUpperCase().padStart(4, '0'), x, y - 3); });
    H.stampVer(g);
    const bgId = add({ w: 360, h: 360, alpha: false, rgba: H.pixels(bg), flag: 1 });
    const pv = H.cv(240, 240); pv.getContext('2d').drawImage(bg, 0, 0, 240, 240);
    const pvId = add({ w: 240, h: 240, alpha: false, rgba: H.pixels(pv), flag: 1 });
    widgets.push({ type: 0, sub: 0, x: 0, y: 0, a: bgId });
    B.forEach((b, i) => widgets.push({ type: 7, sub: 0, x: X0 + (i % COLS) * DX, y: Y0 + Math.floor(i / COLS) * DY, a: runs[i], b, n: 10 }));
    widgets.push({ type: 2, sub: 48, x: 180, y: 306, a: 0, b: 1 }); // live HH:MM:SS = the clock for timing
    widgets.push({ type: 6, sub: 1, x: 0, y: 0, a: pvId });
    return { widgets, sprites, fonts, previewSprite: pvId };
  }
  if (HT37.diagFace && HT37.diagFace.addFace) HT37.diagFace.addFace('timingprobe', { name: 'HT37_TimingProbe_Face.bin', label: '⏲️ Timing probe (animation speed limits)', spec: buildSpec });
  HT37.timingProbeFace = { buildSpec };
})();
