// Senja Cup — match constants. One place for every number the game tunes by.
export const CFG = {
  W: 1280,
  H: 720,
  HUD_H: 64,
  // Pitch rectangle (goals sit just outside the left/right edges).
  PITCH: { x: 44, y: 88, w: 1192, h: 556 },
  GOAL_DEPTH: 26,
  GOAL_MOUTH: 116,
  PLAYER_R: 13,
  BALL_R: 7,
  // A full match is 90 game-minutes; one real second is one game-minute,
  // so a match lasts about 90 real seconds (45 per half).
  MIN_PER_SEC: 1,
  HALF_MINUTES: 45,
  MATCH_MINUTES: 90,
  // Speeds are pixels per second at 60 fps logic.
  WALK_SPEED: 175,
  SPRINT_SPEED: 255,
  DRIBBLE_SPEED: 150,
  BALL_FRICTION: 0.92, // per 60fps step, applied to free ball velocity
  PASS_SPEED: 520,
  SHOT_SPEED: 780,
  STAMINA_MAX: 100,
  STAMINA_DRAIN: 34, // per second of sprinting
  STAMINA_REGEN: 16, // per second when not sprinting
  TACKLE_TIME: 0.35, // seconds a defender must stay glued to steal
  GOAL_PAUSE: 2.2, // seconds the goal celebration holds play
  HALF_PAUSE: 3.0, // seconds the half-time whistle holds play
  HOME: { name: 'SENJA FC', short: 'SEN', color: '#ff7a1a', dark: '#c85a00', kit: '#ffb347' },
  AWAY: { name: 'TELUK UTD', short: 'TEL', color: '#14b8a6', dark: '#0a7d72', kit: '#7fe7db' },
  // 5v5 line-ups: goalkeeper + 4 outfielders, with names the scoreboard uses.
  HOME_SQUAD: [
    { num: 1, name: 'Agus', role: 'GK' },
    { num: 2, name: 'Raka', role: 'DF' },
    { num: 4, name: 'Dimas', role: 'MF' },
    { num: 7, name: 'Bimo', role: 'FW' },
    { num: 9, name: 'Sinta', role: 'FW' },
  ],
  AWAY_SQUAD: [
    { num: 1, name: 'Rani', role: 'GK' },
    { num: 3, name: 'Tono', role: 'DF' },
    { num: 5, name: 'Laras', role: 'MF' },
    { num: 8, name: 'Fajar', role: 'FW' },
    { num: 10, name: 'Mira', role: 'FW' },
  ],
};
