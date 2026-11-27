// Everything on screen, and nothing else: the renderer paints a state, never
// changes one. The playfield is a fixed 1280x720 logical area scaled to the
// canvas; the farmer's x follows the gap, the palette follows the zone, and the
// title / paused / over screens are overlays drawn over the same world.

import { FIELD, PALETTE, TURKEY, ZONES } from './config.js';
import { KIND_CORN, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN, KIND_PUMPKIN, KIND_SCARECROW, KIND_WING } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawSky(zone, scroll, time) {
    const z = ZONES[zone];
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, z.skyTop);
    grad.addColorStop(1, z.sky);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun.
    ctx.fillStyle = z.light;
    ctx.globalAlpha = 0.9;
    ellipse(ctx, 1120, 110, 46, 46);
    ctx.globalAlpha = 0.25;
    ellipse(ctx, 1120, 110, 70, 70);
    ctx.globalAlpha = 1;
    // Clouds, slow parallax.
    ctx.fillStyle = 'rgba(255, 246, 230, 0.85)';
    for (let index = 0; index < 5; index += 1) {
      const cx = ((index * 340 - scroll * 0.08) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + index * 42;
      ellipse(ctx, cx, cy, 62, 20);
      ellipse(ctx, cx + 40, cy + 8, 44, 16);
      ellipse(ctx, cx - 44, cy + 10, 38, 14);
    }
    // Far hills.
    ctx.fillStyle = z.hills;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const hx = x - ((scroll * 0.25) % 320);
      ctx.lineTo(hx, FIELD.groundY - 90 - Math.sin((x + scroll * 0.25) * 0.006) * 55);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Near hills.
    ctx.fillStyle = z.ground;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      ctx.lineTo(x, FIELD.groundY - 34 - Math.sin((x + scroll * 0.5) * 0.009 + 2) * 22);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    void time;
  }

  function drawGround(zone, scroll) {
    const z = ZONES[zone];
    ctx.fillStyle = z.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = z.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
    // Grass tufts scrolling by.
    ctx.strokeStyle = z.grass;
    ctx.lineWidth = 2;
    for (let index = 0; index < 26; index += 1) {
      const gx = ((index * 173 - scroll) % 1400 + 1400) % 1400 - 60;
      const gy = FIELD.groundY + 16 + ((index * 37) % 52);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 4, gy - 10);
      ctx.moveTo(gx + 4, gy);
      ctx.lineTo(gx + 6, gy - 12);
      ctx.moveTo(gx + 9, gy);
      ctx.lineTo(gx + 12, gy - 8);
      ctx.stroke();
    }
    // Fence posts scrolling by.
    ctx.fillStyle = PALETTE.fence;
    for (let index = 0; index < 8; index += 1) {
      const fx = ((index * 260 - scroll * 0.9) % 1600 + 1600) % 1600 - 160;
      ctx.fillRect(fx, FIELD.groundY - 52, 8, 52);
      ctx.fillRect(fx - 3, FIELD.groundY - 56, 14, 6);
    }
  }

  function drawTurkey(t, time) {
    const blink = t.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    const sliding = t.sliding > 0;
    const cx = t.x + t.width / 2;
    const cy = sliding ? FIELD.groundY - 16 : t.y + t.height / 2;
    const legSwing = t.grounded && !sliding ? Math.sin(t.runPhase) * 10 : 0;
    // Tail fan.
    ctx.fillStyle = PALETTE.tail[0];
    for (let index = 0; index < 5; index += 1) {
      const angle = Math.PI * (0.72 + index * 0.14);
      const tx = cx - 26 + Math.cos(angle) * 26;
      const ty = cy - 6 + Math.sin(angle) * 30;
      ctx.fillStyle = PALETTE.tail[index % PALETTE.tail.length];
      ctx.beginPath();
      ctx.ellipse(tx, ty, 9, 22, angle - Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Legs: on the ground they reach the ground; in the air they tuck under the
    // body instead of stretching down to the ground like stilts.
    const legEnd = sliding ? FIELD.groundY : (t.grounded ? FIELD.groundY : cy + 26);
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + 18);
    ctx.lineTo(cx - 6 + legSwing, legEnd);
    ctx.moveTo(cx + 8, cy + 18);
    ctx.lineTo(cx + 8 - legSwing, legEnd);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, cx, cy, sliding ? 34 : 30, sliding ? 15 : 24);
    ctx.fillStyle = PALETTE.turkeyBelly;
    ellipse(ctx, cx + 8, cy + 8, 18, 12);
    // Wing.
    ctx.fillStyle = '#7a3b1e';
    const flap = t.grounded ? Math.sin(t.runPhase * 2) * 4 : -8;
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy - 2 + flap, 16, 9, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Head.
    const hx = cx + 26;
    const hy = cy - (sliding ? 8 : 26);
    ctx.fillStyle = PALETTE.head;
    ellipse(ctx, hx, hy, 13, 12);
    // Beak.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(hx + 10, hy - 2);
    ctx.lineTo(hx + 24, hy + 3);
    ctx.lineTo(hx + 10, hy + 7);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = PALETTE.wattle;
    ellipse(ctx, hx + 12, hy + 10, 4, 7);
    // Eye.
    ctx.fillStyle = '#1d1a16';
    ellipse(ctx, hx + 4, hy - 3, 2.5, 2.5);
    ctx.globalAlpha = 1;
  }

  function drawFarmer(state, time) {
    // The farmer closes in as the gap shrinks; off-screen left while the gap is wide.
    const fx = 170 - state.gap * 2.2;
    if (fx < -90) return;
    const fy = FIELD.groundY;
    const bob = Math.sin(time * 9) * 3;
    // Legs mid-stride.
    ctx.strokeStyle = '#3a2a1c';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx + 18, fy - 52);
    ctx.lineTo(fx + 6, fy);
    ctx.moveTo(fx + 30, fy - 52);
    ctx.lineTo(fx + 44, fy);
    ctx.stroke();
    // Body: overalls.
    ctx.fillStyle = PALETTE.farmer;
    roundRect(ctx, fx + 6, fy - 108 + bob, 42, 58, 10);
    ctx.fill();
    ctx.fillStyle = '#4a6b8a';
    ctx.fillRect(fx + 6, fy - 108 + bob, 42, 22);
    // Head + hat.
    ctx.fillStyle = '#e8b98a';
    ellipse(ctx, fx + 27, fy - 122 + bob, 15, 14);
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(fx + 27, fy - 132 + bob, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(fx + 12, fy - 152 + bob, 30, 22);
    // Reaching arm.
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(fx + 42, fy - 96 + bob);
    ctx.lineTo(fx + 62, fy - 84 + bob);
    ctx.stroke();
    // Angry brow.
    ctx.strokeStyle = '#1d1a16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx + 34, fy - 128 + bob);
    ctx.lineTo(fx + 42, fy - 124 + bob);
    ctx.stroke();
  }

  function drawThing(thing, time) {
    const x = thing.x;
    if (thing.kind === KIND_FENCE) {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(x, FIELD.groundY - thing.height, 8, thing.height);
      ctx.fillRect(x + thing.width - 8, FIELD.groundY - thing.height, 8, thing.height);
      ctx.fillRect(x, FIELD.groundY - thing.height + 8, thing.width, 8);
      ctx.fillRect(x, FIELD.groundY - 34, thing.width, 8);
    } else if (thing.kind === KIND_OVEN) {
      // Oven with a glowing fire mouth.
      ctx.fillStyle = PALETTE.oven;
      roundRect(ctx, x, FIELD.groundY - thing.height, thing.width, thing.height, 8);
      ctx.fill();
      ctx.fillStyle = '#22252c';
      ctx.fillRect(x + 8, FIELD.groundY - 46, thing.width - 16, 38);
      const flick = 0.7 + Math.sin(time * 11 + x) * 0.3;
      ctx.fillStyle = PALETTE.ovenFire;
      ctx.globalAlpha = flick;
      ctx.beginPath();
      ctx.moveTo(x + 16, FIELD.groundY - 8);
      ctx.quadraticCurveTo(x + thing.width / 2, FIELD.groundY - 52, x + thing.width - 16, FIELD.groundY - 8);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(x + thing.width / 2 - 14, FIELD.groundY - thing.height - 10, 28, 10);
    } else if (thing.kind === KIND_KNIFE) {
      // Hanging carving knife, swaying from a rope: its blade tip (thing.y + height
      // = 600) catches a standing turkey's head, a sliding turkey passes under it.
      const sway = Math.sin(time * 2.2 + x * 0.01) * 10;
      ctx.strokeStyle = '#4a3520';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + thing.width / 2, 0);
      ctx.lineTo(x + thing.width / 2 + sway, thing.y);
      ctx.stroke();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(x + sway, thing.y, thing.width, 26);
      ctx.fillStyle = PALETTE.knife;
      ctx.beginPath();
      ctx.moveTo(x + sway, thing.y + 26);
      ctx.lineTo(x + thing.width + sway, thing.y + 26);
      ctx.lineTo(x + thing.width / 2 + sway, thing.y + thing.height);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.5;
      ctx.fillRect(x + 6 + sway, thing.y + 32, 5, 60);
      ctx.globalAlpha = 1;
    } else if (thing.kind === KIND_PUMPKIN) {
      ctx.save();
      ctx.translate(x + thing.width / 2, FIELD.groundY - thing.height / 2);
      ctx.rotate(thing.spin || 0);
      ctx.fillStyle = PALETTE.pumpkin;
      ellipse(ctx, 0, 0, thing.width / 2, thing.height / 2);
      ctx.strokeStyle = '#b85a1e';
      ctx.lineWidth = 3;
      for (let rib = -1; rib <= 1; rib += 1) {
        ctx.beginPath();
        ctx.ellipse(rib * 12, 0, 8, thing.height / 2 - 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a7a2e';
      ctx.fillRect(-3, -thing.height / 2 - 6, 6, 10);
      ctx.restore();
    } else if (thing.kind === KIND_SCARECROW) {
      ctx.strokeStyle = '#5b3a29';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x + thing.width / 2, FIELD.groundY - thing.height);
      ctx.lineTo(x + thing.width / 2, FIELD.groundY);
      ctx.moveTo(x + 6, FIELD.groundY - thing.height + 26);
      ctx.lineTo(x + thing.width - 6, FIELD.groundY - thing.height + 26);
      ctx.stroke();
      // Straw hat + head.
      ctx.fillStyle = '#e0b64f';
      ctx.beginPath();
      ctx.ellipse(x + thing.width / 2, FIELD.groundY - thing.height + 6, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      ellipse(ctx, x + thing.width / 2, FIELD.groundY - thing.height + 20, 13, 12);
      ctx.fillStyle = '#1d1a16';
      ellipse(ctx, x + thing.width / 2 - 5, FIELD.groundY - thing.height + 18, 2, 2);
      ellipse(ctx, x + thing.width / 2 + 5, FIELD.groundY - thing.height + 18, 2, 2);
      // Patchwork shirt.
      ctx.fillStyle = '#7a4a6b';
      ctx.fillRect(x + 8, FIELD.groundY - thing.height + 30, thing.width - 16, 52);
      ctx.fillStyle = '#4a6b8a';
      ctx.fillRect(x + 8, FIELD.groundY - thing.height + 56, thing.width - 16, 16);
    } else if (thing.kind === KIND_CORN) {
      const bobY = Math.sin(time * 4 + x * 0.05) * 4;
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(x + thing.width / 2, thing.y + thing.height / 2 + bobY, 11, 14, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.moveTo(x + 2, thing.y + thing.height + bobY);
      ctx.lineTo(x + thing.width / 2, thing.y + thing.height / 2 + bobY);
      ctx.lineTo(x + thing.width - 2, thing.y + thing.height + bobY);
      ctx.closePath();
      ctx.fill();
    } else if (thing.kind === KIND_WING) {
      const flap = Math.sin(time * 10 + x) * 6;
      ctx.fillStyle = PALETTE.wing;
      ctx.beginPath();
      ctx.ellipse(x + 10, thing.y + 12 + flap, 16, 8, -0.5, 0, Math.PI * 2);
      ctx.ellipse(x + 26, thing.y + 12 - flap, 16, 8, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.accent;
      ellipse(ctx, x + 19, thing.y + 12, 5, 5);
    } else if (thing.kind === KIND_HAY) {
      ctx.fillStyle = PALETTE.hay;
      ellipse(ctx, x + thing.width / 2, thing.y + thing.height / 2, thing.width / 2, thing.height / 2);
      ctx.strokeStyle = '#b8922e';
      ctx.lineWidth = 2;
      for (let rib = -1; rib <= 1; rib += 1) {
        ctx.beginPath();
        ctx.ellipse(x + thing.width / 2, thing.y + thing.height / 2, thing.width / 2 - 6, (thing.height / 2 - 4) * (1 - Math.abs(rib) * 0.3), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ellipse(ctx, p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, screen) {
    const zone = ZONES[state.zone];
    // Top panel.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 16, 14, 560, 64, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 26px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SCORE ${state.score}`, 32, 40);
    ctx.font = '600 20px ' + FONT;
    ctx.fillText(`${Math.floor(state.distance)} m`, 240, 40);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(zone.name.toUpperCase(), 380, 40);
    // Hearts.
    for (let index = 0; index < 3; index += 1) {
      const hx = 600 + index * 34;
      ctx.fillStyle = index < state.lives ? PALETTE.heart : PALETTE.heartEmpty;
      ctx.beginPath();
      ctx.moveTo(hx, 52);
      ctx.bezierCurveTo(hx - 12, 38, hx - 22, 52, hx, 64);
      ctx.bezierCurveTo(hx + 22, 52, hx + 12, 38, hx, 52);
      ctx.fill();
    }
    // Farmer gap bar, top right.
    const bx = FIELD.width - 340;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, bx, 14, 324, 64, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 15px ' + FONT;
    ctx.fillText('FARMER', bx + 16, 34);
    ctx.fillStyle = '#3a2a1c';
    roundRect(ctx, bx + 16, 48, 240, 14, 7);
    ctx.fill();
    const gapW = 240 * (state.gap / 100);
    ctx.fillStyle = state.gap > 35 ? '#7ba05b' : state.gap > 15 ? PALETTE.accent : PALETTE.danger;
    if (gapW > 0) {
      roundRect(ctx, bx + 16, 48, gapW, 14, 7);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 15px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(state.shield ? 'HAY SHIELD' : state.wingTimer > 0 ? 'WING BOOST' : '', bx + 308, 34);
    ctx.textAlign = 'left';
    if (screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '500 15px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText('SPACE jump · DOWN slide · P pause · M sound', FIELD.width - 16, FIELD.height - 16);
      ctx.textAlign = 'left';
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '800 84px ' + FONT;
    ctx.fillText('GOBBLE DASH', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 30px ' + FONT;
    ctx.fillText('The Great Turkey Escape', FIELD.width / 2, 240);
    ctx.font = '500 21px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Thanksgiving is coming. The farmer is behind you. Run 2000 m to freedom —', FIELD.width / 2, 300);
    ctx.fillText('jump the fences and ovens, slide under the carving knives, grab the corn.', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 26px ' + FONT;
    ctx.fillText('SPACE / CLICK to jump   ·   DOWN to slide   ·   P to pause', FIELD.width / 2, 400);
    ctx.font = '600 22px ' + FONT;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('Press SPACE or click to start', FIELD.width / 2, 460);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '500 20px ' + FONT;
      ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 500);
    }
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 56px ' + FONT;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
    ctx.font = '500 22px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or SPACE to keep running', FIELD.width / 2, FIELD.height / 2 + 34);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    if (state.escaped) {
      ctx.fillStyle = PALETTE.accent;
      ctx.font = '800 76px ' + FONT;
      ctx.fillText('ESCAPED!', FIELD.width / 2, 220);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '600 26px ' + FONT;
      ctx.fillText('You made it past the river — no Thanksgiving dinner this year.', FIELD.width / 2, 280);
    } else {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = '800 76px ' + FONT;
      ctx.fillText('CAUGHT!', FIELD.width / 2, 220);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '600 26px ' + FONT;
      ctx.fillText('The farmer got you. The oven was already warm…', FIELD.width / 2, 280);
    }
    ctx.font = '700 30px ' + FONT;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Score ${state.score}   ·   Distance ${Math.floor(state.distance)} m`, FIELD.width / 2, 350);
    ctx.font = '500 22px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 392);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '700 26px ' + FONT;
    ctx.fillText('Press SPACE or click to run again', FIELD.width / 2, 450);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, time) {
    ctx.save();
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.scale(scale, scale);
    ctx.translate((canvas.width / scale - FIELD.width) / 2, (canvas.height / scale - FIELD.height) / 2);
    drawSky(state.zone, state.scroll, time);
    drawGround(state.zone, state.scroll);
    for (const thing of state.things) {
      if (thing.active) drawThing(thing, time);
    }
    drawParticles(state);
    drawTurkey(state.turkey, time);
    drawFarmer(state, time);
    drawHud(state, screen);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    ctx.restore();
  }

  return { draw };
}
