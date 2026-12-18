window.GTA6 = window.GTA6 || {};

GTA6.Audio = (function () {
  let ctx = null;
  let muted = false;
  let masterGain = null;
  let noiseBuffer = null;

  // Warm Engine Audio (dual low-passed sub + rumble oscillators)
  let engineSubOsc = null;
  let engineRumbleOsc = null;
  let engineFilter = null;
  let engineGain = null;

  // Soft Filtered Police Siren (two-tone Yelp/Wail, never shrill)
  let sirenOsc = null;
  let sirenFilter = null;
  let sirenGain = null;
  let sirenPhase = 0;

  let radioStation = 0;
  let radioTimer = null;
  let radioStep = 0;
  let clubTimer = null;
  let clubStep = 0;

  const STATIONS = [
    { name: 'РАДИО ВЫКЛ', track: 'Тишина в салоне' },
    { name: 'WAVE 103 SYNTH', track: 'Midnight Ocean Drive' },
    { name: 'LEONIDA 99.5 BASS', track: 'Vice Streets 808' },
    { name: 'CALIENTE 105 FM', track: 'Noche en Little Havana' },
    { name: 'V-ROCK 96.3', track: 'Highway Outlaw' }
  ];

  function ensureNoiseBuffer() {
    if (!ctx || noiseBuffer) return;
    const len = ctx.sampleRate * 2;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    ensureNoiseBuffer();

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.48;

    // Master gentle compressor + warm high-cut to prevent harsh digital clipping/squealing
    const masterComp = ctx.createDynamicsCompressor();
    masterComp.threshold.value = -14;
    masterComp.ratio.value = 4;
    const warmCut = ctx.createBiquadFilter();
    warmCut.type = 'lowpass';
    warmCut.frequency.value = 4800;

    masterGain.connect(warmCut);
    warmCut.connect(masterComp);
    masterComp.connect(ctx.destination);

    // Engine: warm triangle sub + lowpassed sawtooth rumble
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 140;
    engineFilter.Q.value = 1.2;

    engineGain = ctx.createGain();
    engineGain.gain.value = 0;

    engineSubOsc = ctx.createOscillator();
    engineSubOsc.type = 'sine';
    engineSubOsc.frequency.value = 38;

    engineRumbleOsc = ctx.createOscillator();
    engineRumbleOsc.type = 'triangle';
    engineRumbleOsc.frequency.value = 76;

    const subMix = ctx.createGain();
    subMix.gain.value = 0.7;
    const rumbleMix = ctx.createGain();
    rumbleMix.gain.value = 0.45;

    engineSubOsc.connect(subMix);
    engineRumbleOsc.connect(rumbleMix);
    subMix.connect(engineFilter);
    rumbleMix.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(masterGain);

    engineSubOsc.start();
    engineRumbleOsc.start();

    // Soft distant-style Police Siren (low-passed sine/triangle)
    sirenOsc = ctx.createOscillator();
    sirenOsc.type = 'sine';
    sirenOsc.frequency.value = 480;

    sirenFilter = ctx.createBiquadFilter();
    sirenFilter.type = 'lowpass';
    sirenFilter.frequency.value = 820;

    sirenGain = ctx.createGain();
    sirenGain.gain.value = 0;

    sirenOsc.connect(sirenFilter);
    sirenFilter.connect(sirenGain);
    sirenGain.connect(masterGain);
    sirenOsc.start();
  }

  function setMuted(m) {
    muted = m;
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.48, ctx.currentTime, 0.05);
  }
  function isMuted() { return muted; }

  // Shaped noise burst with swept filter (realistic gunfire crack, thud, explosion, wind)
  function playNoiseBurst(duration, startFreq, endFreq, vol, filterType = 'lowpass', Q = 1.0) {
    if (!ctx || muted) return;
    ensureNoiseBuffer();
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.playbackRate.value = 0.85 + Math.random() * 0.3;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = Q;
    filter.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(now, Math.random() * 0.8, duration + 0.02);
  }

  // Smooth enveloped warm tone (soft attack to avoid clicks/beeps)
  function playWarmTone(freq, endFreq, duration, type = 'sine', vol = 0.18, cutoff = 1800) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(vol, now + Math.min(0.015, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playGunshot(weaponId) {
    init();
    if (!ctx || muted) return;
    switch (weaponId) {
      case 'fist':
        playNoiseBurst(0.08, 420, 120, 0.28, 'lowpass');
        playWarmTone(115, 42, 0.09, 'sine', 0.28, 300);
        break;
      case 'knife':
        playNoiseBurst(0.09, 2600, 900, 0.18, 'bandpass', 1.8);
        break;
      case 'pistol':
        playNoiseBurst(0.16, 2200, 320, 0.45, 'lowpass');
        playWarmTone(145, 38, 0.11, 'sine', 0.36, 400);
        break;
      case 'deagle':
        playNoiseBurst(0.28, 2400, 220, 0.65, 'lowpass');
        playWarmTone(165, 28, 0.18, 'triangle', 0.48, 380);
        break;
      case 'silenced':
        playNoiseBurst(0.075, 1900, 650, 0.16, 'bandpass', 1.4);
        playWarmTone(120, 48, 0.06, 'sine', 0.16, 280);
        break;
      case 'smg':
        playNoiseBurst(0.10, 2000, 420, 0.32, 'lowpass');
        playWarmTone(135, 45, 0.07, 'sine', 0.24, 340);
        break;
      case 'shotgun':
        playNoiseBurst(0.36, 1900, 180, 0.78, 'lowpass');
        playWarmTone(110, 24, 0.24, 'sine', 0.55, 260);
        break;
      case 'rifle':
        playNoiseBurst(0.18, 2600, 300, 0.48, 'lowpass');
        playWarmTone(150, 36, 0.12, 'triangle', 0.34, 420);
        break;
      case 'sniper':
        playNoiseBurst(0.42, 3200, 210, 0.75, 'lowpass');
        playWarmTone(185, 26, 0.25, 'triangle', 0.52, 460);
        break;
      case 'rpg':
        playNoiseBurst(0.50, 360, 1100, 0.45, 'bandpass', 0.9);
        playWarmTone(95, 48, 0.40, 'triangle', 0.28, 320);
        break;
    }
  }

  function playReload(weaponId) {
    init();
    if (!ctx || muted) return;
    // Mechanical noise clicks (no high-pitched beeps!)
    playNoiseBurst(0.045, 1400, 600, 0.18, 'bandpass', 2.2);
    setTimeout(() => {
      playNoiseBurst(0.06, 950, 420, 0.22, 'bandpass', 1.8);
      playWarmTone(130, 80, 0.05, 'sine', 0.14, 300);
    }, weaponId === 'shotgun' ? 280 : 420);
    setTimeout(() => {
      playNoiseBurst(0.075, 1800, 750, 0.20, 'bandpass', 2.0);
    }, weaponId === 'rpg' ? 950 : 720);
  }

  function playDoor(isOpen) {
    init();
    if (!ctx || muted) return;
    if (isOpen) {
      playNoiseBurst(0.06, 1100, 500, 0.15, 'bandpass', 2.0);
    } else {
      playWarmTone(105, 36, 0.14, 'sine', 0.35, 240);
      playNoiseBurst(0.09, 480, 160, 0.22, 'lowpass');
    }
  }

  function playGearShift() {
    init();
    if (!ctx || muted) return;
    playNoiseBurst(0.035, 800, 350, 0.10, 'bandpass', 2.0);
  }

  function playHitmarker() {
    init();
    if (!ctx || muted) return;
    playNoiseBurst(0.03, 1800, 900, 0.14, 'bandpass', 2.5);
  }

  function playExplosion() {
    init();
    if (!ctx || muted) return;
    playNoiseBurst(0.95, 750, 95, 0.92, 'lowpass');
    playWarmTone(85, 20, 0.70, 'sine', 0.62, 220);
  }

  function playPickup() {
    init();
    if (!ctx || muted) return;
    playWarmTone(392, 440, 0.08, 'sine', 0.12, 1200);
    setTimeout(() => playWarmTone(523.25, 587.33, 0.11, 'sine', 0.12, 1400), 65);
  }

  function playHorn() {
    init();
    if (!ctx || muted) return;
    playWarmTone(295, 293, 0.20, 'triangle', 0.11, 750);
    playWarmTone(370, 368, 0.20, 'triangle', 0.09, 750);
  }

  function updateVehicleAudio(dt, inVehicle, speedRatio, policeNear, isBoat) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    if (inVehicle) {
      const r = Math.min(1, Math.abs(speedRatio));
      const baseHz = isBoat ? 34 : 36;
      const subHz = baseHz + r * (isBoat ? 42 : 58);
      engineSubOsc.frequency.setTargetAtTime(subHz, now, 0.08);
      engineRumbleOsc.frequency.setTargetAtTime(subHz * 2.0, now, 0.08);
      engineFilter.frequency.setTargetAtTime(115 + r * 260, now, 0.1);
      engineGain.gain.setTargetAtTime(0.055 + r * 0.065, now, 0.12);
    } else {
      engineGain.gain.setTargetAtTime(0, now, 0.12);
    }

    if (policeNear) {
      sirenPhase += dt * 3.0;
      const wail = 460 + Math.sin(sirenPhase) * 140;
      sirenOsc.frequency.setTargetAtTime(wail, now, 0.04);
      sirenGain.gain.setTargetAtTime(0.022, now, 0.1);
    } else {
      sirenGain.gain.setTargetAtTime(0, now, 0.12);
    }
  }

  function cycleRadio() {
    init();
    radioStation = (radioStation + 1) % STATIONS.length;
    startRadioLoop();
    return STATIONS[radioStation];
  }

  function stopRadio() {
    if (radioTimer) { clearInterval(radioTimer); radioTimer = null; }
  }

  function startRadioLoop() {
    stopRadio();
    if (radioStation === 0) return;
    radioStep = 0;
    const bpmMs = radioStation === 1 ? 140 : radioStation === 2 ? 155 : radioStation === 3 ? 145 : 130;
    radioTimer = setInterval(() => {
      if (!ctx || muted || radioStation === 0) return;
      const s = radioStep % 16;
      if (radioStation === 1) {
        // Wave 103 Warm Synthwave (low-passed, mellow)
        const bass = [82.4, 82.4, 98, 110, 73.4, 73.4, 98, 123.5];
        if (s % 2 === 0) playWarmTone(bass[(s / 2) % bass.length], bass[(s / 2) % bass.length], 0.22, 'triangle', 0.10, 420);
        const arp = [220, 261.6, 329.6, 261.6, 196, 246.9, 293.7, 329.6];
        playWarmTone(arp[s % arp.length], arp[s % arp.length], 0.14, 'sine', 0.045, 900);
        if (s % 4 === 0) playWarmTone(92, 34, 0.12, 'sine', 0.16, 220);
        if (s % 8 === 4) playNoiseBurst(0.08, 1600, 650, 0.06, 'bandpass');
      } else if (radioStation === 2) {
        // Leonida 808 Bass
        if (s === 0 || s === 6 || s === 10) playWarmTone(88, 30, 0.22, 'sine', 0.18, 200);
        if (s === 4 || s === 12) playNoiseBurst(0.08, 1400, 500, 0.08, 'bandpass');
        if (s % 2 === 1) playNoiseBurst(0.025, 3200, 1800, 0.03, 'highpass');
        if (s % 4 === 0) playWarmTone(164.8, 162, 0.20, 'sine', 0.055, 650);
      } else if (radioStation === 3) {
        // Caliente Tropico
        if (s % 4 === 0) playWarmTone(98, 38, 0.12, 'sine', 0.14, 220);
        if (s === 3 || s === 6 || s === 11 || s === 14) playNoiseBurst(0.055, 1300, 550, 0.06, 'bandpass');
        const notes = [196, 246.9, 293.7, 246.9, 220, 246.9, 329.6, 293.7];
        if (s % 2 === 0) playWarmTone(notes[(s / 2) % notes.length], notes[(s / 2) % notes.length], 0.16, 'sine', 0.055, 850);
      } else {
        // V-Rock Warm Bass & Groove
        if (s % 4 === 0) playWarmTone(105, 36, 0.12, 'sine', 0.15, 220);
        if (s % 4 === 2) playNoiseBurst(0.08, 1500, 600, 0.07, 'bandpass');
        const riff = [98, 98, 116.5, 130.8, 98, 87.3, 110, 98];
        if (s % 2 === 0) playWarmTone(riff[(s / 2) % riff.length], riff[(s / 2) % riff.length], 0.16, 'triangle', 0.09, 680);
      }
      radioStep++;
    }, bpmMs);
  }

  function getCurrentStation() { return STATIONS[radioStation]; }

  function setClubInside(inside) {
    if (inside) {
      if (clubTimer || !ctx) return;
      clubStep = 0;
      clubTimer = setInterval(() => {
        if (!ctx || muted) return;
        const s = clubStep % 16;
        if (s % 4 === 0) playWarmTone(92, 34, 0.14, 'sine', 0.16, 190);
        if (s % 4 === 2) playNoiseBurst(0.03, 3000, 1400, 0.025, 'highpass');
        const bassNotes = [65.4, 65.4, 77.8, 87.3, 65.4, 58.3, 77.8, 98.0];
        if (s % 2 === 0) playWarmTone(bassNotes[(s / 2) % bassNotes.length], bassNotes[(s / 2) % bassNotes.length], 0.18, 'triangle', 0.08, 380);
        if (s % 8 === 0) playWarmTone(261.6, 261.6, 0.25, 'sine', 0.04, 720);
        clubStep++;
      }, 127);
    } else if (clubTimer) {
      clearInterval(clubTimer);
      clubTimer = null;
    }
  }

  return {
    init, setMuted, isMuted,
    playGunshot, playReload, playDoor, playGearShift, playHitmarker,
    playExplosion, playPickup, playHorn,
    updateVehicleAudio, cycleRadio, stopRadio, getCurrentStation, setClubInside
  };
})();
