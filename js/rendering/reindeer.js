/* Draws and poses the reindeer. */
/* ---------- the reindeer ---------- */
const deer = new THREE.Group();

scene.add(deer);

/* Every part was modelled in Blender (reindeer.js) with soft shading baked into its colours, so it is cheap to draw. */
const unpack = (t, T) => {
  const b = atob(t),
    u = new Uint8Array(b.length);
  for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
  return new T(u.buffer);
};

function model(k) {
  const m = REINDEER[k],
    g = new THREE.BufferGeometry(),
    f = (a, q) => {
      const o = new Float32Array(a.length);
      for (let i = 0; i < o.length; i++) o[i] = a[i] / q;
      return o;
    };
  g.setAttribute('position', new THREE.BufferAttribute(unpack(m.p, Float32Array), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(f(unpack(m.n, Int8Array), 127), 3));
  g.setAttribute('color', new THREE.BufferAttribute(f(unpack(m.c, Uint8Array), 255), 3));
  g.setAttribute('fz', new THREE.BufferAttribute(f(unpack(m.f, Uint8Array), 255), 1));
  const rp = g.attributes.position.clone();
  if (/thigh|shin|neck/.test(k)) for (let i = 0; i < rp.count; i++) rp.setY(i, rp.getY(i) * 22);
  g.setAttribute('rp', rp);
  g.setIndex(new THREE.BufferAttribute(unpack(m.i, Uint16Array), 1));
  return g;
}

// Short, soft fur: the coat is streaked with fine strands, and a few thin see-through layers above it give a fuzzy edge.
// rp is each point's place on the resting body, so the strands stay put when he stretches.
const FURFN = `varying vec3 vRp;varying float vFz;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float coat(vec3 p){p.y+=p.x*.35;return n3(p*vec3(1.1,2.4,2.7))*.55+n3(p*vec3(2.2,5.,5.6)+7.)*.45;}`;

const furry = (m, h) => {
  m.onBeforeCompile = (q) => {
    q.vertexShader =
      'attribute float fz;attribute vec3 rp;varying vec3 vRp;varying float vFz;\n' +
      q.vertexShader
        .replace(
          '#include <project_vertex>',
          h
            ? `vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);mvPosition.xyz+=normalize(transformedNormal)*${(h * 1.0).toFixed(3)}*fz+vec3(0.,-${(h * h * 0.35).toFixed(3)},0.)*fz;gl_Position=projectionMatrix*mvPosition;`
            : '#include <project_vertex>',
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp=rp;vFz=fz;');
    q.fragmentShader =
      FURFN +
      String.fromCharCode(10) +
      q.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
    float far=clamp(length(fwidth(vRp))*1.1-.35,0.,1.),st=mix(coat(vRp),.5,far);${h ? `if(vFz<.5||st<${(0.36 + h * 0.34).toFixed(3)}||far>.95)discard;diffuseColor.a=1.;diffuseColor.rgb*=${(0.9 + h * 0.22).toFixed(3)};` : 'diffuseColor.rgb*=mix(1.,.74+st*.5,vFz);'}`,
        )
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(roughness,.92,vFz);`);
  };
  m.customProgramCacheKey = () => 'fur' + h;
  return m;
};

const toy = furry(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }), 0),
  SHELLS = [0.25, 0.5, 0.75, 1].map((h) =>
    furry(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), h),
  ),
  GEO = {};

for (const k in REINDEER) GEO[k] = model(k);

const boned = new THREE.MeshStandardMaterial({
  color: '#6fb8e8',
  emissive: '#2f9be6',
  emissiveIntensity: 0.75,
});

const FUZZ = [];

function part(k) {
  const o = mesh(GEO[k], toy);
  o.frustumCulled = false;
  deer.add(o);
  if (k !== 'scarf' && k !== 'tail' && !coarse)
    for (const m of SHELLS) {
      const q = new THREE.Mesh(o.geometry, m);
      q.receiveShadow = true;
      q.frustumCulled = false;
      o.add(q);
      FUZZ.push(q);
    }
  return o;
}

// A leg is one smooth tube from hip to hoof, bent along a curve, so there are no joints to come apart.
const LR = 14,
  LK = 16,
  LPROF = [
    [0, 8.6],
    [0.18, 8.8],
    [0.36, 7.4],
    [0.55, 5.6],
    [0.72, 4.5],
    [0.88, 4.1],
    [1, 4.3],
  ],
  lprof = (t) => {
    let i = 0;
    while (i < LPROF.length - 2 && t > LPROF[i + 1][0]) i++;
    const [a, b] = LPROF[i],
      [c, e] = LPROF[i + 1];
    return lerp(b, e, smooth(clamp((t - a) / (c - a), 0, 1)));
  };

function legPart() {
  const n = (LR + 1) * LK,
    g = new THREE.BufferGeometry(),
    A = (k) => new Float32Array(n * k),
    C = A(3),
    Q = A(3),
    Z = A(1).fill(1),
    I = [],
    fur = new THREE.Color('#a9693a'),
    cr = new THREE.Color('#dcb07c'),
    k = new THREE.Color();
  for (let i = 0; i <= LR; i++)
    for (let j = 0; j < LK; j++) {
      const t = i / LR,
        a = (j / LK) * TAU,
        v = i * LK + j;
      k.copy(fur).lerp(cr, smooth(clamp((t - 0.6) / 0.32, 0, 1)));
      C.set([k.r, k.g, k.b], v * 3);
      Q.set([Math.cos(a) * 6, -t * 34, Math.sin(a) * 6], v * 3);
      if (i < LR) {
        const b = i * LK + ((j + 1) % LK);
        I.push(v, b, v + LK, b, b + LK, v + LK);
      }
    }
  g.setAttribute('position', new THREE.BufferAttribute(A(3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(A(3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('rp', new THREE.BufferAttribute(Q, 3));
  g.setAttribute('fz', new THREE.BufferAttribute(Z, 1));
  g.setIndex(I);
  const o = mesh(g, toy);
  o.frustumCulled = false;
  deer.add(o);
  if (!coarse)
    for (const m of SHELLS) {
      const q = new THREE.Mesh(g, m);
      q.receiveShadow = true;
      q.frustumCulled = false;
      o.add(q);
      FUZZ.push(q);
    }
  return o;
}

const LP = V(0, 0, 0),
  LT = V(0, 0, 0),
  LX = V(0, 0, 0),
  LZ = V(0, 0, 0);

function limb(o, a, m, b, k = 1, ahead = false) {
  const p = o.geometry.attributes.position,
    n = o.geometry.attributes.normal,
    q = V(2 * m.x - (a.x + b.x) / 2, 2 * m.y - (a.y + b.y) / 2, 2 * m.z - (a.z + b.z) / 2);
  for (let i = 0; i <= LR; i++) {
    const t = i / LR,
      u = 1 - t,
      R = lprof(t) * k;
    LP.set(
      u * u * a.x + 2 * u * t * q.x + t * t * b.x,
      u * u * a.y + 2 * u * t * q.y + t * t * b.y,
      u * u * a.z + 2 * u * t * q.z + t * t * b.z,
    );
    LT.set(
      u * (q.x - a.x) + t * (b.x - q.x),
      u * (q.y - a.y) + t * (b.y - q.y),
      u * (q.z - a.z) + t * (b.z - q.z),
    ).normalize();
    if (ahead) LZ.set(1, 0, 0).addScaledVector(LT, -LT.x);
    else LZ.set(0, 0, 1).addScaledVector(LT, -LT.z);
    if (LZ.lengthSq() < 0.02) LZ.set(1, 0, 0).addScaledVector(LT, -LT.x);
    LZ.normalize();
    LX.crossVectors(LZ, LT);
    for (let j = 0; j < LK; j++) {
      const c = Math.cos((j / LK) * TAU),
        e = Math.sin((j / LK) * TAU),
        x = LX.x * c + LZ.x * e,
        y = LX.y * c + LZ.y * e,
        z = LX.z * c + LZ.z * e,
        v = i * LK + j;
      p.setXYZ(v, LP.x + x * R, LP.y + y * R, LP.z + z * R);
      n.setXYZ(v, x, y, z);
    }
  }
  p.needsUpdate = n.needsUpdate = true;
}

const D = {
    body: part('torso'),
    legs: [0, 1, 2, 3].map(() => ({ a: legPart(), b: new THREE.Object3D(), h: part('hoof') })),
    paws: [0, 1].map(() => part('hoof1')),
    neck: part('neck'),
    scarf: part('scarf'),
    end: part('tail'),
    end2: part('tail'),
  },
  head = part('head');

const REST = GEO.torso.attributes.position.array.slice(),
  SPAN = 35;

// the torso stretches between hip and shoulder, thinning as it goes, while both ends keep their shape
function stretch(L) {
  if (Math.abs(L - (stretch.L || 0)) < 0.05) return;
  stretch.L = L;
  const p = GEO.torso.attributes.position,
    k = L / SPAN,
    thin = clamp(Math.pow(1 / k, 0.42), 0.62, 1.12);
  for (let i = 0; i < REST.length; i += 3) {
    const x = REST[i],
      t = clamp(x / SPAN, 0, 1),
      w = 1 + (thin - 1) * Math.sin(t * Math.PI);
    p.array[i] = x < 0 ? x : x > SPAN ? x - SPAN + L : t * L;
    p.array[i + 1] = REST[i + 1] * w;
    p.array[i + 2] = REST[i + 2] * w;
  }
  p.needsUpdate = true;
}

const AX = V(0, 0, 0),
  AY = V(0, 0, 0),
  AZ = V(0, 0, 0),
  BASIS = new THREE.Matrix4();

const TMP = V(0, 0, 0);

function bone(o, a, b, r, r2 = r) {
  TMP.copy(b).sub(a);
  const l = TMP.length() || 1;
  o.position.copy(a).addScaledVector(TMP, 0.5);
  o.quaternion.setFromUnitVectors(UP, TMP.divideScalar(l));
  o.scale.set(r, l, r2);
}

const put = (o, p, x, y, z) => {
  o.position.copy(p);
  o.scale.set(x, y, z);
  o.quaternion.identity();
};

/* Where each hoof really meets what he is standing on: a ray is dropped onto the wood, glass or paper under each one, once per branch, and remembered. */
const FEET = new THREE.Raycaster(),
  FOOTED = {},
  HOOF = (i, type, ground) => {
    const fr = i < 2,
      s = i % 2 ? -1 : 1;
    return [
      (fr ? 1 : -1) *
        (ground
          ? (fr ? 15 : 17) + (i % 2) * 3
          : type === 'ball'
            ? 6.5 + (i % 2) * 3.5
            : (fr ? 8 : 9) + (i % 2) * 4),
      s * (ground ? 8.5 : type === 'ball' ? 5.5 : 6) + (ground ? 6 : 2),
    ];
  };

function footing(h, d) {
  const key = h.id + (d > 0 ? 'r' : 'l');
  if (FOOTED[key]) return FOOTED[key];
  const out = [0, 0, 0, 0];
  if (h.o && !['floor', 'star', 'thin', 'candy'].includes(h.type)) {
    const src = h.swing ? h.swing.children[0] : h.o.children.filter((q) => q.isMesh && q.userData.solid)[0];
    if (src) {
      src.updateMatrix();
      const m = new THREE.Mesh(src.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
        k = h.swing ? 1 : h.k || 1;
      m.matrixAutoUpdate = false;
      m.matrixWorld.copy(src.matrix);
      if (h.swing) m.matrixWorld.elements[13] += LEN;
      m.matrixWorld.premultiply(new THREE.Matrix4().makeScale(k, k, k));
      for (let i = 0; i < 4; i++) {
        const [x, z] = HOOF(i, h.type, false);
        let y = -9;
        for (const g of [0, 3, -3]) {
          FEET.set(V(d * x + g, 30, z), V(0, -1, 0));
          const q = FEET.intersectObject(m)[0];
          if (q) y = Math.max(y, q.point.y - (g ? 1 : 0));
        }
        out[i] = clamp(y, -9, 6);
      }
    }
  }
  if (h.type === 'thin') out.fill(-11.6);
  return (FOOTED[key] = out);
}

/* Where his front hooves rest when you look down at them: the real top of whatever he stands on, as near to you as it is still level. */
const PERCH = {};

function perch(h) {
  if (PERCH[h.id]) return PERCH[h.id];
  const out = { x: 10, z: 15, y: [0, 0] };
  if (h.type === 'thin') out.y = [-10, -10];
  else if (h.o && !['floor', 'star'].includes(h.type)) {
    const src = h.swing ? h.swing.children[0] : h.o.children.filter((q) => q.isMesh && q.userData.solid)[0];
    if (src) {
      out.x = { ball: 8, candy: 7, bell: 8 }[h.type] || 10;
      src.updateMatrix();
      const m = new THREE.Mesh(src.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
        k = h.swing ? 1 : h.k || 1;
      m.matrixAutoUpdate = false;
      m.matrixWorld.copy(src.matrix);
      if (h.swing) m.matrixWorld.elements[13] += LEN;
      m.matrixWorld.premultiply(new THREE.Matrix4().makeScale(k, k, k));
      const top = (x, z) => {
          let y = -99;
          for (const [a, b] of [
            [0, 0],
            [2.5, -6],
            [-2.5, -6],
            [0, -12],
          ]) {
            FEET.set(V(x + a, 44, z + b), V(0, -1, 0));
            const q = FEET.intersectObject(m)[0];
            if (q) y = Math.max(y, q.point.y);
          }
          return y;
        },
        L = [];
      for (let z = 26; z >= -40; z -= 3) {
        const a = top(-out.x, z),
          b = top(out.x, z);
        if (a > -60 && b > -60) L.push([z, a, b]);
      }
      if (L.length) {
        const hi = Math.max(...L.map((q) => Math.min(q[1], q[2]))),
          g = L.find((q) => Math.min(q[1], q[2]) > hi - 5);
        out.z = g[0];
        out.y = [g[1], g[2]];
      }
    }
  }
  return (PERCH[h.id] = out);
}

function poseDeer(t) {
  const air = G.mode === 'air' || G.mode === 'fall',
    d = G.dir,
    r = deerR(),
    fl = aloft();
  // turned back from a rotten branch: he glides home instead of blinking there
  const back = G.mode === 'hold' ? Math.exp(-9 * G.thud) : 0;
  if (back < 0.01) G.offT = G.offY = G.offR = 0;
  const ht = clamp(t - (poseDeer.t || t), 0, 0.05);
  poseDeer.t = t;
  const hop = (poseDeer.h =
    G.mode === 'step'
      ? Math.sin(clamp((G.p - 0.26) / 0.74, 0, 1) * Math.PI)
      : (poseDeer.h || 0) * Math.exp(-11 * ht));
  const th0 = G.th + G.offT * back,
    y0 = G.y + G.offY * back + hop * 15;
  at(deer, th0, r + hop * 5, y0);
  if (G.mode === 'zap' && !calm) {
    deer.position.x += (Math.random() - 0.5) * 7;
    deer.position.y += (Math.random() - 0.5) * 7;
  }
  const crouch =
    G.mode === 'step'
      ? 11 * smooth(clamp(G.p / 0.2, 0, 1)) * (1 - smooth(clamp((G.p - 0.22) / 0.14, 0, 1)))
      : 0;
  const give =
      G.mode === 'hold' && G.thud < 1.2
        ? Math.exp(-6 * G.thud) * Math.cos(G.thud * 17) * Math.min(1, G.thud * 22) * 15 * G.thump
        : 0,
    squat = (drag && drag.leap && G.mode === 'hold' ? drag.pow * 12 : 0) + give + crouch,
    nerv = G.grip < 35 && !calm && !air ? Math.sin(t * 50) * (1 - G.grip / 35) * 2.4 * (1 - fl) : 0;
  const bob = G.walking ? Math.sin((G.steps || 0) * GAIT * 2 * TAU) * 1.3 : 0;
  const on =
      G.mode === 'hold'
        ? 1 - Math.exp(-14 * G.thud)
        : G.mode === 'step'
          ? 1 - smooth(clamp(G.p / 0.3, 0, 1))
          : 0,
    ft = on > 0.01 ? footing(G.mode === 'step' ? G.from : G.hold, d).map((v) => v * on) : [0, 0, 0, 0],
    fy = (ft[0] + ft[1]) / 2,
    hy = (ft[2] + ft[3]) / 2;
  const S = V(d * 17 + nerv, 41 - squat + bob + fy, 8),
    H = V(-d * 17 + nerv, 37 - squat * 0.8 - bob * 0.6 + hy, 8);
  AX.copy(S).sub(H);
  const len = AX.length() || 1;
  stretch(34.23);
  AX.divideScalar(len);
  AZ.set(0, 0, d);
  AY.crossVectors(AZ, AX).normalize();
  AZ.crossVectors(AX, AY);
  D.body.quaternion.setFromRotationMatrix(BASIS.makeBasis(AX, AY, AZ));
  D.body.position.copy(H);
  const ground = G.mode === 'hold' && G.hold.type === 'floor',
    gait = G.walking ? 1 : 0,
    sway = calm ? 0 : Math.sin(t * 9) * fl;
  D.legs.forEach((L, i) => {
    const fr = i < 2,
      s = i % 2 ? -1 : 1,
      h = fr ? S : H,
      [sx, sy] = gait ? hoofstep(i % 3 ? 0 : 0.5) : [0, 0];
    // on the floor each hoof stands under its own shoulder or hip; on a branch all four gather in, like an ibex
    const [hx, hz] = HOOF(i, G.mode === 'hold' ? G.hold.type : '', ground),
      x = hx + sx;
    const top = V(h.x + (fr ? -d * 1 : d * 1), h.y - 3, h.z + s * 7.5),
      toe = V(d * x, 3.4 + sy * 9 + ft[i], hz);
    // in flight: one front leg reaches with the hoof folded under, the other tucks to the chest, and the back legs trail behind
    if (fl > 0) {
      const f = [
        [27, 21],
        [15, 13],
        [-41, 13],
        [-36, 5],
      ][i];
      toe.lerp(V(d * (f[0] + sway * (fr ? 1.2 : -1.6)), f[1] + sway * (i % 2 ? 1.5 : -1.5), s * 6.5 + 4), fl);
    }
    // a leg keeps its own length: too far and the hoof is drawn in, too near and the knee bends
    let c = toe.distanceTo(top);
    const full = 39;
    if (c > full) {
      toe
        .sub(top)
        .multiplyScalar(full / c)
        .add(top);
      c = full;
    }
    const ln = lerp(Math.max(35.5, Math.min(c, full)), 37.5, fl),
      bend = Math.sqrt(Math.max(0, 0.375 * c * (ln - c))),
      mid = top.clone().lerp(toe, 0.5),
      lx = (toe.x - top.x) / c,
      ly = (toe.y - top.y) / c,
      k = (fr ? 1 : -1) * d;
    // knees fold forward, hocks fold back, square to the line of the leg
    const sg = ly <= 0 ? k : -k,
      px = -ly * sg,
      py = lx * sg;
    mid.x += px * bend;
    mid.y += py * bend;
    limb(L.a, top, mid, toe.clone().add(V(0, 2.6, 0)));
    put(L.h, toe, d * 0.86, 1.02, 1.0);
    L.h.rotation.z = fl * d * (fr ? -1.1 : -0.75);
  });
  const N = V(S.x + d * 12, S.y + 23, S.z + 1),
    C = S.clone().add(V(d * 5, 7, 0));
  bone(D.neck, C, N, 1);
  const R0 = C.clone().lerp(N, 0.42);
  bone(D.scarf, R0.clone().add(V(-d * 0.5, -0.5, 0)), R0.clone().add(V(d * 0.4, 0.5, 0)), 1);
  D.scarf.scale.set(1, 1, 1);
  const T0 = R0.clone().add(V(-d * 8, 1, 5)),
    T1 = T0.clone().add(V(-d * 13, Math.sin(t * 4) * 2 - 1, 3)),
    T2 = T1.clone().add(V(-d * 13, Math.sin(t * 4 - 1.1) * 4 - 3 + 9 * fl, 1));
  bone(D.end, T1, T0, 1);
  bone(D.end2, T2, T1, 1);
  head.position.copy(N);
  head.rotation.set(
    0,
    d > 0 ? -0.3 : Math.PI + 0.3,
    0.16 +
      Math.sin(t * 1.3) * 0.05 -
      fl * 0.2 -
      (G.mode === 'lick'
        ? smooth(clamp((LICK - G.lickT) / 0.25, 0, 1)) * (0.85 + Math.sin(t * (calm ? 6 : 15)) * 0.17)
        : 0) -
      (G.mode === 'hold' && G.hold.swing ? G.hold.a * on * d * 0.75 : 0),
  );
  {
    const a = d * (fl * 0.42 + (calm ? 0 : Math.sin(t * 5) * 0.035 * fl)),
      c = 40,
      x = c * Math.sin(a),
      y = c - c * Math.cos(a);
    deer.rotation.z = a + (G.mode === 'hold' && G.hold.swing ? G.hold.a * on : 0);
    if (a) {
      deer.position.x += Math.cos(th0) * x;
      deer.position.z -= Math.sin(th0) * x;
      deer.position.y += y;
    }
  }
  const near = cam.k > 0.55 && cam.f < 0.25;
  if (near) {
    at(deer, G.th, r, G.y);
    deer.rotation.z = 0;
  }
  for (const o of deer.children) o.visible = !near;
  for (const o of D.paws) o.visible = near;
  // through his eyes: two slim forelegs reach ahead of him, and the split toes point the way he is looking
  if (near) {
    const o = cam.er + 104 - r,
      A = perch(G.mode === 'step' ? G.from : G.hold),
      B = G.mode === 'step' ? perch(G.to) : A,
      u = G.mode === 'step' ? smooth(clamp((G.p - 0.3) / 0.6, 0, 1)) : 0,
      air = smooth(clamp(fl * 1.4, 0, 1));
    for (let i = 0; i < 2; i++) {
      const L = D.legs[i],
        P = D.paws[i],
        s = i ? 1 : -1,
        k = 1.75,
        toe = V(
          s * (lerp(A.x, B.x, u) + 7 * fl),
          3.3 * k + lerp(A.y[i], B.y[i], u) * (1 - air) + 26 * fl,
          lerp(A.z, B.z, u) * (1 - air) + air * (-7 + Math.max(0, o - 122)),
        );
      if (G.walking) {
        const [a, b] = hoofstep(i * 0.5);
        toe.z -= Math.abs(d) * a * 0.8;
        toe.y += b * 13;
      }
      const top = V(s * 24 + nerv, -6 - squat, o + 34),
        end = toe.clone().add(V(0, 2.6 * k, 5.4 * k)),
        mid = top.clone().lerp(end, 0.6);
      mid.y += 7;
      mid.x -= s * 2;
      L.a.visible = P.visible = true;
      limb(L.a, top, mid, end, 1.12, true);
      put(P, toe, k, k, k);
      P.rotation.set(0.16 + fl * 0.35, 0, 0);
      P.rotateY(Math.PI / 2 - s * 0.13);
    }
    deer.rotation.z = 0;
  }
  const live = G.mode === 'zap' && Math.floor(t * 6) % 2 === 0 ? boned : toy;
  for (const o of deer.children) o.material = live;
  for (const o of FUZZ) o.visible = live === toy && cam.f < 0.05;
}
