---
videomd: 1
part: packaging
tokens: 417
---

## Packaging layer (subtitles / styled text / stickers / sound-effect hits)

- text label ×3 (1 of them follow an object): "Productivity", "CalendarView B", "Day"
- Stickers / GIFs: 静态贴纸 ×2; seen by the VLM without a frame grab, needs checking
- SFX hits on: sticker in ×1, text label in ×1, cut ×1

**text timeline (3 rows)**

| Time | Kind | Text | Style | In / out | SFX |
|---|---|---|---|---|---|
| 3.00–4.90s | text label · follows an object | Productivity | white text, cyan box, line height 6.9% (about 74px) | type-on / hard out | — |
| 3.00–4.70s | text label | CalendarView ⏎ Boards | blue text, keywords highlighted in blue, line height 3.1% (about 34px) | type-on / slide out | — |
| 4.50–4.60s | text label | Day | white text, line height 1.5% (about 17px) | hard in / hard out | ding |

**Stickers / GIFs / picture-in-picture**

| Time | Kind | Position | Motion | Confidence | Crop |
|---|---|---|---|---|---|
| 0.50–3.00s | 静态贴纸 | Floating around center text | static | seen by VLM | — |
| 16.50–17.50s | 静态贴纸 | Bottom right of CTA button | static | seen by VLM | — |

**Text effects seen by the VLM (4)**

- 1.0s 标题「Forget switching between multiple tools!」Bold sans-serif, dark navy text, centered 滑入
- 3.5s 标签「Productivity」Clean white sans-serif next to a toggle switch 弹出
- 16.0s 标题「www.startinfinity.com」Dark navy sans-serif, center screen 滑入
- 16.0s 花字「Get Lifetime Membership」White sans-serif on purple rounded rectangle button 弹出

- Remake: styled version in `packaging/overlays.ass`; find matching stickers and GIFs in an asset library
