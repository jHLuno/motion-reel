# Fonts

1113 faces in 237 families, copied from the media pack: only fonts whose own licence field says they may be
redistributed (SIL OFL, Apache 2.0, CC0, CC BY 4.0, ParaType Free Font). Fonts with no licence or a commercial one
stay in the local pack (`assets.mjs find fonts`) and are never committed here.

Pick one by eye: open the specimen pages, then `node scripts/assets.mjs find fonts <words> [--cyrillic]` for the files.
`catalog.json`: one entry per face (file, family, style, PostScript name, weight, tags, cyr, license). Tags come from
the font itself (OS/2 class, panose, width) and its name: sans, serif, display, script, mono, condensed, wide, slab,
pixel, variable. `cyr` = the whole Russian alphabet is there.

## Specimens

- [specimen-1.jpg](specimen-1.jpg): 3270 Condensed … Clear Sans
- [specimen-2.jpg](specimen-2.jpg): Clear Sans Medium … Grotesk
- [specimen-3.jpg](specimen-3.jpg): Gugi Cyrillic … Metro
- [specimen-4.jpg](specimen-4.jpg): Minipax … Play
- [specimen-5.jpg](specimen-5.jpg): Playfair Display … STIX Two Text
- [specimen-6.jpg](specimen-6.jpg): Strong … Zhizn

## Families

| Family | Faces | Tags | Cyrillic | Licence |
|---|---|---|---|---|
| 3270 Condensed | 1 | condensed mono | yes | ofl |
| 3270 Semi-Condensed | 1 | condensed mono | yes | ofl |
| 3D Isometric | 2 | display | yes | ofl |
| ABeeZee | 2 |  |  | ofl |
| Abibas | 1 | display | yes | ofl |
| Acari Sans | 5 | sans | yes | ofl |
| Advent Pro | 18 |  | yes | ofl |
| Advent Pro Expanded | 17 | wide | yes | ofl |
| Advent Pro ExtraExpanded | 18 | wide | yes | ofl |
| Advent Pro SemiExpanded | 2 | wide | yes | ofl |
| Advent Pro UltraExpanded | 18 | wide | yes | ofl |
| Alegreya Sans | 12 | sans | yes | ofl |
| Alegreya Sans SC | 9 | sans | yes | ofl |
| Alumni Sans | 17 | sans | yes | ofl |
| Amatic SC | 2 |  | yes | ofl |
| Anka/Coder | 2 | mono sans serif | yes | ofl |
| Anka/Coder Condensed | 2 | condensed mono sans serif | yes | ofl |
| Anka/Coder Narrow | 4 | condensed mono sans serif | yes | ofl |
| Anonymous Pro | 4 | mono serif | yes | ofl |
| ARCO Cyrillic | 1 |  | yes | ofl |
| Argentum Sans | 18 | sans | yes | ofl |
| Argentum Sans VF | 2 | sans variable | yes | ofl |
| Arsenal | 4 |  | yes | ofl |
| Arturito Slab | 1 | slab | yes | ofl |
| Avrile Sans Condensed | 2 | condensed sans | yes | ofl |
| Bad Script | 1 | script | yes | ofl |
| Banana Brick | 1 | sans | yes | ofl |
| Bebas Neue | 5 |  | yes | ofl |
| Bert Sans | 11 | sans | yes | apache |
| Black And White Picture | 1 |  | yes | ofl |
| Bluu Next | 1 |  | yes | ofl |
| Bondi | 1 |  | yes | ofl |
| BOWLER | 1 |  | yes | ofl |
| Brahms Gotisch Cyr | 1 |  | yes | ofl |
| Brygada 1918 | 8 |  | yes | ofl |
| Bubblez Graffiti | 1 |  | yes | ofl |
| Caesar Dressing Cyrillic | 1 |  | yes | ofl |
| Cakra | 1 |  | yes | ofl |
| Caveat | 4 |  | yes | ofl |
| Clear Sans | 4 | sans | yes | apache |
| Clear Sans Medium | 1 | sans | yes | apache |
| Clear Sans Thin | 1 | sans | yes | apache |
| Coiny 2.0 | 1 | serif | yes | ofl |
| Comfortaa | 5 |  | yes | ofl |
| Constantine | 1 |  | yes | ofl |
| Cormorant | 5 |  | yes | ofl |
| Cormorant Infant | 2 |  | yes | ofl |
| Cornerita | 4 | sans | yes | ofl |
| Creepster Cyrillic | 1 |  | yes | ofl |
| Cunia | 1 |  | yes | ofl |
| Cuprum | 5 |  | yes | ofl |
| Cursyger | 1 |  | yes | ofl |
| DatCub | 3 |  | yes | ofl |
| DatDot | 3 |  | yes | ofl |
| Dead Hammer | 1 |  | yes | ofl |
| Didact Gothic | 1 |  | yes | ofl |
| Donpoligrafbum | 1 |  | yes | ofl |
| Ebbe | 4 |  | yes | ofl |
| El Messiri | 4 |  | yes | ofl |
| Eleventh Square | 1 |  | yes | ofl |
| Engry | 1 |  | yes | ofl |
| Eno | 4 |  | yes | cc-by |
| Equilibrist | 5 |  | yes | ofl |
| Exo 2 | 6 | variable | yes | ofl |
| Fira Code | 5 | mono sans | yes | ofl |
| Fira Sans | 6 | sans | yes | ofl |
| Forum | 1 |  | yes | ofl |
| fs metallic | 1 |  |  | ofl |
| Gabriela | 1 |  | yes | ofl |
| Geologica | 9 |  | yes | ofl |
| Geologica Cursive | 9 |  | yes | ofl |
| Geologica Roman | 9 |  | yes | ofl |
| Gerhaus | 2 | sans | yes | ofl |
| Germanica | 1 |  | yes | ofl |
| Goatsica | 1 |  | yes | ofl |
| Golos | 5 | sans serif | yes | ofl |
| Golos Text | 2 | sans | yes | ofl |
| Golos Text VF | 1 | variable | yes | ofl |
| Golos UI | 1 | sans | yes | ofl |
| Grotesk | 4 |  | yes | ofl |
| Gugi Cyrillic | 1 |  | yes | ofl |
| Heraclito | 4 |  | yes | ofl |
| Hezaedrus | 10 |  | yes | ofl |
| IBM 3270 | 1 | mono | yes | ofl |
| IBM Plex Mono | 10 | mono sans | yes | ofl |
| IBM Plex Serif | 14 | serif | yes | ofl |
| Imperial One | 1 |  | yes | ofl |
| InkVerse | 1 | script | yes | ofl |
| Inter | 5 |  | yes | ofl |
| Isar CAT | 1 |  | yes | ofl |
| Istok Web | 4 | sans | yes | ofl |
| JetBrains Mono | 10 | mono | yes | ofl |
| JetBrains Mono NL | 16 | mono | yes | ofl |
| Jolly Lodger Cyrillic | 1 |  | yes | ofl |
| Jost | 12 |  | yes | ofl |
| Jura | 5 |  | yes | ofl |
| Just Breathe | 8 |  | yes | ofl |
| Kaiju Monster G Cyrillic | 1 | sans | yes | ofl |
| Kanit Cyrillic | 1 |  | yes | ofl |
| Kelly Slab | 1 | slab | yes | ofl |
| Kirpich | 1 |  | yes | ofl |
| Kurale | 1 |  | yes | ofl |
| Lapsus Pro | 1 |  | yes | ofl |
| Lato | 8 | sans |  | ofl |
| Le Murmure | 1 | condensed sans | yes | ofl |
| Literata | 16 |  | yes | ofl |
| Lora | 7 |  | yes | ofl |
| LT Wave | 9 |  | yes | ofl |
| LT Wave Mono | 12 | mono | yes | ofl |
| LT Wave Text | 7 |  | yes | ofl |
| LT Wave UI | 1 |  |  | ofl |
| Luxembourg 1910 | 1 | sans | yes | ofl |
| Luxembourg 1910 Shadow | 1 | sans | yes | ofl |
| Mako | 1 |  |  | ofl |
| Manrope | 1 | variable | yes | ofl |
| Marck Script | 1 | script | yes | ofl |
| Marmelad | 1 |  | yes | ofl |
| Merriweather | 8 |  | yes | ofl |
| Metal Lord | 1 | display | yes | cc0 |
| Metro | 1 |  | yes | ofl |
| Minipax | 4 |  | yes | ofl |
| Mint Spirit | 4 | sans | yes | ofl |
| Moderustic | 6 |  | yes | ofl |
| Moniqa | 139 | condensed display | yes | ofl |
| Montserrat | 9 |  | yes | ofl |
| Montserrat Alternates | 14 |  | yes | ofl |
| Morana | 1 |  | yes | ofl |
| mr_Arounder | 1 |  | yes | ofl |
| mr_DacikPush | 1 |  | yes | ofl |
| mr_Daray | 1 |  | yes | ofl |
| mr_Fontick | 1 |  | yes | ofl |
| mr_NeverSmile | 1 |  | yes | ofl |
| mr_Ñonnections_and_Order | 1 |  | yes | ofl |
| Mulish | 16 |  | yes | ofl |
| Naga | 1 |  | yes | ofl |
| Nastup | 1 |  | yes | ofl |
| Neucha | 1 |  | yes | ofl |
| News Cycle | 2 | sans |  | ofl |
| Nixie One | 1 |  |  | ofl |
| Noto Sans Mono ExtraCondensed | 1 | condensed mono sans | yes | ofl |
| Noto Serif | 3 | serif | yes | apache |
| Novoposelensky | 1 |  | yes | ofl |
| Nunito | 15 |  | yes | ofl |
| Nyght Serif | 1 | serif |  | ofl |
| Oi | 1 |  | yes | ofl |
| Old English Gothic Pixel | 1 | pixel |  | ofl |
| Old Standard TT | 2 |  | yes | ofl |
| Oldtimer | 1 |  | yes | ofl |
| Onest | 7 |  | yes | ofl |
| Open Sans | 5 | sans | yes | ofl |
| Operation Napalm | 2 |  | yes | cc0 |
| Oranienbaum | 2 |  | yes | ofl |
| Orelega One | 1 | serif | yes | ofl |
| Oswald | 6 |  | yes | ofl |
| Overpass | 18 |  | yes | ofl |
| Overpass Mono | 1 | mono sans variable | yes | ofl |
| Philosopher | 4 |  | yes | ofl |
| Piazzolla | 7 |  | yes | ofl |
| Pilowlava | 1 |  | yes | ofl |
| Play | 2 | sans | yes | ofl |
| Playfair Display | 6 | display | yes | ofl |
| Podkova | 1 | variable | yes | ofl |
| Poiret One | 1 |  | yes | ofl |
| Prata | 1 |  | yes | ofl |
| Press Start 2P | 1 |  | yes | ofl |
| Prosto | 1 |  | yes | ofl |
| PT Astra Sans | 4 | sans | yes | ofl |
| PT Mono | 1 | mono serif | yes | ofl |
| PT Sans | 2 | sans | yes | paratype |
| PT Sans Caption | 1 | sans | yes | paratype |
| PT Serif | 3 | serif | yes | paratype |
| PT Serif Caption | 2 | serif | yes | paratype |
| Public Pixel | 1 | pixel sans | yes | cc0 |
| Pulstar | 1 |  | yes | ofl |
| Raleway | 18 |  | yes | ofl |
| Roboto | 12 |  | yes | apache |
| Roboto Mono | 12 | mono | yes | apache |
| Roboto Slab | 3 | slab | yes | apache |
| Robtronika | 2 |  | yes | ofl |
| Rubik Bubbles | 1 |  | yes | ofl |
| Rubik Mono One | 1 | mono | yes | ofl |
| Rubik One | 1 |  | yes | ofl |
| Rubik Wet Paint | 1 |  | yes | ofl |
| Ruda | 2 | variable | yes | ofl |
| Rum Raisin Cyrillic | 1 |  | yes | ofl |
| Ruslan Display | 1 | display | yes | ofl |
| Russo One | 2 |  | yes | ofl |
| Sangha Kali | 1 |  | yes | ofl |
| Santello Regular | 1 |  | yes | ofl |
| Scada | 4 |  | yes | ofl |
| Sexsmith | 1 | display | yes | cc0 |
| Seymour One | 1 |  | yes | ofl |
| Sofia Sans | 17 | sans | yes | ofl |
| Source Code Pro | 14 | mono sans | yes | ofl |
| Source Sans 3 | 15 | sans | yes | ofl |
| Source Serif 4 | 16 | serif | yes | ofl |
| Spectral | 10 | serif | yes | ofl |
| Stalinist One | 1 |  | yes | ofl |
| Stig | 1 |  | yes | ofl |
| STIX Two Text | 1 | variable | yes | ofl |
| Strong | 1 |  | yes | ofl |
| Sweet Mavka Script | 1 | script | yes | ofl |
| Tektur | 6 |  | yes | ofl |
| Tektur Condensed | 6 | condensed | yes | ofl |
| Tektur SemiCondensed | 6 | condensed | yes | ofl |
| Tenor Sans | 1 | sans | yes | ofl |
| Through The Black | 9 |  | yes | ofl |
| Tilda Sans | 3 | sans | yes | ofl |
| Tilda Sans VF | 1 | sans variable | yes | ofl |
| Tinos | 1 | serif | yes | apache |
| Tiny5 | 1 |  | yes | ofl |
| Tokeely Brookings | 1 |  | yes | ofl |
| Tovari Sans | 1 | sans | yes | ofl |
| Tuffy | 2 | sans | yes | ofl |
| Tupo Vyaz | 3 |  | yes | ofl |
| Unageo | 15 |  | yes | ofl |
| Unbounded | 3 |  | yes | ofl |
| Underdog | 2 |  | yes | ofl |
| Unutterable | 1 | script | yes | ofl |
| VDS | 5 | sans | yes | ofl |
| VDS Compensated | 2 | sans | yes | ofl |
| Vela Sans | 7 | sans | yes | ofl |
| Vela Sans GX | 1 | sans variable | yes | ofl |
| Virilica | 1 |  | yes | ofl |
| Vollkorn | 8 |  | yes | ofl |
| Westhorn | 2 | serif | yes | ofl |
| Winston | 16 |  | yes | ofl |
| Wix Madefor Display | 5 | display sans | yes | ofl |
| Work Sans | 10 | sans variable |  | ofl |
| Yanone Kaffeesatz | 1 | variable | yes | ofl |
| Yazo | 1 |  | yes | ofl |
| Yeseva One | 1 |  | yes | ofl |
| Yftoowhy | 1 |  | yes | ofl |
| Ysabeau Office | 18 |  | yes | ofl |
| Yulong | 1 | sans | yes | ofl |
| Zero Cool | 1 | sans | yes | ofl |
| Zhizn | 1 |  | yes | ofl |
