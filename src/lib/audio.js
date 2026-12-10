// Original procedural audio: every sound is synthesised with Web Audio,
// so there are no licensed assets and no broken media if audio is unavailable.
// Nothing plays until the player has interacted with the page.

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

class AudioEngine {
  ctx = null;
  master = null;
  sfx = null;
  bus = null;
  soundOn = true;
  musicOn = true;
  musicNodes = null;
  musicTimer = null;
  lastType = 0;

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.9;
        this.master.connect(this.ctx.destination);
        this.sfx = this.ctx.createGain();
        this.sfx.gain.value = 0.5;
        this.sfx.connect(this.master);
        this.bus = this.ctx.createGain();
        this.bus.gain.value = 0;
        this.bus.connect(this.master);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    } catch (e) {
      return false;
    }
  }

  get ready() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  setSound(on) {
    this.soundOn = on;
  }

  setMusic(on) {
    this.musicOn = on;
    if (on) this.startMusic();
    else this.stopMusic();
  }

  tone({ f = 440, f2, type = 'sine', t = 0, d = 0.15, v = 0.25, a = 0.005, dest }) {
    if (!this.ctx || !this.soundOn) return;
    const c = this.ctx;
    const at = c.currentTime + t;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + d);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(v, at + a);
    g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    o.connect(g).connect(dest || this.sfx);
    o.start(at);
    o.stop(at + d + 0.05);
  }

  noise({ t = 0, d = 0.03, v = 0.08, hp = 2000 }) {
    if (!this.ctx || !this.soundOn) return;
    const c = this.ctx;
    const at = c.currentTime + t;
    const len = Math.max(1, Math.floor(c.sampleRate * d));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = hp;
    const g = c.createGain();
    g.gain.value = v;
    src.connect(filt).connect(g).connect(this.sfx);
    src.start(at);
  }

  play(name) {
    if (!this.ctx || !this.soundOn) return;
    switch (name) {
      case 'type': {
        const now = performance.now();
        if (now - this.lastType < 45) return;
        this.lastType = now;
        this.noise({ d: 0.018, v: 0.05, hp: 3500 });
        break;
      }
      case 'click':
        this.tone({ f: 1400, type: 'square', d: 0.04, v: 0.04 });
        break;
      case 'pick':
        this.tone({ f: 660, f2: 880, type: 'triangle', d: 0.08, v: 0.08 });
        break;
      case 'drop':
        this.tone({ f: 520, f2: 390, type: 'triangle', d: 0.09, v: 0.09 });
        break;
      case 'notify':
        this.tone({ f: NOTE(81), type: 'sine', d: 0.16, v: 0.14 });
        this.tone({ f: NOTE(88), type: 'sine', t: 0.12, d: 0.24, v: 0.12 });
        break;
      case 'alert':
        for (let i = 0; i < 3; i++) {
          this.tone({ f: 880, f2: 440, type: 'sawtooth', t: i * 0.32, d: 0.26, v: 0.08 });
        }
        break;
      case 'correct':
        [72, 76, 79, 84].forEach((n, i) => this.tone({ f: NOTE(n), type: 'triangle', t: i * 0.07, d: 0.22, v: 0.13 }));
        break;
      case 'wrong':
        this.tone({ f: 160, f2: 110, type: 'square', d: 0.22, v: 0.07 });
        this.tone({ f: 155, f2: 105, type: 'sawtooth', t: 0.02, d: 0.2, v: 0.04 });
        break;
      case 'unlock':
        this.tone({ f: 300, f2: 1200, type: 'sine', d: 0.45, v: 0.1 });
        [79, 86].forEach((n, i) => this.tone({ f: NOTE(n), type: 'triangle', t: 0.3 + i * 0.1, d: 0.3, v: 0.08 }));
        break;
      case 'stamp':
        this.noise({ d: 0.12, v: 0.25, hp: 200 });
        this.tone({ f: 90, f2: 50, type: 'sine', d: 0.25, v: 0.3 });
        break;
      case 'check':
        this.tone({ f: NOTE(84), type: 'sine', d: 0.09, v: 0.07 });
        break;
      case 'success':
        [60, 64, 67, 72, 76, 79, 84].forEach((n, i) =>
          this.tone({ f: NOTE(n), type: 'triangle', t: i * 0.09, d: 1.4 - i * 0.08, v: 0.09, a: 0.02 }),
        );
        [48, 55].forEach((n) => this.tone({ f: NOTE(n), type: 'sine', t: 0.6, d: 2.2, v: 0.12, a: 0.3 }));
        break;
      case 'glitch':
        for (let i = 0; i < 6; i++) this.noise({ t: i * 0.05 + Math.random() * 0.03, d: 0.03, v: 0.12, hp: 800 + Math.random() * 3000 });
        break;
      default:
    }
  }

  // Slow, suspenseful ambient loop: a filtered minor pad, a sub pulse and sparse
  // echoing blips. It is generated live, so it loops forever without seams.
  startMusic() {
    if (!this.ctx || !this.musicOn || this.musicNodes) return;
    const c = this.ctx;
    const now = c.currentTime;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setValueAtTime(this.bus.gain.value, now);
    this.bus.gain.linearRampToValueAtTime(0.5, now + 3);

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    filter.Q.value = 2;
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    lfo.frequency.value = 0.06;
    lfoGain.gain.value = 380;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    const padGain = c.createGain();
    padGain.gain.value = 0.05;
    filter.connect(padGain).connect(this.bus);

    const voices = [0, 1, 2].map((i) => {
      const o = c.createOscillator();
      o.type = i === 0 ? 'sawtooth' : 'triangle';
      o.detune.value = (i - 1) * 7;
      o.connect(filter);
      o.start();
      return o;
    });

    const delay = c.createDelay(1.5);
    delay.delayTime.value = 0.48;
    const fb = c.createGain();
    fb.gain.value = 0.38;
    const wet = c.createGain();
    wet.gain.value = 0.5;
    delay.connect(fb).connect(delay);
    delay.connect(wet).connect(this.bus);

    const chords = [
      [45, 52, 60], // Am
      [41, 48, 57], // F
      [38, 45, 53], // Dm
      [40, 47, 56], // E
    ];
    const scale = [69, 72, 74, 76, 79, 81, 84];
    let step = 0;
    const tick = () => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      if (step % 8 === 0) {
        const ch = chords[(step / 8) % chords.length];
        voices.forEach((o, i) => o.frequency.setTargetAtTime(NOTE(ch[i]), t, 0.8));
      }
      if (step % 2 === 0) {
        const root = chords[Math.floor(step / 8) % chords.length][0];
        this.tone({ f: NOTE(root - 12), type: 'sine', d: 0.9, v: 0.12, a: 0.02, dest: this.bus });
      }
      if (Math.random() < 0.45) {
        const n = scale[Math.floor(Math.random() * scale.length)];
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.value = NOTE(n);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.025, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        o.connect(g);
        g.connect(delay);
        g.connect(this.bus);
        o.start(t);
        o.stop(t + 0.4);
      }
      step++;
    };
    tick();
    this.musicTimer = setInterval(tick, 1000);
    this.musicNodes = { voices, lfo, filter, padGain, delay, wet, fb };
  }

  stopMusic() {
    if (!this.ctx || !this.musicNodes) return;
    const n = this.musicNodes;
    const t = this.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(t);
    this.bus.gain.setValueAtTime(this.bus.gain.value, t);
    this.bus.gain.linearRampToValueAtTime(0, t + 0.6);
    clearInterval(this.musicTimer);
    this.musicNodes = null;
    setTimeout(() => {
      try {
        n.voices.forEach((o) => o.stop());
        n.lfo.stop();
        [n.filter, n.padGain, n.delay, n.wet, n.fb].forEach((x) => x.disconnect());
      } catch (e) { /* already stopped */ }
    }, 700);
  }
}

export const audio = new AudioEngine();
