import { formatTime } from './utils';

export interface HUDState {
  timeRemainingMs: number;
  score: number;
  combo: number;
  misses: number; // 0..3
  highScore: number;
}

export type Screen = 'menu' | 'playing' | 'gameover';

export class UI {
  private comboFlashT = 0; // ms

  triggerComboFlash() {
    this.comboFlashT = 500; // show for 0.5s
  }

  update(dt: number) {
    if (this.comboFlashT > 0) this.comboFlashT -= dt;
  }

  drawHUD(ctx: CanvasRenderingContext2D, state: HUDState) {
    const { timeRemainingMs, score, combo, misses, highScore } = state;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 6;
    ctx.font = '28px Bangers, sans-serif';

    // Timer
    ctx.fillStyle = '#cce7ff';
    ctx.fillText(`Time: ${formatTime(timeRemainingMs)}` , 16, 12);

    // Score
    ctx.fillStyle = '#fff8cc';
    ctx.fillText(`Score: ${score}`, 16, 44);

    // Combo
    ctx.fillStyle = '#d4ffd4';
    ctx.fillText(`Combo: ${combo}x`, 16, 76);

    // High Score
    ctx.fillStyle = '#ffecd4';
    ctx.fillText(`Best: ${highScore}`, 16, 108);

    // Misses hearts (3 total)
    const heart = (x: number, y: number, on: boolean) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.2, 1.2);
      ctx.fillStyle = on ? '#ff6b6b' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.bezierCurveTo(0, -4, 16, -4, 16, 6);
      ctx.bezierCurveTo(16, 16, 0, 20, 0, 26);
      ctx.bezierCurveTo(0, 20, -16, 16, -16, 6);
      ctx.bezierCurveTo(-16, -4, 0, -4, 0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const baseX = 16;
    const baseY = 140;
    for (let i = 0; i < 5; i++) heart(baseX + i * 36, baseY, i >= misses);

    // Combo flash at 5x+
    if (combo >= 5 && this.comboFlashT > 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '64px Bangers, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = 'rgba(255,0,0,0.8)';
      ctx.lineWidth = 6;
      ctx.save();
      ctx.translate(ctx.canvas.width / 2, ctx.canvas.height * 0.2);
      ctx.rotate(Math.sin(this.comboFlashT * 0.05) * 0.05);
      ctx.strokeText('COMBO!', 0, 0);
      ctx.fillText('COMBO!', 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  drawMenu(ctx: CanvasRenderingContext2D, highScore: number) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 10;

    ctx.font = '84px Bangers, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 10;
    const cx = ctx.canvas.width / 2;
    const cy = ctx.canvas.height / 2 - 60;
    ctx.strokeText('Fourth of July', cx, cy);
    ctx.fillText('Fourth of July', cx, cy);

    ctx.strokeText('Fireworks Frenzy', cx, cy + 80);
    ctx.fillText('Fireworks Frenzy', cx, cy + 80);

    ctx.font = '36px Bangers, sans-serif';
    ctx.fillStyle = '#d1fae5';
    ctx.fillText('Tap or Click to Start', cx, cy + 160);

    ctx.font = '28px Bangers, sans-serif';
    ctx.fillStyle = '#ffedd5';
    ctx.fillText(`High Score: ${highScore}`, cx, cy + 210);

    ctx.restore();
  }

  drawGameOver(ctx: CanvasRenderingContext2D, score: number, highScore: number, isNew: boolean) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 10;

    const cx = ctx.canvas.width / 2;
    const cy = ctx.canvas.height / 2 - 40;

    ctx.font = '72px Bangers, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 10;
    ctx.strokeText('Round Over', cx, cy);
    ctx.fillText('Round Over', cx, cy);

    ctx.font = '40px Bangers, sans-serif';
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(`Score: ${score}`, cx, cy + 80);

    ctx.fillStyle = isNew ? '#22c55e' : '#cbd5e1';
    ctx.fillText(isNew ? 'New Record!' : `High Score: ${highScore}`, cx, cy + 130);

    ctx.font = '32px Bangers, sans-serif';
    ctx.fillStyle = '#d1fae5';
    ctx.fillText('Click or Tap to Replay', cx, cy + 190);

    ctx.restore();
  }
}
