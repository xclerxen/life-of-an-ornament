/* The child who reaches in and grabs an ornament. */
const kid = { state: 'wait', t: 8, ball: null, side: 1, x: 0 };

/* ---------- the child ---------- */
function updateKid(dt) {
  kid.t -= dt;
  if (kid.state === 'wait') {
    if (kid.t > 0 || G.mode === 'fall') return;
    const near = holds
      .filter((h) => h.type === 'ball' && there(h) && span(h, G) < 260)
      .sort((a, b) => span(a, G) - span(b, G));
    if (!near.length) {
      kid.t = 1;
      return;
    }
    kid.ball = near[Math.floor(Math.random() * Math.min(3, near.length))];
    kid.side = Math.random() < 0.5 ? -1 : 1;
    kid.state = 'reach';
    kid.t = 1.4;
    ping(880, 0.12, 'sine', 0.08, 1200);
    setTimeout(() => ping(990, 0.12, 'sine', 0.08, 1400), 130);
  } else if (kid.state === 'reach' && kid.t <= 0) {
    for (const h of holds)
      if (h.type === 'ball') {
        const d = span({ th: h.rth, y: h.ry }, { th: kid.ball.rth, y: kid.ball.ry });
        if (d < 270) h.v -= kid.side * lerp(3.4, 1.3, d / 270);
      }
    if (G.hold === kid.ball && G.mode === 'hold') {
      if (kid.ball.type === 'bell') slip('bellF');
      else G.grip -= 15;
    }
    G.shake = calm ? 0 : 7;
    ping(1500, 0.6, 'sine', 0.12, 1400);
    ping(140, 0.12, 'square', 0.05);
    kid.state = 'back';
    kid.t = 0.8;
  } else if (kid.state === 'back' && kid.t <= 0) {
    kid.state = 'wait';
    kid.t = (naughty ? 3 : 5) + Math.random() * 4;
  }
  if (kid.state === 'reach') {
    const p = 1 - kid.t / 1.4;
    kid.x =
      kid.side *
      lerp(
        760,
        28,
        p < 0.72
          ? smooth(p / 0.72) * 0.86
          : p < 0.88
            ? 0.86 - (0.08 * (p - 0.72)) / 0.16
            : lerp(0.78, 1, (p - 0.88) / 0.12),
      );
  }
  if (kid.state === 'back') kid.x = kid.side * lerp(760, 28, clamp(kid.t / 0.8, 0, 1) ** 2);
}
