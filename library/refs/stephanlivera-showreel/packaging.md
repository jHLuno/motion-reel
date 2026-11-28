---
videomd: 1
part: packaging
tokens: 757
---

## Packaging layer (subtitles / styled text / stickers / sound-effect hits)

- 9 subtitle lines (top, up to 1 rows): black text, keywords highlighted in grey, line height 1.8%; entrance: hard in×5, type-on×1, slide in×1, scale pop×1; bounce / colour-change motion inside lines
- text label ×1: "FP"
- Stickers / GIFs: animated sticker / GIF ×1
- SFX hits on: subtitle in ×2, cut ×1
- Placed by spoken line ×1 (with new wording they follow the line, not the old second): animated sticker / GIF → 0.1s into "EASING"
- 1 persistent layers (unchanged across cuts: lay each on once for its span, not per shot): animated sticker / GIF 3.6–6.1s

**text timeline (10 rows)**

| Time | Kind | Text | Style | In / out | SFX |
|---|---|---|---|---|---|
| 0.40–3.30s | subtitle | IDENTITY | white text, line height 1.8% (about 20px) | type-on / fade out | — |
| 2.00–6.60s | subtitle | 2026 | grey text, line height 1.5% (about 17px) | slide in (bounces / changes colour midway) | impact |
| 3.50–5.10s | subtitle | EASING | black text, line height 1.9% (about 21px) | hard in / hard out | click |
| 5.50–7.50s | subtitle | 03 - MORPHING | white text, keywords highlighted in blue, line height 2.1% (about 22px) | hard out (bounces / changes colour midway) | — |
| 8.00–8.60s | subtitle | 2026 | black text, keywords highlighted in grey, line height 1.7% (about 19px) | pop / hard out | — |
| 8.00–8.10s | subtitle | REEL | black text, keywords highlighted in grey, line height 1.4% (about 15px) | hard in | — |
| 8.00–8.30s | text label | FP | black text, keywords highlighted in grey, line height 1.0% (about 10px) | — | — |
| 9.80–11.30s | subtitle | 05-DEPTH | white text, line height 1.9% (about 21px) | hard in / hard out | — |
| 11.50–13.10s | subtitle | 06-KINETIC TYPE | black text, keywords highlighted in green, line height 2.2% (about 24px) | hard in / hard out | — |
| 13.50–15.00s | subtitle | FIN | black text, keywords highlighted in red, line height 1.5% (about 17px) | hard in | — |

**Stickers / GIFs / picture-in-picture**

| Time | Kind | Position | Motion | Confidence | Crop |
|---|---|---|---|---|---|
| 3.60–6.10s | animated sticker / GIF | x45% y46% w10% h18% | animated | medium (unchanged across a cut) | `packaging/sticker_01.jpg` |

| Time | Layer | Spoken line |
|---|---|---|
| 3.60s | animated sticker / GIF | 0.1s into "EASING" |

**Text effects seen by the VLM (4)**

- 1.88s 标题「CLAUDE」Heavy bold sans-serif black text on crimson background 缩放
- 3.5s 标题「Six ways to get from A to B.」Editorial serif header with technical monospace subtext 无
- 11.25s 花字「NEVER」Bold outlined and filled kinetic repetition typography 滑入
- 13.1s 标题「CLAUDE motion designer」Heavy sans-serif logo text with elegant italic serif subhead 弹出

- Remake: import `packaging/subtitles.srt` into your editor and replace the words; styled version in `packaging/overlays.ass`; find matching stickers and GIFs in an asset library
