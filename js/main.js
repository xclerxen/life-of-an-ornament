/* Starts the game and runs the loop. */
/* ---------- run ---------- */
let last = 0,
  running = true;

const F = { n: 0, t: 0 };

let shade = 0;

// Paused means still: he gets a moment to land, the last picture stays up, and nothing moves until you carry on
let stale = true;

addEventListener('resize', () => {
  stale = true;
});

function frame(ms) {
  if (running) {
    const dtReal = (ms - last) / 1000 || 0,
      dt = Math.min(0.05, dtReal);
    last = ms;
    if (zoom) look.th = wrap(look.th + ((down.has('KeyE') ? 1 : 0) - (down.has('KeyQ') ? 1 : 0)) * 1.3 * dt);
    if (paused && !intro && !G.won) {
      G.shake = 0;
      if (settle > 0) {
        settle -= dt;
        const t = G.time;
        for (let d = dt; d > 0; d -= 1 / 120) update(Math.min(d, 1 / 120));
        G.time = t;
        stale = true;
      }
      if (!stale) {
        requestAnimationFrame(frame);
        return;
      }
      if (settle <= 0) stale = false;
    } else stale = true;
    if (!paused && !zoom) {
      for (let d = dt; d > 0; d -= 1 / 120) update(Math.min(d, 1 / 120));
      keysTick(dt);
    }
    moveCam(dt);
    ren.shadowMap.needsUpdate = (shade ^= 1) === 1;
    draw(ms / 1000);
    tell();
    if (!$('fps').hidden)
      $('fps').dataset.s =
        G.mode +
        ' ' +
        G.hold.type +
        (G.hold.trap || '') +
        ' ' +
        G.hold.id +
        (G.mode === 'step' || G.mode === 'fall'
          ? ' to ' + G.to.type + (G.to.trap || '') + ' ' + G.to.id
          : '') +
        ', height ' +
        Math.round(G.y) +
        (['hold', 'lick'].includes(G.mode) && G.hold.o && !(G.hold.o.visible && there(G.hold))
          ? ' NOT THERE'
          : '');
    F.n++;
    F.t += dtReal;
    if (F.t > 0.5) {
      $('fps').textContent =
        Math.round(F.n / F.t) + ' frames a second, ' + Math.round(quality * 100) + '% sharpness';
      F.n = F.t = 0;
    }
    // on a slow machine, trade sharpness for smoothness
    slow = dt > 0.036 ? slow + 1 : Math.max(0, slow - 2);
    quick = dt < 0.0225 ? quick + 1 : 0;
    if (slow > 60 && quality > 0.66) {
      best = Math.min(best, quality * 0.98);
      quality = Math.max(0.65, quality * 0.87);
      slow = quick = 0;
      size();
    } else if (quick > 240 && quality < best - 0.02) {
      quality = Math.min(best, quality * 1.1);
      quick = 0;
      size();
    }
  }
  requestAnimationFrame(frame);
}

function start(d) {
  if (!ren) {
    $('hint').textContent = 'This browser has 3D graphics turned off, so the game cannot draw.';
    return;
  }
  for (const h of holds) if (h.extra) h.gone = Infinity;
  ren.shadowMap.enabled = !coarse;
  ren.shadowMap.type = THREE.PCFSoftShadowMap;
  ren.shadowMap.autoUpdate = false;
  if (!post) {
    ren.outputEncoding = THREE.sRGBEncoding;
    ren.toneMapping = THREE.ACESFilmicToneMapping;
  }
  size();
  if (d && d.v === 5 && holds[d.i] && !d.won) {
    level = d.level || 1;
    Object.assign(G, { hold: holds[d.i], time: d.t || 0, falls: d.f || 0, stepped: 9 });
    G.th = cam.th = G.hold.th;
    G.y = cam.y = G.hold.y;
    $('intro').hidden = true;
  } else openHelp(true);
  requestAnimationFrame(frame);
}

const hot = window.claude && window.claude.hot;

if (hot && hot.snapshot)
  hot.snapshot(() => ({
    v: 5,
    level: paused ? 2 : level,
    i: firm(G.hold) ? G.hold.id : 0,
    t: G.time,
    f: G.falls,
    won: G.won,
  }));

if (hot && hot.ready) hot.ready(start);
else start(hot && hot.data);
