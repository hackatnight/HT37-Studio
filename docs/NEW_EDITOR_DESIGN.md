# New editor design notes (decisions by the user, Nov 1 2026)

Goal: a clean, uncluttered editor that REPLACES the classic one (index.html stays as the fallback). Studio 2 (editor2.html) is shelved; this file is the plan for the next try.
Proven building blocks already in the tool: real widgets as cards with options (ms counter, Bluetooth, Forecast), adding real widgets to a loaded face (face-project.js composeOnLoaded),
raw-entry / pre-encoded-picture builder (face-builder.js), live local values (local-data.js), post-flash sync (watch-sync.js).

## 1. Start with a background designer (step 1 of every new face)
Pick the base: plain black, any color, gradient, an uploaded image, or a pattern/theme. This is its own small editor, not a layer among layers.
Everything that never moves is drawn into it later (see 2).

## 2. Static vs dynamic: flatten the static things into the background
Every element is marked STATIC (a line, box, circle, label, logo, ring, grid ...) or DYNAMIC (needs the watch to change or move it: numbers, hands, gauges, icons, animations).
- STATIC elements are painted into the background picture on Flash / Export. One 360x360 picture instead of a sprite per shape: fewer pictures, fewer widget entries (cap 100), less overhead (12-byte table entry + header each), and the editor can keep them as editable objects until export.
- DYNAMIC elements become real widgets with their own pictures.
Rules and cautions (found while building the Cyberpunk face):
- Only static elements that sit BELOW every dynamic widget can be flattened. A static element drawn above a dynamic one must stay its own picture (the background is the bottom layer). The editor should show this and offer "move below" or "keep as picture".
- With an ANIMATED background every frame is a full picture: flattening a static element repeats it in all N frames (cost x N). The editor must show the size estimate and offer: flatten into all frames, or keep as one small picture on top (cheaper when N is large).
- Flat colors and simple shapes compress very well (the PA picture format is run-length); photos and gradients do not. Show the running file size (known-good up to about 935 KB; the real limit is not found yet).
- The app preview picture (240x240) is made from the finished background.

## 2b. Animated backgrounds as frames of editable objects (user decision, Nov 1 2026)
The background designer is a frame editor. Frames are lists of objects (lines, boxes, circles, text, images ...), never flattened pictures while editing.
- Buttons: Next frame, Previous frame, Duplicate to next frame (copies every object of this frame into a new next frame, ready to nudge), Add blank frame, Delete frame, Play / Pause, speed.
- Onion skin: the previous frame's objects are shown faded behind the current frame so movement is easy to line up.
- Objects can be marked "on every frame" (edited once, appears in all frames) or "this frame only".
- ONE frame = NO animation: export the single flattened background, no type 7 entry. An animation is only created once a second frame exists.
- Export (flattening happens here, not while editing): each frame is rendered to a picture. Every frame is a full 360x360 opaque picture, so N frames cost about N x one background.
  Size saver (the editor should do this automatically and show the saving): compare the frames, keep everything that is IDENTICAL in all of them in the one static background,
  and export only the CHANGING areas as small animated pictures (type 7 sub 0, same method as the Milliseconds Counter). A blinking light or a moving needle then costs a few KB instead of N full frames.
  When almost the whole screen changes (a full-screen tunnel) the full-frame method is the only one and costs N x the background.
- Timing: each animation has its own speed: frame time = max(1, b>>8) x 50 ms, measured (timing probe, Nov 1 2026). Only the high byte of b matters, the minimum is 50 ms, the maximum about 12.75 s. Equal-speed animations stay in phase. No per-frame duration has been found (the entry has one timing field): to hold a frame longer, duplicate it.
  Each changing area is its own animation entry (widget cap 100); areas that move together should be merged into one box to save entries.
- Show the size estimate (full-frame vs changed-areas) before export. Frame count limit is 255 (one byte), but the file size limit is the real one.

## 3. Widgets are data, not code files
One small object per widget: { watch widget (type, sub), picture generator, options, preview }. The inspector builds itself from `options`. Recipe and the current code-file version: docs/NEW_WIDGET_RECIPE.md.
Every widget has options (font, size, bold, colors, style, layout variants), as already required.

## 4. Compass widget (DONE as a needle widget Nov 2 2026; this section is the older plan)
UPDATE Nov 2 2026: the Hand probe found hand subs 9 and 10 follow the compass, so the compass is a real needle widget (js/editor/widgets/compass-needle.js: ring baked into the background + a hand). The picture-set idea below is only needed for a ROTATING ring (letters that turn); the needle itself is solved.
Options planned: style = full circle/rose, or letters only (N E S W), or eight directions (N NE E SE S SW W NW), or just the current direction letter(s); size, font, colors, needle on/off.
Eight directions = 8 pictures (45 degree steps); 16 or 36 pictures only if the watch accepts that many. This only works if some picture-set/gauge widget is driven by the heading:
see "Gauge probe" (js/editor/gauge-probe-face.js). Type 7 animations are timer driven (frame = time), so they cannot follow the heading. Until a driven widget is found the heading is only the number 3/61.

## 5. Other decisions
- Widgets can be added to a loaded face as well as a blank one (done in the classic editor, port it).
- Keep every existing safety rule: nothing is sent to the watch without the user's go; screaming logs stay; first-time-friendly wording; US units and 12-hour clock by default.
- Live preview uses real local data (clock, battery, weather) and the sensor sliders; the watch shows the watch's own values.

## 6. Tools, objects, custom widgets, effects (user thoughts, Nov 1 2026, with decisions)
- LAYOUT: a toolbox on the side (like Paint / Photoshop) and a contextual properties panel that shows only what the SELECTED object supports; tools or fields that do not apply are grayed out. The panel changes when you click another object.
- OBJECT KINDS (shown with a small badge in the layer list): (a) drawing object (line, box, circle, text, image: fully editable on the canvas, flattened into the background at export if static);
  (b) watch widget instance (number, hands, gauge, icon, animation: placed and styled through its options, pictures made by its generator); (c) custom widget (user designed, see next).
- CUSTOM WIDGET button: opens a small widget designer (a sub-editor, like "edit smart object"): its own canvas, objects and FRAMES (same frame editor as the animated background: next / previous / duplicate frame, onion skin, play). Saved widgets appear in Add Widget Layer like the built-in ones.
- EFFECTS on text and shapes (we draw our own pictures): fill (solid / gradient), stroke, glow, neon (stroke + glow), shadow, per-letter color. Each effect shows its file-size cost (the Cyberpunk demo avoided blur because blurred pictures compress badly).
- VALUE-DRIVEN WIDGETS (bars, gauges, heading pictures): the watch picks one of N pictures from a value (gauges: 11 pictures for 0-100 %). The designer offers (1) generators (segmented arc, bar, ring: design the empty and full state, the editor makes the steps) or (2) manual: edit every frame by hand with the frame editor. If a widget is made static (no changing picture) nothing is generated for it: it is flattened into the background. No picture = no sprite.
- PICTURE ORDER IN THE .BIN: no global order has been found to matter. What matters: frames of one widget are CONSECUTIVE pictures (animations, gauges, picture sets), font glyphs are referenced by id, the preview picture id is in the header, widget entries are in draw order. The compiler (js/dfu/face-builder.js) assigns ids in the order the editor adds pictures: keep using the same method that built the Cyberpunk demo. (An earlier suspicion that pictures added after the preview picture broke the milliseconds digits was wrong: the cause was type 7 sub 1.)
- COPY / PASTE / DUPLICATE: Ctrl+C, Ctrl+V, Ctrl+D on one object or a multi-selection / group (the existing duplicate button does part of this). Multi-select with Shift-click and rubber band. Group / ungroup.
- REFERENCE CODE (MIT licensed, checked on GitHub Nov 1 2026): jspaint (https://github.com/1j01/jspaint, plain JavaScript, no build step: toolbox / color box / undo history conventions), klecks (https://github.com/bitbof/klecks, TypeScript with a build step: layers, brushes, selection, text, gradient, WebGL filters), paint.js (https://github.com/squarific/paint.js, small jQuery drawing library). These are pixel painting apps; our editor is an OBJECT editor (objects stay editable until export). Use them to learn how selection, layers, undo and tool panels work and, for a future pixel-edit mode, maybe port parts (keep the MIT notice). An object-canvas library (e.g. Fabric.js, Konva: check license and size before adopting) may suit the object editor better than a paint app; decide with a small prototype.


## 7. Hands as widgets, and the universal toolbar (user decisions, Nov 2 2026)
- Every hand is a widget with its own look options, built the same way as the compass needle: Hour (sub 6), Minute (sub 7), Seconds sweeping (sub 8) or ticking (subs 2 / 5), compass north needle (sub 10), heading pointer (sub 9). Our own encoder (js/dfu/hand-codec.js) draws every hand, no vendor art.
  Options planned for every hand: style (baton, arrow, leaf, line with tail, skeleton, custom drawing), length, width, tail length, colors, center dot, shadow/outline. Hour, minute and seconds share ONE pivot (a dial center) in the editor; moving the center moves all of them.
- The NEW editor does not give every widget its own set of formatting controls. It has ONE universal toolbar that acts on the selected widget (size, color, font, effects ...), and each widget type only declares which of those tools apply (like the data-object widgets in section 3). Compass needle, hands, numbers and pictures all use the same toolbar. The classic editor keeps the per-widget inspector options until then.
