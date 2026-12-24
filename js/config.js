/* Numbers you can tune, and small maths helpers. Start here to change how the game feels. */
/* The climb is simulated on the tree's surface, unrolled: th is the angle round the trunk, y is height.
   Radius comes from surf(y), so stepping and leaping stay simple while the picture is fully 3D. */
const TUNE = {
  maxReach: 150,
  gravity: 1200,
  maxLeap: 840,
  pull: 150,
  swing: 9,
  damp: 0.42,
  ballBoost: 0.85,
  thinLife: 2,
  deadCost: 42,
};

const $ = (i) => document.getElementById(i),
  cv = $('c'),
  TAU = Math.PI * 2;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (t) => t * t * (3 - 2 * t);

const wrap = (a) => {
  a = (a + Math.PI) % TAU;
  return (a < 0 ? a + TAU : a) - Math.PI;
};

const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  coarse = matchMedia('(pointer:coarse)').matches;

let seed = 11;

const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  },
  rr = (a, b) => a + (b - a) * rnd();

/* ---------- moves ---------- */
const GRIP = 1 / 1.331,
  cost = (d) => (5 + 48 * (d / TUNE.maxReach) ** 3) * GRIP;

/* The most one leap can give. Inside a rung it is a hop of about one branch; only the top of a rung gives enough to clear the gap. */
const HOP = 640,
  LEAP = 815,
  maxLeap = () => {
    const t = tiers[G.hold.t];
    return !t || G.hold.t > 4 ? HOP : lerp(HOP, LEAP, smooth(clamp((G.hold.y - (t.yt - 120)) / 70, 0, 1)));
  };

/* Candy cane. Land on one and he has to lick it: stuck for a moment, then a sugar rush of quick steps and endless grip.
   Pick a branch meanwhile and he steps to it as soon as he is done. Hold Space and he goes straight on to charge his leap. A licked cane grows back after 15 seconds. */
const LICK = 1.4,
  RUSH = 2;

/* ---------- the cat ----------
   Naughty only. It sleeps under the tree and wakes a few seconds after you leave the floor. Then it climbs after you, faster in every section.
   If you end up below it, it turns round and climbs down after you, head first.
   Close enough, it picks a spot and counts down. Its swing covers a circle round that spot. Get out of the circle and it loses you, looks around, and starts again.
   Stay, and it swats you down about one section.
   cat.y is its hips; its paws reach REACH above that. */
const CAT = {
  wake: 5,
  pace: 1.15, // turn this one number to make the whole cat faster or slower. 1 is the gentle version
  topPace: 1.07, // on top of that, while he is on the last two rungs. 1 is no extra
  speed: [26, 29, 32, 35, 38, 41],
  count: [2.76, 2.64, 2.52, 2.34, 2.16, 2.04],
  lock: [1.02, 0.96, 0.9, 0.84, 0.78, 0.72],
  side: 205,
  beside: 112,
  range: 150,
  reach: 188,
  over: 305,
  daze: 3,
  look: 1.3,
  smug: 3,
  hunt: [69, 75, 81, 87, 93, 99],
  back: 300,
  drop: 532,
};

/* ---------- simulation ---------- */
const LEN = 62;

const WALK = 230,
  STRIDE = 17,
  GAIT = WALK / (STRIDE * 4);

// On Naughty, how often the white ring starts on a bad branch when he lands. 0 is always honest, 1 is always a trick
const LIES = 0.8;
