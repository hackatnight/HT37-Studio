# To test / to do (running list, kept so future diagnosing does not start from zero). Last updated Nov 2 2026

## Needs a watch test
- Command Survey testing (reminder: start here next time the HT37 project comes up).
- Post-flash sync (js/commands/watch-sync.js): after flashing a bin, do time/date/weather land on the watch? Untested on hardware.
- Gauge probe (type 5 subs): which subs follow what (heading? hour? day? weekday? month?). Flashed? No result recorded yet.
- Hand subs 11-16 drew NOTHING with the data the watch had. Test later against other values: kcal, steps, BPM, distance, sleep, battery, SpO2 (feed the watch data, then flash Hand probe 2 again). Not ruled out.
- Why two ticking hand triplets (subs 0-2 and 3-5)? And which of A/D vs B/E is hour/minute (read at a time where they differ, e.g. 3:20).
- Digit-animation ms counter: does it stay locked over long periods?
- Real size limit of a .bin (known good to about 935 KB; a 1.25 MB build was never flashed).
- Hand sprites wider than 31 px and the 15 vendor hands whose band edge falls inside a token (format not understood).

## Built and confirmed on the watch
- Own hand sprites (encodePAHand), Compass Needle widget on top of the Cyberpunk demo (Nov 2 2026), milliseconds counter (digits method), live local time/date/weather on loaded faces (preview side).

## Built, NOT yet flashed
- Hour / Minute / Seconds hand widgets (js/editor/widgets/clock-hands.js, Nov 2 2026): flash one face with all three on the same pivot and check the sub 2 / sub 5 ticking seconds difference.

## Built, NOT yet flashed (time text)
- Time text widgets (time-text.js): HH:MM:SS 2/48, HH:MM 2/49, blinking 2/51, HH 2/2, MM 2/3, SS 2/4, tens 2/10, ones 2/11, colon 2/50, :MM 2/27, AM/PM 4/6. Check each on the watch; especially whether 2/2, 2/3, 2/10, 2/11, 2/27 obey the watch 12/24 setting and how b=1 (center) behaves with them. Date variants (2/12-2/19, 2/40 etc.) are the obvious next set.

## To build next
- New editor: background designer, frame editor, widgets as data objects, universal toolbar (NEW_EDITOR_DESIGN.md).
- Rotating compass ring (letters that turn) would need a heading-driven picture set: none found yet.
- Own Android app, health tools, GitHub milestone push (ask first), Studio 2 shelved.

## Ideas parked (not decided)
- "Hide the face's own hands" switch for hand widgets placed on a loaded face (otherwise our hands draw on top of the vendor's and both sets show). User is unsure it is needed; keep the idea, build only if wanted. (Nov 2 2026)
