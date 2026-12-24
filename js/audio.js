/* Music and sound effects. */
/* ---------- sound ---------- */
let ac = null,
  muted = false,
  music = true;

// Dance of the Sugar Plum Fairy (Tchaikovsky), recorded by Kevin MacLeod, incompetech.com, CC BY 4.0. Volume raised, end trimmed.
const player = new Audio('assets/sugarplum.mp3');

player.loop = true;

player.preload = 'auto';

player.volume = 0.13;

let begun = false;

const tune = () => {
  if (begun && music && !muted && !document.hidden) player.play().catch(() => {});
  else player.pause();
};

document.addEventListener('visibilitychange', tune);

// effects sit well above the music; the compressor stops several at once from crackling
let FX = 2.8;

let bus = null;

const out = () => {
  if (!bus) {
    bus = ac.createDynamicsCompressor();
    bus.threshold.value = -10;
    bus.ratio.value = 8;
    bus.attack.value = 0.002;
    bus.release.value = 0.12;
    bus.connect(ac.destination);
  }
  return bus;
};

function ping(f, d = 0.18, type = 'sine', v = 0.12, to = f) {
  if (muted || !ac) return;
  v *= FX;
  if (v <= 0.0011) return;
  const o = ac.createOscillator(),
    a = ac.createGain(),
    t = ac.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + d);
  a.gain.setValueAtTime(v, t);
  a.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(a).connect(out());
  o.start(t);
  o.stop(t + d);
}

const crack = () => {
  ping(190, 0.07, 'square', 0.12, 60);
  setTimeout(() => ping(130, 0.09, 'square', 0.09, 50), 50);
};

function wake() {
  if (!begun) {
    begun = true;
    tune();
  }
  try {
    ac = ac || new (window.AudioContext || webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch (e) {}
}
