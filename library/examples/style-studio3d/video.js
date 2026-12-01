// video.js: style-studio3d. 30 fps: the Blender shots are baked at 30 fps (a 60 fps EEVEE pass would take ~30 min).
window.VIDEO = {
  name: 'style-studio3d',
  width: 1080, height: 1920,
  fps: 30,
  duration: 14,
  bpm: 112.8,
  audio: 'audio/mix.wav',
  loop: false,
  formats: ['9x16'],
  motionBlur: 1,                  // the baked frames are already single moments; slow moves need no blur
  shutter: 0.5,
  grain: 0.03,
  background: '#050506',
};
