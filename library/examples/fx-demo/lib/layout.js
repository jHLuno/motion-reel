// layout.js: scenes are written against L, never against fixed pixels, so one timeline renders 9:16, 1:1 and 16:9.
// window.Layout(W, H) -> L
//   L.W, L.H        frame size in px
//   L.u             1% of the short side: sizes and gaps in u look the same in every format
//   L.is            'portrait' | 'square' | 'landscape'
//   L.pick({...})   per-format value: L.pick({ portrait: 2, square: 1.4, landscape: 1 }) (missing keys fall back)
//   L.safe          {l, t, r, b, w, h, cx, cy}: keep text and faces inside; feeds put UI over the edges
//   L.sx(p), L.sy(p)  0..1 across the safe box -> px
//   L.fit(text, font, maxW, maxPx)  largest px size (<= maxPx) at which text fits maxW; font like '800 {}px Inter'
(() => {
  const measure = document.createElement('canvas').getContext('2d');
  window.Layout = function (W, H) {
    const a = W / H, is = a < 0.9 ? 'portrait' : a > 1.15 ? 'landscape' : 'square';
    // vertical feeds cover the top (account bar) and bottom (caption, buttons) with UI
    const m = { portrait: [0.07, 0.12, 0.07, 0.2], square: [0.06, 0.06, 0.06, 0.06], landscape: [0.05, 0.06, 0.05, 0.06] }[is];
    const l = W * m[0], t = H * m[1], r = W * (1 - m[2]), b = H * (1 - m[3]);
    const safe = { l, t, r, b, w: r - l, h: b - t, cx: (l + r) / 2, cy: (t + b) / 2 };
    const pick = o => (is in o ? o[is] : is === 'square' ? (o.portrait ?? o.landscape) : (o.square ?? o.portrait ?? o.landscape));
    const fit = (text, font, maxW, maxPx = 400) => {
      measure.font = font.replace('{}', 100); const w100 = Math.max(...String(text).split('\n').map(s => measure.measureText(s).width));
      return Math.min(maxPx, Math.floor((100 * maxW) / Math.max(1, w100)));
    };
    return { W, H, u: Math.min(W, H) / 100, is, aspect: a, safe, pick, fit, sx: p => l + p * safe.w, sy: p => t + p * safe.h };
  };
})();
