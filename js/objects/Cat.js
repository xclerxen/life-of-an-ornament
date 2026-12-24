/* The cat: hunting, the countdown, the swing and its den under the tree. */
/* ---------- the cat ----------
   Naughty only. It sleeps under the tree and wakes a few seconds after you leave the floor. Then it climbs after you, faster in every section.
   If you end up below it, it turns round and climbs down after you, head first.
   Close enough, it picks a spot and counts down. Its swing covers a circle round that spot. Get out of the circle and it loses you, looks around, and starts again.
   Stay, and it swats you down about one section.
   cat.y is its hips; its paws reach REACH above that. */

const tierAt = (y) => {
  let i = 0;
  while (i < 5 && y >= tiers[i + 1].yb - 4) i++;
  return i;
};
/* On the rug. The cat lives under the tree: it hops down, slinks in between two presents, turns round and lies there watching.
   gx, gz are its hips and gh the way it is facing. It walks from one point of c.way to the next. */
const DEN = 500,
  EDGE = 950,
  GAPS = 15,
  slot = (a) => ((Math.round((a / TAU) * GAPS - 0.5) + 0.5) / GAPS) * TAU,
  spot = (q, a) => [Math.sin(a) * q, Math.cos(a) * q];

class Cat {
  constructor() {
    this.st = 'sleep';
    this.t = CAT.wake;
    this.T = 1;
    this.y = 20;
    this.th = 0;
    this.walk = 0;
    this.aim = null;
    this.brk = null;
    this.cool = 0;
    this.dn = false;
    this.told = false;
    this.flip = 0;
    this.out = 0;
    this.swats = 0;
    this.misses = 0;
    this.seen = false;
    this.ding = 0;
    this.hop = 0;
    this.way = [];
  }

  reset() {
    this.st = 'sleep';
    this.t = CAT.wake;
    this.y = 20;
    this.th = 0;
    this.walk = 0;
    this.aim = null;
    this.brk = null;
    this.cool = 0;
    this.dn = false;
    this.told = false;
    this.flip = 0;
    this.out = 1;
    this.swats = 0;
    this.misses = 0;
    this.seen = false;
    this.ding = 0;
    this.hop = 0;
    this.way = [];
    this.settle(slot(PATH[0].th + 0.5));
  }

  /* Start doing something new, for t seconds. */
  go(st, t) {
    this.st = st;
    this.t = this.T = t;
  }

  /* How fast it goes right now: quicker once he is on the last two rungs. */
  get rate() {
    return CAT.pace * (tierAt(G.y) >= 4 ? CAT.topPace : 1);
  }

  /* On the rug, rather than on the tree. */
  get onRug() {
    return ['sleep', 'hide', 'rise'].includes(this.st);
  }

  /* The lowest its hips can go without a paw going through the carpet. */
  get lowest() {
    return this.dn ? 205 : 90;
  }

  /* How close it is to being able to pounce, from 0 to 1. */
  nearness() {
    return ['sleep', 'smug', 'down', 'hide', 'rise'].includes(this.st)
      ? 0
      : clamp(1 - (Math.abs(G.y - this.y) - (this.dn ? CAT.over : CAT.reach)) / 330, 0, 1);
  }

  meow(kind) {
    if (kind === 'hiss') {
      for (let i = 0; i < 9; i++)
        setTimeout(() => ping(2400 + Math.random() * 2600, 0.09, 'sawtooth', 0.035, 1500), i * 34);
    } else if (kind === 'wake') {
      ping(520, 0.35, 'sawtooth', 0.05, 760);
      setTimeout(() => ping(760, 0.45, 'sawtooth', 0.05, 360), 300);
    } else if (kind === 'miss') ping(300, 0.5, 'sawtooth', 0.06, 110);
  }

  swat() {
    const i = tierAt(G.y);
    let to = null,
      b = 1e9;
    if (i > 0)
      for (const h of PATH)
        if (h.t === i - 1 && h.type === 'firm' && there(h)) {
          const d = Math.abs(G.y - CAT.drop - h.y);
          if (d < b) {
            b = d;
            to = h;
          }
        }
    if (!to)
      to = holds.slice(0, 14).sort((a, b) => span(a, { th: G.th, y: 0 }) - span(b, { th: G.th, y: 0 }))[0];
    this.swats++;
    G.mode === 'step' && (G.mode = 'hold');
    slip('caught', to);
    G.shake = calm ? 0 : 22;
    ping(90, 0.35, 'square', 0.16, 40);
    burst(this.aim, '#ffffff', 16);
    const f = $('danger');
    f.style.transition = 'none';
    f.style.opacity = calm ? 0.3 : 0.95;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        f.style.transition = 'opacity .8s';
        f.style.opacity = 0;
      }),
    );
    this.go('smug', CAT.smug);
    this.cool = 3.4;
  }

  settle(a) {
    const c = this;
    c.th = a;
    [c.gx, c.gz] = spot(DEN, a);
    c.gh = a;
    c.lie = 1;
    c.pace = 0;
  }

  goIn() {
    const c = this;
    c.dn = false;
    c.told = false;
    if (!this.onRug) {
      [c.gx, c.gz] = spot(EDGE, c.th);
      c.gh = c.th + Math.PI;
      c.hop = 0.75;
      c.lie = 0;
    }
    const a = slot(Math.atan2(c.gx, c.gz));
    c.way =
      Math.hypot(c.gx, c.gz) > 780
        ? [
            [790, a],
            [DEN + 40, a],
          ]
        : [[DEN + 40, a]];
    c.face = a;
    this.go('hide', 0);
  }

  goOut() {
    const c = this,
      me = Math.atan2(c.gx, c.gz),
      d = wrap(G.th - me);
    let a = slot(me + clamp(d, -1.1, 1.1));
    if (Math.abs(wrap(a - G.th)) < 0.35) a = slot(a + (d > 0 ? -0.42 : 0.42));
    c.way =
      Math.hypot(c.gx, c.gz) > 720
        ? [[EDGE, slot(me)]]
        : [
            [470, a],
            [EDGE, a],
          ];
    c.face = null;
    this.go('rise', 0);
  }

  prowl(dt, v) {
    const c = this;
    c.pace = 0;
    if (c.hop > 0) {
      c.hop -= dt;
      return false;
    }
    const w = c.way[0];
    let to,
      go = 0;
    if (w) {
      const [x, z] = spot(...w),
        dx = x - c.gx,
        dz = z - c.gz;
      if (Math.hypot(dx, dz) < 34) {
        c.way.shift();
        return false;
      }
      to = Math.atan2(dx, dz);
      go = 1;
    } else to = c.face === null ? Math.atan2(c.gx, c.gz) + Math.PI : c.face;
    if (c.lie > 0.02 && go) {
      c.lie = Math.max(0, c.lie - dt * 3.2);
      return false;
    }
    const e = wrap(to - c.gh),
      m = (go ? 4.6 : 5.2) * dt;
    c.gh = wrap(c.gh + clamp(e, -m, m));
    const q = go ? v * Math.max(0.3, Math.cos(e)) : Math.abs(e) > 0.05 ? 95 : 0;
    c.gx += Math.sin(c.gh) * q * dt * (go ? 1 : 0.25);
    c.gz += Math.cos(c.gh) * q * dt * (go ? 1 : 0.25);
    c.pace = q;
    c.walk += q * dt;
    c.th = Math.atan2(c.gx, c.gz);
    c.y = 30;
    return !go && Math.abs(e) <= 0.05;
  }

  update(dt) {
    if (!naughty || G.won || settle > 0) return;
    const c = this,
      floor = G.mode === 'hold' && G.hold.type === 'floor',
      i = tierAt(G.y),
      gap = G.y - c.y;
    c.t -= dt;
    c.cool = Math.max(0, (c.cool || 0) - dt);
    // it only breaks once he is really standing somewhere else; if he had to come back, it holds
    if (c.brk && G.mode !== 'step' && G.mode !== 'zap') {
      if (G.mode === 'hold') {
        if (G.hold !== c.brk) c.brk.gone = 6;
        c.brk = null;
      } else if (G.mode === 'air' && G.from === c.brk && G.air > 0.5) {
        c.brk.gone = 6;
        c.brk = null;
      }
    }
    if (c.st === 'sleep') {
      c.pace = 0;
      c.lie = Math.min(1, (c.lie || 0) + dt * 1.8);
      if (floor) c.t = CAT.wake;
      else if (c.t <= 0) {
        this.goOut();
        taunt('catUp', 3.4);
        this.meow('wake');
      }
      return;
    }
    if (c.st === 'rise') {
      if (floor) {
        this.goIn();
        return;
      }
      if (this.prowl(dt, 330 * this.rate)) {
        c.th = Math.atan2(c.gx, c.gz);
        c.y = this.lowest;
        c.flip = 0;
        c.dn = false;
        this.go('climb', 0);
      }
      return;
    }
    if (floor && !['swat', 'smug', 'down', 'hide', 'rise'].includes(c.st)) {
      c.side = 0;
      this.go('down', 0);
    }
    // the bell on its collar: quicker the closer it is
    if ((c.ding -= dt) <= 0) {
      const n = this.nearness();
      c.ding = lerp(1.5, 0.24, n);
      if (['climb', 'jump', 'wind', 'hunt'].includes(c.st)) {
        ping(2300 + Math.random() * 160, 0.14, 'sine', 0.015 + 0.06 * n);
        ping(3450, 0.1, 'sine', 0.008 + 0.03 * n);
      }
    }
    const chase = (v, q) => {
      v *= this.rate;
      q *= this.rate;
      const d0 = wrap(G.th - c.th),
        d = this.overlapsPlayer() ? Math.sign(d0) * Math.max(0, Math.abs(d0) - 185 / surf(c.y)) : d0,
        m = (q / surf(c.y)) * dt;
      c.th = wrap(c.th + clamp(d, -m, m));
      c.y += v * dt;
      c.walk += (Math.abs(v) + Math.min((Math.abs(d) / dt) * surf(c.y), q) * 0.6) * dt;
    };
    // caught by the swing: anywhere inside the circle, standing, stepping or in the air
    const inSwing = () => c.aim && G.mode !== 'fall' && span({ th: G.th, y: G.y }, c.aim) <= CAT.range + 1;
    // close enough, above or below: it picks your branch and counts down
    const pounce = () => {
      if (
        ['hold', 'lick'].includes(G.mode) &&
        !(c.cool > 0) &&
        (gap > 0 ? gap <= CAT.reach && gap > 95 : -gap <= CAT.over && -gap > 205) &&
        Math.abs(wrap(G.th - c.th)) * Math.min(surf(G.y), surf(c.y)) < CAT.side &&
        !paused
      ) {
        c.aim = G.hold;
        c.lock = false;
        this.go('wind', CAT.count[i] * (c.seen ? 1 : 1.35));
        c.seen = true;
        c.tick = 99;
        c.wd = 0;
        this.meow('hiss');
      }
    };
    if (['climb', 'coil', 'jump'].includes(c.st)) c.dn = false;
    else if (c.st === 'hunt' || c.st === 'down') c.dn = true;
    if (c.st === 'hunt') {
      // you are below it, so it comes down to you
      if (gap > 40) {
        this.go('climb', 0);
        return;
      }
      if (!c.told) {
        c.told = true;
        taunt('hunt', 3);
        this.meow('wake');
      }
      const far = -gap,
        v =
          far < 215 ? 110 : far < CAT.over - 25 ? 0 : -CAT.hunt[i] * (far > 700 ? 2.2 : far > 420 ? 1.4 : 1);
      chase(v, 128);
      pounce();
    } else if (c.st === 'climb') {
      let v = CAT.speed[i] * (gap > 560 ? 3 : gap > 400 ? 2 : gap > 280 ? 1.35 : 1);
      if (gap < 0) {
        this.go('hunt', 0);
        return;
      }
      if (gap < CAT.reach - 8) v = gap < CAT.reach - 34 ? -110 : 0;
      const n = tiers.findIndex((t, k) => k < 5 && c.y < t.yt - 30 && c.y + v * this.rate * dt >= t.yt - 30);
      if (n >= 0 && gap > CAT.reach + 20) {
        this.go('coil', 0.8);
        c.to = tiers[n + 1].yb + 12;
        return;
      }
      chase(v, c.y < 70 ? 390 : 128);
      c.y = Math.max(this.lowest, c.y);
      pounce();
    } else if (c.st === 'coil') {
      if (c.t <= 0) {
        this.go('jump', 2);
        ping(240, 0.3, 'triangle', 0.1, 620);
      }
    } else if (c.st === 'jump') {
      chase(gap < CAT.reach - 20 ? 0 : 320, 128);
      if (c.y >= c.to || gap < CAT.reach - 20 || c.t <= 0) this.go('climb', 0);
    } else if (c.st === 'wind') {
      const n = Math.ceil(c.t);
      if (n !== c.tick && n > 0) {
        c.tick = n;
        ping(n === 1 ? 990 : 660, 0.12, 'square', 0.07);
      }
      if (G.mode === 'fall') {
        this.go('daze', 0.6);
        return;
      }
      // the swing covers a circle round the branch it picked. Land outside the circle and it has lost you: it looks around, then has to start counting from the top.
      // Jumping out of the top and dropping back in does not count: the countdown keeps going while he is off his feet
      if (['hold', 'lick'].includes(G.mode) && !inSwing()) {
        c.lock = false;
        c.wd = 0;
        this.go('look', CAT.look);
        taunt('lost', 1.6);
        ping(420, 0.22, 'triangle', 0.07, 620);
        return;
      }
      if (!c.lock) {
        const off = wrap(c.th - c.aim.th) * surf(c.y),
          want = (c.wd || (c.wd = Math.sign(off) || 1)) * CAT.beside,
          m = 172 * this.rate * dt;
        c.th = wrap(c.th + clamp(want - off, -m, m) / surf(c.y));
        const goal = c.dn ? c.aim.y + 262 : c.aim.y - 150,
          dy = clamp(goal - c.y, -142 * this.rate * dt, 142 * this.rate * dt);
        c.y = Math.max(this.lowest, c.y + dy);
        c.walk += Math.abs(dy) + Math.min(m, Math.abs(want - off)) * 0.6;
        if (Math.abs(gap) > 430 || floor) {
          c.wd = 0;
          c.misses++;
          this.go('daze', 0.5);
          return;
        }
        if (c.t <= CAT.lock[i]) {
          c.lock = true;
          c.wd = 0;
          ping(1500, 0.16, 'square', 0.09, 900);
        }
      }
      if (c.t <= 0) {
        this.go('swat', 0.2);
        ping(700, 0.2, 'sawtooth', 0.08, 160);
      }
    } else if (c.st === 'swat') {
      if (c.t <= 0) {
        const h = c.aim,
          on = inSwing();
        if (on) this.swat();
        else {
          c.misses++;
          this.go('daze', CAT.daze);
          taunt('miss', 2.8);
          this.meow('miss');
          burst(h, '#b5673a', 12);
          G.shake = calm ? 0 : 7;
          // the branch takes the blow. The ones every climb needs stay up
          if (!h.end && h.row !== 0 && h.type !== 'floor' && h.type !== 'star') c.brk = h;
        }
      }
    } else if (c.st === 'smug') {
      if (c.t <= 0) this.go(floor ? 'down' : gap > 0 ? 'climb' : 'hunt', 0);
    } else if (c.st === 'down') {
      if (!floor) {
        this.go(gap > 0 ? 'climb' : 'hunt', 0);
        return;
      }
      chase(c.y > 500 ? -380 : -200, 60);
      if (c.y <= 205) {
        c.y = 205;
        this.goIn();
      }
    } else if (c.st === 'hide') {
      if (!floor && !(c.hop > 0)) {
        this.goOut();
        return;
      }
      if (this.prowl(dt, 310 * this.rate)) {
        this.go('sleep', CAT.wake);
      }
    } else if (c.t <= 0) this.go('climb', 0);
  }

  /* It never sits on top of him. While he drops past, or if they end up side by side, it swings round the trunk to make room.
     Only a wind-up and the swat itself bring it in close. */
  overlapsPlayer() {
    const c = this,
      lo = c.dn ? c.y - 262 : c.y - 70,
      hi = c.dn ? c.y + 70 : c.y + 235,
      low = G.mode === 'fall' ? G.to.y : G.y;
    return G.y + 112 > lo && low - 18 < hi;
  }

  makeRoom(dt) {
    const c = this;
    if (!naughty || ['sleep', 'hide', 'rise', 'wind', 'swat'].includes(c.st)) {
      c.pv = 0;
      return;
    }
    const R = surf(c.y),
      off = wrap(c.th - G.th) * R,
      room = 178;
    let want = 0;
    if (this.overlapsPlayer() && Math.abs(off) < room) {
      const s =
        Math.abs(off) > 12
          ? Math.sign(off)
          : G.mode === 'fall' && Math.abs(wrap(G.to.th - G.th)) * R > 8
            ? -Math.sign(wrap(G.to.th - G.th))
            : c.as || (c.as = Math.random() < 0.5 ? -1 : 1);
      c.as = s;
      want = s * Math.min(1250, (room - Math.abs(off)) * 18);
    }
    c.pv = (c.pv || 0) + (want - (c.pv || 0)) * Math.min(1, dt * 30);
    if (Math.abs(c.pv) > 1) {
      c.th = wrap(c.th + (c.pv / R) * dt);
      c.walk += Math.abs(c.pv) * 0.5 * dt;
    }
  }

  // you fell without its help: it watches you go, and never gets a free hit
  playerFell() {
    if (!['sleep', 'smug', 'swat', 'down', 'hide', 'rise'].includes(this.st)) this.go('smug', 1.2);
    this.cool = 1.8;
  }
}
const cat = new Cat();
cat.reset();
