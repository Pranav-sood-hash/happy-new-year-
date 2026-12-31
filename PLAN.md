# Execution Plan — "A New Year, A New Chapter" (2026 → 2027)

Note: No `storyboard.png` was provided in the workspace or chat attachment; visual direction, composition, and scene order strictly follow `SPEC.md` and `SCENES.md`. All application source files must remain clean, modular, and comment-free, with zero hotlinked assets.

## Phase 1 (0): Foundation
- [x] Initialize Vite + React + TypeScript project with local dependencies (`gsap`, `three`, `@types/three`, `@react-three/fiber`, `framer-motion`, `zustand`, `html-to-image`, `jspdf`, `@fontsource/cormorant-garamond`, `@fontsource/caveat`, `@fontsource/dancing-script`)
- [x] Create design tokens (`#0B1026`, `#05060A`, `#E8C98A`, `#F2A65A`, `#F5E9D3`, `#6B4A35`, `#9E3B32`) and local font imports
- [x] Create `src/config.ts` containing `recipientName`, `senderName`, and all scene copy
- [x] Create Zustand store with scene state machine (`loading → world → envelope → editor → lantern → countdown → finale`) and `?scene=name` query parameter routing
- [x] Create Web Audio `audioManager` plus persistent HUD mute and volume controls
- [ ] Verify all `?scene=name` routes and controls in the browser at `1440x900` and `390x844` with zero console errors
- **Acceptance check:** `npm run build` succeeds; every scene is directly reachable via `?scene=name` on desktop `1440x900` and mobile `390x844` with zero console errors.

## Phase 2 (Scene 1): Final moments of 2026 (Loading)
- [x] 0.0s black screen with tiny twinkling stars and floating particles fading in
- [x] 0.5s centered large `2026` with warm gold glow, tilted 3D rotating energy ring of light & sparks, thin gold loading bar with `Loading...` and a small heart, subtle continuous camera push-in
- [x] 2.0s only the `6` breaks into swirling particles and reforms into `7` while the ring flares once
- [x] At 100%, reveal `"Begin"` button; clicking unlocks Web Audio, expands the ring past the screen, and enters `world`
- **Acceptance check:** Zero sound plays prior to clicking `"Begin"`; `6 → 7` digit morph and ring flare/expansion are smooth; verified at `1440x900` and `390x844` with zero console errors.

## Phase 3 (Scenes 2–3): Entering a new world & Journey to the lake
- [x] Layered 2D winter landscape art revealed ~0.6s apart in order: distant mountains, snow peaks, dark pines, reflective lake, cabin with warm flickering windows, small distant fireworks
- [x] R3F two-depth light snowfall and gentle reflective water ripples
- [x] Stroke-by-stroke, line-by-line animated handwriting on calm left third (or sky on mobile): `"A new year... / A new beginning... / New dreams... / And beautiful moments waiting to happen."` + soft `"Scroll down"` hint
- [x] GSAP + ScrollTrigger pinned camera: 0–30% foreground pines part & leave frame; 30–60% slow parallax zoom toward lake while text fades; 60–100% wooden dock enters from below, lanterns light one by one, settling at dock's end
- [x] Backward scroll reverses cleanly; 4 twinkling clickable/tappable stars reveal short romantic/hopeful lines
- **Acceptance check:** Left text stays readable and never covers key art on desktop (`1440x900`) or mobile (`390x844`); backward scroll reverses cleanly; 4 stars work; zero console errors.

## Phase 4 (Scene 4): Magical envelope
- [x] Floating cream envelope over the water at dock's end with SVG paper grain, wax red seal, airmail edge, golden glow, white flowers, and moving light trail
- [x] Pointer/touch bob and subtle tilt toward pointer; uploaded photos drift around as Polaroids
- [x] On click, tap, or `Enter`/`Space`: wax seal cracks, flap opens in 3D, letter slides up, unfolds, and expands into `editor`
- **Acceptance check:** Full interaction works via mouse, touch, and keyboard on `1440x900` and `390x844` with zero console errors.

## Phase 5 (Scene 5): Scrapbook letter editor
- [x] Aged cream scrapbook page with decorative tape and soft paper shadows
- [x] Tools: message plain-text input, photo upload as Polaroids, stickers (`hearts`, `stars`, `flowers`, `doodles`), signature drawing pad / handwritten signature, date, quote, 3 handwriting fonts (`Caveat`, `Dancing Script`, `Cormorant Garamond`)
- [x] Drag, resize, rotate, reorder layers, delete, and undo for every scrapbook item; desktop side toolbar and mobile bottom drawer (`touch-action: none` on canvas so drag never fights page scroll)
- [x] Strict JPG/PNG/WebP under 10 MB validation, offscreen downscale to max `1600px`, plain-text rendering only, autosave/restore in IndexedDB, working bottom-right `"Next"` button
- **Acceptance check:** Refresh mid-edit restores draft and canvas items; invalid/oversized files show error; large valid photo downscales <= 1600px; mobile drag & controls work cleanly with zero console errors.

## Phase 6 (Scenes 6–7): Sky lantern & Transition to midnight
- [x] Continuous ~7s shot: letter folds in thirds into the envelope, camera dips underneath it, paper swells into a glowing sky lantern with flickering flame, rises with golden trail alongside smaller R3F lanterns at multiple depths
- [x] Continue seamlessly into midnight: landscape sinks out of view, sky deepens to near black, more stars appear, lanterns shrink into warm distant dots, music swells, ending on a 1s still quiet sky before `countdown`
- **Acceptance check:** Single continuous shot with zero cuts or flashes on desktop and mobile; zero console errors.

## Phase 7 (Scene 8): Countdown
- [x] Display `3`, `2`, `1` large and centered inside a gold ring for 1s each with distinct animations (`3` draws in light, `2` assembles from particles, `1` rushes toward camera & bursts), soft tick sound, and subtle shake (disabled under reduced motion)
- [x] After `1`, warm wide fireworks bloom with muffled boom transitioning into `finale`
- **Acceptance check:** Distinct `3`, `2`, `1` animations, ticks, and fireworks burst verified on desktop and mobile with zero console errors.

## Phase 8 (Scene 9): Grand finale
- [x] Animated gold handwriting `"Happy New Year!"` followed by `"2027"`
- [x] Behind it: layered R3F fireworks in gold, rose, and violet, falling gold particles, lake reflections, distant village lights, and original couple silhouette seen from behind
- [x] Voiceover (`public/audio/voice.mp3` or `SpeechSynthesis` fallback) with Play, Pause, Replay, synchronized captions, and automatic music ducking while voice plays
- [x] Finished keepsake letter view with working Save PNG (`html-to-image`) and Save PDF (`jsPDF`) matching on-screen layout, closing line `"Some moments are too beautiful to be forgotten. Let's make more of them."`, and Replay button preserving the letter
- **Acceptance check:** PNG and PDF exports accurately match on-screen letter including photos and fonts; voice controls and captions work; Replay keeps the letter; zero console errors.

## Phase 9: Final pass, Polish and ship
- [x] Full Web Audio procedural layers (wind, lake, firework, soft music with `public/audio/` override)
- [x] `prefers-reduced-motion` support (fades instead of camera moves, no shake or flashes), DPR capped at `1.5`, device-scaled particle counts, pause on hidden tab, lazy-loaded 3D
- [x] `vercel.json` deploy config added (`README.md` omitted per `.md` lock)
- [ ] Full end-to-end QA across `1440x900`, `390x844`, mouse, touch, keyboard, reduced motion, muted audio, large photo, invalid file, mid-edit refresh, exports, and ~50+ fps check
- **Acceptance check:** Production build passes, zero console errors across the full journey, all QA checks green.
