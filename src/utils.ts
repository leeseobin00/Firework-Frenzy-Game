export function randomRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

export function distance(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.hypot(dx, dy);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const HS_KEY = 'fojff_high_score_v1';

export function loadHighScore(): number {
  const raw = localStorage.getItem(HS_KEY);
  const n = raw ? Number(raw) : 0;
  return Number.isFinite(n) ? n : 0;
}

export function saveHighScore(score: number): void {
  const best = loadHighScore();
  if (score > best) localStorage.setItem(HS_KEY, String(score));
}

export function formatTime(ms: number): string {
  // Display "00:60" at round start down to "00:00"
  const total = clamp(Math.ceil(ms / 1000), 0, 60);
  return `00:${String(total).padStart(2, '0')}`;
}
