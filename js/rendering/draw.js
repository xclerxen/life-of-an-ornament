/* Draws one frame. */
const BOLT = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(1, 1, 1, 5),
  new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  96,
);

BOLT.material.color.setRGB(1.3, 3.2, 6);

BOLT.frustumCulled = false;

BOLT.count = 0;

scene.add(BOLT);

const BO = new THREE.Object3D(),
  B0 = V(0, 0, 0),
  B1 = V(0, 0, 0),
  B2 = V(0, 0, 0);

let boltT = 0;

function bolts(t) {
  if (t - boltT < (calm ? 0.4 : 0.05) && t >= boltT) return;
  boltT = t;
  let n = 0;
  const q = () => Math.random() * 2 - 1;
  const bolt = (a, b, w, k) => {
    B0.copy(a);
    for (let i = 1; i <= k && n < 96; i++) {
      B1.copy(a).lerp(b, i / k);
      const j = i < k ? a.distanceTo(b) * 0.13 : 0;
      B1.x += q() * j;
      B1.y += q() * j;
      B1.z += q() * j;
      B2.copy(B1).sub(B0);
      const l = B2.length() || 1;
      BO.position.copy(B0).addScaledVector(B2, 0.5);
      BO.quaternion.setFromUnitVectors(UP, B2.divideScalar(l));
      BO.scale.set(w, l, w);
      BO.updateMatrix();
      BOLT.setMatrixAt(n++, BO.matrix);
      B0.copy(B1);
    }
  };
  if (naughty) {
    if (G.mode === 'zap') {
      const h = G.hold,
        s = new THREE.Vector3(Math.sin(h.th), 0, Math.cos(h.th)),
        c = surfPt(h, 0, -4),
        side = V(Math.cos(h.th), 0, -Math.sin(h.th));
      for (let i = 0; i < 9; i++) {
        const a = c
          .clone()
          .addScaledVector(side, q() * 20)
          .addScaledVector(s, q() * 18);
        a.y += q() * 10;
        const b = c
          .clone()
          .addScaledVector(side, q() * (inside() ? 52 : 34))
          .addScaledVector(s, inside() ? 20 + Math.random() * 48 : 4 + Math.random() * 16);
        b.y += inside() ? q() * 26 + 14 : 12 + Math.random() * 68;
        bolt(a, b, i < 4 ? 1 : 0.55, 7);
      }
    }
    // a dead string is a live one: sparks crawl over the branch while its lights are out
    let live = 0;
    for (const h of WIRES)
      if (wire(h) === 2 && live < 4 && Math.abs(h.y - cam.y) < 420 && Math.abs(wrap(h.th - cam.th)) < 1.5) {
        live++;
        const o = h.o;
        for (let i = 0; i < 3; i++) {
          const rim = () => {
            const a = Math.random() * TAU,
              R = 15 + Math.random() * 9;
            return o.localToWorld(V(Math.cos(a) * R, -11 + Math.sin(a) * R, -22 + Math.random() * 40));
          };
          bolt(rim(), rim(), 0.6, 5);
        }
      }
  }
  BOLT.count = n;
  BOLT.visible = n > 0;
  BOLT.instanceMatrix.needsUpdate = true;
}

const LC = new THREE.Color(),
  EYE = new THREE.Frustum(),
  EYEM = new THREE.Matrix4(),
  BALLV = new THREE.Sphere();

/* Whatever he can stand on, and everyone who climbs, is sorted as if it were FRONT nearer to you than it is. Nothing moves or grows:
   needles that hang a little way in front simply no longer hide it. */
const FRONT = 48;

function ahead(m) {
  if (m.userData.ahead) return m;
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey() + 'ahead';
  m.userData.ahead = true;
  m.onBeforeCompile = function (q, g) {
    was.call(this, q, g);
    q.vertexShader = q.vertexShader.replace(
      '#include <logdepthbuf_vertex>',
      '{vec4 nearer=projectionMatrix*vec4(mvPosition.xy,min(mvPosition.z+' +
        FRONT.toFixed(1) +
        ',-6.),1.);gl_Position.z=nearer.z/nearer.w*gl_Position.w;}\n#include <logdepthbuf_vertex>',
    );
  };
  m.customProgramCacheKey = () => key;
  m.needsUpdate = true;
  return m;
}

{
  const twin = new Map(),
    copy = (m) => {
      if (!twin.has(m)) {
        const c = m.clone();
        c.onBeforeCompile = m.onBeforeCompile;
        const k = m.customProgramCacheKey();
        c.customProgramCacheKey = () => k;
        c.alphaToCoverage = m.alphaToCoverage;
        twin.set(m, ahead(c));
      }
      return twin.get(m);
    };
  for (const h of holds)
    if (h.o)
      h.o.traverse((o) => {
        if (!o.material) return;
        const own = o.isSprite || (h.bulbs && h.bulbs.some((b) => b.includes(o)));
        o.material = own ? ahead(o.material) : copy(o.material);
      });
  for (const m of [toy, boned, ...SHELLS]) ahead(m);
  for (const g of [deer, catG, hand, goal])
    g.traverse((o) => {
      if (o.material) ahead(o.material);
    });
}

function draw(t) {
  bolts(t);
  const ct = Math.atan2(camera.position.x - OX(cam.y), camera.position.z),
    lim = G.won ? 2.2 : inside() ? 1.7 + Math.min(0.5, Math.abs(gaze.y)) : 1.6;
  UPL.target.position.set(OX(cam.y), cam.y + 300, 0);
  UPL.position.set(OX(cam.y) + Math.sin(cam.th) * 500, cam.y - 500, Math.cos(cam.th) * 500);
  EYE.setFromProjectionMatrix(
    EYEM.multiplyMatrices(camera.projectionMatrix, BO.matrix.copy(camera.matrixWorld).invert()),
  );
  const seenAt = (x, y, z, R) => {
    BALLV.center.set(x, y, z);
    BALLV.radius = R;
    return EYE.intersectsSphere(BALLV);
  };
  FIRS.forEach(([G_, y, a], n) => {
    const t = tiers[Math.floor(n / 12)],
      R = (t.wb + t.wt) / 2;
    G_.visible =
      Math.abs(wrap(a - ct)) < (cam.f > 0.02 ? 2.15 : G.won ? 2.3 : 1.95) &&
      seenAt(Math.sin(a) * R + OX(y), y, Math.cos(a) * R, 260 + t.wb * 0.32);
  });
  for (const h of holds) {
    if (!h.o) continue;
    h.o.visible =
      cam.f > 0.02 ||
      h === G.hold ||
      h === G.to ||
      h === sel ||
      h === G.pred ||
      h === G.aimed ||
      h === G.queue ||
      h.type === 'star' ||
      (Math.abs(wrap(h.th - ct)) < lim + 0.25 &&
        seenAt(Math.sin(h.th) * surf(h.y) + OX(h.y), h.y + 20, Math.cos(h.th) * surf(h.y), 130));
    if (h.swing) {
      h.swing.rotation.z = h.a;
      const s = h.amount;
      h.o.visible = h.o.visible && s > 0.02;
      h.o.scale.setScalar(Math.max(0.02, s));
    } else if (h.type !== 'star') {
      const s = h.amount * (h.k || 1);
      h.o.visible = h.o.visible && s > 0.02;
      h.o.scale.setScalar(Math.max(0.02, s));
      if (h.type === 'bell') h.o.rotation.z = calm ? 0 : Math.sin(t * 16) * h.ring * 0.3;
      if (h.type === 'flower') h.o.rotation.x = h.lit ? 0.5 * (1 - h.life / BLOOM) : 0;
      if (h.type === 'firm') {
        const q = trap(h) === 'sink' ? h.sink / SINK : trap(h) === 'shy' ? h.sink / PRETEND : 0;
        h.o.rotation.set(
          q * q * 0.5,
          h.th,
          q > 0.35 && !calm ? Math.sin(t * 40) * q * 0.05 : trap(h) === 'shy' && !h.gone ? wiggle(h, t) : 0,
          'YXZ',
        );
        const R = surf(h.y) - q * q * 26;
        h.o.position.set(Math.sin(h.th) * R + OX(h.y), h.y, Math.cos(h.th) * R);
        if (h.coil && (h.coil.visible = naughty)) {
          const w = wire(h),
            on = w === 0 ? 1 : w === 1 ? (Math.sin(h.clk * (calm ? 9 : 26)) > 0 ? 0.9 : 0.18) : 0;
          for (const [b, g, c] of h.bulbs) {
            b.material.color.copy(c).multiplyScalar(on ? 0.35 + on * 1.5 : 0.07);
            g.material.opacity = on * 0.55;
          }
        }
      }
      if (h.type === 'thin') {
        const q = 1 - h.life / TUNE.thinLife;
        h.o.position.y = h.y;
        h.o.rotation.set(q * 0.28, h.rth, calm ? 0 : Math.sin(t * 46) * q * 0.05, 'YXZ');
      }
    }
    if (h.star) {
      h.o.position.set(OX(h.y), h.y, 0);
      starGlow.position.set(OX(h.y), h.y + 103, -27);
      const up = clamp((h.y - topY) / 140, 0, 1);
      spire.visible = up > 0.02;
      spire.scale.y = Math.max(0.02, up);
    }
    if (h.star) h.star.rotation.y = 0;
  }
  const c = lights.geometry.attributes.color,
    b = lights.base;
  for (let i = 0; i < b.length / 3; i++) {
    const z = naughty && lights.src[i],
      w = z ? wire(z) : 0,
      q =
        w === 2
          ? 0
          : w === 1
            ? Math.sin(z.clk * (calm ? 9 : 26)) > 0
              ? 0.9
              : 0.15
            : calm
              ? 0.9
              : 0.86 + 0.14 * Math.sin(t * 1.3 + i * 1.9);
    c.setXYZ(i, b[i * 3] * q, b[i * 3 + 1] * q, b[i * 3 + 2] * q);
    LC.setRGB(b[i * 3], b[i * 3 + 1], b[i * 3 + 2]).multiplyScalar(0.05 + q * 0.8);
    lights.bulbs.setColorAt(i, LC);
  }
  c.needsUpdate = lights.bulbs.instanceColor.needsUpdate = true;
  poseDeer(t);
  poseCat(t);
  poseMark();
  hand.visible = kid.state !== 'wait';
  if (hand.visible) {
    const q = kid.ball,
      r = surf(q.ry) + 6;
    at(hand, q.rth, r, q.ry - 20);
    hand.position.x += Math.cos(q.rth) * kid.x;
    hand.position.z -= Math.sin(q.rth) * kid.x;
    hand.scale.x = kid.side;
  }
  const p = chips.geometry.attributes.position,
    q = chips.geometry.attributes.color;
  for (let i = 0; i < 120; i++) {
    const z = bits[i];
    z && z.t > 0 ? (p.setXYZ(i, z.x, z.y, z.z), q.setXYZ(i, z.c.r, z.c.g, z.c.b)) : p.setXYZ(i, 0, -999, 0);
  }
  p.needsUpdate = q.needsUpdate = true;
  dots.visible = !!(drag && drag.leap && drag.on && G.mode === 'hold');
  if (dots.visible) {
    let [vx, vy] = aim();
    const [bx, by] = boost(),
      dp = dots.geometry.attributes.position,
      dc = dots.geometry.attributes.color;
    const sp = spring();
    vx = vx * sp + bx;
    vy = vy * sp + by;
    for (let i = 0; i < 9; i++) {
      const s = (i + 1) * 0.048,
        y = G.y + vy * s - 0.5 * TUNE.gravity * s * s,
        a = G.th + (vx * s) / surf(G.y),
        r = surf(y) + 16;
      dp.setXYZ(i, Math.sin(a) * r + OX(y), y + 10, Math.cos(a) * r);
      dc.setXYZ(i, 1, 0.95 - i * 0.03, 0.84 - i * 0.05);
    }
    dp.needsUpdate = dc.needsUpdate = true;
  }
  const pickd = kb ? sel : hover;
  const fly = G.mode === 'air' || G.mode === 'fall';
  mark.visible =
    !!pickd &&
    (G.mode === 'hold' || (kb && (G.mode === 'step' || fly))) &&
    !drag &&
    canReach(pickd) &&
    !G.won;
  drawRing(t, pickd);
  {
    let g = null;
    if (G.mode === 'hold' && drag && drag.leap && drag.on && drag.pow) {
      const [vx, vy] = aim(),
        [bx, by] = boost(),
        sp = spring();
      g = foresee(vx * sp + bx, vy * sp + by, {
        th: G.th,
        y: G.y,
        r: deerR(),
        e0: deerR() - hug(G.y),
        from: G.hold,
      });
      if (g === G.hold) g = null;
    } else if (G.mode === 'air') g = G.pred;
    goldR.visible = !!g && !G.won && cam.f < 0.3;
    if (g) goldR.material.opacity = Math.abs(wrap(g.th - ct)) > 1.4 ? 0.3 : 1;
    if (g) {
      goldR.position.copy(surfPt(g, 6, hang(g) ? -18 : 0));
      goldR.scale.setScalar(calm ? 60 : 58 + Math.sin(t * 11) * 5);
    }
    G.aimed = g;
  }
  goal.visible = level === 1 && !($('done').hidden === false);
  if (goal.visible) {
    goal.position.copy(surfPt(FINISH, -6, 6));
    goal.rotation.y = cam.th + look.th * 0.8;
    if (!calm) goal.wave(t);
    halo.position.copy(goal.position);
    halo.position.y += 55 * goal.scale.y;
  }
  halo.visible = goal.visible;
  here.visible = cam.f > 0.3 && !G.won;
  if (here.visible) {
    here.position.copy(surfPt(G, 30, 40));
    here.scale.setScalar(calm ? 210 : 200 + Math.sin(t * 4) * 22);
    mark.visible = false;
    for (const c of choices) c.visible = false;
  }
  if (cam.f > 0.02) {
    goal.scale.setScalar(lerp(1, 3.6, cam.f));
    halo.scale.setScalar(lerp(130, 520, cam.f));
  } else {
    goal.scale.setScalar(1);
    halo.scale.set(130, 130, 1);
  }
  FLAMES.forEach((f, i) => {
    const k = calm ? 1 : 1 + 0.09 * Math.sin(t * 8 + i * 2.3) + 0.06 * Math.sin(t * 19 + i * 5);
    f.scale.y = (f.scale.x > 100 ? 360 : 34) * k;
  });
  FIRE.forEach((f, i) => {
    const w = calm ? 0.9 : 0.82 + 0.12 * Math.sin(t * 9 + i * 2.1) + 0.08 * Math.sin(t * 17 + i);
    if (f.isLight) f.intensity = 1.5 * w;
    else {
      f.scale.set(620 * w, 520 * w, 1);
      f.material.opacity = 0.55 * w;
    }
  });
  for (const f of HEARTH) f.material.uniforms.t.value = t * (calm ? 0.35 : 1);
  const mp = motes.geometry.attributes.position;
  MOTE.forEach(([x, y, z, k], i) => {
    const a = cam.th + x * 0.9,
      R = cam.r + 120 + z * 170;
    mp.setXYZ(
      i,
      Math.sin(a) * R + OX(cam.y),
      cam.y + 60 + ((((y * 380 + t * 9 + k * 80) % 760) + 760) % 760) - 380,
      Math.cos(a) * R + Math.sin(t * 0.5 + k) * 14,
    );
  });
  mp.needsUpdate = true;
  if (post) post.draw();
  else ren.render(scene, camera);
}
