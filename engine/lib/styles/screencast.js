// lib/styles/screencast.js: living screencast, a real product's UI is the star. window.STYLES.screencast
// Load after lib/motion.js and lib/fx.js. Every function is a pure function of its arguments (seeded randomness only),
// so frames still render out of order. Recipe: ready-vids/style-screencast/project/RECIPE.md; example: style-screencast.
//
// World and camera. Draw the desktop (backdrop, windows, cursor) in "world" px = film px at zoom 1; the camera is
// one transform over all of it. Captions (toasts) and the spotlight go on top in screen space.
//   backdrop(c, W, H, {top, bottom, glow=0.5, bleed=0})   calm tinted ground: vertical gradient in one hue + a soft
//                                       light pool behind the windows (no texture; grain comes from VIDEO.grain).
//                                       bleed: px painted past every edge, so a camera with wider `bounds` never
//                                       shows the edge.
//   camera(t, {keys, cursor, lag=0.15, follow=[[0, 0]], clicks=[], push=0.06, W, H, preset='base'})
//                                       -> {x, y, z}: the world point at the frame centre and the zoom.
//                                       keys: [[time, {x, y, z}, preset?]] region framings on M.track springs (the
//                                       "zoom into a region" move: give it 'base' or {duration: 0.8, bounce: 0}).
//                                       cursor: the same path you give FX.cursorState; the camera follows it `lag`
//                                       seconds late on a softer spring. follow: [[time, 0..1]] how much the camera
//                                       follows the cursor instead of the region (tracked, so it blends smoothly).
//                                       clicks: times; each one pushes the zoom in by `push` (0.04-0.08) and lets it
//                                       settle back over ~0.6 s. The centre is clamped so the view stays inside
//                                       `bounds` ({x0, y0, x1, y1}, default the frame; widen it with backdrop bleed
//                                       when a control near the window edge must sit mid-frame).
//   applyCamera(c, cam, W, H)          c.translate/scale for cam; wrap it in save()/restore().
//   toScreen(cam, x, y, W, H)          world point -> screen px (to place a toast or spotlight on a world rect).
//   rectToScreen(cam, r, W, H)         {x, y, w, h} world -> screen.
//
// Windows
//   windowFrame(c, {x, y, w, h, kind='browser'|'terminal'|'plain', title, url, r=12, u=1, active=true, shadow=1,
//               bar})                  a light macOS window: rounded corners, 1 px hairline, two-layer soft shadow,
//                                       traffic lights. browser: tab strip (the tab names the film: diegetic title)
//                                       + toolbar with the address field. terminal: one title bar with the centred
//                                       title. u scales every chrome size (1 = 1 css px per world px). Returns the
//                                       content rect {x, y, w, h}; clip to it before painting the page.
//   CHROME                              the chrome palette (light) used by windowFrame, exported for matching.
//
// Pointer and presses (the cursor itself is FX.cursorState; there is no click ring in this style)
//   cursor(c, t, {path, clicks, size=1, color, outline})   FX.cursor without the ring: the arrow squashes 6 % for
//                                       the press. Draw it in world space, under the camera, so it zooms with the UI.
//   press(t, at, {hold=0.09, release=0.16}) -> 0..1: how far a control is pushed in. Snappy in (2-3 frames),
//                                       held `hold`, springs back. at may be [down, up] for a long hold (a drag).
//   pressRect(r, p, {depth=0.035, dy=1})    a rect shrunk about its centre by depth*p and moved down dy*p px: the
//                                       button itself depresses (no ripple, no ring).
//
// Focus
//   spotlight(c, {rect, amount, r, W, H, color='#0d1417', dim=0.34, feather})  dims everything but a rounded rect
//                                       (screen px). amount 0..1 (drive it with M.to so it arrives and leaves on
//                                       springs). The hole keeps full colour; the dim is ink, not black.
//
// Typing
//   typing(t, {t0, text, cps=17, seed='type', jitter=0.5, pauseAfter=' -/.', pause=0.06})
//                                       -> {n, str, done, t1, times}: per-key times with seeded variation (a word
//                                       boundary or punctuation adds `pause`), so the rhythm reads human.
//                                       times[] is what you cue key sounds from.
//   caret(c, t, {x, y, w, h, color, lastKey, period=1.06, shape='bar'|'block'})  a real caret: solid while keys are
//                                       coming (0.5 s after lastKey), then blinks on/off at period/2 (no fade).
//
// States
//   states(t, [[time, name], ...]) -> {name, i, lt, next}: which state the product is in (empty -> working ->
//                                       result) and the local time in it.
//   progress(t, t0, t1, {steps}) -> 0..1 working progress with seeded uneven steps (a real job is never linear).
//
// Captions
//   toast(c, t, {t0, t1, text, x, y, px=22, font, bg, ink, align='left', r, pad})  a caption as a small chip in the
//                                       product's own style (pass its colours and font). Arrives by rising 0.6 px
//                                       on a snappy spring, leaves by sinking; the alpha only follows the move.
//                                       Returns its screen rect (for texts()).
//
// Native controls (Chrome on macOS, light): draw in css px with a scale k (1 css px = k world px)
//   native.button(c, {x, y, h, label, k=1, press=0, font})                 -> its rect
//   native.range(c, {x, y, w, k=1, value 0..1, press=0, accent='#0075ff'}) -> {thumb: {x, y}}
//   native.select(c, {x, y, w, label, k=1, press=0, font})                 -> its rect
//   native.menu(c, {x, y, items, checked, hover, k=1, open=1, font})       the macOS popup menu a select opens:
//                                       rounded, light, check mark on the current item, blue highlight on hover;
//                                       positioned so the checked item sits over the select. -> {rects}
(() => {
  const SC = {};
  const cache = new Map();
  SC.memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rr = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.roundRect(x, y, w, h, r); };
  SC.rr = rr;

  // ---------- world ----------
  SC.backdrop = (c, W, H, { top = '#d6dee0', bottom = '#c5d0d3', glow = 0.5, gx = 0.5, gy = 0.42, bleed = 0 } = {}) => {
    const g = c.createLinearGradient(0, -bleed, 0, H + bleed); g.addColorStop(0, top); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(-bleed, -bleed, W + 2 * bleed, H + 2 * bleed);
    if (glow > 0) {
      const r = c.createRadialGradient(W * gx, H * gy, 0, W * gx, H * gy, Math.max(W, H) * 0.62);
      r.addColorStop(0, `rgba(255,255,255,${0.28 * glow})`); r.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = r; c.fillRect(-bleed, -bleed, W + 2 * bleed, H + 2 * bleed);
    }
  };

  SC.camera = (t, { keys, cursor = null, lag = 0.15, follow = [[0, 0]], clicks = [], push = 0.06, W, H, preset = 'base', followPreset = { duration: 0.7, bounce: 0 }, bounds = null }) => {
    const reg = M.track(t, keys.map(([kt, v, p]) => [kt, [v.x, v.y, v.z], p]), preset);
    let [x, y, z] = reg;
    if (cursor) {
      const w = clamp(M.track(t, follow.map(([kt, v]) => [kt, v]), 'base'));
      if (w > 0) {
        const [cx, cy] = M.track(t - lag, cursor.map(([kt, px, py]) => [kt, [px, py]]), followPreset);
        x = M.lerp(x, cx, w); y = M.lerp(y, cy, w);
      }
    }
    let k = 0;
    for (const q of clicks) { const dt = t - q; if (dt > -0.05) k += push * (M.spring(dt + 0.05, { duration: 0.28, bounce: 0 }) - M.spring(dt - 0.18, { duration: 0.75, bounce: 0 })); }
    z *= 1 + k;
    const hw = W / (2 * z), hh = H / (2 * z), b = bounds || { x0: 0, y0: 0, x1: W, y1: H };
    x = b.x1 - b.x0 <= 2 * hw ? (b.x0 + b.x1) / 2 : clamp(x, b.x0 + hw, b.x1 - hw);
    y = b.y1 - b.y0 <= 2 * hh ? (b.y0 + b.y1) / 2 : clamp(y, b.y0 + hh, b.y1 - hh);
    return { x, y, z };
  };
  SC.applyCamera = (c, cam, W, H) => { c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y); };
  SC.toScreen = (cam, x, y, W, H) => ({ x: (x - cam.x) * cam.z + W / 2, y: (y - cam.y) * cam.z + H / 2 });
  SC.rectToScreen = (cam, r, W, H) => { const p = SC.toScreen(cam, r.x, r.y, W, H); return { x: p.x, y: p.y, w: r.w * cam.z, h: r.h * cam.z }; };

  // ---------- windows ----------
  const CHROME = SC.CHROME = {
    tabs: '#e3e4e6', toolbar: '#f7f7f8', tab: '#f7f7f8', field: '#ebecee', line: 'rgba(0,0,0,0.12)', hair: 'rgba(0,0,0,0.22)',
    ink: '#202124', ink2: '#5f6368', red: '#ff5f57', yellow: '#febc2e', green: '#28c840', term: '#ffffff', termBar: '#ececec',
    ui: 'system-ui, -apple-system, "Helvetica Neue", sans-serif',
  };
  const lights = (c, x, y, u, active) => {
    [CHROME.red, CHROME.yellow, CHROME.green].forEach((col, i) => {
      c.fillStyle = active ? col : '#d4d4d6'; c.beginPath(); c.arc(x + i * 20 * u, y, 6 * u, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 0.6 * u; c.stroke();
    });
  };
  SC.windowFrame = (c, { x, y, w, h, kind = 'browser', title = '', url = '', r = 12, u = 1, active = true, shadow = 1 }) => {
    c.save();
    // two-layer shadow: a tight contact shadow and a wide soft one (light from above)
    if (shadow > 0) {
      c.fillStyle = '#000';
      c.shadowColor = `rgba(20,30,35,${0.22 * shadow})`; c.shadowBlur = 60 * u; c.shadowOffsetY = 24 * u; rr(c, x, y, w, h, r * u); c.fill();
      c.shadowColor = `rgba(20,30,35,${0.18 * shadow})`; c.shadowBlur = 6 * u; c.shadowOffsetY = 2 * u; rr(c, x, y, w, h, r * u); c.fill();
      c.shadowColor = 'transparent';
    }
    rr(c, x, y, w, h, r * u); c.clip();
    let top;
    if (kind === 'browser') {
      const th = 40 * u, bh = 40 * u; top = th + bh;
      c.fillStyle = CHROME.tabs; c.fillRect(x, y, w, th);
      lights(c, x + 20 * u, y + th / 2, u, active);
      // the active tab: names the film
      const tx = x + 84 * u, tw = Math.min(260 * u, w * 0.3), ty = y + 7 * u;
      c.fillStyle = CHROME.toolbar; rr(c, tx, ty, tw, th - 7 * u + 10 * u, 9 * u); c.fill();
      c.fillStyle = CHROME.ink2; c.beginPath(); c.arc(tx + 18 * u, ty + 15 * u, 6 * u, 0, Math.PI * 2); c.fill();
      c.font = `500 ${12.5 * u}px ${CHROME.ui}`; c.fillStyle = CHROME.ink; c.textBaseline = 'middle';
      c.fillText(title, tx + 32 * u, ty + 15.5 * u, tw - 64 * u);
      c.strokeStyle = CHROME.ink2; c.lineWidth = 1.3 * u; const cx = tx + tw - 18 * u, cy = ty + 15 * u, k = 3.6 * u;
      c.beginPath(); c.moveTo(cx - k, cy - k); c.lineTo(cx + k, cy + k); c.moveTo(cx + k, cy - k); c.lineTo(cx - k, cy + k); c.stroke();
      c.fillStyle = CHROME.ink2; c.font = `300 ${18 * u}px ${CHROME.ui}`; c.fillText('+', tx + tw + 12 * u, ty + 14 * u);
      // toolbar
      c.fillStyle = CHROME.toolbar; c.fillRect(x, y + th, w, bh);
      c.strokeStyle = CHROME.ink2; c.lineWidth = 1.5 * u; c.lineCap = 'round'; c.lineJoin = 'round';
      const by = y + th + bh / 2;
      const arrow = (ax, dir, a = 1) => { c.globalAlpha = a; c.beginPath(); c.moveTo(ax + 6 * u * dir, by); c.lineTo(ax - 6 * u * dir, by); c.moveTo(ax - 1 * u * dir, by - 5 * u); c.lineTo(ax - 6 * u * dir, by); c.lineTo(ax - 1 * u * dir, by + 5 * u); c.stroke(); c.globalAlpha = 1; };
      arrow(x + 22 * u, 1); arrow(x + 52 * u, -1, 0.4);
      c.beginPath(); c.arc(x + 82 * u, by, 6 * u, -Math.PI * 0.35, Math.PI * 1.45); c.stroke();
      c.beginPath(); c.moveTo(x + 82 * u + 6 * u * Math.cos(-Math.PI * 0.35), by + 6 * u * Math.sin(-Math.PI * 0.35)); c.lineTo(x + 88 * u, by - 7 * u); c.stroke();
      const fx = x + 104 * u, fw = w - 150 * u;
      c.fillStyle = CHROME.field; rr(c, fx, by - 15 * u, fw, 30 * u, 15 * u); c.fill();
      c.font = `400 ${13 * u}px ${CHROME.ui}`; c.fillStyle = CHROME.ink2; c.fillText('ⓘ', fx + 12 * u, by + 0.5 * u);
      c.fillStyle = CHROME.ink; c.fillText(url, fx + 34 * u, by + 0.5 * u, fw - 48 * u);
      [0, 1, 2].forEach(i => { c.fillStyle = CHROME.ink2; c.beginPath(); c.arc(x + w - 22 * u, by - 6 * u + i * 6 * u, 1.6 * u, 0, Math.PI * 2); c.fill(); });
      c.fillStyle = CHROME.line; c.fillRect(x, y + top - 1, w, 1);
    } else if (kind === 'terminal') {
      top = 30 * u;
      c.fillStyle = CHROME.termBar; c.fillRect(x, y, w, top);
      lights(c, x + 18 * u, y + top / 2, u, active);
      c.font = `600 ${12.5 * u}px ${CHROME.ui}`; c.fillStyle = active ? CHROME.ink : CHROME.ink2; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(title, x + w / 2, y + top / 2 + 0.5 * u, w - 160 * u); c.textAlign = 'left';
      c.fillStyle = CHROME.line; c.fillRect(x, y + top - 1, w, 1);
      c.fillStyle = CHROME.term; c.fillRect(x, y + top, w, h - top);
    } else { top = 28 * u; c.fillStyle = CHROME.termBar; c.fillRect(x, y, w, top); lights(c, x + 18 * u, y + top / 2, u, active); }
    c.restore();
    c.save(); rr(c, x + 0.5, y + 0.5, w - 1, h - 1, r * u); c.strokeStyle = CHROME.hair; c.lineWidth = 1; c.stroke(); c.restore();
    return { x, y: y + top, w, h: h - top };
  };

  // ---------- pointer and presses ----------
  SC.cursor = (c, t, { path, clicks = [], size = 1, color = '#111', outline = '#fff', preset }) =>
    FX.cursor(c, t, { path, clicks: [], holds: clicks.map(q => Array.isArray(q) ? q : [q, q + 0.08]), size, color, outline, ...(preset ? { preset } : {}) });
  SC.press = (t, at, { hold = 0.09, release = 0.16 } = {}) => {
    const [a, b] = Array.isArray(at) ? at : [at, at + hold];
    if (t < a) return 0;
    const pin = clamp((t - a) / (2.5 / 60));
    if (t <= b) return pin;
    return clamp(1 - M.spring(t - b, { duration: release * 2, bounce: 0.1 }), -0.15, 1);
  };
  SC.pressRect = (r, p, { depth = 0.035, dy = 1 } = {}) => {
    const s = 1 - depth * p; return { x: r.x + r.w * (1 - s) / 2, y: r.y + r.h * (1 - s) / 2 + dy * p, w: r.w * s, h: r.h * s };
  };

  // ---------- focus ----------
  SC.spotlight = (c, { rect, amount, r = 10, W, H, color = '#0d1417', dim = 0.34, feather = 0 }) => {
    if (!(amount > 0.002)) return;
    c.save();
    c.beginPath(); c.rect(0, 0, W, H); c.roundRect(rect.x, rect.y, rect.w, rect.h, r);
    c.fillStyle = color; c.globalAlpha = dim * clamp(amount);
    if (feather) c.filter = `blur(${feather}px)`;
    c.fill('evenodd'); c.restore();
  };

  // ---------- typing ----------
  SC.typing = (t, { t0, text, cps = 17, seed = 'type', jitter = 0.5, pauseAfter = ' -/.', pause = 0.06 }) => {
    const times = SC.memo(`typ:${seed}:${text}:${cps}:${jitter}:${pause}:${t0}`, () => {
      const out = []; let x = t0, base = 1 / cps;
      for (let i = 0; i < text.length; i++) {
        out.push(x);
        const h = M.hash(`${seed}:${i}`), h2 = M.hash(`${seed}:b:${i}`);
        let gap = base * (1 + jitter * (h * 2 - 1));
        if (pauseAfter.includes(text[i])) gap += pause * (0.6 + h2 * 0.8);
        if (h2 > 0.93) gap += base * 1.4;           // an occasional hesitation
        x += gap;
      }
      return out;
    });
    let n = 0; while (n < times.length && times[n] <= t) n++;
    return { n, str: text.slice(0, n), done: n >= text.length, t1: times[times.length - 1], times, lastKey: n ? times[n - 1] : -1 };
  };
  SC.caret = (c, t, { x, y, w, h, color = '#1d1f21', lastKey = -1, period = 1.06, shape = 'block' }) => {
    const idle = t - lastKey;
    const on = lastKey >= 0 && idle < 0.5 ? true : Math.floor((t - Math.max(0, lastKey + 0.5)) / (period / 2)) % 2 === 0;
    if (!on) return;
    c.save(); c.fillStyle = color;
    if (shape === 'bar') c.fillRect(x, y, Math.max(1.5, w * 0.12), h); else { c.globalAlpha = 0.85; c.fillRect(x, y, w, h); }
    c.restore();
  };

  // ---------- states ----------
  SC.states = (t, list) => {
    let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++;
    return { name: list[i][1], i, lt: t - list[i][0], next: list[i + 1] ? list[i + 1][0] : Infinity };
  };
  SC.progress = (t, t0, t1, { steps = 7, seed = 'job' } = {}) => {
    if (t <= t0) return 0; if (t >= t1) return 1;
    const w = []; for (let i = 0; i < steps; i++) w.push(0.5 + M.hash(`${seed}:${i}`));
    const sum = w.reduce((a, b) => a + b, 0); const p = (t - t0) / (t1 - t0) * sum;
    let acc = 0; for (let i = 0; i < steps; i++) { if (p <= acc + w[i]) return (i + (p - acc) / w[i]) / steps; acc += w[i]; }
    return 1;
  };

  // ---------- captions ----------
  SC.toast = (c, t, { t0, t1 = null, text, x, y, px = 22, font = '500 {}px ui-monospace, Menlo, monospace', bg = '#1b1b1b', ink = '#dddddd', align = 'left', r = null, pad = null }) => {
    if (t < t0) return null;
    const pin = M.spring(t - t0, { duration: 0.36, bounce: 0.1 });
    const pout = t1 != null && t > t1 ? M.spring(t - t1, { duration: 0.3, bounce: 0 }) : 0;
    if (pout > 0.995) return null;
    c.save(); c.font = font.replace('{}', px);
    const tw = c.measureText(text).width, ph = pad ?? px * 0.62, hh = px * 1.9, ww = tw + ph * 2;
    const x0 = align === 'center' ? x - ww / 2 : align === 'right' ? x - ww : x;
    const oy = (1 - pin) * hh * 0.6 + pout * hh * 0.5;
    c.globalAlpha = clamp(pin * 2.2) * (1 - pout);
    c.translate(0, oy);
    c.shadowColor = 'rgba(10,20,25,0.25)'; c.shadowBlur = px * 0.8; c.shadowOffsetY = px * 0.2;
    c.fillStyle = bg; rr(c, x0, y - hh / 2, ww, hh, r ?? px * 0.28); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = ink; c.textBaseline = 'middle'; c.fillText(text, x0 + ph, y + px * 0.04);
    c.restore();
    return { x: x0, y: y - hh / 2 + oy, w: ww, h: hh };
  };

  // ---------- native controls (Chrome, macOS, light) ----------
  const N = SC.native = {};
  const sysFont = (k, px = 13.333) => `400 ${px * k}px ${CHROME.ui}`;
  N.button = (c, { x, y, h = 21, label, k = 1, press = 0, font }) => {
    c.save(); c.font = font || sysFont(k); const w = c.measureText(label).width + 14 * k, H = h * k;
    const r = SC.pressRect({ x, y, w, h: H }, press, { depth: 0.04, dy: 0.6 * k });
    c.fillStyle = M.mixColor('#efefef', '#d6d6d6', press); rr(c, r.x, r.y, r.w, r.h, 3 * k); c.fill();
    c.strokeStyle = '#767676'; c.lineWidth = 1 * k; rr(c, r.x + 0.5 * k, r.y + 0.5 * k, r.w - k, r.h - k, 3 * k); c.stroke();
    c.fillStyle = '#000'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 0.5 * k);
    c.restore(); return { x, y, w, h: H };
  };
  N.range = (c, { x, y, w, k = 1, value = 0, press = 0, accent = '#0075ff' }) => {
    const th = 8 * k, cy = y, tx = x + 8 * k, tw = w - 16 * k, px = tx + tw * clamp(value);
    c.save();
    c.fillStyle = '#efefef'; rr(c, x + 2 * k, cy - th / 2, w - 4 * k, th, th / 2); c.fill();
    c.strokeStyle = '#b2b2b2'; c.lineWidth = 1 * k; c.stroke();
    c.fillStyle = M.mixColor(accent, '#005cc8', press); rr(c, x + 2 * k, cy - th / 2, px - x, th, th / 2); c.fill();
    const tr = 8 * k * (1 - 0.06 * press);
    c.fillStyle = M.mixColor(accent, '#005cc8', press); c.beginPath(); c.arc(px, cy + 0.4 * k * press, tr, 0, Math.PI * 2); c.fill();
    c.restore(); return { thumb: { x: px, y: cy } };
  };
  N.select = (c, { x, y, w = 62, h = 20, label, k = 1, press = 0, font }) => {
    const r = SC.pressRect({ x, y, w: w * k, h: h * k }, press, { depth: 0.04, dy: 0.6 * k });
    c.save();
    c.fillStyle = M.mixColor('#ffffff', '#e2e2e2', press); rr(c, r.x, r.y, r.w, r.h, 3 * k); c.fill();
    c.strokeStyle = '#767676'; c.lineWidth = 1 * k; rr(c, r.x + 0.5 * k, r.y + 0.5 * k, r.w - k, r.h - k, 3 * k); c.stroke();
    c.font = font || sysFont(k); c.fillStyle = '#000'; c.textBaseline = 'middle'; c.fillText(label, r.x + 5 * k, r.y + r.h / 2 + 0.5 * k);
    const ax = r.x + r.w - 11 * k, ay = r.y + r.h / 2; c.strokeStyle = '#000'; c.lineWidth = 1.3 * k; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(ax - 4 * k, ay - 2 * k); c.lineTo(ax, ay + 2 * k); c.lineTo(ax + 4 * k, ay - 2 * k); c.stroke();
    c.restore(); return { x, y, w: w * k, h: h * k };
  };
  N.menu = (c, { x, y, items, checked = 0, hover = -1, k = 1, open = 1, w = 96, font, accent = '#0a63e0' }) => {
    if (open <= 0.001) return null;
    const ih = 22 * k, pad = 5 * k, mw = w * k, mh = items.length * ih + pad * 2;
    const my = y - pad - checked * ih;                       // the checked item sits over the select
    c.save(); c.globalAlpha = clamp(open * 1.6);
    c.shadowColor = 'rgba(0,0,0,0.28)'; c.shadowBlur = 22 * k; c.shadowOffsetY = 8 * k;
    c.fillStyle = 'rgba(246,246,246,0.98)'; rr(c, x, my, mw, mh, 7 * k); c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(0,0,0,0.16)'; c.lineWidth = 0.8 * k; c.stroke();
    const rects = [];
    c.font = font || `400 ${13 * k}px ${CHROME.ui}`; c.textBaseline = 'middle';
    items.forEach((it, i) => {
      const iy = my + pad + i * ih, hov = i === hover;
      if (hov) { c.fillStyle = accent; rr(c, x + pad, iy, mw - pad * 2, ih, 4 * k); c.fill(); }
      c.fillStyle = hov ? '#fff' : '#1d1d1f';
      if (i === checked) c.fillText('✓', x + 10 * k, iy + ih / 2 + 0.5 * k);
      c.fillText(it, x + 26 * k, iy + ih / 2 + 0.5 * k);
      rects.push({ x: x + pad, y: iy, w: mw - pad * 2, h: ih });
    });
    c.restore(); return { rects, y: my, h: mh };
  };

  (window.STYLES = window.STYLES || {}).screencast = SC;
})();
