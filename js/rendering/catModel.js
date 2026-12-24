/* Draws and poses the cat, and its red swing circle. */
scene.add(here);

/* ---------- the cat, on screen ---------- */
const catG = new THREE.Group();

scene.add(catG);

const CK = 1.45;

const PUSS = {};

{
  const fuzz = (k, par = catG) => {
    const o = mesh(GEO[k], toy);
    o.frustumCulled = false;
    par.add(o);
    if (!coarse)
      for (const m of [SHELLS[0], SHELLS[1], SHELLS[3]]) {
        const q = new THREE.Mesh(o.geometry, m);
        q.frustumCulled = false;
        o.add(q);
      }
    return o;
  };
  PUSS.body = fuzz('catbody');
  PUSS.head = new THREE.Group();
  catG.add(PUSS.head);
  PUSS.calm = fuzz('cathead', PUSS.head);
  PUSS.hiss = fuzz('cathiss', PUSS.head);
  PUSS.paws = [0, 1, 2, 3].map(() => fuzz('catpaw'));
  // legs and tail are soft striped tubes bent along a curve
  PUSS.tube = (n, seg, stripe, sock) => {
    const g = new THREE.BufferGeometry(),
      A = (k) => new Float32Array(n * seg * k),
      C = A(3),
      Q = A(3),
      I = [],
      b = new THREE.Color('#8b94a4'),
      d = new THREE.Color('#454c5c'),
      w = new THREE.Color('#c9c4bb'),
      c = new THREE.Color();
    for (let i = 0; i < n; i++)
      for (let j = 0; j < seg; j++) {
        const t = i / (n - 1),
          v = i * seg + j,
          a = (j / seg) * TAU;
        c.copy(b).lerp(
          d,
          clamp((Math.sin(t * stripe + Math.sin(a * 2) * 0.35) - 0.3) * 3, 0, 1) *
            smooth(clamp((t - 0.2) / 0.16, 0, 1)),
        );
        if (sock) c.lerp(w, clamp((t - 0.72) * 14, 0, 1));
        else c.lerp(d, clamp((t - 0.86) * 14, 0, 1));
        C.set([c.r, c.g, c.b], v * 3);
        Q.set([Math.cos(a) * 7, -t * 70, Math.sin(a) * 7], v * 3);
        if (i < n - 1) {
          const e = i * seg + ((j + 1) % seg);
          I.push(v, e, v + seg, e, e + seg, v + seg);
        }
      }
    g.setAttribute('position', new THREE.BufferAttribute(A(3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(A(3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setAttribute('rp', new THREE.BufferAttribute(Q, 3));
    g.setAttribute('fz', new THREE.BufferAttribute(A(1).fill(1), 1));
    g.setIndex(I);
    const o = mesh(g, toy);
    o.frustumCulled = false;
    catG.add(o);
    if (!coarse)
      for (const m of [SHELLS[1], SHELLS[3]]) {
        const q = new THREE.Mesh(g, m);
        q.frustumCulled = false;
        o.add(q);
      }
    o.n = n;
    o.seg = seg;
    return o;
  };
  PUSS.legs = [0, 1, 2, 3].map(() => PUSS.tube(34, 24, 19, true));
  PUSS.tail = PUSS.tube(46, 18, 34, false);
}

const CP = V(0, 0, 0),
  CT = V(0, 0, 0),
  CX = V(0, 0, 0),
  CZ = V(0, 0, 0);

// a tube along a cubic curve through four control points, thick at a and thin at b
/* A leg or tail: a round, closed shape bent along a curve. It starts as a full ball inside the body, so there is never an open end to look into,
   then narrows like a real limb: heavy shoulder or thigh, slimmer elbow, a little forearm, thin wrist. */
function noodle(o, p0, p1, p2, p3, r0, r1) {
  const P = o.geometry.attributes.position,
    N = o.geometry.attributes.normal,
    cap = 6;
  for (let i = 0; i < o.n; i++) {
    const f = i < cap ? ((i / cap) * Math.PI) / 2 : Math.PI / 2,
      t = i <= cap ? 0 : (i - cap) / (o.n - 1 - cap),
      u = 1 - t,
      sf = Math.sin(f),
      cf = Math.cos(f);
    let R = o.tip
      ? lerp(r0, r1, smooth(t)) *
        (1 + 0.3 * Math.exp(-((t / 0.1) ** 2))) *
        (t < 0.93 ? 1 : Math.sqrt(Math.max(0.02, 1 - ((t - 0.93) / 0.07) ** 2)))
      : lerp(r0, r1, Math.pow(t, 0.72)) *
        (1 + 0.3 * Math.exp(-((t / 0.2) ** 2)) + 0.09 * Math.exp(-(((t - 0.62) / 0.16) ** 2)));
    const R0 = R;
    R *= sf;
    CP.set(0, 0, 0)
      .addScaledVector(p0, u * u * u)
      .addScaledVector(p1, 3 * u * u * t)
      .addScaledVector(p2, 3 * u * t * t)
      .addScaledVector(p3, t * t * t);
    CT.set(0, 0, 0)
      .addScaledVector(p0, -u * u)
      .addScaledVector(p1, u * u - 2 * u * t)
      .addScaledVector(p2, 2 * u * t - t * t)
      .addScaledVector(p3, t * t)
      .normalize();
    CZ.set(0, 0, 1).addScaledVector(CT, -CT.z);
    if (CZ.lengthSq() < 0.02) CZ.set(1, 0, 0).addScaledVector(CT, -CT.x);
    CZ.normalize();
    CX.crossVectors(CZ, CT);
    CP.addScaledVector(CT, -R0 * cf);
    for (let j = 0; j < o.seg; j++) {
      const c = Math.cos((j / o.seg) * TAU),
        e = Math.sin((j / o.seg) * TAU),
        x = CX.x * c + CZ.x * e,
        y = CX.y * c + CZ.y * e,
        z = CX.z * c + CZ.z * e,
        v = i * o.seg + j;
      P.setXYZ(v, CP.x + x * R, CP.y + y * R, CP.z + z * R);
      const nx = x * sf - CT.x * cf,
        ny = y * sf - CT.y * cf,
        nz = z * sf - CT.z * cf;
      if (o.tip || t >= 0.34) N.setXYZ(v, nx, ny, nz);
      else {
        // near the body it takes the body's own shading, so the join melts away
        const k = 1 - smooth(t / 0.34),
          bx = CP.x + x * R,
          bz = CP.z + z * R - 3,
          L = Math.hypot(bx, bz) || 1;
        let mx = lerp(nx, bx / L, k),
          my = ny * (1 - k),
          mz = lerp(nz, bz / L, k);
        const q = Math.hypot(mx, my, mz) || 1;
        N.setXYZ(v, mx / q, my / q, mz / q);
      }
    }
  }
  P.needsUpdate = N.needsUpdate = true;
}

PUSS.tail.tip = true;

PUSS.r = null;

/* surf() is a smooth line past the gaps. This is the tree itself: between two skirts there is nothing to hold, so a paw goes to the nearer edge. */
function bark(y) {
  if (y < tiers[0].yb) return y < 60 ? [9, surf(0)] : [tiers[0].yb + 8, surf(tiers[0].yb + 8)];
  for (let i = 0; i < 5; i++) {
    const a = tiers[i].yt,
      b = tiers[i + 1].yb;
    if (y > a && y < b) y = y - a < (b - a) * 0.5 ? a - 3 : b + 7;
  }
  return [y, surf(y)];
}

const ZONE = (() => {
  const g = new THREE.Group(),
    make = (K, col, op, o) => {
      const N = 56,
        geo = new THREE.BufferGeometry(),
        I = [];
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * K * 3), 3));
      for (let k = 0; k < K - 1; k++)
        for (let i = 0; i < N; i++) {
          const a = k * N + i,
            b = k * N + ((i + 1) % N);
          I.push(a, b, a + N, b, b + N, a + N);
        }
      geo.setIndex(I);
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: op,
          depthTest: false,
          depthWrite: false,
          fog: false,
          side: THREE.DoubleSide,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = o;
      g.add(m);
      return (at, r0, r1) => {
        const p = geo.attributes.position,
          S = surf(at.y);
        for (let k = 0; k < K; k++) {
          const q = lerp(r0, r1, k / (K - 1));
          for (let i = 0; i < N; i++) {
            const a = (i / N) * TAU,
              y = Math.max(4, at.y + Math.sin(a) * q),
              U = surf(y),
              th = at.th + (Math.cos(a) * q) / ((S + U) / 2),
              R = lerp(S, U, 0.55) + 34;
            p.setXYZ(k * N + i, Math.sin(th) * R + OX(y), y, Math.cos(th) * R);
          }
        }
        p.needsUpdate = true;
      };
    };
  g.back = make(6, '#ff2a1a', 0.07, 26);
  g.fill = make(6, '#ff3a1e', 0.19, 27);
  g.edge = make(2, '#ff4a36', 0.95, 28);
  g.visible = false;
  scene.add(g);
  return g;
})();

function poseMark() {
  const c = cat,
    on = naughty && !G.won && !paused && c.aim && (c.st === 'wind' || c.st === 'swat');
  ZONE.visible = !!on;
  if (!on) return;
  const u = c.st === 'swat' ? 1 : 1 - clamp(c.t / c.T, 0, 1),
    Z = CAT.range,
    w = (inside() ? 2.6 : 4) + (c.lock && !calm ? Math.sin(performance.now() / 45) * 1.6 : 0);
  ZONE.back(c.aim, 1, Z);
  ZONE.fill(c.aim, 1, Math.max(2, Z * u));
  ZONE.edge(c.aim, Z - w, Z + w);
}

function poseCat(t, dt = 1 / 60) {
  const c = cat,
    on = naughty && !G.won;
  catG.visible = on;
  if (!on) {
    PUSS.r = null;
    PUSS.last = null;
    return;
  }
  c.out = 1;
  const rug = cat.onRug;
  if (PUSS.rug !== rug) {
    PUSS.rug = rug;
    PUSS.was =
      PUSS.last && PUSS.last.p && isFinite(PUSS.last.p.x + PUSS.last.q.x + PUSS.last.hp.x) ? PUSS.last : null;
    PUSS.ft = 0;
    PUSS.r = null;
    if (rug) c.flip = 0;
  }
  PUSS.ft = (PUSS.ft || 0) + dt;
  // changing between tree and rug he moves from one pose into the other, with a little hop
  const bl = PUSS.was ? clamp(PUSS.ft / 0.6, 0, 1) : 1,
    bs = smooth(bl),
    was = bl < 1 ? PUSS.was : null,
    now = { paws: [], tail: [] };
  PUSS.last = now;
  const wrapUp = () => {
    now.p = catG.position.clone();
    now.q = catG.quaternion.clone();
    now.hp = PUSS.head.position.clone();
    now.hq = PUSS.head.quaternion.clone();
    if (was) {
      catG.position.lerpVectors(was.p, now.p, bs);
      catG.position.y += Math.sin(bl * Math.PI) * (rug ? 34 : 20);
      catG.quaternion.copy(was.q).slerp(now.q, bs);
      PUSS.head.position.lerpVectors(was.hp, now.hp, bs);
      PUSS.head.quaternion.copy(was.hq).slerp(now.hq, bs);
    }
    now.p = catG.position.clone();
    now.q = catG.quaternion.clone();
    now.hp = PUSS.head.position.clone();
    now.hq = PUSS.head.quaternion.clone();
  };
  const tail = (P) => {
    now.tail = P.map((p, i) => (was && was.tail[i] ? was.tail[i].clone().lerp(p, bs) : p));
    noodle(PUSS.tail, ...now.tail, 8, 5);
  };
  if (rug) {
    const q = calm ? 0 : 1,
      L = smooth(clamp(c.lie || 0, 0, 1)),
      land = bl >= 1 && c.hop > 0 ? Math.sin(clamp(1 - c.hop / 0.15, 0, 1) * Math.PI) : 0,
      mv = c.pace > 0 ? 1 : 0;
    PUSS.mv = (PUSS.mv || 0) + (mv - (PUSS.mv || 0)) * Math.min(1, dt * 9);
    const up =
      lerp(43, 25, L) -
      9 * land +
      Math.abs(Math.sin((c.walk / 62) * TAU)) * 1.6 * PUSS.mv +
      Math.sin(t * 1.9) * 0.7 * L * q;
    catG.scale.setScalar(CK);
    catG.position.set(c.gx, up * CK + 8, c.gz);
    catG.rotation.order = 'YXZ';
    catG.rotation.set(
      -Math.PI / 2 + 0.05 * (1 - L) + 0.03 * Math.sin((c.walk / 62) * TAU) * PUSS.mv,
      c.gh + Math.PI,
      Math.sin((c.walk / 62) * TAU + 1) * 0.05 * PUSS.mv,
    );
    PUSS.body.scale.set(1, 1, 1 + 0.012 * Math.sin(t * 1.9) * L * q);
    PUSS.calm.visible = true;
    PUSS.hiss.visible = false;
    // it keeps its eyes on you, as far as its neck allows
    const gx = Math.sin(G.th) * surf(G.y),
      gz = Math.cos(G.th) * surf(G.y),
      look2 = clamp(wrap(Math.atan2(gx - c.gx, gz - c.gz) - c.gh), -0.9, 0.9) * (1 - 0.6 * PUSS.mv),
      tip = 0.1 + 0.28 * L * clamp(G.y / 600, 0, 1);
    PUSS.look = (PUSS.look || 0) + (look2 - (PUSS.look || 0)) * Math.min(1, dt * 4);
    PUSS.head.position.set(
      -PUSS.look * 7,
      lerp(98, 92, L),
      lerp(20, 24, L) + Math.sin((c.walk / 62) * TAU * 2) * 1.2 * PUSS.mv,
    );
    PUSS.head.quaternion
      .setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))
      .multiply(
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler(-tip, Math.PI + PUSS.look, Math.sin(t * 0.7) * 0.05 * L * q, 'YXZ'),
        ),
      );
    for (let i = 0; i < 4; i++) {
      const front = i < 2,
        s = i % 2 ? -1 : 1,
        ph = (((c.walk / 62 + (i === 0 || i === 3 ? 0 : 0.5)) % 1) + 1) % 1,
        st = ph < 0.6 ? lerp(14, -14, ph / 0.6) : lerp(-14, 14, smooth((ph - 0.6) / 0.4)),
        lift = ph < 0.6 ? 0 : Math.sin(((ph - 0.6) / 0.4) * Math.PI) * 11;
      const from = front ? V(s * 11.5, 69, 1) : V(s * 13, 7, 0),
        to = front
          ? V(s * lerp(16, 15, L), lerp(76, 104, L) + st * PUSS.mv, 5 - up + lift * PUSS.mv)
          : V(s * lerp(18, 31, L), lerp(2, 20, L) + st * PUSS.mv, 5 - up + lift * PUSS.mv);
      const el = from.clone().lerp(to, 0.5);
      el.x += s * lerp(4, front ? 7 : 13, L);
      el.y += front ? -9 : 9;
      let roll = s * -0.06,
        tp = 0;
      if (was && was.paws[i]) {
        const w = was.paws[i];
        to.lerpVectors(w.to, to, bs);
        el.lerpVectors(w.el, el, bs);
        roll = lerp(w.roll, roll, bs);
        tp = lerp(w.tip, tp, bs);
      }
      now.paws[i] = { to: to.clone(), el: el.clone(), roll, tip: tp };
      noodle(
        PUSS.legs[i],
        from,
        from.clone().lerp(el, 0.72),
        to.clone().lerp(el, 0.62),
        to,
        front ? 13.5 : 18,
        8.6,
      );
      const o = PUSS.paws[i];
      o.position.copy(to);
      o.rotation.set(tp, 0, roll);
      o.scale.setScalar(front ? 1 : 0.92);
    }
    // tail high while it walks, curled round its side when it lies down
    const m = t * (L > 0.5 ? 1.3 : 3.2),
      k = (V1, V2) => V1.lerp(V2, L),
      fl = 6 - up;
    tail([
      V(0, -12, 6),
      k(V(Math.sin(m) * 5 * q, -34, 14), V(14, -34, fl + 4)),
      k(V(Math.sin(m - 0.8) * 10 * q, -48, 44), V(44, -26, fl)),
      k(
        V(Math.sin(m - 1.6) * 17 * q, -36, 76),
        V(56 + Math.sin(m) * 4 * q, 8, fl + Math.max(0, Math.sin(m * 0.7)) * 5 * q),
      ),
    ]);
    wrapUp();
    return;
  }
  c.flip += ((c.dn ? 1 : 0) - c.flip) * (1 - Math.exp(-6 * dt));
  const y = c.y,
    F = smooth(clamp(c.flip, 0, 1)),
    up1 = c.dn ? -1 : 1,
    S = (q) => surf(Math.max(0, y + q * up1)),
    A0 = S(0) + 44,
    slope = (S(135) + 44 - A0) / 135,
    R =
      A0 +
      Math.max(
        0,
        ...[-40, 35, 68, 100, 165].map((q) => {
          const Y = y + q * up1,
            b = bark(Y);
          return Math.abs(b[0] - Y) > 14 ? 0 : b[1] + 38 - (A0 + slope * q);
        }),
      ),
    k = PUSS.r === null ? 1 : 1 - Math.exp(-7 * dt);
  PUSS.r = PUSS.r === null ? R : PUSS.r + (R - PUSS.r) * k;
  c.out += ((c.st === 'hide' && c.t < 0.5 ? 0 : 1) - c.out) * (1 - Math.exp(-6 * dt));
  at(catG, c.th, PUSS.r - (1 - smooth(clamp(c.out, 0, 1))) * 330, y);
  catG.rotation.order = 'YXZ';
  const tilt = clamp(Math.atan(slope), -0.75, 1.05) * up1;
  PUSS.lean = k === 1 || PUSS.lean === undefined ? tilt : PUSS.lean + (tilt - PUSS.lean) * k;
  const lean = PUSS.lean;
  catG.rotation.x = lean;
  catG.scale.setScalar(CK);
  const w = c.st === 'wind' ? 1 - c.t / c.T : 0,
    hot = c.st === 'wind' || c.st === 'swat',
    hit = c.st === 'swat' ? 1 - clamp(c.t / 0.2, 0, 1) : 0,
    q = calm ? 0 : 1;
  catG.rotation.z = hot
    ? Math.sin(t * (12 + w * 14)) * 0.045 * q * (1 - hit)
    : Math.sin(c.walk * 0.045) * 0.05;
  catG.rotation.z += F * Math.PI;
  PUSS.body.scale.set(1, c.st === 'coil' ? 0.86 : c.st === 'jump' ? 1.1 : 1, 1);
  // it stares at you, always
  const d = ((wrap(G.th - c.th) * PUSS.r) / CK) * (1 - 2 * F),
    up = (G.y - y) / CK;
  PUSS.head.position.set(clamp(d * 0.05, -6, 6), (c.st === 'coil' ? 98 : 108) + (hot ? 3 : 0), 20);
  PUSS.head.rotation.set(
    c.st === 'daze' ? 0.15 : c.st === 'smug' && G.y < c.y && F < 0.5 ? 0.5 : -0.42 - 0.12 * w,
    (c.st === 'look' ? Math.sin((1 - c.t / c.T) * TAU * 1.25) * 0.95 : clamp(d / 140, -0.75, 0.75)) +
      (c.st === 'daze' ? Math.sin(t * 22) * 0.5 * Math.max(0, c.t / c.T) * q : 0) * 1,
    c.st === 'smug' ? 0.22 : 0,
    'YXZ',
  );
  PUSS.calm.visible = !hot;
  PUSS.hiss.visible = hot;
  const strike = () => {
    const a =
        c.aim && G.mode !== 'fall' && span({ th: G.th, y: G.y }, c.aim) <= CAT.range + 1
          ? { th: G.th, y: G.y }
          : c.aim,
      p = surfPt(a, 26, 16);
    return catG.worldToLocal(p);
  };
  catG.updateMatrixWorld(true);
  for (let i = 0; i < 4; i++) {
    const front = i < 2,
      s = i % 2 ? -1 : 1,
      ph = (((c.walk / 62 + (i === 0 || i === 3 ? 0 : 0.5)) % 1) + 1) % 1,
      mv = ['climb', 'jump', 'down', 'hunt'].includes(c.st),
      st = ph < 0.6 ? lerp(14, -14, ph / 0.6) : lerp(-14, 14, smooth((ph - 0.6) / 0.4)),
      lift = ph < 0.6 ? 0 : Math.sin(((ph - 0.6) / 0.4) * Math.PI) * 9;
    const from = front ? V(s * 11.5, 69, 1) : V(s * 13, 7, 0),
      to = front ? V(s * 42, 112, -14) : V(s * 45, -27, -14);
    if (mv) {
      to.y += st;
      to.z += lift;
    }
    if (c.st === 'coil') to.y += front ? -8 : 14;
    if (c.st === 'jump') to.y += front ? 16 : -16;
    if (!(front && s === 1 && hot) && c.out > 0.97) {
      const Z = to.z,
        w0 = catG.localToWorld(V(to.x, to.y, 0)),
        [Y, B] = bark(w0.y),
        th = Math.atan2(w0.x - OX(w0.y), w0.z),
        g = catG.worldToLocal(V(Math.sin(th) * (B + 11) + OX(Y), Y, Math.cos(th) * (B + 11)));
      g.z += mv ? lift : 0;
      const far = g.distanceTo(from),
        most = front ? 80 : 74;
      if (far > most)
        g.sub(from)
          .multiplyScalar(most / far)
          .add(from);
      to.copy(g);
    }
    let el = from.clone().lerp(to, 0.5);
    el.x += s * (front ? 10 : 14);
    el.y += front ? -4 : 12;
    el.z += 6;
    let roll = s * -0.22,
      tip = -0.1;
    if (front && s === 1 && hot) {
      const up0 = V(
          inside() ? 27 : 34,
          (c.dn ? 122 : Math.max(150, Math.abs(G.y - y) / CK + (inside() ? 34 : 22))) +
            Math.sin(t * 30) * 2.5 * w * q,
          inside() ? 4 : 34 + 10 * w,
        ),
        g = strike();
      if (c.st === 'wind') to.lerp(up0, smooth(clamp(w * 3.2, 0, 1)));
      else to.copy(up0).lerp(g, smooth(hit));
      el = from.clone().lerp(to, 0.5);
      el.x += 16;
      el.z += 14;
      tip = c.st === 'swat' ? lerp(-0.5, 0.9, hit) : -0.5;
      roll = -0.1;
    }
    let rl = front ? roll : s * -0.45;
    if (was && was.paws[i]) {
      const w = was.paws[i];
      to.lerpVectors(w.to, to, bs);
      el.lerpVectors(w.el, el, bs);
      rl = lerp(w.roll, rl, bs);
      tip = lerp(w.tip, tip, bs);
    }
    now.paws[i] = { to: to.clone(), el: el.clone(), roll: rl, tip };
    const e1 = from.clone().lerp(el, 0.72),
      e2 = to.clone().lerp(el, 0.62);
    noodle(PUSS.legs[i], from, e1, e2, to, front ? 13.5 : 18, 8.6);
    const o = PUSS.paws[i];
    o.position.copy(to);
    o.rotation.set(tip, 0, rl);
    o.scale.setScalar(front ? (hot && s === 1 ? 1.32 : 1) : 0.92);
  }
  const m = hot ? t * 9 : t * 2.2,
    a = (hot ? 26 : 15) * q;
  {
    const g = F > 0.5 ? -1e9 : (7 - y) / CK,
      b = (q) => Math.max(q, g),
      z = clamp((g + 108) / 60, 0, 1);
    tail([
      V(0, -12, 6),
      V(Math.sin(m) * a * 0.4, b(-46), 20 + z * 14),
      V(Math.sin(m - 1) * a * 1.6, b(-84), 16 + z * 46),
      V(Math.sin(m - 1.8) * a * 2.4 + 10 + z * 26, b(-108 + (c.st === 'smug' ? 26 : 0)), 30 + z * 58),
    ]);
  }
  wrapUp();
}

function tellCat() {
  const c = cat,
    on = naughty && !G.won && !paused && !zoom && c.st !== 'sleep',
    top = level === 1 ? FINISH.ry : STAR.y;
  $('chase').hidden = !on;
  $('paw').hidden = !(on && c.st === 'wind');
  if (on) {
    const L = H - 188,
      a = (1 - clamp(G.y / top, 0, 1)) * L,
      b = (1 - clamp((c.y + (c.dn ? -60 : 60)) / top, 0, 1)) * L;
    $('you').style.top = a + 'px';
    $('puss').style.top = (b >= a ? Math.max(b, a + 40) : Math.min(b, a - 40)) + 'px';
    $('chase').className = c.st === 'wind' || cat.nearness() > 0.85 ? 'near' : '';
  }
  if (on && c.st === 'wind') {
    $('paw').style.setProperty('--p', clamp(c.t / c.T, 0, 1).toFixed(3));
    $('paw').firstChild.textContent = Math.max(1, Math.ceil(c.t));
  }
  if (c.st === 'wind' && on) {
    $('danger').style.transition = 'none';
    $('danger').style.opacity = calm ? 0.25 : 0.25 + 0.35 * (1 - c.t / c.T);
  } else if (c.st !== 'smug') $('danger').style.opacity = 0;
}
