// The clock: one day, one night, five times. It owns the phase and the light the world is drawn at.

import { CLOCK, PALETTE } from './config.js';
import { clamp, mixHex, smoothstep } from './rng.js';

export class DayNight {
  constructor(seedClock = 0) {
    this.night = 1;
    this.phase = 'day';       // day | dusk | night | dawn | won | lost
    this.t = seedClock;        // seconds inside the current phase
    this.totalNights = CLOCK.nights;
    this.blizzard = 0;         // 0..1, a night wind that eats warmth
  }

  get isNight() {
    return this.phase === 'night' || this.phase === 'dawn';
  }

  get length() {
    return this.phase === 'day' ? CLOCK.daySeconds : CLOCK.nightSeconds;
  }

  get progress() {
    return clamp(this.t / this.length, 0, 1);
  }

  update(dt) {
    if (this.phase === 'won' || this.phase === 'lost') return;
    this.t += dt;
    if (this.phase === 'day') {
      this.blizzard = Math.max(0, this.blizzard - dt * 0.15);
      if (this.t >= CLOCK.daySeconds) {
        this.phase = 'night';
        this.t = 0;
      }
      return;
    }
    // night runs to dawn, and the last seconds of it are already glowing
    if (this.t >= CLOCK.nightSeconds) {
      if (this.night >= this.totalNights) {
        this.phase = 'won';
        return;
      }
      this.night += 1;
      this.phase = 'day';
      this.t = 0;
      this.blizzard = 0;
      return;
    }
    this.blizzard = clamp(smoothstep(2, 12, this.t) * 0.55 + 0.25, 0, 1);
    if (this.t > CLOCK.nightSeconds - CLOCK.dawn) this.phase = 'dawn';
  }

  get dark() {
    if (this.phase === 'day') return smoothstep(0.72, 1.0, this.progress) * 0.55;
    if (this.phase === 'night') return 0.55 + smoothstep(0, 0.18, this.progress) * 0.45;
    if (this.phase === 'dawn') return 0.85 * (1 - smoothstep(0.2, 1.0, this.progress)) + 0.1;
    return 0;
  }

  skyColours() {
    if (this.phase === 'day') {
      const d = this.dark;
      return [
        mixHex(PALETTE.daySky[0], PALETTE.duskSky[0], d * 1.4),
        mixHex(PALETTE.daySky[1], PALETTE.duskSky[1], d * 1.4),
        mixHex(PALETTE.daySky[2], PALETTE.duskSky[2], d * 1.4),
      ];
    }
    if (this.phase === 'night') {
      return PALETTE.nightSky;
    }
    const k = this.progress;
    return [
      mixHex(PALETTE.nightSky[0], PALETTE.dawnSky[0], k),
      mixHex(PALETTE.nightSky[1], PALETTE.dawnSky[1], k),
      mixHex(PALETTE.nightSky[2], PALETTE.dawnSky[2], k),
    ];
  }

  get starAlpha() {
    if (this.phase === 'night') return 0.9;
    if (this.phase === 'dawn') return 0.9 * (1 - this.progress);
    return 0;
  }

  get auroraAlpha() {
    if (this.phase === 'night') return 0.58 + 0.22 * Math.sin(this.t * 0.35);
    if (this.phase === 'dawn') return 0.5 * (1 - this.progress);
    return 0;
  }

  label() {
    if (this.phase === 'day') return `DAY ${this.night}`;
    if (this.phase === 'won') return 'DAWN';
    return `NIGHT ${this.night}`;
  }
}
