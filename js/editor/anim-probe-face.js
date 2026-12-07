/**
 * @file     js/editor/anim-probe-face.js
 * @layer    Developer test face
 * @summary  "Animation probe" in the developer test-face list: eight SMALL type 7 animations side by side, each with a label, to find out which
 *           settings make the watch draw them (the milliseconds digits never showed). Variants differ in ONE thing each:
 *           A alpha b=0x500 | B opaque b=0x500 | C alpha b=0x100 | D type 7 SUB 1 (the ms digits used sub 1; vendor faces only use sub 0) b=0x500 | E only 2 frames (like the vendor colon blink) |
 *           F widget flag byte 2 | G big 90x56 sprite | H alpha b=0x300 (the value the working background animation uses).
 *           Each animation counts 0..9 (E: 0,1). A seconds widget (2/4) at the top proves the face itself runs.
 *           Flash it, film it, and note which letters count. Results go to docs/UNKNOWNS.md.
 */
(function () {
  window.HT37 = window.HT37 || {};
  const V = [
    { k: 'A', t: 'alpha  b500', b: 0x500 }, { k: 'B', t: 'opaque b500', b: 0x500, opaque: true },
    { k: 'C', t: 'alpha  b100', b: 0x100 }, { k: 'D', t: 'SUB 1 b500', b: 0x500, sub: 1 },
    { k: 'E', t: '2 frames b500', b: 0x500, frames: 2 }, { k: 'F', t: 'flag 2 b500', b: 0x500, flag: 2 },
    { k: 'G', t: 'big    b500', b: 0x500, big: true }, { k: 'H', t: 'alpha  b300', b: 0x300 }
  ];
  function buildSpec() {
    const H = HT37.diagFace.helpers, sprites = [], fonts = [], widgets = [], add = (s) => { sprites.push(s); return sprites.length - 1; };
    // tiny font for the seconds control (font 0)
    const gl = [], dw = 12, gh = 20; '0123456789'.split('').forEach((ch) => { const c = H.cv(dw, gh), g = c.getContext('2d'); g.font = '700 16px Arial'; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, dw / 2, gh / 2 + 1); gl.push({ ch: ch.charCodeAt(0), sprite: add({ w: dw, h: gh, alpha: true, rgba: H.pixels(c) }) }); });
    fonts.push(gl);
    const COLS = [{ lx: 40, ax: 128 }, { lx: 206, ax: 296 }], ROWS = [74, 130, 186, 242], runs = [];
    V.forEach((v, i) => {
      const w = v.big ? 56 : 40, h = v.big ? 40 : 24, n = v.frames || 10; let first = -1;
      for (let d = 0; d < n; d++) {
        const c = H.cv(w, h), g = c.getContext('2d'); if (v.opaque) { g.fillStyle = '#202020'; g.fillRect(0, 0, w, h); }
        g.font = '700 ' + (v.big ? 34 : 20) + 'px Arial'; g.fillStyle = '#ff2bd6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d), w / 2, h / 2 + 1);
        const id = add({ w, h, alpha: !v.opaque, rgba: H.pixels(c) }); if (d === 0) first = id;
      }
      runs.push({ first, w, h, n });
    });
    const bg = H.cv(360, 360), g = bg.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 360, 360);
    g.fillStyle = '#9ca3af'; g.font = '700 11px Arial'; g.textAlign = 'center'; g.fillText('ANIMATION PROBE: which letters count?', 180, 34);
    g.textAlign = 'left'; g.font = '700 11px Arial';
    V.forEach((v, i) => { const col = COLS[i % 2], y = ROWS[Math.floor(i / 2)]; g.fillStyle = '#ffffff'; g.fillText(v.k + '  ' + v.t, col.lx, y + 14); });
    H.stampVer(g);
    const bgId = add({ w: 360, h: 360, alpha: false, rgba: H.pixels(bg), flag: 1 });
    const pv = H.cv(240, 240); pv.getContext('2d').drawImage(bg, 0, 0, 240, 240);
    const pvId = add({ w: 240, h: 240, alpha: false, rgba: H.pixels(pv), flag: 1 });
    widgets.push({ type: 0, sub: 0, x: 0, y: 0, a: bgId });
    widgets.push({ type: 2, sub: 4, x: 180, y: 300, a: 0, b: 1 }); // seconds control
    V.forEach((v, i) => { const col = COLS[i % 2], y = ROWS[Math.floor(i / 2)], r = runs[i]; const e = { type: 7, sub: v.sub || 0, x: col.ax - (v.big ? 10 : 0), y: y - (v.big ? 6 : 0) + 20, a: r.first, b: v.b, n: r.n }; if (v.flag) e.flag = v.flag; widgets.push(e); });
    widgets.push({ type: 6, sub: 1, x: 0, y: 0, a: pvId });
    return { widgets, sprites, fonts, previewSprite: pvId };
  }
  if (HT37.diagFace && HT37.diagFace.addFace) HT37.diagFace.addFace('animprobe', { name: 'HT37_AnimProbe_Face.bin', label: '🎞️ Animation probe (small type 7 variants)', spec: buildSpec });
  HT37.animProbeFace = { buildSpec };
})();
