/* Buttons, the instructions page and the sound settings. */
// what is really on screen, not just which view was picked: zooming out or Full tree takes you out of his eyes
const seeing = () => eyes && !zoom && lens.to > -0.15,
  home = () => {
    lens.to = Math.max(0, lens.to);
    if (zoom) $('far').click();
  },
  again = () => {
    wake();
    reset();
    home();
    for (const b of ['again', 'replay', 'redo']) $(b).blur();
  };

$('again').onclick = $('replay').onclick = again;

$('view').onclick = () => {
  if (seeing()) eyes = false;
  else {
    eyes = true;
    home();
  }
  look.th = look.y = 0;
  $('view').blur();
};

$('on').onclick = () => {
  $('done').hidden = true;
  paused = false;
  level = 2;
  G.grip = 100;
  $('on').blur();
};

$('redo').onclick = again;

$('far').onclick = () => {
  zoom = !zoom;
  zoomAt = performance.now();
  drag = null;
  space = 0;
  look.th = wrap(look.th) * (zoom ? 1 : 0);
  look.y = 0;
  $('far').textContent = zoom ? 'Back to climbing' : 'Full tree';
};

$('mode').onclick = () => {
  naughty = !naughty;
  $('mode').textContent = naughty ? 'Naughty' : 'Nice';
  wake();
  reset();
};

// one button, three settings: everything, no music, silent
function sound(m, q) {
  music = m;
  muted = q;
  begun = true;
  for (const k of ['mute', 'isound']) $(k).textContent = q ? 'Sound off' : m ? 'Sound on' : 'Music off';
  $('hush').textContent = q ? 'Unmute' : 'Mute everything';
  tune();
}

$('isound').onclick = () => (muted ? sound(true, false) : music ? sound(false, false) : sound(false, true));

/* The instruction page. It opens the game with the reindeer standing beside it, and comes back over the climb from the How to play button or H. */
let intro = false;

function openHelp(first) {
  $('mix').hidden = true;
  $('mute').setAttribute('aria-expanded', false);
  intro = !!first;
  paused = true;
  drag = null;
  space = 0;
  down.clear();
  gaze.on = false;
  $('intro').className = first ? '' : 'mid';
  $('intro').hidden = false;
  $('play').textContent = first ? 'Start climbing' : 'Back to climbing';
  $('imode').hidden = !first;
  document.querySelector('header').style.visibility = $('low').style.visibility = 'hidden';
  $('pages').scrollTop = 0;
  $('play').focus();
}

function closeHelp() {
  $('intro').hidden = true;
  document.querySelector('header').style.visibility = $('low').style.visibility = '';
  intro = false;
  paused = false;
  $('play').blur();
  wake();
}

$('play').onclick = closeHelp;

$('help').onclick = () => {
  if (!paused && !G.won) openHelp(false);
};

/* Volumes and your own song are remembered in this browser only. */
let songUrl = null;

const keep = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
  kept = (k, d) => {
    try {
      const v = localStorage.getItem(k);
      return v === null ? d : +v;
    } catch (e) {
      return d;
    }
  };

const setM = (v) => {
    player.volume = clamp((v / 100) ** 2 * (songUrl ? 0.52 : 0.8), 0, 1);
    $('volm').value = $('mixm').value = v;
    $('outm').textContent = v;
  },
  setF = (v) => {
    FX = (v / 100) ** 2 * 4.4;
    $('volf').value = $('mixf').value = v;
    $('outf').textContent = v;
  };

setM(kept('ibex-music', 50));

setF(kept('ibex-fx', 80));

$('volm').oninput = $('mixm').oninput = (e) => {
  setM(+e.target.value);
  keep('ibex-music', e.target.value);
  sound(true, false);
};

$('volf').oninput = $('mixf').oninput = (e) => {
  setF(+e.target.value);
  keep('ibex-fx', e.target.value);
};

$('volf').onchange = $('mixf').onchange = () => {
  wake();
  ping(880, 0.25, 'sine', 0.12, 1320);
};

/* The Sound button opens the sliders over the climb. The game carries on; a click anywhere on the tree puts them away. */
const mixer = (on) => {
  $('mix').hidden = !on;
  $('mute').setAttribute('aria-expanded', on);
  if (on) {
    const b = $('mute').getBoundingClientRect();
    $('mix').style.top = b.bottom + 10 + 'px';
  }
};

$('mute').onclick = () => {
  wake();
  mixer($('mix').hidden);
};

$('hush').onclick = () => {
  sound(true, !muted);
  $('hush').blur();
};

for (const k of ['mixm', 'mixf']) $(k).addEventListener('pointerup', (e) => e.target.blur());

cv.addEventListener('pointerdown', () => mixer(false));

const shelf = (mode, f) =>
  new Promise((ok, no) => {
    try {
      const q = indexedDB.open('ibex-reindeer', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('song');
      q.onerror = () => no(q.error);
      q.onsuccess = () => {
        try {
          const t = q.result.transaction('song', mode),
            z = f(t.objectStore('song'));
          t.oncomplete = () => {
            ok(z && z.result);
            q.result.close();
          };
          t.onerror = t.onabort = () => no(t.error);
        } catch (e) {
          no(e);
        }
      };
    } catch (e) {
      no(e);
    }
  });

const say = (t) => {
  $('songname').textContent = t;
};

function useSong(f, quiet) {
  const url = URL.createObjectURL(f),
    old = songUrl;
  songUrl = url;
  player.src = url;
  setM(+$('volm').value);
  $('unpick').hidden = false;
  say('Playing: ' + f.name);
  player.onerror = () => {
    if (songUrl !== url) return;
    backToFairy();
    say('That file would not play. Try an MP3 or M4A.');
  };
  if (old) URL.revokeObjectURL(old);
  if (!quiet) begun = true;
  tune();
}

function backToFairy() {
  if (songUrl) URL.revokeObjectURL(songUrl);
  songUrl = null;
  player.onerror = null;
  player.src = 'assets/sugarplum.mp3';
  setM(+$('volm').value);
  $('unpick').hidden = true;
  say('Playing: Dance of the Sugar Plum Fairy');
  tune();
  shelf('readwrite', (o) => o.delete('mine')).catch(() => {});
}

$('pick').onclick = () => $('file').click();

$('unpick').onclick = backToFairy;

$('file').onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  useSong(f);
  shelf('readwrite', (o) => o.put({ blob: f, name: f.name }, 'mine')).catch(() => {
    say('Playing: ' + f.name + '. This browser will not remember it, so pick it again next time.');
  });
};

shelf('readonly', (o) => o.get('mine'))
  .then((v) => {
    if (v && v.blob && !songUrl) useSong(new File([v.blob], v.name, { type: v.blob.type }), true);
  })
  .catch(() => {});

$('imode').onclick = () => {
  naughty = !naughty;
  $('mode').textContent = $('imode').textContent = naughty ? 'Naughty' : 'Nice';
  reset();
  paused = stale = true;
};
