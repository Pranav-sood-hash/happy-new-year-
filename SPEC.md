# BUILD: "A New Year, A New Chapter" (2026 → 2027)

You are a creative director and senior frontend engineer. Build a cinematic, interactive New Year greeting web app. It should feel like a short film the visitor can touch, not a website. The attached storyboard image is the visual reference for mood, composition and scene order. Where the image and this text differ, this text wins.

## Operating loop
Work autonomously. First write `PLAN.md` with a checklist of the phases below. Then, for each phase:
1. Implement it.
2. Run `npm run build` and the dev server.
3. Test in the browser at 1440x900 and 390x844. Take screenshots and check the console.
4. Compare with the storyboard and the phase's acceptance criteria.
5. Fix and repeat until every criterion passes with zero console errors.
6. Tick the phase in `PLAN.md`, commit, and continue without asking me.

If the same problem survives 3 attempts, use the simpler approach, note it in `PLAN.md`, and move on. Deadline is tight: the app must be deployable after every phase from Phase 2 onward.

## Stack
Vite, React, TypeScript, GSAP + ScrollTrigger, React Three Fiber (only for particles, lanterns, fireworks and water reflection), Framer Motion (UI only), Zustand, Web Audio API, html-to-image, jsPDF. No backend. Clean, comment-free code with small reusable components.

## Art direction
- Classic romantic winter night: midnight navy `#0B1026`, black `#05060A`, champagne gold `#E8C98A`, amber `#F2A65A`, cream `#F5E9D3`, brown `#6B4A35`, wax red `#9E3B32`.
- Fonts: Cormorant Garamond for headings, Caveat and Dancing Script for handwriting.
- Environments are layered 2D art (generate images if available, otherwise detailed SVG): mountains, peaks, pines, lake, cabin, dock, lanterns, and an original couple silhouette seen from behind.
- No generic templates, heavy gradients, glassmorphism or neon colours.
- No hotlinked assets. Everything lives in the repo.

## Phases

**1. Foundation.** Scene state machine (`loading → world → envelope → editor → lantern → countdown → finale`), design tokens, audio manager, mute and volume control, `src/config.ts` for recipient name, sender name and all copy.
Accept: each scene is reachable with `?scene=name` for testing.

**2. Loading.** Dark screen, stars, 2026 inside a rotating energy ring, loading bar. After about 2s the "6" dissolves into particles and reforms as "7". At 100%, show a "Begin" button that unlocks audio and enters the world.
Accept: no sound before the click; the digit morph is smooth.

**3. World and scroll journey.** Reveal in order: distant mountains, snow peaks, pines, reflective lake, lit cabin, distant fireworks. Snowfall. Left side writes itself by hand: "A new year... / A new beginning... / New dreams... / And beautiful moments waiting to happen." Scroll drives a pinned camera with parallax and controlled zoom toward the lake, ending on a wooden dock with lanterns. Add 4 clickable stars that reveal short romantic or hopeful lines.
Accept: the text never covers key art; scrolling backward works; mobile has its own composition.

**4. Envelope.** Floating cream envelope with wax seal, paper folds and golden light. On click: seal breaks, flap opens, letter slides out. Uploaded photos drift around it as Polaroids.
Accept: works with mouse, touch and keyboard.

**5. Scrapbook editor.** Write a message, upload photos, add stickers, hearts, stars, flowers and doodles, drag, resize, rotate, delete, undo, reorder layers, choose a handwriting font, add signature, date and quote. Accept only JPG, PNG and WebP up to 10 MB, downscale to 1600px, never inject user text as HTML, persist the draft in IndexedDB. "Next" button.
Accept: a refresh restores the draft; all controls work on a phone without page scroll fighting drag.

**6. Lantern.** Letter folds, camera dips beneath the envelope, envelope becomes a glowing sky lantern and rises with smaller lanterns at several depths. Camera follows; landscape fades, sky darkens, stars brighten, music builds.
Accept: one continuous shot with no cuts.

**7. Countdown.** 3, 2, 1, each with a distinct animation, subtle shake and a soft tick. After 1, a warm fireworks burst.

**8. Finale.** "HAPPY NEW YEAR! 2027" written in animated handwriting, fireworks, gold particles, lake reflections, couple silhouette. Play `public/audio/voice.mp3` if present, otherwise use SpeechSynthesis, with play, pause and replay plus captions:
"Happy New Year! Here's to another year of beautiful memories, unexpected adventures, endless possibilities and moments worth remembering. May this year bring you happiness, courage, love and everything your heart has been waiting for. Here's to a new chapter!"
Then show the finished letter as a keepsake with Save as PNG and Save as PDF, and end with: "Some moments are too beautiful to be forgotten. Let's make more of them."
Accept: exported files match the on-screen letter, including photos and fonts.

**9. Polish and ship.** Synthesize wind, lake, firework and soft music with Web Audio unless files exist in `public/audio`. Support `prefers-reduced-motion` (fades instead of camera moves, no shake or flashes). Cap device pixel ratio at 1.5, scale particle counts by device, pause when the tab is hidden, lazy load 3D. Deploy config for Vercel and a short README.
Accept: full run-through on desktop and mobile, about 50+ fps on a mid-range laptop.

## Hard rules
- Every visible button works. No placeholders, no fake features.
- User content survives all scene changes.
- Finish with a report: what was built, what was simplified, and how to deploy.
