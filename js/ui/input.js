/* Keyboard, mouse and touch. */
/* ---------- input ---------- */
const scr = (v) => {
  v.project(camera);
  return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H, v.z];
};

function under(x, y, any) {
  let n = null,
    b = any ? 40 : 54;
  for (const h of holds) {
    if (
      h === G.hold ||
      !there(h) ||
      Math.abs(wrap(h.th - cam.th - look.th)) > 1.35 ||
      Math.abs(h.y - G.y) > 500 ||
      (!any && span(h, G.mode === 'step' ? G.to : G.hold) > TUNE.maxReach)
    )
      continue;
    const [sx, sy, z] = scr(surfPt(h, 0, hang(h) ? -14 : 0));
    if (z > 1) continue;
    const d = Math.hypot(sx - x, sy - y);
    if (d < b) {
      b = d;
      n = h;
    }
  }
  return n;
}

const aim = () => {
  const m = (maxLeap() * drag.pow) / drag.len;
  return [-drag.dx * m || 0, drag.dy * m || 0];
};

cv.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || paused || zoom) return;
  wake();
  kb = false;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch (_) {}
  const x = e.clientX,
    y = e.clientY,
    [dx, dy] = scr(surfPt(G, 10, 32)),
    near = Math.min(95, W * 0.2);
  drag = {
    x,
    y,
    dx: 0,
    dy: 0,
    len: 1,
    pow: 0,
    on: false,
    leap: inside() ? y > H * 0.62 : Math.hypot(x - dx, y - dy) < near,
    lt: look.th,
    ly: look.y,
    pick: under(x, y) || under(x, y, true),
  };
});

// Moving the finger turns the view. If the pointer runs into the edge of the window, the view keeps turning that way.
const turn = (dx, dy) => {
  if (inside() && !zoom) gaze.y = wrap(gaze.y + dx);
  else look.th = wrap(look.th + dx);
  if (!zoom) gaze.p = clamp(gaze.p + dy, -3, 3);
};

addEventListener('pointermove', (e) => {
  if (!(e.ctrlKey || e.shiftKey) || (drag && !drag.key) || paused || G.won || e.pointerType === 'touch')
    return;
  gaze.on = true;
  gaze.ex = e.clientX < W * 0.05 && e.movementX <= 0 ? -1 : e.clientX > W * 0.95 && e.movementX >= 0 ? 1 : 0;
  gaze.ey = e.clientY < H * 0.07 && e.movementY <= 0 ? 1 : e.clientY > H * 0.93 && e.movementY >= 0 ? -1 : 0;
  const sl = 0.0055 * (inside() ? 1 - 0.6 * Math.max(0, lens.k) : 1);
  turn(e.movementX * sl, -e.movementY * sl);
});

addEventListener('keyup', (e) => {
  if (e.key === 'Control' || e.key === 'Shift') gaze.on = false;
});

addEventListener('blur', () => {
  gaze.on = false;
});

cv.addEventListener('pointermove', (e) => {
  if (!e.isPrimary || (drag && drag.key) || (!drag && (e.ctrlKey || e.shiftKey))) return;
  if (!drag) {
    if (Math.hypot(e.movementX, e.movementY) > 2) kb = false;
    hover = under(e.clientX, e.clientY);
    return;
  }
  drag.dx = e.clientX - drag.x;
  drag.dy = e.clientY - drag.y;
  drag.len = Math.hypot(drag.dx, drag.dy) || 1;
  drag.on = drag.on || drag.len > 14;
  if (drag.leap) drag.pow = drag.len > 14 ? clamp(drag.len / TUNE.pull, 0.2, 1) : 0;
  else if (drag.on) {
    look.th = wrap(drag.lt - drag.dx * 0.0045);
    look.y = clamp(drag.ly + drag.dy * 0.9, -260, 360);
  }
});

cv.addEventListener('pointerup', (e) => {
  if (!e.isPrimary || !drag || drag.key) return;
  const d = drag;
  if (!d.on) step(d.pick);
  else if (d.leap && d.pow) leap(...aim());
  drag = null;
});

cv.addEventListener('pointercancel', () => {
  drag = null;
});

/* Keyboard: a direction moves the ring to the next branch that way. Tap Space to step, hold it to leap. */
const DIR = {
    KeyW: [0, 1],
    ArrowUp: [0, 1],
    KeyS: [0, -1],
    ArrowDown: [0, -1],
    KeyA: [-1, 0],
    ArrowLeft: [-1, 0],
    KeyD: [1, 0],
    ArrowRight: [1, 0],
  },
  down = new Set();

let space = 0,
  tilt0 = 0;

function seek(dx, dy, from) {
  let n = null,
    b = 1e9;
  if (dy < 0 && from.type !== 'floor' && from.y < 165) {
    const f = holds[13];
    f.th = from.th;
    if (
      !holds.some(
        (h) =>
          h !== from &&
          h.type !== 'floor' &&
          canReach(h) &&
          h.y < from.y - 25 &&
          Math.abs(wrap(h.th - from.th)) * surf(h.y) < 90,
      )
    )
      return f;
  }
  for (const h of holds) {
    if (h === from || !canReach(h) || h.type === 'floor' || (!(dy < 0) && span(h, from) > TUNE.maxReach))
      continue;
    const x = wrap(h.th - from.th) * surf(h.y),
      y = h.y - from.y,
      d = Math.hypot(x, y) || 1,
      c = (x * dx + y * dy) / d;
    if (c < 0.3) continue;
    const q = d / (c * c);
    if (q < b) {
      b = q;
      n = h;
    }
  }
  return n;
}

/* The branch the white ring starts on when he lands. On Nice it is the way up, or the way you are holding.
   On Naughty it usually starts on a branch that is reachable but worse: one that snaps, ducks or shocks, or one that leads sideways or back down.
   A key you were already holding does not count, so you have to look and choose. */
const LOWEST_TRICK = -45;
function firstPick(from) {
  const q = held(),
    up = seek(0, 1, from);
  if (!naughty) return (q && seek(q[0], q[1], from)) || up;
  if (!up || up.type === 'star' || up === FINISH || from.type === 'floor' || Math.random() >= LIES) return up;
  const bad = [];
  let total = 0;
  for (const h of holds) {
    if (h === up || h === from || h.type === 'floor' || h.type === 'star') continue;
    if (!canReach(h) || span(h, from) > TUNE.maxReach) continue;
    const dy = h.y - from.y;
    if (dy < LOWEST_TRICK) continue; // further down is off the bottom of the screen, where he can't see it
    let w = h.type === 'thin' || trap(h) ? 2.5 : hang(h) ? 1.5 : 0;
    if (dy < -10) w += 1.5;
    else if (dy < 30) w += 1;
    if (h === G.from) w *= 0.3; // rarely straight back where he came from, that is too easy to spot
    if (!w) continue;
    // so that pressing W without looking is not always the answer, favour the ones that A or D puts right
    if (nextRing(h, from, 0, 1) === up) w *= 0.12;
    else if (nextRing(h, from, -1, 0) === up || nextRing(h, from, 1, 0) === up) w *= 3;
    bad.push([h, (total += w)]);
  }
  if (!bad.length) return up;
  const r = Math.random() * total;
  return bad.find((b) => b[1] >= r)[0];
}

// the nearest branch in that direction from the one the ring is on
function nextRing(f, from, dx, dy) {
  let best = null,
    score = 1e9;
  for (const h of holds) {
    if (h === f || h === from || h.type === 'floor' || !canReach(h)) continue;
    if (!(dy < 0) && span(h, from) > TUNE.maxReach) continue;
    const x = wrap(h.th - f.th) * surf(f.y),
      y = h.y - f.y,
      along = x * dx + y * dy,
      aside = Math.abs(x * dy) + Math.abs(y * dx);
    if (along < 8 || aside > along * 1.9) continue;
    // up to 45 degrees off is fine. Past that only if there is nothing better
    const q = along + aside * 1.3 + (aside > along ? 400 : 0);
    if (q < score) {
      score = q;
      best = h;
    }
  }
  if (!best && dy < 0) best = seek(0, -1, f); // down to the next section, or the floor
  return best;
}

/* Moving the white ring. It goes to the nearest branch that really is in the direction pressed, measured from the ring.
   The opposite key always goes back the way it came. If there is nothing that way the ring stays put and gives a little shake. */
const trail = []; // the moves made since he landed: [where the ring was, direction, where it went]
function moveRing(dx, dy) {
  const from = base(),
    f = sel && canReach(sel) ? sel : from,
    last = trail[trail.length - 1];
  if (last && last[2] === f && last[1][0] === -dx && last[1][1] === -dy && canReach(last[0])) {
    trail.pop();
    sel = last[0];
    ringTick(true);
    return;
  }
  const best = nextRing(f, from, dx, dy);
  if (!best || best === f) return ringTick(false);
  trail.push([f, [dx, dy], best]);
  sel = best;
  ringTick(true);
}
const ringFx = { shake: 9 };
function ringTick(moved) {
  if (moved) ping(1150, 0.035, 'sine', 0.035, 1350);
  else {
    ringFx.shake = 0;
    ping(210, 0.07, 'triangle', 0.045, 170);
  }
}

// where a hoof is in its stride: [forward or back, how high]. First half on the ground, second half in the air
const hoofstep = (o) => {
  const u = ((((G.steps || 0) * GAIT + o) % 1) + 1) % 1;
  return u < 0.5
    ? [STRIDE * (1 - 4 * u), 0]
    : [-STRIDE * Math.cos((u - 0.5) * TAU), Math.sin((u - 0.5) * TAU)];
};

// on the floor A and D walk around the tree, and the ring keeps to the nearest branch overhead
function walk(dt, d) {
  G.walking = 0;
  if (!d || G.mode !== 'hold' || G.hold.type !== 'floor' || drag || space || G.won) return;
  G.walking = 1;
  G.dir = d;
  G.steps = (G.steps || 0) + dt;
  G.hold.th = wrap(G.hold.th + (d * WALK * dt) / surf(0));
  sel = null;
  if (Math.floor(G.steps * GAIT * 2) !== Math.floor((G.steps - dt) * GAIT * 2))
    ping(150, 0.05, 'triangle', 0.04, 90);
}

function keysTick(dt) {
  walk(
    dt,
    Math.sign(
      (down.has('KeyD') || down.has('ArrowRight') ? 1 : 0) -
        (down.has('KeyA') || down.has('ArrowLeft') ? 1 : 0),
    ),
  );
  const on = (k) => (down.has(k) ? 1 : 0);
  // already while he is stepping, flying or falling: work out where he lands and what comes after it
  G.pred =
    G.mode === 'air'
      ? foresee(G.vx, G.vy, { th: G.th, y: G.y, r: G.r, e0: G.e0, air: G.air, from: G.from })
      : G.mode === 'fall'
        ? G.to
        : null;
  const b0 = base(),
    fly = G.mode === 'air' || G.mode === 'fall';
  if (fly && !G.pred) sel = null;
  else if (b0 !== keysTick.b || !sel || !canReach(sel)) {
    if (b0 !== keysTick.b || G.mode !== 'zap') {
      sel = firstPick(b0);
      trail.length = 0;
    }
  }
  keysTick.b = b0;
  look.th = wrap(look.th + (on('KeyE') - on('KeyQ')) * 1.7 * dt);
  look.y = clamp(look.y + (on('KeyR') - on('KeyF')) * 260 * dt, -260, 360);
  if (!space) return;
  space += dt;
  if (space < 0.2 || G.mode !== 'hold' || G.won) {
    if (drag && drag.key) drag = null;
    return;
  }
  if (!drag && lick()) return;
  if (!drag) {
    const q = held();
    drag = {
      key: true,
      leap: true,
      on: true,
      len: 1,
      dx: 0,
      dy: 1,
      pow: clamp(0.2 + (space - 0.2) * 1.35, 0.2, 1),
    };
    tilt0 = q && q[0] && space > 0.4 ? q[0] * Math.min(0.55, (space - 0.4) * 1.6) : 0;
  }
  if (!drag.key) return;
  {
    const w = Math.sign(on('KeyD') + on('ArrowRight') - on('KeyA') - on('ArrowLeft'));
    if (w) {
      if (w !== keysTick.w) tilt0 += w * 0.14;
      tilt0 = clamp(tilt0 + w * (w * tilt0 < 0 ? 5.8 : 3.5) * dt, -1.35, 1.35);
    }
    keysTick.w = w;
  }
  drag.dx = -Math.sin(tilt0);
  drag.dy = Math.cos(tilt0);
  drag.pow = Math.min(1, drag.pow + dt * 1.35);
}

addEventListener('keydown', (e) => {
  const c = e.code;
  if (e.ctrlKey && (DIR[c] || c === 'Space')) e.preventDefault();
  else if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!$('intro').hidden) {
    if (c === 'Escape' || (c === 'KeyH' && !intro)) {
      closeHelp();
      e.preventDefault();
    }
    return;
  }
  if (c === 'KeyH' && !paused && !G.won) {
    openHelp(false);
    return;
  }
  if (e.target.type === 'range' && (c.startsWith('Arrow') || c === 'Tab')) return;
  if (c === 'Escape' && !$('mix').hidden) {
    mixer(false);
    return;
  }
  if (G.won || paused || (e.target.tagName === 'BUTTON' && (c === 'Space' || c === 'Enter'))) return;
  if (c === 'Space' || DIR[c]) e.preventDefault();
  if (c === 'Space' || DIR[c] || /^Key[QERF]$/.test(c)) {
    kb = true;
    wake();
  }
  if (c === 'KeyZ' && !e.repeat) {
    $('far').click();
    return;
  }
  if (c === 'Digit0' || c === 'Numpad0') {
    lens.to = 0;
    return;
  }
  if (zoom) {
    if (/^(Key[QE]|Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(c)) down.add(c);
    return;
  }
  if (e.repeat) return;
  // S, Down or Escape calls off a charging leap; Space must be pressed again to start another
  if (drag && drag.key && (c === 'KeyS' || c === 'ArrowDown' || c === 'Escape')) {
    drag = null;
    space = 0;
    ping(300, 0.12, 'triangle', 0.08, 180);
    return;
  }
  down.add(c);
  if (c === 'Space' && !space) space = 0.0001;
  else if (DIR[c] && DIR[c][0] && G.hold.type === 'floor' && G.mode === 'hold') {
  } else if (DIR[c] && !(drag && drag.key)) {
    moveRing(...DIR[c]);
  } else if (c === 'KeyP') $('fps').hidden = !$('fps').hidden;
  else if (c === 'KeyV') $('view').click();
  else if (c === 'KeyM') $('isound').click();
});

addEventListener('keyup', (e) => {
  down.delete(e.code);
  if (e.code !== 'Space' || !space) return;
  const short = space < 0.2;
  space = 0;
  if (drag && drag.key) {
    const a = aim();
    drag = null;
    leap(...a);
  } else if (short && sel) step(sel);
});

addEventListener('blur', () => {
  down.clear();
  space = 0;
  if (drag && drag.key) drag = null;
});

for (const b of document.querySelectorAll('header button')) b.addEventListener('click', () => b.blur());
