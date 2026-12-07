# How to make a new real watch widget (recipe, Nov 1 2026)

A "real" widget is a card in Add Widget Layer whose pictures and widget entries are written into the .bin. The Milliseconds Counter
(js/editor/widgets/ms-counter.js, about 100 lines) is the smallest complete example; Bluetooth Link and Forecast are others.

1. **Know the watch widget.** Which (type, sub) does it use, which pictures does it need (frames, glyphs), and what drives it (the watch's own value,
   the face's time, a timer)? Put findings in docs/UNKNOWNS.md. Measured so far: type 7 sub 0 animations are TIMER driven (frame time = (b>>8) x ~50 ms, sub 1 draws nothing);
   gauges (type 5) are VALUE driven (frame = a + round(percent/10)); number widgets (2/3) print the watch's value with a font of glyph pictures.
2. **Copy ms-counter.js.** Keep four functions: `sizeOf(w)` (box in px), `build(opts, add, ox, oy)` (draw each picture into a canvas, call `add({w,h,alpha,rgba})` for each,
   return `{ widgets:[{type,sub,x,y,a,b,n}], fonts:[], size }`), `draw(c, w)` (preview, centered on 0,0) and the `register({...})` call.
3. **Options (always).** `defaults` + a `controls` list: font (HT37.fonts.LIST + "any Google font"), size, bold, color(s), plus widget-specific ones. The inspector builds itself from `controls`.
4. **Load it** in index.html after bluetooth.js. Test: `addWidget('yourtype')`, `rebuildActiveBin()`, parse the result with `parseTopstepBin`.
5. **Flash and film it.** Update the notes with what the watch really did.

Works on blank faces AND loaded faces (face-project.js appends real widgets to a loaded face, keeping all original entries byte for byte).
Idea for the new editor: describe widgets as data (type/sub, picture generator, options) so this recipe becomes one small object per widget instead of one file.
