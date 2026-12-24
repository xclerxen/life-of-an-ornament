/* The reindeer: where he is and what he is doing. */
class Player {
  constructor() {
    this.mode = 'hold';
    this.hold = holds[0];
    this.th = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.dir = 1;
    this.grip = 100;
    this.time = 0;
    this.falls = 0;
    this.rush = 0;
    this.won = false;
    this.thud = 9;
    this.thump = 0;
    this.tilt0 = 0;
    this.offT = 0;
    this.offY = 0;
    this.e0 = 0;
    this.fl0 = 0;
    this.stepped = 0;
    this.leapt = 0;
    this.shake = 0;
    this.air = 0;
    this.queue = null;
    this.bad = 0;
    this.far = 0;
    this.offR = 0;
    this.say = null;
  }

  /* Back to the floor for a new climb. */
  reset() {
    this.thud = 9;
    this.offT = 0;
    this.offY = 0;
    this.offR = 0;
    this.tilt0 = 0;
    this.mode = 'hold';
    this.hold = holds[0];
    this.th = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.dir = 1;
    this.grip = 100;
    this.time = 0;
    this.falls = 0;
    this.rush = 0;
    this.won = false;
    this.queue = null;
    this.say = null;
  }
}
const G = new Player();
