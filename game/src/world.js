// Gobble Dash rules and state, with no drawing and no browser in it: the turkey's
// run, the farmer chasing from behind, obstacles and pickups scrolling in from the
// right, zones every 500 m, score, lives and the gap that decides caught or escaped.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react (and play sounds) without the world knowing about screens.
// Nothing here allocates after createWorld returns.

import { FIELD, GAP, LIVES, OBSTACLE, PICKUP, PX_PER_M, SPEED, STEP, TURKEY, WIN_DISTANCE, ZONES } from './config.js';

export const KIND_FENCE = 0;
export const KIND_OVEN = 1;
export const KIND_KNIFE = 2;
export const KIND_PUMPKIN = 3;
export const KIND_SCARECROW = 4;
export const KIND_CORN = 5;
export const KIND_WING = 6;
export const KIND_HAY = 7;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_WING = 4;
export const EVENT_HAY = 8;
export const EVENT_OVER = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_ZONE = 64;

const OBSTACLE_KINDS = [KIND_FENCE, KIND_OVEN, KIND_KNIFE, KIND_PUMPKIN, KIND_SCARECROW];
const OBSTACLE_DEFS = [
  OBSTACLE.fence,
  OBSTACLE.oven,
  OBSTACLE.knife,
  OBSTACLE.pumpkin,
  OBSTACLE.scarecrow,
];

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x,
    y: FIELD.groundY - TURKEY.height,
    width: TURKEY.width,
    height: TURKEY.height,
    vy: 0,
    grounded: true,
    sliding: 0,
    invulnerable: 0,
    runPhase: 0,
  };
  const things = [];
  for (let index = 0; index < 48; index += 1) {
    things.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, passed: false, spin: 0 });
  }
  const particles = [];
  for (let index = 0; index < 40; index += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#ffffff' });
  }
  const state = {
    turkey,
    things,
    particles,
    score: 0,
    distance: 0,
    lives: LIVES,
    gap: GAP.start,
    zone: 0,
    speed: SPEED.start,
    elapsed: 0,
    obstacleTimer: 1.1,
    spawnGap: 0,
    pickupTimer: PICKUP.interval,
    wingTimer: 0,
    shield: false,
    over: false,
    escaped: false,
    scroll: 0,
  };

  function freeThing() {
    for (let index = 0; index < things.length; index += 1) if (!things[index].active) return things[index];
    return null;
  }

  function freeParticle() {
    for (let index = 0; index < particles.length; index += 1) if (!particles[index].active) return particles[index];
    return null;
  }

  function burst(x, y, count, color, speed) {
    for (let index = 0; index < count; index += 1) {
      const p = freeParticle();
      if (p === null) return;
      p.active = true;
      p.x = x;
      p.y = y;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v - 60;
      p.maxLife = 0.5 + random() * 0.5;
      p.life = p.maxLife;
      p.size = 2 + random() * 4;
      p.color = color;
    }
  }

  function zoneIndex(distance) {
    let zone = 0;
    for (let index = 0; index < ZONES.length; index += 1) {
      if (distance >= ZONES[index].from) zone = index;
    }
    return zone;
  }

  function reset() {
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.sliding = 0;
    turkey.invulnerable = 0;
    turkey.runPhase = 0;
    for (const thing of things) thing.active = false;
    for (const p of particles) p.active = false;
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.gap = GAP.start;
    state.zone = 0;
    state.speed = SPEED.start;
    state.elapsed = 0;
    state.obstacleTimer = 1.1;
    state.pickupTimer = PICKUP.interval;
    state.spawnGap = 0;
    state.wingTimer = 0;
    state.shield = false;
    state.over = false;
    state.escaped = false;
    state.scroll = 0;
  }

  function spawnObstacle() {
    const thing = freeThing();
    if (thing === null) return;
    const kind = OBSTACLE_KINDS[Math.floor(random() * OBSTACLE_KINDS.length)];
    const def = OBSTACLE_DEFS[kind];
    thing.active = true;
    thing.kind = kind;
    thing.width = def.width;
    thing.height = def.height;
    thing.x = FIELD.width + 40;
    // The knife hangs low: its blade tip reaches y 600, where a standing turkey's
    // head is, while a sliding turkey (top at 610) passes under it.
    thing.y = kind === KIND_KNIFE ? FIELD.groundY - 170 : FIELD.groundY - def.height;
    thing.passed = false;
    thing.spin = 0;
  }

  function spawnPickup() {
    const thing = freeThing();
    if (thing === null) return;
    const roll = random();
    const kind = roll < 0.62 ? KIND_CORN : roll < 0.82 ? KIND_WING : KIND_HAY;
    const def = kind === KIND_CORN ? PICKUP.corn : kind === KIND_WING ? PICKUP.wing : PICKUP.hay;
    thing.active = true;
    thing.kind = kind;
    thing.width = def.width ?? def.size;
    thing.height = def.height ?? def.size;
    thing.x = FIELD.width + 40;
    // Corn floats at jump height or on the ground; wings fly high, hay sits on the ground.
    thing.y = kind === KIND_WING
      ? FIELD.groundY - 220 - random() * 60
      : kind === KIND_CORN
        ? (random() < 0.5 ? FIELD.groundY - 150 : FIELD.groundY - thing.height - 4)
        : FIELD.groundY - thing.height;
    thing.passed = false;
    thing.spin = 0;
  }

  function obstacleInterval() {
    const level = Math.floor(state.distance / 100);
    return Math.max(OBSTACLE.minInterval, OBSTACLE.spawnInterval * OBSTACLE.intervalScale ** Math.min(level, 8));
  }

  /**
   * One fixed step. `jump` starts a jump when grounded, `slide` starts (or holds) a
   * slide. With `harmless` set (the title screen's backdrop) the turkey runs, things
   * scroll by and nothing touches it, scores or ends the run.
   */
  function step(dt, jump, slide, harmless) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;

    const boost = state.wingTimer > 0 ? SPEED.wingBoost : 1;
    const targetSpeed = Math.min(SPEED.max, SPEED.start + SPEED.per100m * Math.floor(state.distance / 100));
    state.speed = targetSpeed * boost;
    const dx = state.speed * dt;
    state.distance += dx / PX_PER_M;
    state.scroll += dx;
    turkey.runPhase += dt * (state.speed / 40);

    if (state.wingTimer > 0) state.wingTimer = Math.max(0, state.wingTimer - dt);
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    if (turkey.sliding > 0) turkey.sliding = Math.max(0, turkey.sliding - dt);

    // Jump and slide.
    if (jump && turkey.grounded) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.grounded = false;
      turkey.sliding = 0;
    }
    if (slide && turkey.grounded) turkey.sliding = TURKEY.slideTime;
    if (!turkey.grounded) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= FIELD.groundY - TURKEY.height) {
        turkey.y = FIELD.groundY - TURKEY.height;
        turkey.vy = 0;
        turkey.grounded = true;
        burst(turkey.x + 10, FIELD.groundY, 4, '#c9b18a', 90);
      }
    }

    // Dust while running on the ground.
    if (turkey.grounded && Math.floor(state.elapsed * 30) !== Math.floor((state.elapsed - dt) * 30)) {
      const p = freeParticle();
      if (p !== null) {
        p.active = true;
        p.x = turkey.x + 6;
        p.y = FIELD.groundY - 2;
        p.vx = -state.speed * 0.25;
        p.vy = -30 - random() * 40;
        p.maxLife = 0.4;
        p.life = 0.4;
        p.size = 3;
        p.color = '#d8c9a8';
      }
    }

    // Zones.
    const zone = zoneIndex(state.distance);
    if (zone !== state.zone) {
      state.zone = zone;
      if (!harmless) events |= EVENT_ZONE;
    }

    // Escape: the run is won at WIN_DISTANCE.
    if (!harmless && state.distance >= WIN_DISTANCE) {
      state.escaped = true;
      state.over = true;
      state.score += 500;
      events |= EVENT_ESCAPED | EVENT_OVER;
      return events;
    }

    // Spawning: the timer sets the pace, but a new obstacle only appears once the
    // previous one has scrolled at least 430 px away, so a jump always has room to land.
    state.spawnGap += dx;
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0 && state.spawnGap >= 430) {
      spawnObstacle();
      state.spawnGap = 0;
      state.obstacleTimer += obstacleInterval();
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer += PICKUP.interval + random() * PICKUP.intervalJitter;
    }

    const box = {
      x: turkey.x + 6,
      y: turkey.sliding > 0 ? FIELD.groundY - TURKEY.slideHeight : turkey.y + 4,
      width: turkey.width - 12,
      height: turkey.sliding > 0 ? TURKEY.slideHeight : TURKEY.height - 4,
    };

    for (let index = 0; index < things.length; index += 1) {
      const thing = things[index];
      if (!thing.active) continue;
      thing.x -= dx;
      if (thing.kind === KIND_PUMPKIN) thing.spin += dt * 6;
      if (thing.x + thing.width < -20) {
        thing.active = false;
        continue;
      }
      if (harmless) continue;
      // Passed cleanly: a dodge bonus for obstacles.
      if (!thing.passed && thing.x + thing.width < turkey.x) {
        thing.passed = true;
        if (thing.kind <= KIND_SCARECROW) {
          state.score += OBSTACLE.dodgePoints;
          state.gap = Math.min(GAP.max, state.gap + 0.5);
        }
      }
      if (!overlaps(thing, box)) continue;
      if (thing.kind === KIND_CORN) {
        thing.active = false;
        state.score += PICKUP.corn.points;
        state.gap = Math.min(GAP.max, state.gap + GAP.cornGain);
        events |= EVENT_CORN;
      } else if (thing.kind === KIND_WING) {
        thing.active = false;
        state.score += PICKUP.wing.points;
        state.wingTimer = SPEED.wingTime;
        state.gap = Math.min(GAP.max, state.gap + GAP.wingGain);
        events |= EVENT_WING;
      } else if (thing.kind === KIND_HAY) {
        thing.active = false;
        state.shield = true;
        events |= EVENT_HAY;
      } else if (turkey.invulnerable === 0) {
        thing.active = false;
        if (state.shield) {
          // The hay disguise takes the hit instead of the turkey.
          state.shield = false;
          turkey.invulnerable = TURKEY.invulnerable;
          burst(turkey.x + 30, turkey.y + 20, 10, '#e0b64f', 160);
          events |= EVENT_HIT;
        } else {
          state.lives -= 1;
          state.gap = Math.max(0, state.gap - GAP.hitLoss);
          turkey.invulnerable = TURKEY.invulnerable;
          burst(turkey.x + 30, turkey.y + 20, 12, '#e5534b', 200);
          events |= EVENT_HIT;
          if (state.lives === 0 || state.gap <= 0) {
            state.over = true;
            events |= EVENT_OVER;
            break;
          }
        }
      }
    }

    // Particles.
    for (let index = 0; index < particles.length; index += 1) {
      const p = particles[index];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }

    return events;
  }

  reset();
  return { state, reset, step, burst };
}

export { STEP };
