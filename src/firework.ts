import { randomRange, distance } from './utils';
import { Particle } from './particle';

export type FWState = 'growing' | 'exploded' | 'done';

export interface FireworkOptions {
  x: number;
  y: number;
  colors: string[];
  maxRadius: number; // px
  growDuration: number; // ms
}

export class Firework {
  x: number;
  y: number;
  state: FWState = 'growing';
  t: number = 0; // elapsed grow time
  maxRadius: number;
  growDuration: number;
  colors: string[];
  radius: number = 0;
  particles: Particle[] = [];
  trail: {x:number;y:number;alpha:number}[] = [];
  // Track if this firework timed out (miss) and whether the miss has been counted by the game
  missed: boolean = false;
  missCounted: boolean = false;

  constructor(opts: FireworkOptions) {
    this.x = opts.x;
    this.y = opts.y;
    this.colors = opts.colors;
    this.maxRadius = opts.maxRadius;
    this.growDuration = opts.growDuration;
  }

  update(dt: number) {
    if (this.state === 'growing') {
      this.t += dt;
      const p = Math.min(1, this.t / this.growDuration);
      this.radius = p * this.maxRadius;
      // keep a short trail
      this.trail.push({ x: this.x, y: this.y, alpha: 0.6 * (1 - p) + 0.2 });
      if (this.trail.length > 12) this.trail.shift();
      if (this.t >= this.growDuration) {
        this.explode(false); // timeout = miss
      }
    } else if (this.state === 'exploded') {
      this.particles.forEach(p => p.update(dt));
      this.particles = this.particles.filter(p => p.alive);
      if (this.particles.length === 0) this.state = 'done';
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (this.state === 'growing') {
      // trail
      ctx.save();
      ctx.lineWidth = 2;
      for (let i = 0; i < this.trail.length - 1; i++) {
        const a = this.trail[i];
        const b = this.trail[i + 1];
        ctx.strokeStyle = `rgba(255,255,255,${a.alpha * 0.3})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();

      // core circle
      const grd = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
      grd.addColorStop(0, 'rgba(255,255,255,0.9)');
      grd.addColorStop(0.5, this.colors[0]);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.stroke();
    } else if (this.state === 'exploded') {
      this.particles.forEach(p => p.draw(ctx));
    }
  }

  isClickable(): boolean {
    return this.state === 'growing';
  }

  isClicked(px: number, py: number): boolean {
    if (!this.isClickable()) return false;
    return distance(this.x, this.y, px, py) <= this.radius;
  }

  explode(hit: boolean) {
    if (this.state !== 'growing') return;
    this.state = 'exploded';
    if (!hit) this.missed = true;
    const count = Math.floor(randomRange(15, 26));
    const palette = this.colors;
    for (let i = 0; i < count; i++) {
      const angle = randomRange(0, Math.PI * 2);
      const speed = randomRange(120, 340);
      const size = randomRange(1.5, 3.8);
      const color = palette[Math.floor(randomRange(0, palette.length))];
      this.particles.push(new Particle({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size,
        life: randomRange(600, 1200),
        gravity: 260
      }));
    }
    // if hit == false, considered a miss handled by Game
  }
}
