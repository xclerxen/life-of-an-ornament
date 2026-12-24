/* The child's hand, sparks, aiming dots and the rings. */
/* ---------- hand, particles, aiming dots ---------- */
/* The child's hand: modelled in Blender, with a fluffy cuff and a knitted sleeve. */
const hand = new THREE.Group();

{
  const h = mesh(
    model('hand'),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      color: '#e2ab97',
      emissive: '#4a1408',
      emissiveIntensity: 0.12,
    }),
  );
  hand.add(h);
  const c = mesh(model('cuff'), toy);
  hand.add(c);
  if (!coarse) for (const m of SHELLS) c.add(new THREE.Mesh(c.geometry, m));
  // knitting: rows of little V stitches, with a band of snowflakes and hearts
  const N = 32,
    PAT = [
      '................................',
      '................................',
      'C...C...C...C...C...C...C...C...',
      '.C.C.C.C.C.C.C.C.C.C.C.C.C.C.C.C',
      '..C...C...C...C...C...C...C...C.',
      '................................',
      '.......C...............C........',
      '...C...C...C.......C...C...C....',
      '....C..C..C.........C..C..C.....',
      '.....C.C.C...........C.C.C......',
      '......CCC.....G.......CCC.....G.',
      '..CCCCCCCCCCCGGG..CCCCCCCCCCCGGG',
      '......CCC.....G.......CCC.....G.',
      '.....C.C.C...........C.C.C......',
      '....C..C..C.........C..C..C.....',
      '...C...C...C.......C...C...C....',
      '.......C...............C........',
      '................................',
      '..C...C...C...C...C...C...C...C.',
      '.C.C.C.C.C.C.C.C.C.C.C.C.C.C.C.C',
      'C...C...C...C...C...C...C...C...',
      '................................',
      '................................',
      '...G.......G.......G.......G....',
      '................................',
      '................................',
      '.......G.......G.......G.......G',
      '................................',
      '................................',
      '...G.......G.......G.......G....',
      '................................',
      '................................',
    ];
  const draw = (b) =>
    tex(1024, 1024, (g) => {
      const q = 1024 / N;
      g.fillStyle = b ? '#1a1a1a' : '#3f0a12';
      g.fillRect(0, 0, 1024, 1024);
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const k = PAT[y][x],
            c = b ? '#e8e8e8' : k === 'C' ? '#f0e2c8' : k === 'G' ? '#d9a441' : '#a81f2f';
          for (const sd of [-1, 1]) {
            g.save();
            g.translate((x + 0.5 + sd * 0.23) * q, (y + 0.5) * q);
            g.rotate(sd * -0.42);
            const l = g.createRadialGradient(-1, -3, 1, 0, 0, q * 0.62);
            l.addColorStop(0, c);
            l.addColorStop(1, b ? '#404040' : k === 'C' ? '#b39f7f' : k === 'G' ? '#8f6722' : '#640f1c');
            g.fillStyle = l;
            g.beginPath();
            g.ellipse(0, 0, q * 0.25, q * 0.62, 0, 0, TAU);
            g.fill();
            g.restore();
          }
        }
    });
  const kn = [draw(0), draw(1)];
  for (const t of kn) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  const cu = new THREE.QuadraticBezierCurve3(V(68, 0, 0), V(330, 6, 10), V(900, 170, 130)),
    g = new THREE.TubeGeometry(cu, 60, 1, 36, false),
    p = g.attributes.position,
    n = g.attributes.normal,
    u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const t = u.getX(i),
      a = u.getY(i) * TAU,
      R =
        lerp(24, 66, smooth(clamp(t * 2.4, 0, 1))) +
        Math.sin(t * 46 + Math.sin(a) * 1.4) * 1.7 * (1 - t) +
        Math.sin(t * 17 + a) * 1.5;
    p.setXYZ(
      i,
      p.getX(i) + n.getX(i) * (R - 1),
      p.getY(i) + n.getY(i) * (R - 1),
      p.getZ(i) + n.getZ(i) * (R - 1),
    );
    u.setXY(i, u.getY(i) * 2, t * 4.6);
  }
  g.computeVertexNormals();
  hand.add(
    mesh(g, new THREE.MeshStandardMaterial({ map: kn[0], bumpMap: kn[1], bumpScale: 2.2, roughness: 0.95 })),
  );
}

hand.visible = false;

scene.add(hand);

function cloud(n, size) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size,
      vertexColors: true,
      map: tex(32, 32, (c) => {
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(16, 16, 15, 0, TAU);
        c.fill();
      }),
      alphaTest: 0.5,
    }),
  );
  p.frustumCulled = false;
  scene.add(p);
  return p;
}

const chips = cloud(120, 9),
  dots = cloud(9, 13);

dots.material.depthTest = false;

dots.material.transparent = true;

dots.renderOrder = 9;

const BIG = {
  firm: 1.32,
  dead: 1.34,
  thin: 1.3,
  flower: 1.28,
  present: 1.16,
  bell: 1.16,
  candy: 1.2,
  ball: 1.14,
};

for (const h of holds)
  if (h.type === 'ball') h.swing.children[0].scale.setScalar(BIG.ball);
  else if (BIG[h.type]) {
    h.k = (h.k || 1) * BIG[h.type];
    h.o.scale.setScalar(h.k);
  }

const mark = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: tex(64, 64, (c) => {
      c.strokeStyle = '#fff';
      c.lineWidth = 3.5;
      c.beginPath();
      c.arc(32, 32, 29, 0, TAU);
      c.stroke();
    }),
    depthTest: false,
  }),
);

mark.scale.set(46, 46, 1);

mark.renderOrder = 9;

scene.add(mark);

// small white dots on everything else he could step to, so the choices are in plain sight
const dotMat = new THREE.SpriteMaterial({
  map: tex(64, 64, (c) => {
    c.beginPath();
    c.arc(32, 32, 21, 0, TAU);
    c.fillStyle = '#fff';
    c.fill();
    c.lineWidth = 9;
    c.strokeStyle = 'rgba(30,12,16,.75)';
    c.stroke();
  }),
  depthTest: false,
  transparent: true,
  opacity: 0.85,
});
const choices = Array.from({ length: 26 }, () => {
  const s = new THREE.Sprite(dotMat);
  s.scale.set(13, 13, 1);
  s.renderOrder = 8;
  s.visible = false;
  scene.add(s);
  return s;
});
/* The white ring slides to the branch it is moved to, instead of jumping there. */
const ring = { at: new THREE.Vector3(), shown: false, t: 0, to: null, pop: 9 };
function drawRing(t, h) {
  const dt = clamp(t - ring.t, 0, 0.05);
  ring.t = t;
  if (mark.visible) {
    const p = surfPt(h, 4, hang(h) ? -18 : 0);
    if (ring.to !== h) {
      ring.to = h;
      ring.pop = 0;
    }
    if (!ring.shown || ring.at.distanceTo(p) > 420) ring.at.copy(p);
    else ring.at.lerp(p, 1 - Math.exp(-dt * 24));
    ring.pop += dt;
    ringFx.shake += dt;
    mark.position.copy(ring.at);
    if (ringFx.shake < 0.28 && !calm) {
      const k = Math.sin(ringFx.shake * 60) * 7 * (1 - ringFx.shake / 0.28);
      mark.position.x += Math.cos(cam.th) * k;
      mark.position.z -= Math.sin(cam.th) * k;
    }
    mark.scale.setScalar(46 * (1 + (calm ? 0 : 0.28 * Math.exp(-ring.pop * 11))));
  }
  ring.shown = mark.visible;
  let n = 0;
  if (mark.visible && kb)
    for (const q of holds) {
      if (n >= choices.length) break;
      if (q === h || q.type === 'floor' || !canReach(q) || span(q, base()) > TUNE.maxReach) continue;
      const s = choices[n++];
      s.position.copy(surfPt(q, 4, hang(q) ? -18 : 0));
      s.visible = true;
    }
  for (; n < choices.length; n++) choices[n].visible = false;
}
const goldR = new THREE.Sprite(mark.material.clone());

goldR.material.color.set('#ffc845');

goldR.material.transparent = true;

goldR.renderOrder = 10;

goldR.visible = false;

scene.add(goldR);

const here = new THREE.Sprite(mark.material.clone());

here.renderOrder = 9;

here.visible = false;
