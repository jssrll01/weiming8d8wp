let cfg = { haptic: true, sound: false };
let ac = null;

const vibrate = (p) => {
  if (cfg.haptic && navigator.vibrate) {
    try { navigator.vibrate(p); } catch {}
  }
};

const beep = (freq = 660, dur = 60) => {
  if (!cfg.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.value = 0.04;
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur / 1000);
  } catch {}
};

export const feedback = {
  configure(next) { cfg = { ...cfg, ...next }; },
  tap() { vibrate(8); beep(520, 30); },
  success() { vibrate([10, 40, 10]); beep(780, 80); },
  error() { vibrate([30, 30, 30]); beep(220, 120); },
};
