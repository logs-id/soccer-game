// Senja Cup — boot, game loop, HUD and overlays. The match itself lives in
// world.js; this file wires it to the canvas, the scoreboard and the keys.
import { CFG } from './config.js';
import { createMatch, update, clockText, scoreText, resetKickoff } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { Sfx } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = new Sfx();
const input = createInput();

const $ = (id) => document.getElementById(id);
const els = {
  scoreHome: $('score-home'), scoreAway: $('score-away'),
  clock: $('clock'), half: $('half'),
  toast: $('toast'), toastText: $('toast-text'), toastSub: $('toast-sub'),
  youName: $('you-name'), staminaFill: $('stamina-fill'),
  title: $('title'), fulltime: $('fulltime'),
  ftTitle: $('ft-title'), ftScore: $('ft-score'), ftVerdict: $('ft-verdict'),
  ftScorers: $('ft-scorers'),
};

let state = createMatch(20261207, {
  auto: params.get('auto') === '1',
  fast: Number(params.get('fast') || 1),
});

const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
  els.title.classList.add('hidden');
  if (state.phase === 'full') showFullTime();
} else if (state.auto) {
  state.phase = 'play';
  els.title.classList.add('hidden');
  sfx.ensure();
}

function startMatch() {
  state = createMatch((Math.random() * 1e9) | 0);
  state.phase = 'play';
  els.title.classList.add('hidden');
  els.fulltime.classList.add('hidden');
  sfx.ensure();
  sfx.whistle(1);
}

$('start-btn').addEventListener('click', startMatch);
$('again-btn').addEventListener('click', startMatch);

function showFullTime() {
  const h = state.score.home, a = state.score.away;
  els.ftTitle.textContent = 'FULL TIME';
  els.ftScore.textContent = `${CFG.HOME.name} ${h} – ${a} ${CFG.AWAY.name}`;
  els.ftVerdict.textContent = h > a
    ? 'Senja take the friendly at the cove — the boats steer home by the light.'
    : h < a ? 'Teluk United spoil the evening at the cove ground.'
    : 'Honours even under the floodlights — a draw at the cove.';
  els.ftScorers.innerHTML = state.scorers.length === 0
    ? '<div class="sc"><span>No goals</span><span>—</span></div>'
    : state.scorers.map((s) => {
      const team = s.team === 'home' ? CFG.HOME.short : CFG.AWAY.short;
      return `<div class="sc"><span>${s.name} (${team})</span><span>${s.minute}'</span></div>`;
    }).join('');
  els.fulltime.classList.remove('hidden');
}

function updateHud() {
  els.scoreHome.textContent = state.score.home;
  els.scoreAway.textContent = state.score.away;
  els.clock.textContent = clockText(state);
  els.half.textContent = state.phase === 'full' ? 'FULL TIME'
    : state.half === 1 ? '1ST HALF' : '2ND HALF';
  const c = state.controlled;
  if (c) {
    els.youName.textContent = `${c.name} #${c.num}`;
    els.staminaFill.style.width = `${Math.round(c.stamina)}%`;
  }
  if (state.toast) {
    els.toast.classList.remove('hidden');
    els.toastText.textContent = state.toast.text;
    els.toastSub.textContent = state.toast.sub || '';
  } else {
    els.toast.classList.add('hidden');
  }
  if (state.phase === 'full' && els.fulltime.classList.contains('hidden')) {
    showFullTime();
  }
}

let last = performance.now();
let finalReported = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!state.frozen) {
    if (input._mute) { input._mute = false; sfx.toggleMute(); }
    if (input._restart && state.phase === 'full') { input._restart = false; startMatch(); }
    if (input._confirm && state.phase === 'title') { input._confirm = false; startMatch(); }
    if (state.phase === 'play' || state.phase === 'goal' || state.phase === 'half') {
      update(state, input, dt, sfx);
      input.pass = false; input.shoot = false;
    }
  }

  render(ctx, state);
  updateHud();

  // Autopilot sim: report the final score once the match ends.
  if (state.auto && state.phase === 'full' && !finalReported) {
    finalReported = true;
    window.__final = JSON.stringify({
      score: state.score, scorers: state.scorers, clock: clockText(state),
    });
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// Staged screenshots render once, then signal the driver.
if (shot) {
  render(ctx, state);
  updateHud();
  requestAnimationFrame(() => { window.__shotReady = true; });
}
requestAnimationFrame(frame);
