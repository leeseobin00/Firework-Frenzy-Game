import { clamp } from './utils';

export const MIN_PARTICLE_SIZE = 1.2;

export interface ParticleOptions {
  x: number;
  y: number;
  color: string;
  size: number;
  vx: number;
  vy: number;
  life: number; // ms
  gravity?: number;
}

export class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number; // total life ms
  age: number; // elapsed ms
  gravity: number;

  constructor(opts: ParticleOptions) {
    this.x = opts.x;
    this.y = opts.y;
    this.vx = opts.vx;
    this.vy = opts.vy;
    this.color = opts.color;
    this.size = Math.max(opts.size, MIN_PARTICLE_SIZE);
    this.alpha = 1;
    this.life = opts.life;
    this.age = 0;
    this.gravity = opts.gravity ?? 300; // px/s^2
  }

  update(dt: number) {
    const dtSec = dt / 1000;
    this.age += dt;
    this.vy += this.gravity * dtSec;
    this.x += this.vx * dtSec;
    this.y += this.vy * dtSec;
    this.alpha = clamp(1 - this.age / this.life, 0, 1);
  }

  get alive() {
    return this.age < this.life && this.alpha > 0.01;
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.alpha;
    const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.2, this.color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
