// Staged scenes for screenshots: deterministic setups the browser renders
// once, frozen, so the shot driver can capture them. Called from main.js
// when the page loads with ?shot=<name>.
import { CFG } from './config.js';
import { resetKickoff } from './world.js';

const P = CFG.PITCH;
const CY = P.y + P.h / 2;

function place(state, team, num, x, y) {
  const p = state.players.find((q) => q.team === team && q.num === num);
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  return p;
}

export function applyShot(state, name) {
  state.frozen = true;
  if (name === 'cover') {
    // Kick-off: whole pitch, both teams in formation, 0–0, clock 00:00.
    state.phase = 'play';
    state.clockMin = 0; state.half = 1;
    state.score = { home: 0, away: 0 };
    state.scorers = [];
    resetKickoff(state, 'home');
    state.toast = null;
    return;
  }
  if (name === 'attack') {
    // 34:12, Senja lead 1–0, Bimo driving at the Teluk goal with support.
    state.phase = 'play';
    state.clockMin = 34.2; state.half = 1;
    state.score = { home: 1, away: 0 };
    state.scorers = [{ team: 'home', name: 'Bimo', minute: 21 }];
    const bimo = place(state, 'home', 7, P.x + P.w - 260, CY - 60);
    const sinta = place(state, 'home', 9, P.x + P.w - 330, CY + 90);
    const dimas = place(state, 'home', 4, P.x + P.w - 480, CY - 40);
    const raka = place(state, 'home', 2, P.x + P.w * 0.45, CY + 120);
    place(state, 'home', 1, P.x + 70, CY);
    const fajar = place(state, 'away', 8, P.x + P.w - 210, CY - 20);
    const mira = place(state, 'away', 10, P.x + P.w - 300, CY + 40);
    const tono = place(state, 'away', 3, P.x + P.w - 150, CY + 70);
    place(state, 'away', 5, P.x + P.w * 0.55, CY - 100);
    place(state, 'away', 1, P.x + P.w - 40, CY);
    bimo.hasBall = true; bimo.face = 0;
    state.ball.owner = bimo; state.ball.lastTouch = bimo;
    state.ball.x = bimo.x + 17; state.ball.y = bimo.y;
    state.controlled = bimo;
    state.toast = null;
    void sinta; void dimas; void raka; void fajar; void mira; void tono;
    return;
  }
  if (name === 'goal') {
    // 78:20, Senja 2–0, the goal toast still up and the ball in the net.
    state.phase = 'goal';
    state.phaseTimer = 1.6;
    state.clockMin = 78.33; state.half = 2;
    state.score = { home: 2, away: 0 };
    state.scorers = [
      { team: 'home', name: 'Bimo', minute: 21 },
      { team: 'home', name: 'Sinta', minute: 78 },
    ];
    place(state, 'home', 9, P.x + P.w - 120, CY + 30);
    place(state, 'home', 7, P.x + P.w - 190, CY - 40);
    place(state, 'home', 4, P.x + P.w - 320, CY + 80);
    place(state, 'home', 2, P.x + P.w * 0.5, CY - 60);
    place(state, 'home', 1, P.x + 70, CY);
    place(state, 'away', 1, P.x + P.w - 60, CY + 55);
    place(state, 'away', 3, P.x + P.w - 140, CY - 70);
    place(state, 'away', 8, P.x + P.w - 260, CY + 20);
    place(state, 'away', 10, P.x + P.w - 380, CY - 30);
    place(state, 'away', 5, P.x + P.w * 0.6, CY + 100);
    state.ball.owner = null;
    state.ball.x = P.x + P.w + 12; state.ball.y = CY + 10;
    state.ball.vx = 0; state.ball.vy = 0;
    state.goalFlash = 0.7;
    state.toast = { text: 'GOAL! SENJA FC 2–0', sub: "Sinta scores in the 78'", t: 99 };
    state.controlled = state.players.find((p) => p.team === 'home' && p.num === 9);
    return;
  }
  if (name === 'end') {
    // Full time: Senja 2–1, scorers listed, the end overlay on top.
    state.phase = 'full';
    state.clockMin = 90; state.half = 2;
    state.score = { home: 2, away: 1 };
    state.scorers = [
      { team: 'home', name: 'Bimo', minute: 21 },
      { team: 'away', name: 'Fajar', minute: 57 },
      { team: 'home', name: 'Sinta', minute: 78 },
    ];
    resetKickoff(state, 'home');
    state.toast = null;
    state.controlled = state.players.find((p) => p.team === 'home' && p.num === 7);
    return;
  }
  // Unknown shot name: plain kick-off.
  state.phase = 'play';
  resetKickoff(state, 'home');
}
