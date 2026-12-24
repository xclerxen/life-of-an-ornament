/* The 3D scene, and helpers for building shapes and materials. */
/* ---------- 3D building blocks ---------- */
let ren = null;

try {
  ren = new THREE.WebGLRenderer({ canvas: cv, antialias: coarse, powerPreference: 'high-performance' });
} catch (e) {}

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  UP = V(0, 1, 0);

const scene = new THREE.Scene();

scene.background = new THREE.Color('#2f0a15');

scene.fog = new THREE.Fog('#3d0e1b', 900, 3600);

const camera = new THREE.PerspectiveCamera(50, 1, 5, 6000);

// Pieces are [geometry, colour]; merge() bakes many pieces into one mesh with vertex colours.
function rod(a, b, r1, r2, c, n = 12) {
  const d = b.clone().sub(a),
    g = new THREE.CylinderGeometry(r2, r1, d.length(), n);
  g.applyMatrix4(
    new THREE.Matrix4().makeRotationFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()),
    ),
  );
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return [g, c];
}

function blob(p, x, y, z, c, n = 14) {
  const g = new THREE.SphereGeometry(1, n, Math.max(5, n - 3));
  g.scale(x, y, z);
  g.translate(p.x, p.y, p.z);
  return [g, c];
}

function box(p, x, y, z, c) {
  const g = new THREE.BoxGeometry(x, y, z);
  g.translate(p.x, p.y, p.z);
  return [g, c];
}

function merge(list) {
  const P = [],
    N = [],
    C = [];
  for (const [g0, c] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    if (g.attributes.color) C.push(...g.attributes.color.array);
    else {
      const k = new THREE.Color(c);
      for (let i = g.attributes.position.count; i--;) C.push(k.r, k.g, k.b);
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return o;
}

// a fir frond along +z: rows of needles either side of a stem
function frond(len, nl, n, dark, light, droop = 0.12) {
  const P = [],
    N = [],
    C = [],
    a = new THREE.Color(dark),
    b = new THREE.Color(light),
    k = new THREE.Color();
  const put = (x, y, z, s, t) => {
    P.push(x, y, z);
    N.push(s * 0.35, 0.8, 0.48);
    k.copy(a).lerp(b, t);
    C.push(k.r, k.g, k.b);
  };
  for (let i = 0; i < n; i++) {
    const t = i / n,
      z = t * len,
      y = -droop * len * t * t,
      l = nl * (1 - 0.55 * t);
    for (const s of [-1, 1, 0]) {
      const tx = s * l,
        ty = y + (s ? -l * 0.12 : l * 0.42),
        tz = z + l * (s ? 0.75 : 0.95);
      put(-1.6 * (s ? 0 : 1), y, z - 1.8, s, t * 0.5);
      put(1.6 * (s ? 0 : 1), y, z + 2.4, s, t * 0.5);
      put(tx, ty, tz, s, 0.45 + t * 0.55);
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return o;
}

const tilt = (g, x, y, z, ry = 0, rx = 0) => {
  g.rotateX(rx);
  g.rotateY(ry);
  g.translate(x, y, z);
  return g;
};

const leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  matte = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.82 }),
  shiny = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.2,
    metalness: 0.25,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  }),
  gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.85 }),
  satin = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.48,
    clearcoat: 0.45,
    clearcoatRoughness: 0.3,
  });

// what shiny things reflect: a dim red room with lamps, windows and a fire
if (ren) {
  const e = new THREE.Scene(),
    b = (x, y, z, w, h, d, c, k) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(c).convertSRGBToLinear().multiplyScalar(k),
          side: THREE.DoubleSide,
        }),
      );
      m.position.set(x, y, z);
      e.add(m);
    };
  b(0, 0, 0, 20, 20, 20, '#4b1626', 0.55);
  b(0, 9, 0, 9, 0.2, 9, '#ffd9a0', 3.2);
  for (const [x, z] of [
    [9.6, 3],
    [-9.6, -3],
    [3, 9.6],
    [-3, -9.6],
  ])
    b(x, 2, z, Math.abs(x) > 9 ? 0.2 : 4, 6, Math.abs(z) > 9 ? 0.2 : 4, '#86aef0', 2.6);
  b(5, -6, -9.5, 4, 3, 0.2, '#ff8a35', 7);
  b(-9.5, -5, 6, 0.2, 3, 4, '#ff8a35', 5);
  for (let i = 0; i < 16; i++)
    b(
      Math.cos(i) * 8,
      Math.sin(i * 2.3) * 6,
      Math.sin(i) * 8,
      0.4,
      0.4,
      0.4,
      ['#ffd35c', '#ff7a5c', '#7fe0c0'][i % 3],
      14,
    );
  const p = new THREE.PMREMGenerator(ren);
  scene.environment = p.fromScene(e, 0.02).texture;
  p.dispose();
}

function mesh(g, m = matte, sh = true) {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = sh;
  return o;
}

/* Parts modelled in Blender. Each has a light mesh (parts.js) and pictures holding its colour, shading and carved detail. */
const unb = (t, T) => {
    const b = atob(t),
      u = new Uint8Array(b.length);
    for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
    return new T(u.buffer);
  },
  ldr = new THREE.TextureLoader(),
  MADE = {};

const FEEL = {
  solid: [0.86, 0],
  rotten: [0.92, 0],
  present: [0.42, 0.05],
  bell: [0.24, 0.85],
  flower: [0.62, 0],
  cane: [0.2, 0],
  bauble: [0.13, 0.42],
  star: [0.3, 0.55],
  pinecone: [0.7, 0],
  window: [0.7, 0],
  frame: [0.45, 0.25],
  fireplace: [0.86, 0],
};

function blender(k) {
  if (MADE[k]) return MADE[k];
  const m = PARTS[k],
    g = new THREE.BufferGeometry(),
    f = (t, T, q) => {
      const a = unb(t, T),
        o = new Float32Array(a.length);
      for (let i = 0; i < o.length; i++) o[i] = a[i] / q;
      return o;
    };
  g.setAttribute(
    'position',
    new THREE.BufferAttribute(
      m.q ? Float32Array.from(unb(m.p, Int16Array), (q) => q * m.q) : unb(m.p, Float32Array),
      3,
    ),
  );
  g.setAttribute('normal', new THREE.BufferAttribute(f(m.n, Int8Array, 127), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(f(m.u, Uint16Array, 65535), 2));
  g.setIndex(new THREE.BufferAttribute(m.I ? unb(m.I, Uint32Array) : unb(m.i, Uint16Array), 1));
  const pic = (n) => {
      const t = ldr.load('assets/' + n + '.webp');
      t.anisotropy = 4;
      return t;
    },
    [ro, me] = FEEL[k.replace(/\d/, '')],
    mt = new THREE.MeshStandardMaterial({ map: pic(k), roughness: ro, metalness: me });
  if (m.b) {
    mt.normalMap = pic(k + '_n');
    mt.normalScale.set(1.1, 1.1);
  }
  if (k !== 'star' && k !== 'pinecone') {
    mt.emissiveMap = mt.map;
    mt.emissive.set('#ffe9c8');
    mt.emissiveIntensity = /solid|rotten/.test(k) ? 0.3 : 0.12;
  }
  if (k === 'pinecone') {
    mt.emissiveMap = mt.map;
    mt.emissive.set('#ffd9a8');
    mt.emissiveIntensity = 0.5;
  }
  return (MADE[k] = { g, m: mt });
}

const real = (k, sc = 1, yaw = 0, flip = false) => {
  const { g, m } = blender(k),
    o = mesh(g, m);
  o.userData.solid = true;
  o.scale.set(flip ? -sc : sc, sc, sc);
  o.rotation.y = yaw;
  return o;
};

const bendG = (g) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + OX(p.getY(i)));
  return g;
};

const at = (o, th, r, y) => {
  o.position.set(Math.sin(th) * r + OX(y), y, Math.cos(th) * r);
  o.rotation.y = th;
};

function tex(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

const GLOW = tex(64, 64, (g) => {
  const q = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  q.addColorStop(0, '#fff');
  q.addColorStop(0.2, '#ffffffaa');
  q.addColorStop(0.5, '#ffffff2a');
  q.addColorStop(1, '#fff0');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
});

// a small sharp light: hard bright centre, thin halo
const SPARK = tex(64, 64, (g) => {
  const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, '#fff');
  q.addColorStop(0.17, '#fff');
  q.addColorStop(0.23, '#ffffff70');
  q.addColorStop(0.45, '#ffffff1c');
  q.addColorStop(1, '#fff0');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
});

/* ---------- the room ---------- */
const ROOM = 2600,
  TALL = 3500,
  FIRE = [],
  WALLS = [],
  WDECO = [],
  GIFTS = [];
