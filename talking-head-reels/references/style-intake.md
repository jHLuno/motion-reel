# Style intake - ask before planning the edit

The look belongs to the user. The pacing and devices belong to the skill. Ask about the first, keep the second.

## Fixed (do not ask)

Something changes every 2-4 s; pauses tightened; big words on the loaded word of each beat; words behind the head;
subtitles timed to speech; the centre stack (nothing in the bottom fifth); camera-move transitions; punch-ins and
wide/tight framing; split screens and inserts that match the words; voice at -14 LUFS; the stills checklist.

## Ask (one message, in the user's language, every new project)

1. **Style or reference**: a reel or brand to follow, or a mood (editorial, minimal, tech, warm, loud).
2. **Accent colour** (big words, highlights) and **text colour**. Dark background for UI inserts.
3. **Fonts**: one for big words, one for the softer accent, one for subtitles. Offer a pair that fits the style.
4. **B-roll**: black-and-white with a few colour shots, or colour. Tint of the black and white if B&W.
5. **Texture**: halftone, grain, vignette - strong, subtle or none.

Offer the default preset as one of the answers ("editorial red": red `#ED3B22`, white, Anton + Didot Bold +
Helvetica Neue, B&W B-roll, halftone). If the user says "decide yourself", propose one concrete set from the subject
and their brand, show it in one line per item, and wait for a yes. For a brand, take colours and fonts from its site.
Reuse a previous project's `style.json` for the same brand without asking again; say that you did.

## Write PROJECT/style.json

```json
{
  "preset": "editorial-red",
  "accent": "#ED3B22",
  "text_color": "#FFFFFF",
  "ui_bg": "#161216",
  "bw_black": "#0E0C0E",
  "bw_white": "#EDE6DE",
  "broll_color": false,
  "fonts": { "anton": "Anton-Regular", "serif": "Didot-Bold", "didot": "Didot", "sub": "HelveticaNeue-Medium" },
  "font_files": [],
  "look": { "halftone_opacity": 24, "vignette": 42, "grain": 4 }
}
```

- The font keys are **roles**, kept under their historical names: `anton` = big display words, `serif` = accent,
  `didot` = thin accent, `sub` = subtitles and labels. Values are PostScript names.
- Fonts installed on the Mac are found by name, and so are the 237 open-licence families that ship with motion-reel
  (`~/.agents/skills/motion-reel/fonts`: look at `fonts/specimen-*.jpg`, pick by eye, put the PostScript name from
  `fonts/catalog.json` here; most have Cyrillic). A downloaded font file goes in `font_files` (path relative to the
  project). Download fonts only with the user's OK, from a source with a clear licence.
- `"broll_color": true` keeps footage in colour (a clip can still set `"color": false`). `"halftone": null` inside
  `look` removes the halftone; set `vignette` / `grain` to 0 to remove them.
- In `edl.json` write colours as `"accent"` or `"text"`, not hex, so a style change is one edit. Do not repeat
  style.json keys in the EDL: the EDL wins over style.json.

## Check the fonts against the language - before any render

```bash
python3 scripts/style_check.py DIR --text "Пример фразы на языке ролика"
python3 scripts/style_check.py --find oswald --text "Пример"     # search installed fonts
```

Any `MISS` line is a blocker. Known gap: the default **Anton and Didot (regular) have no Cyrillic**; `Didot-Bold`
and `HelveticaNeue-Medium` do. For Russian or Kazakh big words pick a heavy face that passes the check (installed:
`Impact`, `SFProDisplay-Bold` where present; or a condensed Cyrillic font the user approves downloading, such as
Oswald). Run the check again after the transcript exists, so every real word is covered.

## Adapting the rules to the chosen style

In `style-guide.md`, read "red" as the accent, "white" as the text colour, "Anton" as the display role, "Didot" as
the accent role, "Helvetica Neue" as the subtitle role. Sizes were tuned for Anton, a narrow face: a wider font
needs a smaller size or a shorter word, so check the stills.
