// Canvas painting: the pitch, the players, the ball. DOM handles the HUD.
import { CFG } from './config.js';

const P = CFG.PITCH;

function stripePitch(ctx) {
  const stripes = 12;
  const sw = P.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8f3e';
    ctx.fillRect(P.x + i * sw, P.y, sw + 1, P.h);
  }
}

function pitchLines(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(P.x, P.y, P.w, P.h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(P.x + P.w / 2, P.y);
  ctx.lineTo(P.x + P.w / 2, P.y + P.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(P.x + P.w / 2, P.y + P.h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(P.x + P.w / 2, P.y + P.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes, penalty spots and arcs, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? P.x : P.x + P.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), P.y + P.h / 2 - 150, 150, 300);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), P.y + P.h / 2 - 78, 62, 156);
    ctx.beginPath();
    ctx.arc(x0 + dir * 104, P.y + P.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0 + dir * 104, P.y + P.h / 2, 62, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    // Corner arcs.
    const cy = side === 0 ? P.y : P.y;
    ctx.beginPath();
    ctx.arc(x0, P.y, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0, P.y + P.h, 14, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
    void cy;
  }
}

function drawGoal(ctx, side) {
  const cy = P.y + P.h / 2;
  const x = side === 'left' ? P.x - CFG.GOAL_DEPTH : P.x + P.w;
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(x, cy - CFG.GOAL_MOUTH / 2, CFG.GOAL_DEPTH, CFG.GOAL_MOUTH);
  // Net mesh.
  ctx.strokeStyle = 'rgba(120,120,120,0.7)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gy = cy - CFG.GOAL_MOUTH / 2 + (i * CFG.GOAL_MOUTH) / 4;
    ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + CFG.GOAL_DEPTH, gy); ctx.stroke();
  }
  for (let i = 0; i <= 2; i++) {
    const gx = x + (i * CFG.GOAL_DEPTH) / 2;
    ctx.beginPath(); ctx.moveTo(gx, cy - CFG.GOAL_MOUTH / 2); ctx.lineTo(gx, cy + CFG.GOAL_MOUTH / 2); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, cy - CFG.GOAL_MOUTH / 2, CFG.GOAL_DEPTH, CFG.GOAL_MOUTH);
}

function drawPlayer(ctx, p, isControlled, showRing) {
  const team = p.team === 'home' ? CFG.HOME : CFG.AWAY;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 5, CFG.PLAYER_R, CFG.PLAYER_R * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, CFG.PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - CFG.PLAYER_R - 14);
    ctx.lineTo(p.x - 6, p.y - CFG.PLAYER_R - 22);
    ctx.lineTo(p.x + 6, p.y - CFG.PLAYER_R - 22);
    ctx.closePath(); ctx.fill();
  }
  // Body: kit circle with darker trim and a white number.
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, CFG.PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.face) * (CFG.PLAYER_R + 5), p.y + Math.sin(p.face) * (CFG.PLAYER_R + 5));
  ctx.stroke();
  if (showRing && p.hasBall) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, CFG.PLAYER_R + 11, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 5, CFG.BALL_R, CFG.BALL_R * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, CFG.BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x - 1.5, ball.y - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

export function render(ctx, state) {
  const W = CFG.W, H = CFG.H;
  // Dusk sky behind the pitch (the frame around the grass).
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1b2a4a');
  sky.addColorStop(0.5, '#274b63');
  sky.addColorStop(1, '#12233a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Floodlight glow.
  ctx.fillStyle = 'rgba(255,240,180,0.05)';
  ctx.beginPath(); ctx.arc(140, 40, 180, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(W - 140, 40, 180, 0, Math.PI * 2); ctx.fill();

  stripePitch(ctx);
  pitchLines(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');

  // Players, sorted so lower ones draw last.
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    drawPlayer(ctx, p, state.controlled === p && state.phase === 'play', true);
  }
  drawBall(ctx, state.ball);

  // Goal flash.
  if (state.goalFlash > 0) {
    ctx.fillStyle = `rgba(255,215,0,${(state.goalFlash * 0.16).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
