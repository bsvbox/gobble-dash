// The screenshot scenes behind ?shot=start|play|zone|end. Each one plays the real
// rules forward from a fresh world for a fixed stretch, steered by a simple
// autopilot (jump the fences and ovens in time, slide under the hanging knives),
// so the frame is what a short game really looks like and the same seed always
// gives the same frame. The play pilot looks well ahead and survives; the end
// pilot reacts late, so it is caught, as a hurried player is.

import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_OVER, KIND_KNIFE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const ZONE_TARGET_M = 1050;
const ZONE_LIMIT_SECONDS = 200;
const END_LIMIT_SECONDS = 600;

/** Seconds before contact the autopilot reacts to an obstacle: a jump takes 0.9 s
 * in the air, so 0.38 s puts the turkey near the top of its arc as it reaches the
 * obstacle and leaves room for the obstacle's whole width to pass under it; the
 * end pilot reacts at 0.10 s, far too late, and gets caught. A slide lasts
 * 0.45 s, so it starts 0.18 s before the knife arrives and still covers the
 * knife's whole pass under the turkey. */
const TIME_PLAY = 0.38;
const TIME_END = 0.1;
const SLIDE_PLAY = 0.18;
const SLIDE_END = 0.08;

/** The nearest active obstacle ahead of the turkey, or null. */
function nearestAhead(state) {
  let best = null;
  for (let index = 0; index < state.things.length; index += 1) {
    const thing = state.things[index];
    if (!thing.active || thing.kind > 4) continue;
    if (thing.x + thing.width < state.turkey.x) continue;
    if (best === null || thing.x < best.x) best = thing;
  }
  return best;
}

/** Jump or slide in time for the nearest obstacle; returns { jump, slide }. */
function autopilot(state, timeToReact, slideLead) {
  const thing = nearestAhead(state);
  const turkey = state.turkey;
  if (thing === null) return { jump: false, slide: false };
  const gapPx = thing.x - (turkey.x + turkey.width);
  const seconds = gapPx / Math.max(1, state.speed);
  if (thing.kind === KIND_KNIFE) {
    // The knife hangs at head height: slide under it once it is close.
    return { jump: false, slide: seconds < slideLead };
  }
  // Jump it: react when the obstacle is timeToReact seconds away. A jump cancels
  // a slide (the world resets sliding on jump), so a fence right behind a knife
  // still gets jumped.
  const jumpNow = seconds < timeToReact && turkey.grounded;
  return { jump: jumpNow, slide: false };
}

/**
 * Set `world` to the named scene (start, play, zone or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'zone' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'zone' ? ZONE_LIMIT_SECONDS : PLAY_SECONDS;
  const timeToReact = name === 'end' ? TIME_END : TIME_PLAY;
  const slideLead = name === 'end' ? SLIDE_END : SLIDE_PLAY;
  let events = 0;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (name === 'zone' && world.state.distance >= ZONE_TARGET_M) break;
    const pilot = autopilot(world.state, timeToReact, slideLead);
    events = world.step(STEP, pilot.jump, pilot.slide, false);
    if (events & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

export { FIELD, TURKEY };
