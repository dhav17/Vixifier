/* Mendax, il gioco.
   Tiene insieme tutto: la schermata iniziale, la notte da solo, la partita tra amici, le opzioni e i progressi salvati. */
(function (G) {
  'use strict';
  const $ = s => document.querySelector(s), T = Tavolo, Z = V.Z, { esc, icona, cartaH, ditaH, scrivi } = T, suona = Suoni.suona;
  G.VERS = 5; G.ONLINE = !!window.Rete;
  const LINK = 'https://dhav17.github.io/Vixifier/mendax/';

  // ---------- memoria: resta sul telefono, e se non c'è si gioca lo stesso ----------
  const mem = G.mem = { g: (k, d = null) => { try { const v = localStorage.getItem('mx_' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, s: (k, v) => { try { v === null ? localStorage.removeItem('mx_' + k) : localStorage.setItem('mx_' + k, JSON.stringify(v)); } catch { } } };
  G.opz = { effetti: true, musica: true, vibra: true, calmo: matchMedia('(prefers-reduced-motion: reduce)').matches, ...mem.g('opz', {}) };
  const applicaOpz = () => { Suoni.effetti = G.opz.effetti; Suoni.scegliMusica(G.opz.musica); Z.quieto = G.opz.calmo; document.body.classList.toggle('calmo', G.opz.calmo); };
  const PRO = G.pro = { notte: 0, mani: ['ossa'], mano: 'ossa', tic: {}, vinte: 0, partite: 0, tavoli: 0, passate: 0, prese: 0, morsi: 0, ...mem.g('pro', {}) };
  const salvaPro = () => mem.s('pro', PRO);
  G.miaMano = () => PRO.mano;
  const caso = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  const io = G.io = mem.g('id') || (() => { const i = caso(10); mem.s('id', i); return i; })();

  // ---------- lo stato ----------
  let S = null, modo = 'casa', scarto = 0, fermoDa = 0;              // scarto: differenza tra il mio orologio e quello di chi tiene il banco
  G.stato = () => S; G.modo = () => modo;
  const banco = G.banco = () => !!S && (S.modo === 'solo' || S.host === io);
  const mioId = () => S && S.modo === 'solo' ? 'io' : io;
  G.ora = () => (fermoDa && S && S.modo === 'solo' ? fermoDa : Date.now()) - (banco() ? 0 : scarto);
  G.imposta = (st, sc) => { S = st; if (sc !== undefined) scarto = sc; };
  G.cambia = () => { S.v++; if (S.modo === 'amici' && window.Amici) Amici.spedisci(); mostraStato(); };
  const mostraStato = G.mostraStato = () => { if (modo === 'tavolo') T.aggiorna(S); else if (modo === 'sala' && window.Amici) Amici.sala(); };
  G.permesso = null;                                               // nella prova guidata: la sola mossa ammessa in quel momento
  G.mossa = m => {
    if (!S || fermoDa) return false; if (G.permesso && !G.permesso(m)) return false;
    if (banco()) { const ok = R.mossa(S, mioId(), m, Date.now()); if (ok) G.cambia(); else if (m.t !== 'credo') suona('no'); return ok; }
    Amici.mossa(m); return true;
  };
  G.mostraMira = i => { if (S && S.modo === 'amici') Amici.effimero({ t: 'mira', x: i }); };

  // ---------- fogli: finestre che si aprono sopra. Da soli il gioco intanto si ferma ----------
  // il tasto «indietro» del telefono non butta fuori dal gioco: chiude il foglio aperto, oppure chiede se si vuole uscire
  const guardia = () => { try { if (!(history.state && history.state.mx)) history.pushState({ mx: 1 }, '', location.href); } catch { } };
  addEventListener('popstate', () => { const su = $('#velo').classList.contains('su'); if (modo === 'casa' && !su) return; guardia(); if (su) return G.chiudiFoglio(); if (modo === 'tavolo' || modo === 'sala') G.AZ.abbandona(); else G.casa(); });
  G.foglio = (h, basso) => { guardia(); const v = $('#velo'); v.classList.toggle('basso', !!basso); v.innerHTML = `<div class="foglio" role="dialog" aria-modal="true">${h}</div>`; v.classList.add('su'); const f = v.firstElementChild; f.classList.toggle('lungo', f.scrollHeight > f.clientHeight + 4); if (S && S.modo === 'solo' && modo === 'tavolo' && !fermoDa) fermoDa = Date.now(); suona('tocca'); };
  G.chiudiFoglio = () => { const v = $('#velo'); if (!v.classList.contains('su')) return; v.classList.remove('su'); v.innerHTML = ''; riprendiTempo(); };
  const riprendiTempo = () => { if (fermoDa && S) R.sposta(S, Date.now() - fermoDa); fermoDa = 0; };

  // ---------- schermate ----------
  const mostra = G.mostra = id => { if (id !== 'casa') guardia(); for (const s of ['casa', 'sala', 'premio', 'finale']) $('#' + s).classList.toggle('su', s === id); $('#alto').hidden = !(id === null); if (id !== null) T.chiudi(); };
  const scenaCasa = () => { Object.assign(Z, { cre: [], fame: 'rosso', bagT: 1, buioT: 0, linguaT: 0, facciaT: 1, fisso: false }); Z.denti = { n: 8, off: [], offT: [], mira: -1, sicuri: [], v: true, k: -1, rotti: [] }; Z.sfondo = V.LUCI.rosso; Z.mano.vT = 0; Z.apT = 10; Z.occ.iraT = .25; Z.occ.suT = .1; Z.occ.giuT = 0; Z.occ.strettaT = 1; Z.vel = 8; const u = T.u; Z.myT = Math.round(Math.max(200 * u / Z.u + 70, Math.min(Z.H * .53, Z.H - 250 * u / Z.u))); Z.my = Z.myT; };
  G.casa = () => {
    if (S && S.modo === 'amici' && window.Amici) Amici.esci(); S = null; G.permesso = null; modo = 'casa'; fermoDa = 0; $('#velo').classList.remove('su'); $('#velo').innerHTML = ''; T.chiudi(); $('#guida').hidden = $('#salta').hidden = true; mostra('casa'); scenaCasa(); Suoni.musica('casa');
    const sal = mem.g('notte'), invito = G.ONLINE && location.hash.length > 8, n = Math.min(PRO.notte, 4), sc = Math.min(mem.g('scelta', n), n);
    scrivi('#casa', `<div><img class="logo" src="logo.png" alt="Mendax"><p class="motto">${invito ? 'Ti aspettano al tavolo!' : 'La Bocca ha fame. Tu sai mentire?'}</p></div><div class="menu">
      ${invito ? '<button class="b si" data-az="amici">Entra al tavolo<small>scrivi il nome e sei dentro</small></button>' : ''}
      ${n > 0 && !sal ? `<div class="scegliNotte"><button data-az="notte:-1" aria-label="Notte prima" ${sc <= 0 ? 'disabled' : ''}>‹</button><span><b>Notte ${sc + 1}</b><br>${R.NOTTI[sc].t}</span><button data-az="notte:1" aria-label="Notte dopo" ${sc >= n ? 'disabled' : ''}>›</button></div>` : ''}
      ${sal ? `<button class="b ${invito ? 'piano' : 'si'}" data-az="riprendi">Riprendi la notte ${sal.notte + 1}<small>${sal.tavolo === 3 ? 'il duello con Mendax' : `tavolo ${sal.tavolo + 1}: ${R.TAVOLI[sal.tavolo].n}`}, ${sal.dita} ${sal.dita === 1 ? 'dito' : 'dita'}</small></button>` : `<button class="b ${invito ? 'piano' : 'si'}" data-az="solo">Gioca da solo<small>tre tavoli di creature e un duello</small></button>`}
      ${invito ? '' : '<button class="b" data-az="amici">Gioca con gli amici<small>da 2 a 8, ognuno dal suo telefono</small></button>'}
      <div class="riga"><button class="b piano" data-az="impara">Impara</button><button class="b piano" data-az="taccuino">Taccuino</button><button class="b piano" data-az="mani">Mani</button><button class="b piano" data-az="menu" style="flex:.5" aria-label="Opzioni">${ING}</button></div></div>`);
  };
  const ING = '<svg viewBox="0 0 11 11" style="width:1em;height:1em;vertical-align:-.12em;fill:currentColor" shape-rendering="crispEdges"><path d="M4 0h3v2h1V1h2v2H9v1h2v3H9v1h1v2H8V9H7v2H4V9H3v1H1V8h1V7H0V4h2V3H1V1h2v1h1zM4 4v3h3V4z"/></svg>';

  // =====================================================================
  //  LA NOTTE DA SOLO
  // =====================================================================
  let N = null;                                                    // la notte in corso: tavolo, dita, oggetti, numeri
  const salvaNotte = () => mem.s('notte', N);
  G.solo = () => {
    if (!mem.g('imparato')) { return G.foglio(`<h2>Prima volta?</h2><p>In un minuto la Bocca ti insegna a mentire. Conviene.</p><button class="b si" data-az="impara">Impara in un minuto</button><button class="b piano" data-az="saltaPrima">So già giocare</button>`); }
    const notte = Math.min(mem.g('scelta', PRO.notte), PRO.notte, 4), q = R.NOTTI[notte], max = 3 + (q.dita || 0);
    N = { notte, tavolo: 0, dita: max, max, ogg: R.mescola(['fumo', 'spioncino', 'dado', 'salvagente', 'pupazzo', 'lingua', 'dente', 'ruota']).slice(0, 2), furbo: 0, st: {}, mani: 0, t0: Date.now(), tempo: 0 }; PRO.partite++; salvaPro(); salvaNotte(); presenta();
  };
  G.riprendi = () => { N = mem.g('notte'); if (!N) return G.casa(); N.t0 = Date.now(); presenta(); };
  // prima di ogni tavolo si vede chi c'è seduto
  const SFONDI = ['verde', 'viola', 'rosso', 'oro'];
  const presenta = () => {
    const t = R.TAVOLI[N.tavolo]; S = null; modo = 'premio'; mostra('premio'); scenaCasa(); Z.sfondo = V.LUCI[SFONDI[N.tavolo]]; Z.fame = null; Z.bagT = .5; Z.apT = 4; Z.denti.n = t.denti; Suoni.musica(t.duello ? 'duello' : 'tavolo'); suona('tavolo'); if (t.duello) return svela();
    // le creature si mettono a sedere: stessa disposizione del tavolo vero
    const n = t.chi.length, u = T.u; Z.myT = Z.my = Math.round(Math.min(340, Z.H - 250 * u / Z.u)); Z.cre = t.chi.map((k, i) => { const c = V.creatura(k, k); c.xT = c.x = Math.round(n === 2 ? Z.W * (.28 + .44 * i) : Z.W * (i + .5) / n); c.y = Z.myT - 118; c.fino = Z.myT - (Z.W > 405 ? 44 : 96); c.K = 0; c.KT = 1; c.carte = 0; c.abbassa = 1; setTimeout(() => { c.abbT = 0; c.salto = .8; Suoni.voce(k, 3); }, 350 + i * 420); return c; });
    $('#premio').classList.add('intro'); scrivi('#premio', `<div class="cima"><h2>${t.n}</h2><p style="color:var(--sabbia);font-size:calc(var(--u)*21)">Tavolo ${N.tavolo + 1} di 3${N.notte ? ` · Notte ${N.notte + 1}` : ''}</p></div><div class="testo"><h3>${t.chi.map(k => R.CRE[k].n).join(', ').replace(/, ([^,]*)$/, ' e $1')}</h3><p>${t.chi.map(k => PRO.tic[k] ? `${R.CRE[k].n}: ${R.CRE[k].spia.replace('Quando mente ', '').replace(/\.$/, '')}` : null).filter(Boolean).join('. ') || ['Ognuno ha un tic quando mente. Guardali bene.', 'Hanno un dito solo: al primo morso sono fuori.', 'Sono furbi, e i loro tic a volte ingannano.'][N.tavolo]}</p><button class="b si" data-az="siediti" style="margin-top:calc(var(--u)*12)">Siediti<small>${N.dita} ${N.dita === 1 ? 'dito' : 'dita'}, ${N.ogg.length} ${N.ogg.length === 1 ? 'oggetto' : 'oggetti'}</small></button></div>`);
  };
  G.siediti = () => {
    S = R.nuovo('solo', 'solo'); S.notte = N.notte; S.gioc = [{ id: 'io', nome: 'Tu', cre: 'ossa', bot: false, on: true, dita: N.dita, max: N.max, mano: [], ogg: [...N.ogg], fuori: false, attende: false, st: N.st, fama: [1, 3], vista: [], furbo: N.furbo || 0 }];
    modo = 'tavolo'; mostra(null); Z.sfondo = V.LUCI[SFONDI[N.tavolo]]; R.tavolo(S, N.tavolo, Date.now()); T.apri(S, 'io', finitoTavolo); Suoni.musica(S.duello ? 'duello' : 'tavolo');
  };
  const finitoTavolo = st => {
    const m = R.chi(st, 'io'), vinto = !m.fuori; N.mani += st.giro; N.st = m.st; N.tempo += Date.now() - N.t0; N.t0 = Date.now();
    if (!vinto) return fineNotte(false); PRO.tavoli++; salvaPro(); if (N.tavolo === 3) return fineNotte(true);
    N.ogg = m.ogg; N.furbo = m.furbo; const cresce = m.dita < m.max; N.dita = Math.min(m.max, m.dita + 1); N.tavolo++; premio(cresce);
  };
  // la Bocca offre tre oggetti sulla lingua
  let offerta = [], preso = null, cima = '';
  const premio = cresce => {
    S = null; modo = 'premio'; mostra('premio'); scenaCasa(); Z.fame = 'oro'; Z.sfondo = V.LUCI.oro; Z.apT = Math.min(170, Z.H - Z.myT - 150 * T.u / Z.u); Z.linguaT = .4; Z.occ.suT = .35; Z.occ.giuT = .2; Z.occ.yT = 12; Z.occ.xT = 0; suona('apre'); setTimeout(() => suona('premio'), 500);
    offerta = R.mescola(R.COMUNI.filter(k => !N.ogg.includes(k))).slice(0, 3); if (Math.random() < .3) offerta[2] = 'guanto'; preso = null; if (N.ogg.length >= R.MAXOGG) offerta = [];
    cima = `<h2 class="v">Tavolo vinto!</h2><p style="color:var(--sabbia);font-size:calc(var(--u)*21)">${cresce ? 'Ti ricresce un dito' : 'Hai ancora tutte le dita'} ${ditaH(N.dita, N.max)}</p>${sblocchi()}`; disegnaPremio(); if (cresce) setTimeout(() => { suona('dito'); }, 1100);
  };
  const disegnaPremio = () => {
    $('#premio').classList.remove('intro'); scrivi('#premio', `<div class="cima">${cima}</div><div class="tre" style="top:${(Z.myT + Z.apT - 104) * Z.u}px">${offerta.map(k => `<button data-az="prendi:${k}" class="${preso === k ? 'on' : ''}" aria-label="${R.OGG[k].n}">${icona(R.OGG[k].ic)}</button>`).join('')}</div>
      <div class="testo">${!offerta.length ? '<h3>Hai lo zaino pieno</h3><p>Usa qualche oggetto al prossimo tavolo.</p>' : preso ? `<h3>${R.OGG[preso].n}</h3><p>${R.OGG[preso].t}</p>` : '<h3>Scegline uno</h3><p>Tocca un oggetto sulla lingua per sapere cosa fa.</p>'}<button class="b si" data-az="avantiTavolo" style="margin-top:calc(var(--u)*10)" ${offerta.length && !preso ? 'disabled' : ''}>${preso ? 'Prendo questo' : 'Avanti'}</button></div>`);
  };
  G.prendi = k => { preso = k; suona('mira'); Z.occ.xT = [-10, 0, 10][offerta.indexOf(k)]; disegnaPremio(); };
  G.avantiTavolo = () => { if (preso) { N.ogg.push(preso); Z.mastica = .3; suona('gnam'); } salvaNotte(); presenta(); };
  // prima del duello la Bocca dice chi è davvero
  const svela = () => {
    const L = ['Hai battuto tutti. Complimenti.', 'Per mille anni mi hanno chiamata Bocca della Verità.', 'Ma io mi chiamo <b>Mendax</b>. In latino vuol dire bugiardo.', 'Adesso giochi contro di me. E i numeri che ti dico… <b>potrebbero essere falsi</b>.', 'Quando ho torto io, premi tu i <b>miei</b> denti. Trova quello marcio tre volte, se ci riesci.']; let i = 0;
    Z.fame = null; Z.apT = 8; Z.occ.iraT = .9; Z.occ.suT = .18; const passo = () => { Z.mastica = .9; Suoni.voce('mendax', 5); if (i === 2) { Z.scossa = 10; Z.occ.sgr = 1; suona('accusa'); T.lampo(); Z.fame = 'oro'; } scrivi('#premio', `<div class="cima"><h2 class="${i >= 2 ? 'r' : ''}">${i >= 2 ? 'Mendax' : 'La Bocca'}</h2></div><div class="testo"><p style="font-size:calc(var(--u)*25);color:var(--panna);min-height:calc(var(--u)*92)">${L[i]}</p><button class="b ${i === L.length - 1 ? 'acc' : 'si'}" data-az="${i === L.length - 1 ? 'siediti' : 'svela'}">${i === L.length - 1 ? 'Giochiamo' : 'Avanti'}</button></div>`); }; G.svela = () => { i = Math.min(L.length - 1, i + 1); passo(); }; passo();
  };
  // cosa si è sbloccato
  const TRAGUARDI = [['rospo', () => PRO.tavoli >= 1, 'Vinci un tavolo'], ['vedova', () => PRO.tavoli >= 3, 'Vinci tre tavoli'], ['lanterna', () => PRO.tavoli >= 8, 'Vinci otto tavoli'], ['caprone', () => PRO.vinte >= 1, 'Batti Mendax'], ['cerone', () => Object.keys(PRO.tic).length >= 5, 'Scopri cinque tic'], ['becco', () => PRO.prese >= 25, 'Scopri 25 bugiardi'], ['palombaro', () => PRO.passate >= 30, 'Fai passare 30 carte false'], ['falena', () => PRO.amici >= 1, 'Vinci una partita tra amici'], ['ombra', () => PRO.notte >= 3, 'Batti la terza notte'], ['oro', () => PRO.notte >= 5, 'Batti la quinta notte']];
  const sblocchi = G.sblocchi = () => { const n = TRAGUARDI.filter(([k, f]) => !PRO.mani.includes(k) && f()); for (const [k] of n) PRO.mani.push(k); if (n.length) salvaPro(); return n.length ? `<div class="sblocco" style="margin-top:calc(var(--u)*8)">${n.slice(0, 3).map(([k]) => `<img src="${V.mano(k, 3, .4)}" alt="">`).join('')}<span>${n.length === 1 ? 'Mano nuova' : 'Mani nuove'}: <b class="o">${n.map(([k]) => V.MANI[k].n).join(', ')}</b><br><small class="g">${n.length === 1 ? 'la trovi' : 'le trovi'} in «Mani», nella prima schermata</small></span></div>` : ''; };
  const fineNotte = vinto => {
    const s = N.st, t = Math.round(N.tempo / 60000); mem.s('notte', null); S = null; modo = 'finale'; mostra('finale'); scenaCasa(); Z.myT = Z.my = Math.round(Math.min(Z.H * .31, 250)); let nuova = '';
    if (vinto) { PRO.vinte++; if (N.notte >= PRO.notte) { PRO.notte = N.notte + 1; mem.s('scelta', Math.min(4, PRO.notte)); if (PRO.notte < 5) nuova = `<div class="sblocco">${icona('candela')}<span><b class="o">Notte ${PRO.notte + 1}</b><br>${R.NOTTI[PRO.notte].t}</span></div>`; } }
    salvaPro(); nuova += sblocchi(); Suoni.musica(vinto ? 'festa' : 'casa'); suona(vinto ? 'vince' : 'perde'); Z.sfondo = vinto ? V.LUCI.oro : V.LUCI.rosso; Z.fame = vinto ? 'verde' : 'rosso'; Z.apT = vinto ? 60 : 30; Z.occ.iraT = vinto ? -.5 : .4; Z.occ.suT = vinto ? .3 : .3; Z.occ.giuT = vinto ? .1 : .35; if (!vinto) { Z.mastica = 1.2; setTimeout(() => suona('rutto'), 900); } else V.spruzza(Z.cx, 40, 70, { c: [12, 11, 7, 21, 27], v: 220, g: 130, d: 2.6, s: 4, largo: 150 });
    const tn = ['alla panca', 'al salotto', 'alla cripta', 'al duello'][N.tavolo]; $('#finale').className = 'sch su'; 
    scrivi('#finale', `<h2 class="${vinto ? 'o' : 'r'}">${vinto ? 'Hai battuto Mendax!' : 'La Bocca ha vinto'}</h2><p style="margin:0">${vinto ? (N.notte < 4 ? 'Il più grande bugiardo della notte sei tu.' : 'Non ci sono più notti. Mendax ti teme.') : `Hai perso l’ultimo dito ${tn}. Sta bene nella sua criniera.`}</p>
      <div class="numeri"><div><b>${s.prese || 0}</b>bugiardi scoperti</div><div><b>${s.passate || 0}</b>carte false passate</div><div><b>${s.denti || 0}</b>denti premuti</div></div>${nuova}<button class="b si" data-az="${vinto && N.notte < 4 ? 'solo' : 'solo'}">${vinto ? (N.notte < 4 ? `Comincia la notte ${Math.min(5, PRO.notte + 1)}` : 'Rigioca') : 'Riprova'}</button><button class="b piano" data-az="casa">Torna all’inizio</button>`); G.sopraTitolo(); Z.my = Z.myT;
  };
  // nella schermata finale la Bocca sta sopra al titolo, mai dietro
  G.sopraTitolo = () => { const f = $('#finale'), h = f.querySelector('h2'); if (!h) return; const y = Math.max(40, h.getBoundingClientRect().top); f.style.setProperty('--y', y + 'px'); Z.myT = Math.round(Math.max(66, Math.min(Z.H * .42, y / Z.u - 70))); };
  // quando si scopre una bugia si impara il tic, e si tengono i conti
  T.scoperto = (st, a, u) => {
    const mio = a.da === mioId(); if (a.detto) return; const B = R.chi(st, a.su); if (!a.vero && mio) { PRO.prese++; salvaPro(); }
    if (B && B.bot && !a.vero && u.tic && st.modo === 'solo' && !st.guida && !PRO.tic[B.cre]) { PRO.tic[B.cre] = 1; salvaPro(); setTimeout(() => { T.fatto('spioncino', `Tic scoperto! ${R.CRE[B.cre].spia}`, Z.myT + T.spalanca() + 34); suona('premio'); }, 1500); } else if (B && B.bot && !a.vero && PRO.tic[B.cre]) { PRO.tic[B.cre]++; salvaPro(); }
  };

  // ---------- fogli del menu ----------
  G.menu = () => { const inGioco = modo === 'tavolo'; const o = (k, t) => `<button class="opz ${G.opz[k] ? 'on' : ''}" data-az="opz:${k}" aria-pressed="${G.opz[k]}"><span>${t}</span><i>${G.opz[k] ? 'sì' : 'no'}</i></button>`; G.foglio(`<h2>${inGioco ? 'Pausa' : 'Opzioni'}</h2>${o('effetti', 'Suoni')}${o('musica', 'Musica')}${o('vibra', 'Vibrazione')}${o('calmo', 'Meno movimento')}${inGioco ? '<button class="b piano" data-az="regole">Le regole</button><button class="b piano" data-az="abbandona">Esci dal tavolo</button>' : '<button class="b piano" data-az="regole">Le regole</button>'}<button class="b si" data-az="chiudi">${inGioco ? 'Torna al gioco' : 'Fatto'}</button>`); };
  G.regole = () => G.foglio(`<h2>Come si gioca</h2><div class="voci">
    <div><i class="gemma rosso"></i><p>A ogni mano <b>la Bocca ha fame</b> di un tipo di carte. Le tue giuste hanno scritto «giusta».</p></div>
    <div><span class="mini">${cartaH(null)}</span><p>Nel tuo turno dai <b>da 1 a 3 carte coperte</b> e giuri che sono tutte giuste. Vero o no, decidi tu.</p></div>
    <div>${icona('campana')}<p>Chi non ci crede grida <b class="r">«Bugiardo!»</b> e le carte si scoprono.</p></div>
    <div>${icona('dente')}<p>Chi ha torto mette la mano nella Bocca e preme <b>un dente per ogni carta</b>. Uno è marcio, e morde.</p></div>
    <div>${ditaH(2, 3)}<p>Ogni morso si prende <b>un dito</b>. Finite le dita, sei fuori.</p></div>
    <div><span class="mini">${cartaH({ v: 7, s: 0 })}</span><p>Se finisci le carte e nessuno ti accusa, <b>tutti gli altri</b> premono un dente.</p></div>
    <div>${icona('lingua')}<p>Ogni <b>tre carte false</b> che fai passare, la Bocca ti regala un oggetto.</p></div>
    <div>${icona('pupazzo')}<p>Le creature hanno un <b>tic</b> quando mentono. A volte però lo fanno anche dicendo il vero.</p></div></div><button class="b si" data-az="chiudi">Ho capito</button>`);
  G.taccuino = () => G.foglio(`<h2>Taccuino</h2><p>I tic che hai scoperto: ${Object.keys(PRO.tic).length} su 9</p><div class="album">${[...R.FACCE, 'mendax'].map(k => `<div class="${PRO.tic[k] ? '' : 'buio'}"><img src="${V.ritratto(k, { h: 104 })}" alt=""><b>${PRO.tic[k] ? R.CRE[k].n : k === 'mendax' ? '???' : R.CRE[k].n}</b>${PRO.tic[k] ? `${R.CRE[k].spia}<br><span class="g">scoperto ${PRO.tic[k]} ${PRO.tic[k] === 1 ? 'volta' : 'volte'}</span>` : 'tic sconosciuto'}</div>`).join('')}</div><button class="b si" data-az="chiudi">Chiudi</button>`);
  G.mani = () => G.foglio(`<h2>Le tue mani</h2><p>Quella che infili nella Bocca</p><div class="album tre">${['ossa', ...TRAGUARDI.map(x => x[0])].map(k => { const si = PRO.mani.includes(k), t = TRAGUARDI.find(x => x[0] === k); return `<button class="${si ? '' : 'buio'} ${PRO.mano === k ? 'on' : ''}" data-az="mano:${k}" ${si ? '' : 'disabled'}><img src="${V.mano(k, 3, .5)}" alt=""><b>${si ? V.MANI[k].n : '???'}</b>${si ? (PRO.mano === k ? 'in uso' : 'usa') : t[2]}</button>`; }).join('')}</div><button class="b si" data-az="chiudi">Chiudi</button>`);
  G.scheda = id => { const x = R.chi(S, id); if (!x || id === mioId()) return; const c = R.CRE[x.cre], sa = PRO.tic[x.cre], vis = (x.fama[1] - 3), bug = x.fama[0] - 1, amico = !x.bot && S.modo === 'amici'; if (S.guida) return; G.foglio(`<div class="scheda"><img src="${V.ritratto(x.cre, { h: 118 })}" alt=""><div><h2>${esc(x.nome)}</h2><p>${x.fuori ? 'È fuori: adesso è un fantasma.' : `${x.mano.length} ${x.mano.length === 1 ? 'carta' : 'carte'} in mano, ${x.ogg.length} ${x.ogg.length === 1 ? 'oggetto' : 'oggetti'}.`}</p><p>${vis ? `Scoperto ${bug} ${bug === 1 ? 'volta' : 'volte'} a mentire, su ${vis}.` : 'Nessuno l’ha ancora scoperto.'}</p>${x.bot ? `<p class="${sa ? 'o' : 'g'}">${sa ? c.spia : 'Tic: ancora sconosciuto. Guardalo quando gioca.'}</p>` : ''}</div></div>${amico && S.lanci !== false ? `<p>Tiragli qualcosa</p><div class="lanci">${[['pomodoro', 0], ['uovo', 1], ['torta', 2], ['cuore', 3], ['ragno', 4]].map(([k, i]) => `<button data-az="tiraA:${i}:${esc(id)}" aria-label="${k}">${icona(k)}</button>`).join('')}</div>` : ''}<button class="b piano" data-az="chiudi">Chiudi</button>`, true); };

  // ---------- pomodori ----------
  let ultimoTiro = 0;
  G.tira = (k, su) => { const ora = Date.now(); if (ora - ultimoTiro < (S.modo === 'solo' ? 900 : 3500)) return T.avviso('Aspetta un attimo, stai finendo i pomodori'); ultimoTiro = ora; const id = su || (S.pena && S.pena.id); if (!id) return; T.tira(+k, mioId(), id); if (S.modo === 'amici') Amici.effimero({ t: 'lancio', k: +k, su: id }); };
  G.sporca = k => { const c = V.macchia(Math.round(Z.W / 2), Math.round(Z.H / 2), k); c.className = 'sporco'; $('#palco').append(c); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('giu'))); setTimeout(() => c.remove(), 3700); };

  // ---------- azioni dei pulsanti ----------
  const AZ = {
    casa: G.casa, solo: () => { G.chiudiFoglio(); G.solo(); }, riprendi: G.riprendi, siediti: G.siediti, svela: () => G.svela(), prendi: G.prendi, avantiTavolo: G.avantiTavolo, menu: G.menu, regole: () => { G.regole(); }, taccuino: G.taccuino, mani: G.mani, chiudi: G.chiudiFoglio,
    notte: d => { mem.s('scelta', Math.max(0, Math.min(4, PRO.notte, Math.min(mem.g('scelta', PRO.notte), PRO.notte) + +d))); G.casa(); }, mano: k => { PRO.mano = k; salvaPro(); suona('osso'); G.mani(); }, opz: k => { G.opz[k] = !G.opz[k]; mem.s('opz', G.opz); applicaOpz(); G.menu(); },
    impara: () => { G.chiudiFoglio(); mem.s('imparato', 1); Guida.apri(); }, saltaPrima: () => { mem.s('imparato', 1); G.chiudiFoglio(); G.solo(); },
    abbandona: () => { if (S && S.modo === 'solo') G.foglio(`<h2>Esci?</h2><p>${S.guida ? 'Puoi rifare la prova quando vuoi.' : 'La notte resta salvata: riparti dall’inizio di questo tavolo.'}</p><div class="due"><button class="b piano" data-az="menu">Resta</button><button class="b acc" data-az="casa">Esci</button></div>`); else G.foglio(`<h2>Lasci il tavolo?</h2><p>${modo === 'sala' ? 'La partita non è ancora cominciata.' : 'Al posto tuo giocherà una creatura.'} Con lo stesso link puoi rientrare.</p><div class="due"><button class="b piano" data-az="chiudi">Resta</button><button class="b acc" data-az="casa">Lascia</button></div>`); },
    amici: () => { if (G.ONLINE) return Amici.apri(); G.foglio(`<h2>Con gli amici</h2><p>Per giocare ognuno dal suo telefono serve la versione online: qui dentro i telefoni non possono parlarsi.</p><p><a href="${LINK}" target="_blank" rel="noopener">Apri Mendax online</a></p><p class="g">Crei il tavolo, mandi il link su WhatsApp e siete dentro.</p><button class="b piano" data-az="chiudi">Chiudi</button>`); },
    tira: k => G.tira(k), tiraA: (k, id) => { G.chiudiFoglio(); G.tira(k, id); },
  };
  G.AZ = AZ; for (const k in T.tocca) AZ[k] = T.tocca[k];
  document.addEventListener('click', e => {
    const c = e.target.closest('.carta[data-c]'); if (c) { T.tocca.carta(+c.dataset.c); return; }
    const b = e.target.closest('[data-az]'); if (!b || b.disabled) return; const [k, ...r] = b.dataset.az.split(':'); if (!AZ[k]) return; if (!/^(prendi|gioca|accusa|premi|tira|mano)$/.test(k)) suona('tocca'); AZ[k](...r);
  });
  addEventListener('pointerdown', () => Suoni.sveglia(), { capture: true });
  // sulla tela: si sceglie il dente col dito; nella schermata iniziale la Bocca guarda e morde
  const tela = $('#tela'); let giu = false;
  const punto = e => { const r = tela.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const guarda = (x, y) => { Z.occ.xT = Math.max(-16, Math.min(16, (x / Z.u - Z.cx) / 9)); Z.occ.yT = Math.max(-9, Math.min(13, (y / Z.u - Z.my + 78) / 14)); };
  tela.addEventListener('pointerdown', e => { giu = true; const [x, y] = punto(e); if (modo === 'tavolo') { T.punta(x, y, true); return; } if (modo === 'casa' || modo === 'finale') { guarda(x, y); const vy = y / Z.u - Z.my; if (vy > -20 && vy < 120 && Math.abs(x / Z.u - Z.cx) < 150) stuzzica(); } });
  addEventListener('pointermove', e => { const [x, y] = punto(e); if (modo === 'casa' || modo === 'finale') guarda(x, y); else if (giu && modo === 'tavolo') T.punta(x, y, false); }); addEventListener('pointerup', () => { giu = false; }); addEventListener('pointercancel', () => { giu = false; });
  let stuzz = 0; const stuzzica = () => { if (stuzz) return; stuzz = 1; Z.vel = 9; Z.apT = 74; Z.occ.iraT = 1; suona('apre'); setTimeout(() => { Z.vel = 70; Z.apT = -6; Z.scossa = 8; suona('morso'); T.vibra(60); }, 620); setTimeout(() => { Z.vel = 8; Z.apT = 10; Z.occ.iraT = .25; stuzz = 0; Suoni.voce('mendax', 4, 1); Z.mastica = .5; }, 1250); };
  addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nome') { e.target.blur(); const b = document.querySelector('.foglio .b.si'); if (b) b.click(); return; } if (e.key === 'Escape' && $('#velo').classList.contains('su')) { G.chiudiFoglio(); return; } if (modo !== 'tavolo') return; if (e.key === 'ArrowLeft') T.tasto(-1); if (e.key === 'ArrowRight') T.tasto(1); });

  // ---------- il tempo ----------
  setInterval(() => { if (!S || modo !== 'tavolo' || fermoDa || !banco()) return; if (S.modo === 'amici' && window.Amici && !Amici.possoContare()) return; const c = R.passo(S, Date.now()); if (G.dopoPasso) G.dopoPasso(S); if (c) G.cambia(); }, 120);
  let prima = 0; const giro = t => { requestAnimationFrame(giro); const dt = Math.min(.05, (t - prima) / 1000 || .016); prima = t; if (!pronto) return; V.passo(dt); T.ogni(); V.disegna(); };
  document.addEventListener('visibilitychange', () => { if (!S || S.modo !== 'solo' || modo !== 'tavolo') return; if (document.hidden) { if (!fermoDa) fermoDa = Date.now(); } else if (!$('#velo').classList.contains('su')) riprendiTempo(); });
  // mentre si scrive il nome la tastiera si mangia mezzo schermo: non si rimpicciolisce tutto
  let rm = 0; const rimisura = () => { clearTimeout(rm); const a = document.activeElement; if (a && a.tagName === 'INPUT' && innerWidth === Z.larga) return; Z.larga = innerWidth; rm = setTimeout(() => { T.misura(); if (modo === 'casa' || modo === 'sala') scenaCasa(); if (modo === 'finale') G.sopraTitolo(); }, 60); }; addEventListener('resize', rimisura); addEventListener('orientationchange', rimisura); addEventListener('focusout', () => setTimeout(rimisura, 250));

  // se in rete c'è una versione più nuova, la pagina si ricarica da sola (solo dalla prima schermata)
  const aggiornata = async () => { try { const n = +(await (await fetch('versione.txt?t=' + Date.now(), { cache: 'no-store' })).text()); if (n > G.VERS && modo === 'casa' && !location.search.includes('v=' + n)) location.replace(location.pathname + '?v=' + n + location.hash); } catch { } };
  let pronto = false;
  G.avvia = async () => {
    T.misuraPrima = true; Z.larga = innerWidth; await V.avvia(tela, DATI); V.misura(innerWidth, innerHeight); T.misura(); applicaOpz(); try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch { } pronto = true; $('#carica').remove(); requestAnimationFrame(giro); G.casa(); T.misura(); scenaCasa(); if (G.ONLINE) { Amici.rientra(); aggiornata(); }
  };
  G.fermo = () => fermoDa; G.metti = (st, m) => { S = st; modo = m; };
})(window.G = {});
