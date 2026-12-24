/* What catches him, what drops him, and working out where a leap will land. */
function flee(h) {
  // the branch leaves just as your hooves arrive
  h.done = true;
  ping(700, 0.16, 'square', 0.05, 1500);
  if (h.trap === 'dodge') {
    h.mv = 0.001;
    taunt('dodge');
  } else {
    h.gone = 7;
    taunt('shy');
  }
}

function zap(h) {
  if (G.mode === 'zap' || G.mode === 'fall') return;
  G.hold = h;
  G.th = h.th;
  G.y = h.y;
  G.mode = 'zap';
  G.zapT = 1;
  G.queue = null;
  drag = null;
  G.shake = calm ? 0 : 16;
  taunt('zap');
  const f = $('flash');
  f.style.transition = 'none';
  f.style.opacity = calm ? 0.15 : 0.5;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      f.style.transition = 'opacity .5s';
      f.style.opacity = 0;
    }),
  );
  for (let i = 0; i < 13; i++)
    setTimeout(() => {
      if (G.mode === 'zap') {
        ping(90 + Math.random() * 900, 0.08, 'sawtooth', 0.09, 60);
        if (i % 3 === 0) burst(h, i % 2 ? '#bfeaff' : '#ffd98a', 7);
      }
    }, i * 72);
}

function snap(h) {
  h.gone = 12;
  crack();
  burst(h, h.type === 'dead' ? '#b5673a' : '#3f9a68', 14);
}

/* Runs a leap ahead of time, by the same rules as the real one, and says which branch will catch him. */
function foresee(vx, vy, o) {
  const D = 1 / 60,
    y0 = o.y;
  let th = o.th,
    y = o.y,
    air = o.air || 0,
    R = o.r;
  const near = [];
  for (const h of holds)
    if (
      there(h) &&
      h.type !== 'floor' &&
      h.type !== 'dead' &&
      h.trap !== 'dodge' &&
      Math.abs(h.y - y) < 560 &&
      Math.abs(wrap(h.th - th)) * surf(h.y) < 900
    )
      near.push(h);
  for (let i = 0; i < 110; i++) {
    air += D;
    vy -= TUNE.gravity * D;
    y += vy * D;
    R = Math.max(surf(y) + 1, hug(y) + 11 * sig(air / 0.26) + (o.e0 || 0) * (1 - sig(air / 0.34)));
    th = wrap(th + (vx * D) / R);
    if (air > 0.1 && vy < 180) {
      let n = null,
        bd = 36;
      for (const h of near) {
        if (h === o.from && air < 0.5) continue;
        if (Math.abs(h.y - y) > 64) continue;
        const d = span(h, { th, y }) - (h.type === 'candy' ? 26 : 0);
        if (d < bd) {
          bd = d;
          n = h;
        }
      }
      if (n) return n;
    }
    if (y <= 0 || vy < -560) return null;
  }
  return null;
}

// what catches him when he falls: the tree gets wider below, so the nearest firm branch under him that is really there
function catcher() {
  let best = null,
    bs = 1e9;
  for (const h of holds) {
    if (!firm(h) || !there(h) || h.type === 'star' || trap(h) === 'shy' || trap(h) === 'sink') continue;
    const dy = G.y - h.y;
    if (dy < (G.y > tiers[5].yt + 20 ? 20 : 150) && h.type !== 'floor') continue;
    const s = Math.max(dy, 0) + Math.abs(wrap(h.th - G.th)) * surf(h.y) * 1.6;
    if (s < bs) {
      bs = s;
      best = h;
    }
  }
  return best;
}

function slip(why = 'gripF', dest = null) {
  if (G.mode === 'fall') return;
  if (!dest) cat.playerFell();
  if (why && !G.bad && G.mode !== 'zap') taunt(why, 3);
  const was = G.mode,
    keepF = aloft();
  G.falls++;
  G.queue = null;
  drag = null;
  G.air = 0;
  const best = catcher();
  {
    const f = keepF,
      R = deerR(),
      v = was === 'air' ? Math.max(0, -G.vy) : 0;
    G.mode = 'fall';
    G.fl0 = f;
    G.r = R;
    G.e0 = R - hug(G.y);
    G.vy = v;
  }
  G.to = there(dest) ? dest : best;
  G.fy = G.y;
  G.fth = G.th;
  ping(520, 0.6, 'sawtooth', 0.06, 90);
}

function land(h, hard) {
  G.r1 = undefined;
  G.tilt0 = flight();
  G.offR = deerR() - surf(h.y);
  G.offT = wrap(G.th - h.th);
  G.offY = G.y - h.y;
  G.thud = 0;
  G.thump = hard ? 1 : 0.4;
  G.mode = 'hold';
  G.hold = h;
  if (h.type === 'ball') {
    h.v += clamp(G.vx / 170, -2.6, 2.6);
    ping(1180, 0.5, 'sine', 0.1);
  } else ping(hard ? 120 : 210, 0.14, 'triangle', 0.16);
  if (h.type === 'thin') h.life = Math.min(h.life, TUNE.thinLife * 0.6);
  if (hard && h.trap === 'wire') h.clk = 0; // one free breath after a fall
  if (hard) {
    G.grip = 60;
    G.shake = calm ? 0 : 12;
  }
  if (firm(h)) burst(h, '#fff8ea', hard ? 18 : 8);
  G.vx = G.vy = 0;
  arrive(h);
  if (h.type === 'star') win();
}
