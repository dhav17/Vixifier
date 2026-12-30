/* ORCUS, le regole. Solo regole: niente grafica, niente rete.
   Una mano: Orcus dice cosa vuole (cuori, occhi o teschi). A turno si danno da 1 a 3 carte coperte giurando che sono quelle.
   Chi non ci crede grida «Bugiardo!» e si scopre tutto: chi ha torto tocca un dente. Uno è marcio, e morde.
   Le ultime carte si scoprono sempre. Se erano giuste, tocca un dente chi dici tu. */
(function (R) {
  'use strict';
  R.caso = Math.random; const c1 = (a, b) => a + R.caso() * (b - a), intero = n => Math.floor(R.caso() * n);
  R.scegli = l => l[intero(l.length)]; const mescola = l => { for (let i = l.length - 1; i > 0; i--) { const j = intero(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }; R.mescola = mescola;
  R.SIMB = ['cuore', 'occhio', 'teschio', 'jolly']; R.JOLLY = 3; R.MAXG = 8; R.CARTE = 5;

  // chi sono: tic = quanto spesso il segnale si vede quando mente e quando dice il vero; sosp = quanto è sospettoso; bugie = quanto mente; conta = quanto fa i conti
  R.CRE = {
    caronte: { n: 'Caronte', canto: 'III', car: { tic: [1, 0], sosp: .34, bugie: .50, conta: .2 } },
    minosse: { n: 'Minosse', canto: 'V', car: { tic: [.95, .04], sosp: .42, bugie: .52, conta: .2 } },
    cerbero: { n: 'Cerbero', canto: 'VI', car: { tic: [.92, .08], sosp: .62, bugie: .60, conta: 0 } },
    minotauro: { n: 'Minotauro', canto: 'XII', car: { tic: [.88, .10], sosp: .50, bugie: .66, conta: .3 } },
    gerione: { n: 'Gerione', canto: 'XVII', car: { tic: [.82, .16], sosp: .36, bugie: .84, conta: .5 } },
    bertran: { n: 'Bertran', canto: 'XXVIII', car: { tic: [.85, .12], sosp: .55, bugie: .50, conta: .6 } },
    nembrotto: { n: 'Nembrotto', canto: 'XXXI', car: { tic: [.86, .10], sosp: .26, bugie: .58, conta: 0 } },
    fialte: { n: 'Fialte', canto: 'XXXI', car: { tic: [.84, .14], sosp: .70, bugie: .56, conta: .4 } },
    orcus: { n: 'Orcus', canto: 'XXXIV', car: { tic: [.80, .15], sosp: .48, bugie: .62, conta: .7 } },
  };
  const car = g => (R.CRE[g.cre] || R.CRE.minosse).car;
  R.FACCE = Object.keys(R.CRE).filter(k => k !== 'orcus');
  // i cerchi: due sfide e poi Orcus; ogni cerchio aggiunge una sola novità
  R.CERCHI = [
    { n: 'I', sfide: ['caronte', 'minosse', 'orcus'], vite: [1, 2, 3], nov: null },
    { n: 'II', sfide: ['cerbero', 'minotauro', 'orcus'], vite: [1, 2, 3], nov: 'jolly' },
    { n: 'III', sfide: ['gerione', 'bertran', 'orcus'], vite: [1, 2, 2], nov: 'oro' },
    { n: 'IV', sfide: ['nembrotto', 'fialte', 'orcus'], vite: [1, 2, 2], nov: 'buio' },
    { n: 'V', sfide: ['gerione', 'fialte', 'orcus'], vite: [2, 2, 3], nov: 'marci' },
  ];

  R.T = { voglia: 2500, svela: n => 2700 + 420 * n, salvo: 1500, oro: 1900, morso: 3600, bot: { gioca: [900, 1700], dubita: [1500, 2500], dente: [1500, 2400], manda: [1500, 2400] }, um: { gioca: 30000, dubbio: 8000, manda: 14000, dente: 12000 } };

  R.nuovo = (stanza, modo) => ({ stanza, modo, v: 0, ep: 0, host: null, fase: 'attesa', passo: 0, da: 0, scade: 0, gioc: [], ditaIniziali: 1, nov: {}, ack: {}, mano: 0, vuole: -1, pensa: {} });
  R.chi = (s, id) => s.gioc.find(g => g.id === id); R.vivi = s => s.gioc.filter(g => !g.fuori && !g.attende); const altri = (s, id) => R.vivi(s).filter(g => g.id !== id);
  R.giusta = (s, c) => c === s.vuole || c === R.JOLLY; const umano = g => !g.bot && g.on; R.umano = umano;
  R.entra = (s, id, nome, cre, bot = false) => {
    let g = R.chi(s, id); if (g) { g.nome = nome || g.nome; g.on = true; return g; } if (s.gioc.length >= R.MAXG) return null;
    if (!R.CRE[cre] || s.gioc.some(x => x.cre === cre)) cre = R.scegli(R.FACCE.filter(f => !s.gioc.some(x => x.cre === f))); g = { id, nome, cre, bot, on: true, dita: s.ditaIniziali, c: [], fuori: false, attende: s.fase !== 'attesa', vinte: 0, u: 0, dette: 0, st: R.zero() }; s.gioc.push(g); return g;
  };
  R.zero = () => ({ bugie: 0, passate: 0, prese: 0, errori: 0, denti: 0, morsi: 0 });

  const vai = (s, fase, ora, durata) => { s.fase = fase; s.passo++; s.da = ora; s.scade = durata ? ora + durata : 0; s.pensa = {}; s.v++; };
  const limite = (s, g, k) => s.modo === 'amici' && umano(g) ? R.T.um[k] : 0;        // da soli nessuno ti mette fretta
  // con le sorprese accese, a ogni Bocca nuova cambia una cosa sola
  R.nuovaBocca = s => { if (s.sorprese) { const era = s.novita; s.nov = {}; s.novita = s.mano ? R.scegli(['jolly', 'oro', 'marci'].filter(k => k !== era)) : null; s.novMano = s.mano + 1; if (s.novita) s.nov[s.novita] = true; } const n = s.denti || 4, d = mescola([...Array(n).keys()]), q = s.nov.marci ? 2 : 1; s.bocca = { n, m: d.slice(0, q), oro: s.nov.oro ? d[q] : -1, giu: [] }; };
  R.comincia = (s, ora) => { for (const g of s.gioc) { g.fuori = false; g.attende = false; g.dita = s.ditaIniziali; g.st = R.zero(); g.u = 0; } const n = s.gioc.length; if (s.modo === 'amici') s.denti = n < 7 ? 4 : 3; s.mano = 0; s.vuole = -1; s.novita = null; s.usciti = []; s.inizio = ora; R.nuovaBocca(s); s.t = R.scegli(R.vivi(s)).id; mano(s, ora); };

  const mano = (s, ora) => {
    const l = R.vivi(s), P = l.length, N = R.CARTE, giuste = 2 * P + 1, tot = N * P + 2, jo = s.nov.jolly ? Math.ceil(P / 2) : 0; let v = intero(3); if (v === s.vuole) v = (v + 1 + intero(2)) % 3; s.vuole = v; s.mano++; s.giuste = giuste;
    for (let k = 0; k < 400; k++) {
      const m = [...Array(giuste - jo).fill(v), ...Array(jo).fill(R.JOLLY)], a = [0, 1, 2].filter(x => x !== v); for (let i = 0; m.length < tot; i++) m.push(a[i % 2]); mescola(m); l.forEach((g, i) => { g.c = m.slice(i * N, i * N + N).sort((x, y) => x - y); g.dette = 0; });
      if (l.every(g => { const q = g.c.filter(c => R.giusta(s, c)).length; return q >= 1 && q <= (P < 3 ? 3 : 4); })) break;
    }
    s.ult = null; s.sv = null; s.es = null; vai(s, 'voglia', ora, R.T.voglia + (s.sorprese && s.novita && s.novMano === s.mano ? 2100 : 0));
  };
  const turno = (s, id, ora) => { s.t = id; const g = R.chi(s, id); vai(s, 'gioca', ora, limite(s, g, 'gioca')); umori(s, id); if (!umano(g)) s.pensa[id] = ora + c1(...R.T.bot.gioca); };
  // l'umore di chi ti giudica: si vede in faccia prima che tu scelga
  const umori = (s, id) => { for (const g of altri(s, id)) if (g.bot) { const c = car(g); let p = c.sosp + (s.stretta || 0); if (g.mem === 'preso') p += .30; if (g.mem === 'scottato') p -= .42; if (g.mem === 'liscia') p += .06; g.u = !s.forza && R.caso() < Math.min(.88, Math.max(.06, p)) ? 1 : 0; } };
  const dopo = (s, id) => { const i = s.gioc.findIndex(g => g.id === id); for (let k = 1; k <= s.gioc.length; k++) { const g = s.gioc[(i + k) % s.gioc.length]; if (!g.fuori && !g.attende) return g.id; } return id; };

  const da = (s, g, idx, ora) => {
    const c = idx.map(i => g.c[i]); g.c = g.c.filter((x, i) => !idx.includes(i)); const vera = c.every(x => R.giusta(s, x)); g.dette += c.length; if (!vera) g.st.bugie++; const k = car(g);
    s.ult = { chi: g.id, n: c.length, c, vera, fine: !g.c.length, tic: !!(g.bot && R.caso() < (s.modo === 'solo' ? (vera ? k.tic[1] + (s.finte || 0) : k.tic[0] - (s.furbi || 0)) : vera ? .18 : .62)) };
    if (s.ult.fine) return svela(s, null, ora);
    s.ok = {}; vai(s, 'dubbio', ora, 0); const l = altri(s, g.id); let um = false; for (const x of l) { if (umano(x)) um = true; else s.pensa[x.id] = ora + c1(...R.T.bot.dubita) + (l.length > 1 ? c1(0, 1600) : 0); } if (um && s.modo === 'amici') s.scade = ora + R.T.um.dubbio;
  };
  const svela = (s, acc, ora) => {
    const u = s.ult, v = { acc, chi: u.chi, c: u.c, vera: u.vera, fine: u.fine, perde: null, vince: null }, g = R.chi(s, u.chi); s.sv = v;
    if (acc) { v.perde = u.vera ? acc : u.chi; v.vince = u.vera ? u.chi : acc; const a = R.chi(s, acc); if (u.vera) { a.st.errori++; a.mem = 'scottato'; } else { a.st.prese++; } }
    else if (u.vera) { v.vince = u.chi; const l = altri(s, u.chi); if (l.length === 1) v.perde = l[0].id; } else v.perde = u.chi;
    if (!u.vera) for (const x of altri(s, u.chi)) x.mem = 'preso'; void g; vai(s, 'svela', ora, R.T.svela(u.c.length));
  };
  const passa = (s, ora) => { const g = R.chi(s, s.ult.chi); if (!s.ult.vera) g.st.passate++; for (const x of altri(s, g.id)) if (x.mem !== 'scottato' || !s.ult.vera) x.mem = 'liscia'; turno(s, dopo(s, g.id), ora); };
  const dente = (s, id, ora) => { s.t = id; const g = R.chi(s, id), a = s.sv && s.sv.vince; s.sceglie = id; if (s.modo === 'solo' && g.bot) s.sceglie = altri(s, id).find(x => !x.bot).id; void a; const k = R.chi(s, s.sceglie); vai(s, 'dente', ora, limite(s, k, 'dente')); if (!umano(k)) s.pensa[k.id] = ora + c1(...R.T.bot.dente); };
  const tocca = (s, k, ora) => {
    const g = R.chi(s, s.t), b = s.bocca; g.st.denti++; let r = 'salvo'; if (b.m.includes(k)) { r = 'morso'; g.dita--; g.st.morsi++; if (g.dita <= 0) { g.fuori = true; g.c = []; s.usciti = [...(s.usciti || []), g.id]; } } else if (k === b.oro) { r = 'oro'; g.dita = Math.min(3, g.dita + 1); }
    b.giu.push(k); s.es = { chi: g.id, k, r, m: r === 'morso' ? b.m.slice() : null }; vai(s, 'esito', ora, R.T[r]);
  };
  const avanti = (s, ora) => { const v = R.vivi(s); if (s.es.r === 'morso') R.nuovaBocca(s); if (v.length < 2) { const w = v[0]; if (w) w.vinte++; s.vinto = w ? w.id : null; vai(s, 'fine', ora, 0); return; } const g = R.chi(s, s.es.chi); s.t = g.fuori ? dopo(s, g.id) : g.id; mano(s, ora); };

  // ---------- come ragionano i mostri ----------
  R.scegliCarte = (s, g) => {
    const si = [], no = []; g.c.forEach((c, i) => (R.giusta(s, c) ? si : no).push(i)); const c = car(g), tutte = g.c.map((x, i) => i);
    if (!no.length && tutte.length <= 3) return tutte;                                          // tutte giuste: chiude la mano
    const f = R.caso(); if (no.length && (si.length < 2 || f < c.bugie)) return mescola(no).slice(0, Math.min(no.length, R.caso() < .52 ? 1 : R.caso() < .82 ? 2 : 3));
    if (!no.length) return si.slice(0, tutte.length - 3 || 1); return si.slice(0, Math.min(si.length - 1, R.caso() < .7 ? 1 : 2));
  };
  R.dubita = (s, g) => {
    const u = s.ult, c = car(g), mie = g.c.filter(x => R.giusta(s, x)).length, w = R.chi(s, u.chi); if (u.n > s.giuste - mie) return R.caso() < .35 + c.conta;
    let p = (g.u ? .72 : .13) + (u.n - 1) * .14; if (w.dette > s.giuste - mie) p += .30 * c.conta; if (w.c.length <= 1) p += .10; if (R.vivi(s).length > 2) p *= .62; return R.caso() < Math.min(.95, p);
  };

  // ---------- le mosse ----------
  R.mossa = (s, id, m, ora) => {
    const g = R.chi(s, id); if (!g || g.fuori || g.attende) return false;
    if (m.t === 'dai' && s.fase === 'gioca' && s.t === id) { const c = [...new Set(Array.isArray(m.c) ? m.c : [])].filter(i => Number.isInteger(i) && i >= 0 && i < g.c.length); if (!c.length || c.length > 3) return false; da(s, g, c, ora); return true; }
    if (s.fase === 'dubbio' && s.ult.chi !== id) { if (m.t === 'bugia') { svela(s, id, ora); return true; } if (m.t === 'credo' && !s.ok[id]) { s.ok[id] = 1; s.v++; if (altri(s, s.ult.chi).every(x => s.ok[x.id])) passa(s, ora); return true; } }
    if (m.t === 'manda' && s.fase === 'manda' && s.t === id && altri(s, id).some(x => x.id === m.x)) { s.sv.perde = m.x; dente(s, m.x, ora); return true; }
    if (m.t === 'dente' && s.fase === 'dente' && s.sceglie === id && Number.isInteger(m.k) && m.k >= 0 && m.k < s.bocca.n && !s.bocca.giu.includes(m.k)) { tocca(s, m.k, ora); return true; }
    if (m.t === 'salta' && s.modo === 'solo' && /^(voglia|svela|esito)$/.test(s.fase)) { s.scade = ora; return true; }
    return false;
  };
  const liberi = s => [...Array(s.bocca.n).keys()].filter(k => !s.bocca.giu.includes(k));
  const pensa = (s, g, ora) => {
    const f = s.forza || {}; if (s.fase === 'gioca') { const no = g.c.map((c, i) => i).filter(i => !R.giusta(s, g.c[i])); return da(s, g, f.mente && no.length ? no.slice(0, 2) : R.scegliCarte(s, g), ora); } if (s.fase === 'dubbio') { if (!f.crede && R.dubita(s, g)) return svela(s, g.id, ora); return R.mossa(s, g.id, { t: 'credo' }, ora); }
    if (s.fase === 'manda') { const l = altri(s, g.id); return R.mossa(s, g.id, { t: 'manda', x: R.scegli(l).id }, ora); } if (s.fase === 'dente') return tocca(s, R.scegli(liberi(s)), ora);
  };
  // il tempo che passa: lo fa scorrere solo il telefono che tiene il banco. Dice true se è cambiato qualcosa
  R.batti = (s, ora) => {
    let c = false; for (let giri = 0; giri < 40; giri++) {
      const e = Object.entries(s.pensa).sort((a, b) => a[1] - b[1])[0]; if (e && e[1] <= ora && (!s.scade || e[1] <= s.scade)) { delete s.pensa[e[0]]; const g = R.chi(s, e[0]); if (g && !g.fuori) pensa(s, g, Math.max(e[1], ora - 400)); c = true; continue; }
      if (!s.scade || s.scade > ora) break; const t = Math.max(s.scade, ora - 400); c = true;
      if (s.fase === 'voglia') turno(s, s.t, t); else if (s.fase === 'gioca') da(s, R.chi(s, s.t), R.scegliCarte(s, R.chi(s, s.t)), t); else if (s.fase === 'dubbio') passa(s, t);
      else if (s.fase === 'svela') { if (s.sv.perde) dente(s, s.sv.perde, t); else { s.t = s.sv.vince; const g = R.chi(s, s.t); vai(s, 'manda', t, limite(s, g, 'manda')); if (!umano(g)) s.pensa[g.id] = t + c1(...R.T.bot.manda); } }
      else if (s.fase === 'manda') pensa(s, R.chi(s, s.t), t); else if (s.fase === 'dente') tocca(s, R.scegli(liberi(s)), t); else if (s.fase === 'esito') avanti(s, t); else { s.scade = 0; break; }
    } return c;
  };
  // chi cade dalla linea: da quel momento gioca il computer al posto suo, finché non torna
  R.scollega = (s, id, ora) => { const g = R.chi(s, id); if (!g || !g.on) return; g.on = false; s.v++; if (s.fase === 'attesa') return; if (s.fase === 'gioca' && s.t === id || s.fase === 'manda' && s.t === id || s.fase === 'dente' && s.sceglie === id || s.fase === 'dubbio' && s.ult.chi !== id && !s.ok[id] && !g.fuori && !g.attende) s.pensa[id] = ora + 1500; };
  R.riprende = (s, id) => { const g = R.chi(s, id); if (!g || g.on) return; g.on = true; delete s.pensa[id]; s.v++; };
  R.sposta = (s, d) => { if (!d) return; s.da += d; if (s.scade) s.scade += d; for (const k in s.pensa) s.pensa[k] += d; if (s.inizio) s.inizio += d; };
  // una sfida da soli: tu contro un mostro
  R.sfida = (cre, dita, op = {}) => { const s = R.nuovo('solo', 'solo'); s.nov = op.nov || {}; s.denti = op.denti || 4; s.stretta = op.stretta || 0; s.furbi = op.furbi || 0; s.finte = op.finte || 0; const io = R.entra(s, 'io', 'Tu', 'nessuno'); io.cre = 'io'; const m = R.entra(s, 'lui', R.CRE[cre].n, cre, true); m.cre = cre; io.dita = dita; m.dita = op.vite || 1; for (const g of s.gioc) g.attende = false; s.usciti = []; return s; };
  R.via = (s, ora, chi) => { R.nuovaBocca(s); s.inizio = ora; s.t = chi || 'io'; mano(s, ora); };
  R.classifica = s => { const u = s.usciti || []; return [...s.gioc].filter(g => !g.attende).sort((a, b) => (a.fuori ? u.indexOf(a.id) : 99) < (b.fuori ? u.indexOf(b.id) : 99) ? 1 : -1); };
})(typeof window !== 'undefined' ? window.R = {} : module.exports);
