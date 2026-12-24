/* Draws the tree, its branches and ornaments, the fairy lights and the star. */
/* ---------- the tree ---------- */
let firCard, sprigMat;

const FIRS = [];

{
  const parts = [];
  {
    const g = new THREE.CylinderGeometry(12, 62, topY - 4, 28, 60, true);
    g.translate(0, (topY - 16) / 2, 0);
    bendG(g);
    const p = ['bark', 'bark_n'].map((n) => {
      const t = ldr.load('assets/' + n + '.webp');
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.MirroredRepeatWrapping;
      t.repeat.set(2, topY / 210);
      t.anisotropy = 4;
      return t;
    });
    scene.add(
      mesh(
        g,
        new THREE.MeshStandardMaterial({
          map: p[0],
          normalMap: p[1],
          normalScale: new THREE.Vector2(1.6, 1.6),
          roughness: 0.9,
        }),
      ),
    );
  }
  // the heart of the tree is painted with dark needles, so any sliver between branches still looks like fir
  const cc = document.createElement('canvas');
  cc.width = cc.height = 512;
  const cg = cc.getContext('2d');
  cg.fillStyle = '#050d08';
  cg.fillRect(0, 0, 512, 512);
  const ct2 = new THREE.CanvasTexture(cc);
  ct2.wrapS = ct2.wrapT = THREE.RepeatWrapping;
  ct2.anisotropy = 4;
  const im = new Image();
  im.onload = () => {
    for (let i = 0; i < 150; i++) {
      const k = (i * 7) % 8 === 3 ? 0 : (i * 7) % 8,
        x = (i * 197) % 512,
        y = (i * 331) % 512,
        a = Math.PI + Math.sin(i * 2.3) * 1.1,
        L = 150 + (i % 5) * 14;
      for (const ox of [-512, 0, 512])
        for (const oy of [-512, 0, 512]) {
          if (x + ox < -170 || x + ox > 682 || y + oy < -170 || y + oy > 682) continue;
          cg.save();
          cg.translate(x + ox, y + oy);
          cg.rotate(a);
          cg.drawImage(im, k * 256, 0, 256, 1024, -L * 0.15, -L, L * 0.3, L);
          cg.restore();
        }
      if (i % 5 === 4) {
        cg.fillStyle = '#030a0626';
        cg.fillRect(0, 0, 512, 512);
      }
    }
    ct2.needsUpdate = true;
  };
  im.src = 'assets/finger.webp';
  for (const t of tiers) {
    const h = t.yt - t.yb,
      g = new THREE.CylinderGeometry(Math.max(12, t.wt - 62), t.wb - 66, h, 30, 5);
    g.translate(0, t.yb + h / 2 - 2, 0);
    {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i),
          R = Math.max(12, rad(t, y) - 66 * Math.min(1.4, 0.6 + t.wb / 640)),
          l = Math.hypot(p.getX(i), p.getZ(i)) || 1;
        p.setX(i, (p.getX(i) / l) * R);
        p.setZ(i, (p.getZ(i) / l) * R);
      }
    }
    bendG(g);
    const q = ct2;
    const u = g.attributes.uv;
    for (let i = 0; i < u.count; i++)
      u.setXY(i, u.getX(i) * Math.max(2, Math.round(t.wb / 46)), u.getY(i) * 2.4);
    scene.add(mesh(g, new THREE.MeshLambertMaterial({ map: q, color: '#59705c' })));
    const nx = tiers[tiers.indexOf(t) + 1];
    if (nx) {
      const H2 = nx.yb - t.yt + 30,
        n = new THREE.CylinderGeometry(nx.wb - 120, t.wt - 58, H2, 30, 4);
      n.translate(0, t.yt + H2 / 2 - 8, 0);
      bendG(n);
      const w = n.attributes.uv;
      for (let i = 0; i < w.count; i++)
        w.setXY(i, w.getX(i) * Math.max(2, Math.round(t.wt / 46)), w.getY(i) * 1.3);
      scene.add(mesh(n, new THREE.MeshBasicMaterial({ map: q, color: '#8fb59a', side: THREE.DoubleSide })));
    }
  }
  /* Each branch is a photo-like picture of a fir branch rendered in Blender (bough.webp), laid on a curved card.
     Far cheaper than modelled needles, and it stays calm in motion because the picture blurs properly with distance. */
  const NX = 2,
    NY = 4;
  firCard = function (slot) {
    const P = [],
      N = [],
      U = [],
      I = [];
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        const u = (i / NX) * 2 - 1,
          v = j / NY;
        P.push(u * 28, -v * v * 17 - u * u * 7 * (1 - v * 0.4), v * 112);
        N.push(u * 0.45, 0.85, 0.35);
        U.push((slot + 0.5 + u * 0.497) / 4, v * 0.996 + 0.002);
      }
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const k = j * (NX + 1) + i;
        I.push(k, k + NX + 1, k + 1, k + 1, k + NX + 1, k + NX + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    return g;
  };
  /* The tree is stacked in layers of separate boughs. Each bough is a stem carrying plump fingers of needles that point every
     which way; each finger is two crossed pictures from Blender, so it looks round from any side and dark gaps show between them. */
  function bough(seedy, count, slotOf, wide = 1) {
    const P = [],
      N = [],
      U = [],
      C = [],
      I = [];
    const X = V(0, 0, 0),
      Y = V(0, 0, 0);
    const finger = (p, d, L, w, slot, b0, b1) => {
      d.normalize();
      X.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).cross(d).normalize();
      Y.crossVectors(d, X);
      const sag = V(0, -L * rr(0.02, 0.12), 0),
        mid = p.clone().addScaledVector(d, L * 0.55),
        tip = p.clone().addScaledVector(d, L).add(sag);
      for (const s of [X, Y]) {
        const k = P.length / 3;
        [
          [p, 0],
          [mid, 0.55],
          [tip, 1],
        ].forEach(([q, t]) => {
          for (const e of [-1, 1]) {
            P.push(q.x + s.x * w * e, q.y + s.y * w * e, q.z + s.z * w * e);
            const n = V(s.x * e * 0.45, 0.9 + s.y * e * 0.3, 0.35 + s.z * e * 0.3).normalize();
            N.push(n.x, n.y, n.z);
            U.push((slot + 0.5 + e * 0.485) / 8, 0.01 + t * 0.985);
            const c = lerp(b0, b1, t);
            C.push(c, c, c);
          }
        });
        for (const j of [0, 2]) I.push(k + j, k + j + 1, k + j + 2, k + j + 1, k + j + 3, k + j + 2);
      }
    };
    const stem = (z) => V(Math.sin(z * 0.03 + seedy) * 2, -z * z * 0.0011, z);
    finger(stem(2), V(0, 0.02, 1), 66, 10 * wide, wide > 1 ? 4 : 0, 0.1, 0.45);
    finger(
      stem(58),
      V(rr(-0.12, 0.12), rr(-0.1, 0.25), 1),
      rr(50, 58) * (wide > 1 ? 1.4 : 1),
      10.5 * wide,
      slotOf(),
      0.5,
      1,
    );
    for (let i = 0; i < count; i++) {
      const t = i / count,
        z = lerp(10, 74, t) + rr(-4, 4),
        sd = i % 2 ? 1 : -1,
        an = lerp(1.12, 0.62, t) + rr(-0.22, 0.22);
      finger(
        stem(z),
        V(sd * Math.sin(an), i % 5 === 4 ? rr(0.45, 0.95) : rr(-0.42, 0.5), Math.cos(an)),
        lerp(58, 38, t) * rr(0.8, 1.15) * (wide > 1 ? 1.4 : 1),
        rr(8.8, 10.6) * wide,
        slotOf(),
        0.16 + t * 0.2,
        0.8 + t * 0.25,
      );
    }
    const g = new THREE.BufferGeometry();
    [
      ['position', P, 3],
      ['normal', N, 3],
      ['uv', U, 2],
      ['shade', C, 3],
    ].forEach(([n, a, k]) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)));
    g.setIndex(I);
    return g;
  }
  const any = () => Math.floor(rnd() * 3),
    spiky = () => 4 + Math.floor(rnd() * 4),
    KIND = [
      bough(1, 11, any),
      bough(2.4, 11, any),
      bough(4, 10, any),
      bough(5.1, 10, () => (rnd() < 0.6 ? 3 : any())),
      bough(1.7, 7, () => 4 + 2 * Math.floor(rnd() * 2), 1.95),
      bough(3.3, 7, () => 5 + 2 * Math.floor(rnd() * 2), 1.95),
      bough(4.6, 7, spiky, 1.8),
    ],
    THIN = [bough(0.4, 6, any), bough(3, 6, any), bough(2.2, 3, any, 1.25)];
  const SEG = 12,
    SETS = [...Array(tiers.length * SEG)].map(() => [[], [], [], [], [], [], [], [], [], []]),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  const SHADES = [
    [0.3, 0.5, 0.52],
    [0.36, 0.66, 0.56],
    [0.5, 0.8, 0.55],
    [0.44, 0.6, 0.36],
    [0.34, 0.58, 0.38],
  ]; // spruce blue, blue-green, forest, olive, deep pine
  const lay = (ti, th, y, R, tilt, yaw, roll, lit, S, kind) => {
    const out = Math.cos(tilt) * 108 * S;
    at(o, th, Math.max(5, R - out), y + Math.sin(tilt) * 70 * S);
    o.rotation.set(tilt, th + yaw, roll, 'YXZ');
    o.scale.setScalar(S);
    o.updateMatrix(); // Scenery stays dark and cool, in patches of different shades; everything playable is brighter and warmer
    const patch = Math.sin(th * 3 + y * 0.011) + Math.sin(th * 5 - y * 0.019 + 2) * 0.7 + rr(-0.9, 0.9),
      q = SHADES[patch < -1 ? 0 : patch < -0.2 ? 1 : patch < 0.65 ? 2 : patch < 1.35 ? 3 : 4],
      b = lit * rr(0.84, 1.16);
    c.setRGB(q[0] * b, q[1] * b, q[2] * b);
    if (kind === 3) c.multiplyScalar(0.62);
    if (kind > 3 && kind < 7)
      c.setRGB(b * rr(0.42, 0.6), b * rr(0.8, 0.98), b * rr(0.76, 0.94)).multiplyScalar(0.92);
    SETS[ti * SEG + Math.floor(((((th % TAU) + TAU) % TAU) / TAU) * SEG)][kind].push([
      o.matrix.clone(),
      c.clone(),
    ]);
  };
  const HEM = (ti, t, zz) => {
    // the hem of each skirt hangs and flicks outward
    if (ti)
      for (const [dy, dr, lit] of [
        [-12, 14, 0.85],
        [-38, 4, 0.6],
        [-68, -22, 0.42],
      ]) {
        const R = t.wb + dr,
          n = Math.round((TAU * R) / (44 * zz));
        for (let j = 0; j < n; j++) {
          const th = ((j + rr(-0.2, 0.2)) / n) * TAU,
            y = t.yb + dy + rr(-8, 8);
          if (
            holds.some(
              (h) =>
                h.t >= 0 &&
                h.y > y - 150 &&
                h.y < y + 95 &&
                Math.abs(wrap(h.th - th)) * R < (PATH.includes(h) ? 92 : 52),
            )
          )
            continue;
          lay(
            ti,
            th,
            y,
            R,
            rr(0.55, 1),
            rr(-0.35, 0.35),
            rr(-0.6, 0.6),
            lit,
            zz * rr(0.9, 1.1),
            rnd() < 0.5 ? 4 + Math.floor(rnd() * 3) : any(),
          );
        }
      }
    // and shaded branches carry on up behind it, so no bare trunk shows
    const nx = tiers[ti + 1];
    if (nx)
      for (let y = t.yt + 4, k = 0; y < nx.yb - 10; y += 36 * zz, k++) {
        const R = lerp(t.wt - 14, t.wt * 0.96 - 20, k / 5),
          n = Math.max(8, Math.round((TAU * R) / (38 * zz)));
        for (let j = 0; j < n; j++)
          lay(
            ti,
            ((j + (k % 2) * 0.5 + rr(-0.2, 0.2)) / n) * TAU,
            y,
            R,
            rr(0.5, 1.05),
            rr(-0.4, 0.4),
            rr(-0.8, 0.8),
            0.85,
            zz * 0.95,
            k % 3 ? 9 : any(),
          );
      }
  };
  tiers.forEach((t, ti) => {
    const H = t.yt - t.yb,
      at2 = (y) => rad(t, y),
      mid = (t.wb + t.wt) / 2,
      zz = clamp(0.62 + mid / 600, 0.74, 1.68),
      rows = Math.round(H / (43 * zz));
    for (let k = 0; k <= rows; k++) {
      const y = t.yb + 2 + ((H - 4) * k) / rows,
        z = clamp(0.62 + at2(y) / 600, 0.7, 1.74);
      // a layer of boughs reaching out, then shorter dark ones tucked in the shadow behind it
      {
        const R = at2(y) + 6,
          n = Math.max(7, Math.round((TAU * R) / (46 * z)));
        for (let j = 0; j < n; j++) {
          const th = ((j + (k % 2) * 0.5 + rr(-0.22, 0.22)) / n) * TAU,
            yy = y + rr(-9, 9),
            RR = R + rr(-13, 8);
          const sp =
            Math.sin(th * 4 + yy * 0.017) + Math.sin(th * 7 - yy * 0.03) * 0.6 + rr(-0.8, 0.8) > 0.05;
          if (
            holds.some((h) => {
              if (h.t < 0 || h.extra) return false;
              const du = Math.abs(wrap(h.rth - th)) * R,
                dy = yy - h.ry;
              if (h.alt && Math.abs(wrap(h.alt.th - th)) * R < 25 && yy - h.alt.y > -8 && yy - h.alt.y < 50)
                return true;
              return (
                du < (hang(h) ? 31 : 33) + (sp ? 17 : 0) &&
                dy > (hang(h) ? -36 : -14) - (sp ? 8 : 0) &&
                dy < 56 + (sp ? 14 : 0)
              );
            })
          )
            continue;
          const wild = rnd();
          lay(
            ti,
            th,
            yy,
            RR + (sp ? 9 : 0),
            wild < 0.16 ? rr(-0.5, -0.15) : wild < 0.3 ? rr(0.6, 0.95) : rr(0.05, 0.5),
            rr(-0.42, 0.42),
            rr(-0.7, 0.7),
            0.86,
            z * rr(0.85, 1.12),
            rnd() < 0.05 ? 3 : sp ? 4 + Math.floor(rnd() * 3) : any(),
          );
        }
      }
      if (k < rows) {
        const R = at2(y + 21) - 32,
          n = Math.max(6, Math.round((TAU * R) / (50 * z)));
        for (let j = 0; j < n; j++)
          lay(
            ti,
            ((j + rr(0, 0.5)) / n) * TAU,
            y + 21 + rr(-8, 8),
            R,
            rr(0.1, 0.75),
            rr(-0.5, 0.5),
            rr(-0.9, 0.9),
            0.42,
            z,
            7 + (j & 1),
          );
      }
    }
    for (let k = 0, y = t.yb + 8; y < t.yt + 8; y += 31 * zz, k++) {
      const R = at2(y) - 42 * zz,
        n = Math.max(7, Math.round((TAU * Math.max(R, 24)) / (34 * zz)));
      for (let j = 0; j < n; j++)
        lay(
          ti,
          ((j + (k % 2) * 0.5 + rr(-0.2, 0.2)) / n) * TAU,
          y + rr(-7, 7),
          Math.max(R, 24),
          rr(0.75, 1.25),
          rr(-0.35, 0.35),
          rr(-0.8, 0.8),
          0.4,
          clamp(zz * 0.95, 0.6, 1.4),
          9,
        );
    }
    HEM(ti, t, zz);
    for (const q of [0.55, 0.84]) {
      const R = t.wb * q + 20,
        n = Math.round((TAU * R) / 52);
      for (let j = 0; j < n; j++)
        lay(
          ti,
          ((j + q) / n) * TAU,
          t.yb - 10 + (1 - q) * 12,
          R,
          rr(0.05, 0.35),
          rr(-0.4, 0.4),
          rr(-0.6, 0.6),
          0.36,
          0.95,
          7 + (j & 1),
        );
    }
  });
  const pic = new THREE.TextureLoader().load('assets/bough.webp');
  pic.anisotropy = ren ? Math.min(8, ren.capabilities.getMaxAnisotropy()) : 1;
  const fing = new THREE.TextureLoader().load('assets/finger.webp');
  fing.anisotropy = pic.anisotropy;
  const fir = new THREE.MeshLambertMaterial({ map: fing, side: THREE.DoubleSide, alphaTest: 0.02 });
  fir.alphaToCoverage = !!ren && ren.capabilities.isWebGL2 && !coarse;
  // keep far branches full and edges soft; light both faces like one soft mass
  fir.onBeforeCompile = (m) => {
    m.vertexShader =
      'attribute vec3 shade;varying vec3 vSh;\n' +
      m.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSh=shade;')
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nvec3 q=(instanceMatrix*vec4(position,1.)).xyz;vec3 w=normalize(vec3(q.x,length(q.xz)*.55,q.z));objectNormal=normalize(mix(normalize(transpose(mat3(instanceMatrix))*w),objectNormal,.62));',
        );
    m.fragmentShader =
      'varying vec3 vSh;\n' +
      m.fragmentShader
        .replace(
          '#include <map_fragment>',
          `vec4 tx=texture2D(map,vUv,-.75);vec2 px=vUv*vec2(2048.,1024.),dx=dFdx(px),dy=dFdy(px);float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))-.75);
      tx.rgb=pow(tx.rgb,vec3(2.2));diffuseColor.rgb*=tx.rgb*vSh;float al=tx.a*(1.+lod*(vUv.x>.5?.03:.22)+max(0.,lod-2.2)*.95);diffuseColor.a=${fir.alphaToCoverage ? 'clamp((al-.42)/max(fwidth(al),.0001)+.5,0.,1.)' : 'step(.42,al)'};`,
        )
        .replace('( gl_FrontFacing ) ? vLightFront : vLightBack', 'vLightFront')
        .replace('( gl_FrontFacing ) ? vIndirectFront : vIndirectBack', 'vIndirectFront');
  };
  const thinPic = ldr.load('assets/thin.webp');
  thinPic.anisotropy = 4;
  sprigMat = (tint) => {
    const m = new THREE.MeshStandardMaterial({
      map: tint === 'thin' ? thinPic : pic,
      color: tint === 'thin' ? '#ffffff' : tint,
      roughness: 0.8,
      side: THREE.DoubleSide,
      alphaTest: 0.45,
    });
    m.onBeforeCompile = (q) => {
      q.fragmentShader = q.fragmentShader.replace(
        '#include <map_fragment>',
        'vec4 tx=texture2D(map,vUv);diffuseColor.rgb*=pow(tx.rgb,vec3(2.2));diffuseColor.a*=tx.a;',
      );
    };
    return m;
  };
  // one group per section of tree, so sections out of sight are not drawn
  SETS.forEach((S, ti) => {
    const G = new THREE.Group();
    S.forEach((L, i) => {
      if (!L.length) return;
      const m = new THREE.InstancedMesh(i < 7 ? KIND[i] : THIN[i - 7], fir, L.length);
      m.frustumCulled = false;
      m.receiveShadow = true;
      L.forEach(([M, C], k) => {
        m.setMatrixAt(k, M);
        m.setColorAt(k, C);
      });
      G.add(m);
    });
    {
      const t = tiers[Math.floor(ti / SEG)];
      FIRS.push([G, (t.yb + t.yt) / 2, (((ti % SEG) + 0.5) / SEG) * TAU]);
    }
    scene.add(G);
  });
  // tiny warm lights scattered through the needles
  {
    const P = [];
    for (const t of tiers)
      for (let i = 0; i < t.wb * 0.62; i++) {
        const y = lerp(t.yb - 4, t.yt, rnd()),
          R = rad(t, y) + rr(-16, 4),
          th = rnd() * TAU;
        P.push(Math.sin(th) * R + OX(y), y, Math.cos(th) * R);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    scene.add(
      new THREE.Points(
        g,
        new THREE.PointsMaterial({
          size: 7.5,
          map: SPARK,
          color: '#ffcf86',
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
  }
  window.firCount = SETS.map((S) => S.reduce((a, l) => a + l.length, 0));
}

/* Holds. The shape is the clue: fat brown and snowy is solid, thin and green bends, grey and bare is rotten. */
const SPRIG = sprigMat('#ffffff'),
  FRESH = sprigMat('thin');

FRESH.color.multiplyScalar(1.4);

FRESH.emissive.set('#8fae3c');

FRESH.emissiveIntensity = 0.34;

SPRIG.emissive.set('#26402a');

SPRIG.emissiveIntensity = 0.4;

const BALLS = ['#d9283c', '#f0a92e', '#efe7d6', '#c2447d', '#2f8f9e'];

function bauble(c, s) {
  const g = new THREE.SphereGeometry(20, 36, 26).toNonIndexed(),
    p = g.attributes.position,
    a = new THREE.Color(c),
    b = new THREE.Color((s * 7) % 1 < 0.5 ? '#fff1d6' : '#ffc65c'),
    C = [],
    kind = Math.floor(s * 13) % 4;
  for (let i = 0; i < p.count; i += 3) {
    let x = 0,
      y = 0,
      z = 0;
    for (let k = 0; k < 3; k++) {
      x += p.getX(i + k) / 3;
      y += p.getY(i + k) / 3;
      z += p.getZ(i + k) / 3;
    }
    const q = Math.atan2(z, x),
      on =
        kind === 1
          ? Math.abs(y) < 3.4 || Math.abs(Math.abs(y) - 8) < 1.2
          : kind === 2
            ? Math.floor(((q + Math.PI) / TAU) * 12 + 0.001) % 2 === 0 && Math.abs(y) < 17
            : kind === 3
              ? Math.abs(y) > 13.5
              : false,
      k = on ? b : a;
    for (let j = 0; j < 3; j++) C.push(k.r, k.g, k.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.translate(0, -LEN - 20, 0);
  return [g];
}

for (const h of holds) {
  if (h.type === 'floor') continue;
  const r = surf(h.ry),
    g = new THREE.Group();
  let list = [];
  const vary = (h.s * 997) % 1,
    flip = h.id % 2 === 1,
    sz = 0.94 + vary * 0.14;
  if (h.type === 'thin') list = [rod(V(rr(-5, 5), 6, -80), V(0, -1.5, 16), 2.3, 1, '#6d7a34', 8)];
  if (h.type === 'dead' && h.t >= 3 && h.s < 0.45) list = [blob(V(0, 1, -4), 14, 4, 13, '#fff8ea')]; // higher up, snow lies
  // every hanging ornament has a twig growing out of the tree, with its string looped over it
  const twig = (y) => {
    const d = ((h.s * 9) % 1) - 0.5,
      m = [
        rod(V(d * 22, y - 15, -92), V(d * 6, y - 1.5, -22), 3.1, 2, '#4a2d19', 9),
        rod(V(d * 6, y - 1.5, -22), V(0, y + 1, 9), 2, 1.1, '#5a3820', 8),
        rod(V(d * 3, y - 0.8, -12), V(d > 0 ? -11 : 11, y + 4, 2), 1.1, 0.5, '#5a3820', 6),
      ];
    const l = new THREE.TorusGeometry(2.5, 0.5, 6, 14);
    l.rotateY(Math.PI / 2);
    l.translate(0, y + 0.3, 0);
    m.push([l, '#e8c98a']);
    return m;
  };
  const leafy = (y) => {
    for (const [x, z, ry, k] of [
      [-3, -34, -0.6, 0.34],
      [4, -30, 0.55, 0.32],
      [0, -20, 0.1, 0.3],
    ]) {
      const q = new THREE.Mesh(firCard(h.id % 3), SPRIG);
      q.position.set(x, y - 1, z);
      q.rotation.set(0.12, ry, ry * 0.6, 'YXZ');
      q.scale.setScalar(k);
      g.add(q);
    }
  };
  const cord = () => rod(V(0, LEN - 2.4, 0), V(0, 2, 0), 0.5, 0.5, '#e8c98a', 6);
  if (h.type === 'present' || h.type === 'bell') {
    list = [cord(), ...twig(LEN)];
    leafy(LEN);
  }
  if (h.type === 'flower') list = [rod(V(0, -14, -85), V(0, -7, -2), 3.6, 2.6, '#3d5a2c', 8)];
  if (h.type === 'candy') list = [rod(V(0, -20, -85), V(0, -16, 8), 4.4, 3, '#5c3a22', 8)];
  const KIT = {
    firm: 'solid' + (1 + (h.id % 4)),
    dead: 'rotten' + (1 + (h.id % 4)),
    present: 'present',
    bell: 'bell',
    flower: 'flower',
    candy: 'cane',
  }[h.type];
  if (h.type === 'ball') {
    const b = new THREE.Group(),
      q = real('bauble' + (1 + (h.id % 4)), 1, vary * TAU);
    q.position.y = -LEN;
    b.add(q, mesh(merge([rod(V(0, -LEN + 7.5, 0), V(0, -2.4, 0), 0.5, 0.5, '#e8c98a', 6)])));
    g.add(b, mesh(merge(twig(0))));
    leafy(0);
    at(g, h.rth, r, h.ry + LEN);
    g.position.x += OX(h.ry) - OX(h.ry + LEN);
    h.swing = b;
  } else if (h.type === 'star') {
    const m = real('star');
    m.geometry = m.geometry
      .clone()
      .rotateY(-0.35)
      .translate(0, 46, 0)
      .scale(2.25, 2.25, 2.25)
      .translate(0, -1, -27);
    m.material.emissive.set('#c98a2a');
    m.material.emissiveIntensity = 0.45;
    g.add(m);
    /* The topper. A gold cup grips the leaning tip of the trunk and opens into a stand; snow lies on it, the star stands on it on both points
       with a post up its middle, and the reindeer stands in front. */
    {
      const Y = h.ry,
        lean = (o) => {
          const p = o.attributes.position;
          for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + OX(Y + Math.min(0, p.getY(i))) - OX(Y));
          o.computeVertexNormals();
          return o;
        },
        oval = (o, z = -14) => {
          const p = o.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const k = smooth(clamp((p.getY(i) + 48) / 40, 0, 1));
            p.setZ(i, p.getZ(i) * lerp(1, 0.66, k) + z * k);
          }
          return o;
        };
      const gold = new THREE.MeshStandardMaterial({
          color: '#e0a73c',
          roughness: 0.32,
          metalness: 0.55,
          emissive: '#8a5a16',
          emissiveIntensity: 0.35,
          side: THREE.DoubleSide,
        }),
        white = new THREE.MeshStandardMaterial({
          color: '#f3f6fb',
          roughness: 0.85,
          emissive: '#9fb4d0',
          emissiveIntensity: 0.18,
        });
      const cup = new THREE.LatheGeometry(
        [
          [15.5, -58],
          [17.5, -56],
          [18, -48],
          [22, -40],
          [34, -28],
          [58, -18],
          [84, -13],
          [91, -10],
          [92, -6],
          [88, -3],
          [0, -3],
        ].map((q) => new THREE.Vector2(...q)),
        56,
      );
      g.add(mesh(lean(oval(cup)), gold));
      for (const [y, R] of [
        [-57, 18],
        [-46, 20.5],
      ]) {
        const ring = new THREE.TorusGeometry(R, 3.1, 12, 40);
        ring.rotateX(Math.PI / 2);
        ring.rotateZ(-0.42);
        ring.translate(OX(Y + y) - OX(Y), y, 0);
        g.add(mesh(ring, gold));
      }
      const snow = new THREE.SphereGeometry(1, 48, 16);
      {
        const p = snow.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            y = p.getY(i),
            z = p.getZ(i),
            a = Math.atan2(z, x),
            k = 1 + 0.035 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 9);
          p.setXYZ(i, x * 85 * k, -4.5 + Math.max(-0.3, y) * 4.6, z * 55 * k - 14);
        }
        snow.computeVertexNormals();
      }
      g.add(mesh(snow, white));
      const post = new THREE.CylinderGeometry(5, 8, 108, 18);
      post.translate(0, 50, -27);
      g.add(mesh(post, gold));
      const knob = new THREE.TorusGeometry(9, 3, 10, 24);
      knob.rotateX(Math.PI / 2);
      knob.translate(0, 3, -27);
      g.add(mesh(knob, gold));
    }
    g.position.set(0, h.ry, 0);
    h.star = m;
  } else {
    const spray = (mt, x, y, z, ry, rx, k) => {
      const q = new THREE.Mesh(firCard(mt === FRESH ? h.id % 4 : h.id % 3), mt);
      q.position.set(x, y, z);
      q.rotation.set(rx, ry, 0, 'YXZ');
      q.scale.setScalar(k);
      q.receiveShadow = true;
      g.add(q);
    };
    if (h.type === 'firm') {
      spray(SPRIG, -9, -8, -26, -0.75, 0.1, 0.42);
      spray(SPRIG, 9, -8, -26, 0.75, 0.1, 0.42);
    }
    if (h.type === 'thin')
      for (const w of [-0.55, 0.55]) {
        spray(FRESH, w * 4, 9, -62, w * 0.22, 0.16, 0.8);
        g.children[g.children.length - 1].rotation.z = w;
      }
    if (list.length) g.add(mesh(merge(list)));
    if (KIT) {
      const q = real(
        KIT,
        h.type === 'firm' || h.type === 'dead' ? sz : 1,
        h.type === 'present' ? vary - 0.5 : (vary - 0.5) * 0.3,
        flip,
      );
      if (h.type === 'flower') q.rotation.x = 0.45;
      g.add(q);
    }
    at(g, h.rth, r, h.ry);
  }
  h.o = g;
  scene.add(g);
}

/* Fairy lights wind up along the way that goes. */
const BULB = new THREE.LatheGeometry(
    [
      [0, -8.2],
      [0.55, -7.5],
      [1.5, -5.6],
      [2.55, -3.2],
      [2.95, -1],
      [2.75, 1],
      [2, 2.9],
      [1.7, 3.6],
    ].map((p) => new THREE.Vector2(...p)),
    12,
  ),
  CUP = new THREE.LatheGeometry(
    [
      [1.75, -2.2],
      [2.05, -2],
      [1.95, 0.6],
      [1.6, 1.2],
      [1.5, 3.2],
      [0, 3.6],
    ].map((p) => new THREE.Vector2(...p)),
    9,
  );

const COLOURS = ['#ff1e10', '#ffa414', '#12b545', '#1f5cff', '#ff6a12'];

/* Coloured glass with a hot filament inside: deep colour at the edge, glowing middle, a small window-light glint. */
function glass() {
  const m = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color('#ffffff') } },
    vertexShader: `varying vec3 vN,vP,vC;varying float vY;uniform vec3 tint;void main(){vec4 p=vec4(position,1.);vec3 n=normal;vC=tint;
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vC*=instanceColor;
    #endif
    vY=position.y;vN=normalize(normalMatrix*n);vec4 e=modelViewMatrix*p;vP=e.xyz;gl_Position=projectionMatrix*e;}`,
    fragmentShader: `varying vec3 vN,vP,vC;varying float vY;void main(){vec3 n=normalize(vN),v=normalize(-vP);float f=abs(dot(n,v)),on=max(vC.r,max(vC.g,vC.b)),body=smoothstep(-8.,-3.,vY)*(1.-smoothstep(1.5,3.4,vY));
    vec3 c=vC*(.16+.95*pow(f,1.6));float hot=pow(f,5.)*body;c+=(vC*1.5+vec3(1.,.72,.42)*on*1.1)*hot*smoothstep(.12,.6,on);
    c+=vec3(1.,.95,.86)*(pow(max(dot(n,normalize(v+vec3(-.7,.9,.2))),0.),70.)*.55+pow(1.-f,3.)*.05);gl_FragColor=vec4(c,1.);}`,
  });
  m.color = m.uniforms.tint.value;
  return m;
}

function paintWire() {
  return new THREE.MeshLambertMaterial({ color: '#123b2a' });
}

const glow = GLOW;

let lights;

{
  let last = PATH[0].th;
  const pts = PATH.slice(0, -3).map((p) => {
      last += wrap(p.rth - last);
      return V(last, p.ry - 26, 0);
    }),
    cu = new THREE.CatmullRomCurve3(pts),
    n = 300,
    L = [],
    P = [],
    C = [],
    pal = COLOURS;
  for (let i = 0; i <= n; i++) {
    const q = cu.getPointAt(i / n),
      r = surf(q.y) - 18 + Math.sin(i * 1.3) * 3,
      y = q.y + 7 - Math.abs(Math.sin(i * 0.21)) * 17,
      v = V(Math.sin(q.x) * r + OX(q.y), y, Math.cos(q.x) * r);
    L.push(v);
    if (i % 3 === 0) {
      P.push(v.x, v.y - 7, v.z);
      const c = new THREE.Color(pal[(i / 3) % 5]);
      C.push(c.r, c.g, c.b);
    }
  }
  // two thin strands twisted together
  for (const s of [0, Math.PI])
    scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            L.flatMap((v, i) => {
              const w = L[Math.min(i + 1, L.length - 1)];
              return [0, 0.5].map((k, j) => {
                const a = (i * 2 + j) * 1.35 + s,
                  p = v.clone().lerp(w, k),
                  o = Math.atan2(p.x, p.z);
                return p.add(
                  V(Math.cos(a) * Math.sin(o) * 0.8, Math.sin(a) * 0.8, Math.cos(a) * Math.cos(o) * 0.8),
                );
              });
            }),
          ),
          620,
          0.62,
          3,
        ),
        new THREE.MeshLambertMaterial({ color: '#123a22' }),
      ),
    );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  lights = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 34,
      opacity: 0.5,
      map: glow,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  lights.base = C;
  scene.add(lights);
  // bulbs close to a wired branch blink with it
  lights.src = [];
  for (let i = 0; i < P.length; i += 3) {
    const q = { th: Math.atan2(P[i] - OX(P[i + 1]), P[i + 2]), y: P[i + 1] };
    lights.src.push(
      WIRES.filter((h) => PATH.includes(h) && span(h, q) < 120).sort((a, b) => span(a, q) - span(b, q))[0] ||
        null,
    );
  }
}

for (const h of WIRES) {
  const pal = COLOURS,
    L = [];
  h.bulbs = [];
  for (let i = 0; i <= 30; i++) {
    const a = (i / 30) * TAU * 3;
    L.push(V(Math.cos(a) * 13, -9 + Math.sin(a) * 12, -46 + i * 1.75));
  }
  h.coil = new THREE.Group();
  h.coil.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 60, 0.95, 5), paintWire()));
  [
    [-15, -14, -34],
    [17, -12, -16],
    [-17, -13, 2],
    [15, -15, 8],
  ].forEach(([x, y, z], i) => {
    const c = pal[(i + h.id) % 5],
      b = mesh(BULB, glass(), false),
      cu = mesh(CUP, new THREE.MeshLambertMaterial({ color: '#123a22' }), false),
      q = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glow,
          color: c,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
    b.position.set(x, y, z);
    b.rotation.z = x > 0 ? 0.35 : -0.35;
    b.scale.setScalar(1.25);
    cu.position.set(0, 4.4, 0);
    b.add(cu);
    q.position.set(x, y - 2, z);
    q.scale.set(46, 46, 1);
    h.coil.add(b, q);
    h.bulbs.push([b, q, new THREE.Color(c)]);
  });
  h.o.add(h.coil);
}

const spire = mesh(merge([rod(V(0, 0, 0), V(0, 150, 0), 12, 9, '#5c3420', 10)]));

spire.position.set(OX(topY + 60), topY - 12, 0);

spire.rotation.z = -0.62;

scene.add(spire);

{
  const p = lights.geometry.attributes.position,
    n = p.count,
    o = new THREE.Object3D(),
    B = new THREE.InstancedMesh(BULB, glass(), n),
    C = new THREE.InstancedMesh(CUP, new THREE.MeshLambertMaterial({ color: '#123a22' }), n),
    c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const th = Math.atan2(p.getX(i) - OX(p.getY(i)), p.getZ(i));
    o.position.set(p.getX(i), p.getY(i), p.getZ(i));
    o.rotation.set(rr(-0.5, 0.15), th, rr(-0.6, 0.6), 'YXZ');
    o.scale.setScalar(1.12);
    o.updateMatrix();
    B.setMatrixAt(i, o.matrix);
    B.setColorAt(i, c.setRGB(1, 1, 1));
    o.translateY(4.9);
    o.updateMatrix();
    C.setMatrixAt(i, o.matrix);
  }
  B.frustumCulled = C.frustumCulled = false;
  scene.add(B, C);
  lights.bulbs = B;
  // fir cones hanging among the needles
  const { g, m } = blender('pinecone'),
    N = 110,
    P = new THREE.InstancedMesh(g, m, N);
  for (let i = 0; i < N; i++) {
    const t = tiers[i % 6],
      y = lerp(t.yb + 10, t.yt - 20, rnd()),
      th = rnd() * TAU,
      ok = holds.every((h) => h.t < 0 || span(h, { th, y }) > 48);
    at(o, th, rad(t, y) + 6, y);
    o.rotation.set(rr(-0.2, 0.2), th, rr(-0.25, 0.25));
    o.scale.setScalar(ok ? rr(0.75, 1.1) : 0.001);
    o.updateMatrix();
    P.setMatrixAt(i, o.matrix);
  }
  P.frustumCulled = false;
  scene.add(P);
}

const starGlow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glow,
    color: '#c98a3a',
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
);

starGlow.scale.set(820, 820, 1);

starGlow.position.set(OX(topY), topY + 103, -27);

scene.add(starGlow);
