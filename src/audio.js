(() => {
  "use strict";

  class DynamoAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.pendingTimers = new Set();
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch (_) {
          return null;
        }
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    clearScheduledTones() {
      this.pendingTimers.forEach((id) => clearTimeout(id));
      this.pendingTimers.clear();
    }

    scheduleTone(delayMs, freq, duration, type, gainVal) {
      if (this.muted) return;
      const id = setTimeout(() => {
        this.pendingTimers.delete(id);
        this.tone(freq, duration, type, gainVal);
      }, delayMs);
      this.pendingTimers.add(id);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.muted) this.clearScheduledTones();
      return this.muted;
    }

    tone(freq, duration, type = "sine", gainVal = 0.08, endFreq = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const safeDuration = Math.max(0.01, Number(duration) || 0.05);
      const safeGain = Math.max(0.002, Number(gainVal) || 0.05);
      const safeFreq = Math.max(20, Number(freq) || 220);
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(safeFreq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + safeDuration);
      }
      gain.gain.setValueAtTime(safeGain, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + safeDuration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + safeDuration);
    }

    playRotorClick(aligned = false) {
      this.tone(aligned ? 660 : 380, 0.06, "triangle", 0.07, aligned ? 880 : 320);
    }

    playAirflowAdjust(up = true) {
      this.tone(up ? 290 : 230, 0.055, "sine", 0.055, up ? 340 : 190);
    }

    playToggle(active) {
      this.tone(active ? 220 : 340, 0.11, "triangle", 0.07, active ? 440 : 160);
    }

    playJump() {
      this.tone(170, 0.09, "sine", 0.05, 310);
    }

    playTorqueWarn() {
      this.tone(420, 0.14, "sawtooth", 0.045, 520);
    }

    playTorqueSpike() {
      this.tone(190, 0.24, "sawtooth", 0.08, 65);
    }

    playDampen() {
      this.tone(520, 0.14, "triangle", 0.08, 780);
    }

    playGroupLock() {
      this.tone(523.25, 0.12, "triangle", 0.07);
      this.scheduleTone(75, 659.25, 0.18, "triangle", 0.07);
    }

    playShadowHit() {
      this.tone(140, 0.22, "sawtooth", 0.09, 55);
    }

    playVictory() {
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((n, idx) => {
        this.scheduleTone(idx * 90, n, 0.28, "triangle", 0.07);
      });
    }
  }

  window.DynamoAudio = new DynamoAudio();
})();
