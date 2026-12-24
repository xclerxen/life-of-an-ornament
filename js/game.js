/* Restarting, finishing a level, winning, and one tick of the whole game. */
function reset() {
  G.reset();
  cat.reset();
  kid.state = 'wait';
  kid.t = 8;
  look.th = look.y = 0;
  for (const h of holds) h.reset();
  sel = null;
  level = 1;
  paused = false;
  $('win').hidden = $('done').hidden = true;
}

function levelDone() {
  paused = true;
  settle = 0.7;
  drag = null;
  G.queue = null;
  $('lscore').textContent =
    clock() +
    ' with ' +
    falls() +
    (naughty ? ', on Naughty. ' : ', on Nice. ') +
    (cat.swats ? ' The cat got you ' + (cat.swats === 1 ? 'once.' : cat.swats + ' times.') : '');
  setTimeout(() => {
    $('done').hidden = false;
    $('on').focus();
  }, 700);
  burst(FINISH, '#ffd98a', 26);
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => ping(f, 0.5), i * 130));
}

function win() {
  if (G.won) return;
  G.won = true;
  $('score').textContent =
    clock() +
    ' with ' +
    falls() +
    (naughty ? ', on Naughty. ' : ', on Nice. ') +
    (cat.swats ? ' The cat got you ' + (cat.swats === 1 ? 'once.' : cat.swats + ' times.') : '');
  $('win').hidden = false;
  $('replay').focus();
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => ping(f, 0.6), i * 140));
}

function burst(h, c, n) {
  const r = surf(h.y);
  for (let i = 0; i < n; i++)
    bits.push({
      x: Math.sin(h.th) * r + OX(h.y),
      y: h.y + 4,
      z: Math.cos(h.th) * r,
      vx: (Math.random() - 0.5) * 190,
      vy: Math.random() * 170,
      vz: (Math.random() - 0.5) * 190,
      t: 1,
      c: new THREE.Color(c).convertSRGBToLinear(),
    });
  if (bits.length > 120) bits.splice(0, bits.length - 120);
}

function update(dt) {
  if (!G.won) G.time += dt;
  G.rush = Math.max(0, (G.rush || 0) - dt);
  if (G.rush > 0 && Math.random() < dt * 14) burst({ th: G.th, y: G.y + 30 }, '#ffb3d1', 1);
  G.shake *= Math.exp(-7 * dt);
  G.far = Math.max(0, G.far - dt);
  G.bad = Math.max(0, G.bad - dt);
  if (G.say && (G.sayT -= dt) <= 0) G.say = null;
  for (const h of holds) {
    if (h.trap === 'wire') {
      h.clk += dt;
      if (h.clk >= h.T) h.clk = 0;
    }
    if (h.licked && (h.licked -= dt) <= 0) {
      h.licked = 0;
      h.o.traverse((o) => {
        if (o.isMesh && o.userData.solid && h.mat) o.material = h.mat;
      });
    }
    if (h.ring) h.ring = Math.max(0, h.ring - dt * 0.7);
    if (
      h.type === 'flower' &&
      h.lit &&
      !h.gone &&
      (h.life -= dt) <= 0 &&
      !(G.mode === 'step' && G.from === h)
    ) {
      const on = G.mode === 'hold' && G.hold === h;
      h.gone = 6;
      h.lit = false;
      burst(h, '#d9283c', 12);
      if (on) slip('flowerF');
    }
    if (h.sink && h !== G.hold) h.sink = Math.max(0, h.sink - dt * 0.6);
    if (h.mv && h.mv < 1) {
      h.mv = Math.min(1, h.mv + dt / (h.type === 'star' ? 0.9 : 0.17));
      const e = smooth(h.mv);
      if (h.type === 'star') h.y = lerp(topY, STAR2, e) + Math.sin(e * Math.PI) * 60;
      else {
        h.th = h.rth + wrap(h.alt.th - h.rth) * e;
        h.y = lerp(h.ry, h.alt.y, e);
      }
    }
    if (h.grow) h.grow = Math.max(0, h.grow - dt * 6);
    if (h.gone) {
      h.gone = Math.max(0, h.gone - dt);
      if (h.gone < 1) {
        h.gone = 0;
        h.grow = 1;
      }
      if (!h.gone) {
        h.life = TUNE.thinLife;
        if (h.trap === 'shy') h.done = false;
      }
    }
    if (h.type === 'thin' && !h.gone) {
      const on = h === G.hold && (G.mode === 'hold' || G.mode === 'step');
      if (!on) h.life = Math.min(TUNE.thinLife, h.life + dt * 0.5);
      h.y = h.ry - 14 * (1 - h.life / TUNE.thinLife);
    }
    if (h.type === 'ball' && (h.a || h.v)) {
      h.v += (-TUNE.swing * Math.sin(h.a) - TUNE.damp * h.v) * dt;
      h.a = clamp(h.a + h.v * dt, -1.25, 1.25);
      h.th = h.rth + (Math.sin(h.a) * LEN) / surf(h.ry);
      h.y = h.ry + LEN - Math.cos(h.a) * LEN;
      h.vx = Math.cos(h.a) * h.v * LEN * 1.6;
      h.vy = Math.sin(h.a) * h.v * LEN * 1.6;
      if (Math.abs(h.a) < 0.004 && Math.abs(h.v) < 0.01) {
        h.a = h.v = h.vx = h.vy = 0;
        h.th = h.rth;
        h.y = h.ry;
      }
    }
  }
  if (!G.won) {
    updateKid(dt);
    cat.update(dt);
    cat.makeRoom(dt);
  }
  if (G.mode === 'hold') {
    const h = G.hold;
    G.th = h.th;
    G.y = h.y;
    if (!there(h)) {
      slip(null);
      return;
    }
    if (h.type === 'candy' && !h.licked && G.thud > 0.22) {
      const q = G.queue;
      if (lick()) {
        G.queue = q;
        return;
      }
    }
    const tr = trap(h); // nothing there: he falls, he never floats
    if (tr === 'wire') {
      const w = wire(h);
      if (w === 2) {
        zap(h);
        return;
      }
      if (w === 1 && (G.buzz = (G.buzz || 0) - dt) <= 0) {
        ping(120, 0.05, 'sawtooth', 0.06);
        G.buzz = 0.13;
      }
    }
    if (tr === 'shy') {
      // it lets you land, then loses its nerve and ducks into the tree
      if (!h.sink) {
        taunt('shy', 1.9);
        ping(700, 0.16, 'square', 0.05, 1100);
      }
      const was = h.sink;
      h.sink += dt;
      if (was < PRETEND * 0.55 && h.sink >= PRETEND * 0.55) ping(240, 0.4, 'sawtooth', 0.06, 110);
      if (h.sink >= PRETEND) {
        h.sink = 0;
        h.gone = 7;
        taunt('sink');
        ping(160, 0.3, 'sawtooth', 0.08, 50);
        slip(null);
        return;
      }
    }
    if (tr === 'sink') {
      h.sink += dt;
      if (h.sink >= SINK) {
        h.sink = 0;
        h.gone = 4;
        taunt('sink');
        ping(160, 0.3, 'sawtooth', 0.08, 50);
        slip(null);
        return;
      }
    }
    G.grip = clamp(
      G.grip +
        (firm(h)
          ? 42
          : ({ thin: -9 * GRIP, candy: -9 * GRIP, present: 14, bell: 22, flower: 0 }[h.type] ??
            -(5 + Math.abs(h.v) * 6) * GRIP)) *
          dt *
          (G.rush > 0 && !firm(h) && !['present', 'bell'].includes(h.type) ? 0 : 1),
      0,
      100,
    );
    if (h.type === 'thin') {
      const was = h.life;
      h.life -= dt;
      if (was > 0.7 && h.life <= 0.7) ping(95, 0.3, 'sawtooth', 0.05, 70);
      if (h.life <= 0) {
        snap(h);
        slip('thinF');
        return;
      }
    }
    if (G.grip <= 0) slip();
    else if (G.queue) {
      const q = G.queue;
      G.queue = null;
      step(q);
    }
  } else if (G.mode === 'step') {
    G.p += dt / G.dur;
    G.grip -= (G.need * dt) / G.dur;
    if (G.to.type === 'dead' && G.p > 0.5) {
      // front hooves tested it first, so you can save it
      snap(G.to);
      G.tilt0 = flight();
      G.thud = 0;
      G.thump = 0.6;
      G.offT = wrap(G.th - G.from.th);
      G.offY = G.y - G.from.y;
      G.grip -= TUNE.deadCost;
      G.bad = 2.4;
      G.mode = 'hold';
      G.hold = G.from;
      G.shake = calm ? 0 : 6;
      if (G.grip <= 0) {
        G.grip = 0;
        slip();
      }
      return;
    }
    if (naughty && G.p > 0.3 && !G.to.done && G.to.trap === 'dodge') {
      flee(G.to);
      G.mode = 'hold';
      G.hold = G.from;
      G.grip -= 16;
      G.shake = calm ? 0 : 5;
      if (G.grip <= 0) {
        G.grip = 0;
        slip();
      }
      return;
    }
    if (trap(G.to) === 'wire' && G.p > 0.35 && wire(G.to) === 2) {
      zap(G.to);
      return;
    }
    const e = smooth(clamp((G.p - 0.3) / 0.7, 0, 1));
    G.th = G.from.th + wrap(G.to.th - G.from.th) * e;
    G.y = lerp(G.from.y, G.to.y, e);
    if (G.grip <= 0 || !there(G.to)) {
      G.grip = Math.max(0, G.grip);
      slip();
    } else if (G.p >= 1) {
      G.hold = G.to;
      G.mode = 'hold';
      G.thud = 0;
      G.thump = 0.35;
      G.tilt0 = 0;
      if (G.to.type === 'ball') G.to.v += G.dir * 0.6;
      arrive(G.to);
      if (G.to.type === 'star') win();
    }
  } else if (G.mode === 'air') {
    {
      const k = (q) => (down.has(q) ? 1 : 0),
        w = kb ? Math.sign(k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft')) : 0;
      if (w) {
        const s = clamp((G.steer || 0) + w * 620 * dt, -170, 170);
        G.vx += s - (G.steer || 0);
        G.steer = s;
      }
    }
    G.air += dt;
    G.vy -= TUNE.gravity * dt;
    G.y += G.vy * dt;
    follow();
    G.th = wrap(G.th + (G.vx * dt) / G.r);
    let hit = null,
      bd = 36;
    if (G.air > 0.1 && G.vy < 180)
      for (const h of holds) {
        if (!there(h) || h.type === 'floor' || (h === G.from && G.air < 0.5)) continue;
        const d = span(h, G) - (h.type === 'candy' ? 26 : 0);
        if (d < 72 && !h.done && trap(h) === 'dodge') {
          flee(h);
          continue;
        }
        if (d < bd) {
          bd = d;
          hit = h;
        }
      }
    if (hit && hit.type === 'dead') {
      snap(hit);
      G.bad = 2.4;
      G.vy = Math.min(G.vy, -300);
    } else if (hit) land(hit, false);
    else if (G.y <= 0) {
      G.y = 0;
      land(holds.slice(0, 14).sort((a, b) => span(a, G) - span(b, G))[0], false);
    } else if (G.vy < -560) slip('farF');
  } else if (G.mode === 'lick') {
    const h = G.hold;
    G.th = h.th;
    G.y = h.y;
    if ((G.lap -= dt) <= 0) {
      G.lap = 0.32;
      ping(620 + Math.random() * 120, 0.11, 'sine', 0.09, 980);
    }
    if ((G.lickT -= dt) <= 0) {
      h.licked = 15;
      G.mode = 'hold';
      G.thud = 9;
      G.offT = G.offY = G.offR = G.tilt0 = 0;
      G.grip = 100;
      G.rush = RUSH;
      taunt('rush', 2.6);
      burst(h, '#ff9ac0', 22);
      [880, 1175, 1568].forEach((f, i) => setTimeout(() => ping(f, 0.18, 'triangle', 0.12), i * 70));
      h.o.traverse((o) => {
        if (o.isMesh && o.userData.solid) {
          h.mat = h.mat || o.material;
          const m = h.mat.clone();
          m.onBeforeCompile = h.mat.onBeforeCompile;
          {
            const k = h.mat.customProgramCacheKey();
            m.customProgramCacheKey = () => k;
          }
          m.color.multiplyScalar(0.45);
          o.material = m;
        }
      });
    }
  } else if (G.mode === 'zap') {
    G.zapT -= dt;
    if (G.zapT <= 0) slip(null);
  } else {
    if (!there(G.to)) {
      G.to = catcher();
      G.fy = G.y;
      G.fth = G.th;
    }
    G.air += dt;
    G.vy = Math.min(G.vy + TUNE.gravity * dt, 1000);
    G.y -= G.vy * dt;
    const p = clamp((G.fy - G.y) / Math.max(1, G.fy - G.to.y), 0, 1);
    G.th = G.fth + wrap(G.to.th - G.fth) * smooth(p);
    follow();
    if (G.y <= G.to.y) {
      G.y = G.to.y;
      land(G.to, true);
    }
  }
  if (G.thud < 1.2) G.thud += dt;
  for (const b of bits) {
    b.t -= dt * 1.2;
    b.vy -= 420 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
  }
  while (bits.length && bits[0].t <= 0) bits.shift();
  if (G.mode !== 'hold') {
    const k = Math.exp(-4 * dt);
    look.th *= k;
    look.y *= k;
  }
}
