/**
 * @file     js/editor/hand-probe-face.js
 * @layer    Developer test face
 * @summary  "Hand probe" test faces: type 1 (clock hand) widgets with OUR OWN needle sprites (encodePAHand). Every hand sits on its OWN dial (own pivot px,py), so nothing overlaps.
 *           Face 1 (handprobe):  A=1/0 B=1/1 C=1/2 D=1/3 E=1/4 F=1/5 G=1/9 H=1/10 N=1/8(control).
 *           Face 2 (handprobe2): I=1/11 J=1/12 K=1/13 L=1/14 M=1/15 O=1/6 P=1/7 Q=1/16 N=1/8 (O,P = known hour/minute hands, N = seconds = controls).
 *           Findings (Nov 2 2026): N (8) sweeps = seconds; G (9) and H (10) follow the compass heading, opposite each other, slow sweep into place;
 *           F (5) probably ticking seconds; E (4) hour or minute; A (0) red, unclear. I J K L M (subs 11-15) showed NOTHING on v3 (not written off: they may
 *           need a data feed the watch has not received yet, or be other functions) -> face 2 re-tests them next to controls.
 *           Reference readouts on both: clock 2/48 (HH:MM:SS) and heading 3/61.
 */
(function () {
  window.HT37 = window.HT37 || {};
  const R = 34, NW = 21, LEN = 32, TAIL = 8;                       // dial ring radius, needle width, tip-to-pivot length, tail length
  const CENTERS = [[90, 92], [180, 92], [270, 92], [90, 178], [180, 178], [270, 178], [90, 264], [180, 264], [270, 264]];
  const hue = (i) => 'hsl(' + Math.round(i * 360 / 9) + ',100%,55%)';
  function makeSpec(list) {   // list = [{sub, ch}]
    return function buildSpec() {
      const H = HT37.diagFace.helpers, sprites = [], fonts = [], widgets = [], add = (s) => { sprites.push(s); return sprites.length - 1; };
      const dw = 11, gh = 16, gl = [];
      '0123456789:'.split('').forEach((ch) => { const c = H.cv(dw, gh), g = c.getContext('2d'); g.font = '700 14px Arial'; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, dw / 2, gh / 2 + 1); gl.push({ ch: ch.charCodeAt(0), sprite: add({ w: dw, h: gh, alpha: true, rgba: H.pixels(c) }) }); });
      fonts.push(gl);
      const NH = LEN + TAIL;
      const ids = list.map((it, i) => {
        const c = H.cv(NW, NH), g = c.getContext('2d');
        g.fillStyle = hue(i); g.beginPath(); g.moveTo(NW / 2, 0); g.lineTo(NW, 22); g.lineTo(NW / 2 + 2, LEN); g.lineTo(NW / 2 - 2, LEN); g.lineTo(0, 22); g.closePath(); g.fill();   // coloured tip half
        g.fillStyle = '#9a9a9a'; g.fillRect(NW / 2 - 2, LEN, 4, TAIL);                                                                                                         // grey tail
        g.font = '900 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(it.ch, NW / 2, 16); g.fillStyle = '#fff'; g.fillText(it.ch, NW / 2, 16); // big outlined letter
        const rgba = H.pixels(c);
        return add({ w: NW, h: NH, alpha: true, flag: 4, pa: window.encodePAHand(rgba, NW, NH, true), rgba });
      });
      const bg = H.cv(360, 360), g = bg.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 360, 360); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      list.forEach((it, i) => {
        const [cx, cy] = CENTERS[i];
        g.strokeStyle = '#666'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
        g.fillStyle = '#aaa'; g.fillRect(cx - 1.5, cy - R - 3, 3, 7);                      // 12 o'clock mark
        g.fillStyle = hue(i); g.font = '700 14px Arial'; g.fillText(it.ch + ' 1/' + it.sub, cx, cy + R + 15);
      });
      g.fillStyle = '#9ca3af'; g.font = '700 11px Arial'; g.fillText('HAND PROBE (needle up = 12 o\'clock)', 180, 16);
      g.fillStyle = '#fff'; g.font = '700 14px Arial'; g.textAlign = 'right'; g.fillText('HDG 3/61', 178, 334);
      H.stampVer(g);
      const bgId = add({ w: 360, h: 360, alpha: false, rgba: H.pixels(bg), flag: 1 });
      const pv = H.cv(240, 240); pv.getContext('2d').drawImage(bg, 0, 0, 240, 240);
      const pvId = add({ w: 240, h: 240, alpha: false, rgba: H.pixels(pv), flag: 1 });
      widgets.push({ type: 0, sub: 0, x: 0, y: 0, a: bgId });
      list.forEach((it, i) => { const [cx, cy] = CENTERS[i]; widgets.push({ type: 1, sub: it.sub, x: cx - Math.floor(NW / 2), y: cy - LEN, px: cx, py: cy, a: ids[i], b: 0 }); });
      widgets.push({ type: 3, sub: 61, x: 184, y: 320, a: 0, b: 0 });
      widgets.push({ type: 2, sub: 48, x: 136, y: 26, a: 0, b: 1 });
      widgets.push({ type: 6, sub: 1, x: 0, y: 0, a: pvId });
      return { widgets, sprites, fonts, previewSprite: pvId };
    };
  }
  const L1 = [[0, 'A'], [1, 'B'], [2, 'C'], [3, 'D'], [4, 'E'], [5, 'F'], [9, 'G'], [10, 'H'], [8, 'N']].map(([sub, ch]) => ({ sub, ch }));
  const L2 = [[11, 'I'], [12, 'J'], [13, 'K'], [14, 'L'], [15, 'M'], [6, 'O'], [7, 'P'], [16, 'Q'], [8, 'N']].map(([sub, ch]) => ({ sub, ch }));
  if (HT37.diagFace && HT37.diagFace.addFace) {
    HT37.diagFace.addFace('handprobe', { name: 'HT37_HandProbe_Face.bin', label: '🧭 Hand probe 1 (subs 0-5, 9, 10, 8)', spec: makeSpec(L1) });
    HT37.diagFace.addFace('handprobe2', { name: 'HT37_HandProbe2_Face.bin', label: '🧭 Hand probe 2 (subs 11-16 + hour/min/sec controls)', spec: makeSpec(L2) });
  }
  HT37.handProbeFace = { makeSpec };
})();
