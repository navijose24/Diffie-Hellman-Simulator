/**
 * Subtle synthesized WebAudio SFX for Secure Channel: The Game.
 * Uses only the native AudioContext with soft envelopes and a mute toggle.
 */
(() => {
  let ctx = null;
  let muted = localStorage.getItem("dh_game_muted") === "1";

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration = 0.09, type = "sine", gainPeak = 0.045, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  window.GameAudio = {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      localStorage.setItem("dh_game_muted", muted ? "1" : "0");
      if (!muted) tone(523.25, 0.08, "sine", 0.04);
      return muted;
    },
    keySend() {
      tone(440, 0.08, "triangle", 0.035);
    },
    keyMatch() {
      tone(523.25, 0.14, "sine", 0.05, 0);
      tone(659.25, 0.18, "sine", 0.05, 0.07);
    },
    keyMismatch() {
      tone(210, 0.14, "sawtooth", 0.035, 0);
      tone(165, 0.2, "sawtooth", 0.035, 0.09);
    },
    packetOk() {
      tone(620, 0.05, "sine", 0.02);
    },
    packetDrop() {
      tone(190, 0.09, "triangle", 0.03);
    },
    retransmit() {
      tone(392, 0.06, "triangle", 0.025, 0);
      tone(494, 0.07, "triangle", 0.025, 0.05);
    },
    win() {
      tone(523.25, 0.14, "sine", 0.05, 0);
      tone(659.25, 0.14, "sine", 0.05, 0.09);
      tone(783.99, 0.25, "sine", 0.055, 0.18);
    },
    fail() {
      tone(293.66, 0.14, "triangle", 0.04, 0);
      tone(220.0, 0.22, "triangle", 0.04, 0.12);
    },
  };
})();
