# Life of an Ornament

A 3D browser game. You are a reindeer climbing a giant Christmas tree while a cat hunts you. Vibe-coded with Opus 5.6 for this jolly season. 

**Play it:** https://xclerxen.github.io/life-of-an-ornament/

## Run it on your computer

From this folder, start a small local server:

    python3 -m http.server

Then go to http://localhost:8000

## Where things are

| File | What it does |
|---|---|
| `js/config.js` | **Start here.** Numbers you can tune: jump power, grip, cat speed, countdown, swing range |
| `js/objects/Hold.js` | `class Hold`: anything he can stand on. Owns the one rule for "is it there?" (`exists`) |
| `js/objects/Player.js` | `class Player`: the reindeer's state |
| `js/objects/Cat.js` | `class Cat`: hunting, countdown, swing, den |
| `js/objects/Child.js` | The child who grabs ornaments |
| `js/objects/layout.js` | Decides where every branch and ornament goes |
| `js/physics/movement.js` | Stepping, leaping, reach, grip cost |
| `js/physics/collision.js` | Landing, falling, and predicting where a leap ends |
| `js/game.js` | Restart, levels, winning, and one tick of the game |
| `js/state.js` | Things everything shares: level, selection, view |
| `js/rendering/` | Room, tree, reindeer, cat, camera, effects, and drawing a frame |
| `js/ui/` | Keyboard and mouse, words on screen, menus |
| `js/audio.js` | Music and sound effects |
| `js/main.js` | Starts it all and runs the loop |
| `models/` | 3D models exported from Blender |
| `assets/` | Pictures and music |

## Short names you will see everywhere

| Name | Meaning |
|---|---|
| `G` | The player (`new Player()`) |
| `h`, `holds` | One hold, and all of them |
| `th`, `y` | Position on the tree: angle round it, and height |
| `t` | Which rung, from 0 |
| `surf(y)` | How wide the tree is at height `y` |
| `sel` | The branch with the white ring |
| `G.pred` | The branch he will land on |

## Good to know

The files in `js/` are plain scripts, not modules. They run in the order listed in `index.html` and share their names. If you move one, keep the order.

## Credits

- [Three.js](https://threejs.org) (MIT). Models made in Blender. Code and models made with Claude.
- Music: "Dance of the Sugar Plum Fairy" by Tchaikovsky, performed by Kevin MacLeod ([incompetech.com](https://incompetech.com)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Volume raised and end trimmed.
