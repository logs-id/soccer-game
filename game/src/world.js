// Senja Cup match simulation: 5v5, top-down, one shared state object.
// No DOM here except the toast/overlay text the state carries; rendering
// lives in render.js and the HUD in main.js.
import { CFG } from './config.js';
import { mulberry32, clamp, dist, angleTo } from './random.js';

const P = CFG.PITCH;

export function homeAttacksRight(state) {
  return state.half === 1;
}

function goalCenterY() {
  return P.y + P.h / 2;
}

function makePlayer(team, squad, i, half) {
  const s = squad[i];
  return {
    team, num: s.num, name: s.name, role: s.role,
    x: 0, y: 0, vx: 0, vy: 0, face: team === 'home' ? 0 : Math.PI,
    stamina: CFG.STAMINA_MAX, tackleTimer: 0, stealCooldown: 0,
    anchor: { x: 0, y: 0 }, hasBall: false,
  };
}

// Formation anchors as pitch fractions (x along attack, y across).
// GK 0.06, DF 0.30, MF 0.48, FW 0.64 / 0.74 — mirrored per team.
const ANCHORS = {
  GK: { x: 0.06, y: 0.5 },
  DF: { x: 0.30, y: 0.32 },
  MF: { x: 0.48, y: 0.62 },
  FW: { x: 0.66, y: 0.38 },
};
const FW2_Y = 0.66;

export function createMatch(seed = 20261207, opts = {}) {
  const rng = mulberry32(seed);
  const state = {
    seed, rng,
    phase: 'title', // title | play | goal | half | full
    phaseTimer: 0,
    clockMin: 0,
    half: 1,
    score: { home: 0, away: 0 },
    scorers: [],
    players: [],
    ball: { x: P.x + P.w / 2, y: goalCenterY(), vx: 0, vy: 0, owner: null, lastTouch: null },
    toast: null,
    kickoffTeam: 'home',
    auto: !!opts.auto,
    fast: opts.fast || 1,
    controlled: null,
    goalFlash: 0,
  };
  for (let i = 0; i < 5; i++) {
    state.players.push(makePlayer('home', CFG.HOME_SQUAD, i, 1));
    state.players.push(makePlayer('away', CFG.AWAY_SQUAD, i, 1));
  }
  resetKickoff(state, 'home');
  state.controlled = nearestToBall(state, 'home');
  return state;
}

function anchorFor(p, state) {
  const a = p.role === 'FW' && p.num === 9 ? { x: 0.66, y: FW2_Y }
    : p.role === 'FW' ? ANCHORS.FW : ANCHORS[p.role];
  // Home attacks right in half 1, left in half 2; away mirrors.
  const attackRight = p.team === 'home' ? homeAttacksRight(state) : !homeAttacksRight(state);
  const fx = attackRight ? a.x : 1 - a.x;
  return { x: P.x + fx * P.w, y: P.y + a.y * P.h };
}

export function resetKickoff(state, team) {
  for (const p of state.players) {
    const a = anchorFor(p, state);
    p.anchor = a;
    p.x = a.x; p.y = a.y; p.vx = 0; p.vy = 0;
    p.tackleTimer = 0; p.stealCooldown = 0; p.hasBall = false;
  }
  // The two forwards start beside the ball for the kick-off.
  const homeFW = state.players.find((p) => p.team === 'home' && p.role === 'FW');
  const awayFW = state.players.find((p) => p.team === 'away' && p.role === 'FW');
  homeFW.x = P.x + P.w / 2 - 26; homeFW.y = goalCenterY() - 18;
  awayFW.x = P.x + P.w / 2 + 26; awayFW.y = goalCenterY() + 18;
  state.ball.x = P.x + P.w / 2; state.ball.y = goalCenterY();
  state.ball.vx = 0; state.ball.vy = 0; state.ball.owner = null;
  const taker = team === 'home' ? homeFW : awayFW;
  state.ball.owner = taker; taker.hasBall = true;
  state.ball.lastTouch = taker;
  state.kickoffTeam = team;
  state.controlled = team === 'home' ? taker : nearestToBall(state, 'home');
}

export function nearestToBall(state, team) {
  let best = null, bd = Infinity;
  for (const p of state.players) {
    if (p.team !== team) continue;
    const d = dist(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function moveToward(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 2) { p.vx = 0; p.vy = 0; return; }
  const s = Math.min(speed, d / Math.max(dt, 0.001));
  p.vx = ((tx - p.x) / d) * s;
  p.vy = ((ty - p.y) / d) * s;
  p.face = Math.atan2(p.vy, p.vx);
}

function clampToPitch(p) {
  p.x = clamp(p.x, P.x + 8, P.x + P.w - 8);
  p.y = clamp(p.y, P.y + 8, P.y + P.h - 8);
}

function goalFor(state, side) {
  // side: 'left' | 'right' — the goal the ball just entered.
  const homeRight = homeAttacksRight(state);
  const scoringTeam = side === 'right' ? (homeRight ? 'home' : 'away')
    : (homeRight ? 'away' : 'home');
  return scoringTeam;
}

function onGoal(state, scoringTeam, sfx) {
  const scorer = state.ball.lastTouch;
  const minute = Math.max(1, Math.ceil(state.clockMin));
  state.score[scoringTeam]++;
  state.scorers.push({ team: scoringTeam, name: scorer ? scorer.name : '—', minute });
  state.phase = 'goal';
  state.phaseTimer = CFG.GOAL_PAUSE;
  state.goalFlash = 1;
  const teamName = scoringTeam === 'home' ? CFG.HOME.name : CFG.AWAY.name;
  state.toast = {
    text: `GOAL! ${teamName} ${state.score.home}–${state.score.away}`,
    sub: scorer ? `${scorer.name} scores in the ${minute}'` : '',
    t: CFG.GOAL_PAUSE,
  };
  if (sfx) {
    if (scoringTeam === 'home') sfx.cheer();
    else sfx.groan();
    sfx.whistle(1);
  }
}

function defendingGoalX(state, team) {
  const homeRight = homeAttacksRight(state);
  if (team === 'home') return homeRight ? P.x : P.x + P.w;
  return homeRight ? P.x + P.w : P.x;
}

function attackingGoalX(state, team) {
  const homeRight = homeAttacksRight(state);
  if (team === 'home') return homeRight ? P.x + P.w : P.x;
  return homeRight ? P.x : P.x + P.w;
}

function shootAtGoal(state, shooter, sfx) {
  const gx = attackingGoalX(state, shooter.team);
  const cy = goalCenterY();
  const spread = (state.rng() - 0.5) * CFG.GOAL_MOUTH * 0.7;
  const ang = angleTo(state.ball.x, state.ball.y, gx, cy + spread);
  state.ball.vx = Math.cos(ang) * CFG.SHOT_SPEED;
  state.ball.vy = Math.sin(ang) * CFG.SHOT_SPEED;
  state.ball.owner = null; shooter.hasBall = false;
  state.ball.lastTouch = shooter;
  if (sfx) sfx.kick();
}

function passBall(state, passer, sfx) {
  // Best team-mate: most open, most progress toward the goal.
  const gx = attackingGoalX(state, passer.team);
  let best = null, bs = -Infinity;
  for (const p of state.players) {
    if (p.team !== passer.team || p === passer) continue;
    const progress = (gx > P.x + P.w / 2 ? p.x : P.x + P.w - p.x) / P.w;
    let nearestOpp = Infinity;
    for (const o of state.players) {
      if (o.team === passer.team) continue;
      nearestOpp = Math.min(nearestOpp, dist(p.x, p.y, o.x, o.y));
    }
    const s = progress * 1.2 + Math.min(nearestOpp, 200) / 200;
    if (s > bs) { bs = s; best = p; }
  }
  if (!best) return;
  const lead = 0.25;
  const tx = best.x + best.vx * lead, ty = best.y + best.vy * lead;
  const ang = angleTo(state.ball.x, state.ball.y, tx, ty);
  const d = dist(state.ball.x, state.ball.y, tx, ty);
  const speed = Math.min(CFG.PASS_SPEED, 260 + d * 1.1);
  state.ball.vx = Math.cos(ang) * speed;
  state.ball.vy = Math.sin(ang) * speed;
  state.ball.owner = null; passer.hasBall = false;
  state.ball.lastTouch = passer;
  if (sfx) sfx.pass();
}

function aiCarrier(state, p, dt, sfx) {
  const gx = attackingGoalX(state, p.team);
  const dGoal = dist(state.ball.x, state.ball.y, gx, goalCenterY());
  const pressured = state.players.some(
    (o) => o.team !== p.team && dist(o.x, o.y, p.x, p.y) < 42);
  // Shoot when close and roughly central.
  if (dGoal < 300 && Math.abs(state.ball.y - goalCenterY()) < 190 && state.rng() < 0.09) {
    shootAtGoal(state, p, sfx);
    return;
  }
  if (pressured && state.rng() < 0.12) { passBall(state, p, sfx); return; }
  // Dribble toward goal, drifting to open space.
  const tx = gx, ty = goalCenterY() + (state.rng() - 0.5) * 120;
  moveToward(p, tx, ty, CFG.DRIBBLE_SPEED, dt);
}

function aiSupport(state, p, dt) {
  const b = state.ball;
  const owner = b.owner;
  const myTeamHasIt = owner && owner.team === p.team;
  if (p.role === 'GK') {
    const gx = defendingGoalX(state, p.team);
    const inThird = p.team === 'home'
      ? (homeAttacksRight(state) ? b.x < P.x + P.w * 0.35 : b.x > P.x + P.w * 0.65)
      : (homeAttacksRight(state) ? b.x > P.x + P.w * 0.65 : b.x < P.x + P.w * 0.35);
    const tx = gx + (gx < P.x + P.w / 2 ? 26 : -26);
    // Dive: a free ball travelling fast at this keeper's goal is a shot.
    // Cut across the line to where it will cross, at sprint speed, instead
    // of standing on the line and watching it in. Deterministic: the
    // crossing point is a straight-line projection, no clock, no RNG.
    const shotAtGoal = b.owner === null && Math.hypot(b.vx, b.vy) > 420
      && ((gx < P.x + P.w / 2 && b.vx < 0) || (gx > P.x + P.w / 2 && b.vx > 0));
    if (shotAtGoal && inThird) {
      const t = Math.abs(b.vx) > 1 ? (gx - b.x) / b.vx : 0;
      const crossY = b.y + b.vy * Math.max(0, t);
      if (Math.abs(crossY - goalCenterY()) < CFG.GOAL_MOUTH / 2 + 60) {
        const ty = clamp(crossY, goalCenterY() - CFG.GOAL_MOUTH / 2 - 12,
          goalCenterY() + CFG.GOAL_MOUTH / 2 + 12);
        moveToward(p, tx, ty, CFG.SPRINT_SPEED, dt);
        return;
      }
    }
    const ty = inThird ? clamp(b.y, goalCenterY() - 70, goalCenterY() + 70)
      : goalCenterY();
    moveToward(p, tx, ty, CFG.WALK_SPEED, dt);
    return;
  }
  if (!myTeamHasIt && owner) {
    // Defending: nearest outfielder chases the carrier, the rest hold a line.
    const chasers = state.players
      .filter((q) => q.team === p.team && q.role !== 'GK')
      .sort((a, c) => dist(a.x, a.y, owner.x, owner.y) - dist(c.x, c.y, owner.x, owner.y));
    if (chasers[0] === p) {
      moveToward(p, owner.x, owner.y, CFG.SPRINT_SPEED * 0.92, dt);
      return;
    }
    if (chasers[1] === p) {
      moveToward(p, owner.x * 0.7 + p.anchor.x * 0.3, owner.y * 0.7 + p.anchor.y * 0.3, CFG.WALK_SPEED, dt);
      return;
    }
  }
  // Attacking support or holding shape: anchor shifted toward the ball.
  const shift = (b.x - (P.x + P.w / 2)) / P.w * 0.28;
  const dir = p.team === 'home' ? (homeAttacksRight(state) ? 1 : -1) : (homeAttacksRight(state) ? -1 : 1);
  const tx = clamp(p.anchor.x + dir * shift * P.w * 0.5, P.x + 20, P.x + P.w - 20);
  const ty = clamp(p.anchor.y + (b.y - goalCenterY()) * 0.18, P.y + 20, P.y + P.h - 20);
  moveToward(p, tx, ty, CFG.WALK_SPEED, dt);
}

function tryTackle(state, p, dt) {
  const owner = state.ball.owner;
  if (!owner || owner.team === p.team) { p.tackleTimer = 0; return; }
  if (owner.stealCooldown > 0) { p.tackleTimer = 0; return; }
  if (dist(p.x, p.y, owner.x, owner.y) < 17) {
    p.tackleTimer += dt;
    if (p.tackleTimer >= CFG.TACKLE_TIME) {
      owner.hasBall = false; owner.stealCooldown = 0.9;
      p.hasBall = true; state.ball.owner = p; state.ball.lastTouch = p;
      p.tackleTimer = 0;
    }
  } else p.tackleTimer = 0;
}

export function update(state, input, dt, sfx) {
  const step = dt * state.fast;
  if (state.toast) {
    state.toast.t -= step;
    if (state.toast.t <= 0) state.toast = null;
  }
  if (state.goalFlash > 0) state.goalFlash = Math.max(0, state.goalFlash - step * 0.8);

  if (state.phase === 'goal' || state.phase === 'half') {
    state.phaseTimer -= step;
    if (state.phaseTimer <= 0) {
      if (state.phase === 'goal') {
        // Conceding team restarts.
        const conceding = state.score.home + state.score.away > 0
          ? (state.scorers[state.scorers.length - 1].team === 'home' ? 'away' : 'home')
          : state.kickoffTeam;
        resetKickoff(state, conceding);
        state.phase = 'play';
      } else {
        state.half = 2;
        resetKickoff(state, state.kickoffTeam === 'home' ? 'away' : 'home');
        state.phase = 'play';
        state.toast = { text: 'Second half', sub: 'Ends swap — Senja now attack the left goal', t: 2.5 };
        if (sfx) sfx.whistle(1);
      }
    }
    return;
  }
  if (state.phase !== 'play') return;

  // Clock.
  state.clockMin += step * CFG.MIN_PER_SEC;
  if (state.clockMin >= CFG.HALF_MINUTES && state.half === 1) {
    state.clockMin = CFG.HALF_MINUTES;
    state.phase = 'half'; state.phaseTimer = CFG.HALF_PAUSE;
    state.toast = { text: 'Half time', sub: `${CFG.HOME.short} ${state.score.home}–${state.score.away} ${CFG.AWAY.short}`, t: CFG.HALF_PAUSE };
    if (sfx) sfx.whistle(2);
    return;
  }
  if (state.clockMin >= CFG.MATCH_MINUTES) {
    state.clockMin = CFG.MATCH_MINUTES;
    state.phase = 'full';
    state.toast = null;
    if (sfx) sfx.whistle(3);
    return;
  }

  const b = state.ball;
  const owner = b.owner;

  // --- Controlled player (home, nearest to the ball) ---
  let ctrl = state.controlled;
  if (!state.auto) {
    if (!ctrl || ctrl.team !== 'home') ctrl = nearestToBall(state, 'home');
    if (owner && owner.team === 'home') ctrl = owner;
    else if (!owner) ctrl = nearestToBall(state, 'home');
    state.controlled = ctrl;
  } else {
    ctrl = owner && owner.team === 'home' ? owner : nearestToBall(state, 'home');
    state.controlled = ctrl;
  }

  for (const p of state.players) {
    p.stealCooldown = Math.max(0, p.stealCooldown - step);
    const isCtrl = !state.auto && p === state.controlled;
    if (isCtrl) {
      let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      const len = Math.hypot(mx, my);
      if (len > 0) {
        mx /= len; my /= len;
        const sprinting = input.sprint && p.stamina > 1;
        const speed = p.hasBall ? CFG.DRIBBLE_SPEED
          : sprinting ? CFG.SPRINT_SPEED : CFG.WALK_SPEED;
        p.vx = mx * speed; p.vy = my * speed;
        p.face = Math.atan2(my, mx);
        if (sprinting) p.stamina = Math.max(0, p.stamina - CFG.STAMINA_DRAIN * step);
      } else {
        p.vx = 0; p.vy = 0;
      }
      if (!input.sprint) p.stamina = Math.min(CFG.STAMINA_MAX, p.stamina + CFG.STAMINA_REGEN * step);
      // Human actions on the ball.
      if (p.hasBall) {
        if (input.pass) { passBall(state, p, sfx); input.pass = false; }
        else if (input.shoot) { shootAtGoal(state, p, sfx); input.shoot = false; }
      }
    } else if (p.hasBall) {
      aiCarrier(state, p, step, sfx);
    } else {
      aiSupport(state, p, step);
    }
    // Integrate.
    p.x += p.vx * step;
    p.y += p.vy * step;
    clampToPitch(p);
    if (p !== b.owner) tryTackle(state, p, step);
  }

  // --- Ball ---
  if (b.owner) {
    const o = b.owner;
    b.x = o.x + Math.cos(o.face) * 17;
    b.y = o.y + Math.sin(o.face) * 17;
    b.vx = 0; b.vy = 0;
  } else {
    b.x += b.vx * step;
    b.y += b.vy * step;
    const fr = Math.pow(CFG.BALL_FRICTION, step * 60);
    b.vx *= fr; b.vy *= fr;
    const speed = Math.hypot(b.vx, b.vy);
    // Top / bottom walls.
    if (b.y < P.y + CFG.BALL_R) { b.y = P.y + CFG.BALL_R; b.vy = Math.abs(b.vy) * 0.6; }
    if (b.y > P.y + P.h - CFG.BALL_R) { b.y = P.y + P.h - CFG.BALL_R; b.vy = -Math.abs(b.vy) * 0.6; }
    // Goal lines.
    const cy = goalCenterY();
    const inMouth = Math.abs(b.y - cy) < CFG.GOAL_MOUTH / 2;
    if (b.x < P.x - 4) {
      if (inMouth && b.vx < 0) { onGoal(state, goalFor(state, 'left'), sfx); return; }
      b.x = P.x - 4; b.vx = Math.abs(b.vx) * 0.55;
    }
    if (b.x > P.x + P.w + 4) {
      if (inMouth && b.vx > 0) { onGoal(state, goalFor(state, 'right'), sfx); return; }
      b.x = P.x + P.w + 4; b.vx = -Math.abs(b.vx) * 0.55;
    }
    // Pick-up: a slow ball near a player is trapped.
    if (speed < 300) {
      for (const p of state.players) {
        if (p.stealCooldown > 0) continue;
        if (dist(p.x, p.y, b.x, b.y) < CFG.PLAYER_R + CFG.BALL_R + 3) {
          if (b.owner) b.owner.hasBall = false;
          b.owner = p; p.hasBall = true; b.lastTouch = p;
          b.vx = 0; b.vy = 0;
          break;
        }
      }
    }
  }
}

// Clock text: "34:12" — minutes and seconds of match time.
export function clockText(state) {
  const total = Math.floor(state.clockMin * 60);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function scoreText(state) {
  return `${state.score.home}–${state.score.away}`;
}
