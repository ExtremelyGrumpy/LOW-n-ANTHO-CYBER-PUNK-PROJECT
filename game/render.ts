/* NEON GRID — canvas renderer */

import { CELL, COLS, H, PATH_CELLS, ROWS, W, TOWERS } from "./data";
import { BASE_POS, FLY_PATH, PATH_PX, type GameEngine } from "./engine";
import type { HoverUi } from "./types";

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function rgba(hex: string, a: number) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

const MONO = (px: number) => `${px}px 'Share Tech Mono', monospace`;

export function drawScene(
  ctx: CanvasRenderingContext2D,
  eng: GameEngine | null,
  ui: HoverUi,
  dpr: number
) {
  const t = eng ? eng.time : 0;
  ctx.save();
  ctx.scale(dpr, dpr);

  /* screen shake */
  if (eng && eng.shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * eng.shake * 14,
      (Math.random() - 0.5) * eng.shake * 14
    );
  }

  /* ---- background ---- */
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#070915");
  bg.addColorStop(0.5, "#05060e");
  bg.addColorStop(1, "#080718");
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, W + 40, H + 40);

  /* grid */
  ctx.lineWidth = 1;
  for (let c = 0; c <= COLS; c++) {
    ctx.strokeStyle = c % 5 === 0 ? "rgba(0,240,255,0.09)" : "rgba(0,240,255,0.045)";
    ctx.beginPath();
    ctx.moveTo(c * CELL, 0);
    ctx.lineTo(c * CELL, H);
    ctx.stroke();
  }
  for (let r = 0; r <= ROWS; r++) {
    ctx.strokeStyle = r % 5 === 0 ? "rgba(0,240,255,0.09)" : "rgba(0,240,255,0.045)";
    ctx.beginPath();
    ctx.moveTo(0, r * CELL);
    ctx.lineTo(W, r * CELL);
    ctx.stroke();
  }

  /* ambient city blocks */
  for (let cx = 0; cx < COLS; cx++) {
    for (let cy = 0; cy < ROWS; cy++) {
      const h = hash(cx, cy);
      const k = cx + "," + cy;
      if (PATH_CELLS.has(k) || h < 0.82) continue;
      const x = cx * CELL + 6;
      const y = cy * CELL + 6;
      const s = 14 + h * 18;
      ctx.fillStyle = "rgba(13,18,40,0.9)";
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = "rgba(0,240,255,0.10)";
      ctx.strokeRect(x, y, s, s);
      /* lit windows */
      for (let i = 0; i < 3; i++) {
        const wh = hash(cx * 3 + i, cy * 5 + i);
        if (wh > 0.6) {
          ctx.fillStyle = wh > 0.85 ? "rgba(255,233,74,0.35)" : "rgba(0,240,255,0.25)";
          ctx.fillRect(x + 3 + ((i * 5) % (s - 6)), y + 4 + (i % 2) * 6, 3, 3);
        }
      }
    }
  }

  /* ---- road ---- */
  ctx.fillStyle = "rgba(10,13,26,0.95)";
  for (const k of PATH_CELLS) {
    const [cx, cy] = k.split(",").map(Number);
    ctx.fillRect(cx * CELL, cy * CELL, CELL, CELL);
  }
  /* road edge glow */
  ctx.save();
  ctx.strokeStyle = "rgba(255,43,214,0.55)";
  ctx.lineWidth = 2;
  ctx.shadowBlur = 10;
  ctx.shadowColor = "#ff2bd6";
  ctx.beginPath();
  for (let i = 0; i < PATH_PX.length; i++) {
    const p = PATH_PX[i];
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.restore();

  /* animated chevrons */
  const chevOff = (t * 40) % 40;
  ctx.fillStyle = "rgba(255,43,214,0.28)";
  for (let i = 0; i < PATH_PX.length - 1; i++) {
    const a = PATH_PX[i];
    const b = PATH_PX[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const steps = Math.floor(len / 40);
    for (let s = 0; s <= steps; s++) {
      const d = s * 40 + chevOff;
      if (d > len) continue;
      const x = a.x + Math.cos(ang) * d;
      const y = a.y + Math.sin(ang) * d;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-4, -7);
      ctx.lineTo(4, 0);
      ctx.lineTo(-4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /* ---- spawn portal ---- */
  const sp = PATH_PX[0];
  ctx.save();
  ctx.strokeStyle = "rgba(255,74,94,0.8)";
  ctx.lineWidth = 3;
  ctx.shadowBlur = 16;
  ctx.shadowColor = "#ff4a5e";
  const ps = 0.5 + Math.sin(t * 4) * 0.3;
  ctx.strokeRect(sp.x - 4, sp.y - 20 * ps, 16, 40 * ps);
  ctx.fillStyle = "rgba(255,74,94,0.15)";
  ctx.fillRect(sp.x - 4, sp.y - 20 * ps, 16, 40 * ps);
  ctx.restore();

  /* ---- HQ base ---- */
  ctx.save();
  ctx.translate(BASE_POS.x, BASE_POS.y);
  const pulse = 1 + Math.sin(t * 2.5) * 0.06;
  ctx.strokeStyle = "rgba(0,240,255,0.9)";
  ctx.lineWidth = 2;
  ctx.shadowBlur = 18;
  ctx.shadowColor = "#00f0ff";
  ctx.beginPath(); /* hexagon */
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const r = 34 * pulse;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = "rgba(0,240,255,0.08)";
  ctx.fill();
  /* inner core */
  ctx.fillStyle = "rgba(0,240,255,0.9)";
  ctx.beginPath();
  ctx.arc(0, 0, 8 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#00f0ff";
  ctx.font = MONO(11);
  ctx.textAlign = "center";
  ctx.fillText("HQ", 0, 34);
  ctx.restore();

  /* ---- build hover ---- */
  if (ui.cell && ui.buildSel && eng) {
    const { cx, cy } = ui.cell;
    const def = TOWERS[ui.buildSel];
    const k = cx + "," + cy;
    const ok =
      !PATH_CELLS.has(k) &&
      cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS &&
      !eng.occupiedHas(cx, cy) &&
      eng.credits >= eng.costOf(ui.buildSel);
    const p = { x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2 };
    ctx.save();
    ctx.fillStyle = ok ? "rgba(58,255,142,0.18)" : "rgba(255,74,94,0.18)";
    ctx.fillRect(cx * CELL, cy * CELL, CELL, CELL);
    ctx.strokeStyle = ok ? "rgba(58,255,142,0.8)" : "rgba(255,74,94,0.8)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx * CELL + 1, cy * CELL + 1, CELL - 2, CELL - 2);
    if (def.range > 0) {
      ctx.strokeStyle = ok ? "rgba(58,255,142,0.4)" : "rgba(255,74,94,0.35)";
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, def.range * (eng.mods.rangeMult || 1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  /* ---- towers ---- */
  if (eng) {
    for (const tw of eng.towers) drawTower(ctx, tw.def.id, tw, t, eng);
    /* selected tower range */
    const sel = eng.towers.find((x) => x.tid === eng.selectedTowerId);
    if (sel && sel.range > 0) {
      ctx.save();
      ctx.strokeStyle = rgba(sel.def.color, 0.55);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.arc(sel.pos.x, sel.pos.y, sel.range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = rgba(sel.def.color, 0.9);
      ctx.lineWidth = 2;
      ctx.strokeRect(sel.cell.cx * CELL + 2, sel.cell.cy * CELL + 2, CELL - 4, CELL - 4);
      ctx.restore();
    }
  }

  /* ---- enemies ---- */
  if (eng) {
    for (const e of eng.enemies) drawEnemy(ctx, e, t);
  }

  /* ---- projectiles ---- */
  if (eng) {
    for (const p of eng.projectiles) {
      if (p.kind === "bullet") {
        ctx.fillStyle = "#d7ffff";
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(p.pos.x, p.pos.y);
        const a = Math.atan2(p.vel.y, p.vel.x);
        ctx.rotate(a);
        ctx.fillStyle = "#ff9a3d";
        ctx.fillRect(-6, -2, 10, 4);
        ctx.fillStyle = "#ffe94a";
        ctx.fillRect(2, -1.5, 4, 3);
        ctx.restore();
      }
    }
  }

  /* ---- effects ---- */
  if (eng) {
    for (const fx of eng.effects) {
      const k = 1 - fx.ttl / fx.maxTtl; /* 0 -> 1 */
      switch (fx.type) {
        case "boom": {
          const r = (fx.r || 20) * (0.4 + k * 0.9);
          ctx.save();
          ctx.globalAlpha = 1 - k;
          ctx.fillStyle = rgba(fx.color, 0.55);
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, r * 0.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2.5;
          ctx.shadowBlur = 14;
          ctx.shadowColor = fx.color;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          break;
        }
        case "beam": {
          ctx.save();
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = "#c9a6ff";
          ctx.lineWidth = 2.5;
          ctx.shadowBlur = 12;
          ctx.shadowColor = "#9d4dff";
          ctx.beginPath();
          ctx.moveTo(fx.x, fx.y);
          ctx.lineTo(fx.x2!, fx.y2!);
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(fx.x2!, fx.y2!, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          break;
        }
        case "railtrace": {
          ctx.save();
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = "#ff2bd6";
          ctx.lineWidth = 5 * (1 - k) + 1;
          ctx.shadowBlur = 18;
          ctx.shadowColor = "#ff2bd6";
          ctx.beginPath();
          ctx.moveTo(fx.x, fx.y);
          ctx.lineTo(fx.x2!, fx.y2!);
          ctx.stroke();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(fx.x, fx.y);
          ctx.lineTo(fx.x2!, fx.y2!);
          ctx.stroke();
          ctx.restore();
          break;
        }
        case "empwave": {
          ctx.save();
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = "#00f0ff";
          ctx.lineWidth = 6;
          ctx.shadowBlur = 30;
          ctx.shadowColor = "#00f0ff";
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, (fx.r || 700) * k, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          break;
        }
        case "ring": {
          ctx.save();
          ctx.globalAlpha = (1 - k) * 0.6;
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, (fx.r || 100) * (0.5 + k * 0.5), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          break;
        }
        case "spawnportal": {
          ctx.save();
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(fx.x + 6, fx.y, 8 + k * 30, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          break;
        }
        case "airstrike": {
          ctx.save();
          const r = (fx.r || 95) * (0.3 + k * 0.8);
          ctx.globalAlpha = 1 - k;
          ctx.fillStyle = "rgba(255,154,61,0.35)";
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ffe94a";
          ctx.lineWidth = 3;
          ctx.shadowBlur = 20;
          ctx.shadowColor = "#ff9a3d";
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
          ctx.stroke();
          /* crosshair */
          ctx.globalAlpha = 1 - k * 0.5;
          ctx.strokeStyle = "#ff4a5e";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fx.x - r - 12, fx.y);
          ctx.lineTo(fx.x - r + 6, fx.y);
          ctx.moveTo(fx.x + r - 6, fx.y);
          ctx.lineTo(fx.x + r + 12, fx.y);
          ctx.moveTo(fx.x, fx.y - r - 12);
          ctx.lineTo(fx.x, fx.y - r + 6);
          ctx.moveTo(fx.x, fx.y + r - 6);
          ctx.lineTo(fx.x, fx.y + r + 12);
          ctx.stroke();
          ctx.restore();
          break;
        }
      }
    }

    /* ---- particles ---- */
    for (const p of eng.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    /* ---- floating texts ---- */
    ctx.textAlign = "center";
    for (const tx of eng.texts) {
      ctx.globalAlpha = Math.min(1, tx.ttl * 2);
      ctx.fillStyle = tx.color;
      ctx.font = `bold ${MONO(13)}`;
      ctx.fillText(tx.text, tx.x, tx.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
  }

  /* ---- power targeting crosshair ---- */
  if (ui.powerSel && ui.mouse) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,74,94,0.9)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    const r = 95;
    ctx.beginPath();
    ctx.arc(ui.mouse.x, ui.mouse.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(ui.mouse.x - r - 16, ui.mouse.y);
    ctx.lineTo(ui.mouse.x + r + 16, ui.mouse.y);
    ctx.moveTo(ui.mouse.x, ui.mouse.y - r - 16);
    ctx.lineTo(ui.mouse.x, ui.mouse.y + r + 16);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/* ============ towers ============ */

function drawTower(
  ctx: CanvasRenderingContext2D,
  kind: string,
  tw: { pos: { x: number; y: number }; level: number; angle: number; flashT: number; range: number; def: { color: string; aura?: string } },
  t: number,
  eng: GameEngine
) {
  const { x, y } = tw.pos;
  const col = tw.def.color;
  ctx.save();
  ctx.translate(x, y);

  /* pad */
  ctx.fillStyle = "rgba(10,15,31,1)";
  ctx.strokeStyle = rgba(col, 0.55);
  ctx.lineWidth = 1.5;
  roundRect(ctx, -16, -16, 32, 32, 4);
  ctx.fill();
  ctx.stroke();

  if (tw.def.aura === "buff") {
    /* uplink aura circle */
    ctx.strokeStyle = rgba(col, 0.25 + Math.sin(t * 2) * 0.1);
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, tw.range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (tw.def.aura === "slow" || tw.def.aura === "burnfield") {
    ctx.strokeStyle = rgba(col, 0.18);
    ctx.setLineDash([3, 9]);
    ctx.beginPath();
    ctx.arc(0, 0, tw.range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const flash = tw.flashT > 0;

  switch (kind) {
    case "sentry": {
      ctx.rotate(tw.angle);
      ctx.shadowBlur = 8;
      ctx.shadowColor = col;
      ctx.fillStyle = rgba(col, 0.9);
      ctx.fillRect(2, -2.5, 14, 5); /* barrel */
      ctx.fillStyle = "#0d1226";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (flash) {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(17, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "laser": {
      ctx.rotate(tw.angle);
      ctx.shadowBlur = 10;
      ctx.shadowColor = col;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 7);
      ctx.lineTo(12, 0);
      ctx.lineTo(-7, -7);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = rgba(col, 0.25);
      ctx.fill();
      ctx.fillStyle = "#e6ccff";
      ctx.beginPath();
      ctx.arc(12, 0, flash ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "railgun": {
      ctx.rotate(tw.angle);
      ctx.shadowBlur = 10;
      ctx.shadowColor = col;
      ctx.fillStyle = "rgba(255,43,214,0.16)";
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      roundRect(ctx, -9, -9, 18, 18, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.fillRect(6, -3, 16, 6);
      ctx.fillStyle = "#fff";
      ctx.fillRect(19, -2, 4, 4);
      /* charge dots */
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = rgba(col, 0.4 + 0.3 * Math.sin(t * 6 + i));
        ctx.fillRect(-4 + i * 4, -13, 2, 2);
      }
      break;
    }
    case "missile": {
      ctx.rotate(tw.angle * 0.3 + t * 0.2);
      ctx.shadowBlur = 8;
      ctx.shadowColor = col;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      roundRect(ctx, -10, -10, 20, 20, 3);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i + Math.PI / 4;
        ctx.fillStyle = flash ? "#ffe94a" : rgba(col, 0.85);
        ctx.fillRect(Math.cos(a) * 5 - 2, Math.sin(a) * 5 - 2, 5, 5);
      }
      break;
    }
    case "emp": {
      const p = 1 + Math.sin(t * 3) * 0.08;
      ctx.shadowBlur = 12;
      ctx.shadowColor = col;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9 * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = rgba(col, 0.3);
      ctx.fill();
      ctx.strokeStyle = rgba(col, 0.5);
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const a = t * 1.5 + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, 13, a, a + 0.7);
        ctx.stroke();
      }
      break;
    }
    case "flame": {
      ctx.rotate(tw.angle);
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#ff6a2d";
      ctx.fillStyle = "rgba(255,106,45,0.2)";
      ctx.strokeStyle = "#ff6a2d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(6, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (flash) {
        ctx.fillStyle = "rgba(255,180,61,0.6)";
        ctx.beginPath();
        ctx.arc(14, 0, 9, -0.8, 0.8);
        ctx.fill();
      }
      break;
    }
    case "reactor": {
      ctx.shadowBlur = 14;
      ctx.shadowColor = col;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.rotate(t * 2);
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI * 2 * i) / 3;
        ctx.strokeStyle = rgba(col, 0.8);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
        ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 3.5 + Math.sin(t * 6) * 1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "uplink": {
      ctx.shadowBlur = 10;
      ctx.shadowColor = col;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, 8);
      ctx.lineTo(-6, -4);
      ctx.moveTo(6, 8);
      ctx.lineTo(6, -4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -8, 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -8, 4 + (Math.sin(t * 3) + 1) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = rgba(col, 0.4);
      ctx.beginPath();
      ctx.arc(0, -8, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.shadowBlur = 0;
  ctx.restore();

  /* level pips */
  if (tw.level > 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#ffe94a";
    for (let i = 0; i < tw.level; i++) ctx.fillRect(-5 + i * 5, 18, 3, 3);
    ctx.restore();
  }

  /* low power warning mark */
  if (eng.powerUsed > eng.powerCap && kind !== "reactor") {
    ctx.save();
    ctx.strokeStyle = "rgba(255,74,94,0.8)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 14);
    ctx.lineTo(x + 12, y + 10);
    ctx.stroke();
    ctx.restore();
  }
}

/* ============ enemies ============ */

function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: {
    eid: number;
    def: { color: string; size: number; flying: boolean; boss?: boolean; name: string };
    pos: { x: number; y: number };
    hp: number;
    maxHp: number;
    shield: number;
    maxShield: number;
    slowT: number;
    stunT: number;
    burnT: number;
    flashT: number;
    wpIdx: number;
    bob: number;
    flying: boolean;
  },
  t: number
) {
  const { x, y } = e.pos;
  const size = e.def.size;
  const wps = e.flying ? FLY_PATH : PATH_PX;
  const wp = wps[Math.min(e.wpIdx, wps.length - 1)];
  const ang = Math.atan2(wp.y - y, wp.x - x);
  const bobY = e.flying ? Math.sin(t * 3 + e.bob) * 3 : 0;
  const dy = y + bobY;

  ctx.save();

  /* drop shadow for flying */
  if (e.flying) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(x, y + size + 8, size * 0.7, size * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(x, dy);
  ctx.rotate(ang);

  const base = e.def.color;
  const flash = e.flashT > 0;
  const fill = flash ? "#ffffff" : rgba(base, 0.28);
  const stroke = e.stunT > 0 ? "#cfe8ff" : e.slowT > 0 ? "#7fd9ff" : base;

  ctx.shadowBlur = e.def.boss ? 20 : 8;
  ctx.shadowColor = base;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = e.def.boss ? 2.5 : 1.8;
  ctx.fillStyle = fill;

  const poly = (n: number, r: number, rot = 0) => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = rot + (Math.PI * 2 * i) / n;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  switch (e.def.name) {
    case "Scav Runner":
      poly(3, size);
      ctx.fill();
      ctx.stroke();
      break;
    case "Chrome Gang":
      poly(4, size);
      ctx.fill();
      ctx.stroke();
      break;
    case "Recon Drone":
      poly(4, size, Math.PI / 4);
      ctx.fill();
      ctx.stroke();
      /* rotors */
      ctx.strokeStyle = rgba(base, 0.7);
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i + t * 12;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (size + 3), Math.sin(a) * (size + 3));
        ctx.lineTo(Math.cos(a) * (size + 6), Math.sin(a) * (size + 6));
        ctx.stroke();
      }
      break;
    case "Brute Mech":
      poly(6, size);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = rgba(base, 0.7);
      ctx.lineWidth = 1.2;
      poly(6, size * 0.55);
      ctx.stroke();
      break;
    case "Phase Runner":
      poly(4, size);
      ctx.fill();
      ctx.stroke();
      break;
    case "CORP TITAN":
    case "OVERLORD CORE": {
      poly(8, size);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = rgba(base, 0.6);
      poly(8, size * 0.66);
      ctx.stroke();
      /* rotating shield ring */
      ctx.strokeStyle = rgba("#ff9a3d", 0.5);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, size * 1.25, t * 2, t * 2 + Math.PI * 1.2);
      ctx.stroke();
      /* core */
      ctx.fillStyle = flash ? "#fff" : base;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.22 + Math.sin(t * 8) * 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      poly(4, size);
      ctx.fill();
      ctx.stroke();
  }
  ctx.rotate(-ang);

  /* status markers */
  if (e.stunT > 0) {
    ctx.strokeStyle = "#cfe8ff";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, size + 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (e.slowT > 0) {
    ctx.strokeStyle = "rgba(0,240,255,0.55)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, size + 5, a, a + 0.8);
      ctx.stroke();
    }
  }
  if (e.burnT > 0) {
    ctx.fillStyle = "rgba(255,106,45,0.6)";
    ctx.beginPath();
    ctx.arc(0, -size - 4, 2.5 + Math.sin(t * 10) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  /* shield arc */
  if (e.maxShield > 0 && e.shield > 0) {
    const frac = e.shield / e.maxShield;
    ctx.strokeStyle = "rgba(157,77,255,0.9)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, size + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.stroke();
  }

  /* hp bar (screen coords, no rotation) */
  ctx.restore();
  const bw = Math.max(22, size * 2.2);
  const bx = x - bw / 2;
  const by = dy - size - 10;
  ctx.fillStyle = "rgba(5,6,14,0.8)";
  ctx.fillRect(bx, by, bw, 4);
  ctx.fillStyle = base;
  ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 4);
  if (e.maxShield > 0) {
    ctx.fillStyle = "#9d4dff";
    ctx.fillRect(bx, by - 4, bw * Math.max(0, e.shield / e.maxShield), 3);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 0.5;
  ctx.strokeRect(bx, by, bw, 4);
}

/* ============ helpers ============ */

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export { hexToRgb };
