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
    this.boardAngle = 0;
    this.trickSpinSpeed = 0;
    this.activeTrick = null;
    this.bobPhase = 0;
    this.landingSquash = 0;
    this.jumpBufferTimer = 0;
    this.animCrouch = 0;
    this.animLean = 0;
    this.animArmRaise = 0;
    this.particles = [];
  }

  startTrick(trick) {
    if (this.isGrounded || this.activeTrick) return false;
    this.activeTrick = trick.name;
    this.trickSpinSpeed = trick.spinSpeed;
    if (trick.name === 'OLLIE') {
      this.boardAngle = -0.35;
      this.trickSpinSpeed = 0;
    }
    this.spawnParticles(this.x, this.y, 5, '#38bdf8');
    return true;
  }

  update(dt, input = {}) {
    const wasGrounded = this.isGrounded;

    // Horizontal acceleration, air control & smooth ground friction
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const controlFactor = this.isGrounded ? 1 : CONFIG.SKATER_AIR_CONTROL;

    if (moveDir !== 0) {
      this.facing = moveDir;
      this.vx += moveDir * CONFIG.SKATER_ACCEL * controlFactor * dt;
      this.vx = Math.max(-CONFIG.SKATER_MAX_SPEED, Math.min(CONFIG.SKATER_MAX_SPEED, this.vx));
    } else if (this.isGrounded) {
      // Smooth exponential friction + gentle linear stop
      this.vx *= Math.pow(CONFIG.SKATER_FRICTION, dt * 60);
      const decel = CONFIG.SKATER_DECEL * 0.35 * dt;
      if (Math.abs(this.vx) <= decel) {
        this.vx = 0;
      }
    }

    // Jump buffering for responsive landings
    if (input.jump) {
      this.jumpBufferTimer = 0.1;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Jump when grounded
    if (this.jumpBufferTimer > 0 && this.isGrounded) {
      this.vy = CONFIG.SKATER_JUMP_VELOCITY;
      this.isGrounded = false;
      this.jumpBufferTimer = 0;
      this.landingSquash = 0;
      this.spawnParticles(this.x, CONFIG.GROUND_Y, 6, '#cbd5e1');
    }

    // Apply natural gravity (with variable jump height if space is released early)
    if (!this.isGrounded) {
      const gravityMult = this.vy < 0 && !input.jump ? CONFIG.JUMP_CUT_GRAVITY_MULT : 1;
      this.vy += CONFIG.GRAVITY * gravityMult * dt;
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
      if (!wasGrounded && this.vy > 120) {
        this.landingSquash = Math.min(1, this.vy / 600);
        this.spawnParticles(this.x, CONFIG.GROUND_Y, 8, '#fde047');
      }
      this.vy = 0;
      this.isGrounded = true;
      this.trickSpinSpeed = 0;
      this.activeTrick = null;
    }

    // Decay landing squash smoothly
    if (this.landingSquash > 0) {
      this.landingSquash = Math.max(0, this.landingSquash - dt * 6);
    }

    // Movement & trick animations
    this.wheelAngle += (this.vx * dt) / 5;
    const targetTilt = this.isGrounded
      ? (this.vx / CONFIG.SKATER_MAX_SPEED) * 0.06
      : Math.max(-0.18, Math.min(0.18, this.vy / 2500));
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 12);

    // Smooth board trick rotation & return to 0 on landing
    if (!this.isGrounded && this.trickSpinSpeed !== 0) {
      this.boardAngle += this.trickSpinSpeed * dt;
    } else {
      // Normalize angle to [-PI, PI] and ease back to 0
      const twoPi = Math.PI * 2;
      this.boardAngle = ((this.boardAngle % twoPi) + twoPi) % twoPi;
      if (this.boardAngle > Math.PI) this.boardAngle -= twoPi;
      this.boardAngle += (0 - this.boardAngle) * Math.min(1, dt * 16);
    }

    // Smoothly interpolate body posture between riding, jumping, and landing
    const speedRatio = Math.min(1, Math.abs(this.vx) / CONFIG.SKATER_MAX_SPEED);
    const airTuck = !this.isGrounded ? Math.max(0, Math.min(1, -this.vy / 450)) : 0;
    const targetCrouch = this.landingSquash * 10 + speedRatio * 3.5 + airTuck * 6;
    const targetLean = speedRatio * 3.5;
    const targetArmRaise = !this.isGrounded ? 14 : speedRatio * 5 + this.landingSquash * 6;

    const blend = Math.min(1, dt * 14);
    this.animCrouch += (targetCrouch - this.animCrouch) * blend;
    this.animLean += (targetLean - this.animLean) * blend;
    this.animArmRaise += (targetArmRaise - this.animArmRaise) * blend;

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Subtle idle breathing/bobbing when standing still
    this.bobPhase += dt * (Math.abs(this.vx) > 10 ? 6 : 3);
  }

  spawnParticles(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 140;
      const up = -40 - Math.random() * 90;
      const maxLife = 0.25 + Math.random() * 0.2;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 36,
        y: y - 2,
        vx: spread,
        vy: up,
        life: maxLife,
        maxLife,
        size: 2 + Math.random() * 2.5,
        color,
      });
    }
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

    // Jump & landing particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Apply board/body tilt and facing direction (keep board aligned with ground)
    ctx.translate(baseX, baseY);
    ctx.rotate(this.tilt);
    ctx.scale(this.facing, 1);

    const crouch = this.animCrouch;
    const bodyLean = this.animLean;
    const armRaise = this.animArmRaise;

    // Skateboard (rotates around its center during tricks)
    ctx.save();
    ctx.translate(0, -8);
    ctx.rotate(this.boardAngle);
    ctx.translate(0, 8);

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

    ctx.restore();

    // Skater legs (feet stay planted on deck at y = -14; knees bend with crouch)
    const hipY = -40 + crouch;
    const kneeY = -27 + crouch * 0.65;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-10 + bodyLean * 0.4, hipY);
    ctx.lineTo(-14, kneeY);
    ctx.lineTo(-16, -14);
    ctx.moveTo(10 + bodyLean * 0.4, hipY);
    ctx.lineTo(13, kneeY);
    ctx.lineTo(16, -14);
    ctx.stroke();

    // Skater torso
    const torsoTopY = -78 + crouch;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(-14 + bodyLean, torsoTopY, 28, 40, 8);
    ctx.fill();

    // Skater arms (balance & jump momentum)
    const shoulderY = -70 + crouch;
    const handY = -52 + crouch - armRaise;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-14 + bodyLean, shoulderY);
    ctx.lineTo(-30 + bodyLean * 0.5, handY);
    ctx.moveTo(14 + bodyLean, shoulderY);
    ctx.lineTo(30 + bodyLean * 0.5, handY);
    ctx.stroke();

    // Skater head + helmet
    const headY = -92 + crouch;
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(bodyLean, headY, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(bodyLean, headY - 3, 14, Math.PI, 0);
    ctx.fill();

    ctx.restore();
  }
}
