/* ============================================================
   ЗВУК: всё синтезируется через Web Audio API, без внешних файлов.
   Только глухие, «деревянные» и «бумажные» звуки: щелчки, шаги,
   удары, скрип, сбор предметов. Никаких пищащих сирен.
   ============================================================ */
window.Sound = (function () {
  'use strict';

  var ctx = null;
  var master = null;
  var muted = false;
  var paused = false;
  var noiseBuffer = null;
  var laughBus = null;

  try { muted = localStorage.getItem('mini-games-muted') === '1'; } catch (e) { muted = false; }

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' && !paused) { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  function unlock() { ensure(); }
  function isMuted() { return muted; }

  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.value = muted ? 0 : 0.9;
    try { localStorage.setItem('mini-games-muted', muted ? '1' : '0'); } catch (e) {}
  }

  function toggleMute() { setMuted(!muted); return muted; }

  /* пауза замораживает и звук */
  function setPaused(p) {
    paused = !!p;
    if (!ctx) return;
    try {
      if (paused) ctx.suspend();
      else ctx.resume();
    } catch (e) {}
  }

  function noise() {
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
      var d = noiseBuffer.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  /* мягкий тон: осциллятор через низкочастотный фильтр */
  function tone(o) {
    if (muted) return;
    var c = ensure(); if (!c) return;
    o = o || {};
    var t = c.currentTime + (o.when || 0);
    var dur = o.dur || 0.12;
    var vol = o.vol == null ? 0.15 : o.vol;
    var osc = c.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, o.freq || 300), t);
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.freqEnd), t + dur);
    var lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = o.cut || 1100;
    lp.Q.value = 0.5;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp); lp.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.03);
  }

  /* короткий шумовой удар (глухой) */
  function noiseBurst(o) {
    if (muted) return;
    var c = ensure(); if (!c) return;
    o = o || {};
    var t = c.currentTime + (o.when || 0);
    var dur = o.dur || 0.08;
    var src = c.createBufferSource(); src.buffer = noise();
    var f = c.createBiquadFilter();
    f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(Math.max(30, o.freq || 400), t);
    if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.freqEnd), t + dur);
    f.Q.value = o.q == null ? 0.7 : o.q;
    var g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, o.vol == null ? 0.12 : o.vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.02);
  }

  /* ---------- звуки действий ---------- */

  // глухой деревянный щелчок
  function click() {
    tone({ freq: 260, freqEnd: 170, dur: 0.05, type: 'triangle', vol: 0.16, cut: 900 });
    noiseBurst({ dur: 0.03, vol: 0.05, freq: 600 });
  }

  // тихий тик клавиши
  function key() {
    tone({ freq: 300, freqEnd: 220, dur: 0.035, type: 'triangle', vol: 0.08, cut: 900 });
  }

  // шаг: мягкий тычок + шорох
  function step() {
    tone({ freq: 105, freqEnd: 70, dur: 0.06, type: 'sine', vol: 0.1, cut: 400 });
    noiseBurst({ dur: 0.045, vol: 0.045, freq: 320 });
  }

  // взмах крыла: «туп»
  function flap() {
    tone({ freq: 190, freqEnd: 120, dur: 0.09, type: 'sine', vol: 0.16, cut: 520 });
    noiseBurst({ dur: 0.07, vol: 0.07, freq: 520, freqEnd: 220 });
  }

  // сбор очка: деревянный «ток»
  function point() {
    tone({ freq: 420, freqEnd: 320, dur: 0.055, type: 'triangle', vol: 0.13, cut: 1200 });
    tone({ freq: 560, freqEnd: 460, dur: 0.07, type: 'triangle', vol: 0.09, cut: 1200, when: 0.05 });
  }

  // правильно: две мягкие ноты
  function correct() {
    tone({ freq: 392, dur: 0.1, type: 'triangle', vol: 0.13, cut: 1500 });
    tone({ freq: 523, dur: 0.16, type: 'triangle', vol: 0.12, cut: 1500, when: 0.09 });
  }

  // неправильно: низкий глухой удар
  function wrong() {
    tone({ freq: 150, freqEnd: 80, dur: 0.22, type: 'sine', vol: 0.2, cut: 500 });
    noiseBurst({ dur: 0.12, vol: 0.09, freq: 300, freqEnd: 150 });
  }

  // провал: два удара пониже
  function fail() {
    tone({ freq: 130, freqEnd: 62, dur: 0.3, type: 'sine', vol: 0.22, cut: 480 });
    tone({ freq: 98, freqEnd: 48, dur: 0.36, type: 'sine', vol: 0.18, cut: 420, when: 0.16 });
    noiseBurst({ dur: 0.18, vol: 0.08, freq: 260, freqEnd: 120, when: 0.02 });
  }

  // победа: короткая спокойная фраза
  function win() {
    var notes = [392, 494, 587, 784];
    for (var i = 0; i < notes.length; i++) {
      tone({ freq: notes[i], dur: 0.2, type: 'triangle', vol: 0.12, cut: 1600, when: i * 0.11 });
    }
  }

  // взрыв: низкий бум без высоких частот
  function boom() {
    if (muted) return;
    var c = ensure(); if (!c) return;
    var t = c.currentTime;
    var osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.5);
    var og = c.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.5, t + 0.012);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    osc.connect(og); og.connect(master);
    osc.start(t); osc.stop(t + 0.65);

    var src = c.createBufferSource(); src.buffer = noise();
    var f = c.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(1100, t);
    f.frequency.exponentialRampToValueAtTime(90, t + 0.5);
    var g = c.createGain();
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + 0.6);
  }

  // захлопнулась пасть: деревянный клац
  function snap() {
    noiseBurst({ dur: 0.06, vol: 0.34, freq: 750, type: 'bandpass', q: 1.1 });
    tone({ freq: 170, freqEnd: 62, dur: 0.16, type: 'sine', vol: 0.22, cut: 600 });
    noiseBurst({ dur: 0.1, vol: 0.1, freq: 300, freqEnd: 120, when: 0.03 });
  }

  // шорох перетасовки
  function swoosh() {
    noiseBurst({ dur: 0.17, vol: 0.05, freq: 380, freqEnd: 760, type: 'bandpass', q: 0.9 });
  }

  /* ---------- 10-секундный смех ---------- */

  function ha(t, f0, dur, vol, pan, bus) {
    var c = ctx;
    var osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.68, t + dur);

    var lfo = c.createOscillator();
    lfo.frequency.value = 26 + Math.random() * 8;
    var lg = c.createGain();
    lg.gain.value = f0 * 0.022;
    lfo.connect(lg); lg.connect(osc.frequency);
    lfo.start(t); lfo.stop(t + dur + 0.05);

    var f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 700; f1.Q.value = 2.6;
    var f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1150; f2.Q.value = 4.5;
    var f3 = c.createBiquadFilter(); f3.type = 'highpass'; f3.frequency.value = 520;

    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.016);
    g.gain.setValueAtTime(vol, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(f1); osc.connect(f2); osc.connect(f3);
    f1.connect(g); f2.connect(g); f3.connect(g);

    if (c.createStereoPanner) {
      var p = c.createStereoPanner();
      p.pan.value = pan || 0;
      g.connect(p); p.connect(bus);
    } else {
      g.connect(bus);
    }
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  function laugh(total) {
    var c = ensure(); if (!c) return;
    total = total || 10;
    stopLaugh();

    var bus = c.createGain();
    bus.gain.value = 0.6;

    var delay = c.createDelay(1.0);
    delay.delayTime.value = 0.125;
    var fb = c.createGain(); fb.gain.value = 0.2;
    var wet = c.createGain(); wet.gain.value = 0.3;
    bus.connect(master);
    bus.connect(delay);
    delay.connect(fb); fb.connect(delay);
    delay.connect(wet); wet.connect(master);

    laughBus = bus;

    var t0 = c.currentTime + 0.06;
    var end = t0 + total - 0.35;
    var t = t0;
    var lastF = 300;

    while (t < end) {
      var group = 3 + Math.floor(Math.random() * 4);
      for (var i = 0; i < group && t < end; i++) {
        var progress = (t - t0) / total;
        var f = 300 * (1 - 0.32 * progress) * (0.9 + Math.random() * 0.2);
        f = Math.max(120, f * 0.75 + lastF * 0.25);
        lastF = f;
        var dur = 0.085 + Math.random() * 0.05;
        var vol = 0.34 * (0.8 + Math.random() * 0.4);

        ha(t, f, dur, vol, (Math.random() - 0.5) * 0.7, bus);
        ha(t + 0.028, f * 1.02, dur * 0.9, vol * 0.45, (Math.random() - 0.5) * 1.0, bus);
        ha(t + 0.056, f * 0.97, dur * 0.85, vol * 0.3, (Math.random() - 0.5) * 1.0, bus);

        t += 0.14 + Math.random() * 0.055;
      }
      t += 0.16 + Math.random() * 0.22;
    }
  }

  function stopLaugh() {
    if (laughBus) {
      try { laughBus.disconnect(); } catch (e) {}
      laughBus = null;
    }
  }

  return {
    unlock: unlock,
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMute: toggleMute,
    setPaused: setPaused,
    tone: tone,
    noiseBurst: noiseBurst,
    flap: flap,
    point: point,
    click: click,
    key: key,
    step: step,
    swoosh: swoosh,
    correct: correct,
    wrong: wrong,
    fail: fail,
    win: win,
    boom: boom,
    snap: snap,
    laugh: laugh,
    stopLaugh: stopLaugh
  };
})();
