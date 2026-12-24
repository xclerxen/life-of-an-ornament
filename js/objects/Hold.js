/* One thing he can stand on: a log, leaf, bauble, bell, present, flower or candy cane. */
class Hold {
  /* Every property a hold can ever have is set here, so none can be forgotten. */
  constructor(id, type, th, y, t) {
    this.id = id;
    this.type = type; // firm (log), thin (leaf), ball, bell, present, flower, candy, floor or star
    this.t = t; // which rung it is on, from 0
    this.rth = wrap(th); // where it belongs: the angle round the tree
    this.ry = y; // ... and the height
    this.trap = null; // wire (blinking lights), shy (only pretending) or dodge
    this.o = null; // its 3D model, filled in by rendering/tree.js
    this.clear();
    this.s = rnd(); // its own dice roll, for small differences in looks and timing
  }

  /* Back to how it starts. The constructor uses it too, so a new hold and a restarted one are always the same. */
  clear() {
    this.th = this.rth; // where it is right now
    this.y = this.ry;
    this.a = 0; // swing angle
    this.v = 0; // swing speed
    this.vx = 0;
    this.vy = 0;
    this.life = TUNE.thinLife; // seconds before a leaf snaps
    this.gone = 0; // seconds until it comes back. 0 means it is here
    this.grow = 0; // 1 while it is growing back, down to 0
    this.ring = 0; // how hard a bell is ringing
    this.sink = 0; // how long he has stood on a fake log
    this.mv = 0;
    this.done = false;
    this.lit = false;
  }

  reset() {
    const { vx, vy } = this;
    this.clear();
    this.vx = vx;
    this.vy = vy;
    if (this.licked) {
      this.licked = false;
      this.o.traverse((o) => {
        if (o.isMesh && o.userData.solid && this.mat) o.material = this.mat;
      });
    }
    if (this.extra) this.gone = Infinity;
    if (this.trap === 'wire') this.clk = this.s * 3;
  }

  /* How much of it there is, from 0 to 1. The drawing uses this as its size. */
  get amount() {
    if (this.gone)
      return this.trap === 'shy' ? clamp((this.gone - 6.8) / 0.2, 0, 1) : clamp(1 - this.gone, 0, 1);
    return this.grow ? smooth(1 - this.grow) : 1;
  }

  /* The one rule for "is it there?". The rings, stepping, leaping and landing all ask this. */
  get exists() {
    return this.type === 'floor' || (!!this.o && !this.gone && this.amount > 0.6);
  }
}
const there = (h) => !!h && h.exists;

const HANG = ['ball', 'flower', 'present', 'bell', 'candy'],
  hang = (h) => HANG.includes(h.type),
  BLOOM = 3;

const trap = (h) => (naughty ? h.trap : null);

// 0 lit, 1 flickering, 2 dark and live
const wire = (h) => {
  const l = h.T - h.clk;
  return l > 1.65 ? 0 : l > 0.7 ? 1 : 2;
};

const firm = (h) => h.type === 'firm' || h.type === 'floor' || h.type === 'star';

// a branch that is only pretending cannot keep still: a short shiver every couple of seconds
const wiggle = (h, t) => {
  const u = (((t + h.th * 3) % 2.4) + 2.4) % 2.4;
  return u < 0.55 ? Math.sin(u * (calm ? 18 : 36)) * Math.sin((u / 0.55) * Math.PI) * 0.17 : 0;
};
