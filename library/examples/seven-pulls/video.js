// video.js: one place for the film's size, length and sound. The renderer reads it from the page.
window.VIDEO = {
  name: 'seven-pulls',
  width: 1920, height: 1080,
  fps: 60,
  duration: 15,
  bpm: 126,
  audio: 'audio/mix.wav',
  loop: false,
  formats: ['16x9'],
  motionBlur: 12,                 // fast type, whips and slams: 12 sub-frames (8 left visible steps on the drops)
  shutter: 0.5,
  background: '#16110d',
};
