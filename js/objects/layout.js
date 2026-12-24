/* Decides where every branch and ornament goes. Same dice every time, so the tree never changes. */
/* ---------- where the holds are ---------- */
const tiers = [],
  holds = [],
  PATH = [],
  TRUNK = 30,
  ROUTE = (h) => PATH.includes(h);

// Storybook tree: six flared skirts, each reaching out over the one below, on a trunk that sways and curls over at the tip.
{
  let yb = 100;
  [
    [365, 820],
    [345, 695],
    [325, 570],
    [300, 445],
    [272, 318],
    [245, 195],
  ].forEach(([h, wb]) => {
    tiers.push({ yb, yt: yb + h, wb, wt: wb * 0.5 });
    yb += h + 182;
  });
}

// each skirt flicks outward at its hem
const rad = (t, y) => {
  const k = 1 - clamp((y - t.yb) / (t.yt - t.yb), 0, 1);
  return t.wt + (t.wb - t.wt) * (0.45 * k + 0.55 * k * k * k);
};

const OX = (y) => {
  const u = y / 2870;
  return 80 * Math.sin(u * 5.2) + 2250 * Math.max(0, u - 0.55) ** 2;
};

const skin = 26,
  topY = tiers[5].yt + 105;

function surf(y) {
  if (y <= tiers[0].yb) return tiers[0].wb + skin;
  for (let i = 0; i < 6; i++) {
    const t = tiers[i],
      n = tiers[i + 1];
    if (y <= t.yt) return rad(t, y) + skin;
    if (!n) return lerp(t.wt + skin, 20, clamp((y - t.yt) / 105, 0, 1));
    if (y < n.yb) return lerp(t.wt, n.wb, smooth((y - t.yt) / (n.yb - t.yt))) + skin;
  }
}

const span = (a, b) => {
  const r = (surf(a.y) + surf(b.y)) / 2;
  return Math.hypot(wrap(a.th - b.th) * r, a.y - b.y);
};

function add(type, th, y, t) {
  const h = new Hold(holds.length, type, th, y, t);
  holds.push(h);
  return h;
}

const clear = (th, y, d) => holds.every((h) => span(h, { th, y }) > d);

function pick(m) {
  let r = rnd();
  for (const k in m) if ((r -= m[k]) < 0) return k;
  return 'thin';
}

for (let i = 0; i < 14; i++) add('floor', (i / 14) * TAU, 0, -1);

{
  let th = 0;
  tiers.forEach((t, i) => {
    const n = Math.round((t.yt - t.yb - 14) / 76),
      way = i % 2 ? -1 : 1;
    for (let r = 0; r <= n; r++) {
      const y = t.yb + 4 + ((t.yt - t.yb - 14) * r) / n;
      if (r) th += (way * rr(24, 92)) / surf(y);
      else if (i) th += rr(-40, 40) / surf(y);
      const p = add(r % 3 === 0 || r === n ? 'firm' : i && rnd() < 0.5 ? 'ball' : 'thin', th, y, i);
      p.row = r;
      p.end = r === n;
      PATH.push(p);
    }
  });
  // decoys beside the route, then a scatter over the rest of the tree
  for (const p of [...PATH])
    for (const s of [-1, 1]) {
      const y = clamp(p.y + rr(-26, 26), tiers[p.t].yb, tiers[p.t].yt),
        q = p.th + (s * rr(66, 140)) / surf(y);
      if (clear(q, y, 58)) add(pick({ dead: 0.52, thin: 0.3, ball: p.t ? 0.18 : 0 }), q, y, p.t);
    }
  tiers.forEach((t, i) => {
    for (let y = t.yb + 20; y < t.yt; y += 76) {
      const r = surf(y);
      for (let q = 0; q < TAU; q += 125 / r) {
        const a = q + rr(-0.1, 0.1),
          yy = clamp(y + rr(-24, 24), t.yb, t.yt);
        if (rnd() < 0.62 && clear(a, yy, 66))
          add(pick({ firm: 0.17, dead: 0.36, thin: 0.29, ball: i ? 0.18 : 0 }), a, yy, i);
      }
    }
  });
  // extra logs wherever the tree is still bare, with their own dice so nothing else moves
  {
    let k = 77;
    const dice = () => (k = (k * 16807) % 2147483647) / 2147483647;
    tiers.forEach((t, i) => {
      for (let y = t.yb + 22; y < t.yt - 6; y += 30) {
        const R = surf(y);
        for (let q = dice() * 0.3; q < TAU; q += 44 / R) {
          const a = q + ((dice() - 0.5) * 30) / R,
            yy = clamp(y + (dice() - 0.5) * 24, t.yb + 8, t.yt - 4);
          if (dice() < 0.035 && clear(a, yy, 74)) {
            const h = add('firm', a, yy, i);
            h.log = dice();
          }
        }
      }
    });
  }
  const last = PATH[PATH.length - 1];
  /* Traps (Naughty only). Each one always behaves the same way, so it can be learned.
     dodge: hops aside the first time you reach for it. shy: ducks into the tree. sink: gives way soon after you land. wire: shocks whoever is on it when its lights go out. */
  // at most one per section on the way up
  {
    const PICK = {
      0: [3, 'dodge'],
      1: [3, 'wire'],
      2: [3, 'wire'],
      3: ['end', 'wire'],
      4: ['end', 'wire'],
      5: [0, 'wire'],
    };
    PATH.forEach((p, k) => {
      const q = PICK[p.t];
      if (p.type !== 'firm' || !q || (q[0] === 'end' ? !p.end : p.row !== q[0] || p.end)) return;
      p.trap = q[1];
      if (q[1] === 'dodge') {
        const a = PATH[k - 1],
          b = PATH[k + 1];
        let best = 0;
        for (const du of [80, -80, 68, -68, 56, -56, 96, -96])
          for (const dy of [-24, 0, 24, -36, 36]) {
            const q = { th: wrap(p.th + du / surf(p.y)), y: p.y + dy };
            if (
              !best &&
              span(q, a) < 128 &&
              span(q, b) < 128 &&
              holds.every((h) => h === p || span(h, q) > 36)
            )
              best = q;
          }
        if (best) p.alt = best;
        else p.trap = 'wire';
      }
    });
  }
  /* Ornaments. flower: refills grip once, then wilts. present: springy, free leaps. bell: calls the child. candy: a hook that catches a wide leap. */
  const PLAN = {
    '0:2': 'firm',
    '3:3': 'ball',
    '1:1': 'flower',
    '1:4': 'present',
    '2:2': 'bell',
    '2:4': 'ball',
    '3:1': 'flower',
    '3:4': 'bell',
    '4:1': 'ball',
    '4:2': 'flower',
    '5:1': 'flower',
    '5:2': 'present',
  };
  for (const p of PATH)
    if (p.type !== 'firm' || p.t + ':' + p.row === '3:3') p.type = PLAN[p.t + ':' + p.row] || p.type;
  for (const h of holds)
    if (
      h.t > 0 &&
      !ROUTE(h) &&
      ((h.type === 'dead' && h.s > (h.t > 3 ? 0.5 : 0.7)) || (h.type === 'ball' && h.s < 0.12))
    )
      h.type = ['ball', 'flower', 'ball', 'bell', 'ball', 'candy', 'ball', 'present'][
        Math.floor(h.s * 997) % 8
      ];
  // a candy cane beside every landing, to forgive a slightly wild leap
  for (const p of PATH.filter((p) => p.row === 0 && p.t > 0)) {
    const side = wrap(PATH[PATH.indexOf(p) + 1].th - p.th) > 0 ? -1 : 1,
      q = { th: wrap(p.th + (side * 104) / surf(p.y)), y: p.y + 4 };
    for (let i = holds.length; i-- > 14;) if (!ROUTE(holds[i]) && span(holds[i], q) < 46) holds.splice(i, 1);
    add('candy', q.th, q.y, p.t).keep = true;
  }
  holds.forEach((h, i) => (h.id = i));
  {
    const WANT = { ball: 33, present: 6, bell: 14, candy: 19 },
      mixd = (h) => (h.s * 7919) % 1,
      spare = (t) =>
        holds.filter((h) => h.type === t && h.t > 0 && !ROUTE(h)).sort((a, b) => mixd(a) - mixd(b)),
      have = (t) => holds.filter((h) => h.type === t).length;
    const extra = [];
    for (const t in WANT) extra.push(...spare(t).slice(0, Math.max(0, have(t) - WANT[t])));
    const pool = [...extra, ...spare('dead')],
      need = [];
    for (const h of extra) h.type = 'dead';
    for (let i = 0; i < 40; i++)
      for (const t in WANT) if (have(t) + need.filter((n) => n === t).length < WANT[t]) need.push(t);
    need.forEach((t, i) => {
      if (pool[i]) pool[i].type = t;
    });
  }
  /* Room to breathe. The way up stays put; everything else is laid out again, ornaments first, so nothing crowds an ornament or a log.
     Same number of ornaments as before, and the logs are far apart: plenty of places to step, few to rest. Twigs and rotten branches only go where there is space left. */
  {
    const DECO = ['ball', 'flower', 'present', 'bell', 'candy'],
      deco = (h) => DECO.includes(h.type) || h === 'deco',
      n = {};
    for (const h of holds) if (h.t >= 0 && !ROUTE(h) && !h.keep) n[h.type] = (n[h.type] || 0) + 1;
    for (let i = holds.length; i-- > 14;) if (!ROUTE(holds[i]) && !holds[i].keep) holds.splice(i, 1);
    let k = 4177;
    const dice = () => (k = (k * 16807) % 2147483647) / 2147483647,
      area = tiers.map((t) => (t.yt - t.yb) * surf((t.yt + t.yb) / 2)),
      sum = area.reduce((a, b) => a + b),
      need = (a, h) => {
        const A = DECO.includes(a),
          B = DECO.includes(h.type);
        return A && B
          ? 138
          : A || B
            ? a === 'firm' || h.type === 'firm'
              ? 112
              : 100
            : a === 'firm' && h.type === 'firm'
              ? 200
              : a === 'dead' || h.type === 'dead'
                ? 84
                : h.t > 2
                  ? 92
                  : 104;
      };
    const put = (type, count, low, only) => {
      for (let c = 0; c < count; c++) {
        let best = null,
          bs = -1;
        for (let q = 0; q < 260; q++) {
          let u = dice() * sum,
            i = 0;
          while (i < 5 && (u -= area[i]) > 0) i++;
          if (only !== undefined) i = only;
          const t = tiers[i],
            y = lerp(t.yb + 14, t.yt - 8, dice()),
            th = dice() * TAU - Math.PI;
          let room = 1e9;
          for (const h of holds) {
            const d = span(h, { th, y }) / need(type, h);
            if (d < room) room = d;
            if (room < 1) break;
          }
          if (room >= 1 && (bs < 0 || room < bs)) {
            bs = room;
            best = [th, y, i];
          }
        }
        if (best) add(type, ...best);
      }
    };
    const mix = [];
    for (const t of ['present', 'flower', 'bell', 'candy', 'ball'])
      for (let i = 0; i < (n[t] || 0); i++) mix.push([i / (n[t] || 1), t]);
    mix.sort((a, b) => a[0] - b[0]);
    // a ring of first steps, so you can start from any side
    {
      const ring = ['thin', 'ball', 'thin', 'firm', 'thin', 'bell'],
        R = surf(118),
        N = Math.floor((TAU * R) / 150);
      for (let i = 0; i < N; i++) {
        const th = wrap(PATH[0].th + ((i + 0.5) / N) * TAU),
          y = 112 + (i % 2) * 16,
          t = ring[i % 6];
        if (holds.every((h) => h.t < 0 || span(h, { th, y }) > 78)) {
          add(t, th, y, 0);
          if (t !== 'thin' && t !== 'firm') n[t]--;
        }
      }
    }
    for (let i = mix.length; i-- > 0;) {
      const t = mix[i][1];
      if (mix.filter((m) => m[1] === t).length > n[t]) mix.splice(i, 1);
    }
    {
      const got = tiers.map((_, i) => holds.filter((h) => h.t === i && deco(h)).length),
        all = got.reduce((a, b) => a + b) + mix.length;
      for (const [, t] of mix) {
        let b = 0,
          bs = -1e9;
        for (let i = 0; i < 6; i++) {
          const q = (area[i] / sum) * all - got[i];
          if (q > bs) {
            bs = q;
            b = i;
          }
        }
        got[b]++;
        put(t, 1, 0, b);
      }
    }
    tiers.forEach((_, i) => {
      put('firm', [7, 9, 7, 6, 4, 3][i], 0, i);
      put('thin', Math.round((area[i] / sum) * (i > 2 ? 1.45 : 1) * 125), 0, i);
      put('dead', [7, 6, 5, 4, 2, 1][i], 0, i);
    });
    // join up any island, so you can always go round the tree as well as up it
    tiers.forEach((_, i) => {
      for (let n = 0; n < 14; n++) {
        const S = holds.filter((h) => h.t === i && h.type !== 'dead'),
          A = new Set([S[0]]),
          L = [S[0]];
        for (const a of L)
          for (const h of S)
            if (!A.has(h) && span(h, a) <= 138) {
              A.add(h);
              L.push(h);
            }
        if (A.size === S.length) break;
        let b = null,
          bs = 1e9;
        for (const a of S)
          if (A.has(a))
            for (const h of S)
              if (!A.has(h)) {
                const d = span(a, h);
                if (d < bs) {
                  bs = d;
                  b = [a, h];
                }
              }
        const [p, q] = b,
          m = Math.max(1, Math.ceil(bs / 125) - 1);
        for (let k = 1; k <= m; k++) {
          const f = k / (m + 1),
            th = wrap(p.th + wrap(q.th - p.th) * f),
            y = lerp(p.y, q.y, f);
          for (let j = holds.length; j-- > 14;)
            if (holds[j].type === 'dead' && span(holds[j], { th, y }) < 70) holds.splice(j, 1);
          add('thin', th, y, i);
        }
      }
    }); // a few twigs swapped for candy canes, so there is a climb you can finish from every side
    for (const [th, y] of [
      [0.8568, 112],
      [2.4438, 252.3],
      [1.9992, 112],
      [-2.38, 112],
      [-1.7995, 736.6],
      [2.7089, 715.9],
      [-0.7943, 1243.4],
      [2.0936, 1234.7],
      [-0.4332, 1718.5],
      [-1.1267, 1848.4],
      [-1.0955, 2203.2],
      [0.8619, 2265.5],
    ]) {
      const h = holds
        .filter((h) => h.type === 'thin' && !ROUTE(h))
        .sort((a, b) => span(a, { th, y }) - span(b, { th, y }))[0];
      if (h && span(h, { th, y }) < 40) h.type = 'candy';
    }
    // three leaves to a log on every section. The loneliest leaves become logs, and bare patches get a leaf where there is room for more
    const even = () =>
      tiers.forEach((_, t) => {
        const T = () => holds.filter((h) => h.t === t && h.type === 'thin'),
          F = () => holds.filter((h) => h.t === t && h.type === 'firm'),
          far = (h) =>
            Math.min(
              ...F()
                .filter((g) => g !== h)
                .map((g) => span(g, h)),
            );
        for (let n = 0; n < 40 && T().length > 3 * F().length; n++)
          T()
            .filter((h) => !ROUTE(h))
            .sort((a, b) => far(b) - far(a))[0].type = 'firm';
        // the second section was the emptiest for its size
        for (let n = 0; n < 40 && F().length < (t === 1 ? 16 : 0); n++)
          T()
            .filter((h) => !ROUTE(h))
            .sort((a, b) => far(b) - far(a))[0].type = 'firm';
        for (let n = 0; n < 40 && T().length + 1 <= 3 * F().length; n++) {
          let b = null,
            bs = 80;
          for (let q = 0; q < 500; q++) {
            const y = lerp(tiers[t].yb + 14, tiers[t].yt - 8, dice()),
              th = dice() * TAU - Math.PI,
              m = Math.min(...holds.map((h) => span(h, { th, y })));
            if (m > bs) {
              bs = m;
              b = [th, y];
            }
          }
          if (!b) break;
          add('thin', ...b, t);
        }
      });
    even();
    for (const [th, y] of [
      [-2.478, 780.4],
      [-2.9149, 827.8],
      [-0.235, 2734],
    ]) {
      const h = holds
        .filter((h) => h.type === 'thin' && !ROUTE(h))
        .sort((a, b) => span(a, { th, y }) - span(b, { th, y }))[0];
      if (h && span(h, { th, y }) < 40) h.type = 'candy';
    }
    even();
    // On every section: two logs to one leaf to one ornament. Nothing moves, branches only change kind, and the usual way up stays as it is.
    {
      const MIX = ['ball', 'bell', 'ball', 'candy', 'flower', 'ball', 'bell', 'ball', 'present', 'candy'];
      let m = 0;
      tiers.forEach((_, t) => {
        const all = () => holds.filter((h) => h.t === t && h.type !== 'dead'),
          T = () => all().filter((h) => h.type === 'thin'),
          F = () => all().filter((h) => h.type === 'firm'),
          O = () => all().filter((h) => DECO.includes(h.type)),
          free = (L) => L.filter((h) => !ROUTE(h) && !h.keep),
          away = (h, L) => {
            let b = 1e9;
            for (const g of L) if (g !== h) b = Math.min(b, span(g, h));
            return b;
          },
          best = (L, G, sg) => L.map((h) => [sg * away(h, G), h]).sort((a, b) => b[0] - a[0])[0]?.[1],
          q = Math.round(all().length / 4);
        for (let k = 0; k < 90 && O().length < q; k++) {
          const c = best(free(T()), O(), 1);
          if (!c) break;
          const near = O().sort((a, b) => span(a, c) - span(b, c))[0];
          let y = MIX[m++ % MIX.length];
          if (near && near.type === y) y = MIX[m++ % MIX.length];
          c.type = y;
        }
        for (let k = 0; k < 90 && O().length > q; k++) {
          const c = best(free(O()), O(), -1);
          if (!c) break;
          c.type = 'firm';
        }
        for (let k = 0; k < 90 && T().length > q; k++) {
          const c = best(free(T()), F(), 1);
          if (!c) break;
          c.type = 'firm';
        }
        // Then for every 2 logs: 0.8 leaves and 1.25 ornaments. Canes sit with the logs, so they are not counted here. Every extra ornament is a bauble:
        // first in place of a leaf, then of a rotten branch, then in a bare patch
        {
          const N = F().length / 2,
            leaf = Math.round(N * 0.8),
            want = Math.round(N * 1.25),
            toys = () => O().filter((h) => h.type !== 'candy').length,
            rot = () => holds.filter((h) => h.t === t && h.type === 'dead');
          for (let k = 0; k < 90 && T().length > leaf; k++) {
            const c = best(free(T()), O(), 1);
            if (!c) break;
            c.type = 'ball';
          }
          for (let k = 0; k < 90 && toys() < want; k++) {
            const c = best(rot(), O(), 1);
            if (c && away(c, O()) > 84) {
              c.type = 'ball';
              continue;
            }
            let b = null,
              bs = 78;
            for (let n = 0; n < 700; n++) {
              const y = lerp(tiers[t].yb + 40, tiers[t].yt - 8, dice()),
                th = dice() * TAU - Math.PI,
                m = Math.min(away({ th, y }, holds), away({ th, y }, O()) - 14);
              if (m > bs) {
                bs = m;
                b = [th, y];
              }
            }
            if (!b) break;
            add('ball', ...b, t);
          }
        }
        // no log with an ornament pressed in on both sides: one of the two trades places with a log that has more room
        const tight = (h) => O().filter((g) => span(g, h) < 100 && Math.abs(g.y - h.y) < 45),
          pinched = () =>
            F().filter((h) => {
              const s = tight(h).map((g) => Math.sign(wrap(g.th - h.th)));
              return s.includes(1) && s.includes(-1);
            });
        for (let k = 0; k < 40; k++) {
          const P = pinched();
          if (!P.length) break;
          let done = false;
          for (const h of P) {
            for (const o of free(tight(h)).filter((o) => o.type !== 'candy')) {
              const was = o.type;
              o.type = 'firm';
              for (const g of free(F())
                .filter((g) => g !== o && away(g, O()) > 88)
                .sort((a, b) => away(b, O()) - away(a, O()))
                .slice(0, 40)) {
                g.type = was;
                if (pinched().length < P.length) {
                  done = true;
                  break;
                }
                g.type = 'firm';
              }
              if (done) break;
              o.type = was;
            }
            if (done) break;
          }
          if (!done) break;
        }
      });
    }
    holds.forEach((h, i) => (h.id = i));
  }
  for (const h of holds)
    if (h.type === 'firm' && !ROUTE(h)) {
      const k = h.log === undefined ? h.s : h.log;
      h.trap = k < 0.08 ? 'shy' : k < 0.34 ? 'wire' : null;
    }
  // more pretenders: two honest logs in each of the lower three rungs and one in each of the upper three, as far from the other pretenders as they can be
  for (let t = 0; t < 6; t++)
    for (let n = t < 3 ? 2 : 1; n--;) {
      let best = null,
        far = -1;
      for (const h of holds) {
        if (h.t !== t || h.type !== 'firm' || h.trap || ROUTE(h) || h.end || h.row === 0) continue;
        let d = 1e9;
        for (const q of holds) if (q.trap === 'shy') d = Math.min(d, span(q, h));
        for (const p of PATH) d = Math.min(d, span(p, h) * 1.6);
        if (d > far) {
          far = d;
          best = h;
        }
      }
      if (best) best.trap = 'shy';
    }
  // a fall from the top two rungs costs too much, so up there every log is what it looks like
  for (const h of holds) if (h.t >= 4 && h.trap === 'shy') h.trap = null;
  PATH.push(add('star', th, topY, 6));
}

const STAR = holds[holds.length - 1],
  STAR2 = topY + 140;

PATH.find((p) => p.t === 1 && p.end).trap = null;

const WIRES = holds.filter((h) => h.trap === 'wire'),
  SINK = 1.5,
  PRETEND = 1.5;

WIRES.forEach((h) => {
  h.T = 3.9 + h.s * 0.9;
  h.clk = h.s * 3;
});

/* Level 1 ends on the last branch of the second section. */
const FINISH = PATH.find((p) => p.t === 1 && p.end);

FINISH.trap = null;
