/* NEON GRID — shared types */

export type Vec = { x: number; y: number };
export type Cell = { cx: number; cy: number };

export type TowerKind =
  | "sentry"
  | "laser"
  | "railgun"
  | "missile"
  | "emp"
  | "flame"
  | "reactor"
  | "uplink";

export type EnemyKind =
  | "runner"
  | "grunt"
  | "drone"
  | "mech"
  | "phantom"
  | "titan"
  | "overlord";

export type DoctrineId = "search" | "hold" | "guerrilla";
export type PowerId = "airstrike" | "emp" | "overcharge" | "supply";
export type TargetMode = "first" | "strong" | "last";
export type GameStatus = "playing" | "over" | "victory";
export type Phase = "prep" | "combat" | "intermission";

export interface TowerDef {
  id: TowerKind;
  name: string;
  tag: string;
  desc: string;
  cost: number;
  powerDraw: number; // energy consumed (0 for sentry)
  color: string;
  dmg: number; // per shot / per tick
  rate: number; // seconds between shots/ticks
  range: number;
  hit: "ground" | "air" | "both" | "none";
  ap: number; // armor pierce 0..1 (1 = ignores armor fully)
  splash?: number;
  projectile?: "bullet" | "missile";
  aura?: "slow" | "buff" | "burnfield" | "power";
  dpsNote?: string;
}

export interface EnemyDef {
  id: EnemyKind;
  name: string;
  hp: number;
  shield?: number;
  armor: number;
  speed: number; // px / s
  reward: number;
  leak: number; // base damage when it gets through
  flying: boolean;
  size: number; // collision radius px
  color: string;
  boss?: boolean;
  note: string;
}

export interface WaveGroup {
  kind: EnemyKind;
  count: number;
  gap: number; // seconds between spawns
  delay?: number; // delay before group starts
}

export interface DoctrineDef {
  id: DoctrineId;
  name: string;
  tag: string;
  color: string;
  perks: string[];
}

export interface PowerDef {
  id: PowerId;
  name: string;
  cp: number;
  targeted: boolean; // needs a map click
  desc: string;
}

/* ---- runtime entities (engine-internal) ---- */

export interface Enemy {
  eid: number;
  def: EnemyDef;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldTimer: number;
  pos: Vec;
  wpIdx: number;
  flying: boolean;
  dist: number; // distance traveled (targeting "first")
  slowT: number;
  stunT: number;
  burnT: number;
  burnDps: number;
  flashT: number;
  bob: number;
  dead: boolean;
  reward: number;
}

export interface Tower {
  tid: number;
  def: TowerDef;
  cell: Cell;
  pos: Vec;
  level: number;
  dmg: number;
  rate: number;
  range: number;
  cd: number;
  angle: number;
  flashT: number;
  spent: number;
  kills: number;
  dealt: number;
  targetMode: TargetMode;
  targetId: number; // enemy eid
  auraTick: number;
}

export interface Projectile {
  kind: "bullet" | "missile";
  pos: Vec;
  vel: Vec;
  target: Enemy | null;
  dmg: number;
  splash: number;
  ap: number;
  color: string;
  life: number;
  tower: Tower;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  grav: number;
}

export interface Effect {
  type:
    | "boom"
    | "railtrace"
    | "beam"
    | "empwave"
    | "airstrike"
    | "ring"
    | "spawnportal";
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  r?: number;
  ttl: number;
  maxTtl: number;
  color: string;
  dmg?: number;
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  ttl: number;
}

export interface LogEntry {
  msg: string;
  cls: string;
  id: number;
}

export interface Snapshot {
  status: GameStatus;
  phase: Phase;
  credits: number;
  power: { used: number; cap: number; low: boolean };
  hp: number;
  hpMax: number;
  waveNum: number;
  waveTotal: number;
  endless: boolean;
  intermissionT: number;
  cp: number;
  cpMax: number;
  kills: number;
  enemiesAlive: number;
  speed: number;
  paused: boolean;
  ocT: number;
  boss: { name: string; hp: number; maxHp: number } | null;
  log: LogEntry[];
  selected: {
    kind: TowerKind;
    name: string;
    level: number;
    dmg: number;
    rate: number;
    range: number;
    kills: number;
    dealt: number;
    killsNote: string;
    targetMode: TargetMode;
    upgradeCost: number | null;
    sellValue: number;
    powerDraw: number;
  } | null;
  nextWave: { name: string; count: number; color: string; flying: boolean; boss: boolean }[];
}

export interface HoverUi {
  cell: Cell | null;
  buildSel: TowerKind | null;
  powerSel: PowerId | null;
  mouse: Vec | null;
}
