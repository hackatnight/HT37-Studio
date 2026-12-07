/**
 * @file     js/editor/bg-animation.js
 * @layer    EDITOR (WYSIWYG canvas)
 * @summary  Plays the frame animations (widget type 7) of a loaded .bin in the preview. A full-screen animation (360x360 frames) replaces the
 *           static background; smaller ones (e.g. a 120x120 gear) are drawn at their x,y on top of the background, under the other widgets.
 *           Set up by the "Auto-Assemble" step in js/decompiler/vault.js; used by drawBackground() in js/editor/render.js.
 *           It only applies while the background is still the face's own (an uploaded custom image turns it off).
 *
 * TIMING  The widget's timing value is the high byte of b (0x300 -> 3). The real unit is NOT measured yet (docs/UNKNOWNS.md), so one step is
 *         HT37.bgAnim.unitMs (100 ms by default). Change it from the browser console to compare with the watch, e.g. HT37.bgAnim.unitMs = 60.
 * API  HT37.bgAnim = { set(model, base0Canvas), clear(), frameFor(canvas), drawOverlays(c), toggle(), playing, unitMs, active }
 */
(function () {
  window.HT37 = window.HT37 || {};
  const A = { active: false, playing: true, unitMs: 50, base0: null, full: null, overlays: [], t0: 0 };
  const frameAt = (an, now) => { const n = an.frames.length; return an.frames[A.playing ? Math.floor((now - A.t0) / an.ms) % n : 0]; };

  A.clear = function () { A.active = false; A.hasLayers = false; A.base0 = null; A.full = null; A.overlays = []; ui(); };
  A.set = function (M, base0) {
    A.clear(); if (!M || !M.widgets) return;
    M.widgets.filter((w) => w.type === 7 && w.n > 1).forEach((w) => {
      const frames = []; for (let k = 0; k < w.n; k++) { const s = M.sprites.find((x) => x.id === w.a + k && x.dec && x.canvas); if (s) frames.push(s.canvas); }
      if (frames.length < 2) return;
      const an = { frames, x: w.x, y: w.y, ms: Math.max(30, (w.b >> 8) * A.unitMs), step: w.b >> 8 };
      if (frames[0].width >= 350 && frames[0].height >= 350 && !A.full) A.full = an; // small animations are selectable layers (js/decompiler/vault.js), played by A.tickLayers
    });
    A.base0 = base0 || (A.full && A.full.frames[0]) || null; A.t0 = performance.now(); A.active = !!A.full; A.hasLayers = M.widgets.some((w) => { const f = w.type === 7 && w.n > 1 && M.sprites.find((x) => x.id === w.a && x.dec && x.canvas); return !!f && !(f.canvas.width >= 350 && f.canvas.height >= 350); }); ui();
    if (A.active && typeof log === 'function') log('🎞️ Animated background: ' + (A.full ? A.full.frames.length + '-frame full-screen' : '') + (A.overlays.length ? ' + ' + A.overlays.length + ' small animation(s)' : '') + ' playing in the preview (speed is a guess, see HT37.bgAnim.unitMs).', 'ok');
  };
  /** the picture to draw as the background right now (the given canvas unless it is the animated face's own background) */
  A.frameFor = function (canvas) { return (A.active && A.full && canvas === A.base0) ? frameAt(A.full, performance.now()) : canvas; };
  A.drawOverlays = function (c, canvas) { if (!A.active || canvas !== A.base0) return; const now = performance.now(); A.overlays.forEach((an) => c.drawImage(frameAt(an, now), an.x, an.y)); };
  /** Plays every layer that carries an animation (w.anim = { frames, ms }): picks the frame for this moment. Called before each draw. */
  A.tickLayers = function () { if (typeof widgets === 'undefined') return; const now = performance.now(); widgets.forEach((w) => { if (w.anim) w.spriteCanvas = w.anim.frames[A.playing ? Math.floor((now - A.t0) / w.anim.ms) % w.anim.frames.length : 0]; }); };
  A.toggle = function () { A.playing = !A.playing; if (A.playing) A.t0 = performance.now(); ui(); };

  function ui() { // a small row under "BG Image Control" in the Watch Screen & Background tool
    let row = document.getElementById('bgAnimRow');
    if (!A.active && !A.hasLayers) { if (row) row.style.display = 'none'; return; }
    if (!row) {
      const anchor = document.getElementById('btnDeleteBg'); if (!anchor) return; const host = anchor.closest('.field-row');
      row = document.createElement('div'); row.id = 'bgAnimRow'; row.className = 'field-row';
      row.innerHTML = '<label>Animated background</label><button id="btnBgAnim" type="button" style="width:155px;justify-content:center"></button>';
      host.parentElement.insertBefore(row, host.nextSibling); row.querySelector('button').onclick = A.toggle;
    }
    row.style.display = ''; row.querySelector('button').textContent = A.playing ? '⏸ Pause animation' : '▶ Play animation';
  }
  HT37.bgAnim = A;
})();
