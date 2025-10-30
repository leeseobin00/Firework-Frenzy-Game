import { Game, GameState } from './game';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

const game = new Game(canvas, (s: GameState)=>{
  // state changed hook if needed
});

let last = performance.now();
function loop(now: number) {
  const dt = Math.min(50, now - last); // clamp to avoid huge steps
  last = now;
  game.update(dt);
  game.draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function getPos(e: MouseEvent | TouchEvent) {
  if (e instanceof MouseEvent) return { x: e.clientX, y: e.clientY };
  const t = e.touches[0] || e.changedTouches[0];
  return { x: t.clientX, y: t.clientY };
}

const onPointer = (e: MouseEvent | TouchEvent) => {
  e.preventDefault();
  const p = getPos(e);
  game.handlePointer(p.x, p.y);
};

canvas.addEventListener('mousedown', onPointer);
canvas.addEventListener('touchstart', onPointer, { passive: false });
