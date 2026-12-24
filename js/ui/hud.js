/* Words on the screen: height, grip bar and hints. */
/* ---------- words ---------- */
const falls = () => (G.falls === 0 ? 'no falls' : G.falls === 1 ? '1 fall' : G.falls + ' falls'),
  clock = () => Math.floor(G.time / 60) + ':' + String(Math.floor(G.time % 60)).padStart(2, '0');

const TEXT = {
  start: 'Tap a branch to step onto it. Drag the background to look around.',
  read: 'Look before you step. Not every branch will hold you.',
  bad: 'Rotten. Look for grey, bare wood.',
  far: 'Too far to step.',
  leap: 'Gap ahead. Pull back on the reindeer, then let go to leap.',
  leapEyes: 'Gap ahead. Pull down from the bottom of the screen, then let go to leap.',
  startK:
    'W A S D picks a branch, S goes down, Space steps onto it. Hold Ctrl to look around, scroll to zoom.',
  floorK: 'A and D walk around the tree. Space climbs onto the ringed branch.',
  noneK: 'Nothing in reach from here. Walk with A and D.',
  readK: 'Dark green is scenery. Brighter branches are for climbing, but not all will hold you.',
  leapK:
    'Gap ahead. Hold Space to charge, A and D to aim, let go to leap. Scroll to zoom out and see the landing.',
  gripF: 'Out of grip. Rest on solid wood, or find a flower.',
  thinF: 'It snapped. Thin branches only hold for a moment.',
  farF: 'You dropped too far to catch anything.',
  flowerF: 'The flower wilted under you.',
  bellF: 'You rang the bell. The child came.',
  flower: 'Grip refilled. It wilts in three seconds.',
  present: 'Springy. Leaps from here go further and cost nothing.',
  bell: 'That rang. The child is on the way.',
  zoom: 'The whole tree. The white ring is you. Q and E turn it, Z goes back. Scroll to zoom.',
  charge: 'Let go to leap. Press S to cancel.',
  candy: 'Candy cane!',
  caneDone: 'Already licked. It grows back in a moment, so move.',
  lick: 'Mmm. Cannot stop licking.',
  rush: 'Sugar rush! Quick steps, endless grip.',
  dodge: 'It moved. How rude.',
  shy: 'This log is only pretending. Do not stay!',
  sink: 'It ducked. You looked too comfortable.',
  hunt: 'It is coming down after you! Go sideways, round the tree.',
  catUp: 'Something under the tree just woke up.',
  lost: 'You got out! It is looking around.',
  wind: 'Get out of the red circle before it fills!',
  windNow: 'NOW! Get out of the circle!',
  miss: 'Missed! The cat needs 3 seconds to recover.',
  caught: 'Swatted. The cat watches you go, very pleased.',
  zap: 'Electrocuted! Never stay when the lights go out.',
  wiredLeap: 'Live wire! Hold Space and leap before the lights go out.',
  flick: 'The lights are flickering. Get off.',
  wired: 'Wired branch. Be gone before the lights go out.',
  thin: 'It is bending. Get off before it snaps.',
  ball: 'Wait for the swing, then leap with it.',
  kid: 'Small child incoming.',
};

function tell() {
  {
    const w = seeing() ? '3rd person view' : 'Reindeer view';
    if ($('view').textContent !== w) $('view').textContent = w;
  }
  $('height').textContent =
    (level === 1 ? 'Level 1: ' : '') +
    Math.round(clamp(G.y / (level === 1 ? FINISH.ry : STAR.y), 0, 1) * 100) +
    '%';
  $('sub').textContent = clock() + ', ' + falls();
  $('bar').style.width = G.grip + '%';
  $('bar').style.background =
    G.rush > 0 ? '#ff8fbd' : G.grip > 50 ? '#fff1d6' : G.grip > 25 ? '#ffc65c' : '#ff5a4d';
  const nx = kb ? sel : hover,
    c =
      G.mode !== 'hold' || G.rush > 0
        ? 0
        : drag && drag.leap
          ? GRIP * leapCost(drag.pow)
          : !drag && nx && canReach(nx)
            ? price(nx)
            : 0,
    u = Math.min(c, G.grip),
    sp = $('spend');
  sp.style.width = u + '%';
  sp.style.left = G.grip - u + '%';
  sp.style.background = c >= G.grip ? '#ff3b30' : '#e07a1f';
  const h = G.hold,
    t = tiers[h.t];
  let k = '';
  if (!G.won) {
    if (zoom) k = performance.now() - zoomAt < 4500 ? 'zoom' : '';
    else if (drag && drag.key) k = 'charge';
    else if (G.say) k = G.say;
    else if (G.mode === 'hold' && trap(h) === 'wire')
      k = wire(h) ? 'flick' : t && h.y > t.yt - 40 && h.t < 5 ? 'wiredLeap' : 'wired';
    else if (G.mode === 'hold' && TEXT[h.type] && hang(h) && h.type !== 'ball')
      k = h.type === 'candy' && h.licked ? 'caneDone' : h.type;
    else if (G.bad) k = 'bad';
    else if (G.far) k = 'far';
    else if (kid.state === 'reach') k = 'kid';
    else if (G.mode === 'hold' && h.type === 'thin') k = 'thin';
    else if (G.mode === 'hold' && h.type === 'ball') k = 'ball';
    else if (kb && G.mode === 'hold' && h.type === 'floor') k = sel ? 'floorK' : 'noneK';
    else if (G.stepped < 1) k = 'start';
    else if (G.stepped < 3) k = 'start';
    else if (G.mode === 'hold' && t && h.t < 5 && h.y > t.yt - 40) k = inside() ? 'leapEyes' : 'leap';
    else if (G.stepped < 7) k = 'read';
  }
  if (kb) k = { start: 'startK', read: 'readK', leap: 'leapK', leapEyes: 'leapK' }[k] || k;
  tellCat();
  if (!zoom && !G.won && !paused && naughty && cat.st === 'wind') k = cat.lock ? 'windNow' : 'wind';
  const e = $('hint');
  if (k && e.textContent !== TEXT[k]) e.textContent = TEXT[k];
  e.style.opacity = k ? 1 : 0;
}
