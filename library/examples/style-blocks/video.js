// video.js: one place for the film's size, length and sound. The renderer reads it from the page.
window.VIDEO = {
  name: 'style-blocks',
  width: 1920, height: 1080,
  fps: 60,
  duration: 15,
  bpm: 117,                       // measured: 116.8 (beats.js)
  audio: 'audio/mix.wav',
  loop: false,
  formats: ['16x9'],
  motionBlur: 'auto',
  shutter: 0.5,
  grain: 0.012,                   // print paper, barely there: the style is flat
  background: '#111111',
};
