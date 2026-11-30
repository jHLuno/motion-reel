# Styles: named looks with checkable numbers

Pick one at gate 2 and write its name into `style_guide.md`. A named style beats a described one: every entry below
has numbers you can check in a frame or a strip. The style sets the craft rules; the palette and type still come from
the brand or the reference. Effects marked **[fx]** are in `lib/fx.js` (`fx.md`), **[gl]** need the WebGL lane
(`3d.md`), **[blender]** the Blender lane.

Every style inherits the default ban list in `brief.md`. "Signature" = the one move the film is remembered by.

## Software and product

**dark-keynote** (launches of software, AI, dev tools; 25-45 s demo-led or the demo part of a story film)
- Near-black ground (#08-#14 L*), one accent; "if two things are accent-coloured, one is wrong". A problem colour
  that never returns after the turn. Saturated pixels <= 20 %.
- One sans, tight tracking (-1 to -3 %); captions as small UI toasts; numbers set huge.
- Motion: fast-out, one small overshoot (back, s ~1.3); things leave by design, nothing just fades; UI expand and
  collapse start one frame before the beat so the beat frame is ~80 % open.
- Moves: generated accumulation (rows pile up), snap grid, freeze (picture and sound to zero), light reveal <= 1.3 s
  with glint <= 20 % [fx lightReveal], number from glyph noise [fx scrambleNumber], type streams, put-away.
- Sound: two families (problem: detuned, scattered; product: one key, tuned). 2 real silences.
- Signature: the turn (freeze or black) followed by the reveal sound.

**living-screencast** (UI tours of a real product; the product is the star)
- Real screen recordings or the real UI rebuilt from its components. "Don't invent flourishes the product doesn't have."
- Cursor auto-zoom: camera follows the cursor with 0.1-0.2 s lag, push-in 4-8 % on clicks [fx cursor].
- Diegetic title (the product's own window/title bar names the film); spotlight freeze on the key moment.
- The film changes state: empty -> working -> result; never a tour of menus.

**one-shape morph** (UI loops, feature reels; see `spec.md`)
- One element never cut; geometry and colour on `M.loopTrack`; content swaps with a short blur inside the morph.
- An action on every beat (120 BPM); two-spring edges; camera keeps the state at ~60 % of frame.
- Loop: last frame equals first, cursor speed included.

**liquid-glass continuous** (premium launches; "nothing fades, blurs or cuts")
- Every scene is made out of the previous one: flood-and-contract [fx floodContract], iris [fx iris], morph.
- Glass panels: refraction of the scene behind, 1 px rim at 30 %, top specular, 5-10 % fill [fx liquidGlass].
- Banned in this style: crossfades, blur-ins, 3D flips, particles, glows, holds over 1 s.
- Footage, if any, all-intra and awaited per frame (`footage.js`).

**data story** (metrics, launches with a number, explainers of results)
- One chart type per film; real data. Bars and lines draw on springs with 40-60 ms stagger; the key value counts up
  and locks on a downbeat [fx scrambleNumber]; annotation arrives after the value, never with it.
- Light-neutral ground is as viable as dark (light mode median likes were higher in the study).

## Showreels and type

**motion notebook** (showreels that teach their own craft)
- Alternating off-white (#F3F2EF) and charcoal (#1D1E21) sections; accent electric blue (#246BEE), rare coral.
- Heavy tall condensed uppercase; handwritten notes; tiny timecode, keyframe diamonds, easing graphs kept small.
- Each beat names its physics: bouncing dot with onion skin, words performing their verb (STRETCH overshoots, SPIN
  turns edge-on, SNAP "no ease, on purpose"); stagger 45 ms; never the same entrance twice.
- Signature: an easing graph and a moving square that show the same timing.

**kinetic type poster** (manifestos, hooks, lyric cuts)
- 1-3 words per beat at 60-90 % of frame width; one face, two weights; tracking tight; leading 0.85-0.95.
- Words enter by moving: mask wipe, baseline slide, per-letter springs (snappy, 30-45 ms stagger); exits designed.
- Cut on every beat or every 2 beats at 120-130 BPM; one hold on the key word for 2-4 beats.
- Motion blur 8-12 sub-frames on slams.

**editorial grid** (Swiss: brand films, magazines, culture)
- 12-column grid from `L.safe`; flush-left type; one photo or footage block per beat; 2 colours + black.
- Moves are slides along grid lines only; rules (1-2 px lines) draw before the content arrives.

**halftone print** (retro, culture, music; see example `seven-pulls`)
- Earth inks on paper grain; misregistration (2-6 px) snapping into register; dot fields driven by SDFs.
- Burn and ink-bleed transitions; grain at encode.

## Atmosphere

**aurora soft** (wellness, AI assistants, calm brands)
- 3-5 adjacent-hue blobs blurred 80-150 px on 20-40 s loops, 3-5 % noise dither [fx aurora mode 'fields', or 'breath' for one calmer form]; glass cards with
  20-40 px blur, 5-10 % white, 1 px rim at 30 %. Easing soft (base preset), no overshoot on type.
- Danger: it is the default "AI gradient"; use only when the brand is soft, and never as the whole film.

**HUD instrument** (tech, sport, music; see the NERV reference in the research)
- Each plate has one instrument that is a real visualiser of the music (beat, onset, level).
- Linear light with bloom and a tone shoulder [gl], or the 2D light layer [fx lightLayer]; mono type; grain on top.

**hand-drawn boil** (stories, explainers with character)
- Linework reseeded 8-12 times a second with a per-element seed [fx boil]; holds on twos; brush wipes as transitions.
- Depth without 3D: farther is smaller, bluer, paler.

**archival documentary** (voice-over stories; see `for-future` glass reel)
- Footage or stills in floating glass frames, push-in 100->107 %; a moving perspective grid behind spoken lists;
  keywords flip to the accent on the spoken word; typewriter and giant-word pages; negative flicks on 3-6 cuts.
- The voice is the clock: every cut one frame before a word (`voice.md`).

## 3D

**product hero** [gl] or [blender] (devices, app icons, physical products)
- Studio light, soft reflections, one material story (glass, metal, matte).
- Camera: arcs <= 2.5 deg/s, pushes 2-9 %/s, constant speed, enter moving and leave before the move ends.
- Grammar: dark open -> light-sweep reveal -> macro detail -> states -> exploded view snapping on a downbeat ->
  material close-up -> lineup -> name lockup. "No magic product animation."

**shader world** [gl] (backgrounds and interludes: water, galaxies, metaballs, light)
- A fragment shader driven by `uniforms(t)`; HDR, bloom, tone shoulder; one shader per film, used as a world the
  type lives in, never as a screensaver.
