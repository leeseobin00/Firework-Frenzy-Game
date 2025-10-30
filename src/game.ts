import confetti from 'canvas-confetti';
import { AudioManager } from './audio';
import { Firework } from './firework';
import { Particle } from './particle';
import { randomRange, saveHighScore, loadHighScore, clamp } from './utils';
import { UI } from './ui';

export type GameState = 'menu' | 'playing' | 'gameover';

export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  fireworks: Firework[] = [];
  particles: Particle[] = [];
  audio = new AudioManager();
  ui = new UI();

  state: GameState = 'menu';
  score = 0;
  combo = 0;
  misses = 0;
  highScore = 0;

  // Timing
  roundMs = 60_000;
  timeRemaining = this.roundMs;
  spawnTimer = 0;
  nextSpawn = 0;

  // Shake
  shakeTime = 0;
  shakeMag = 0;

  // Background ambient fireworks timer
  ambientTimer = 0;
  // Debounce for miss counting to avoid double-decrements from overlapping events
  lastMissAt = -1;

  constructor(canvas: HTMLCanvasElement, private onStateChange: (s: GameState)=>void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No 2D context');
    this.ctx = ctx;
    this.highScore = loadHighScore();
    this.resetSpawnTime();
  }

  private difficulty(): number {
    // 0 at round start -> 1 at round end
    const p = 1 - this.timeRemaining / this.roundMs;
    return clamp(p, 0, 1);
  }

  private registerMiss() {
    this.combo = 0;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (this.lastMissAt >= 0 && (now - this.lastMissAt) < 80) return;
    this.lastMissAt = now;
    this.misses += 1;
    if (this.misses >= 5) {
      this.endRound(true);
    }
  }

  startRound() {
    this.state = 'playing';
    this.onStateChange(this.state);
    this.score = 0;
    this.combo = 0;
    this.misses = 0;
    this.timeRemaining = this.roundMs;
    this.fireworks = [];
    this.particles = [];
    this.spawnTimer = 0;
    this.resetSpawnTime();
    this.shakeTime = 0;
    this.lastMissAt = -1;
  }

  endRound(triggeredByMisses: boolean) {
    const naturalEnd = !triggeredByMisses && this.timeRemaining <= 0;
    const perfect = naturalEnd && this.misses === 0;
    if (perfect) this.score += 500; // Perfect round bonus
    const prevBest = this.highScore;
    saveHighScore(this.score);
    this.highScore = loadHighScore();

    if (naturalEnd) {
      // celebration confetti
      confetti({ particleCount: 120, spread: 75, origin: { x: 0.5, y: 0.3 } });
      confetti({ particleCount: 80, angle: 60, spread: 55, origin: { x: 0.2, y: 0.4 } });
      confetti({ particleCount: 80, angle: 120, spread: 55, origin: { x: 0.8, y: 0.4 } });
    }

    this.state = 'gameover';
    this.onStateChange(this.state);
  }

  enableAudio() {
    this.audio.enable();
  }

  private resetSpawnTime() {
    const d = this.difficulty();
    // Spawn faster as difficulty rises
    const minMs = 800 - d * 350; // 800 -> 450
    const maxMs = 1500 - d * 700; // 1500 -> 800
    this.nextSpawn = randomRange(Math.max(200, minMs), Math.max(250, Math.max(minMs, maxMs)));
  }

  update(dt: number) {
    this.ui.update(dt);

    if (this.state !== 'playing') return;

    // round timer
    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.endRound(false);
      return;
    }

    // spawn fireworks
    this.spawnTimer += dt;
    if (this.spawnTimer >= this.nextSpawn) {
      this.spawnTimer = 0;
      this.resetSpawnTime();
      this.spawnFirework();
    }

    // update active fireworks
    for (const fw of this.fireworks) fw.update(dt);

    // count timeouts as misses once
    for (const fw of this.fireworks) {
      if (fw.missed && !fw.missCounted) {
        fw.missCounted = true;
        this.registerMiss();
        if (this.state !== 'playing') return;
      }
    }
    // collect finished fireworks and promote their particles to global list
    const remaining: Firework[] = [];
    for (const fw of this.fireworks) {
      if (fw.state === 'done') continue;
      if (fw.state === 'exploded') {
        // Once exploded, keep it until its own particles finish; draw handles these
      }
      if (fw.state === 'growing') {
        // still active
      }
      remaining.push(fw);
    }
    this.fireworks = remaining;

    // Ambient distant fireworks for vibe
    this.ambientTimer += dt;
    if (this.ambientTimer > 1800) {
      this.ambientTimer = 0;
      this.spawnAmbientParticleBurst();
    }

    // update shake
    if (this.shakeTime > 0) this.shakeTime -= dt;
  }

  private spawnAmbientParticleBurst() {
    // faint particles in the distance
    const x = this.canvas.width * Math.random();
    const y = this.canvas.height * randomRange(0.05, 0.3);
    const count = 12;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = randomRange(40, 95);
      const size = randomRange(0.8, 1.4);
      const color = ['#ff6b6b','#60a5fa','#fbbf24','#ffffff'][Math.floor(Math.random()*4)];
      this.particles.push(new Particle({ x, y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed, color, size, life: randomRange(800,1400), gravity: 100 }));
    }
  }

  private spawnFirework() {
    const x = this.canvas.width * randomRange(0.1, 0.9);
    const y = this.canvas.height * 0.1; // 10% from top
    const palette = [
      ['#ff3b3b', '#ffd1d1', '#ffffff'],
      ['#60a5fa', '#dbeafe', '#ffffff'],
      ['#fbbf24', '#fef3c7', '#ffffff'],
      ['#ffffff', '#e2e8f0', '#cbd5e1'],
      ['#ef4444', '#3b82f6', '#ffffff'],
    ][Math.floor(Math.random() * 5)];

    const d = this.difficulty();
    const baseGrow = 1200;
    const growDuration = Math.max(450, baseGrow - d * 500); // 1200 -> 700
    this.fireworks.push(new Firework({ x, y, colors: palette, maxRadius: 50, growDuration }));

    // At higher difficulty, occasionally spawn a second simultaneous firework
    if (Math.random() < d * 0.35) {
      const x2 = this.canvas.width * randomRange(0.1, 0.9);
      const y2 = this.canvas.height * 0.1;
      const palette2 = palette;
      this.fireworks.push(new Firework({ x: x2, y: y2, colors: palette2, maxRadius: 50, growDuration }));
    }
  }

  handlePointer(x: number, y: number) {
    if (this.state === 'menu') {
      this.enableAudio();
      this.startRound();
      return;
    }
    if (this.state === 'gameover') {
      this.startRound();
      return;
    }

    // playing
    // find topmost clickable firework that contains point
    let hitIndex = -1;
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      if (fw.isClickable() && fw.isClicked(x, y)) { hitIndex = i; break; }
    }

    if (hitIndex >= 0) {
      const fw = this.fireworks[hitIndex];
      fw.explode(true);
      this.audio.pop();
      // score
      this.score += 10 + 5 * this.combo;
      this.combo += 1;
      if (this.combo >= 5) {
        this.ui.triggerComboFlash();
        this.shakeTime = 240;
        this.shakeMag = Math.min(12, 4 + this.combo * 1.6);
      }
    } else {
      // miss
      this.registerMiss();
    }
  }

  // Called when a firework times out to count as miss
  checkTimeoutMisses() {
    // if any fireworks switched from growing -> exploded due to timeout this frame, we treat as miss.
    // We can detect by checking fireworks whose t >= growDuration and state just changed.
    // Simpler: in update loop above we call explode(false) when grow time reached; here we just count any that are exploded and t >= growDuration and had not been clicked.
    // To ensure we don't double count, we can count misses when explode(false) happens. For simplicity, we count by scanning and tagging.
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // sky background gradient (deeper than CSS for parallax feel)
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0a1540');
    sky.addColorStop(0.6, '#030712');
    sky.addColorStop(1, '#000000');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // subtle stars sprinkled
    // a cheap approach: small translucent dots based on hashing time
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 40; i++) {
      const sx = ((i * 123.45) % 1) * w + (Math.sin(i) * 13 % 1) * 10;
      const sy = ((i * 54.321) % 1) * h * 0.6;
      ctx.fillRect((sx + (Date.now()/50 % w)) % w, sy, 1.2, 1.2);
    }
    ctx.restore();

    // screen shake
    if (this.shakeTime > 0) {
      const t = this.shakeTime / 1000;
      const dx = (Math.random() - 0.5) * this.shakeMag;
      const dy = (Math.random() - 0.5) * this.shakeMag;
      ctx.save();
      ctx.translate(dx, dy);
      this.drawWorld();
      ctx.restore();
    } else {
      this.drawWorld();
    }

    // HUD or screens
    if (this.state === 'menu') {
      this.ui.drawMenu(ctx, this.highScore);
    } else if (this.state === 'playing') {
      this.ui.drawHUD(ctx, { timeRemainingMs: this.timeRemaining, score: this.score, combo: this.combo, misses: this.misses, highScore: this.highScore });
    } else if (this.state === 'gameover') {
      this.ui.drawGameOver(ctx, this.score, this.highScore, this.score === this.highScore);
    }
  }

  private drawWorld() {
    const ctx = this.ctx;

    // background ambient particles
    this.particles.forEach(p => p.update(16));
    this.particles = this.particles.filter(p => p.alive);
    this.particles.forEach(p => p.draw(ctx));

    // fireworks
    this.fireworks.forEach(fw => fw.draw(ctx));
  }
}
