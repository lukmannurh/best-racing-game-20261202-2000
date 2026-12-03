// Sunset Coast Grand Prix — synthesised sound, no audio files.
// A WebAudio engine hum whose pitch follows speed, a filtered-noise skid,
// and short beeps for the countdown and the finish. Everything is generated
// at run time; the game ships no sound files.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    engineOsc: null,
    engineGain: null,
    skidSource: null,
    skidGain: null,
    skidFilter: null,
  };

  audio.ensure = () => {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') void audio.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
    // Engine: two detuned sawtooth oscillators through a low-pass filter.
    audio.engineOsc = audio.ctx.createOscillator();
    audio.engineOsc.type = 'sawtooth';
    audio.engineOsc.frequency.value = 55;
    const osc2 = audio.ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.value = 82;
    audio.engineGain = audio.ctx.createGain();
    audio.engineGain.gain.value = 0;
    const engineFilter = audio.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 900;
    audio.engineOsc.connect(engineFilter);
    osc2.connect(engineFilter);
    engineFilter.connect(audio.engineGain);
    audio.engineGain.connect(audio.ctx.destination);
    audio.engineOsc.start();
    osc2.start();
    audio.engineOsc2 = osc2;
    // Skid: looped white noise through a band-pass filter.
    const len = audio.ctx.sampleRate;
    const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    audio.skidSource = audio.ctx.createBufferSource();
    audio.skidSource.buffer = buffer;
    audio.skidSource.loop = true;
    audio.skidFilter = audio.ctx.createBiquadFilter();
    audio.skidFilter.type = 'bandpass';
    audio.skidFilter.frequency.value = 1100;
    audio.skidGain = audio.ctx.createGain();
    audio.skidGain.gain.value = 0;
    audio.skidSource.connect(audio.skidFilter);
    audio.skidFilter.connect(audio.skidGain);
    audio.skidGain.connect(audio.ctx.destination);
    audio.skidSource.start();
  };

  audio.beep = (freq, seconds, when = 0) => {
    if (!audio.ctx || audio.muted) return;
    const t = audio.ctx.currentTime + when;
    const osc = audio.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain);
    gain.connect(audio.ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  };

  audio.countdownBeep = (isGo) => {
    audio.beep(isGo ? 880 : 440, isGo ? 0.5 : 0.18);
  };

  audio.finishJingle = () => {
    [523, 659, 784, 1046].forEach((f, i) => audio.beep(f, 0.22, i * 0.13));
  };

  // Called every frame with the player's speed (px/s) and drift amount.
  audio.update = (speed, drift) => {
    if (!audio.ctx) return;
    const ratio = Math.min(1, Math.abs(speed) / 560);
    const target = audio.muted ? 0 : 0.045 + ratio * 0.075;
    audio.engineGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.08);
    const freq = 52 + ratio * 165;
    audio.engineOsc.frequency.setTargetAtTime(freq, audio.ctx.currentTime, 0.08);
    audio.engineOsc2.frequency.setTargetAtTime(freq * 1.5, audio.ctx.currentTime, 0.08);
    const skid = audio.muted ? 0 : drift * 0.11;
    audio.skidGain.gain.setTargetAtTime(skid, audio.ctx.currentTime, 0.06);
  };

  audio.setMuted = (muted) => {
    audio.muted = muted;
    if (audio.ctx) {
      audio.engineGain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.05);
      audio.skidGain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.05);
    }
  };

  return audio;
}
