/* Where the camera is, and how it moves. */
/* ---------- camera and drawing ---------- */
const cam = { th: 0, y: 60, r: surf(0), k: 0, er: surf(0), up: 0, f: 0, q: 1, w: 0, c: 0 };

let zoom = false,
  zoomAt = 0;

let W = 1,
  H = 1,
  quality = 1,
  slow = 0,
  quick = 0,
  best = 1;

function size() {
  W = innerWidth;
  H = innerHeight;
  if (!ren) return;
  const pr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75) * quality;
  ren.setPixelRatio(pr);
  ren.setSize(W, H, false);
  if (post) post.size((W * pr) | 0, (H * pr) | 0);
  camera.aspect = W / H;
}

addEventListener('resize', size);

const surfPt = (h, out = 0, up = 0) => {
  const r = surf(h.y) + out;
  return V(Math.sin(h.th) * r + OX(h.y), h.y + up, Math.cos(h.th) * r);
};

// turning your head: Ctrl plus the touchpad. Let go and you face the tree again
const gaze = { y: 0, p: 0, on: false, ex: 0, ey: 0, vx: 0, vy: 0 };

// zoom: pinch or two-finger scroll, or + and -. 0 puts it back. -1 is far out, 1 is close in
const lens = { k: 0, to: 0 };

/* Every camera move follows an S-curve: it eases away, gathers speed, then settles, and never overshoots (a critically damped spring).
   Each value keeps its own speed, so a change of mind halfway bends the path instead of jerking it. */
// true while you are really looking out of his eyes, not when you have zoomed out from them
const inside = () => eyes && cam.k > 0.55;

const SPD = {};

function ease(o, key, to, w, dt, id = key) {
  const v = SPD[id] || 0,
    d = o[key] - to,
    q = (v + w * d) * dt,
    e = Math.exp(-w * dt);
  SPD[id] = (v - w * q) * e;
  o[key] = to + (d + q) * e;
}

// how far out the camera may stand: just inside the furniture low down, just inside the walls above it. It is the same all the way round, so walking never changes it
const roomy = (y) =>
  lerp(2090, 2380, ((t) => t * t * t * (t * (6 * t - 15) + 10))(clamp((y - 720) / 420, 0, 1)));

/* Things the camera may not enter: both fireplaces, the four piles of presents, and the walls with their curtains.
   If one stands between him and the camera, the camera comes in close enough to stay in front of it. */
const BLOCK = [
    [640, 140 - ROOM, 560, 245, 860, 0],
    [-560, ROOM - 140, 560, 245, 860, 0],
    ...[0, 1, 2, 3].map((i) => {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      return [Math.sin(a) * 2750, Math.cos(a) * 2750, 400, 285, 540, a];
    }),
  ],
  GAP = 40;

function clearView(p, c) {
  const d = [c.x - p.x, c.y - p.y, c.z - p.z],
    o = [p.x, p.y, p.z];
  let k = 1;
  for (const i of [0, 2]) if (d[i]) k = Math.min(k, (Math.sign(d[i]) * (ROOM - 200) - o[i]) / d[i]);
  if (d[1] > 0) k = Math.min(k, (TALL - 260 - o[1]) / d[1]);
  for (const [x, z, w, l, h, t] of BLOCK) {
    const C = Math.cos(t),
      S = Math.sin(t),
      D = [d[0] * C - d[2] * S, d[1], d[0] * S + d[2] * C],
      O = [(o[0] - x) * C - (o[2] - z) * S, o[1], (o[0] - x) * S + (o[2] - z) * C],
      lo = [-w - GAP, -50, -l - GAP],
      hi = [w + GAP, h + GAP, l + GAP];
    let a = 0,
      b = 1;
    for (let i = 0; i < 3 && a <= b; i++) {
      if (Math.abs(D[i]) < 1e-6) {
        if (O[i] < lo[i] || O[i] > hi[i]) a = 2;
        continue;
      }
      const u = (lo[i] - O[i]) / D[i],
        v = (hi[i] - O[i]) / D[i];
      a = Math.max(a, Math.min(u, v));
      b = Math.min(b, Math.max(u, v));
    }
    if (a <= b) k = Math.min(k, a);
  }
  return clamp(k, 0.05, 1);
}

addEventListener(
  'wheel',
  (e) => {
    if (paused) return;
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    lens.to = clamp(lens.to - clamp(d, -60, 60) * (e.ctrlKey ? 0.012 : 0.0028), -1, 1);
  },
  { passive: false },
);

function moveCam(dt) {
  lens.to = clamp(
    lens.to +
      ((down.has('Equal') || down.has('NumpadAdd') ? 1 : 0) -
        (down.has('Minus') || down.has('NumpadSubtract') ? 1 : 0)) *
        1.1 *
        dt,
    -1,
    1,
  );
  ease(lens, 'k', lens.to, 13, dt, 'lens');
  const zk = lens.k;
  // whenever he is off his feet the camera is carried along with him, move for move, so he stays the same size in the same place and the tree goes by
  const R = deerR(),
    off = G.mode === 'air' || G.mode === 'fall' || G.mode === 'step';
  if (off && cam.py !== undefined && Math.abs(G.y - cam.py) < 120) {
    cam.th += wrap(G.th - cam.pt);
    cam.y += G.y - cam.py;
    cam.r += R - cam.pr;
  }
  cam.off = off;
  cam.pt = G.th;
  cam.py = G.y;
  cam.pr = R;
  {
    const g = !inside() && !cam.f && !G.won && (G.mode === 'air' || (drag && drag.leap)) ? G.aimed : null,
      d = g ? wrap(g.th - G.th) : 0,
      a = Math.abs(d);
    if (cam.pan === undefined) cam.pan = 0;
    ease(cam, 'pan', g ? d * 0.5 * smooth(clamp((a - 0.6) / 0.5, 0, 1)) : 0, g ? 9 : 5, dt);
  }
  ease(cam, 'th', cam.th + wrap(G.th + cam.pan - cam.th), 11, dt);
  ease(cam, 'y', G.y, 11, dt);
  ease(cam, 'r', R, 9, dt);
  ease(cam, 'k', eyes ? 1 - smooth(clamp(-zk / 0.3, 0, 1)) : 0, 9, dt);
  // eye view: hang back far enough to see your hooves and everything in reach, and look up before a leap
  ease(
    cam,
    'er',
    surf(G.y) +
      clamp(
        Math.max(surf(Math.min(G.y + 190, topY - 90)), surf(Math.min(G.y + 110, topY - 90))) - 10 - surf(G.y),
        0,
        150,
      ),
    G.mode === 'air' ? 11 : 8,
    dt,
  );
  const t0 = tiers[G.hold.t],
    top = G.mode === 'hold' && t0 && G.y > t0.yt - 40;
  ease(
    cam,
    'up',
    (drag && drag.leap) || G.mode === 'air' || (top && !eyes)
      ? 74
      : top
        ? clamp(
            (Math.tan(0.66 - Math.atan(63 / (cam.er + 89 - surf(G.y)))) * (cam.er + 104 - cam.r * 0.96) + 6) /
              1.2,
            0,
            74,
          )
        : 0,
    7,
    dt,
  );
  const tall = W < H * 0.8,
    e = cam.k,
    th = cam.th + look.th,
    f0 = tall ? 62 : 52,
    far0 = tall ? 387 : 342,
    reach = zk > 0 ? far0 * (1 - 0.66 * zk) : far0 * Math.pow(1200 / far0, -zk),
    r = lerp(
      Math.min(roomy(cam.y + 46 + look.y), cam.r + 8 + reach * (1 + 0.28 * Math.abs(cam.pan || 0))),
      cam.er + 104,
      e,
    );
  camera.fov = lerp((tall ? 62 : 52) + cam.w, (tall ? 94 : 84) - (zk > 0 ? 56 * zk : 0), e);
  camera.updateProjectionMatrix();
  const ox = OX(cam.y + 60);
  camera.position.set(
    Math.sin(th) * r + ox,
    cam.y + lerp(46 + Math.max(0, reach - far0) * 0.13, 66, e) + look.y,
    Math.cos(th) * r,
  );
  const tt = cam.th + look.th - 0.25 * (1 - e) * Math.sin(look.th),
    tr = cam.r * lerp(0.55, 0.96, e);
  TMP.set(Math.sin(tt) * tr + ox, cam.y + lerp(84, 60 + cam.up * 1.2, e) + look.y * 1.2, Math.cos(tt) * tr);
  ease(
    cam,
    'c',
    ['sleep', 'smug', 'down', 'hide', 'rise'].includes(cat.st)
      ? 0
      : cat.dn
        ? -1.25 * sig((560 - Math.abs(cam.y - cat.y)) / 190)
        : sig((420 - (cam.y - cat.y)) / 190),
    2.6,
    dt,
  );
  {
    const k = (cam.c || 0) * (1 - e);
    TMP.y -= 78 * k;
    camera.position.y += 26 * k;
    const o = 1 + 0.16 * Math.abs(k);
    camera.position.x = (camera.position.x - ox) * o + ox;
    camera.position.z *= o;
  }
  if (G.won) {
    const a = performance.now() / 2600;
    camera.position.set(Math.sin(a) * 620 + OX(STAR.y), STAR.y + 6, Math.cos(a) * 620);
    TMP.set(OX(STAR.y), STAR.y + 62, 0);
  }
  // zoomed out: stand back past the wall (walls between you and the tree are hidden) and take in the whole tree
  ease(cam, 'f', zoom ? 1 : 0, 6, dt);
  if (cam.f < 0.002 && !zoom) cam.f = SPD.f = 0;
  if (cam.f) {
    const f = smooth(clamp(cam.f * 1.02, 0, 1)),
      hi = STAR.y + 150,
      fov = 34,
      D =
        Math.max(
          hi / 2 / Math.tan((fov * Math.PI) / 360),
          960 / Math.tan((fov * Math.PI) / 360) / camera.aspect,
        ) *
        1.25 *
        (zk > 0 ? 1 - 0.68 * zk : 1 - 0.04 * zk);
    camera.position.lerp(V(Math.sin(th) * D + 70, hi * 0.56, Math.cos(th) * D), f);
    TMP.lerp(V(70, hi * 0.5, 0).lerp(surfPt(G, 0, 60), Math.max(0, zk)), f);
    camera.fov = lerp(camera.fov, fov, f);
    camera.updateProjectionMatrix();
  }
  camera.near = lerp(5, 60, cam.f);
  camera.far = lerp(9000, 15000, cam.f);
  camera.updateProjectionMatrix();
  SKY.intensity = lerp(0.5, 1.75, cam.f);
  for (const o of WDECO) o.visible = cam.f < 0.3;
  for (const o of GIFTS) o.visible = cam.f > 0 || cam.y < 1500;
  const lift = smooth(clamp(gaze.p * 1.4, 0, 1));
  scene.fog.far = lerp(lerp(5600, 11000, lift), 24000, cam.f);
  scene.fog.near = lerp(lerp(1500, 2800, lift), 9000, cam.f);
  for (const [g, a] of WALLS)
    g.visible = !(camera.position.x * -Math.sin(a) + camera.position.z * -Math.cos(a) > ROOM - 60);
  // never sink through the floor; behind the reindeer, looking up also crouches the camera
  if (!inside() && gaze.p > 0 && !cam.f) camera.position.y -= Math.min(1, gaze.p) * 70;
  camera.position.y = Math.max(30, camera.position.y);
  if (!cam.f && !G.won && !intro) {
    const pr = deerR() + 8,
      p = V(Math.sin(G.th) * pr + OX(G.y), G.y + 42, Math.cos(G.th) * pr),
      k = clearView(p, camera.position);
    if (k < cam.q) {
      cam.q = k;
      SPD.q = 0;
    } else ease(cam, 'q', k, 5, dt);
    if (cam.q < 0.999) camera.position.sub(p).multiplyScalar(cam.q).add(p);
    // the lens never changes as you circle the tree; it only widens if something solid has pushed the camera in
    const wide = Math.min(108, (2 * Math.atan(Math.tan((f0 * Math.PI) / 360) / cam.q) * 180) / Math.PI) - f0;
    cam.w = wide;
    camera.fov = lerp(f0 + wide, (tall ? 94 : 84) - (zk > 0 ? 56 * zk : 0), e);
    camera.updateProjectionMatrix();
  } else {
    cam.q = 1;
    ease(cam, 'w', 0, 9, dt);
  }
  camera.lookAt(TMP);
  if (!gaze.on || zoom) {
    ease(gaze, 'y', 0, 9, dt, 'gy');
    ease(gaze, 'p', 0, 9, dt, 'gp');
    gaze.vx = gaze.vy = 0;
  } else {
    SPD.gy = SPD.gp = 0;
    ease(gaze, 'vx', gaze.ex * 1.5, 8, dt, 'gvx');
    ease(gaze, 'vy', gaze.ey * 1.1, 8, dt, 'gvy');
    turn(gaze.vx * dt, gaze.vy * dt);
  }
  if (!inside()) gaze.y *= Math.exp(-6 * dt);
  if (!G.won && (Math.abs(gaze.y) > 0.002 || Math.abs(gaze.p) > 0.002)) {
    const b = Math.asin(clamp(camera.getWorldDirection(TMP).y, -1, 1));
    gaze.p = clamp(gaze.p, -1.5 - b, 1.5 - b);
    camera.rotateOnWorldAxis(UP, -gaze.y);
    camera.rotateX(gaze.p);
  }
  if (G.shake > 0.1) {
    camera.position.x += (Math.random() - 0.5) * G.shake;
    camera.position.y += (Math.random() - 0.5) * G.shake;
  }
  const kr = cam.r * 0.75;
  key.target.position.set(Math.sin(cam.th) * kr + ox, cam.y + 40, Math.cos(cam.th) * kr);
  key.position.set(
    Math.sin(cam.th) * kr + ox + Math.sin(cam.th - 0.55) * 900,
    cam.y + 620,
    Math.cos(cam.th) * kr + Math.cos(cam.th - 0.55) * 900,
  );
  rim.target.position.set(0, cam.y, 0);
  rim.position.set(Math.sin(cam.th + 2.5) * 900, cam.y + 420, Math.cos(cam.th + 2.5) * 900);
  warm.position.set(
    Math.sin(cam.th + 0.3) * (cam.r + 160) + ox,
    cam.y - 40,
    Math.cos(cam.th + 0.3) * (cam.r + 160),
  );
  if (intro) {
    cam.k = 0;
    const a = cam.th,
      w = surf(0),
      open = W > 760,
      share = open ? Math.min(680, W * 0.58) / W : 0,
      half = (Math.tan((17 * Math.PI) / 180) * W) / H,
      far = open ? Math.max(285, 132 / (2 * half * (1 - share))) : 430,
      sway = calm ? 0 : Math.sin(performance.now() / 3800) * 0.05,
      b = a + 0.42 + sway,
      cx = Math.sin(a) * w,
      cz = Math.cos(a) * w;
    camera.position.set(cx + Math.sin(b) * far, 78, cz + Math.cos(b) * far);
    camera.fov = 34;
    camera.updateProjectionMatrix();
    camera.lookAt(cx, open ? 52 : 30, cz);
    camera.rotateY(-Math.atan(share * half));
  }
  camera.updateMatrixWorld();
}
