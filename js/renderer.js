import { CONFIG } from './config.js';

const SKYLINE_BUILDINGS = [
  { x: 20, w: 95, h: 210 },
  { x: 130, w: 70, h: 165 },
  { x: 215, w: 110, h: 260 },
  { x: 340, w: 85, h: 190 },
  { x: 440, w: 120, h: 295 },
  { x: 575, w: 75, h: 175 },
  { x: 665, w: 105, h: 240 },
  { x: 785, w: 90, h: 205 },
  { x: 890, w: 130, h: 280 },
  { x: 1035, w: 85, h: 185 },
  { x: 1135, w: 120, h: 230 },
];

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  render(gameState, skater) {
    const { LOGICAL_WIDTH: width, LOGICAL_HEIGHT: height } = CONFIG;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, width, height);

    this.drawSky(ctx, width, height);
    this.drawCitySkyline(ctx);
    this.drawConcreteGround(ctx, width, height);
    this.drawRamps(ctx);
    skater.draw(ctx);
    this.drawHUD(ctx, gameState);
  }

  drawSky(ctx, width, height) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, CONFIG.GROUND_Y);
    skyGrad.addColorStop(0, '#0f172a');
    skyGrad.addColorStop(0.55, '#1e3a5f');
    skyGrad.addColorStop(1, '#f97316');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Sun glow near horizon
    const sunGrad = ctx.createRadialGradient(980, 460, 15, 980, 460, 190);
    sunGrad.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
    sunGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(780, 260, 400, 320);
  }

  drawCitySkyline(ctx) {
    const horizonY = CONFIG.GROUND_Y;

    SKYLINE_BUILDINGS.forEach((b, idx) => {
      const topY = horizonY - b.h;
      ctx.fillStyle = idx % 2 === 0 ? '#162033' : '#1b2840';
      ctx.fillRect(b.x, topY, b.w, b.h);

      // Subtle window grid
      ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
      for (let wy = topY + 18; wy < horizonY - 25; wy += 24) {
        for (let wx = b.x + 12; wx < b.x + b.w - 16; wx += 18) {
          if ((wx + wy) % 3 !== 0) {
            ctx.fillRect(wx, wy, 8, 12);
          }
        }
      }
    });
  }

  drawConcreteGround(ctx, width, height) {
    const groundY = CONFIG.GROUND_Y;
    const groundHeight = height - groundY;

    // Concrete surface
    const groundGrad = ctx.createLinearGradient(0, groundY, 0, height);
    groundGrad.addColorStop(0, '#64748b');
    groundGrad.addColorStop(1, '#334155');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, width, groundHeight);

    // Top coping / curb highlight
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, groundY, width, 5);

    // Concrete expansion joint lines
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 120; x < width; x += 180) {
      ctx.beginPath();
      ctx.moveTo(x, groundY + 5);
      ctx.lineTo(x - 35, height);
      ctx.stroke();
    }
  }

  drawRamps(ctx) {
    const groundY = CONFIG.GROUND_Y;

    // Left quarter-pipe ramp
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(0, groundY - 115);
    ctx.quadraticCurveTo(95, groundY - 110, 155, groundY);
    ctx.closePath();
    ctx.fill();

    // Left ramp coping
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, groundY - 115);
    ctx.quadraticCurveTo(95, groundY - 110, 155, groundY);
    ctx.stroke();

    // Center launch / funbox ramp
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(560, groundY);
    ctx.lineTo(645, groundY - 70);
    ctx.lineTo(755, groundY - 70);
    ctx.lineTo(840, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(560, groundY);
    ctx.lineTo(645, groundY - 70);
    ctx.lineTo(755, groundY - 70);
    ctx.lineTo(840, groundY);
    ctx.stroke();

    // Right quarter-pipe ramp
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(1110, groundY);
    ctx.quadraticCurveTo(1185, groundY - 115, 1289, groundY - 125);
    ctx.lineTo(1289, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(1110, groundY);
    ctx.quadraticCurveTo(1185, groundY - 115, 1289, groundY - 125);
    ctx.stroke();
  }

  drawHUD(ctx, gameState) {
    ctx.save();

    // Top HUD bar background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.roundRect(20, 16, 1040, 62, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Game Title
    ctx.fillStyle = '#f97316';
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(CONFIG.GAME_TITLE, 40, 47);

    // Level
    const levelLabel = `Level ${String(gameState.level).padStart(2, '0')}`;
    this.drawHudStat(ctx, 'LEVEL', levelLabel, 340, 47, '#38bdf8');

    // Score
    this.drawHudStat(ctx, 'SCORE', String(gameState.score), 495, 47, '#f8fafc');

    // Balance
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('BALANCE', 645, 34);

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(645, 44, 150, 12, 6);
    ctx.fill();

    const balanceRatio = Math.max(0, Math.min(1, gameState.balance / 100));
    ctx.fillStyle = balanceRatio > 0.35 ? '#22c55e' : '#ef4444';
    ctx.beginPath();
    ctx.roundRect(645, 44, 150 * balanceRatio, 12, 6);
    ctx.fill();

    // Timer
    const seconds = Math.max(0, Math.ceil(gameState.timer));
    this.drawHudStat(ctx, 'TIMER', `${seconds}s`, 855, 47, '#fde047');

    ctx.restore();
  }

  drawHudStat(ctx, label, value, x, centerY, valueColor) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(label, x, centerY - 13);

    ctx.fillStyle = valueColor;
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(value, x, centerY + 9);
  }
}
