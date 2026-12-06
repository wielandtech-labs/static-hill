// Static Hill audio engine: everything is synthesized with the Web Audio API.
// Buses: ambience, radio (music + static, muffled by distance from the booth),
// tape deck (found synth tapes or the user's own files), and sound effects.

const mtof = m => 440 * 2 ** ((m - 69) / 12);

export function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const STATIONS = [
  { f: 89.3, name: 'KDRN NIGHT DRONES', kind: 'drone', bpm: 60, root: 45, scale: [0, 2, 3, 7, 10], seed: 1 },
  { f: 94.7, name: 'THE LOW END', kind: 'beat', bpm: 84, root: 41, scale: [0, 3, 5, 7, 10], seed: 2 },
  { f: 99.1, name: 'PULSE 99', kind: 'arp', bpm: 118, root: 48, scale: [0, 2, 4, 7, 9], seed: 3 },
  { f: 103.7, name: 'STATIC HILL', kind: 'ghost', bpm: 72, root: 50, scale: [0, 1, 5, 7, 8], seed: 4, secret: true },
];

export const FOUND_TAPES = [
  { title: 'FOUND TAPE 01 / test tone lullaby', kind: 'drone', bpm: 52, root: 52, scale: [0, 2, 4, 7, 9], seed: 11 },
  { title: 'FOUND TAPE 02 / station ident demo', kind: 'beat', bpm: 96, root: 43, scale: [0, 2, 3, 7, 9], seed: 12 },
  { title: 'FOUND TAPE 03 / night shift', kind: 'arp', bpm: 100, root: 45, scale: [0, 3, 5, 7, 10], seed: 13 },
];

// Per-room mix: ambience levels and how muffled the radio and tape deck sound.
const ROOM_MIX = {
  exterior:    { wind: .35, radioLp: 400, radioVol: .25, tapeLp: 300, tapeVol: .1 },
  lobby:       { room: .25, hum: .03, radioLp: 900, radioVol: .5, tapeLp: 700, tapeVol: .4 },
  booth:       { room: .1, hum: .02, radioLp: 18000, radioVol: 1, tapeLp: 500, tapeVol: .2 },
  vault:       { room: .3, radioLp: 500, radioVol: .3, tapeLp: 16000, tapeVol: 1 },
  transmitter: { room: .1, hum: .05, power: .12, radioLp: 700, radioVol: .35, tapeLp: 400, tapeVol: .15 },
  roof:        { wind: .5, power: .04, radioLp: 1500, radioVol: .45, tapeLp: 300, tapeVol: .08 },
};

// Step sequencer that plays a generative patch into four layers:
// 0 drums, 1 bass, 2 keys, 3 lead.
class Seq {
  constructor(eng, out) {
    this.eng = eng;
    const ctx = eng.ctx;
    const verb = ctx.createConvolver();
    verb.buffer = eng.impulse;
    const wet = ctx.createGain();
    wet.gain.value = .35;
    verb.connect(wet).connect(out);
    this.layers = [0, 1, 2, 3].map(i => {
      const g = ctx.createGain();
      g.connect(out);
      if (i > 1) g.connect(verb);
      return g;
    });
    this.patch = null;
    this.timer = null;
  }

  setLevels(levels) {
    levels.forEach((v, i) => this.eng.set(this.layers[i].gain, v));
  }

  play(patch) {
    if (this.patch === patch) return;
    this.patch = patch;
    this.step = 0;
    this.next = this.eng.ctx.currentTime + .06;
    this.timer ??= setInterval(() => this.pump(), 25);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.patch = null;
  }

  pump() {
    const now = this.eng.ctx.currentTime;
    if (this.next < now - .2) this.next = now + .02; // tab was throttled: skip, don't burst
    while (this.next < now + .12) {
      this.fire(this.step++, this.next);
      this.next += 60 / this.patch.bpm / 4;
    }
  }

  fire(n, t) {
    const p = this.patch, e = this.eng, [drums, bass, keys, lead] = this.layers;
    const s = n % 16, bar = Math.floor(n / 16), six = 60 / p.bpm / 4;
    const r = rng(p.seed * 1000 + (bar % 8) * 16 + s);
    const L = p.scale.length;
    const N = (i, oct = 0) => mtof(p.root + p.scale[((i % L) + L) % L] + 12 * (Math.floor(i / L) + oct));
    const chord = [0, 3, 4, 2][Math.floor(bar / 2) % 4];
    const pad = (dur, peak = .07) => [0, 2, 4].forEach(k => [-7, 7].forEach(detune =>
      e.tone(keys, { type: 'sawtooth', f: N(chord + k, 1), t, a: dur * .3, d: dur * .7, peak, detune, lp: 900 })));
    const bell = (f, peak) => {
      e.tone(keys, { f, t, d: 1.6, peak });
      e.tone(keys, { f: f * 2.76, t, d: .5, peak: peak * .3 });
    };
    const kick = (peak = .9) => e.tone(drums, { f: 150, slideTo: 45, t, d: .28, peak });
    const hat = (at, peak) => e.noiseHit(drums, { t: at, d: .04, peak, type: 'highpass', freq: 7000 });
    const snare = peak => {
      e.noiseHit(drums, { t, d: .16, peak, type: 'bandpass', freq: 1800 });
      e.tone(drums, { f: 190, t, d: .09, peak: peak * .6 });
    };

    if (p.kind === 'drone') {
      if (s === 0) e.tone(bass, { type: 'triangle', f: N(chord, -1), t, a: .4, d: six * 15, peak: .35 });
      if (s === 0 && bar % 2 === 0) pad(six * 32);
      if (r() < .12) bell(N(Math.floor(r() * 8), 2), .12);
      if (s % 8 === 4 && r() < .5) hat(t, .05);
    } else if (p.kind === 'beat') {
      const ts = t + (s % 2 ? six * .3 : 0); // swing the off-16ths
      if (s === 0 || s === 7 || s === 10) e.tone(drums, { f: 150, slideTo: 45, t: ts, d: .28, peak: .9 });
      if (s === 4 || s === 12) snare(.45);
      if (s % 2 === 0 || r() < .2) hat(ts, .1);
      if ([0, 3, 7, 10, 14].includes(s))
        e.tone(bass, { type: 'sawtooth', f: N(chord + (s === 14 ? 2 : 0), -1), t: ts, d: six * 2, peak: .4, lp: 500 });
      if (s === 0) pad(six * 14, .05);
      if (s % 2 === 0 && r() < .15)
        e.tone(lead, { type: 'triangle', f: N(chord + Math.floor(r() * 6), 1), t: ts, a: .02, d: six * 3, peak: .2 });
    } else if (p.kind === 'arp') {
      if (s % 4 === 0) kick(.8);
      if (s % 4 === 2) hat(t, .12);
      if (s === 4 || s === 12) snare(.3);
      if (s % 2 === 0) e.tone(bass, { type: 'sawtooth', f: N(chord, -1), t, d: six * 1.5, peak: .35, lp: 600 });
      e.tone(keys, { type: 'square', f: N(chord + [0, 2, 4, 7, 4, 2][s % 6], 1), t, d: .14, peak: .09, lp: 2200 });
      if (bar % 4 >= 2 && [0, 3, 6, 8, 11, 14].includes(s))
        e.tone(lead, { type: 'triangle', f: N(chord + 4 + Math.floor(r() * 4), 1), t, a: .02, d: six * 2.5, peak: .2 });
    } else if (p.kind === 'ghost') {
      if (s === 0 || s === 3) kick(.5); // heartbeat
      if (s === 0 && bar % 2 === 0) e.tone(bass, { type: 'triangle', f: N(0, -2), t, a: 1, d: six * 30, peak: .4 });
      if (s % 4 === 0 && r() < .7) bell(N(Math.floor(r() * 7), 1), .15);
      if (bar % 2 === 1 && s < 10 && s % 2 === 0) // number-station call sign
        e.tone(lead, { type: 'square', f: N([0, 4, 2, 5, 0][s / 2], 2), t, a: .01, d: six * 1.2, peak: .07, lp: 1500 });
    }
  }
}

export class Engine {
  ctx = null;
  muted = false;

  start() {
    if (this.ctx) return this.ctx.resume();
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const F = (type, freq, to, q = .7) => {
      const f = ctx.createBiquadFilter();
      f.type = type; f.frequency.value = freq; f.Q.value = q;
      if (to) f.connect(to);
      return f;
    };

    this.master = G(.9);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.analyser.smoothingTimeConstant = .8;
    this.master.connect(ctx.createDynamicsCompressor()).connect(this.analyser).connect(ctx.destination);
    this.wave = new Uint8Array(this.analyser.fftSize);
    this.freq = new Uint8Array(this.analyser.frequencyBinCount);

    // Shared white noise and a synthetic reverb impulse.
    this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.impulse = ctx.createBuffer(2, ctx.sampleRate * 2.5, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = this.impulse.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
    const loopNoise = to => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf; src.loop = true; src.connect(to); src.start();
    };
    const drone = (type, freq, to) => {
      const o = ctx.createOscillator();
      o.type = type; o.frequency.value = freq; o.connect(to); o.start();
      return o;
    };

    // Sound effects: dry bus plus a reverberant send.
    this.sfxBus = G(.6, this.master);
    this.sfxVerb = G(1, this.sfxBus);
    const verb = ctx.createConvolver();
    verb.buffer = this.impulse;
    this.sfxVerb.connect(verb).connect(G(.6, this.master));

    // Radio: music + static + tuning whistle -> room filter -> duck (under the tape deck).
    this.duck = G(1, this.master);
    this.radioFilter = F('lowpass', 18000, this.duck);
    this.radioOut = G(1, this.radioFilter);
    this.musicBus = G(0, this.radioOut);
    this.staticGain = G(0, this.radioOut);
    loopNoise(F('bandpass', 2500, this.staticGain, .5));
    this.whistleGain = G(0, this.radioOut);
    this.whistle = drone('sine', 900, this.whistleGain);

    // Tape deck.
    this.tapeFilter = F('lowpass', 16000, this.master);
    this.tapeBus = G(.9, this.tapeFilter);
    this.hiss = G(0, this.tapeBus);
    loopNoise(F('highpass', 5000, this.hiss));

    // Ambience beds, all running, faded per room.
    this.amb = { wind: G(0, this.master), hum: G(0, this.master), room: G(0, this.master), power: G(0, this.master) };
    const windBp = F('bandpass', 500, this.amb.wind, .8);
    loopNoise(windBp);
    drone('sine', .13, G(300, windBp.frequency)); // gusts sweep the filter
    drone('sine', 60, this.amb.hum);
    drone('sine', 120, G(.5, this.amb.hum));
    drone('sawtooth', 180, F('lowpass', 400, G(.15, this.amb.hum)));
    loopNoise(F('lowpass', 180, this.amb.room));
    drone('sine', 90, this.amb.power);
    drone('sine', 135, G(.6, this.amb.power));
    drone('sine', 270.5, G(.2, this.amb.power));

    this.radio = new Seq(this, this.musicBus);
    this.tape = new Seq(this, this.tapeBus);
  }

  set(param, v, tc = .08) {
    param.setTargetAtTime(v, this.ctx.currentTime, tc);
  }

  mute(on) {
    this.muted = on;
    if (this.ctx) this.set(this.master.gain, on ? 0 : .9, .03);
  }

  // One oscillator voice with an attack/decay envelope.
  tone(dest, { type = 'sine', f, t, a = .005, d = .3, peak = .3, detune = 0, lp = 0, slideTo = 0 }) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + a + d);
    o.detune.value = detune;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
    let node = o;
    if (lp) {
      const fl = ctx.createBiquadFilter();
      fl.type = 'lowpass'; fl.frequency.value = lp;
      node = o.connect(fl);
    }
    node.connect(g).connect(dest);
    o.start(t);
    o.stop(t + a + d + .05);
  }

  noiseHit(dest, { t, d = .1, peak = .3, type = 'highpass', freq = 5000 }) {
    const ctx = this.ctx, src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = this.noiseBuf;
    fl.type = type; fl.frequency.value = freq;
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    src.connect(fl).connect(g).connect(dest);
    src.start(t, Math.random());
    src.stop(t + d + .05);
  }

  sfx(name, arg) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, d = this.sfxBus, v = this.sfxVerb;
    if (name === 'click') this.tone(d, { type: 'square', f: 900, t, d: .03, peak: .08, lp: 3000 });
    else if (name === 'switch') {
      this.noiseHit(d, { t, d: .05, peak: .5, type: 'lowpass', freq: 1200 });
      this.tone(d, { f: 140, t, d: .08, peak: .4 });
    } else if (name === 'door') {
      this.noiseHit(v, { t, d: .35, peak: .6, type: 'lowpass', freq: 300 });
      this.tone(v, { type: 'sawtooth', f: 90, slideTo: 150, t, a: .1, d: .35, peak: .05, lp: 700 });
    } else if (name === 'bell') {
      [1, 2.76, 5.4].forEach((m, i) => this.tone(v, { f: 1760 * m, t, d: 1.8 / (i + 1), peak: .2 / (i + 1) }));
    } else if (name === 'dtmf') {
      arg.forEach(f => this.tone(d, { f, t, a: .01, d: .25, peak: .12 }));
    } else if (name === 'star') {
      this.tone(v, { f: arg, t, d: 2.5, peak: .25 });
      this.tone(v, { f: arg * 2, t, d: 1, peak: .06 });
    } else if (name === 'powerup') {
      this.tone(v, { type: 'sawtooth', f: 40, slideTo: 220, t, a: 1.2, d: 1.2, peak: .25, lp: 900 });
      [220, 330, 440].forEach((f, i) => this.tone(v, { f, t: t + 1.2 + i * .12, d: 2, peak: .12 }));
    } else if (name === 'buzz') {
      this.tone(d, { type: 'sawtooth', f: 55, t, d: .4, peak: .35, lp: 500 });
      this.noiseHit(d, { t, d: .12, peak: .4, type: 'bandpass', freq: 2500 });
    } else if (name === 'onair') {
      [50, 57, 62, 65, 69, 74].forEach((m, i) => this.tone(v, { f: mtof(m), t: t + i * .18, d: 3.5, peak: .14 }));
    }
  }

  playTape(tape, onEnd) {
    this.stopTape();
    this.tapeOn = true;
    this.set(this.hiss.gain, .015);
    if (tape.file) {
      const el = this.tapeEl = new Audio(tape.file);
      this.ctx.createMediaElementSource(el).connect(this.tapeBus);
      el.onended = onEnd;
      el.play().catch(() => {});
    } else {
      this.tape.setLevels([.8, .8, .8, .8]);
      this.tape.play(tape);
    }
  }

  stopTape() {
    this.tapeOn = false;
    if (!this.ctx) return;
    this.set(this.hiss.gain, 0);
    this.tape.stop();
    if (this.tapeEl) {
      this.tapeEl.onended = null;
      this.tapeEl.pause();
      this.tapeEl = null;
    }
  }

  // Push the whole game state into the mix. Returns what the radio is receiving.
  apply(S) {
    let best = null, sig = 0;
    for (const st of STATIONS) {
      if (st.secret && !S.powered) continue; // the hill's own signal needs the transmitter
      const s = Math.max(0, 1 - Math.abs(S.freq - st.f) / .35);
      if (s > sig) { sig = s; best = st; }
    }
    const info = { station: S.radioOn && sig > .85 ? best : null, sig };
    if (!this.ctx) return info;

    const mix = ROOM_MIX[S.room];
    const breakersOn = S.breakers.filter(Boolean).length;
    this.set(this.amb.wind.gain, mix.wind || 0, .4);
    this.set(this.amb.room.gain, mix.room || 0, .4);
    this.set(this.amb.hum.gain, (mix.hum || 0) * (S.room === 'transmitter' ? 1 + breakersOn : 1), .2);
    this.set(this.amb.power.gain, S.powered ? mix.power || 0 : 0, .4);
    this.set(this.radioFilter.frequency, mix.radioLp, .2);
    this.set(this.radioOut.gain, mix.radioVol, .2);
    this.set(this.tapeFilter.frequency, mix.tapeLp, .2);
    this.set(this.tapeBus.gain, mix.tapeVol, .2);
    this.set(this.duck.gain, this.tapeOn ? .25 : 1, .3);

    const on = S.radioOn ? 1 : 0;
    this.set(this.musicBus.gain, on * sig ** 1.5);
    this.set(this.staticGain.gain, on * (1 - sig) ** 2 * .12);
    this.set(this.whistleGain.gain, on * sig * (1 - sig) * .06);
    this.set(this.whistle.frequency, 400 + (1 - sig) * 3000);
    if (on && best) this.radio.play(best);
    else this.radio.stop();
    this.radio.setLevels(S.faders);
    return info;
  }

  // 0..1 loudness of everything currently playing.
  level() {
    if (!this.ctx) return 0;
    this.analyser.getByteTimeDomainData(this.wave);
    let sum = 0;
    for (const v of this.wave) sum += (v - 128) ** 2;
    return Math.min(1, Math.sqrt(sum / this.wave.length) / 40);
  }

  spectrum() {
    if (this.ctx) this.analyser.getByteFrequencyData(this.freq);
    return this.freq || new Uint8Array(256);
  }
}
