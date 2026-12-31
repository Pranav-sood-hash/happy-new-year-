# Scene-by-Scene Prompts: New Year 2027

## 0. Foundation
Read SPEC.md and storyboard.png. Set up Vite + React + TypeScript with GSAP, ScrollTrigger, React Three Fiber, Framer Motion, Zustand.
Create: a scene state machine, `?scene=name` for testing, colour tokens (navy `#0B1026`, gold `#E8C98A`, amber `#F2A65A`, cream `#F5E9D3`, wax red `#9E3B32`), fonts (`Cormorant Garamond`, `Caveat`, `Dancing Script`), a Web Audio manager with mute and volume, and `src/config.ts` holding names and all copy.
Clean, comment-free code. No placeholders.

## 1. Final moments of 2026
Build the loading scene.
0.0s: black screen, tiny stars and floating particles fade in.
0.5s: a large "2026" appears centred with a warm gold glow.
An energy ring of light and sparks rotates around it, tilted in 3D. A thin gold loading bar fills below, with "Loading..." and a small heart.
2.0s: only the "6" breaks into particles that swirl and reform as "7". The ring flares once.
The camera pushes in very slightly throughout.
At 100%: a "Begin" button fades in. Clicking it unlocks audio, the ring expands past the screen and reveals scene 2.

## 2. Entering a new world
Build the winter landscape as layered art, revealed one after another about 0.6s apart: distant mountains, snow peaks, dark pines, reflective lake, cabin with warm flickering windows, small distant fireworks.
Add light snowfall in two depths and gentle water ripples that reflect the lights.
On the left, write this by hand, stroke by stroke, line by line: "A new year... / A new beginning... / New dreams... / And beautiful moments waiting to happen."
Keep the left third calm so text stays readable. On mobile, place the text in the sky.
Finish with a soft "Scroll down" hint.

## 3. Journey to the lake
Make scrolling drive a pinned camera, not a normal page.
0-30%: foreground pines slide apart and leave the frame.
30-60%: slow zoom toward the lake, layers moving at different speeds, text fades out.
60-100%: a wooden dock enters from below, lanterns light one by one, the camera settles at the dock's end.
Scrolling backward must reverse cleanly. Add 4 twinkling stars; tapping one shows a short romantic or hopeful line.

## 4. Magical envelope
At the dock's end, a cream envelope floats over the water with paper grain, red wax seal, airmail edge, soft golden glow, white flowers and a moving light trail.
It bobs and tilts toward the pointer.
On click or Enter: seal cracks, flap opens in 3D, letter slides up, unfolds and grows into the editor.
Uploaded photos later float around it as Polaroids.

## 5. Scrapbook letter editor
Build a scrapbook page on aged cream paper with tape and shadows.
Tools: message text, photo upload as Polaroids, stickers (hearts, stars, flowers, doodles), signature drawing, date, quote, 3 handwriting fonts.
Every item can be dragged, resized, rotated, layered, deleted and undone.
Desktop: toolbar at the side. Mobile: bottom drawer.
Accept only JPG, PNG, WebP under 10 MB, downscale to 1600px, render user text as plain text, autosave to IndexedDB.
"Next" button at bottom right. Every button must work.

## 6. Sky lantern
On Next, play one continuous shot, about 7s:
the letter folds in thirds into the envelope, the camera dips underneath it, the paper swells into a glowing paper lantern with a flickering flame, it rises with a golden trail, and many smaller lanterns lift off at different depths.
The camera follows the main lantern upward. No cuts and no flash.

## 7. Transition to midnight
Continue the same shot: the landscape sinks out of view, the sky deepens to near black, more stars appear, lanterns shrink into distant warm dots, and the music swells. End on a still, quiet sky for 1s.

## 8. Countdown
Show 3, 2, 1 large and centred inside a gold ring, 1s each, each distinct:
3 draws itself in light, 2 assembles from particles, 1 rushes toward the camera and bursts.
Add a soft tick and a tiny shake. After 1, a warm, wide fireworks bloom with a muffled boom.

## 9. Grand finale
"Happy New Year!" writes itself in large gold handwriting, then "2027".
Behind it: layered fireworks in gold, rose and violet, falling gold particles, lake reflections, village lights, and an original couple silhouette seen from behind.
Play `public/audio/voice.mp3`, or SpeechSynthesis if missing, with play, pause, replay and captions. Voice text is in `SPEC.md`. Lower music while the voice plays.
Then show the finished letter as a keepsake with Save PNG and Save PDF that match the screen.
Last line: "Some moments are too beautiful to be forgotten. Let's make more of them." Add a Replay button that keeps the letter.

## Final pass
Run all scenes end end-to-end. Fix jarring transitions, respect `prefers-reduced-motion`, keep 50+ fps, confirm no console errors, and prepare the Vercel deploy.
