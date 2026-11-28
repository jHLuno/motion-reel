// video.js: one place for the film's size, length and sound. The renderer reads it from the page.
window.VIDEO = {
  name: 'reel',
  width: 1080, height: 1920,      // default format; --formats renders the others from the same timeline
  fps: 60,
  duration: 15,                   // seconds
  bpm: 120,                       // the grid the cuts land on (B.grid) and synth.mjs plays
  audio: 'audio/mix.wav',         // '' for silent; a supplied track or synth.mjs output
  loop: false,                    // true: last frame must equal the first (qc.mjs checks it)
  formats: ['9x16', '1x1', '16x9'],
  motionBlur: 4,                  // sub-frames per frame for the final render (1 = off; drafts: --blur=1)
  shutter: 0.5,                   // fraction of a frame the shutter is open (0.5 = film's 180-degree look)
  background: '#000',
};
