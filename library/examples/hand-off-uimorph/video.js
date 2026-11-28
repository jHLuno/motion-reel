// video.js: one place for the film's size, length and sound. The renderer reads it from the page.
window.VIDEO = {
  name: 'uimorph',
  width: 1440, height: 1440,
  fps: 60,
  duration: 14,                   // 28 beats at 120 BPM, seamless loop
  bpm: 120,
  audio: 'audio/mix.wav',
  loop: true,
  formats: ['1440x1440'],
  motionBlur: 4,
  shutter: 0.5,
  background: '#EBECE7',
};
