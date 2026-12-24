/* Stepping, leaping, licking, and how far he can reach. */
const base = () =>
    G.mode === 'step' ? G.to : (G.mode === 'air' || G.mode === 'fall') && G.pred ? G.pred : G.hold,
  canReach = (h) => there(h) && h !== base() && (span(h, base()) <= TUNE.maxReach || below(h, base()));

// Going down he can lower himself further than he can reach up: across the gap between two sections, or to the floor
const below = (h, f) => {
  const dy = f.y - h.y;
  return (
    h.type !== 'dead' &&
    h.type !== 'star' &&
    dy > 45 &&
    dy < (h.type === 'floor' ? 165 : 300) &&
    Math.abs(wrap(h.th - f.th)) * surf(h.y) < 185
  );
};

const price = (h) => {
  const d = span(h, G.hold);
  return h.y < G.hold.y - 20 ? cost(Math.min(d, 115)) * 0.45 : cost(d);
};

function step(h) {
  // he licks first, then takes the step you asked for
  if (h && h !== G.hold && there(h) && G.mode === 'hold' && G.hold.type === 'candy' && !G.hold.licked) {
    if (lick()) G.queue = h;
    return false;
  }
  if (h && G.mode === 'lick') {
    G.queue = h;
    return true;
  }
  if (G.won || !h) return false;
  if (G.mode === 'step' || ((G.mode === 'air' || G.mode === 'fall') && G.pred && h !== G.pred)) {
    G.queue = h;
    return true;
  }
  if (G.mode !== 'hold' || h === G.hold || !there(h)) return false;
  const d = span(h, G.hold);
  if (d > TUNE.maxReach && !below(h, G.hold)) {
    G.far = 1.6;
    ping(150, 0.12, 'triangle', 0.1);
    return false;
  }
  const du = wrap(h.th - G.th) * surf(G.y);
  if (Math.abs(du) > 8) G.dir = Math.sign(du);
  G.mode = 'step';
  G.from = G.hold;
  G.to = h;
  G.p = 0;
  G.dur = Math.min(0.85, 0.2 + 0.5 * (d / TUNE.maxReach) ** 2);
  G.need = G.rush > 0 ? 0 : price(h);
  if (G.rush > 0) G.dur *= 0.62;
  G.stepped++;
  ping(320 + Math.random() * 60, 0.07, 'triangle', 0.1);
  return true;
}

const spring = () => (G.hold.type === 'present' ? Math.min(1.4, 900 / maxLeap()) : 1),
  leapCost = (p) => (G.hold.type === 'present' ? 0 : 34 * p * p);

function arrive(h) {
  if ((h === FINISH || (h.t > 1 && h.t < 6)) && level === 1 && !paused) levelDone();
  if (h.type === 'flower' && !h.lit) {
    h.lit = true;
    h.life = BLOOM;
    G.grip = 100;
    [660, 880, 1100].forEach((f, i) => setTimeout(() => ping(f, 0.2, 'sine', 0.09), i * 70));
    burst(h, '#ff8fa0', 10);
  }
  if (h.type === 'present') ping(300, 0.2, 'sine', 0.14, 520);
  if (h.type === 'bell') {
    h.ring = 1;
    ping(1320, 1, 'sine', 0.16);
    ping(1980, 0.7, 'sine', 0.07);
    if (kid.state === 'wait') {
      kid.state = 'reach';
      kid.t = 1.4;
      kid.ball = h;
      kid.side = Math.random() < 0.5 ? -1 : 1;
    }
  }
}

const boost = () => {
  if (G.hold.type !== 'ball') return [0, 0];
  const x = G.hold.vx * TUNE.ballBoost,
    y = G.hold.vy * TUNE.ballBoost,
    k = Math.min(1, 110 / (Math.hypot(x, y) || 1));
  return [x * k, y * k];
};

function lick() {
  const h = G.hold;
  if (G.mode !== 'hold' || h.type !== 'candy' || h.licked) return false;
  G.mode = 'lick';
  G.lickT = LICK;
  G.lap = 0;
  G.queue = null;
  drag = null;
  taunt('lick', LICK);
  return true;
}

function leap(vx, vy) {
  if (lick()) return false;
  if (G.mode !== 'hold' || G.won) return false;
  const [bx, by] = boost();
  G.grip = Math.max(0, G.grip - (G.rush > 0 ? 0 : 1) * GRIP * leapCost(Math.hypot(vx, vy) / maxLeap()));
  const sp = spring();
  G.vx = vx * sp + bx;
  G.vy = vy * sp + by;
  G.from = G.hold;
  G.steer = 0;
  G.r = deerR();
  G.e0 = G.r - hug(G.y);
  G.fl0 = 0;
  G.mode = 'air';
  G.air = 0;
  if (G.hold.type === 'ball') G.hold.v -= vx / 260;
  if (Math.abs(G.vx) > 20) G.dir = Math.sign(G.vx);
  G.leapt++;
  ping(260, 0.25, 'triangle', 0.14, 620);
  return true;
}

const taunt = (k, t = 2.8) => {
  G.say = k;
  G.sayT = t;
};

/* In the air he holds one pose, like a leaping stag: nose up, front legs tucked, back legs trailing. flight() says how far into it he is, 0 to 1.
   It eases in as he leaves the branch and out again before he lands. His body never stretches, flips or changes size. */
function flight() {
  if (G.mode === 'step')
    return (
      smooth(clamp((G.p - 0.26) / 0.2, 0, 1)) *
      Math.max(1 - smooth(clamp((G.p - 0.8) / 0.2, 0, 1)), smooth(clamp((G.y - G.to.y - 4) / 28, 0, 1)))
    );
  if (G.mode === 'air') return smooth(clamp(G.air / 0.14, 0, 1));
  if (G.mode === 'fall')
    return (
      lerp(G.fl0 || 0, 1, smooth(clamp(G.air / 0.18, 0, 1))) * smooth(clamp((G.y - G.to.y - 8) / 80, 0, 1))
    );
  return 0;
}

const aloft = () => Math.max(flight(), G.mode === 'hold' ? G.tilt0 * Math.exp(-13 * G.thud) : 0);

/* His distance from the trunk. In the air he follows the outline of the tree, a hoof's width off the leaves, so next to the branches around him he never looks bigger or smaller.
   He eases from the branch he left onto that line, and from it onto the branch that catches him, both on an S-curve. */
const hug = (y) => {
    let a = 0;
    for (let k = -4; k <= 4; k++) a += surf(y + k * 9);
    return Math.max(surf(y), a / 9);
  },
  sig = (x) => {
    x = clamp(x, 0, 1);
    return x * x * x * (x * (6 * x - 15) + 10);
  };

function follow() {
  const near = G.mode === 'fall' ? sig((G.y - G.to.y) / 130) : 1;
  G.r = Math.max(surf(G.y) + 1, hug(G.y) + 11 * sig(G.air / 0.26) * near + G.e0 * (1 - sig(G.air / 0.34)));
}

const deerR = () =>
  G.mode === 'fall' || G.mode === 'air'
    ? G.r
    : surf(G.y) + (G.mode === 'hold' ? (G.offR || 0) * Math.exp(-9 * G.thud) : 0);

const held = () => {
  const on = (k) => (down.has(k) ? 1 : 0),
    x = Math.sign(on('KeyD') + on('ArrowRight') - on('KeyA') - on('ArrowLeft')),
    y = Math.sign(on('KeyW') + on('ArrowUp') - on('KeyS') - on('ArrowDown')),
    l = Math.hypot(x, y);
  return l ? [x / l, y / l] : null;
};
