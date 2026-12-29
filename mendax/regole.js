/* Mendax, le regole.
   Qui non c'è grafica e non c'è rete: c'è solo lo stato della partita (S) e il modo in cui cambia.
   Il telefono che "tiene il banco" chiama R.mossa quando qualcuno fa qualcosa
   e R.passo cinque volte al secondo, per far scorrere il tempo e far giocare le creature. */
(function (R) {
  'use strict';

  // ---------- caso ----------
  R.caso = () => { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0] / 4294967296; };
  const rnd = () => R.caso();
  const intero = n => Math.floor(rnd() * n);
  const scegli = l => l[intero(l.length)];
  const mescola = l => { for (let i = l.length - 1; i > 0; i--) { const j = intero(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  R.scegli = scegli; R.mescola = mescola; R.intero = intero;

  // ---------- cosa può volere la Bocca ----------
  // ok(c) dice se una carta va bene. Le carte hanno un numero da 1 a 10: 1-3 verdi, 4-6 viola, 7-10 rosse.
  R.FAME = {
    rosse:   { n: 'Rosse',   una: 'rossa',   tante: 'rosse',   come: 'dal 7 al 10',      col: 'rosso', ok: c => c.v >= 7 },
    viola:   { n: 'Viola',   una: 'viola',   tante: 'viola',   come: 'dal 4 al 6',       col: 'viola', ok: c => c.v >= 4 && c.v <= 6 },
    verdi:   { n: 'Verdi',   una: 'verde',   tante: 'verdi',   come: 'dall’1 al 3',      col: 'verde', ok: c => c.v <= 3 },
    pari:    { n: 'Pari',    una: 'pari',    tante: 'pari',    come: '2, 4, 6, 8, 10',   col: 'oro',   ok: c => c.v % 2 === 0 },
    dispari: { n: 'Dispari', una: 'dispari', tante: 'dispari', come: '1, 3, 5, 7, 9',    col: 'oro',   ok: c => c.v % 2 === 1 },
    alte:    { n: 'Alte',    una: 'alta',    tante: 'alte',    come: 'dal 6 al 10',      col: 'oro',   ok: c => c.v >= 6 },
    basse:   { n: 'Basse',   una: 'bassa',   tante: 'basse',   come: 'dall’1 al 5',      col: 'oro',   ok: c => c.v <= 5 },
  };
  R.NUM = ['zero', 'una', 'due', 'tre'];
  R.Num = ['Zero', 'Una', 'Due', 'Tre'];
  R.dice = (k, n) => `${R.Num[n]} ${n === 1 ? R.FAME[k].una : R.FAME[k].tante}`;      // «Due rosse»
  R.buona = (S, c) => !!S.fame && R.FAME[S.fame].ok(c);

  // ---------- i capricci: una regola in più, solo per quella mano ----------
  R.CAPRICCI = {
    golosa:     { n: 'Golosa',     t: 'Si giocano almeno due carte per volta.' },
    dieta:      { n: 'A dieta',    t: 'Si gioca una carta sola per volta.' },
    cattiva:    { n: 'Cattiva',    t: 'Chi ha torto preme un dente in più.' },
    buio:       { n: 'Al buio',    t: 'Candele spente: niente facce e niente conti.' },
    fretta:     { n: 'Di fretta',  t: 'Otto secondi per decidere, poi gioca lei per te.' },
    sospettosa: { n: 'Sospettosa', t: 'Una carta di ognuno è scoperta per tutti.' },
    generosa:   { n: 'Generosa',   t: 'Ricevete tutti un oggetto.' },
  };

  // ---------- gli oggetti ----------
  // q = quando si usa: t nel tuo turno, a quando puoi accusare, d quando hai la mano nella Bocca, s da solo
  // su = va scelto un avversario
  R.OGG = {
    spioncino:   { n: 'Spioncino',        t: 'Guardi di nascosto una delle carte appena giocate.', q: 'a', ic: 'spioncino' },
    lingua:      { n: 'Lingua lunga',     t: 'Un avversario ti confessa quante carte giuste ha in mano.', q: 'ta', su: 1, ic: 'lingua' },
    pupazzo:     { n: 'Pupazzo a molla',  t: 'Spaventi un avversario: gli cade una carta e la vedono tutti.', q: 'ta', su: 1, ic: 'pupazzo' },
    manette:     { n: 'Manette',          t: 'Un avversario non può accusare fino a fine mano.', q: 'ta', su: 1, ic: 'manette' },
    ruota:       { n: 'Ruota',            t: 'La Bocca cambia gusto: adesso vuole altre carte.', q: 't', ic: 'ruota' },
    fumo:        { n: 'Fumo',             t: 'La tua prossima giocata non si può accusare. Non vale se finisci le carte.', q: 't', ic: 'fumo' },
    dado:        { n: 'Dado',             t: 'Cambi tutte le carte che hai in mano.', q: 't', ic: 'dado' },
    martelletto: { n: 'Martelletto',      t: 'Rompi un dente sicuro: per chi mette la mano dopo è più pericoloso.', q: 'ta', ic: 'martelletto' },
    dente:       { n: 'Dente d’oro',      t: 'Quando hai la mano nella Bocca, ti mostra due denti sicuri.', q: 'd', ic: 'dente' },
    salvagente:  { n: 'Salvagente',       t: 'Quando hai la mano nella Bocca, premi un dente in meno.', q: 'd', ic: 'salvagente' },
    boomerang:   { n: 'Boomerang',        t: 'Quando hai la mano nella Bocca, uno dei tuoi denti lo preme un avversario.', q: 'd', su: 1, ic: 'boomerang' },
    guanto:      { n: 'Guanto',           t: 'Se la Bocca ti morde perdi il guanto e non il dito. Si usa da solo.', q: 's', ic: 'guanto' },
  };
  R.COMUNI = Object.keys(R.OGG).filter(k => k !== 'guanto');
  R.MAXOGG = 4;

  // ---------- le creature ----------
  // testa: quanto ragiona · coraggio: quanto mente anche se non serve · sospetto: quanto accusa
  // tic: ogni quanto il tic esce quando mente · finto: ogni quanto esce quando dice il vero
  R.CRE = {
    rospo:     { n: 'Rospo',     testa: .25, coraggio: .10, sospetto: -.04, tic: .85, finto: .08, spia: 'Quando mente gli si gonfia la gola.' },
    falena:    { n: 'Falena',    testa: .3, coraggio: .42, sospetto: .02,  tic: .80, finto: .10, spia: 'Quando mente le tremano le antenne.' },
    becco:     { n: 'Becco',     testa: .55, coraggio: .34, sospetto: .06,  tic: .70, finto: .14, spia: 'Quando mente resta a becco aperto.' },
    cerone:    { n: 'Cerone',    testa: .45, coraggio: .58, sospetto: -.02, tic: .72, finto: .14, spia: 'Quando mente gli si spengono gli occhi.' },
    vedova:    { n: 'Vedova',    testa: .7, coraggio: .24, sospetto: .04,  tic: .66, finto: .16, spia: 'Quando mente chiude gli occhi.' },
    lanterna:  { n: 'Lanterna',  testa: .7, coraggio: .46, sospetto: .05,  tic: .62, finto: .18, spia: 'Quando mente la sua luce traballa.' },
    palombaro: { n: 'Palombaro', testa: .85, coraggio: .20, sospetto: .00,  tic: .60, finto: .18, spia: 'Quando mente gli si appanna il vetro.' },
    caprone:   { n: 'Caprone',   testa: .95, coraggio: .36, sospetto: .06,  tic: .58, finto: .20, spia: 'Quando mente gli si accendono gli occhi.' },
    mendax:    { n: 'Mendax',    testa: .9, coraggio: .40, sospetto: .03,  tic: .60, finto: .16, spia: 'Quando mente gli trema un occhio.' },
  };
  R.FACCE = ['rospo', 'falena', 'becco', 'cerone', 'vedova', 'lanterna', 'palombaro', 'caprone'];

  // ---------- la notte da solo: tre tavoli e il duello ----------
  R.TAVOLI = [
    { n: 'La panca',   chi: ['rospo', 'falena'],                  denti: 5, dita: 1, ogg: 0, fami: ['rosse', 'viola', 'verdi'], capricci: 0 },
    { n: 'Il salotto', chi: ['becco', 'cerone', 'vedova'],        denti: 5, dita: 1, ogg: 1, fami: ['rosse', 'viola', 'verdi', 'pari', 'dispari'], capricci: .45 },
    { n: 'La cripta',  chi: ['lanterna', 'palombaro', 'caprone'], denti: 5, dita: 1, ogg: 2, fami: Object.keys(R.FAME), capricci: .65 },
    { n: 'Mendax',     chi: ['mendax'],                           denti: 4, dita: 3, ogg: 0, fami: Object.keys(R.FAME), capricci: 0, duello: true },
  ];
  // ogni vittoria sblocca una notte più dura
  R.NOTTI = [
    { t: 'La prima notte.' },
    { t: 'Le creature nascondono meglio i loro tic.', tic: .85, finto: 1.35 },
    { t: 'In più, ragionano di più e accusano prima.', tic: .85, finto: 1.35, testa: .15 },
    { t: 'In più, la Bocca ha un dente in meno.', tic: .8, finto: 1.5, testa: .15, denti: -1 },
    { t: 'In più, cominci con due dita.', tic: .75, finto: 1.6, testa: .2, denti: -1, dita: -1 },
  ];

  // ---------- tempi, in millesimi di secondo ----------
  R.T = {
    fame: 2900, prima: 4200, sblocco: 2300, turno: 25000, fretta: 8000,
    accusa: 1500, carta: 850, scopri: 2350, entra: 950, scegli: 12000, clic: 1050, morso: 3900, trovato: 3000,
    sazia: 2600, fine: 550,
  };

  // ---------- stato ----------
  R.MAXG = 8;
  R.nuovo = (id, modo) => ({
    id, ep: 1, v: 1, modo, host: null, fase: 'attesa', t0: 0, scade: 0, gioc: [], giro: 0, tavolo: 0, notte: 0,
    ditaIniziali: 2, capricci: true, lanci: true, nev: 0, ev: [], q: 0, denti: 8, fami: Object.keys(R.FAME),
  });
  const vivi = S => S.gioc.filter(g => !g.fuori && !g.attende);
  const chi = (S, id) => S.gioc.find(g => g.id === id);
  R.vivi = vivi; R.chi = chi;
  R.umano = g => !g.bot && g.on;
  const auto = g => g.bot || !g.on;                    // gioca il computer: creature e chi si è scollegato
  const conta = (g, k, n = 1) => { g.st[k] = (g.st[k] || 0) + n; };
  R.conta = conta;
  const evento = (S, t, x = {}) => { S.ev = [...S.ev, { n: ++S.nev, t, ...x }].slice(-14); };
  R.evento = evento;
  const fase = (S, f, ora, ms = 0) => { S.fase = f; S.t0 = ora; S.scade = ms ? ora + ms : 0; };

  R.entra = (S, id, nome, cre, bot = false) => {
    let g = chi(S, id);
    if (g) { g.nome = nome || g.nome; g.on = true; return g; }
    if (S.gioc.length >= R.MAXG) return null;
    const libere = R.FACCE.filter(f => !S.gioc.some(x => x.cre === f));
    if (!libere.includes(cre)) cre = R.CRE[cre] && bot && cre === 'mendax' ? cre : scegli(libere);
    g = { id, nome, cre, bot, on: true, dita: 0, max: 0, mano: [], ogg: [], fuori: false, attende: S.fase !== 'attesa', st: {}, fama: [1, 3], vista: [], furbo: 0 };
    S.gioc.push(g);
    return g;
  };

  // giocatore vivo dopo id, nel giro del tavolo
  const dopo = (S, id) => {
    const l = S.gioc, i = l.findIndex(g => g.id === id);
    for (let k = 1; k <= l.length; k++) { const g = l[(i + k) % l.length]; if (!g.fuori && !g.attende) return g; }
    return null;
  };
  R.dopo = dopo;

  // ---------- comincia una partita tra amici ----------
  R.comincia = (S, ora) => {
    S.giro = 0; S.tavolo = 0; S.fami = Object.keys(R.FAME); S.ordine = []; S.vince = null;
    for (const g of S.gioc) Object.assign(g, { dita: S.ditaIniziali, max: S.ditaIniziali, fuori: false, attende: false, ogg: [], st: {}, fama: [1, 3], mano: [], furbo: 0, colpo: null });
    for (const g of S.gioc) for (let i = 0; i < 2; i++) regala(S, g);
    S.denti = S.gioc.length > 5 ? 7 : 8; S.minDenti = 5; S.duello = false;
    S.primo = scegli(S.gioc).id;
    nuovaBocca(S, S.denti);
    giro(S, ora);
  };

  // ---------- comincia un tavolo della notte da solo ----------
  R.tavolo = (S, n, ora) => {
    const t = R.TAVOLI[n], N = R.NOTTI[S.notte] || R.NOTTI[0], io = S.gioc.find(g => !g.bot);
    S.tavolo = n; S.duello = !!t.duello; S.fami = t.fami; S.quantoCapricci = t.capricci; S.giro = 0; S.ordine = []; S.vince = null;
    S.gioc = [io];
    for (const k of t.chi) {
      const c = R.CRE[k];
      S.gioc.push({ id: k, nome: c.n, cre: k, bot: true, on: true, dita: t.dita, max: t.dita, mano: [], ogg: mescola([...R.COMUNI]).slice(0, t.ogg), fuori: false, attende: false, st: {}, fama: [1, 3], vista: [], furbo: 0 });
    }
    Object.assign(io, { mano: [], fuori: false, attende: false, vista: [], furbo: io.furbo || 0 });
    S.minDenti = S.duello ? 3 : 4; S.denti = Math.max(S.minDenti, t.denti + (N.denti || 0));
    S.primo = S.duello ? io.id : scegli(S.gioc).id;
    nuovaBocca(S, S.denti);
    giro(S, ora);
  };

  const regala = (S, g, raro = .07) => {
    if (g.ogg.length >= R.MAXOGG) return null;
    const l = R.COMUNI.filter(k => !g.ogg.includes(k)), k = rnd() < raro && !g.ogg.includes('guanto') ? 'guanto' : scegli(l);
    g.ogg.push(k);
    return k;
  };
  R.regala = regala;

  // ---------- la Bocca: n denti, uno è marcio ----------
  const nuovaBocca = (S, n) => {
    S.bocca = { n, marcio: intero(n), premuti: [], k: ((S.bocca || {}).k || 0) + 1 };
    if (S.note) for (const id in S.note) S.note[id] = S.note[id].filter(x => x.t !== 'denti');
  };
  const liberi = S => { const l = []; for (let i = 0; i < S.bocca.n; i++) if (!S.bocca.premuti.includes(i)) l.push(i); return l; };
  R.liberi = liberi;

  // ---------- una mano nuova ----------
  R.CARTE = 5; R.GIUSTE = .45;
  // quante carte ci sono in tutto: in pochi ne restano cinque coperte da parte, così non si può sapere tutto
  R.totale = n => R.CARTE * (n < 4 ? n + 1 : n);
  const mazzoPer = (fame, tot, buone) => {
    const ok = R.FAME[fame].ok, si = [], no = [];
    for (let k = 0; k < 2; k++) for (let s = 0; s < 4; s++) for (let v = 1; v <= 10; v++) (ok({ v, s }) ? si : no).push({ v, s, k });
    // prima le 40 carte del mazzo vero, i doppioni solo se servono
    const prendi = (l, n) => { const a = mescola(l.filter(c => !c.k)), b = mescola(l.filter(c => c.k)); return [...a, ...b].slice(0, n); };
    return mescola([...prendi(si, buone), ...prendi(no, tot - buone)]);
  };
  // da quando la Bocca ha fame di una certa cosa: con quante carte e quante giuste è partito ognuno
  const riparti = S => { S.dich = 0; S.storia = []; for (const g of vivi(S)) { g.h0 = g.mano.length; g.b0 = g.mano.filter(c => R.buona(S, c)).length; g.dich = 0; } };
  const giro = (S, ora) => {
    const l = vivi(S);
    S.giro++;
    S.ultima = null; S.acc = null; S.pena = null; S.coda = []; S.piani = []; S.note = {}; S.suss = null; S.esito = null; S.gola = 0; S.dettoFalso = false;
    for (const g of l) Object.assign(g, { muto: false, fumo: false, vista: [], credo: 0 });
    const fami = S.fami.filter(f => f !== S.fame);
    S.fame = S.giro === 1 && S.fami.includes('rosse') && S.fame !== 'rosse' ? 'rosse' : scegli(fami);
    // capriccio: mai nella prima mano
    S.capriccio = null;
    const quanto = S.modo === 'solo' ? S.quantoCapricci : S.capricci ? .5 : 0;
    if (S.giro > 1 && rnd() < quanto) S.capriccio = scegli(Object.keys(R.CAPRICCI).filter(k => k !== S.ultimoCapriccio));
    if (S.capriccio) S.ultimoCapriccio = S.capriccio;
    // carte
    const tot = R.totale(l.length), base = Math.round(tot * R.GIUSTE);
    S.tot = tot; S.buone = Math.max(2, base + scegli([-1, 0, 0, 1])); S.detto = S.buone;
    const m = mazzoPer(S.fame, tot, S.buone);
    let i = 0;
    for (const g of l) { g.mano = m.slice(i, i + R.CARTE).map((c, j) => ({ ...c, i: i + j })).sort((a, b) => a.v - b.v || a.s - b.s); i += R.CARTE; }
    S.resto = m.slice(i);
    riparti(S);
    if (S.capriccio === 'sospettosa') for (const g of l) g.vista = [scegli(g.mano).i];
    if (S.capriccio === 'generosa') for (const g of l) { const k = regala(S, g, .03); if (k) evento(S, 'regalo', { a: g.id, k }); }
    // nel duello la Bocca può mentire anche sul numero
    if (S.duello) {
      S.dettoFalso = rnd() < .42;
      if (S.dettoFalso) { const b = chi(S, 'mendax').b0; S.detto = scegli([-2, 2, 2, 3].map(d => S.buone + d).filter(x => x >= Math.max(2, b) && x <= tot - 3 && x !== S.buone)) || S.buone + 2; }
      S.ticDetto = rnd() < (S.dettoFalso ? .62 : .15) * (S.dettoFalso ? tara(S).tic : tara(S).finto);
    }
    const p = chi(S, S.primo);
    S.turno = p && !p.fuori && !p.attende ? p.id : (dopo(S, S.primo) || l[0]).id;
    S.sblocco = 0;
    evento(S, 'giro', { giro: S.giro });
    fase(S, 'fame', ora, S.giro === 1 ? R.T.prima : R.T.fame + (S.capriccio ? 1500 : 0) + (S.duello ? 900 : 0));
  };
  R.giro = giro;
  const tara = S => { const N = S.modo === 'solo' ? R.NOTTI[S.notte] || {} : {}; return { tic: N.tic || 1, finto: N.finto || 1, testa: N.testa || 0 }; };

  // ---------- la Bocca premia chi mente bene: ogni tre carte false passate lisce, un oggetto ----------
  R.FURBO = 3;
  const passaLiscia = S => {
    const u = S.ultima;
    if (!u || u.vero) return;
    const g = chi(S, u.da), n = u.carte.filter(c => !u.ok.includes(c.i)).length;
    conta(g, 'passate', n);
    g.furbo += n; g.colpo = { q: u.q, n };
    if (g.furbo >= R.FURBO) { g.furbo -= R.FURBO; const k = regala(S, g, .05); evento(S, 'furbo', { a: g.id, k }); }
  };

  // ---------- turno ----------
  const limiti = S => ({ min: S.capriccio === 'golosa' ? 2 : 1, max: S.capriccio === 'dieta' ? 1 : 3 });
  R.limiti = (S, g) => { const l = limiti(S), h = g.mano.length; return { min: Math.min(l.min, h), max: Math.min(l.max, h) }; };
  const aTe = (S, id, ora) => {                        // tocca a id
    S.turno = id;
    const g = chi(S, id), lento = S.modo === 'amici' || S.capriccio === 'fretta';
    fase(S, 'turno', ora, auto(g) || !lento ? 0 : S.capriccio === 'fretta' ? R.T.fretta : R.T.turno);
    const blocco = S.modo === 'solo' ? 1300 : R.T.sblocco;
    S.sblocco = S.ultima ? ora + blocco : ora;
    if (S.scade && S.ultima) S.scade += blocco;
    pianifica(S, ora);
  };

  const puoAccusare = (S, g) => S.fase === 'turno' && !!S.ultima && S.ultima.da !== g.id && !S.ultima.fumo && !g.fuori && !g.attende && !g.muto;
  R.puoAccusare = puoAccusare;
  // nel duello si può accusare anche il numero che la Bocca ha detto
  R.puoDubitare = (S, g) => S.duello && !g.bot && S.fase === 'turno' && !S.ultima && S.turno === g.id && !S.dubbio;

  const gioca = (S, g, carte, ora, tic = false) => {
    const lim = R.limiti(S, g), l = g.mano.filter(c => carte.includes(c.i));
    if (l.length !== carte.length || l.length < lim.min || l.length > lim.max) return false;
    g.mano = g.mano.filter(c => !carte.includes(c.i));
    if (S.ultima) { S.gola += S.ultima.n; passaLiscia(S); }
    const vero = l.every(c => R.buona(S, c)), finito = !g.mano.length;
    S.dich += l.length; g.dich += l.length; S.storia.push({ da: g.id, n: l.length }); S.suss = null; S.dubbio = true;
    S.ultima = { q: ++S.q, da: g.id, n: l.length, carte: l, ok: l.filter(c => R.buona(S, c)).map(c => c.i), vero, tic, fumo: g.fumo && !finito, finito, ora };
    g.fumo = false; g.vista = g.vista.filter(i => g.mano.some(c => c.i === i));
    conta(g, vero ? 'veri' : 'falsi');
    for (const x of S.gioc) x.credo = 0;
    evento(S, 'gioca', { da: g.id, n: l.length, tic });
    aTe(S, dopo(S, g.id).id, ora);
    return true;
  };
  R.gioca = gioca;

  const accusa = (S, g, ora) => {
    const u = S.ultima;
    S.acc = { da: g.id, su: u.da, n: u.n, vero: u.vero };
    evento(S, 'accusa', { da: g.id, su: u.da });
    fase(S, 'accusa', ora, R.T.accusa);
  };
  const dubita = (S, g, ora) => {
    S.acc = { da: g.id, su: 'mendax', n: 1, vero: !S.dettoFalso, detto: true };
    evento(S, 'accusa', { da: g.id, su: 'mendax' });
    fase(S, 'accusa', ora, R.T.accusa);
  };

  // ---------- la mano nella Bocca ----------
  const punisci = (S, id, n, motivo, da) => { S.coda.push({ id, n, tot: n, motivo, da: da || null }); };
  const prossimaPena = (S, ora) => {
    while (S.coda.length) {
      const p = S.coda.shift(), g = chi(S, p.id);
      if (!g || g.fuori) continue;
      S.pena = { ...p, stato: 'entra', dente: null, k: ((S.pena || {}).k || 0) + 1 };
      // contro Mendax i denti li premi tu: se trovi quello marcio fa male a lui
      S.pena.mano = g.cre === 'mendax' ? S.gioc.find(x => !x.bot).id : g.id;
      return fase(S, 'bocca', ora, R.T.entra);
    }
    S.pena = null;
    fase(S, 'finemano', ora, R.T.fine);
  };
  const premi = (S, x, ora) => {
    const p = S.pena, g = chi(S, p.id), morso = x === S.bocca.marcio;
    p.dente = x; p.stato = 'esito'; p.morso = morso; p.guanto = false;
    conta(chi(S, p.mano), 'denti');
    if (!morso) { S.bocca.premuti.push(x); p.n--; evento(S, 'clic', { a: p.id, x }); return fase(S, 'bocca', ora, R.T.clic); }
    if (g.ogg.includes('guanto')) { g.ogg.splice(g.ogg.indexOf('guanto'), 1); p.guanto = true; } else { g.dita--; conta(g, 'morsi'); }
    evento(S, 'morso', { a: p.id, x, guanto: p.guanto });
    fase(S, 'bocca', ora, g.cre === 'mendax' ? R.T.trovato : R.T.morso);
  };
  const dopoDente = (S, ora) => {
    const p = S.pena, g = chi(S, p.id);
    if (!p.morso) {
      if (p.n > 0) { p.stato = 'scegli'; p.dente = null; fase(S, 'bocca', ora, attesaDente(S)); return pianificaDente(S, ora); }
      return prossimaPena(S, ora);
    }
    // ha morso: quel dente cade, la Bocca si rimette a posto con un dente in meno
    nuovaBocca(S, Math.max(S.minDenti, S.bocca.n - 1));
    if (g.dita <= 0) { g.fuori = true; g.mano = []; S.ordine.push(g.id); evento(S, 'fuori', { a: g.id }); }
    else if (g.cre !== 'mendax' && !p.guanto) { const k = regala(S, g, .04); if (k) evento(S, 'regalo', { a: g.id, k, morso: true }); }
    if (finita(S, ora)) return;
    prossimaPena(S, ora);
  };
  const attesaDente = S => S.modo === 'amici' && !auto(chi(S, S.pena.mano)) ? R.T.scegli : 0;

  const finita = (S, ora) => {
    const l = vivi(S), io = S.modo === 'solo' && S.gioc.find(g => !g.bot);
    const soli = S.modo === 'amici' && S.gioc.some(g => !g.bot) && !l.some(g => !g.bot);      // sono rimaste solo creature: inutile farle guardare a tutti
    if (l.length > 1 && !(io && io.fuori) && !soli) return false;
    S.vince = io ? (io.fuori ? 'bocca' : io.id) : (R.classifica(S)[0] || {}).id;
    if (!io && chi(S, S.vince)) chi(S, S.vince).vinte = (chi(S, S.vince).vinte || 0) + 1;
    S.pena = null;
    evento(S, 'fine', { a: S.vince });
    fase(S, 'fine', ora, 0);
    return true;
  };

  // ---------- il tempo che passa ----------
  R.passo = (S, ora) => {
    const v = S.nev, f = S.fase, t = S.t0;
    if (/^(attesa|fine|premio)$/.test(S.fase)) return false;
    if (S.fase === 'turno' || (S.fase === 'bocca' && S.pena.stato === 'scegli')) {
      const p = S.piani.filter(x => ora >= x.ora).sort((a, b) => a.ora - b.ora)[0];
      if (p) { S.piani = S.piani.filter(x => x !== p); esegui(S, p, ora); return true; }
    }
    if (S.scade && ora >= S.scade) scaduto(S, ora);
    return S.nev !== v || S.fase !== f || S.t0 !== t;
  };
  const scaduto = (S, ora) => {
    if (S.fase === 'fame') return aTe(S, S.turno, ora);
    if (S.fase === 'turno') { const g = chi(S, S.turno); evento(S, 'lento', { a: g.id }); return giocaDaSolo(S, g, ora, true); }
    if (S.fase === 'accusa') return fase(S, 'scopri', ora, R.T.scopri + S.acc.n * R.T.carta);
    if (S.fase === 'scopri') {
      const a = S.acc, A = chi(S, a.da), B = chi(S, a.su), perde = a.vero ? A : B, n = a.n + (S.capriccio === 'cattiva' ? 1 : 0);
      if (!a.detto) { B.fama[1]++; if (!a.vero) B.fama[0]++; }
      if (a.vero) conta(A, 'torti'); else { conta(A, 'prese'); conta(B, 'scoperto'); B.furbo = 0; }
      S.esito = { perde: perde.id, vero: a.vero };
      S.primo = perde.id;
      punisci(S, perde.id, n, a.vero ? 'torto' : 'bugia', a.vero ? a.su : a.da);
      return prossimaPena(S, ora);
    }
    if (S.fase === 'sazia') {
      const v = S.esito.vince, l = [];
      for (let g = dopo(S, v); g && g.id !== v; g = dopo(S, g.id)) l.push(g.id);
      S.primo = (dopo(S, v) || {}).id;
      for (const id of l) punisci(S, id, 1, 'sazia', v);
      return prossimaPena(S, ora);
    }
    if (S.fase === 'bocca') {
      if (S.pena.stato === 'entra') { S.pena.stato = 'scegli'; fase(S, 'bocca', ora, attesaDente(S)); return pianificaDente(S, ora); }
      if (S.pena.stato === 'scegli') return premi(S, scegliDente(S, S.pena.mano), ora);
      return dopoDente(S, ora);
    }
    if (S.fase === 'finemano') return giro(S, ora);
  };
  // chi ha finito le carte e nessuno l'ha accusato vince la mano
  const sazia = (S, ora) => {
    const g = chi(S, S.ultima.da);
    S.esito = { vince: g.id }; conta(g, 'sazia');
    passaLiscia(S);
    evento(S, 'sazia', { a: g.id });
    fase(S, 'sazia', ora, R.T.sazia);
  };

  // ---------- le mosse che arrivano dagli schermi ----------
  R.mossa = (S, id, m, ora) => {
    if (!Array.isArray(S.piani)) S.piani = [];
    const g = chi(S, id);
    if (!g || !m) return false;
    const mio = S.fase === 'turno' && S.turno === id && !g.fuori;
    if (m.t === 'gioca') return mio && ora >= S.sblocco && !(S.ultima && S.ultima.finito) && Array.isArray(m.c) && gioca(S, g, m.c, ora);
    if (m.t === 'accusa') { if (!puoAccusare(S, g) || m.q !== S.ultima.q) return false; accusa(S, g, ora); return true; }
    if (m.t === 'dubita') { if (!R.puoDubitare(S, g)) return false; dubita(S, g, ora); return true; }
    if (m.t === 'credo') return credo(S, g, m, ora);
    if (m.t === 'dente') {
      if (S.fase !== 'bocca' || S.pena.stato !== 'scegli' || S.pena.mano !== id || !liberi(S).includes(m.x)) return false;
      premi(S, m.x, ora); return true;
    }
    if (m.t === 'ogg') return R.usa(S, g, m, ora);
    if (m.t === 'sussurro') {
      if (!g.fuori || S.fase !== 'turno' || !S.ultima || (g.suss || 0) >= S.ultima.q || !/^(mente|vero)$/.test(m.x)) return false;
      g.suss = S.ultima.q; S.suss = [...(S.suss || []), { da: id, x: m.x }];
      if ((m.x === 'vero') !== S.ultima.vero) conta(g, 'fintisuss');
      evento(S, 'sussurro', { da: id, x: m.x }); return true;
    }
    return false;
  };
  // «ci credo»: se nessuno ha dubbi si va avanti subito
  const credo = (S, g, m, ora) => {
    if (S.fase !== 'turno' || !S.ultima || m.q !== S.ultima.q || S.ultima.da === g.id || g.fuori || g.attende) return false;
    g.credo = S.ultima.q;
    const fin = S.ultima.finito, altri = vivi(S).filter(x => x.id !== S.ultima.da && (fin || x.id !== S.turno) && !auto(x));
    if (!altri.every(x => x.credo === S.ultima.q)) return true;
    if (fin) { S.piani = S.piani.filter(p => p.t !== 'sazia'); S.piani.push({ id: S.ultima.da, t: 'sazia', ora: Math.max(ora + 500, S.ultima.ora + 1600) }); return true; }
    S.sblocco = Math.min(S.sblocco, ora);
    for (const p of S.piani) if (p.t === 'gioca' || p.t === 'spia') p.ora = Math.min(p.ora, Math.max(ora + 350, S.ultima.ora + 1500));
    return true;
  };

  // ---------- usare un oggetto ----------
  R.puoUsare = (S, g, k) => {
    const o = R.OGG[k];
    if (!o || !g.ogg.includes(k) || g.fuori || g.attende) return false;
    if (o.q === 's') return false;
    if (o.q === 'd') return S.fase === 'bocca' && S.pena.stato === 'scegli' && S.pena.mano === g.id && (k === 'dente' ? !(S.note[g.id] || []).some(x => x.t === 'denti') : S.pena.id === g.id);
    if (S.fase !== 'turno') return false;
    if (k === 'spioncino') return !!S.ultima && S.ultima.da !== g.id && !(S.note[g.id] || []).some(x => x.t === 'spia' && x.q === S.ultima.q);
    const mio = S.turno === g.id && !(S.ultima && S.ultima.finito);
    if (k === 'ruota' || k === 'dado') return mio;
    if (k === 'fumo') return mio && !g.fumo;
    if (k === 'martelletto') return liberi(S).length > 2;
    return true;
  };
  R.bersagli = (S, g, k) => vivi(S).filter(x => x !== g && (k !== 'manette' || !x.muto) && (k !== 'pupazzo' || x.mano.some(c => !x.vista.includes(c.i))));
  const nota = (S, id, x) => { S.note[id] = [...(S.note[id] || []), x]; };
  R.usa = (S, g, m, ora) => {
    const k = m.k, o = R.OGG[k];
    if (!R.puoUsare(S, g, k)) return false;
    const su = o.su ? chi(S, m.su) : null;
    if (o.su && (!su || !R.bersagli(S, g, k).includes(su))) return false;
    g.ogg.splice(g.ogg.indexOf(k), 1); conta(g, 'ogg');
    const x = { da: g.id, su: su ? su.id : null, k };
    if (k === 'spioncino') { const c = scegli(S.ultima.carte); nota(S, g.id, { t: 'spia', q: S.ultima.q, c, ok: R.buona(S, c) }); }
    if (k === 'lingua') nota(S, g.id, { t: 'lingua', su: su.id, h: su.mano.length, n: su.mano.filter(c => R.buona(S, c)).length });
    if (k === 'pupazzo') { const c = scegli(su.mano.filter(c => !su.vista.includes(c.i))); su.vista.push(c.i); x.c = c; }
    if (k === 'manette') su.muto = true;
    if (k === 'fumo') g.fumo = true;
    if (k === 'ruota') {
      passaLiscia(S); if (S.ultima) S.gola += S.ultima.n;
      S.fame = scegli(S.fami.filter(f => f !== S.fame)); S.ultima = null; S.suss = null;
      S.buone = S.detto = [...vivi(S).flatMap(y => y.mano), ...S.resto].filter(c => R.buona(S, c)).length;
      S.tot = vivi(S).reduce((a, y) => a + y.mano.length, 0) + S.resto.length;
      riparti(S);
      for (const id in S.note) S.note[id] = S.note[id].filter(n => n.t !== 'lingua');
      x.fame = S.fame; S.dettoFalso = false; S.dubbio = true;
    }
    if (k === 'dado') {
      const n = g.mano.length, ok = R.FAME[S.fame].ok, base = Date.now() % 1e6 * 100, m2 = [];
      for (let i = 0; i < n; i++) { const buona = rnd() < .42, l = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(v => ok({ v }) === buona); m2.push({ v: scegli(l), s: intero(4), k: 0, i: base + i }); }
      const prima = g.mano.filter(c => R.buona(S, c)).length, ora2 = m2.filter(c => ok(c)).length;
      g.mano = m2.sort((a, b) => a.v - b.v); g.vista = []; S.buone += ora2 - prima; S.detto += ora2 - prima; g.b0 = Math.max(0, g.b0 + ora2 - prima);
      for (const id in S.note) S.note[id] = S.note[id].filter(y => !(y.t === 'lingua' && y.su === g.id));
    }
    if (k === 'martelletto') { const l = liberi(S).filter(i => i !== S.bocca.marcio); x.x = scegli(l); S.bocca.premuti.push(x.x); }
    if (k === 'dente') nota(S, g.id, { t: 'denti', l: mescola(liberi(S).filter(i => i !== S.bocca.marcio)).slice(0, 2) });
    if (k === 'salvagente') S.pena.n--;
    if (k === 'boomerang') { S.pena.n--; S.coda.unshift({ id: su.id, n: 1, tot: 1, motivo: 'boomerang', da: g.id }); }
    evento(S, 'ogg', x);
    if (S.fase === 'bocca' && S.pena.n <= 0) { S.pena.stato = 'esito'; S.pena.morso = false; S.pena.dente = null; fase(S, 'bocca', ora, 900); }
    else if (S.fase === 'turno' && k !== 'spioncino' && k !== 'lingua') { if (k === 'ruota') { S.sblocco = ora; } ripensa(S, ora, k); }
    return true;
  };

  // =====================================================================
  //  LE CREATURE: come ragionano
  // =====================================================================
  // probabilità di avere almeno k carte giuste pescandone n da un mucchio di T con B giuste
  const comb = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
  R.almeno = (T, B, n, k) => { T = Math.max(n, Math.round(T)); B = Math.max(0, Math.min(T, Math.round(B))); let p = 0; for (let x = Math.max(0, k); x <= Math.min(n, B); x++) p += comb(B, x) * comb(T - B, n - x) / comb(T, n); return k <= 0 ? 1 : Math.min(1, p); };

  // Quanto è probabile, per chi guarda, che l'ultima giocata sia una bugia.
  // Si parte da tutte le mani che l'altro potrebbe avere e si tengono solo quelle che tornano con le giocate già viste.
  const VERE = { 1: [0, 1], 2: [0, .67, .33], 3: [0, .25, .5, .25] };           // quante carte gioca chi dice il vero, secondo quante ne ha di giuste
  const FALSE = [0, .56, .36, .08];                                           // e chi mente
  R.sospetto = (S, id, testa = 1) => {
    const u = S.ultima, me = chi(S, id), p = chi(S, u.da), note = S.note[id] || [];
    const spia = note.find(x => x.t === 'spia' && x.q === u.q);
    if (spia && !spia.ok) return 1;
    if (spia && u.n === 1) return 0;
    const ling = note.find(x => x.t === 'lingua' && x.su === p.id && x.h === p.mano.length + u.n);   // confessione fatta proprio prima di questa giocata
    if (ling && ling.n < u.n) return 1;
    // carte che non ho visto io: tolgo quelle dichiarate dagli altri, contandone vere poco più di metà
    const altrui = Math.max(0, S.dich - p.dich - me.dich);
    const T = Math.max(p.h0, S.tot - me.h0 - altrui), B = Math.max(0, S.detto - me.b0 - altrui * .6);
    const beta = Math.max(.12, Math.min(.62, .08 + .75 * p.fama[0] / p.fama[1]));   // quanto mente di solito, da quello che si è visto
    const strano = S.capriccio === 'golosa' || S.capriccio === 'dieta';
    let mani = []; const b0 = Math.floor(B), f = B - b0;
    for (let x = 0; x <= p.h0; x++) mani[x] = (1 - f) * (R.almeno(T, b0, p.h0, x) - R.almeno(T, b0, p.h0, x + 1)) + f * (R.almeno(T, b0 + 1, p.h0, x) - R.almeno(T, b0 + 1, p.h0, x + 1));
    let h = p.h0, q = beta;
    for (const g of S.storia.filter(g => g.da === p.id)) {
      const n = g.n, poi = Array(p.h0 + 1).fill(0); let si = 0, no = 0;
      for (let x = 0; x <= h; x++) {
        const w = mani[x] || 0; if (w <= 0) continue;
        const v = x >= n ? (x === h && h <= 3 ? (n === h ? 1 : 0) : (1 - beta) * (strano ? 1 : (VERE[Math.min(3, x)] || [])[n] || 0)) : 0;
        const m = x === h ? 0 : (x ? beta : 1) * (strano ? 1 : FALSE[n]);
        si += w * v; no += w * m;
        if (v) poi[x - n] += w * v;
        if (m) { const mx = x && n > 1 ? .45 : 0; poi[Math.min(x, h - n)] += w * m * (1 - mx); if (mx) poi[Math.min(x - 1, h - n)] += w * m * mx; }
      }
      q = si + no > 1e-9 ? no / (si + no) : .8;
      const tot = poi.reduce((a, c) => a + c, 0) || 1; mani = poi.map(x => x / tot); h -= n;
    }
    if (spia && spia.ok) q *= .55;
    if (ling) q *= .7;
    return Math.max(0, Math.min(1, q * testa + [0, .42, .52, .62][u.n] * (1 - testa)));
  };

  // carattere di chi gioca da solo: la creatura, oppure uno tranquillo al posto di chi si è scollegato
  const indole = (S, g) => { const c = R.CRE[g.cre] || R.CRE.becco, t = tara(S); return g.bot ? { ...c, testa: Math.min(1, c.testa + t.testa), tic: c.tic * t.tic, finto: c.finto * t.finto } : { ...c, testa: .5, coraggio: .2, sospetto: 0, tic: 0, finto: 0 }; };
  R.SOGLIA = [.64, .80];
  const rumore = q => (rnd() + rnd() - 1) * q;

  const vuoleAccusare = (S, g, prossimo) => {
    if (!puoAccusare(S, g)) return false;
    const c = indole(S, g), q = R.sospetto(S, g.id, c.testa) + rumore(.28 * (1 - c.testa) + .06), buone = g.mano.filter(x => R.buona(S, x)).length;
    let soglia = (prossimo ? R.SOGLIA[0] : R.SOGLIA[1]) - c.sospetto;
    if (prossimo && !buone) soglia -= .10;                      // se poi dovrei mentire io, tanto vale rischiare
    if (S.ultima.finito) soglia -= prossimo ? .22 : .16;        // se la lascio passare, paghiamo tutti
    if (S.ultima.n >= 2) soglia += .03 * (S.ultima.n - 1);
    if (g.dita === 1 && S.bocca.n - S.bocca.premuti.length <= 3) soglia += .06;
    return q > soglia;
  };

  // quali carte giocare
  R.pensaGiocata = (S, g) => {
    const c = indole(S, g), lim = R.limiti(S, g), si = mescola(g.mano.filter(x => R.buona(S, x))), no = mescola(g.mano.filter(x => !R.buona(S, x))), h = g.mano.length;
    const taglia = n => Math.max(lim.min, Math.min(lim.max, n));
    if (si.length === h && h <= lim.max) return si;             // tutte giuste: chiude senza rischio
    const presto = S.dich < S.detto * .4 ? 1.25 : S.dich > S.detto * .8 ? .5 : 1;            // chi mente per scelta lo fa presto, quando nessuno sospetta ancora
    const sincero = si.length >= lim.min && rnd() > c.coraggio * presto;
    if (sincero) {
      let n = si.length >= 3 ? scegli([1, 2, 2, 3]) : si.length === 2 ? scegli([1, 1, 2]) : 1;
      n = Math.min(taglia(n), si.length);
      return si.slice(0, n);
    }
    let n = taglia(rnd() < .56 ? 1 : rnd() < .82 ? 2 : 3);
    if (n === h && h > lim.min && no.length) n = Math.max(lim.min, h - 1);   // finire con una bugia è da pazzi, se si può evitare
    const misto = si.length && n > 1 && rnd() < .45 ? 1 : 0;
    const l = [...si.slice(0, misto), ...no.slice(0, n - misto)];
    for (const x of si.slice(misto)) if (l.length < n) l.push(x);
    return l;
  };
  const scegliDente = (S, id) => { const l = liberi(S), n = ((S.note || {})[id] || []).find(x => x.t === 'denti'), sicuri = n ? n.l.filter(i => l.includes(i)) : []; return sicuri.length ? sicuri[0] : scegli(l); };
  R.scegliDente = scegliDente;

  const giocaDaSolo = (S, g, ora, forzato) => {
    if (S.ultima && S.ultima.finito) { if (puoAccusare(S, g) && !forzato) return accusa(S, g, ora); return sazia(S, ora); }
    const l = R.pensaGiocata(S, g), vero = l.every(c => R.buona(S, c)), c = indole(S, g);
    gioca(S, g, l.map(x => x.i), ora, rnd() < (vero ? c.finto : c.tic));
  };

  // decide in anticipo chi farà cosa e quando: così lo schermo può mostrare le creature che ci pensano
  const pianifica = (S, ora) => {
    S.piani = [];
    if (S.guida) return;                                        // nella prova guidata decide la guida
    const u = S.ultima, p = chi(S, S.turno), io = S.gioc.find(g => !auto(g) && !g.fuori), spettatore = io && u && u.da !== io.id && S.turno !== io.id;
    const lento = spettatore ? 4300 : 2700;                      // se una persona sta decidendo se accusare, le si lascia il tempo
    if (u) for (const g of vivi(S)) {
      if (!auto(g) || g.id === u.da || g.id === S.turno) continue;
      if (vuoleAccusare(S, g, false)) S.piani.push({ id: g.id, t: 'accusa', ora: ora + 2100 + rnd() * 1700, q: u.q });
    }
    if (auto(p)) {
      const quando = ora + (u ? lento : 1500) + rnd() * 1100;
      const q = u && puoAccusare(S, p) ? R.sospetto(S, p.id, indole(S, p).testa) : 0;
      if (u && p.bot && p.ogg.includes('spioncino') && q > .34 && q < .78 && rnd() < .7) S.piani.push({ id: p.id, t: 'spia', ora: ora + 2000 + rnd() * 900 });
      else if (u && vuoleAccusare(S, p, true)) S.piani.push({ id: p.id, t: 'accusa', ora: ora + 2400 + rnd() * 1800, q: u.q });
      else if (u && u.finito) S.piani.push({ id: p.id, t: 'sazia', ora: ora + (io && u.da !== io.id ? 6500 : 3600) });
      else S.piani.push({ id: p.id, t: 'gioca', ora: quando });
    } else if (u && u.finito) S.piani.push({ id: p.id, t: 'sazia', ora: ora + (S.modo === 'solo' ? 9e8 : 11000) });
  };
  // dopo un oggetto le creature ci ripensano, senza far ripartire l'orologio
  const ripensa = (S, ora, k) => { if (k === 'ruota' || k === 'dado' || k === 'manette') { const s = S.scade; S.piani = S.piani.filter(p => p.t !== 'accusa' || (S.ultima && p.q === S.ultima.q && !chi(S, p.id).muto)); if (!S.piani.length && auto(chi(S, S.turno))) S.piani.push({ id: S.turno, t: S.ultima && S.ultima.finito ? 'sazia' : 'gioca', ora: ora + 1800 }); S.scade = s; } };
  const pianificaDente = (S, ora) => { S.piani = []; if (S.guida) return; const g = chi(S, S.pena.mano); if (auto(g)) S.piani.push({ id: g.id, t: 'dente', ora: ora + 1100 + rnd() * 1200 }); };

  const esegui = (S, p, ora) => {
    const g = chi(S, p.id);
    if (p.t === 'sazia') return sazia(S, ora);
    if (p.t === 'accusa') { if (puoAccusare(S, g) && p.q === S.ultima.q) accusa(S, g, ora); return; }
    if (p.t === 'spia') {
      if (!S.ultima || !R.usa(S, g, { t: 'ogg', k: 'spioncino' }, ora)) return;
      if (vuoleAccusare(S, g, true)) S.piani.push({ id: g.id, t: 'accusa', ora: ora + 1900, q: S.ultima.q });
      else S.piani.push({ id: g.id, t: S.ultima.finito ? 'sazia' : 'gioca', ora: ora + 2400 });
      return;
    }
    if (p.t === 'gioca') { if (usaDaSolo(S, g, ora)) return; return giocaDaSolo(S, g, ora); }
    if (p.t === 'dente') { if (usaDaSolo(S, g, ora)) { if (S.pena && S.pena.stato === 'scegli') pianificaDente(S, ora); return; } return premi(S, scegliDente(S, g.id), ora); }
  };
  // quando una creatura tira fuori un oggetto
  const usaDaSolo = (S, g, ora) => {
    if (!g.bot || !g.ogg.length) return false;
    const buone = g.mano.filter(c => R.buona(S, c)).length, altri = vivi(S).filter(x => x !== g), uomo = altri.find(x => !x.bot), bersaglio = uomo && rnd() < .6 ? uomo : scegli(altri);
    for (const k of g.ogg) {
      if (!R.puoUsare(S, g, k)) continue;
      const p = { fumo: !buone && g.mano.length > 1 ? .8 : 0, ruota: !buone ? .7 : 0, dado: !buone ? .7 : 0, pupazzo: .22, manette: .22, martelletto: .12, dente: .75, salvagente: .75, boomerang: .75, lingua: .25 }[k] || 0;
      if (rnd() >= p) continue;
      const m = { t: 'ogg', k };
      if (R.OGG[k].su) { const b = R.bersagli(S, g, k); if (!b.length) continue; m.su = (b.includes(bersaglio) ? bersaglio : scegli(b)).id; }
      if (R.usa(S, g, m, ora)) {
        if (S.fase === 'turno') { S.piani = S.piani.filter(x => x.id !== g.id); S.piani.push({ id: g.id, t: 'gioca', ora: ora + 2300 }); }
        return true;
      }
    }
    return false;
  };

  // ---------- premi di fine partita (tra amici) ----------
  R.PREMI = [
    ['passate', 'Lingua biforcuta', n => `${n} ${n === 1 ? 'carta falsa mai scoperta' : 'carte false mai scoperte'}`, 'lingua'],
    ['prese', 'Il segugio', n => `${n} ${n === 1 ? 'bugiardo scoperto' : 'bugiardi scoperti'}`, 'spioncino'],
    ['torti', 'Dito facile', n => `${n} ${n === 1 ? 'accusa sbagliata' : 'accuse sbagliate'}`, 'campana'],
    ['denti', 'Il dentista', n => `${n} ${n === 1 ? 'dente premuto' : 'denti premuti'}`, 'dente'],
    ['scoperto', 'Il pessimo attore', n => `scoperto ${n} ${n === 1 ? 'volta' : 'volte'}`, 'pupazzo'],
    ['veri', 'Il santo', n => `${n} ${n === 1 ? 'giocata sincera' : 'giocate sincere'}`, 'candela'],
    ['colpi', 'Il bersaglio', n => `colpito ${n} ${n === 1 ? 'volta' : 'volte'}`, 'pomodoro'],
    ['fintisuss', 'Il fantasma dispettoso', n => `${n} ${n === 1 ? 'consiglio falso' : 'consigli falsi'}`, 'fantasma'],
  ];
  // al massimo quattro, e prima uno a testa: così se li dividono più persone possibile
  R.premi = S => {
    const tutti = R.PREMI.map(([k, n, t, ic], i) => {
      const m = Math.max(0, ...S.gioc.map(g => g.st[k] || 0)), l = S.gioc.filter(g => m && (g.st[k] || 0) === m);
      return l.length && l.length < 3 ? { i, l: l.map(g => g.id), n, t: t(m), ic } : null;
    }).filter(Boolean), dati = [], avuti = {};
    for (const giro of [0, 1]) for (const p of tutti) {
      if (dati.length > 3 || dati.some(x => x.i === p.i)) continue;
      const id = p.l.find(id => (avuti[id] || 0) <= giro); if (!id) continue;
      avuti[id] = (avuti[id] || 0) + 1; dati.push({ i: p.i, id, n: p.n, t: p.t, ic: p.ic });
    }
    return dati.sort((a, b) => a.i - b.i);
  };
  // il banco passa a un altro telefono, che ha un orologio diverso
  R.sposta = (S, d) => { for (const k of ['t0', 'scade', 'sblocco']) if (S[k]) S[k] += d; if (S.ultima) S.ultima.ora += d; for (const p of S.piani || []) p.ora += d; };
  R.classifica = S => [...vivi(S).sort((a, b) => b.dita - a.dita || b.mano.length - a.mano.length).map(g => g.id), ...[...(S.ordine || [])].reverse()].map(id => chi(S, id)).filter(Boolean);

  // chi torna riprende il suo posto, anche a metà del suo turno
  R.riprende = (S, id, ora) => {
    const g = chi(S, id);
    if (!g) return;
    g.on = true;
    if (S.fase === 'turno' && S.turno === id && Array.isArray(S.piani)) { S.piani = S.piani.filter(p => p.id !== id); if (!S.scade) S.scade = ora + R.T.turno; }
    if (S.fase === 'bocca' && S.pena && S.pena.mano === id && S.pena.stato === 'scegli') { S.piani = []; S.scade = ora + R.T.scegli; }
  };
  // chi si scollega o esce: da quel momento gioca il computer per lui
  R.scollega = (S, id, ora) => {
    const g = chi(S, id);
    if (!g) return;
    if (S.fase === 'attesa') { S.gioc = S.gioc.filter(x => x !== g); return; }
    g.on = false;
    if (S.fase === 'turno' && S.turno === id) { S.scade = 0; pianifica(S, ora); }
    if (S.fase === 'bocca' && S.pena && S.pena.mano === id && S.pena.stato === 'scegli') { S.scade = 0; pianificaDente(S, ora); }
  };
})(typeof module !== 'undefined' && module.exports ? module.exports : (window.R = {}));
