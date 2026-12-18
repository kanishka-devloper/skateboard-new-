import { CONFIG, GAME_STATES } from './config.js';
import { Skater } from './skater.js';
import { Renderer } from './renderer.js';

export class Game {
  constructor() {
    this.container = document.getElementById('game-container');
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.overlay = document.getElementById('overlay');
    this.overlayTitle = document.getElementById('overlay-title');
    this.overlaySubtitle = document.getElementById('overlay-subtitle');

    this.btnStart = document.getElementById('btn-start');
    this.btnResume = document.getElementById('btn-resume');
    this.btnOverlayRestart = document.getElementById('btn-overlay-restart');
    this.btnPause = document.getElementById('btn-pause');
    this.btnRestart = document.getElementById('btn-restart');

    this.skater = new Skater();
    this.renderer = new Renderer(this.ctx);

    this.state = GAME_STATES.START;
    this.level = CONFIG.INITIAL_LEVEL;
    this.score = 0;
    this.balance = CONFIG.INITIAL_BALANCE;
    this.timer = CONFIG.INITIAL_TIMER;
    this.currentTrick = '';
    this.trickDisplayTimer = 0;
    this.input = { left: false, right: false, jump: false };

    this.lastTimestamp = 0;
    this.rafId = null;

    this.bindEvents();
    this.handleResize();
    this.syncUI();
  }

  bindEvents() {
    window.addEventListener('resize', () => this.handleResize());

    this.btnStart.addEventListener('click', () => this.start());
    this.btnPause.addEventListener('click', () => this.pause());
    this.btnResume.addEventListener('click', () => this.resume());
    this.btnRestart.addEventListener('click', () => this.restart());
    this.btnOverlayRestart.addEventListener('click', () => this.restart());

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (this.state === GAME_STATES.PLAYING) {
          this.pause();
        } else if (this.state === GAME_STATES.PAUSED) {
          this.resume();
        }
        return;
      }

      if (this.state === GAME_STATES.PLAYING) {
        if (e.code === 'Space' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
        }
        if (!e.repeat) {
          this.handleTrickInput(e);
        }
      }

      this.setKeyState(e, true);
    });

    window.addEventListener('keyup', (e) => {
      this.setKeyState(e, false);
    });

    window.addEventListener('blur', () => {
      this.resetInput();
    });
  }

  handleResize() {
    const targetRatio = CONFIG.LOGICAL_WIDTH / CONFIG.LOGICAL_HEIGHT;
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    const windowRatio = windowWidth / windowHeight;

    let displayWidth;
    let displayHeight;

    if (windowRatio > targetRatio) {
      displayHeight = windowHeight;
      displayWidth = Math.floor(displayHeight * targetRatio);
    } else {
      displayWidth = windowWidth;
      displayHeight = Math.floor(displayWidth / targetRatio);
    }

    this.container.style.width = `${displayWidth}px`;
    this.container.style.height = `${displayHeight}px`;
  }

  startLoop() {
    this.lastTimestamp = performance.now();
    const loop = (timestamp) => {
      const dt = Math.min(0.1, (timestamp - this.lastTimestamp) / 1000);
      this.lastTimestamp = timestamp;

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  update(dt) {
    if (this.state !== GAME_STATES.PLAYING) {
      return;
    }

    this.skater.update(dt, this.input);

    if (this.skater.isGrounded && this.balance < 100) {
      this.balance = Math.min(100, this.balance + CONFIG.BALANCE_RECOVERY_RATE * dt);
    }

    if (this.trickDisplayTimer > 0) {
      this.trickDisplayTimer = Math.max(0, this.trickDisplayTimer - dt);
      if (this.trickDisplayTimer === 0) {
        this.currentTrick = '';
      }
    }

    if (this.timer > 0) {
      this.timer = Math.max(0, this.timer - dt);
    }
  }

  render() {
    this.renderer.render(
      {
        state: this.state,
        level: this.level,
        score: this.score,
        balance: this.balance,
        timer: this.timer,
        currentTrick: this.currentTrick,
      },
      this.skater
    );
  }

  start() {
    this.state = GAME_STATES.PLAYING;
    this.syncUI();
  }

  handleTrickInput(e) {
    const key = e.key.toLowerCase();
    let trick = null;
    if (key === 'j' || key === '1') {
      trick = CONFIG.TRICKS.OLLIE;
    } else if (key === 'k' || key === '2') {
      trick = CONFIG.TRICKS.KICKFLIP;
    } else if (key === 'l' || key === '3') {
      trick = CONFIG.TRICKS.HEELFLIP;
    }

    if (trick && this.skater.startTrick(trick)) {
      this.score += trick.points;
      this.balance = Math.max(0, this.balance - trick.balanceCost);
      this.currentTrick = `${trick.name} +${trick.points}`;
      this.trickDisplayTimer = 1.4;
    }
  }

  setKeyState(e, isDown) {
    const key = e.key.toLowerCase();
    if (e.key === 'ArrowLeft' || key === 'a') {
      this.input.left = isDown;
    } else if (e.key === 'ArrowRight' || key === 'd') {
      this.input.right = isDown;
    } else if (e.code === 'Space' || e.key === ' ') {
      this.input.jump = isDown;
    }
  }

  resetInput() {
    this.input.left = false;
    this.input.right = false;
    this.input.jump = false;
  }

  pause() {
    if (this.state !== GAME_STATES.PLAYING) return;
    this.state = GAME_STATES.PAUSED;
    this.resetInput();
    this.syncUI();
  }

  resume() {
    if (this.state !== GAME_STATES.PAUSED) return;
    this.state = GAME_STATES.PLAYING;
    this.lastTimestamp = performance.now();
    this.syncUI();
  }

  restart() {
    this.level = CONFIG.INITIAL_LEVEL;
    this.score = 0;
    this.balance = CONFIG.INITIAL_BALANCE;
    this.timer = CONFIG.INITIAL_TIMER;
    this.currentTrick = '';
    this.trickDisplayTimer = 0;
    this.skater.reset();
    this.resetInput();
    this.state = GAME_STATES.PLAYING;
    this.lastTimestamp = performance.now();
    this.syncUI();
  }

  syncUI() {
    const isStart = this.state === GAME_STATES.START;
    const isPlaying = this.state === GAME_STATES.PLAYING;
    const isPaused = this.state === GAME_STATES.PAUSED;

    this.overlay.hidden = isPlaying;
    this.btnPause.hidden = !isPlaying;
    this.btnRestart.hidden = isStart;

    this.btnStart.hidden = !isStart;
    this.btnResume.hidden = !isPaused;
    this.btnOverlayRestart.hidden = !isPaused;

    if (isStart) {
      this.overlayTitle.textContent = CONFIG.GAME_TITLE;
      this.overlaySubtitle.textContent = 'Phase 01 — Skatepark Ready';
    } else if (isPaused) {
      this.overlayTitle.textContent = 'PAUSED';
      this.overlaySubtitle.textContent = 'Take a breather or jump back in.';
    }
  }
}
