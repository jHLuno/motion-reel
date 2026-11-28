// motion.js: everything here is a pure function of time, so seek(t) can paint frame 812 without frames 0..811.
// Loaded as a classic script; exports live on window.M.
(() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  // progress of t through the window [a, b], clamped to 0..1
  const win = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = p => p * p * (3 - 2 * p);

  // ---- closed-form springs ----
  // Parametrised like Apple's springs: `duration` is the perceived settle time, `bounce` 0 = no overshoot,
  // 0.15 = a hair, 0.4 = visible wobble. Returns progress (0 at start, settles at 1, may overshoot).
  function spring(dt, { duration = 0.55, bounce = 0.08 } = {}) {
    if (dt <= 0) return 0;
    const w = (2 * Math.PI) / duration;
    if (bounce > 0) {
      const z = 1 - bounce, wd = w * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + ((z * w) / wd) * Math.sin(wd * dt));
    }
    if (bounce === 0) return 1 - Math.exp(-w * dt) * (1 + w * dt);
    // overdamped (negative bounce): slower, no overshoot
    const z = 1 - bounce, r1 = -w * (z - Math.sqrt(z * z - 1)), r2 = -w * (z + Math.sqrt(z * z - 1));
    return 1 - (r2 * Math.exp(r1 * dt) - r1 * Math.exp(r2 * dt)) / (r2 - r1);
  }

  // Four presets. Pick by mass, not by taste.
  const S = {
    snappy: { duration: 0.32, bounce: 0.12 },  // buttons, toggles, cursor, leading edges
    base: { duration: 0.55, bounce: 0.06 },    // cards, containers, camera
    heavy: { duration: 0.95, bounce: 0 },      // big type, 3D objects, logo lockups
    playful: { duration: 0.6, bounce: 0.38 },  // mascots, stickers: overshoot you can see
  };
  const preset = p => (typeof p === 'string' ? S[p] : p) || S.base;

  // value moving from `from` to `to`, starting at t0
  const to = (t, t0, from, to_, p = 'base') => mix(from, to_, spring(t - t0, preset(p)));

  // track(t, keys): a value whose target changes many times. Keys are [time, value] or [time, value, preset].
  // Instead of restarting a spring at each change (a visible kink), every change adds its own spring that starts
  // at its own time, so motion stays continuous and any frame is still computable directly.
  function track(t, keys, p = 'base') {
    let v = keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [ti, vi, pi] = keys[i];
      if (t <= ti) break;
      v = add(v, scale(sub(vi, keys[i - 1][1]), spring(t - ti, preset(pi || p))));
    }
    return v;
  }

  // loopTrack(t, keys, period): track() for a film that loops. The last key's value must equal the first's. Springs
  // still settling from the end of the previous cycle carry into frame 0, so the seam has no jump.
  function loopTrack(t, keys, period, p = 'base') {
    const prev = keys.map(([kt, v, kp]) => [kt - period, v, kp]);
    return track(((t % period) + period) % period, [...prev, ...keys.slice(1)], p);
  }

  // numbers, arrays of numbers and objects of numbers all work in to()/track()
  const zip = (a, b, f) => typeof a === 'number' ? f(a, b) : Array.isArray(a) ? a.map((x, i) => zip(x, b[i], f))
    : Object.fromEntries(Object.keys(a).map(k => [k, zip(a[k], b[k], f)]));
  const add = (a, b) => zip(a, b, (x, y) => x + y);
  const sub = (a, b) => zip(a, b, (x, y) => x - y);
  const scale = (a, s) => typeof a === 'number' ? a * s : Array.isArray(a) ? a.map(x => scale(x, s))
    : Object.fromEntries(Object.keys(a).map(k => [k, scale(a[k], s)]));
  const mix = (a, b, p) => add(a, scale(sub(b, a), p));

  // stagger: the i-th element of a group starts `step` later. Keep steps 0.03-0.08 s.
  const stagger = (t, t0, i, step = 0.05) => t - (t0 + i * step);

  // ---- deterministic randomness: seeded by a name or number, never by the frame ----
  function hash(x) {
    let h = typeof x === 'number' ? Math.floor(x * 1e6) ^ 0x9e3779b9 : [...String(x)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function rng(seed) { let s = Math.floor(hash(seed) * 4294967296) || 1; return () => ((s ^= s << 13, s ^= s >>> 17, s ^= s << 5) >>> 0) / 4294967296; }
  // smooth 1D value noise, -1..1
  function noise(x, seed = 0) { const i = Math.floor(x), f = x - i, a = hash(i * 7.13 + seed) * 2 - 1, b = hash((i + 1) * 7.13 + seed) * 2 - 1; return lerp(a, b, smooth(f)); }
  // a held drawing that changes n times a second (boil, hand-held jitter): same value for the whole hold
  const step = (t, perSecond) => Math.floor(t * perSecond) / perSecond;

  // ---- color: mix in OKLab so blends don't go grey/muddy in the middle ----
  const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  function toLab([r, g, b]) {
    [r, g, b] = [r, g, b].map(lin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function fromLab([L, A, B]) {
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(c => clamp(gam(c)));
  }
  const css = ([r, g, b], a = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
  const mixColor = (a, b, p, alpha = 1) => css(fromLab(mix(toLab(hex(a)), toLab(hex(b)), clamp(p))), alpha);

  window.M = { clamp, lerp, win, smooth, spring, S, to, track, loopTrack, mix, stagger, hash, rng, noise, step, mixColor, hex };
})();
