// video.js: one place for the film's size, length and sound. The renderer reads it from the page.
window.VIDEO = {
  name: 'style-data',
  width: 1440, height: 1440,
  fps: 60,
  duration: 14,
  bpm: 120,                       // measured: Colorful Cat - Nakabeni from 77.00 s; grid is B.measured(BEATS)
  audio: 'audio/mix.wav',
  loop: false,
  formats: ['1440x1440'],
  motionBlur: 'auto',
  shutter: 0.5,
  grain: 0.02,
  background: '#E9EBEE',
};
