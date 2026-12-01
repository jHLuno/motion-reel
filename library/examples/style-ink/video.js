// video.js: one place for the film's size, length and sound. The renderer reads it from the page.
window.VIDEO = {
  name: 'style-ink',
  width: 1920, height: 1080,
  fps: 24,                        // on twos by design: 12 redraws a second, every drawing held exactly 2 frames
  duration: 14,
  bpm: 139.66,                    // measured (felt 70); the grid is B.measured(BEATS)
  audio: 'audio/mix.wav',
  loop: false,
  formats: ['16x9'],
  motionBlur: 1,                  // no blur: held drawings are the look
  shutter: 0.5,
  grain: 0.015,
  background: '#f2f0ea',
};
