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
    this.drawRails(ctx);
    this.drawDecorations(ctx);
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

    // Distant silhouette layer for depth
    ctx.fillStyle = '#111b2e';
    SKYLINE_BUILDINGS.forEach((b, idx) => {
      const offsetX = b.x + (idx % 2 === 0 ? 35 : -25);
      const tallH = b.h + 45;
      ctx.fillRect(offsetX, horizonY - tallH, b.w * 0.9, tallH);
    });

    SKYLINE_BUILDINGS.forEach((b, idx) => {
      const topY = horizonY - b.h;
      ctx.fillStyle = idx % 2 === 0 ? '#162033' : '#1b2840';
      ctx.fillRect(b.x, topY, b.w, b.h);

      // Rooftop rim
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.fillRect(b.x, topY, b.w, 3);

      // Rooftop antenna / AC unit
      if (idx % 3 === 0) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(b.x + b.w * 0.5 - 2, topY - 24, 4, 24);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.5, topY - 25, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (idx % 2 === 1) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(b.x + 14, topY - 10, 22, 10);
      }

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
    groundGrad.addColorStop(0.2, '#475569');
    groundGrad.addColorStop(1, '#334155');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, width, groundHeight);

    // Top coping / curb highlight & shadow
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, groundY, width, 5);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.fillRect(0, groundY + 5, width, 3);

    // Concrete expansion joint lines
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 120; x < width; x += 180) {
      ctx.beginPath();
      ctx.moveTo(x, groundY + 5);
      ctx.lineTo(x - 35, height);
      ctx.stroke();
    }

    // Subtle concrete speckles for texture
    ctx.fillStyle = 'rgba(226, 232, 240, 0.08)';
    for (let sx = 40; sx < width; sx += 65) {
      ctx.fillRect(sx, groundY + 26 + (sx % 3) * 18, 4, 2);
      ctx.fillRect(sx + 25, groundY + 62 + (sx % 4) * 14, 3, 2);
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

  drawRails(ctx) {
    const groundY = CONFIG.GROUND_Y;

    // Flat grind rail on left-center concrete
    this.drawGrindRail(ctx, 355, groundY - 38, 515, groundY - 38, groundY);

    // Flat grind rail on right-center concrete
    this.drawGrindRail(ctx, 895, groundY - 46, 1055, groundY - 46, groundY);
  }

  drawGrindRail(ctx, x1, y1, x2, y2, groundY) {
    ctx.save();

    // Support posts
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x1 + 18, y1);
    ctx.lineTo(x1 + 18, groundY);
    ctx.moveTo(x2 - 18, y2);
    ctx.lineTo(x2 - 18, groundY);
    ctx.stroke();

    // Base plates
    ctx.fillStyle = '#334155';
    ctx.fillRect(x1 + 8, groundY - 4, 20, 4);
    ctx.fillRect(x2 - 28, groundY - 4, 20, 4);

    // Main metallic rail bar
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Top specular highlight
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y1 - 1.5);
    ctx.lineTo(x2 - 2, y2 - 1.5);
    ctx.stroke();

    ctx.restore();
  }

  drawDecorations(ctx) {
    const groundY = CONFIG.GROUND_Y;

    // Skatepark floodlights
    this.drawStreetLamp(ctx, 210, groundY);
    this.drawStreetLamp(ctx, 1075, groundY);

    // Orange safety cones
    this.drawCone(ctx, 535, groundY);
    this.drawCone(ctx, 865, groundY);

    // Funbox arcade stripe decal
    ctx.fillStyle = '#f97316';
    ctx.fillRect(655, groundY - 56, 90, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(655, groundY - 47, 90, 4);

    // Park bench in background
    this.drawBench(ctx, 275, groundY);
  }

  drawBench(ctx, x, groundY) {
    ctx.save();
    // Bench legs
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, groundY - 18, 5, 18);
    ctx.fillRect(x + 65, groundY - 18, 5, 18);
    // Bench seat & backrest
    ctx.fillStyle = '#f97316';
    ctx.fillRect(x - 4, groundY - 22, 78, 5);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(x - 2, groundY - 34, 74, 4);
    ctx.restore();
  }

  drawStreetLamp(ctx, x, groundY) {
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.lineTo(x, groundY - 175);
    ctx.lineTo(x + 22, groundY - 175);
    ctx.stroke();

    // Lamp head
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 14, groundY - 178, 18, 7);

    // Warm light glow
    const glow = ctx.createRadialGradient(x + 23, groundY - 170, 2, x + 23, groundY - 150, 45);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x + 23, groundY - 150, 45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCone(ctx, x, groundY) {
    ctx.save();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(x - 9, groundY);
    ctx.lineTo(x - 3, groundY - 22);
    ctx.lineTo(x + 3, groundY - 22);
    ctx.lineTo(x + 9, groundY);
    ctx.closePath();
    ctx.fill();

    // Reflective white stripe
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x - 5, groundY - 13, 10, 4);

    // Base
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(x - 11, groundY - 3, 22, 3);
    ctx.restore();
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
    const levelLabel = `Level ${gameState.level}`;
    this.drawHudStat(ctx, 'LEVEL', levelLabel, 340, 47, '#38bdf8');

    // Score
    const scoreLabel = String(Math.max(0, Math.floor(gameState.score))).padStart(4, '0');
    this.drawHudStat(ctx, 'SCORE', scoreLabel, 485, 47, '#f8fafc');

    // Balance
    const balancePct = Math.max(0, Math.min(100, Math.round(gameState.balance)));
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`BALANCE  ${balancePct}%`, 620, 34);

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(620, 44, 150, 12, 6);
    ctx.fill();

    const balanceRatio = balancePct / 100;
    ctx.fillStyle = balanceRatio > 0.35 ? '#22c55e' : '#ef4444';
    ctx.beginPath();
    ctx.roundRect(620, 44, 150 * balanceRatio, 12, 6);
    ctx.fill();

    // Timer (MM:SS)
    const totalSeconds = Math.max(0, Math.ceil(gameState.timer));
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const secs = String(totalSeconds % 60).padStart(2, '0');
    this.drawHudStat(ctx, 'TIMER', `${mins}:${secs}`, 835, 47, '#fde047');

    // Current Trick / Controls Banner
    if (gameState.currentTrick) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.beginPath();
      ctx.roundRect(20, 88, 250, 34, 8);
      ctx.fill();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`TRICK: ${gameState.currentTrick}`, 34, 106);
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.roundRect(20, 88, 320, 28, 7);
      ctx.fill();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('Tricks (in air): J / 1 Ollie  •  K / 2 Kickflip  •  L / 3 Heelflip', 32, 102);
    }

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
