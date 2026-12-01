// video.js: style-paper. Stop-motion by design: poses change 12 times a second (on twos), so the file is 24 fps and
// every pose is exactly 2 frames; motion blur is off because a stop-motion frame is a still photograph.
window.VIDEO = {
  name: 'style-paper',
  width: 1080, height: 1920,
  fps: 24,
  duration: 14,
  bpm: 90.27,                     // measured from the track window (beats.js)
  audio: 'audio/mix.wav',
  loop: false,
  formats: ['9x16'],
  motionBlur: 1,
  shutter: 0.5,
  grain: 0.03,
  background: '#BE9563',
};
