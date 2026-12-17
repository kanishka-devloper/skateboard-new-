import { CONFIG } from './config.js';

export class Skater {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 280;
    this.y = CONFIG.GROUND_Y;
    this.bobPhase = 0;
  }

  update(dt) {
    // Subtle idle breathing/bobbing so the placeholder feels alive
    this.bobPhase += dt * 3;
  }

  draw(ctx) {
    const bobOffset = Math.sin(this.bobPhase) * 1.5;
    const baseX = this.x;
    const baseY = this.y + bobOffset;

    ctx.save();

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(baseX, this.y + 3, 44, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Skateboard deck + grip tape
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.roundRect(baseX - 42, baseY - 14, 84, 8, 4);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(baseX - 38, baseY - 15, 76, 2.5);

    // Trucks
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(baseX - 28, baseY - 6, 10, 4);
    ctx.fillRect(baseX + 18, baseY - 6, 10, 4);

    // Wheels
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(baseX - 23, baseY - 2, 5, 0, Math.PI * 2);
    ctx.arc(baseX + 23, baseY - 2, 5, 0, Math.PI * 2);
    ctx.fill();

    // Skater legs
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX - 10, baseY - 40);
    ctx.lineTo(baseX - 16, baseY - 14);
    ctx.moveTo(baseX + 10, baseY - 40);
    ctx.lineTo(baseX + 16, baseY - 14);
    ctx.stroke();

    // Skater torso
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(baseX - 14, baseY - 78, 28, 40, 8);
    ctx.fill();

    // Skater arms
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(baseX - 14, baseY - 70);
    ctx.lineTo(baseX - 30, baseY - 52);
    ctx.moveTo(baseX + 14, baseY - 70);
    ctx.lineTo(baseX + 30, baseY - 52);
    ctx.stroke();

    // Skater head + helmet
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(baseX, baseY - 92, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(baseX, baseY - 95, 14, Math.PI, 0);
    ctx.fill();

    ctx.restore();
  }
}
