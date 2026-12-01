// video.js: one place for the film's size, length and sound. The renderer reads it from the page.
window.VIDEO = {
  name: 'reel',
  width: 1080, height: 1920,      // default format; --formats renders the others from the same timeline
  fps: 60,
  duration: 15,                   // seconds
  bpm: 120,                       // the grid the cuts land on (B.grid) and synth.mjs plays
  audio: 'audio/mix.wav',         // '' for silent; a supplied track or synth.mjs output
  loop: false,                    // true: last frame must equal the first (qc.mjs checks it)
  genre: '',                      // the router's kind: launch | ad | brand | ui | data | explainer | music | product | mood | long | test
                                  // (qc: launch/ad/brand need a >= 4 s end title; music and loops need none)
  formats: ['9x16', '1x1', '16x9'],
  motionBlur: 'auto',             // 'auto' adaptive (default), 'high' for final masters with whips, a number = fixed, 1 = off
  shutter: 0.5,                   // fraction of a frame the shutter is open (0.5 = film's 180-degree look)
  grain: 0.035,                   // film grain added at encode (0.02-0.05; 0 = clean). Don't also draw grain in the page
  background: '#000',
};
