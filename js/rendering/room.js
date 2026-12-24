/* The cabin: walls, windows, fireplaces, presents and lamps. */
/* Walls, windows and pictures are made in Blender: timber boards with carved grain, an oak window with velvet curtains and candles,
   and a snowy valley outside. Posts and rails break the boards into bays. */
const FLAMES = [],
  HEARTH = [];

let FLOORWOOD, CANDLE;

{
  for (let i = 0; i < 530; i++) rnd();
  const pic = (n, rx, ry) => {
    const t = ldr.load('assets/' + n + '.webp');
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rx) t.repeat.set(rx, ry);
    t.anisotropy = 8;
    return t;
  };
  const wood = (rx, ry, c, k = 0.9) =>
    new THREE.MeshStandardMaterial({
      map: pic('wall', rx, ry),
      normalMap: pic('wall_n', rx, ry),
      normalScale: new THREE.Vector2(k, k),
      roughness: 0.78,
      color: c,
      emissive: '#ff9d5c',
      emissiveMap: pic('wall', rx, ry),
      emissiveIntensity: 0.2,
    });
  const planks = wood(ROOM / 500, TALL / 1000, '#e6cdb8', 0.45),
    beam = wood(1, 1, '#b0917c', 0.7),
    view = new THREE.MeshBasicMaterial({ map: pic('view'), fog: false, color: '#c4cbd8' }),
    paint = new THREE.MeshLambertMaterial({
      map: pic('paint'),
      emissive: '#ffffff',
      emissiveMap: pic('paint'),
      emissiveIntensity: 0.22,
    });
  const F = tex(64, 128, (g) => {
    const q = g.createRadialGradient(32, 84, 2, 32, 76, 30);
    q.addColorStop(0, '#fffbe6');
    q.addColorStop(0.3, '#ffd071');
    q.addColorStop(0.62, '#ff8a2a99');
    q.addColorStop(1, '#ff6a1000');
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(32, 6);
    g.bezierCurveTo(48, 48, 56, 72, 50, 96);
    g.bezierCurveTo(46, 118, 18, 118, 14, 96);
    g.bezierCurveTo(8, 72, 18, 48, 32, 6);
    g.fill();
  });
  const fire = (CANDLE = new THREE.SpriteMaterial({
      map: F,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    })),
    halo2 = new THREE.SpriteMaterial({
      map: GLOW,
      color: '#a85a1e',
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
    cold = new THREE.MeshBasicMaterial({
      map: GLOW,
      color: '#2c4a78',
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    });
  // a hewn timber: the grain runs along it, taken from a single board of the wall picture
  const hewn = (x, y, z, w, h, d, turn = 0, seedv = 0) => {
    const g = new THREE.BoxGeometry(w, h, d),
      u = g.attributes.uv,
      p = g.attributes.position,
      n = g.attributes.normal,
      long = h >= w;
    for (let i = 0; i < u.count; i++) {
      const a = long ? p.getY(i) : p.getX(i),
        b =
          Math.abs(n.getX(i)) > 0.5 && long
            ? p.getZ(i)
            : Math.abs(n.getZ(i)) > 0.5
              ? long
                ? p.getX(i)
                : p.getY(i)
              : p.getZ(i),
        W2 = Math.abs(n.getZ(i)) > 0.5 ? (long ? w : h) : d;
      u.setXY(i, 0.5 + (b / W2) * 0.125 + seedv * 0, a / 1000 + seedv * 0.37);
    }
    g.rotateZ(turn);
    g.translate(x, y, z);
    return g;
  };
  const glue = (L) => {
    const o = new THREE.BufferGeometry(),
      Q = L.map((g) => g.toNonIndexed());
    for (const [k, c] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
    ]) {
      const A = new Float32Array(Q.reduce((q, g) => q + g.attributes[k].array.length, 0));
      let i = 0;
      for (const g of Q) {
        A.set(g.attributes[k].array, i);
        i += g.attributes[k].array.length;
      }
      o.setAttribute(k, new THREE.BufferAttribute(A, c));
    }
    return o;
  };
  FLOORWOOD = wood(5, 5, '#f0cda8', 0.5);
  {
    const up = wood(5, 5, '#d9b795', 0.5),
      bm = wood(1, 1, '#a3826a', 0.7);
    up.emissiveIntensity = 0.42;
    bm.emissiveIntensity = 0.3;
    const c = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), up);
    c.rotation.x = Math.PI / 2;
    c.position.y = TALL;
    scene.add(c);
    const L = [];
    for (let i = 0; i < 12; i++) {
      const g = hewn(0, 0, 0, ROOM * 2, 96, 84, 0, i * 0.31);
      g.translate(0, TALL - 50, -2310 + i * 420);
      L.push(g);
    }
    for (const x of [-1860, -620, 620, 1860]) {
      const g = hewn(0, 0, 0, ROOM * 2, 170, 150, 0, 0.4 + x / 900);
      g.rotateY(Math.PI / 2);
      g.translate(x, TALL - 165, 0);
      L.push(g);
    }
    for (const x of [-1860, -620, 620, 1860])
      for (const sg of [-1, 1]) {
        const g = hewn(0, 0, 0, 560, 92, 92, 0, 0.2 + x / 800 + sg);
        g.rotateZ(0.72);
        g.rotateY(sg > 0 ? Math.PI / 2 : -Math.PI / 2);
        g.translate(x, TALL - 410, sg * (ROOM - 210));
        L.push(g);
      }
    scene.add(mesh(glue(L), bm, false));
    const P = [],
      C = [],
      W3 = [],
      col = ['#ffc46a', '#ffc46a', '#ff5a4a', '#ffc46a', '#5ac88a', '#ffc46a', '#6a9aff'].map(
        (q) => new THREE.Color(q),
      );
    let n = 0;
    for (let i = 0; i < 11; i++)
      for (const [x0, x1] of [
        [-2580, -1860],
        [-1860, -620],
        [-620, 620],
        [620, 1860],
        [1860, 2580],
      ]) {
        const z0 = -2310 + i * 420,
          z1 = z0 + 420,
          m = Math.round((x1 - x0) / 62);
        let o = null;
        for (let k = 0; k <= m; k++) {
          const t = k / m,
            x = lerp(x0, x1, t),
            z = lerp(i % 2 ? z0 : z1, i % 2 ? z1 : z0, t),
            y = TALL - 105 - Math.sin(t * Math.PI) * (x1 - x0) * 0.14;
          P.push(x, y - 8, z);
          const q = col[n++ % 7];
          C.push(q.r, q.g, q.b);
          if (o) W3.push(...o, x, y, z);
          o = [x, y, z];
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const pt = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: 74,
        map: SPARK,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const l = new THREE.BufferGeometry();
    l.setAttribute('position', new THREE.Float32BufferAttribute(W3, 3));
    const ln = new THREE.LineSegments(l, new THREE.LineBasicMaterial({ color: '#12100c' }));
    scene.add(pt, ln);
    WDECO.push(pt, ln);
  }
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Group();
    w.rotation.y = (i * Math.PI) / 2;
    WALLS.push([w, (i * Math.PI) / 2]);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(ROOM * 2, TALL), planks);
    p.position.set(0, TALL / 2, -ROOM);
    w.add(p);
    const T = [],
      z = -ROOM + 34;
    for (const x of [-2540, -1790, -985, 985, 1790, 2540])
      T.push(
        hewn(
          x,
          TALL / 2,
          z + (Math.abs(x) > 2000 ? 14 : 0),
          130,
          TALL,
          Math.abs(x) > 2000 ? 96 : 68,
          0,
          x / 900 + i,
        ),
      );
    T.push(hewn(0, TALL - 70, z + 12, ROOM * 2, 150, 92, 0, i + 0.3));
    for (const sd of [-1, 1])
      for (const [y, k] of [
        [1180, 0.2],
        [2360, 0.7],
      ])
        T.push(
          hewn(sd * 2165, y, z - 6, 640, 104, 54, 0, k + sd + i),
          hewn(sd * 2165, y + 330, z - 12, 96, 860, 40, sd * 0.86, k + sd * 0.4 + i),
        );
    w.add(mesh(glue(T), beam, false));
    // the middle bay has three rows; the bays beside it have a window and a picture each
    for (const [x, y, o] of [
      ...[0, 1, 2].map((k) => [(k % 2 ? 1 : -1) * 430, 620 + k * 980 + (i % 2) * 420, (k + i) % 2]),
      [-1388, 1250, 1],
      [1388, 1250, i % 2],
      [-1388, 2380, 0],
      [1388, 2380, 1 - (i % 2)],
    ]) {
      if (o) {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(536, 796), view);
        q.position.set(x, y, -ROOM + 3);
        w.add(q);
        const m = blender('window'),
          o = mesh(m.g, m.m, false);
        o.position.set(x, y, -ROOM + 22);
        w.add(o);
        const c = new THREE.Mesh(new THREE.PlaneGeometry(900, 1150), cold);
        c.position.set(x, y, -ROOM + 70);
        w.add(c);
        for (const [a, b, e] of [
          [-75, -310, 62],
          [-36, -277, 62],
          [3, -327, 62],
          [95, -302, 62],
        ]) {
          const f = new THREE.Sprite(fire);
          f.position.set(x + a, y + b + 8, -ROOM + 22 + e);
          f.scale.set(17, 34, 1);
          w.add(f);
          FLAMES.push(f);
        }
        const hl = new THREE.Sprite(halo2);
        hl.position.set(x - 10, y - 285, -ROOM + 110);
        hl.scale.set(420, 360, 1);
        w.add(hl);
        FLAMES.push(hl);
      } else {
        const m = blender('frame'),
          o = mesh(m.g, m.m, false),
          q = new THREE.Mesh(new THREE.PlaneGeometry(406, 326), paint);
        o.position.set(x, y, -ROOM + 4);
        q.position.set(x, y, -ROOM + 16);
        w.add(o, q);
      }
    }
    scene.add(w);
  }
  for (let i = 0; i < 56; i++) rnd();
  const fl = mesh(new THREE.PlaneGeometry(ROOM * 2, ROOM * 2), FLOORWOOD);
  fl.rotation.x = -Math.PI / 2;
  fl.position.y = -6;
  scene.add(fl);
  [
    [1640, '#7c2233', -4],
    [1550, '#c9a56b', -3],
    [1500, '#5e1828', -2],
  ].forEach(([r, c, y]) => {
    const m = mesh(new THREE.CircleGeometry(r, 160), new THREE.MeshLambertMaterial({ color: c }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    scene.add(m);
  });
  for (let i = 0; i < 21; i++) rnd();
  /* Presents. Each is a soft-edged box or hat box in patterned paper, with a flat ribbon, a looped bow and sometimes a tag or a sprig of fir.
     Small ones are tucked under the lowest branches; taller piles stand in the corners, clear of where you walk. */
  {
    let gs = 77;
    const gr = (a, b) => {
      gs = (gs * 16807) % 2147483647;
      return a + ((b - a) * gs) / 2147483647;
    };
    const S = 512,
      wrapped = (f) => {
        const t = tex(S, S, f);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 8;
        return t;
      };
    const nine = (g, x, y, f) => {
      for (const a of [-S, 0, S])
        for (const b of [-S, 0, S]) {
          if (Math.abs(x + a - S / 2) > S * 0.75 || Math.abs(y + b - S / 2) > S * 0.75) continue;
          g.save();
          g.translate(x + a, y + b);
          f();
          g.restore();
        }
    };
    const starry = (g, r) => {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU - Math.PI / 2,
          q = i % 2 ? r * 0.42 : r;
        g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      g.closePath();
      g.fill();
    };
    const flake = (g, r) => {
      for (let i = 0; i < 6; i++) {
        g.rotate(TAU / 6);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -r);
        g.moveTo(-r * 0.26, -r * 0.86);
        g.lineTo(0, -r * 0.6);
        g.lineTo(r * 0.26, -r * 0.86);
        g.moveTo(-r * 0.18, -r * 0.5);
        g.lineTo(0, -r * 0.32);
        g.lineTo(r * 0.18, -r * 0.5);
        g.stroke();
      }
    };
    const PAPER = [
      // forest green, gold stars
      wrapped((g) => {
        g.fillStyle = '#1d4a36';
        g.fillRect(0, 0, S, S);
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++)
            nine(g, (i + (j % 2) * 0.5) * 128 + 32, j * 128 + 64, () => {
              g.fillStyle = '#d3a650';
              g.rotate(((i * 7 + j * 3) % 5) * 0.25);
              starry(g, (i + j) % 2 ? 31 : 17);
            });
      }),
      // parchment, holly
      wrapped((g) => {
        g.fillStyle = '#cdb68c';
        g.fillRect(0, 0, S, S);
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 4; j++)
            nine(g, ((i + (j % 2) * 0.5) * S) / 3 + 40, j * 128 + 64, () => {
              g.rotate(((i * 5 + j * 2) % 7) * 0.9);
              g.fillStyle = '#2f5a3c';
              for (const s of [-1, 1]) {
                g.save();
                g.rotate(s * 0.95);
                g.beginPath();
                g.moveTo(0, 0);
                g.bezierCurveTo(-24, -18, -18, -44, 0, -64);
                g.bezierCurveTo(18, -44, 24, -18, 0, 0);
                g.fill();
                g.restore();
              }
              g.fillStyle = '#a3222e';
              for (const [x, y] of [
                [-9, 2],
                [9, 2],
                [0, -13],
              ]) {
                g.beginPath();
                g.arc(x, y, 10, 0, TAU);
                g.fill();
              }
            });
      }),
      // wine red, thin gold pinstripes
      wrapped((g) => {
        g.fillStyle = '#751827';
        g.fillRect(0, 0, S, S);
        for (let i = 0; i < 8; i++) {
          g.fillStyle = '#8c2231';
          g.fillRect(i * 64, 0, 32, S);
          g.fillStyle = '#cfa04e';
          g.fillRect(i * 64 + 46, 0, 5, S);
        }
      }),
      // night blue, snowflakes
      wrapped((g) => {
        g.fillStyle = '#1f3657';
        g.fillRect(0, 0, S, S);
        g.strokeStyle = '#c9d6e2';
        g.lineCap = 'round';
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 4; j++)
            nine(g, ((i + (j % 2) * 0.5) * S) / 3 + 50, j * 128 + 64, () => {
              const big = (i + j) % 2;
              g.lineWidth = big ? 6 : 4;
              g.rotate(i + j);
              flake(g, big ? 48 : 26);
            });
        g.fillStyle = '#c9d6e2';
        for (let i = 0; i < 30; i++) {
          g.beginPath();
          g.arc(gr(0, S), gr(0, S), gr(2, 4), 0, TAU);
          g.fill();
        }
      }),
      // brown paper, little white firs
      wrapped((g) => {
        g.fillStyle = '#9a6f45';
        g.fillRect(0, 0, S, S);
        for (let i = 0; i < 900; i++) {
          g.fillStyle = i % 2 ? '#a87c5033' : '#7f583433';
          g.fillRect(gr(0, S), gr(0, S), gr(6, 26), 2);
        }
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++)
            nine(g, (i + (j % 2) * 0.5) * 128 + 32, j * 128 + 64, () => {
              g.fillStyle = '#e6d9bf';
              for (let k = 0; k < 3; k++) {
                g.beginPath();
                g.moveTo(0, -42 + k * 17);
                g.lineTo(-13 - k * 6, -14 + k * 20);
                g.lineTo(13 + k * 6, -14 + k * 20);
                g.fill();
              }
              g.fillRect(-4, 24, 8, 13);
            });
      }),
      // tartan
      wrapped((g) => {
        g.fillStyle = '#8f1f2b';
        g.fillRect(0, 0, S, S);
        for (const v of [0, 1])
          for (const k of [0, 1]) {
            const q = (a, w, c) => {
              g.fillStyle = c;
              v ? g.fillRect(0, k * 256 + a, S, w) : g.fillRect(k * 256 + a, 0, w, S);
            };
            q(24, 84, '#143f3088');
            q(58, 14, '#0d2a2099');
            q(150, 7, '#d9b562cc');
            q(196, 30, '#143f3066');
          }
      }),
    ];
    const papers = PAPER.map(
        (map) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.5 }),
      ),
      satiny = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.36,
        metalness: 0.18,
        side: THREE.DoubleSide,
      });
    let B = PAPER.map(() => []),
      RB = [];
    const SH = [],
      M = new THREE.Matrix4();
    // a box whose edges are properly rounded, with paper laid at one scale on every face, darker towards the floor
    function soft(w, h, d, r, col = '#ffffff', low = 0.62) {
      const E = col === '#ffffff' ? 2 : 1,
        Q = E * 2 + 1,
        g = new THREE.BoxGeometry(1, 1, 1, Q, Q, Q).toNonIndexed(),
        p = g.attributes.position,
        n = g.attributes.normal,
        u = g.attributes.uv,
        C = [],
        H = [w / 2, h / 2, d / 2],
        k = new THREE.Color(),
        c0 = new THREE.Color(col);
      for (let i = 0; i < p.count; i++) {
        const v = [p.getX(i), p.getY(i), p.getZ(i)],
          N = [n.getX(i), n.getY(i), n.getZ(i)],
          q = v.map((t, a) => {
            const j = Math.round((t + 0.5) * Q);
            return j <= E ? -H[a] + (r * j) / E : H[a] - (r * (Q - j)) / E;
          }),
          e = q.map((t, a) => clamp(t, -H[a] + r, H[a] - r)),
          m = q.map((t, a) => t - e[a]),
          l = Math.hypot(...m) || 1;
        const nn = l > 1e-4 && m.some(Math.abs) ? m.map((t) => t / l) : N,
          o = e.map((t, a) => t + nn[a] * r);
        p.setXYZ(i, ...o);
        n.setXYZ(i, ...nn);
        const [a, b] =
          Math.abs(N[1]) > 0.5 ? [o[0], o[2]] : Math.abs(N[0]) > 0.5 ? [o[2], o[1]] : [o[0], o[1]];
        u.setXY(i, a / 150 + 0.13, b / 150 + 0.31);
        k.copy(c0).multiplyScalar(lerp(low, 1, smooth(clamp((o[1] + H[1]) / (h * 0.75), 0, 1))));
        C.push(k.r, k.g, k.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return g;
    }
    function drum(R, h, col, low = 0.62) {
      const e = 5,
        pts = [
          [0, h / 2],
          [R - e, h / 2],
          [R - 1.5, h / 2 - 1.5],
          [R, h / 2 - e],
          [R, -h / 2],
        ]
          .map((a) => new THREE.Vector2(...a))
          .reverse(),
        g = new THREE.LatheGeometry(pts, 40).toNonIndexed(),
        p = g.attributes.position,
        u = g.attributes.uv,
        C = [];
      g.computeVertexNormals();
      const n = g.attributes.normal,
        k = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          top = n.getY(i) > 0.7;
        if (!top) {
          const l = Math.hypot(x, z) || 1;
          n.setXYZ(i, x / l, 0, z / l);
        } else n.setXYZ(i, 0, 1, 0);
        top
          ? u.setXY(i, x / 150, z / 150)
          : u.setXY(i, u.getX(i) * Math.max(2, Math.round((TAU * R) / 150)), y / 150);
        k.set(col || '#ffffff').multiplyScalar(lerp(low, 1, smooth(clamp((y + h / 2) / (h * 0.75), 0, 1))));
        C.push(k.r, k.g, k.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return g;
    }
    // a strip of ribbon through points, each with its own width; shading follows the curve so folds read
    function strip(pts, wid, col) {
      const P = [],
        C = [],
        c = new THREE.Color(col),
        k = new THREE.Color(),
        row = pts.map((p, i) => {
          const a = pts[Math.max(0, i - 1)],
            b = pts[Math.min(pts.length - 1, i + 1)],
            t = b.clone().sub(a),
            s = V(-t.z, 0, t.x);
          if (s.length() < 0.01) s.set(0, 0, 1);
          s.normalize().multiplyScalar(wid(i / (pts.length - 1)));
          return [p.clone().sub(s), p.clone().addScaledVector(V(0, 1, 0), 1.2), p.clone().add(s)];
        });
      for (let i = 0; i < row.length - 1; i++)
        for (let j = 0; j < 2; j++) {
          const f = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j],
            [i + 1, j + 1],
            [i, j + 1],
          ];
          for (const [a, b] of f) {
            const q = row[a][b];
            P.push(q.x, q.y, q.z);
            k.copy(c).multiplyScalar(b === 1 ? 1 : 0.8);
            C.push(k.r, k.g, k.b);
          }
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      const m = THREE.BufferGeometryUtils;
      g.computeVertexNormals();
      // average normals along the strip
      const N = g.attributes.normal,
        map = new Map();
      for (let i = 0; i < N.count; i++) {
        const key = P.slice(i * 3, i * 3 + 3)
          .map((t) => t.toFixed(2))
          .join();
        const a = map.get(key) || [0, 0, 0];
        a[0] += N.getX(i);
        a[1] += N.getY(i);
        a[2] += N.getZ(i);
        map.set(key, a);
      }
      for (let i = 0; i < N.count; i++) {
        const a = map.get(
            P.slice(i * 3, i * 3 + 3)
              .map((t) => t.toFixed(2))
              .join(),
          ),
          l = Math.hypot(...a) || 1;
        N.setXYZ(i, a[0] / l, a[1] / l, a[2] / l);
      }
      return g;
    }
    function bow(z, col) {
      const out = [],
        put = (g, ry) => {
          g.rotateY(ry);
          out.push(g);
        };
      for (const [ry, L, H] of [
        [0.35, 1, 0.52],
        [0.35 + Math.PI, 1, 0.52],
        [-0.75, 0.8, 0.62],
        [-0.75 + Math.PI, 0.8, 0.62],
      ]) {
        const q = [];
        for (let i = 0; i <= 14; i++) {
          const t = (i / 14) * TAU;
          q.push(
            V(
              (z * L * (1 - Math.cos(t))) / 2,
              z * H * Math.sin(t) * (0.5 + (0.5 * (1 - Math.cos(t))) / 2) +
                (z * 0.16 * (1 - Math.cos(t))) / 2 +
                z * 0.08,
              0,
            ),
          );
        }
        put(
          strip(q, (t) => z * (0.09 + 0.17 * Math.sin(t * Math.PI) ** 0.8), col),
          ry,
        );
      }
      for (const ry of [1.15, 1.15 + Math.PI * 0.92]) {
        const q = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          q.push(
            V(
              z * 1.25 * t,
              z * (0.16 * Math.sin(t * Math.PI * 1.7) * (1 - t * 0.4) + 0.06),
              z * 0.18 * Math.sin(t * 3),
            ),
          );
        }
        put(
          strip(q, (t) => z * (0.08 + 0.12 * t), col),
          ry,
        );
      }
      const kn = new THREE.SphereGeometry(1, 10, 7).toNonIndexed();
      kn.scale(z * 0.2, z * 0.17, z * 0.2);
      kn.translate(0, z * 0.14, 0);
      const c = new THREE.Color(col).multiplyScalar(0.92),
        C = [];
      for (let i = kn.attributes.position.count; i--;) C.push(c.r, c.g, c.b);
      kn.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      out.push(kn);
      return out;
    }
    function gift(x, y, z, yaw, w, h, d, pp, rib, o = {}) {
      const at4 = (g, dx = 0, dy = 0, dz = 0, ry = 0) => {
          g.rotateY(ry);
          g.translate(dx, dy, dz);
          g.applyMatrix4(M.makeRotationY(yaw));
          g.translate(x, y, z);
          return g;
        },
        rw = o.rw || Math.min(w, d) * 0.15,
        lid = o.lid ? Math.min(30, h * 0.26) : 0;
      if (o.round) {
        B[pp].push(at4(drum(w / 2, h), 0, h / 2));
        B[o.lid ? o.lid - 1 : pp].push(
          at4(drum(w / 2 + 4, lid || 24, '#ffffff', 0.85), 0, h - (lid || 24) / 2 + 4),
        );
        RB.push(at4(drum(w / 2 + 5.2, rw * 0.5, rib, 0.9), 0, h - (lid || 24) + rw * 0.25 + 5));
        RB.push(
          at4(soft(w + 11, 3, rw, 1.2, rib, 1), 0, h + 5),
          at4(soft(rw, 3, w + 11, 1.2, rib, 1), 0, h + 5),
        );
      } else {
        B[pp].push(at4(soft(w, h, d, 4), 0, h / 2));
        if (lid) B[o.lid - 1].push(at4(soft(w + 8, lid, d + 8, 3.5, '#ffffff', 0.85), 0, h - lid / 2 + 3));
        const e = lid ? 14 : 5;
        if (lid) {
          RB.push(
            at4(soft(w + 5, h - lid, rw, 2, rib), 0, (h - lid) / 2 + 1),
            at4(soft(rw, h - lid, d + 5, 2, rib), 0, (h - lid) / 2 + 1),
          );
        }
        RB.push(
          at4(
            soft(w + e, lid ? lid + 4 : h + 3, rw, 2, rib, lid ? 0.9 : 0.6),
            0,
            lid ? h - lid / 2 + 3 : h / 2 + 1,
          ),
          at4(
            soft(rw, lid ? lid + 4 : h + 3, d + e, 2, rib, lid ? 0.9 : 0.6),
            0,
            lid ? h - lid / 2 + 3 : h / 2 + 1,
          ),
        );
      }
      const top = h + (lid || o.round ? 6 : 3);
      if (!o.flat)
        for (const g of bow(clamp(Math.min(w, d) * 0.42, 20, 62), rib))
          RB.push(at4(g, 0, top, 0, o.turn || 0));
      if (o.tag) {
        const g = soft(30, 1.6, 20, 0.7, '#d8c6a2', 1);
        g.rotateZ(0.12);
        RB.push(at4(g, w * 0.27, top + 4, d * 0.2, -0.5));
        const h2 = soft(4, 2.4, 4, 1, '#7c2233', 1);
        RB.push(at4(h2, w * 0.27 - 9, top + 3.8, d * 0.2 - 5, -0.5));
      }
      if (!o.up) SH.push([x, z, yaw, (o.round ? w : w) * 1.55, (o.round ? w : d) * 1.55]);
    }
    const join = (L) => {
      const o = new THREE.BufferGeometry();
      for (const [k, n] of [
        ['position', 3],
        ['normal', 3],
        ['color', 3],
        ['uv', 2],
      ]) {
        if (L.some((g) => !g.attributes[k])) continue;
        const A = new Float32Array(L.reduce((s, g) => s + g.attributes.position.count, 0) * n);
        let i = 0;
        for (const g of L) {
          A.set(g.attributes[k].array, i);
          i += g.attributes[k].array.length;
        }
        o.setAttribute(k, new THREE.BufferAttribute(A, n));
      }
      return o;
    };
    const flush = () => {
      const show = (g, m) => {
          const o = mesh(g, m);
          o.castShadow = false;
          scene.add(o);
          return o;
        },
        L = B.flatMap((l, i) => (l.length ? [show(join(l), papers[i])] : []));
      L.push(show(join(RB), satiny));
      B = PAPER.map(() => []);
      RB = [];
      return L;
    };
    const GOLD = '#c99a45',
      WINE = '#8e1c2c',
      CREAM = '#d9c9a6',
      PINE = '#1f5a40',
      pol = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
    // tucked under the lowest branches, all the way round
    const RIBS = [GOLD, WINE, CREAM, GOLD, WINE, GOLD];
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * TAU + gr(-0.09, 0.09),
        [x, z] = pol(a, gr(560, 690)),
        pp = [0, 1, 2, 3, 4, 5][(i * 5 + Math.floor(i / 6)) % 6],
        w = gr(78, 128);
      gift(x, -2, z, a + gr(-0.5, 0.5), w, gr(34, 58), gr(66, 100), pp, RIBS[pp], {
        tag: i % 3 === 0,
        turn: gr(-0.4, 0.4),
        rw: gr(11, 16),
      });
    }
    GIFTS.push(...flush());
    // corner piles: big at the back, small in front, one stacked
    const PILE = [
      [
        [0, 60, 0, 0.2, 210, 150, 180, 0, GOLD, { lid: 1 }],
        [8, 60, 151, 0.55, 130, 74, 120, 5, CREAM, { up: 1, tag: 1 }],
        [-165, -30, 0, -0.35, 120, 170, 120, 2, GOLD, {}],
        [128, -95, 0, 0.5, 130, 78, 130, 4, WINE, { tag: 1 }],
        [-30, -128, 0, -0.2, 100, 56, 82, 3, CREAM, {}],
      ],
      [
        [0, 50, 0, -0.3, 190, 130, 190, 3, CREAM, { round: 1, lid: 1 }],
        [-6, 52, 137, 0.3, 120, 80, 120, 1, WINE, { round: 1, up: 1 }],
        [170, -20, 0, 0.45, 120, 190, 110, 1, WINE, {}],
        [-140, -70, 0, 0.25, 150, 92, 120, 5, GOLD, { tag: 1 }],
        [30, -130, 0, -0.5, 92, 64, 92, 0, GOLD, {}],
      ],
      [
        [20, 60, 0, 0.1, 230, 120, 170, 2, GOLD, { lid: 3 }],
        [-20, 60, 122, -0.25, 150, 96, 120, 4, WINE, { up: 1, tag: 1 }],
        [-20, 58, 219, 0.35, 84, 56, 84, 0, GOLD, { up: 1 }],
        [-175, -20, 0, -0.5, 120, 140, 120, 0, CREAM, {}],
        [110, -110, 0, 0.3, 130, 64, 100, 3, CREAM, {}],
      ],
      [
        [-20, 60, 0, 0.35, 180, 170, 180, 5, GOLD, {}],
        [150, 20, 0, -0.2, 150, 110, 150, 0, CREAM, { round: 1, lid: 3 }],
        [148, 20, 117, 0.5, 90, 62, 90, 2, GOLD, { up: 1 }],
        [-110, -105, 0, -0.35, 140, 70, 110, 1, WINE, { tag: 1 }],
        [60, -125, 0, 0.6, 84, 96, 84, 3, GOLD, {}],
      ],
    ];
    // seen from the tree, "back" is towards the corner
    PILE.forEach((L, i) => {
      const a = Math.PI / 4 + (i * Math.PI) / 2,
        [cx, cz] = pol(a, 2750),
        K = 1.5;
      for (const [dx, back, y, yaw, w, h, l, ...q] of L) {
        const [bx, bz] = pol(a, back * K),
          [sx, sz] = pol(a + Math.PI / 2, dx * K);
        gift(cx + bx + sx, y * K - 5, cz + bz + sz, a + yaw, w * K, h * K, l * K, ...q);
      }
      flush();
    });
    // a soft shadow where each one meets the floor
    const sm = new THREE.MeshBasicMaterial({
      map: tex(64, 64, (g) => {
        const q = g.createRadialGradient(32, 32, 6, 32, 32, 32);
        q.addColorStop(0, 'rgba(8,2,4,.85)');
        q.addColorStop(0.55, 'rgba(8,2,4,.55)');
        q.addColorStop(1, 'rgba(8,2,4,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, 64, 64);
      }),
      transparent: true,
      depthWrite: false,
    });
    const sg = SH.map(([x, z, ya, w, d]) => {
      const g = new THREE.PlaneGeometry(w, d).toNonIndexed();
      g.rotateX(-Math.PI / 2);
      g.rotateY(ya);
      g.translate(x, -1, z);
      return g;
    });
    const so = new THREE.Mesh(join(sg), sm);
    scene.add(so);
  }
  // skirting, and a fireplace with stockings
  const trim = [];
  for (const [x, z, w, d] of [
    [0, -ROOM + 14, ROOM * 2, 28],
    [0, ROOM - 14, ROOM * 2, 28],
    [-ROOM + 14, 0, 28, ROOM * 2],
    [ROOM - 14, 0, 28, ROOM * 2],
  ])
    trim.push(box(V(x, 50, z), w, 110, d, '#4a2817'), box(V(x, 110, z), w, 14, d + 14, '#6b3e22'));
  scene.add(mesh(merge(trim), matte, false));
  /* The fireplace: river stone round a brick firebox, an oak beam with a garland, stockings and candles. Its firelight is baked in.
     The flames are drawn by a small program: noise that climbs and thins out, white-hot at the logs and red at the tips. */
  const LAMPS = [
      [-511, 719, 368],
      [-462, 692, 364],
      [-413, 669, 350],
      [-365, 675, 361],
      [-316, 707, 369],
      [-267, 720, 355],
      [-219, 693, 353],
      [-170, 686, 369],
      [-122, 687, 363],
      [-73, 688, 350],
      [-24, 714, 362],
      [24, 699, 369],
      [73, 691, 353],
      [122, 670, 354],
      [170, 678, 369],
      [219, 687, 361],
      [267, 714, 350],
      [316, 705, 364],
      [365, 692, 368],
      [413, 672, 352],
      [462, 688, 356],
      [511, 702, 370],
    ],
    WICKS = [
      [-355, 861, 155],
      [-300, 816, 138],
      [-250, 836, 151],
      [275, 831, 154],
      [330, 876, 174],
    ],
    HUE = ['#ffc46a', '#ff5a4a', '#5ac88a', '#ffc46a', '#6a9aff'].map((q) => new THREE.Color(q));
  for (const [ry, x] of [
    [0, 640],
    [Math.PI, 560],
  ]) {
    const g = new THREE.Group(),
      m = blender('fireplace');
    m.m.emissive.set('#ffd9b0');
    m.m.emissiveIntensity = 0.42;
    m.m.side = THREE.DoubleSide;
    const o = mesh(m.g, m.m, false);
    g.add(o);
    for (const [z, w, h, sd, k] of [
      [118, 330, 300, ry + 1, 0.95],
      [168, 250, 215, ry + 5, 0.75],
    ]) {
      const q = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.ShaderMaterial({
          uniforms: { t: { value: 0 }, sd: { value: sd }, k: { value: k } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader:
            'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: `varying vec2 v;uniform float t,sd,k;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){float x=v.x*2.-1.,y=v.y;vec2 p=vec2(x*2.6+sd,y*2.5-t*1.55);float a=n(p),b=n(p*2.1+vec2(a*1.6,-t*1.1)),c=n(p*4.3+vec2(b,-t*1.9));float f=a*.52+b*.32+c*.16;
          x+=(n(vec2(y*2.2-t*1.2,sd))-.5)*.5*y;float tongue=.66+.34*n(vec2(x*3.1+sd*3.,t*.7));float body=(1.-x*x*1.05)*tongue;float d=f*1.2+body*1.05-y*1.3-.42;
          float e=smoothstep(0.,.42,d)*smoothstep(0.,.07,y);vec3 col=mix(vec3(.85,.09,.01),vec3(1.,.36,.04),smoothstep(.05,.4,d));col=mix(col,vec3(1.,.74,.26),smoothstep(.38,.8,d));
          vec2 s=vec2(v.x*15.+sin(t*.9+v.y*7.)*.7,v.y*9.-t*1.7);vec2 id=floor(s);float sp=step(.955,h(id+sd))*smoothstep(.16,.03,length(fract(s)-.5))*smoothstep(1.,.45,y)*step(abs(x),.8);
          gl_FragColor=vec4((col*e*1.5+vec3(1.6,.6,.14)*sp)*k,1.);}`,
        }),
      );
      q.position.set(0, 58 + h / 2, z);
      q.renderOrder = 3;
      g.add(q);
      HEARTH.push(q);
    }
    for (const [a, b, c] of WICKS) {
      const f = new THREE.Sprite(CANDLE);
      f.position.set(a, b + 2, c);
      f.scale.set(19, 34, 1);
      g.add(f);
      FLAMES.push(f);
    }
    {
      const p = new THREE.BufferGeometry();
      p.setAttribute('position', new THREE.Float32BufferAttribute(LAMPS.flat(), 3));
      p.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(
          LAMPS.flatMap((_, i) => HUE[i % 5].toArray()),
          3,
        ),
      );
      g.add(
        new THREE.Points(
          p,
          new THREE.PointsMaterial({
            size: 58,
            map: SPARK,
            vertexColors: true,
            transparent: true,
            depthWrite: false,
            fog: false,
            blending: THREE.AdditiveBlending,
          }),
        ),
      );
    }
    const gl = new THREE.Sprite(
      new THREE.SpriteMaterial({
        color: '#8a3a10',
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    gl.position.set(0, 190, 250);
    g.add(gl);
    FIRE.push(gl);
    const W2 = new THREE.Group();
    W2.rotation.y = ry;
    WALLS.push([W2, ry]);
    g.position.set(x, 0, -ROOM + 4);
    W2.add(g);
    scene.add(W2);
    const l = new THREE.PointLight('#ff7a2a', 1.5, 2900, 1.5);
    l.position.set(x, 300, -ROOM + 470);
    W2.add(l);
    FIRE.push(l);
  }
}

const SKY = new THREE.HemisphereLight('#ffd9b0', '#6b3448', 0.5);

scene.add(SKY);

const key = new THREE.DirectionalLight('#ffe3b8', 1.2);

key.castShadow = !coarse;

key.shadow.mapSize.set(1024, 1024);

key.shadow.bias = -0.002;

key.shadow.normalBias = 1.5;

Object.assign(key.shadow.camera, { left: -520, right: 520, top: 520, bottom: -520, near: 50, far: 1900 });

scene.add(key, key.target);

const rim = new THREE.DirectionalLight('#7da4ff', 0.7);

scene.add(rim, rim.target);

const UPL = new THREE.DirectionalLight('#9fd0b4', 0.85);

scene.add(UPL, UPL.target);

const warm = new THREE.PointLight('#ff9b4a', 0.32, 900);

scene.add(warm);
