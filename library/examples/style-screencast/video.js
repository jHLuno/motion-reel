// video.js: one place for the film's size, length and sound. The renderer reads it from the page.
window.VIDEO = {
  name: 'style-screencast',
  width: 1920, height: 1080,
  fps: 60,
  duration: 14,
  bpm: 110.59,                    // Colorful Cat - Tokiha-iro, window 19.62 s (beats.js)
  audio: 'audio/mix.wav',
  loop: false,
  formats: ['16x9'],
  motionBlur: 'auto',
  shutter: 0.5,
  grain: 0.02,                    // UI film: light grain only, type must stay crisp
  background: '#c5d0d3',
};
