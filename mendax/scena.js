/* Mendax, la scena.
   Tutto quello che si vede dietro ai pulsanti: la Bocca, le creature, la mano, le carte in volo.
   È disegnato su una tela piccola, a pixel grandi e tutti uguali, che poi viene ingrandita.
   Le figure non hanno colori fissi: hanno la luce che ricevono e il materiale di cui sono fatte.
   Il colore si calcola qui, così ogni creatura si può accendere e spegnere come vicino a una candela. */
(function (V) {
  'use strict';

  // ---------- tavolozza: la stessa di Vixifer ----------
  const PAL = ['#050407', '#17111e', '#2b2136', '#4a3c56', '#7a6a7e', '#b2a29b', '#e9dac0', '#fff6df', '#300e12', '#6e2216', '#b04a16', '#f08a22', '#ffce60', '#340814', '#6e121e', '#b2222a', '#ec4a38', '#ffaa78', '#082024', '#104242', '#207468', '#58be96', '#bef2c8', '#8a5a1c', '#cdb994', '#2a2350', '#4b3f8c', '#9a8fd0'];
  V.PAL = PAL;
  const C32 = new Uint32Array(PAL.map(c => { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }));
  // una rampa: dal buio alla luce piena, sette gradini
  const VERDE = [0, 18, 19, 20, 21, 22, 7], AMBRA = [0, 8, 9, 10, 11, 12, 7], OSSO = [0, 2, 3, 23, 24, 6, 7], VIOLA = [0, 1, 25, 26, 27, 6, 7], ROSSO = [0, 13, 14, 15, 16, 17, 7],
    PIETRA = [0, 1, 2, 3, 4, 5, 6], CHIARO = [0, 2, 3, 23, 24, 6, 7], PANNO = [0, 13, 14, 14, 15, 15, 16], AVORIO = [0, 9, 23, 24, 6, 7, 7], NOTTE = [0, 1, 25, 25, 26, 27, 6], PETROLIO = [0, 18, 18, 19, 20, 21, 22], ORO = [0, 9, 10, 11, 12, 12, 7], CARNE = [0, 13, 13, 14, 15, 16, 17], GRIGIO = [0, 0, 1, 2, 3, 4, 5];
  const TAGLIO = VIOLA;                                            // la luce che arriva di lato è sempre fredda
  const MAT = {
    faccia: [PIETRA, CARNE, OSSO], mascella: [PIETRA, CARNE, AVORIO], gola: [CARNE], lingua: [CARNE], dente: [AVORIO], mano: [OSSO, PANNO, AMBRA],
    rospo: [VERDE, CHIARO, AMBRA, PANNO, OSSO, NOTTE], falena: [NOTTE, CHIARO, [0, 0, 13, 14, 15, 16, 7], ORO, PETROLIO, AMBRA],
    becco: [CHIARO, PIETRA, [0, 1, 25, 26, 26, 27, 6], PETROLIO, ROSSO, AMBRA], lanterna: [VERDE, [0, 18, 20, 21, 22, 7, 7], AVORIO, NOTTE, ORO, ROSSO],
    palombaro: [AMBRA, PETROLIO, OSSO, PANNO], cerone: [CHIARO, OSSO, NOTTE, ORO],
    vedova: [[0, 2, 3, 4, 6, 7, 7], GRIGIO, VIOLA, PANNO, [0, 0, 0, 1, 2, 3, 4]], caprone: [CHIARO, [0, 9, 9, 23, 10, 11, 12], PIETRA, PANNO, AMBRA],
  };
  const BAGLIORE = { lanterna: AMBRA, cerone: AMBRA, palombaro: VERDE, vedova: ROSSO, caprone: ROSSO };
  V.LUCI = { rosso: ROSSO, viola: VIOLA, verde: VERDE, oro: AMBRA };
  // di che materiale è la mano: quelle da sbloccare e quelle delle creature
  V.MANI = {
    ossa: { n: 'Ossa', m: [OSSO, PANNO, AMBRA] }, rospo: { n: 'Rana', m: [VERDE, PANNO, NOTTE] }, falena: { n: 'Falena', m: [AVORIO, NOTTE, ORO] }, becco: { n: 'Corvo', m: [PIETRA, PETROLIO, AVORIO] },
    cerone: { n: 'Cera', m: [AVORIO, NOTTE, ORO] }, vedova: { n: 'Porcellana', m: [[0, 2, 3, 4, 6, 7, 7], PANNO, GRIGIO] }, lanterna: { n: 'Abisso', m: [[0, 18, 19, 20, 21, 21, 22], NOTTE, ORO] }, palombaro: { n: 'Rame', m: [AMBRA, OSSO, AMBRA] },
    caprone: { n: 'Diavolo', m: [ROSSO, GRIGIO, AMBRA] }, oro: { n: 'Oro', m: [[0, 9, 10, 11, 12, 7, 7], VIOLA, ORO] }, ombra: { n: 'Ombra', m: [VIOLA, GRIGIO, VIOLA] },
  };

  // ---------- figure ----------
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 + 1 / 32);
  const FIG = {};                                                  // nome -> {w, h, ox, oy, k, a, g, m}: m=0 vuoto, 255 contorno, altrimenti materiale+1
  V.FIG = FIG;
  let carte = null, cose = null;                                    // immagini già colorate: mazzo e cose da lanciare

  const contorno = f => {                                          // un pixel nero tutto attorno
    const w = f.w + 2, h = f.h + 2, n = { w, h, ox: f.ox + 1, oy: f.oy + 1, k: new Uint8Array(w * h), a: new Uint8Array(w * h), g: new Uint8Array(w * h), m: new Uint8Array(w * h) };
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const i = y * f.w + x, j = (y + 1) * w + x + 1; n.k[j] = f.k[i]; n.a[j] = f.a[i]; n.g[j] = f.g[i]; n.m[j] = f.m[i]; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x; if (n.m[j]) continue; const p = q => q && q !== 255; if ((x && p(n.m[j - 1])) || (x < w - 1 && p(n.m[j + 1])) || (y && p(n.m[j - w])) || (y < h - 1 && p(n.m[j + w]))) n.m[j] = 255; }
    return n;
  };
  const rimpicciolisci = (f, z) => {                               // sulla luce, non sui colori: così il retino resta pulito
    const w = Math.max(1, Math.round(f.w * z)), h = Math.max(1, Math.round(f.h * z)), n = { w, h, ox: Math.round(f.ox * z), oy: Math.round(f.oy * z), k: new Uint8Array(w * h), a: new Uint8Array(w * h), g: new Uint8Array(w * h), m: new Uint8Array(w * h) };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x0 = x / z, x1 = Math.min(f.w, (x + 1) / z), y0 = y / z, y1 = Math.min(f.h, (y + 1) / z); let K = 0, A = 0, G = 0, P = 0, T = 0; const v = {};
      for (let yy = Math.floor(y0); yy < y1; yy++) for (let xx = Math.floor(x0); xx < x1; xx++) { const p = (Math.min(xx + 1, x1) - Math.max(xx, x0)) * (Math.min(yy + 1, y1) - Math.max(yy, y0)), i = yy * f.w + xx; T += p; const m = f.m[i]; if (!m || m === 255) continue; P += p; K += f.k[i] * p; A += f.a[i] * p; G += f.g[i] * p; v[m] = (v[m] || 0) + p; }
      if (P < T * .5) continue; const j = y * w + x; let b = 0; for (const m in v) if (v[m] > b) { b = v[m]; n.m[j] = +m; } n.k[j] = K / P + .5; n.a[j] = A / P + .5; n.g[j] = G / P + .5;
    }
    return n;
  };
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const carica = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  V.tela = tela;

  const leggi = async D => {
    const im = await carica(D.luce), c = tela(im.width, im.height), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data, L = im.width, pezzo = {};
    for (const n in D.meta) {
      const q = D.meta[n], f = { w: q.w, h: q.h, ox: q.ox || 0, oy: q.oy || 0, px: q.px, py: q.py, k: new Uint8Array(q.w * q.h), a: new Uint8Array(q.w * q.h), g: new Uint8Array(q.w * q.h), m: new Uint8Array(q.w * q.h) };
      for (let y = 0; y < q.h; y++) for (let X = 0; X < q.w; X++) { const i = ((q.y + y) * L + q.x + X) * 4, j = y * q.w + X; f.k[j] = d[i] >> 3; f.a[j] = d[i + 1] >> 3; f.m[j] = d[i + 2] >> 5; f.g[j] = (d[i + 2] & 31) >> 1; }
      pezzo[n] = f;
    }
    for (const n in pezzo) {                                       // le pose sono toppe sopra la figura base
      const f = pezzo[n], b = n.split('_')[0];
      if (f.px === undefined) { FIG[n] = contorno(f); continue; }
      const B = pezzo[b], u = { w: B.w, h: B.h, ox: B.ox, oy: B.oy, k: B.k.slice(), a: B.a.slice(), g: B.g.slice(), m: B.m.slice() };
      for (let y = 0; y < f.h; y++) for (let X = 0; X < f.w; X++) { const i = y * f.w + X, j = (y + f.py) * B.w + X + f.px; u.k[j] = f.k[i]; u.a[j] = f.a[i]; u.g[j] = f.g[i]; u.m[j] = f.m[i]; }
      FIG[n] = contorno(u);
    }
    FIG.gola.m.forEach((m, i) => { if (m === 255) FIG.gola.m[i] = 0; });
    [carte, cose] = await Promise.all([carica(D.carte), carica(D.cose)]);
  };

  // ---------- la luce: da figura a immagine colorata. I risultati si tengono da parte ----------
  const DEP = new Map();
  const luce = (nome, K = 1, A = .9, G = 0, o = {}) => {
    const z = o.z || 1, kk = Math.round(K * 12), aa = Math.round(A * 8), gg = Math.round(G * 8), key = nome + '|' + kk + '|' + aa + '|' + gg + '|' + (o.v || '') + '|' + z;
    let c = DEP.get(key); if (c) { DEP.delete(key); DEP.set(key, c); return c; }
    let f = FIG[nome]; if (!f) return null;
    if (z !== 1) { const n = nome + '@' + z; if (!FIG[n]) FIG[n] = contorno(rimpicciolisci(f, z)); f = FIG[n]; }
    const base = nome.split('_')[0].replace(/\d+$/, ''), mat = o.mat || MAT[base], bag = o.bag || BAGLIORE[base] || ROSSO;
    c = tela(f.w, f.h); const x = c.getContext('2d'), im = x.createImageData(f.w, f.h), out = new Uint32Array(im.data.buffer), k1 = kk / 12 / 31, a1 = aa / 8 / 31, g1 = gg / 8 / 14;
    for (let y = 0, i = 0; y < f.h; y++) for (let X = 0; X < f.w; X++, i++) {
      const m = f.m[i]; if (!m) continue; if (m === 255) { out[i] = C32[0]; continue; }
      const b = f.k[i] * k1, t = f.a[i] * a1, e = f.g[i] * g1, r = (BAY[(y & 3) << 2 | X & 3] - .5) * .6 + .5; let v = b, R = mat[m - 1] || PIETRA;
      if (t > b * 1.05 + .12) { v = t; R = TAGLIO; } if (g1 && e > v * .8 && e > .05) { v = e; R = bag; }
      v = Math.floor(Math.min(1, v) * 6 + r); out[i] = C32[R[v < 0 ? 0 : v > 6 ? 6 : v]];
    }
    x.putImageData(im, 0, 0); c.ox = f.ox; c.oy = f.oy; DEP.set(key, c); if (DEP.size > 260) DEP.delete(DEP.keys().next().value);
    return c;
  };
  V.luce = luce;

  // ---------- lo stato della scena. Chi dirige cambia i valori «T» (traguardo), qui ci si arriva piano ----------
  const Z = V.Z = {
    W: 390, H: 750, s: 3, cx: 195, u: 1, t: 0, my: 320, myT: 320, ap: 0, apT: 0, vel: 12, mastica: 0,
    occ: { x: 0, y: 0, xT: 0, yT: 0, su: .12, suT: .12, giu: 0, giuT: 0, ira: 0, iraT: 0, stretta: 1, strettaT: 1, trema: 0, sgr: 0 },
    fame: null, gemma: 0, denti: { n: 8, off: [], offT: [], mira: -1, sicuri: [], v: true, k: 0 }, mano: { v: 0, vT: 0, x: 195, y: 0, xT: 195, yT: 0, n: 3, pal: 'ossa', spinta: 0, trema: 0 },
    cre: [], bocca: [], voli: [], part: [], scossa: 0, sfondo: VIOLA, buio: 0, buioT: 0, bagliore: 0, bagT: 0, lingua: 0, linguaT: 0, faccia: 1, facciaT: 1, quieto: false,
  };
  let cv, cx, bg, bgT = -9, bgK = '';
  const avv = (a, b, v, dt) => a + (b - a) * (1 - Math.exp(-v * dt));
  V.avv = avv;
  const caso = (a, b) => a + Math.random() * (b - a); V.caso = caso;

  // ---------- misure: la tela è sempre larga almeno 390 e alta almeno 750, così su ogni telefono si vede la stessa scena ----------
  V.misura = (w, h) => {
    const dpr = Math.min(4, window.devicePixelRatio || 1), s = Math.max(1, Math.min(w * dpr / 390, h * dpr / 750)), W = Math.ceil(w * dpr / s), H = Math.ceil(h * dpr / s);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cx.imageSmoothingEnabled = false; bgT = -9; }
    cv.style.width = W * s / dpr + 'px'; cv.style.height = H * s / dpr + 'px';
    Z.W = W; Z.H = H; Z.s = s; Z.cx = W >> 1; Z.u = s / dpr;        // u: quanti pixel dello schermo vale un pixel della tela
  };

  // ---------- fondale: raggi che girano piano, come sulle carte ----------
  // il conto lungo (angolo e luce di ogni punto) si fa una volta sola: poi girare i raggi costa pochissimo
  let RA = null;
  const GIRI = 4096, onda = new Uint8Array(GIRI); for (let i = 0; i < GIRI; i++) onda[i] = Math.sin(i / GIRI * 2 * Math.PI) > 0 ? 1 : 0;
  const raggi = fino => {
    const W = Z.W, H = Math.max(40, Math.min(Z.H, fino | 0)), X0 = Z.cx, Y0 = Z.my - 70 | 0, key = W + '|' + H + '|' + Y0 + '|' + Z.sfondo.join() + Math.round(Z.buio * 25), nuovo = key !== bgK;
    if (!nuovo && (Z.t - bgT < .14 || Z.quieto)) return; bgK = key; bgT = Z.t;
    if (!bg || bg.width !== W || bg.height !== H) { bg = tela(W, H); bg.x = bg.getContext('2d'); bg.im = bg.x.createImageData(W, H); bg.o = new Uint32Array(bg.im.data.buffer); }
    if (nuovo) {
      if (!RA || RA.n !== W * H) RA = { n: W * H, a: new Uint16Array(W * H), si: new Uint32Array(W * H), no: new Uint32Array(W * H) };
      const R = Z.sfondo, c0 = C32[0], c1 = C32[R[1]], c2 = C32[R[2]], c3 = C32[1], bu = Z.buio * .6, cosa = (v, b) => v > .52 + b * .42 ? c2 : v > .16 + b * .4 ? c1 : v > -.1 + b * .4 ? c3 : c0;
      for (let y = 0, i = 0; y < H; y++) { const dy = y - Y0; for (let X = 0; X < W; X++, i++) { const dx = X - X0, l = 1.06 - Math.sqrt(dx * dx + dy * dy) / 300 * .92, b = BAY[(y & 3) << 2 | X & 3]; RA.a[i] = ((Math.atan2(dy, dx) + Math.PI) * 13 / (2 * Math.PI) * GIRI) & GIRI - 1; RA.si[i] = cosa(.95 * l - bu, b); RA.no[i] = cosa(.38 * l - bu, b); } }
    }
    const f = Z.t * .035 * 13 / (2 * Math.PI) * GIRI & GIRI - 1, { a, si, no } = RA, o = bg.o; for (let i = 0, n = W * H; i < n; i++) o[i] = onda[a[i] + f & GIRI - 1] ? si[i] : no[i];
    bg.x.putImageData(bg.im, 0, 0);
  };

  // ---------- gli occhi ----------
  const OW = 92, OH = 58; let ot = null;
  const mandorla = (x, y, w, h) => { const R = (w * w + h * h) / (2 * h); return Math.max(Math.hypot(x, y + (R - h)) - R, Math.hypot(x, y - (R - h)) - R); };
  const occhio = (lato, X, Y) => {                                  // lato: -1 sinistro, 1 destro
    const o = Z.occ, c = ot, x2 = c.getContext('2d'), im = x2.createImageData(OW, OH), out = new Uint32Array(im.data.buffer), gx = o.x + (o.trema && lato < 0 ? Math.sin(Z.t * 70) * o.trema * 3 : 0), gy = o.y, sg = o.sgr, R = (Z.occRampa || AMBRA), rI = 17.5 - sg * 4, fes = Math.max(1.1, 3.7 * o.stretta);
    const su = Math.min(1, o.su + (o.trema && lato < 0 ? .30 + .18 * Math.sin(Z.t * 34) : 0)) - sg * .3, giu = o.giu;
    for (let y = 0, i = 0; y < OH; y++) for (let x = 0; x < OW; x++, i++) {
      const px = x - 46, py = y - 29, lx = px * lato, d = mandorla(lx, py + lx * .16, 41, 24); if (d > 2) continue;
      const b = BAY[(y & 3) << 2 | x & 3], interno = -lx;                // interno: verso il naso
      const yt = -25 + 50 * su + interno * .10 * o.ira + lx * lx * .004 * (1 - su), yb = 26 - 40 * giu - lx * lx * .006;
      if (py < yt) { const f = (yt - py) / 26; out[i] = C32[py > yt - 2 ? 0 : [2, 3, 4, 5][Math.max(0, Math.min(3, Math.floor((.74 - f * .8) * 4 + (b - .5) * .7)))]]; continue; }
      if (py > yb) { out[i] = C32[py < yb + 2 ? 0 : [2, 3, 4][Math.max(0, Math.min(2, Math.floor(1.6 + (b - .5) * .7)))]]; continue; }
      const dx = px - gx, dy = py - gy, r = Math.hypot(dx, dy);
      if (r < rI) { const an = Math.atan2(dy, dx); out[i] = r > rI - 2.4 ? C32[0] : Math.hypot(dx / fes, dy / (rI - 2.5)) < 1 ? C32[0] : Math.hypot(dx + 6, dy + 7) < 3.1 ? C32[7] : C32[Math.sin(an * 17 + r * .3) + dy * .09 > .25 ? R[5] : R[4]]; continue; }
      const om = Math.max(0, 1 - (py - yt) / 9) * .5, v = 1.02 - Math.pow(Math.hypot(px / 52, (py + 4) / 36), 2) * .95 - om; const ven = Math.abs(Math.sin(px * .55 + Math.sin(py * .5) * 1.3) * Math.sin(py * .32 + 1)) < .035 && Math.abs(px) > 24;
      out[i] = ven ? C32[15] : C32[[1, 2, 3, 5, 6, 7][Math.max(0, Math.min(5, Math.floor(v * 5 + .5 + (b - .5) * .6)))]];
    }
    x2.putImageData(im, 0, 0); cx.drawImage(c, X - 46, Y - 29);
  };

  // ---------- la gemma in fronte ----------
  const gemma = (X, Y) => {
    const R = Z.fame ? V.LUCI[Z.fame] : GRIGIO, on = Z.fame ? 1 : .35, p = .5 + .5 * Math.sin(Z.t * 3), fl = Z.gemma;
    for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) { const r = Math.hypot(x, y); if (r > 15) continue; const f = Math.abs(((Math.atan2(y, x) / Math.PI * 4 + 8) % 1) - .5), v = on * (.36 + .34 * (1 - r / 15) + (r > 8 ? .22 * (f * 2) * (y < x ? 1 : .4) : .16) + fl * .6) + .05 * p; punto(X + x, Y + y, r > 13.6 ? 0 : R[Math.max(0, Math.min(6, Math.floor(v * 6 + (BAY[(Y + y & 3) << 2 | X + x & 3] - .5) * .6 + .3)))]); }
    rett(X - 6, Y - 8, 3, 2, 7); rett(X - 7, Y - 6, 2, 2, 7);
  };
  const punto = (x, y, c) => { cx.fillStyle = PAL[c]; cx.fillRect(x | 0, y | 0, 1, 1); };
  const rett = (x, y, w, h, c) => { cx.fillStyle = PAL[c]; cx.fillRect(Math.round(x), Math.round(y), w, h); };
  V.rett = rett;

  // fino: se la figura finisce prima di quel punto, si allunga l'ultima riga (la giacca) così non si vede il taglio
  const metti = (c, X, Y, fino) => { if (!c) return; const x = Math.round(X) - c.ox, y = Math.round(Y) - c.oy; cx.drawImage(c, x, y); const giu = y + c.height - 2; if (fino > giu) cx.drawImage(c, 0, c.height - 3, c.width, 1, x, giu, c.width, fino - giu); };

  // ---------- denti ----------
  V.MZ = 152;
  V.curva = x => -24 * Math.min(1.56, (x / 152) ** 2);
  V.posDente = (i, n = Z.denti.n) => { const p = Math.min(47, 288 / n), x = (i - (n - 1) / 2) * p; return { x: Z.cx + x, y: Z.my + V.curva(x), p }; };
  const forma = (i, n) => n < 2 ? 2 : Math.round(i * 7 / (n - 1));
  const LUNGHI = [48, 42, 58, 43, 46, 60, 41, 50];
  V.puntaDente = i => { const p = V.posDente(i); return p.y - 4 + LUNGHI[forma(i, Z.denti.n)] - (Z.denti.off[i] || 0); };

  // ---------- creature ----------
  // pose[nome] = elenco di [figura, secondi]. Si ripete se «giro»
  const POSE = {
    rospo: { fermo: ['rospo'], batti: 'rospo_b', parla: [['rospo_1', .13], ['rospo', .12], ['rospo_1', .13], ['rospo', .1]], tic: [['rospo_1', .12], ['rospo_2', .34], ['rospo_1', .10], ['rospo_2', .40], ['rospo_1', .14]] },
    falena: { fermo: ['falena'], batti: null, parla: [['falena_2', .14], ['falena', .14], ['falena_2', .12]], tic: [...Array(7)].flatMap(() => [['falena_2', .07], ['falena', .07]]), giu: 'falena_0' },
    becco: { fermo: ['becco'], batti: 'becco_b', parla: [['becco_1', .11], ['becco', .10], ['becco_1', .11], ['becco', .1]], tic: [['becco_1', .10], ['becco_2', 1.05], ['becco_1', .12]] },
    cerone: { fermo: ['cerone'], batti: 'cerone_b', parla: [], tic: [['cerone_tic', .34], ['cerone', .07], ['cerone_tic', .62]] },
    vedova: { fermo: ['vedova'], batti: 'vedova_b', parla: [], tic: [['vedova_b', 1.05]] },
    lanterna: { fermo: ['lanterna'], batti: 'lanterna_b', parla: [], tic: [['lanterna_tic', .09], ['lanterna', .08], ['lanterna_tic', .16], ['lanterna', .06], ['lanterna_tic', .38], ['lanterna', .07], ['lanterna_tic', .14]] },
    palombaro: { fermo: ['palombaro'], batti: 'palombaro_b', parla: [], tic: [['palombaro_tic', 1.15]] },
    caprone: { fermo: ['caprone'], batti: null, parla: [], tic: [['caprone_tic', 1.0]] },
  };
  V.POSE = POSE;
  V.altezza = cre => FIG[cre] ? FIG[cre].oy - ({ falena: 14, becco: 6, caprone: 8 }[cre] || 0) : 120;      // cappelli e antenne possono sporgere un po' dietro alle targhe
  V.creatura = (id, cre) => ({ id, cre, x: 0, y: 0, xT: 0, z: 1, K: .7, KT: .7, dx: 0, dy: 0, salto: 0, trema: 0, posa: null, pi: 0, pt: 0, prossimo: caso(1.5, 5), batte: 0, fuori: false, carte: 5, grande: 0, bagna: null, abbassa: 0, abbT: 0 });
  V.recita = (id, cosa) => { const c = Z.cre.find(x => x.id === id); if (!c) return; const p = (POSE[c.cre] || {})[cosa]; if (cosa === 'parla') c.salto = 1; if (p && p.length) { c.posa = p; c.pi = 0; c.pt = 0; } };
  const muoviCreatura = (c, dt) => {
    c.K = avv(c.K, c.KT, 7, dt); c.x = avv(c.x, c.xT, 9, dt); c.salto = Math.max(0, c.salto - dt * 3.2); c.trema = Math.max(0, c.trema - dt * .9); c.abbassa = avv(c.abbassa, c.abbT, 8, dt);
    if (c.posa) { c.pt += dt; while (c.posa && c.pt >= c.posa[c.pi][1]) { c.pt -= c.posa[c.pi][1]; if (++c.pi >= c.posa.length) c.posa = null; } }
    else if (!c.fuori) { c.prossimo -= dt; if (c.prossimo < 0) { c.batte = .13; c.prossimo = caso(2.2, 6.5); } }
    c.batte = Math.max(0, c.batte - dt);
  };
  const disegnaCreatura = c => {
    const P = POSE[c.cre]; if (!P) return; let n = c.cre; if (c.posa) n = c.posa[c.pi][0]; else if (c.batte > 0 && P.batti) n = P.batti; else if (c.giu && P.giu) n = P.giu;
    const resp = Math.round(Math.sin(Z.t * 1.7 + c.x) * 1.2), X = c.x + (c.trema ? Math.round(Math.sin(Z.t * 62) * 2.2 * Math.min(1, c.trema * 2)) : 0) + c.dx, Y = c.y + 4 + resp - Math.round(Math.sin(c.salto * Math.PI) * 9) + c.dy + c.abbassa * 50;
    if (c.fuori) { const f = luce(n, .5, .9, 0, { z: c.z, v: 'morto', mat: MAT[c.cre].map(() => VIOLA) }); cx.globalAlpha = .5 + .12 * Math.sin(Z.t * 2 + c.x); metti(f, X, Y - 6 + Math.sin(Z.t * 1.3 + c.x) * 5); cx.globalAlpha = 1; return; }
    const buio = 1 - Z.buio * .97, tr = 1 + (Z.quieto ? 0 : Math.round(Math.sin(Z.t * 9 + c.x) + Math.sin(Z.t * 13.7)) * .035); metti(luce(n, c.K * tr * buio, Math.min(1, c.K + .25) * (1 - Z.buio * .8), BAGLIORE[c.cre] ? 1 : 0, { z: c.z }), X, Y, c.fino);
    if (c.bagna) { const q = c.bagna; q.t += 1 / 60; if (q.t > 4) c.bagna = null; else chiazza(X + q.x * c.z, Y - 80 * c.z + q.y * c.z + Math.min(18, q.t * 5), 13 * c.z, q.c, q.s, Math.max(0, q.t - 3)); }
  };
  const chiazza = (X, Y, R, C, seme, via) => { for (let y = -R * 1.2 | 0; y < R * 1.7; y++) for (let x = -R * 1.4 | 0; x < R * 1.4; x++) { const a = Math.atan2(y, x), r = Math.hypot(x, y), b = R * (.72 + .22 * Math.sin(a * 5 + seme) + .16 * Math.sin(a * 9 + seme * 3)), g = Math.abs(((x + seme * 7) % 9) - 4) < 1.6 && y > 0 && y < R * (1 + .7 * Math.abs(Math.sin(x + seme))); if ((r < b || g) && BAY[(y & 3) << 2 | x & 3] > via) punto(X + x, Y + y, r < b * .45 && y < 0 ? C[2] : r > b - 1.5 && !g ? C[0] : C[1]); } };

  // lo schizzo sullo schermo di chi viene colpito: polpa, bordo scuro, luce e gocce che colano
  V.macchia = (w, h, k) => {
    const C = [[14, 15, 16, 17, 24], [23, 24, 12, 7, 6], [9, 10, 6, 7, 16]][k], c = tela(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), o = new Uint32Array(im.data.buffer), a0 = caso(0, 6), X0 = w * caso(.34, .66), Y0 = h * caso(.36, .58), R0 = w * .23;
    const gocce = Array.from({ length: 7 }, (_, i) => ({ x: X0 + R0 * (i - 3) * .3 + caso(-4, 4), l: R0 * caso(.75, 2), g: caso(1.6, 3.8) })), schizzi = Array.from({ length: 15 }, () => { const a = caso(0, 6.28), d = R0 * caso(1.25, 2.1); return { x: X0 + Math.cos(a) * d, y: Y0 + Math.sin(a) * d * .9, r: caso(1.2, 6) }; });
    for (let y = 0, i = 0; y < h; y++) for (let X = 0; X < w; X++, i++) {
      const dx = X - X0, dy = y - Y0, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), R = R0 * (.86 + .13 * Math.sin(a * 5 + a0) + .09 * Math.sin(a * 11 - a0 * 2) + .05 * Math.sin(a * 23 + a0)); let q = 1 - r / R, giu = false;
      for (const g of gocce) { const t = dy / g.l; if (t > 0 && t < 1.04) { const l = g.g * (t > .86 ? 1.45 : 1.15 - t * .35), e = 1 - Math.abs(X - g.x) / l; if (e > 0 && t < 1 + e * .04 && e * .4 > q) { q = e * .4; giu = true; } } }
      for (const g of schizzi) { const e = 1 - Math.hypot(X - g.x, y - g.y) / g.r; if (e * .5 > q) { q = e * .5; giu = true; } }
      if (q <= 0) continue; const b = BAY[(y & 3) << 2 | X & 3], l = (-dx * .5 - dy * .8) / R0; let v = q < .07 ? 0 : 1 + Math.floor(Math.min(1.9, q * 1.6 + l * .55 + (b - .5) * .55 + (giu ? .1 : 0))); v = Math.max(q < .07 ? 0 : 1, Math.min(2, v));
      if (!giu && Math.hypot(dx + R0 * .34, (dy + R0 * .4) * 1.5) < R0 * .15) v = 3; else if (!giu && q > .18 && Math.sin(a * 9 + a0) * Math.sin(r / R0 * 9 + a0) > .93) v = 4; o[i] = C32[C[v]];
    }
    x.putImageData(im, 0, 0); return c;
  };
  // ---------- carte ----------
  const CW = 60, CH = 88;
  const carta = (c, X, Y, r = 0, z = 1, fx = 1) => {                // c = null: dorso
    const sx = c ? (c.v - 1) * CW : 0, sy = c ? c.s * CH : 4 * CH; cx.save(); cx.translate(Math.round(X), Math.round(Y)); if (r) cx.rotate(r); cx.scale(z * fx, z); cx.drawImage(carte, sx, sy, CW, CH, -CW / 2, -CH / 2, CW, CH); cx.restore();
  };
  V.carta = carta;
  // ---------- cose che volano ----------
  // {da:[x,y], a:[x,y], t, d, r0, r1, z0, z1, arco, carta|cosa, dietro, fine}
  V.vola = o => { Z.voli.push({ t: -(o.ritardo || 0), r0: 0, r1: 0, z0: 1, z1: 1, arco: 40, ...o }); };
  const muoviVoli = dt => { for (const v of [...Z.voli]) { v.t += dt; if (v.t >= v.d) { Z.voli.splice(Z.voli.indexOf(v), 1); if (v.fine) v.fine(); } } };
  const disegnaVolo = v => {
    if (v.t < 0 && !v.fermo) return; const q = Math.max(0, Math.min(1, v.t / v.d)), e = v.lineare ? q : q < .5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2, x = v.da[0] + (v.a[0] - v.da[0]) * e, y = v.da[1] + (v.a[1] - v.da[1]) * e - Math.sin(q * Math.PI) * v.arco, r = v.r0 + (v.r1 - v.r0) * e, z = v.z0 + (v.z1 - v.z0) * e;
    if (v.cosa !== undefined) { const f = Math.floor(v.t * 14) % (v.cosa === 4 ? 4 : 8); cx.save(); cx.translate(Math.round(x), Math.round(y)); cx.scale(z, z); cx.drawImage(cose, f * 60, v.cosa * 60, 60, 60, -30, -30, 60, 60); cx.restore(); }
    else if (v.osso) { cx.save(); cx.translate(Math.round(x), Math.round(y)); cx.rotate(v.t * 11); osso(z); cx.restore(); }
    else carta(v.carta, x, y, r, z);
  };
  const osso = z => { cx.fillStyle = PAL[0]; cx.fillRect(-5 * z, -13 * z, 10 * z, 26 * z); cx.fillStyle = PAL[6]; cx.fillRect(-2.5 * z, -10 * z, 5 * z, 20 * z); cx.fillStyle = PAL[7]; cx.fillRect(-4 * z, -12 * z, 8 * z, 5 * z); cx.fillRect(-4 * z, 7 * z, 8 * z, 5 * z); };

  // ---------- particelle ----------
  V.spruzza = (x, y, n, o = {}) => { if (Z.quieto) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const a = o.ang !== undefined ? o.ang + caso(-1, 1) * (o.apri ?? .6) : caso(0, 6.28), v = caso(.3, 1) * (o.v || 90); Z.part.push({ x: x + caso(-1, 1) * (o.largo || 3), y: y + caso(-1, 1) * (o.alto || 3), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? 240, t: 0, d: caso(.5, 1) * (o.d || .8), c: (o.c || [12, 11, 10])[Math.random() * (o.c || [1, 1, 1]).length | 0], s: o.s ? (Math.random() * o.s | 0) + 1 : 2 }); } };
  const muoviPart = dt => { for (let i = Z.part.length - 1; i >= 0; i--) { const p = Z.part[i]; p.t += dt; if (p.t > p.d) { Z.part.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } };

  // ---------- un fotogramma ----------
  V.passo = dt => {
    const o = Z.occ; Z.t += dt; Z.ap = avv(Z.ap, Z.apT, Z.vel, dt); Z.my = avv(Z.my, Z.myT, 9, dt); Z.buio = avv(Z.buio, Z.buioT, 5, dt); Z.bagliore = avv(Z.bagliore, Z.bagT, 6, dt); Z.lingua = avv(Z.lingua, Z.linguaT, 8, dt); Z.gemma = Math.max(0, Z.gemma - dt * 1.6); Z.scossa = Math.max(0, Z.scossa - dt * 26); Z.faccia = avv(Z.faccia, Z.facciaT, 7, dt);
    if (Z.mastica > 0) Z.mastica = Math.max(0, Z.mastica - dt);
    o.x = avv(o.x, o.xT, 11, dt); o.y = avv(o.y, o.yT, 11, dt); o.giu = avv(o.giu, o.giuT, 10, dt); o.ira = avv(o.ira, o.iraT, 8, dt); o.stretta = avv(o.stretta, o.strettaT, 8, dt); o.sgr = Math.max(0, o.sgr - dt * 1.4); o.trema = Math.max(0, o.trema - dt);
    o.pross = (o.pross ?? 3) - dt; if (o.pross < 0) { o.chiudi = .15; o.pross = caso(2.5, 6); } o.chiudi = Math.max(0, (o.chiudi || 0) - dt); o.su = avv(o.su, o.chiudi > 0 && !Z.fisso ? 1 : o.suT, o.chiudi > 0 ? 40 : 14, dt);
    const m = Z.mano; m.v = avv(m.v, m.vT, 9, dt); m.x = avv(m.x, m.xT, 13, dt); m.y = avv(m.y, m.yT, m.scatto ? 60 : 13, dt); m.trema = Math.max(0, m.trema - dt);
    const D = Z.denti; for (let i = 0; i < D.n; i++) D.off[i] = avv(D.off[i] || 0, (D.offT[i] || 0) + (D.mira === i ? 5 : 0), 22, dt);
    for (const c of Z.cre) muoviCreatura(c, dt); muoviVoli(dt); muoviPart(dt); for (const c of Z.bocca) { c.x = avv(c.x, c.xT, 12, dt); c.y = avv(c.y, c.yT, 12, dt); c.r = avv(c.r, c.rT, 12, dt); }
  };
  V.disegna = () => {
    const { W, H, cx: X } = Z, my = Math.round(Z.my), mas = Z.mastica > 0 ? Math.abs(Math.sin(Z.mastica * 13)) * 13 : 0, ap = Math.round(Z.ap + mas), tr = Z.scossa; cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = PAL[0]; cx.fillRect(0, 0, W, H);
    if (tr > .3 && !Z.quieto) cx.setTransform(1, 0, 0, 1, Math.round(caso(-1, 1) * tr), Math.round(caso(-1, 1) * tr));
    raggi(my - 40); cx.drawImage(bg, 0, 0);
    for (const c of Z.cre) disegnaCreatura(c);
    const fl = Z.quieto ? 1 : 1 + Math.round(Math.sin(Z.t * 7) + Math.sin(Z.t * 11.3)) * .02, KF = (.98 - Z.buio * .55) * Z.faccia * fl, LU = Z.fame ? V.LUCI[Z.fame] : ROSSO, G = Math.max(0, Math.min(1, (ap - 14) / 60)) * Z.bagliore;
    // occhi, dietro alla faccia
    occhio(-1, X - 80, my - 78); occhio(1, X + 80, my - 78);
    // la gola e il canale della mascella
    cx.fillStyle = PAL[1]; cx.fillRect(X - 153, my - 26, 306, H); const g = luce('gola', .92, 0, Z.bagliore * (.75 + .1 * Math.sin(Z.t * 5)), { bag: LU, v: Z.fame || 'x' }), alto = Math.min(g.height, Math.max(0, ap + 70)); if (alto) cx.drawImage(g, 0, 0, g.width, alto, X - g.ox, my - g.oy, g.width, alto);
    if (ap > 16) metti(luce('lingua', .88, .6, G * .7, { bag: LU, v: Z.fame || 'x' }), X + Math.sin(Z.t * 1.4) * 2, my + ap - 40 - Z.lingua * 26 + Math.sin(Z.t * 2.1) * 1.5);
    metti(luce('mascella', .88 * KF, .9 - Z.buio * .5, G * .9, { bag: LU, v: Z.fame || 'x' }), X, my + ap);
    for (const c of Z.bocca) carta(c.c || null, c.x, c.y + ap * .16 + my, c.r, c.z || .9);
    for (const v of Z.voli) if (v.dietro) disegnaVolo(v);
    const m = Z.mano; if (m.v > .02) { const tt = m.trema ? Math.sin(Z.t * 55) * 2.5 * Math.min(1, m.trema * 1.5) : Math.sin(Z.t * 2.6) * 1.2, h = luce('mano' + Math.max(0, Math.min(3, m.n)), 1, .8, G * .5, { mat: (V.MANI[m.pal] || V.MANI.ossa).m, v: m.pal + (Z.fame || ''), bag: LU }); metti(h, m.x + tt, m.y - m.spinta + (1 - m.v) * 330 + (m.trema ? 0 : Math.sin(Z.t * 1.9) * 1.5), H + 20); }
    if (Z.denti.v) { const D = Z.denti; for (let i = 0; i < D.n; i++) { if ((D.rotti || []).includes(i)) continue; const p = V.posDente(i), s = D.sicuri.includes(i), mi = D.mira === i; metti(luce('dente' + forma(i, D.n), (mi ? 1.12 : .98) * (1 - Z.buio * .4), .7, s ? 1 : G * .4, { bag: s ? VERDE : LU, v: s ? 'si' : Z.fame || 'x', mat: s ? [[0, 18, 20, 21, 22, 7, 7]] : undefined }), p.x, p.y - 4 - (D.off[i] || 0)); } }
    metti(luce('faccia', KF, .9 - Z.buio * .5, G, { bag: LU, v: Z.fame || 'x' }), X, my);
    gemma(X, my - 136);
    for (const v of Z.voli) if (!v.dietro) disegnaVolo(v);
    for (const p of Z.part) rett(p.x, p.y, p.s, p.s, p.c);
    if (Z.sopra) Z.sopra(cx);
    cx.setTransform(1, 0, 0, 1, 0, 0);
  };

  V.avvia = async (canvas, D) => { cv = canvas; cx = cv.getContext('2d', { alpha: false }); cx.imageSmoothingEnabled = false; ot = tela(OW, OH); await leggi(D); };
  // immagine ferma di una creatura, per le schermate (scelta della faccia, taccuino, podio)
  const RIT = {};
  V.ritratto = (cre, o = {}) => {
    const k = cre + JSON.stringify(o); if (RIT[k]) return RIT[k]; if (cre === 'mendax') return RIT[k] = V.ritrattoBocca();
    const z = o.z || 1, f = luce(o.posa || cre, o.K || .95, .95, 1, { z, v: o.fuori ? 'morto' : '', mat: o.fuori ? MAT[cre].map(() => VIOLA) : undefined }), h = o.h || f.height, w = o.w || f.width, c = tela(w, h); c.getContext('2d').drawImage(f, (w - f.width) / 2 | 0, o.alto ?? 0); return RIT[k] = c.toDataURL();
  };
  V.ritrattoBocca = () => { const c = tela(120, 110), x = c.getContext('2d'), f = luce('faccia', 1, .9, 0, { z: .5 }); x.fillStyle = PAL[1]; x.fillRect(0, 0, 120, 110); x.fillStyle = PAL[12]; for (const s of [-40, 40]) { x.fillRect(60 + s - 14, 52, 28, 16); x.fillStyle = PAL[0]; x.fillRect(60 + s - 2, 52, 4, 16); x.fillStyle = PAL[12]; } x.drawImage(f, 60 - f.ox, 98 - f.oy); return c.toDataURL(); };
  V.mano = (pal, n = 3, z = .5) => { const k = 'mano' + pal + n + z; if (RIT[k]) return RIT[k]; const f = luce('mano' + n, 1, .8, 0, { z, mat: V.MANI[pal].m, v: pal }), h = Math.round(250 * z), c = tela(f.width, h); c.getContext('2d').drawImage(f, 0, 0); return RIT[k] = c.toDataURL(); };
})(window.V = {});
