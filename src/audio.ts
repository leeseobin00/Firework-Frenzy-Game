export class AudioManager {
  private ctx: AudioContext | null = null;
  private enabled = false;

  enable() {
    if (!this.ctx) this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.enabled = true;
  }

  pop(volume = 0.2): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(220, now);
    o.frequency.exponentialRampToValueAtTime(1100, now + 0.05);
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(volume, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    o.connect(g).connect(this.ctx.destination);
    o.start(now);
    o.stop(now + 0.13);
  }
}
