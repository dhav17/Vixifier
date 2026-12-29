/* Mendax, i suoni.
   Nessun file: ogni suono è costruito al momento con onde e rumore.
   La musica è un valzer lento in minore, che cambia un po' a ogni giro. */
(function (A) {
  'use strict';
  let ac = null, eff = null, mus = null, eco = null, rum = null;
  A.effetti = true; A.conMusica = true;

  A.sveglia = () => {                                               // il telefono fa partire l'audio solo dopo un tocco
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
      const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; 
      // uscita: più forte, ma con una curva morbida che non supera mai il massimo (così l'altoparlante non gracchia)
      const usc = ac.createGain(), mor = ac.createWaveShaper(), cur = new Float32Array(1025); for (let i = 0; i < 1025; i++) cur[i] = .92 * Math.tanh(3 * (i - 512) / 512); mor.curve = cur; usc.gain.value = .85; lim.connect(usc); usc.connect(mor); mor.connect(ac.destination);
      eff = ac.createGain(); eff.gain.value = .9; eff.connect(lim); mus = ac.createGain(); mus.gain.value = 0; mus.connect(lim);
      // una stanza di pietra: un'eco corta
      const L = ac.sampleRate * 1.5 | 0, b = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
      const cv = ac.createConvolver(); cv.buffer = b; eco = ac.createGain(); eco.gain.value = .34; eco.connect(cv); cv.connect(lim);
      rum = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = rum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      if (A.conMusica) A.musica(stato || 'casa');
    }
    if (ac.state === 'suspended') ac.resume().catch(() => { });
  };
  const ora = () => ac.currentTime;
  // una nota: frequenza, quando, durata, forma, volume, frequenza d'arrivo
  const nota = (f, t = 0, d = .12, w = 'triangle', v = .1, f2 = 0, dove = eff, r = 0) => {
    const o = ac.createOscillator(), g = ac.createGain(), n = ora() + t; o.type = w; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d);
    g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + .006); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g).connect(dove); if (r) { const e = ac.createGain(); e.gain.value = r; g.connect(e).connect(eco); } o.start(n); o.stop(n + d + .03); return o;
  };
  // un soffio di rumore filtrato
  const soffio = (t, d, f1, f2, v = .2, q = 1, tipo = 'bandpass', r = 0) => {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), n = ora() + t; s.buffer = rum; s.loop = true; s.loopStart = Math.random() * .5; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f1, n); b.frequency.exponentialRampToValueAtTime(Math.max(20, f2), n + d);
    g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(b).connect(g).connect(eff); if (r) { const e = ac.createGain(); e.gain.value = r; g.connect(e).connect(eco); } s.start(n, Math.random() * .4); s.stop(n + d + .03);
  };
  const colpo = (t, f, d, v) => nota(f, t, d, 'sine', v, f * .35);

  const S = {
    tocca: () => nota(340, 0, .06, 'triangle', .22),
    alza: () => { soffio(0, .07, 2600, 4200, .2); nota(520, 0, .06, 'triangle', .16); },
    giu: () => { soffio(0, .07, 3600, 2000, .18); nota(380, 0, .06, 'triangle', .16); },
    no: () => { nota(170, 0, .09, 'square', .08); nota(140, .09, .12, 'square', .08); },
    carta: () => { soffio(0, .13, 1500, 5200, .17); nota(180, .09, .07, 'triangle', .1, 120); },
    dai: () => { for (let i = 0; i < 5; i++) soffio(i * .075, .1, 1500, 4800, .12); },
    gnam: () => { for (let i = 0; i < 3; i++) { colpo(i * .17, 130, .11, .3); soffio(i * .17, .08, 700, 260, .22, .8); soffio(i * .17 + .07, .05, 2600, 1500, .07, 2); } },
    gulp: () => { nota(240, 0, .13, 'sine', .26, 90); nota(90, .13, .16, 'sine', .24, 210); },
    rutto: () => { for (let i = 0; i < 16; i++) nota(74 + Math.random() * 16 - i * .8, i * .024, .04, 'sawtooth', .08); soffio(0, .42, 340, 170, .18, 1.2); },
    accusa: () => { colpo(0, 95, .5, .6); soffio(0, .35, 900, 120, .5, .6, 'bandpass', .5); [196, 233, 294, 349].forEach(f => nota(f, 0, .6, 'sawtooth', .055, f * .97, eff, .4)); },
    rullo: () => { for (let i = 0; i < 18; i++) soffio(i * .05, .05, 240, 170, .07 + i * .012, .8); },
    scopri: () => { soffio(0, .09, 2300, 4600, .13); nota(247, .02, .08, 'triangle', .12); },
    vera: () => { nota(784, 0, .1, 'triangle', .13, 0, eff, .3); nota(1175, .07, .26, 'triangle', .12, 0, eff, .4); },
    falsa: () => { nota(196, 0, .16, 'sawtooth', .08, 150, eff, .3); nota(139, .12, .34, 'sawtooth', .09, 98, eff, .4); },
    apre: () => { soffio(0, .8, 130, 420, .26, .7, 'bandpass', .5); nota(52, 0, .9, 'sawtooth', .10, 78, eff, .3); for (let i = 0; i < 7; i++) soffio(.05 + i * .10, .03, 1600, 900, .06, 3); },
    mira: () => nota(620, 0, .05, 'triangle', .17),
    clic: () => { soffio(0, .035, 3200, 1800, .3, 2); nota(1320, .0, .04, 'square', .04); nota(210, .02, .10, 'triangle', .2, 120); },
    salvo: () => { [523, 659, 784].forEach((f, i) => nota(f, .1 + i * .07, .24, 'sine', .09, 0, eff, .4)); },
    morso: () => { colpo(0, 120, .55, .9); soffio(0, .14, 2400, 300, .9, .5, 'bandpass', .5); soffio(.04, .5, 900, 90, .5, .5, 'lowpass', .6); for (let i = 0; i < 9; i++) soffio(.03 + Math.random() * .22, .03, 3000 + Math.random() * 2500, 900, .24, 4); nota(1600, 0, .3, 'sawtooth', .05, 200); },
    osso: () => { for (let i = 0; i < 6; i++) nota(900 + Math.random() * 900, i * i * .028, .035, 'square', .06 - i * .006); },
    guanto: () => { nota(300, 0, .3, 'triangle', .16, 900); nota(900, .28, .22, 'triangle', .1, 400); },
    dente: () => { [988, 1319, 1568, 2093].forEach((f, i) => nota(f, i * .06, .22, 'sine', .07, 0, eff, .5)); },
    premio: () => { [392, 523, 659, 784, 1047].forEach((f, i) => nota(f, i * .08, .3, 'triangle', .1, 0, eff, .5)); },
    furbo: () => { [330, 415, 494, 659].forEach((f, i) => nota(f, i * .07, .2, 'square', .035, 0, eff, .3)); },
    ogg: () => { nota(660, 0, .06, 'square', .04); nota(880, .06, .14, 'triangle', .1, 0, eff, .3); },
    fumo: () => soffio(0, .8, 400, 1800, .3, .5), molla: () => { nota(160, 0, .34, 'triangle', .2, 720); nota(720, .32, .3, 'triangle', .12, 210); }, ferro: () => { [1900, 2500, 1700].forEach((f, i) => nota(f, i * .09, .08, 'square', .04)); soffio(0, .1, 5000, 3000, .12, 3); },
    ruota: () => { for (let i = 0; i < 14; i++) nota(700 + (i % 2) * 90, i * (.03 + i * .004), .03, 'square', .035); }, dado: () => { for (let i = 0; i < 7; i++) soffio(i * .07, .04, 2600 - i * 150, 1100, .2, 3); }, martello: () => { colpo(0, 170, .16, .5); soffio(0, .1, 3600, 700, .5, 1.4); S.osso(); }, spia: () => { nota(500, 0, .34, 'sine', .2, 940, eff, .5); }, lingua: () => { for (let i = 0; i < 6; i++) nota(300 + (i % 2) * 130, i * .06, .07, 'sawtooth', .08); },
    lancio: () => soffio(0, .4, 500, 2300, .6, 1.4), splat: () => { soffio(0, .17, 1400, 210, .5, .6); colpo(0, 130, .16, .3); }, cuore: () => [523, 784, 1047].forEach((f, i) => nota(f, i * .09, .2, 'sine', .09)), fulmine: () => { soffio(0, .8, 3200, 90, .6, .4, 'bandpass', .5); }, ragno: () => { for (let i = 0; i < 8; i++) nota(1500 + (i % 3) * 210, i * .07, .035, 'square', .05); },
    turno: () => { nota(587, 0, .1, 'triangle', .11, 0, eff, .3); nota(784, .1, .18, 'triangle', .11, 0, eff, .3); }, tic: () => nota(1150, 0, .035, 'square', .09), bolla: () => nota(560, 0, .09, 'sine', .22, 860), fantasma: () => { nota(420, 0, .7, 'sine', .17, 610, eff, .8); nota(424, .02, .7, 'sine', .13, 600, eff, .8); },
    vince: () => { [294, 370, 440, 587, 740, 880].forEach((f, i) => { nota(f, i * .11, .42, 'square', .035, 0, eff, .4); nota(f / 2, i * .11, .42, 'triangle', .1); }); }, perde: () => { [330, 294, 247, 196, 147].forEach((f, i) => nota(f, i * .19, .42, 'triangle', .12, f * .96, eff, .5)); }, tavolo: () => { nota(98, 0, 1.6, 'sawtooth', .05, 0, eff, .6); nota(147, .05, 1.5, 'triangle', .09, 0, eff, .5); nota(233, .22, 1.3, 'triangle', .07, 0, eff, .5); nota(294, .4, 1.3, 'triangle', .06, 0, eff, .5); }, dito: () => { [392, 494, 587].forEach((f, i) => nota(f, i * .1, .3, 'sine', .11, f * 1.02, eff, .4)); },
  };
  A.suona = k => { if (!ac || !A.effetti || ac.state !== 'running') return; try { S[k] && S[k](); } catch { } };

  // ---------- le voci: parole finte, ogni creatura ha la sua ----------
  const VOCI = { rospo: [92, 'sawtooth', 500, .6, 26], falena: [640, 'triangle', 1300, .5, 0], becco: [330, 'square', 1500, .35, 0], cerone: [186, 'sawtooth', 900, .4, 6], vedova: [500, 'triangle', 1000, .5, 5], lanterna: [124, 'square', 620, .5, 17], palombaro: [150, 'triangle', 380, .7, 0], caprone: [230, 'sawtooth', 1100, .4, 13], mendax: [58, 'sawtooth', 420, .8, 8] };
  A.voce = (cre, n = 3, umore = 0) => {                              // umore: 1 ride, -1 spaventata
    if (!ac || !A.effetti || ac.state !== 'running') return; const [f0, w, fil, v, trem] = VOCI[cre] || VOCI.becco; let t = 0;
    try { for (let i = 0; i < n; i++) { const d = umore > 0 ? .085 : .10 + Math.random() * .07, f = f0 * (umore > 0 ? 1.35 - i * .07 : umore < 0 ? 1.5 + Math.random() * .3 : .9 + Math.random() * .35), o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(), q = ora() + t; o.type = w; o.frequency.setValueAtTime(f, q); o.frequency.linearRampToValueAtTime(f * (i === n - 1 ? .8 : .95 + Math.random() * .2), q + d); b.type = 'bandpass'; b.Q.value = 2.2; b.frequency.setValueAtTime(fil * (.8 + Math.random() * .6), q); b.frequency.linearRampToValueAtTime(fil * (.7 + Math.random() * .7), q + d);
      g.gain.setValueAtTime(.0001, q); g.gain.linearRampToValueAtTime(v * .55, q + .015); g.gain.exponentialRampToValueAtTime(.0001, q + d); o.connect(b).connect(g).connect(eff); const e = ac.createGain(); e.gain.value = .25; g.connect(e).connect(eco); if (trem) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = trem; lg.gain.value = f * .09; l.connect(lg).connect(o.frequency); l.start(q); l.stop(q + d + .02); } o.start(q); o.stop(q + d + .03); t += d * (umore > 0 ? 1.25 : 1.05); } } catch { }
  };

  // ---------- il cuore che batte quando hai la mano nella Bocca ----------
  // il soffio serve ai telefoni: note così basse, da sole, l'altoparlante non le fa sentire
  let bat = 0; A.batticuore = (veloce) => { clearInterval(bat); bat = 0; if (!veloce) return; const f = () => { if (!ac || !A.effetti || ac.state !== 'running') return; colpo(0, 78, .16, .42); soffio(0, .07, 330, 130, .55, .7); colpo(.19, 66, .18, .3); soffio(.19, .07, 270, 110, .36, .7); }; f(); bat = setInterval(f, veloce); };

  // ---------- la musica ----------
  // accordi del valzer: basso e tre note
  const GIRO = [[73.4, [220, 293.7, 349.2]], [73.4, [220, 293.7, 349.2]], [98, [196, 233.1, 293.7]], [110, [220, 277.2, 329.6]], [73.4, [220, 293.7, 349.2]], [116.5, [233.1, 293.7, 349.2]], [82.4, [196, 233.1, 329.6]], [110, [220, 277.2, 392]]];
  const SCALA = [587.3, 659.3, 698.5, 784, 880, 932.3, 1108.7, 1174.7];
  const MODI = { casa: { b: .56, v: .5, mel: .55 }, tavolo: { b: .50, v: .42, mel: .42 }, bocca: { b: .62, v: .30, mel: 0, ped: 1 }, duello: { b: .40, v: .5, mel: .6 }, festa: { b: .36, v: .55, mel: .8 } };
  let stato = '', timer = 0, prossima = 0, passo = 0, gr = 4;
  const battuta = () => {
    if (!ac || ac.state !== 'running' || document.hidden) { prossima = ac ? ora() + .1 : 0; return; }
    const M = MODI[stato]; if (!M) return;
    while (prossima < ora() + .35) {
      const t = Math.max(0, prossima - ora()), k = passo % 3, [ba, ac3] = GIRO[(passo / 3 | 0) % GIRO.length];
      if (M.ped) { if (k === 0) { nota(ba / 2 * 1, t, 1.7, 'sawtooth', .035, 0, mus); nota(ba, t, 1.7, 'sine', .11, 0, mus); } }
      else {
        if (k === 0) { nota(ba, t, .55, 'triangle', .23, 0, mus); nota(ba / 2, t, .5, 'sine', .16, 0, mus); }
        else for (const f of ac3) nota(f, t + Math.random() * .008, .17, 'square', .018, 0, mus);
        if (Math.random() < M.mel) { gr = Math.max(0, Math.min(7, gr + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); const f = SCALA[gr]; nota(f, t, .95, 'sine', .062, 0, mus); nota(f * 3, t, .28, 'sine', .012, 0, mus); if (Math.random() < .28) { const g2 = Math.min(7, gr + 1); nota(SCALA[g2], t + M.b / 2, .7, 'sine', .042, 0, mus); } }
      }
      prossima += M.b; passo++;
    }
  };
  A.musica = k => { stato = k || ''; if (!ac) return; const M = MODI[k], n = ora(); mus.gain.cancelScheduledValues(n); mus.gain.setTargetAtTime(A.conMusica && M ? M.v : 0, n, .5); if (M && A.conMusica && !timer) { prossima = n + .15; timer = setInterval(battuta, 110); } if ((!M || !A.conMusica) && timer) { clearInterval(timer); timer = 0; } };
  A.scegliMusica = si => { A.conMusica = si; A.musica(stato); };
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => { }); else ac.resume().catch(() => { }); });
})(window.Suoni = {});
