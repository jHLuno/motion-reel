// beat.js: the musical grid the picture is cut on. window.B.
//   B.grid({ bpm: 120, offset: 0, perBar: 4 })  a steady grid (synthesised music)
//   B.measured(window.BEATS)                    the grid measured from a supplied track by scripts/beats.mjs
// Both return the same object:
//   g.at(n)        time of beat n (fractions allowed: g.at(6.5) is the off-beat)
//   g.bar(n)       time of bar n's downbeat
//   g.pos(t)       beat position at time t (float)
//   g.pulse(t, d)  1 on every beat, decaying with time constant d seconds: drive scale/glow/shake with it
//   g.snap(t)      nearest beat time: put a cut you computed by ear on the grid
//   g.bpm, g.perBar, g.beats (array of times)
(() => {
  function build(beats, bpm, perBar, downbeat = 0) {
    const period = 60 / bpm, n = beats.length, b0 = beats[0], b1 = beats[n - 1];
    const at = k => {
      if (k <= 0) return b0 + k * period;
      if (k >= n - 1) return b1 + (k - (n - 1)) * period;
      const i = Math.floor(k); return beats[i] + (beats[i + 1] - beats[i]) * (k - i);
    };
    const pos = t => {
      if (t <= b0) return (t - b0) / period;
      if (t >= b1) return n - 1 + (t - b1) / period;
      let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (beats[m] <= t) lo = m; else hi = m; }
      return lo + (t - beats[lo]) / (beats[lo + 1] - beats[lo]);
    };
    return {
      bpm, perBar, beats, at, pos,
      bar: k => at(downbeat + k * perBar),
      pulse: (t, d = 0.12) => { const p = pos(t); if (p < 0) return 0; return Math.exp(-(t - at(Math.floor(p))) / d); },
      snap: t => at(Math.round(pos(t))),
    };
  }
  function grid({ bpm = 120, offset = 0, perBar = 4, duration = 600 } = {}) {
    const p = 60 / bpm, beats = []; for (let t = offset; t <= duration + p; t += p) beats.push(t);
    return build(beats, bpm, perBar);
  }
  function measured(m) {
    if (!m || !m.beats || m.beats.length < 2) throw new Error('B.measured: no beats; run scripts/beats.mjs and include beats.js');
    return build(m.beats, m.bpm, m.perBar || 4, m.downbeat || 0);
  }
  window.B = { grid, measured };
})();
