// Sound — fully synthesised WebAudio, zero external files. Surf noise and
// rigging whistle run as a quiet ambient bed; cannon, splash and hit cues
// are short synthesized bursts. Unlocks on the first pointer or key gesture.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambient = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.startAmbient();
    } catch (e) { this.ctx = null; }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  noiseBuffer(seconds = 1) {
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  startAmbient() {
    const ctx = this.ctx;
    // Surf: looped noise through a lowpass, gain breathing with the swell.
    const surf = ctx.createBufferSource();
    surf.buffer = this.noiseBuffer(2);
    surf.loop = true;
    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 420;
    const surfGain = ctx.createGain();
    surfGain.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(surfGain.gain);
    surf.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(this.master);
    surf.start();
    lfo.start();
    // Rigging whistle: bandpassed noise, very quiet, pitch follows the wind.
    const wind = ctx.createBufferSource();
    wind.buffer = this.noiseBuffer(2);
    wind.loop = true;
    wind.playbackRate.value = 0.7;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 900;
    windFilter.Q.value = 6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.012;
    wind.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.master);
    wind.start();
    this.ambient = { surfGain, windGain };
  }

  setWindLevel(level) {
    if (this.ambient) this.ambient.windGain.gain.value = 0.006 + 0.02 * level;
  }

  burst(freq, dur, vol, type = 'lowpass') {
    if (!this.ctx) return;
    try {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(dur + 0.05);
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start();
      src.stop(ctx.currentTime + dur + 0.05);
    } catch (e) { /* sound is garnish, never fatal */ }
  }

  thump(freq, dur, vol) {
    if (!this.ctx) return;
    try {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + dur);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (e) { /* ignore */ }
  }

  boom() { this.burst(300, 0.7, 0.5); this.thump(120, 0.5, 0.5); }
  splash() { this.burst(900, 0.35, 0.22, 'bandpass'); }
  hit() { this.burst(500, 0.25, 0.3); this.thump(180, 0.2, 0.3); }
  click() { this.burst(1600, 0.06, 0.12, 'highpass'); }
  coin() { this.thump(880, 0.12, 0.2); }
  fanfare() {
    if (!this.ctx) return;
    [523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.thump(f, 0.35, 0.25), i * 140);
    });
  }
}
