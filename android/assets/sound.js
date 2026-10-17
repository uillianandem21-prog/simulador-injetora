// Sons da injetora sintetizados com Web Audio API (sem arquivos de áudio)
(function () {
  'use strict';
  const PREF = 'injetora.som';
  let pref = { on: true, vol: 0.7, alerts: true };
  try { Object.assign(pref, JSON.parse(localStorage.getItem(PREF) || '{}')); } catch (e) {}
  const savePref = () => { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) {} };

  let ctx = null, master, noiseBuf, an = null;
  const log = [];
  const ch = {}; // canais contínuos
  const prev = { platen: 0, unit: 0, screw: 0, phase: -1, eject: -1, estop: false, door: true, cyc: false, purge: 0, cycles: 0 };
  let relayT = 0, alarmT = 0;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = pref.on ? pref.vol : 0;
    master.connect(comp); comp.connect(ctx.destination);
    an = ctx.createAnalyser(); an.fftSize = 2048; comp.connect(an);
    // ruído branco
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // bomba hidráulica: zumbido grave + ronco
    ch.pumpG = gain(0);
    ch.pumpF = filter('lowpass', 260, 0.8); ch.pumpF.connect(ch.pumpG);
    ch.pumpO1 = osc('sawtooth', 49); ch.pumpO1.connect(ch.pumpF);
    ch.pumpO2 = osc('square', 98.6); const g2 = gain(0.35); ch.pumpO2.connect(g2); g2.connect(ch.pumpF);
    const rum = noise(); const rf = filter('lowpass', 180, 0.7); const rg = gain(0.6); rum.connect(rf); rf.connect(rg); rg.connect(ch.pumpF);
    // vibração da bomba (modulação lenta)
    const lfo = osc('sine', 7.5); const lg = gain(6); lfo.connect(lg); lg.connect(ch.pumpO1.frequency);

    // fluxo hidráulico (chiado ao movimentar)
    ch.hissG = gain(0);
    ch.hissF = filter('bandpass', 1400, 0.6); ch.hissF.connect(ch.hissG);
    noise().connect(ch.hissF);

    // motor da rosca (dosagem)
    ch.motG = gain(0);
    ch.motF = filter('bandpass', 400, 2.5); ch.motF.connect(ch.motG);
    ch.motO = osc('sawtooth', 120); ch.motO.connect(ch.motF);
    const mo2 = osc('triangle', 240); const mg2 = gain(0.5); mo2.connect(mg2); mg2.connect(ch.motF); ch.motO2 = mo2;

    // grânulos estalando no canhão durante a dosagem
    ch.crkG = gain(0);
    const cf = filter('highpass', 2600, 0.7); cf.connect(ch.crkG); noise().connect(cf);

    // ventilador do secador
    ch.dryG = gain(0);
    const df = filter('lowpass', 700, 0.5); df.connect(ch.dryG); noise().connect(df);
    const dO = osc('sine', 118); const dg = gain(0.25); dO.connect(dg); dg.connect(ch.dryG);

    // pressão sob carga (assobio agudo da válvula)
    ch.whG = gain(0);
    ch.whO = osc('sine', 820); ch.whO.connect(ch.whG);

    ['pumpG', 'hissG', 'motG', 'crkG', 'dryG', 'whG'].forEach(k => ch[k].connect(master));
    document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });
  }
  function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }
  function osc(type, f) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; }
  function filter(type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  function noise() { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random() * 1.5); return s; }
  function set(param, v, tc = 0.08) { param.setTargetAtTime(v, ctx.currentTime, tc); }

  // ---------- sons curtos ----------
  function env(node, peak, a, d, t0 = ctx.currentTime) {
    node.gain.setValueAtTime(0.0001, t0);
    node.gain.exponentialRampToValueAtTime(peak, t0 + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }
  function burst(type, f, q, peak, a, d, f2) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const b = filter(type, f, q), g = gain(0);
    s.connect(b); b.connect(g); g.connect(master);
    if (f2) b.frequency.exponentialRampToValueAtTime(f2, ctx.currentTime + a + d);
    env(g, peak, a, d); s.start(0, Math.random()); s.stop(ctx.currentTime + a + d + 0.05);
  }
  function tone(type, f, peak, a, d, f2, t0 = ctx.currentTime) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + a + d);
    const g = gain(0); o.connect(g); g.connect(master);
    env(g, peak, a, d, t0); o.start(t0); o.stop(t0 + a + d + 0.05);
  }
  const FX = {
    clampLock() { tone('sine', 95, 0.55, 0.005, 0.35, 42); burst('lowpass', 500, 1, 0.35, 0.003, 0.18); burst('bandpass', 2200, 4, 0.08, 0.002, 0.06); },
    moldOpen() { tone('sine', 120, 0.3, 0.005, 0.22, 60); burst('lowpass', 700, 1, 0.22, 0.003, 0.12); },
    nozzle() { tone('sine', 160, 0.25, 0.003, 0.12, 90); burst('bandpass', 1800, 3, 0.1, 0.002, 0.05); },
    valve() { burst('highpass', 3000, 0.7, 0.12, 0.002, 0.03); },
    eject() { burst('bandpass', 3200, 0.8, 0.22, 0.01, 0.28, 1800); tone('square', 520, 0.05, 0.002, 0.03); },
    partDrop() { burst('bandpass', 2400, 3, 0.4, 0.002, 0.05); tone('sine', 1100, 0.18, 0.002, 0.07, 700); setTimeout(() => ctx && burst('bandpass', 2000, 3, 0.18, 0.002, 0.04), 90); },
    relay() { burst('highpass', 2500, 1, 0.06 + Math.random() * 0.04, 0.001, 0.012); },
    purge() { burst('lowpass', 900, 1.2, 0.35, 0.05, 0.5, 200); tone('sine', 140, 0.25, 0.04, 0.5, 55); },
    good() { const t = ctx.currentTime; tone('sine', 880, 0.12, 0.005, 0.18, null, t); tone('sine', 1320, 0.1, 0.005, 0.25, null, t + 0.09); },
    bad() { tone('square', 180, 0.12, 0.005, 0.32, 150); },
    door() { const t = ctx.currentTime; tone('square', 1200, 0.08, 0.004, 0.08, null, t); tone('square', 1200, 0.08, 0.004, 0.08, null, t + 0.14); },
    alarm() { tone('square', 960, 0.14, 0.005, 0.22); },
    ui() { burst('highpass', 4000, 0.7, 0.05, 0.001, 0.015); }
  };
  function fx(name, isAlert) { if (!ctx || !pref.on) return; if (isAlert && !pref.alerts) return; try { FX[name](); log.push(name); if (log.length > 300) log.shift(); } catch (e) {} }

  // ---------- atualização por quadro ----------
  function update(S, PH, dt) {
    if (!ctx || dt <= 0) return;
    const sp = Math.max(0.0001, dt);
    const run = !S.estop && (S.heat || S.cyc || S.anim);
    const press = S.cyc ? (S.pressNow || 0) : 0;
    const load = clamp(press / 1600, 0, 1);
    set(ch.pumpG.gain, run ? 0.13 + 0.16 * load : 0, run ? 0.15 : 0.6);
    set(ch.pumpF.frequency, 230 + 900 * load, 0.06);
    set(ch.pumpO1.frequency, 49 - 3 * load, 0.1);
    set(ch.pumpO2.frequency, 98.6 - 6 * load, 0.1);
    set(ch.whG.gain, run ? 0.025 * load : 0, 0.05);
    set(ch.whO.frequency, 700 + 500 * load, 0.08);

    const vPl = Math.abs(S.platen - prev.platen) / sp, vUn = Math.abs(S.unit - prev.unit) / sp;
    const ph = S.cyc ? PH[S.cyc.i].k : null;
    const injecting = ph === 'injecao';
    const hiss = clamp(vPl * 0.35 + vUn * 0.25 + (injecting ? 0.25 : 0), 0, 0.5);
    set(ch.hissG.gain, run ? hiss * 0.5 : 0, 0.05);
    set(ch.hissF.frequency, 1100 + hiss * 1800, 0.05);

    const dosing = S.screw - prev.screw > 0.0005 && ((ph === 'resfriamento') || (S.anim && S.anim.type === 'dosar'));
    const rpm = S.set.rpm || 100;
    set(ch.motG.gain, dosing ? 0.07 : 0, dosing ? 0.05 : 0.15);
    set(ch.motO.frequency, 60 + rpm * 0.9, 0.1); set(ch.motO2.frequency, 120 + rpm * 1.8, 0.1);
    set(ch.motF.frequency, 200 + rpm * 2, 0.1);
    set(ch.crkG.gain, dosing ? 0.02 + Math.random() * 0.05 : 0, 0.01);
    set(ch.dryG.gain, S.dryer ? 0.05 : 0, 0.4);

    // eventos
    if (S.platen >= 0.999 && prev.platen < 0.999) fx('clampLock');
    if (S.platen <= 0.001 && prev.platen > 0.001) fx('moldOpen');
    if (S.unit >= 0.999 && prev.unit < 0.999) fx('nozzle');
    const pi = S.cyc ? S.cyc.i : -1;
    if (pi !== prev.phase && (ph === 'injecao' || ph === 'recalque')) fx('valve');
    if (S.stats && S.stats.cycles > prev.cycles && S.last && prev.cycles >= 0) fx(S.last.ok ? 'good' : 'bad', true);
    if (S.door !== prev.door) fx('door', true);
    if (S.estop) { alarmT -= dt; if (alarmT <= 0) { fx('alarm', true); alarmT = 0.55; } } else alarmT = 0;
    // contatores das resistências clicando enquanto aquece
    if (S.heat && !S._ready) { relayT -= dt; if (relayT <= 0) { fx('relay'); relayT = 0.25 + Math.random() * 0.9; } }

    prev.platen = S.platen; prev.unit = S.unit; prev.screw = S.screw; prev.phase = pi;
    prev.eject = S.eject; prev.estop = S.estop; prev.door = S.door; prev.purge = S.purge;
    prev.cycles = S.stats ? S.stats.cycles : 0;
  }

  function unlock() { init(); if (ctx && ctx.state !== 'running') ctx.resume(); }
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));

  window.SND = {
    update, fx, unlock,
    get on() { return pref.on; }, get vol() { return pref.vol; }, get alerts() { return pref.alerts; },
    setOn(v) { pref.on = !!v; savePref(); if (ctx) set(master.gain, pref.on ? pref.vol : 0, 0.05); },
    setVol(v) { pref.vol = clamp(v, 0, 1); savePref(); if (ctx && pref.on) set(master.gain, pref.vol, 0.05); },
    setAlerts(v) { pref.alerts = !!v; savePref(); },
    _log: log,
    _level() { if (!an) return 0; const b = new Float32Array(an.fftSize); an.getFloatTimeDomainData(b); let pk = 0, sq = 0; for (const v of b) { pk = Math.max(pk, Math.abs(v)); sq += v * v; } return { pk: +pk.toFixed(3), rms: +Math.sqrt(sq / b.length).toFixed(3), st: ctx.state }; },
    sync(S) { if (S && S.stats) prev.cycles = S.stats.cycles; prev.door = S.door; }
  };
})();
