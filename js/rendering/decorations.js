/* The finish flag, floating dust, wall lights and the final colour pass. */
/* ---------- atmosphere ---------- */
/* The end of Level 1: a finish flag on a candy-cane pole. The only star on the tree is the one at the top. */
const goal = new THREE.Group();

{
  const c = tex(64, 64, (g) => {
    g.fillStyle = '#fbf1df';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#c4202f';
    for (let i = -1; i < 2; i++) {
      g.beginPath();
      g.moveTo(0, i * 64 + 32);
      g.lineTo(64, i * 64 - 32);
      g.lineTo(64, i * 64);
      g.lineTo(0, i * 64 + 64);
      g.fill();
    }
  });
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(1, 7);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 1.9, 78, 14),
    new THREE.MeshStandardMaterial({ map: c, roughness: 0.3 }),
  );
  pole.position.y = 39;
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(3.6, 18, 12),
    new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.25, metalness: 0.8 }),
  );
  knob.position.y = 80;
  const cloth = tex(512, 256, (g) => {
    g.fillStyle = '#b81c2b';
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#fbf1df';
    for (let i = 0; i < 16; i++)
      for (const [y, o] of [
        [0, 0],
        [22, 1],
        [212, 0],
        [234, 1],
      ])
        if ((i + o) % 2) g.fillRect(i * 32, y, 32, 22);
    g.font = '900 112px Nunito,system-ui,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('FINISH', 256, 132, 470);
  });
  const fg = new THREE.PlaneGeometry(62, 31, 16, 1);
  fg.translate(33, 61, 0);
  const flag = new THREE.Mesh(
    fg,
    new THREE.MeshStandardMaterial({
      map: cloth,
      side: THREE.DoubleSide,
      roughness: 0.85,
      emissive: '#ffffff',
      emissiveMap: cloth,
      emissiveIntensity: 0.28,
    }),
  );
  goal.add(pole, knob, flag);
  goal.wave = (t) => {
    const p = fg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      p.setZ(i, Math.sin(x * 0.11 - t * 4) * x * 0.055);
    }
    p.needsUpdate = true;
    fg.computeVertexNormals();
  };
  goal.wave(0);
}

const halo = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: GLOW,
    color: '#6b4418',
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
);

halo.scale.set(130, 130, 1);

scene.add(goal, halo);

FIRE.forEach((f) => {
  if (f.isSprite) f.material.map = GLOW;
});

const motes = cloud(150, 5);

motes.material = new THREE.PointsMaterial({
  size: 3,
  map: GLOW,
  color: '#ffd9a0',
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

const MOTE = [...Array(150)].map(() => [rr(-1, 1), rr(-1, 1), rr(-1, 1), rr(0, 9)]);

{
  const P = [],
    C = [],
    W3 = [],
    HOOK = 357;
  for (let w = 0; w < 4; w++)
    for (let row = 0; row < 3; row++) {
      const a = (w * Math.PI) / 2,
        y0 = 400 + row * 980 + w * 120,
        z = -ROOM + 42,
        put = (x) => {
          const u = (((x + 2499) % HOOK) / HOOK) * 2 - 1,
            y = y0 - 70 * (1 - u * u);
          return [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
        };
      const hot = (x) => row === 0 && w % 2 === 0 && Math.abs(x - (w ? 560 : 640)) < 545; // the wall lights stop at the chimney
      for (let x = -2499; x < 2499; x += HOOK / 12)
        if (!hot(x) && !hot(x + HOOK / 12)) W3.push(...put(x), ...put(Math.min(2499, x + HOOK / 12 - 0.01)));
      for (let x = -2499 + HOOK / 12, i = 0; x < 2499; x += HOOK / 6, i++) {
        if (hot(x)) continue;
        const q = put(x);
        P.push(q[0], q[1] - 9, q[2]);
        const c = new THREE.Color(i % 2 ? '#ffc772' : COLOURS[(i >> 1) % 5]);
        C.push(c.r, c.g, c.b);
      }
    }
  const l = new THREE.BufferGeometry();
  l.setAttribute('position', new THREE.Float32BufferAttribute(W3, 3));
  {
    const o = new THREE.LineSegments(l, new THREE.LineBasicMaterial({ color: '#12100c' }));
    scene.add(o);
    WDECO.push(o);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const o = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 62,
      map: SPARK,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(o);
  WDECO.push(o);
}

// colours were picked as screen colours; light them in linear space
{
  const seen = new Set(),
    lin = (c) => c && c.convertSRGBToLinear();
  lin(scene.background);
  lin(scene.fog.color);
  scene.traverse((o) => {
    if (o.isLight) {
      lin(o.color);
      lin(o.groundColor);
    }
    const m = o.material,
      g = o.geometry;
    if (m && !seen.has(m)) {
      seen.add(m);
      lin(m.color);
      lin(m.emissive);
      if (m.map && !m.alphaTest) m.map.encoding = THREE.sRGBEncoding;
    }
    const a = g && g.attributes && g.attributes.color;
    if (a && !seen.has(a)) {
      seen.add(a);
      const c = new THREE.Color();
      for (let i = 0; i < a.count; i++) {
        c.setRGB(a.getX(i), a.getY(i), a.getZ(i)).convertSRGBToLinear();
        a.setXYZ(i, c.r, c.g, c.b);
      }
    }
  });
  for (let i = 0, c = new THREE.Color(); i < lights.base.length; i += 3) {
    c.setRGB(lights.base[i], lights.base[i + 1], lights.base[i + 2]).convertSRGBToLinear();
    lights.base[i] = c.r * 1.8;
    lights.base[i + 1] = c.g * 1.8;
    lights.base[i + 2] = c.b * 1.8;
  }
  for (const h of WIRES) for (const b of h.bulbs) lin(b[2]);
}
