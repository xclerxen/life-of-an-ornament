/* Things the whole game shares: the level, what is selected, where you are looking. */
let naughty = true;

let level = 1,
  paused = false;

let drag = null,
  hover = null,
  sel = null,
  kb = !coarse,
  eyes = false,
  look = { th: 0, y: 0 };

const bits = [];

let settle = 0;
