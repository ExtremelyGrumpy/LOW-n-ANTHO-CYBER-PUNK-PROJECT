/* NEON GRID — game data / balance tables */

import type {
  DoctrineDef,
  EnemyDef,
  EnemyKind,
  PowerDef,
  TowerDef,
  TowerKind,
  WaveGroup,
} from "./types";

/* ---- map ---- */

export const CELL = 40;
export const COLS = 25;
export const ROWS = 16;
export const W = COLS * CELL; // 1000
export const H = ROWS * CELL; // 640

/** ground path waypoints in cell coords (col, row) — starts off-screen left */
export const PATH: [number, number][] = [
  [-1, 8],
  [4, 8],
  [4, 3],
  [11, 3],
  [11, 12],
  [18, 12],
  [18, 8],
  [23, 8],
];

export const BASE_CELL: [number, number] = [23, 8]; // HQ center
export const BASE_CELLS: Set<string> = new Set(
  [] as string[]
);

export function cellKey(cx: number, cy: number) {
  return cx + "," + cy;
}

/** cells covered by the road (unbuildable) */
export const PATH_CELLS: Set<string> = (() => {
  const s = new Set<string>();
  for (let i = 0; i < PATH.length - 1; i++) {
    const [x1, y1] = PATH[i];
    const [x2, y2] = PATH[i + 1];
    const dx = Math.sign(x2 - x1);
    const dy = Math.sign(y2 - y1);
    let x = x1;
    let y = y1;
    s.add(cellKey(x, y));
    while (x !== x2 || y !== y2) {
      x += dx;
      y += dy;
      s.add(cellKey(x, y));
    }
  }
  return s;
})();

/** HQ footprint (unbuildable) */
(() => {
  for (let c = 22; c <= 24; c++)
    for (let r = 7; r <= 9; r++) BASE_CELLS.add(cellKey(c, r));
})();

export function cellCenter(cx: number, cy: number) {
  return { x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2 };
}

export function isBuildable(cx: number, cy: number) {
  if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return false;
  const k = cellKey(cx, cy);
  if (PATH_CELLS.has(k) || BASE_CELLS.has(k)) return false;
  return true;
}

/* ---- towers ---- */

export const TOWERS: Record<TowerKind, TowerDef> = {
  sentry: {
    id: "sentry",
    name: "Sentry Gun",
    tag: "AUTOCANNON",
    desc: "Cheap rapid-fire kinetic turret. Hits ground and air. No power required.",
    cost: 60,
    powerDraw: 0,
    color: "#00f0ff",
    dmg: 9,
    rate: 0.34,
    range: 115,
    hit: "both",
    ap: 0,
    projectile: "bullet",
    dpsNote: "26 dps",
  },
  laser: {
    id: "laser",
    name: "Pulse Laser",
    tag: "BEAM / AP",
    desc: "Focused beam, ticks fast. IGNORES enemy armor. Hits ground and air.",
    cost: 140,
    powerDraw: 2,
    color: "#9d4dff",
    dmg: 3.4,
    rate: 0.12,
    range: 145,
    hit: "both",
    ap: 1,
    dpsNote: "28 dps",
  },
  railgun: {
    id: "railgun",
    name: "Railgun",
    tag: "PIERCING",
    desc: "Slow heavy slug that punches THROUGH every enemy in a line. Ground only, 50% armor pierce.",
    cost: 280,
    powerDraw: 4,
    color: "#ff2bd6",
    dmg: 130,
    rate: 2.4,
    range: 195,
    hit: "ground",
    ap: 0.5,
    dpsNote: "54 dps / line",
  },
  missile: {
    id: "missile",
    name: "Missile Battery",
    tag: "ANTI-AIR",
    desc: "Homing warheads with splash damage. AIR targets only.",
    cost: 240,
    powerDraw: 3,
    color: "#ff9a3d",
    dmg: 60,
    rate: 1.5,
    range: 185,
    hit: "air",
    ap: 0.25,
    splash: 55,
    projectile: "missile",
    dpsNote: "40 dps + splash",
  },
  emp: {
    id: "emp",
    name: "EMP Node",
    tag: "CONTROL",
    desc: "Field that SLOWS all enemies in radius by 45% and fries their circuitry over time.",
    cost: 160,
    powerDraw: 2,
    color: "#00f0ff",
    dmg: 5,
    rate: 0.4,
    range: 135,
    hit: "both",
    ap: 0.6,
    aura: "slow",
    dpsNote: "12 dps aura",
  },
  flame: {
    id: "flame",
    name: "Flame Vent",
    tag: "AREA BURN",
    desc: "Incinerator aura: sustained damage + burning DOT that mostly ignores armor. Ground only.",
    cost: 180,
    powerDraw: 2,
    color: "#ff6a2d",
    dmg: 26,
    rate: 0,
    range: 92,
    hit: "ground",
    ap: 0.8,
    aura: "burnfield",
    dpsNote: "26 dps + burn",
  },
  reactor: {
    id: "reactor",
    name: "Fusion Reactor",
    tag: "POWER +6",
    desc: "Generates energy for your grid. Towers need power — build these or brown out.",
    cost: 120,
    powerDraw: 0,
    color: "#ffe94a",
    dmg: 0,
    rate: 0,
    range: 0,
    hit: "none",
    ap: 0,
    aura: "power",
    dpsNote: "+6 power",
  },
  uplink: {
    id: "uplink",
    name: "Command Uplink",
    tag: "BUFF AURA",
    desc: "Tactical uplink: towers in radius gain +30% FIRE RATE. Stacks with multiple uplinks.",
    cost: 200,
    powerDraw: 2,
    color: "#3aff8e",
    dmg: 0,
    rate: 0,
    range: 145,
    hit: "none",
    ap: 0,
    aura: "buff",
    dpsNote: "+30% rate",
  },
};

export const TOWER_ORDER: TowerKind[] = [
  "sentry",
  "laser",
  "railgun",
  "missile",
  "emp",
  "flame",
  "reactor",
  "uplink",
];

/** upgrade: per level damage +45%, range +12%, rate x0.88 (faster) */
export function upgradeCost(def: TowerDef) {
  return Math.round(def.cost * 0.9);
}
export const MAX_LEVEL = 3;
export const UPG_DMG = 1.45;
export const UPG_RANGE = 1.12;
export const UPG_RATE = 0.88;
export const REACTOR_POWER = 6; // +4 per level
export const REACTOR_POWER_UP = 4;

/* ---- enemies ---- */

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  runner: {
    id: "runner",
    name: "Scav Runner",
    hp: 42,
    armor: 0,
    speed: 100,
    reward: 8,
    leak: 1,
    flying: false,
    size: 9,
    color: "#3aff8e",
    note: "Fast, fragile street scum.",
  },
  grunt: {
    id: "grunt",
    name: "Chrome Gang",
    hp: 95,
    armor: 2,
    speed: 62,
    reward: 12,
    leak: 1,
    flying: false,
    size: 11,
    color: "#00f0ff",
    note: "Chrome-plated gangers with light armor.",
  },
  drone: {
    id: "drone",
    name: "Recon Drone",
    hp: 72,
    armor: 0,
    speed: 78,
    reward: 15,
    leak: 1,
    flying: true,
    size: 10,
    color: "#ff2bd6",
    note: "FLYING — railguns and flame vents cannot touch it.",
  },
  mech: {
    id: "mech",
    name: "Brute Mech",
    hp: 480,
    armor: 8,
    speed: 36,
    reward: 42,
    leak: 3,
    flying: false,
    size: 17,
    color: "#ff9a3d",
    note: "Heavy armor plate. Bring AP weapons.",
  },
  phantom: {
    id: "phantom",
    name: "Phase Runner",
    hp: 230,
    shield: 160,
    armor: 2,
    speed: 72,
    reward: 30,
    leak: 2,
    flying: false,
    size: 12,
    color: "#9d4dff",
    note: "Regenerating shield. Burst it down fast.",
  },
  titan: {
    id: "titan",
    name: "CORP TITAN",
    hp: 4600,
    armor: 16,
    speed: 26,
    reward: 450,
    leak: 8,
    flying: false,
    size: 30,
    color: "#ff4a5e",
    boss: true,
    note: "Assault walker. Hits HQ like a truck.",
  },
  overlord: {
    id: "overlord",
    name: "OVERLORD CORE",
    hp: 12500,
    armor: 20,
    speed: 24,
    reward: 1000,
    leak: 10,
    flying: false,
    size: 34,
    color: "#ff4a5e",
    boss: true,
    note: "Final boss. This is it, choom.",
  },
};

/* ---- waves (20 scripted, then endless) ---- */

export const WAVES: WaveGroup[][] = [
  [{ kind: "runner", count: 8, gap: 1.2 }],
  [
    { kind: "runner", count: 10, gap: 1.0 },
    { kind: "grunt", count: 5, gap: 1.4 },
  ],
  [
    { kind: "grunt", count: 12, gap: 0.9 },
    { kind: "runner", count: 6, gap: 0.8 },
  ],
  [
    { kind: "grunt", count: 8, gap: 1.0 },
    { kind: "drone", count: 6, gap: 1.1 },
  ],
  [
    { kind: "runner", count: 14, gap: 0.5 },
    { kind: "grunt", count: 8, gap: 1.0 },
    { kind: "phantom", count: 3, gap: 2.0 },
  ],
  [
    { kind: "drone", count: 10, gap: 0.8 },
    { kind: "grunt", count: 8, gap: 1.0 },
  ],
  [
    { kind: "mech", count: 2, gap: 4.0 },
    { kind: "grunt", count: 10, gap: 0.9 },
    { kind: "runner", count: 8, gap: 0.6 },
  ],
  [
    { kind: "phantom", count: 8, gap: 1.5 },
    { kind: "drone", count: 8, gap: 0.9 },
    { kind: "grunt", count: 6, gap: 1.0 },
  ],
  [
    { kind: "mech", count: 4, gap: 3.0 },
    { kind: "runner", count: 12, gap: 0.5 },
    { kind: "drone", count: 6, gap: 1.0 },
  ],
  [
    { kind: "grunt", count: 12, gap: 0.7 },
    { kind: "titan", count: 1, gap: 1 },
  ],
  [
    { kind: "mech", count: 5, gap: 2.5 },
    { kind: "phantom", count: 6, gap: 1.2 },
  ],
  [
    { kind: "drone", count: 16, gap: 0.5 },
    { kind: "runner", count: 10, gap: 0.4 },
  ],
  [
    { kind: "mech", count: 6, gap: 2.0 },
    { kind: "grunt", count: 14, gap: 0.6 },
    { kind: "drone", count: 8, gap: 0.8 },
  ],
  [
    { kind: "phantom", count: 12, gap: 1.0 },
    { kind: "mech", count: 4, gap: 2.5 },
  ],
  [
    { kind: "runner", count: 20, gap: 0.3 },
    { kind: "drone", count: 10, gap: 0.6 },
    { kind: "mech", count: 4, gap: 2.0 },
  ],
  [
    { kind: "mech", count: 8, gap: 1.6 },
    { kind: "phantom", count: 8, gap: 1.0 },
  ],
  [
    { kind: "drone", count: 20, gap: 0.4 },
    { kind: "mech", count: 6, gap: 1.5 },
    { kind: "grunt", count: 10, gap: 0.5 },
  ],
  [
    { kind: "phantom", count: 14, gap: 0.8 },
    { kind: "mech", count: 6, gap: 1.5 },
    { kind: "drone", count: 8, gap: 0.6 },
  ],
  [
    { kind: "mech", count: 10, gap: 1.2 },
    { kind: "runner", count: 16, gap: 0.3 },
    { kind: "drone", count: 10, gap: 0.5 },
    { kind: "phantom", count: 6, gap: 1.0 },
  ],
  [
    { kind: "grunt", count: 16, gap: 0.5 },
    { kind: "drone", count: 12, gap: 0.6 },
    { kind: "overlord", count: 1, gap: 1 },
  ],
];

/** endless waves beyond 20 */
export function genEndlessWave(w: number): WaveGroup[] {
  const n = w - WAVES.length;
  const groups: WaveGroup[] = [
    { kind: "grunt", count: 14 + n * 2, gap: 0.4 },
    { kind: "mech", count: 8 + n, gap: 1.4 },
    { kind: "phantom", count: 10 + n, gap: 0.8 },
    { kind: "drone", count: 12 + n * 2, gap: 0.4 },
  ];
  if (n % 5 === 0 || n === 1)
    groups.push({ kind: n % 10 === 0 ? "overlord" : "titan", count: 1 + Math.floor(n / 6), gap: 6 });
  return groups;
}

/* ---- doctrines (pick one at start) ---- */

export const DOCTRINES: Record<string, DoctrineDef> = {
  search: {
    id: "search",
    name: "Search & Destroy",
    tag: "Aggressive targeting",
    color: "#ff2bd6",
    perks: [
      "+25% tower range",
      "+15% tower damage",
      "Kill the threat before it breathes",
    ],
  },
  hold: {
    id: "hold",
    name: "Hold the Line",
    tag: "Fortified doctrine",
    color: "#00f0ff",
    perks: [
      "HQ integrity 20 -> 30",
      "Reactors 25% cheaper",
      "Sell refund 80%",
    ],
  },
  guerrilla: {
    id: "guerrilla",
    name: "Guerrilla Web",
    tag: "Black-market economy",
    color: "#3aff8e",
    perks: [
      "All towers 20% cheaper",
      "+30% kill income",
      "Enemy HP +10%",
    ],
  },
};

/* ---- generals powers (spend CP) ---- */

export const POWERS: PowerDef[] = [
  {
    id: "airstrike",
    name: "Airstrike",
    cp: 3,
    targeted: true,
    desc: "Orbital bombing run: 320 dmg in a large radius + burn.",
  },
  {
    id: "emp",
    name: "EMP Pulse",
    cp: 4,
    targeted: false,
    desc: "Freeze ALL enemies on the field for 4 seconds.",
  },
  {
    id: "overcharge",
    name: "Overcharge",
    cp: 5,
    targeted: false,
    desc: "All towers fire TWICE as fast for 12 seconds.",
  },
  {
    id: "supply",
    name: "Supply Drop",
    cp: 2,
    targeted: false,
    desc: "Air-dropped credits: +$260 instantly.",
  },
];

/* ---- misc balance ---- */

export const START_CREDITS = 300;
export const START_POWER = 6;
export const BASE_HP = 20;
export const INTERMISSION = 15;
export const CP_MAX = 10;
export const CP_INTERVAL = 12;
export const EARLY_BONUS_RATE = 2.5;
export const SELL_REFUND = 0.7;
