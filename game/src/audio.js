// Synthesized, short, low-volume cues. AudioContext is created only by interaction.
export class LanternAudio {
  constructor() {
    this.context = null;
    this.muted = false;
  }
  unlock() {
    try {
      this.context ??= new (window.AudioContext || window.webkitAudioContext)();
      if (this.context.state === 'suspended') this.context.resume();
    } catch { /* Silent play remains fully functional. */ }
  }
  toggle() {
    this.muted = !this.muted;
    return this.muted;
  }
  tone(frequency, seconds, volume = 0.04, type = 'sine', delay = 0) {
    if (this.muted || !this.context) return;
    const context = this.context;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.72, start + seconds);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.015);
  }
  play(event) {
    if (event === 'step') this.tone(150, 0.045, 0.015, 'triangle');
    if (event === 'bump') this.tone(75, 0.08, 0.025, 'triangle');
    if (event === 'shard') [660, 880, 1320].forEach((f, i) => this.tone(f, 0.22, 0.045, 'sine', i * 0.075));
    if (event === 'flare') [220, 440, 660].forEach((f, i) => this.tone(f, 0.4, 0.035, 'sine', i * 0.055));
    if (event === 'hit') this.tone(100, 0.45, 0.07, 'sawtooth');
    if (event === 'chalk') this.tone(310, 0.09, 0.018, 'triangle');
    if (event === 'win') [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, 0.05, 'sine', i * 0.13));
  }
}
