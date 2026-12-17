import { CONFIG } from './config.js';

export class Skater {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 280;
    this.y = CONFIG.GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.isGrounded = true;
    this.facing = 1;
    this.wheelAngle = 0;
    this.tilt = 0;
    this.bobPhase = 0;
  }

  update(dt, input = {}) {
    // Horizontal acceleration & deceleration
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir !== 0) {
      this.facing = moveDir;
      this.vx += moveDir * CONFIG.SKATER_ACCEL * dt;
      this.vx = Math.max(-CONFIG.SKATER_MAX_SPEED, Math.min(CONFIG.SKATER_MAX_SPEED, this.vx));
    } else {
      const decel = CONFIG.SKATER_DECEL * dt;
      if (Math.abs(this.vx) <= decel) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * decel;
      }
    }

    // Jump when grounded
    if (input.jump && this.isGrounded) {
      this.vy = CONFIG.SKATER_JUMP_VELOCITY;
      this.isGrounded = false;
    }

    // Apply gravity
    if (!this.isGrounded) {
      this.vy += CONFIG.GRAVITY * dt;
    }

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Screen boundary clamping
    const minX = CONFIG.SKATER_HALF_WIDTH;
    const maxX = CONFIG.LOGICAL_WIDTH - CONFIG.SKATER_HALF_WIDTH;
    if (this.x < minX) {
      this.x = minX;
      this.vx = 0;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = 0;
    }

    // Ground collision detection
    if (this.y >= CONFIG.GROUND_Y) {
      this.y = CONFIG.GROUND_Y;
      this.vy = 0;
      this.isGrounded = true;
    }

    // Movement animations
    this.wheelAngle += (this.vx * dt) / 5;
    const targetTilt = this.isGrounded
      ? (this.vx / CONFIG.SKATER_MAX_SPEED) * 0.06
      : Math.max(-0.18, Math.min(0.18, this.vy / 2500));
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 12);

    // Subtle idle breathing/bobbing when standing still
    this.bobPhase += dt * (Math.abs(this.vx) > 10 ? 6 : 3);
  }

  draw(ctx) {
    const bobOffset = this.isGrounded ? Math.sin(this.bobPhase) * 1.5 : 0;
    const baseX = this.x;
    const baseY = this.y + bobOffset;
    const heightAboveGround = Math.max(0, CONFIG.GROUND_Y - this.y);
    const shadowScale = Math.max(0.45, 1 - heightAboveGround / 220);

    ctx.save();

    // Ground shadow (scales with jump height)
    ctx.fillStyle = `rgba(15, 23, 42, ${0.35 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(baseX, CONFIG.GROUND_Y + 3, 44 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Apply board/body tilt and facing direction
    ctx.translate(baseX, baseY);
    ctx.rotate(this.tilt);
    ctx.scale(this.facing, 1);

    // Skateboard deck + grip tape
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.roundRect(-42, -14, 84, 8, 4);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-38, -15, 76, 2.5);

    // Trucks
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-28, -6, 10, 4);
    ctx.fillRect(18, -6, 10, 4);

    // Wheels with rotation indicator
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(-23, -2, 5, 0, Math.PI * 2);
    ctx.arc(23, -2, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#475569';
    const spokeX = Math.cos(this.wheelAngle) * 2.5;
    const spokeY = Math.sin(this.wheelAngle) * 2.5;
    ctx.beginPath();
    ctx.arc(-23 + spokeX, -2 + spokeY, 1.5, 0, Math.PI * 2);
    ctx.arc(23 + spokeX, -2 + spokeY, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Skater legs
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -40);
    ctx.lineTo(-16, -14);
    ctx.moveTo(10, -40);
    ctx.lineTo(16, -14);
    ctx.stroke();

    // Skater torso
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(-14, -78, 28, 40, 8);
    ctx.fill();

    // Skater arms
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-14, -70);
    ctx.lineTo(-30, -52);
    ctx.moveTo(14, -70);
    ctx.lineTo(30, -52);
    ctx.stroke();

    // Skater head + helmet
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -92, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -95, 14, Math.PI, 0);
    ctx.fill();

    ctx.restore();
  }
}
