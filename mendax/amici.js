/* Mendax, la partita tra amici.
   Il telefono di chi crea il tavolo fa da mazziere: applica le mosse e manda a tutti lo stato della partita.
   Se si spegne o esce, il posto lo prende da solo il telefono di un altro. */
(function (A) {
  'use strict';
  const $ = s => document.querySelector(s), T = Tavolo, { esc, icona, scrivi, ditaH } = T, io = G.io, suona = Suoni.suona;
  const S = () => G.stato(), chi = id => S() && R.chi(S(), id), banco = () => S() && S().host === io;
  let stanza = '', segreto = '', nome = G.mem.g('nome', ''), faccia = G.mem.g('faccia', 'rospo'), ultimo = 0, attesa = null, seq = Date.now() % 1e9, zitto = 0, via = 0, scarto = 0, coda = 0, durata = null, dentro = false, nato = 0, senza = 0, detto = 0;
  const visto = {}, freno = {}; const IDOK = /^[a-z0-9]{6,16}$/;
  const link = () => location.href.split('#')[0].replace(/\?v=\d+/, '') + '#' + stanza + '-' + segreto;

  // ---------- parlare e ascoltare ----------
  const invia = (t, x = {}) => Rete.manda('a', { id: io, t, ...x });
  A.effimero = o => Rete.manda('a', { id: io, ...o });             // cose che si vedono e basta: smorfie, pomodori, il dito che si sposta
  A.spedisci = subito => { clearTimeout(coda); const f = () => { if (banco() && Date.now() >= zitto) Rete.manda('s', { S: S(), ora: Date.now(), vers: G.VERS }, true); }; if (subito) f(); else coda = setTimeout(f, 50); };
  A.possoContare = () => Date.now() >= zitto;
  A.mossa = m => { attesa = { m, q: ++seq, n: 0, ora: 0 }; prova(); };
  const prova = () => { if (!attesa || !S()) return; if (((S().ack || {})[io] || 0) >= attesa.q || attesa.n > 10) { attesa = null; return; } if (Date.now() - attesa.ora > 900) { attesa.ora = Date.now(); attesa.n++; invia('m', { m: attesa.m, q: attesa.q }); } };

  const saluta = d => {                                            // qualcuno si presenta al mazziere
    const s = S(); let c = chi(d.id), n = String(d.nome || 'Ospite').replace(/[<>&"]/g, '').trim().slice(0, 10) || 'Ospite'; const uguale = x => x.id !== d.id && x.nome.toLowerCase() === n.toLowerCase();
    // era caduto e torna da un altro telefono: riprende il suo posto
    const v = !c && s.gioc.find(x => uguale(x) && !x.on && !x.bot && IDOK.test(x.id));
    if (v) { const N = JSON.parse(JSON.stringify(s).split('"' + v.id + '"').join('"' + d.id + '"')); for (const k in s) delete s[k]; Object.assign(s, N); c = chi(d.id); }
    if (c && c.nome.replace(/ \d$/, '') === n) n = c.nome; else for (let k = 2; s.gioc.some(uguale) && k < 10; k++) n = `${String(d.nome).trim().slice(0, 8)} ${k}`;
    if (c && c.on && c.nome === n && (s.fase !== 'attesa' || !d.cre || c.cre === d.cre)) return A.spedisci();
    const nuovo = !c || !c.on, g = R.entra(s, d.id, n, d.cre); if (!g) return A.spedisci();
    if (s.fase === 'attesa' && d.cre && g.cre !== d.cre && !s.gioc.some(x => x !== g && x.cre === d.cre) && R.FACCE.includes(d.cre)) g.cre = d.cre;
    if (V.MANI[d.mano]) g.pelle = d.mano; if (nuovo) { R.riprende(s, d.id, Date.now()); R.evento(s, 'entra', { a: d.id, nome: n }); if (s.fase === 'attesa') suona('bolla'); } G.cambia();
  };
  // quello che arriva dalla rete è solo testo e numeri: niente pezzi di pagina nascosti dentro
  const pulisci = o => typeof o === 'string' ? o.replace(/[<>&"`]/g, '').slice(0, 40) : Array.isArray(o) ? o.slice(0, 200).map(pulisci) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, pulisci(v)])) : o;
  const ricevi = (t, d) => {
    if (!dentro) return;                                           // chi ha lasciato il tavolo non ci viene ritirato dentro
    if (t === 'a') {
      if (!d || !IDOK.test(d.id)) return; visto[d.id] = Date.now(); const s = S(), ora = Date.now();
      if (/^(lancio|faccia|mira)$/.test(d.t)) return effetto(d, ora);
      if (!banco()) return; if (d.t === 'ciao') return saluta(d); if (d.t === 'via') { R.scollega(s, d.id, ora); return G.cambia(); }
      if (d.t === 'm') { s.ack = s.ack || {}; if ((s.ack[d.id] || 0) >= d.q) return A.spedisci(); s.ack[d.id] = d.q; R.mossa(s, d.id, d.m || {}, ora); return G.cambia(); }
      if (d.t === 'vivo') { const g = chi(d.id); if (g && !g.on && !g.bot) { R.riprende(s, d.id, ora); G.cambia(); } } return;
    }
    if (t !== 's' || !d || !d.S) return; const N = pulisci(d.S), s = S(), ora = Date.now();
    if (+d.vers > G.VERS && !location.search.includes('v=' + d.vers)) return location.replace(location.pathname + '?v=' + +d.vers + location.hash);
    if (s && s.modo === 'amici' && (N.ep < s.ep || N.ep === s.ep && N.host === s.host && N.v < s.v || N.ep === s.ep && N.host !== s.host && N.host > s.host)) return;
    if (N.host !== io || !s) { ultimo = ora; const nuovo = ora - d.ora; scarto = s && s.host === N.host ? Math.min(scarto + 4, nuovo) : nuovo; } if (s && s.modo === 'amici' && N.ep === s.ep && N.v === s.v && N.host === s.host) return;
    if (N.host === io) scarto = 0; G.imposta(N, scarto); prova(); disegna();
  };
  const effetto = (d, ora) => {
    const s = S(); if (!s || G.modo() !== 'tavolo') return; const k = d.t + d.id, min = { lancio: 2800, faccia: 1500, mira: 0 }[d.t]; if (ora - (freno[k] || 0) < min) return; freno[k] = ora;
    if (d.t === 'mira') { if (s.fase === 'bocca' && s.pena && s.pena.mano === d.id && s.pena.stato === 'scegli' && Number.isInteger(d.x)) T.puntaDente(d.x, true); return; }
    if (d.t === 'lancio') { if (s.lanci === false || !(d.k >= 0 && d.k < 5)) return; if (banco() && chi(d.su) && d.k !== 3) R.conta(chi(d.su), 'colpi'); T.tira(d.k, d.id, d.su); return; }
    if (d.t === 'faccia' && SMORFIE[d.k]) mostraSmorfia(d.id, d.k);
  };

  // ---------- smorfie: qui il tic lo decidi tu ----------
  const TIC = { rospo: 'Gonfia la gola', falena: 'Trema le antenne', becco: 'Resta a becco aperto', cerone: 'Spegni gli occhi', vedova: 'Chiudi gli occhi', lanterna: 'Fai traballare la luce', palombaro: 'Appanna il vetro', caprone: 'Accendi gli occhi' };
  const SMORFIE = { tic: null, ridi: '', trema: '', vero: 'Dico la verità!', mente: 'Quello mente!', paura: 'Chi ha paura?', dai: 'Dai, accusami!', ciao: 'Ciao ciao, dita!' };
  const mostraSmorfia = (id, k) => { const g = chi(id); if (!g || g.fuori && k !== 'ridi') return; if (k === 'tic') { V.recita(id, 'tic'); return; } if (k === 'ridi') { V.recita(id, 'parla'); Suoni.voce(g.cre, 5, 1); T.dice(id, Testi.frase(g.cre, 'ride')); return; } if (k === 'trema') { const c = V.Z.cre.find(c => c.id === id); if (c) c.trema = 1.6; Suoni.voce(g.cre, 3, -1); return; } T.dice(id, SMORFIE[k]); Suoni.voce(g.cre, 3); V.recita(id, 'parla'); };
  G.AZ.smorfie = () => { const g = chi(io); if (!g) return; G.foglio(`<div class="scheda"><img src="${V.ritratto(g.cre, { h: 118 })}" alt=""><div><h2>Fai una smorfia</h2><p>Gli altri ti vedono così. Vera o finta, lo sai solo tu.</p></div></div><div class="smorfie"><button class="b si" data-az="smorfia:tic" style="grid-column:1/-1">${TIC[g.cre] || 'Fai il tuo tic'}</button><button class="b" data-az="smorfia:ridi">Ridi</button><button class="b" data-az="smorfia:trema">Trema</button>${['vero', 'mente', 'dai', 'ciao'].map(k => `<button class="b piano" data-az="smorfia:${k}">${SMORFIE[k]}</button>`).join('')}</div><button class="b piano" data-az="chiudi">Chiudi</button>`, true); };
  let ultimaSmorfia = 0; G.AZ.smorfia = k => { G.chiudiFoglio(); if (Date.now() - ultimaSmorfia < 1600) return; ultimaSmorfia = Date.now(); A.effimero({ t: 'faccia', k }); if (SMORFIE[k]) T.fatto(null, `Dici: «${SMORFIE[k]}»`); else T.fatto(null, k === 'tic' ? 'Tutti ti hanno visto fare il tic' : k === 'ridi' ? 'Ridi in faccia a tutti' : 'Tremi come una foglia'); suona('bolla'); };

  // ---------- entrare ----------
  A.apri = () => {
    const invito = location.hash.length > 8, occupate = []; G.foglio(`<h2>${invito ? 'Siediti al tavolo' : 'Con gli amici'}</h2><p>${invito ? 'Scrivi il tuo nome e scegli chi essere.' : 'Crei il tavolo, mandi il link e siete dentro.'}</p><input id="nome" maxlength="10" placeholder="Il tuo nome" autocomplete="off" autocapitalize="words" value="${esc(nome)}"><div class="facce">${R.FACCE.map(k => `<button data-az="faccia:${k}" class="${k === faccia ? 'on' : ''}" ${occupate.includes(k) ? 'disabled' : ''}><img src="${V.ritratto(k, { h: 92 })}" alt="">${R.CRE[k].n}</button>`).join('')}</div><button class="b si" data-az="${invito ? 'entraTavolo' : 'creaTavolo'}">${invito ? 'Entra' : 'Crea il tavolo'}</button><button class="b piano" data-az="chiudi">Indietro</button>`);
  };
  G.AZ.faccia = k => { faccia = k; G.mem.s('faccia', k); for (const b of document.querySelectorAll('.facce button')) b.classList.toggle('on', b.dataset.az === 'faccia:' + k); Suoni.voce(k, 3); if (S() && S().modo === 'amici' && S().fase === 'attesa') { invia('ciao', { nome, cre: k, mano: G.miaMano() }); if (banco() && !S().gioc.some(x => x.id !== io && x.cre === k)) { chi(io).cre = k; G.cambia(); } } };
  const leggi = () => { const e = $('#nome'); nome = (e ? e.value : nome).trim().slice(0, 10); if (!nome) { T.avviso('Scrivi il tuo nome'); if (e) e.focus(); return false; } G.mem.s('nome', nome); return true; };
  const collega = () => (dentro = true, nato = Date.now(), setTimeout(() => { if (dentro && S() && S().fase === 'attesa' && G.modo() === 'sala' && chi(io)) A.sala(); }, 9300), Rete.entra)(stanza, segreto, ricevi, n => { if (S() && S().fase === 'attesa' && G.modo() === 'sala') A.sala(); if (n && !banco()) invia('ciao', { nome, cre: faccia, mano: G.miaMano() }); if (n && banco()) A.spedisci(true); });
  const pulisciVecchi = () => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('mx_t_')) localStorage.removeItem(k); } catch { } };      // le partite di altre sere non servono più
  G.AZ.creaTavolo = async () => {
    if (!leggi()) return; G.chiudiFoglio(); stanza = Rete.caso(5); segreto = Rete.caso(9); history.replaceState(null, '', location.pathname + location.search + '#' + stanza + '-' + segreto);
    const s = R.nuovo(stanza, 'amici'); s.host = io; R.entra(s, io, nome, faccia).pelle = G.miaMano(); durata = null; ultimo = Date.now(); scarto = 0; pulisciVecchi(); G.mem.s('seduto', stanza); G.imposta(s, 0); A.sala(); await collega(); G.cambia(); sveglia(); suona('turno');
  };
  A.rientra = () => { const st = location.hash.slice(1).split('-')[0]; if (!nome || !st || G.mem.g('seduto') !== st) return false; G.AZ.entraTavolo(); return true; };
  G.AZ.entraTavolo = async () => {
    if (!leggi()) return; G.chiudiFoglio();[stanza, segreto] = location.hash.slice(1).split('-'); if (!stanza || !segreto) return G.casa(); G.imposta(null, 0); G.metti(null, 'sala'); G.mostra('sala'); scrivi('#sala', '<h2>Mendax</h2><p id="statoSala">Cerco il tavolo…</p><button class="b piano" data-az="casa" style="width:100%;margin-top:auto">Torna indietro</button>');
    const mio = G.mem.g('t_' + stanza); G.mem.s('seduto', stanza); await collega(); sveglia();
    setTimeout(() => { if (!S() && mio && mio.host === io) { R.sposta(mio, Date.now() - (mio.salvato || Date.now())); mio.ep++; G.imposta(mio, 0); G.cambia(); } }, 2600);
    // il tavolo c'è ma chi l'ha creato non risponde: di solito è ancora su WhatsApp a mandare il link
    setTimeout(() => { if (S() && dentro && !chi(io) && S().gioc.length < R.MAXG) { const c = chi(S().host); stato(`Il tavolo c’è! Aspetto che ${c ? c.nome : 'chi l’ha creato'} riapra il gioco sul suo telefono: appena torna, entri da solo.`); } }, 5000);
    setTimeout(() => { if (!S() && dentro) stato(Rete.vivi() ? 'Non trovo il tavolo. Chi l’ha creato deve avere il gioco aperto sul telefono.' : 'Non riesco a collegarmi. Prova a passare dal Wi-Fi ai dati del telefono, o il contrario.'); }, 9000);
  };
  const stato = t => { const e = $('#statoSala'); if (e) e.textContent = t; };
  A.esci = () => { if (S() && S().modo === 'amici') { if (banco()) { const s = S(), l = s.gioc.filter(x => !x.bot && x.on && x.id !== io); R.scollega(s, io, Date.now()); if (l.length) { R.sposta(s, 0); s.host = l[0].id; s.ep++; s.v++; Rete.manda('s', { S: s, ora: Date.now(), vers: G.VERS }, true); } else Rete.pulisci(); } else invia('via'); } dentro = false; G.mem.s('seduto', null); attesa = null; setTimeout(() => { if (G.modo() === 'casa') Rete.esci(); }, 400); if (location.hash) history.replaceState(null, '', location.pathname + location.search); try { luce && luce.release(); } catch { } };

  // ---------- la sala d'attesa ----------
  const qr = t => { const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(), c = V.tela(n + 2, n + 2), x = c.getContext('2d'); x.fillStyle = '#fff6df'; x.fillRect(0, 0, n + 2, n + 2); x.fillStyle = '#050407'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect(j + 1, i + 1, 1, 1); return c.toDataURL(); }; let ultimoQr = ['', ''];
  // minuti di una partita vera, da migliaia di partite simulate più il tempo per pensarci
  const MIN = { 2: [2, 3, 5], 3: [4, 8, 11], 4: [6, 11, 17], 5: [7, 15, 23], 6: [9, 19, 29], 7: [11, 24, 35], 8: [14, 28, 42] };
  A.sala = () => {
    const s = S(); if (!s) return; if (G.modo() !== 'sala') { G.metti(s, 'sala'); G.mostra('sala'); Suoni.musica('casa'); } const b = banco(), n = s.gioc.length, l = link(); if (b && !durata) { const d = n < 4 ? 3 : n < 6 ? 2 : 1; if (s.ditaIniziali !== d) { s.ditaIniziali = d; s.v++; A.spedisci(); } }
    if (ultimoQr[0] !== l) ultimoQr = [l, qr(l)]; const m = n > 1 ? MIN[Math.min(8, n)][s.ditaIniziali - 1] : 0, capo = chi(s.host);
    $('#sala').classList.toggle('fitta', n > (b ? 4 : 3)); $('#sala').classList.toggle('ospite', !b); scrivi('#sala', `<h2>Il tavolo</h2><div class="invito"><img src="${ultimoQr[1]}" alt="Codice QR del tavolo"><div><p><i class="led ${Rete.vivi() ? '' : 'no'}"></i>${Rete.vivi() ? 'Tavolo aperto. Chi apre il link entra subito.' : Date.now() - nato > 9000 ? 'Non riesco a collegarmi. Passa dal Wi-Fi ai dati, o il contrario.' : 'Mi collego…'}</p><button class="b si" data-az="manda">Manda il link</button><button class="b piano" data-az="copia">Copia</button></div></div>
      <div class="posti">${s.gioc.map(x => `<${b && (x.bot || !x.on) ? `button data-az="togli:${x.id}"` : x.id === io ? 'button data-az="cambiaFaccia"' : 'div'} class="${x.id === io ? 'io' : ''}"><img src="${V.ritratto(x.cre, { h: 84, fuori: !x.on })}" alt=""><span>${esc(x.nome)}<small>${x.id === s.host ? 'tiene il banco' : x.bot ? (b ? 'tocca e togli' : 'creatura') : !x.on ? (b ? 'assente, togli' : 'si è scollegato') : x.vinte && x.id !== io ? `${x.vinte} ${x.vinte === 1 ? 'vittoria' : 'vittorie'}` : x.id === io ? 'cambia faccia' : R.CRE[x.cre].n}</small></span></${b && (x.bot || !x.on) || x.id === io ? 'button' : 'div'}>`).join('')}${n < 8 ? (b ? '<button class="vuoto" data-az="creatura"><span>+ creatura<small>gioca da sola</small></span></button>' : '<div class="vuoto"><span>posto libero</span></div>') : ''}</div>
      ${b ? `<div class="scelte"><span>Dita a testa<small>${m ? `circa ${m} minuti` : 'servono almeno due giocatori'}</small></span>${[1, 2, 3].map(k => `<button data-az="dita:${k}" class="${s.ditaIniziali === k ? 'on' : ''}">${k}</button>`).join('')}</div><div class="coppia">${[['capricci', 'Capricci', 'regole a sorpresa', s.capricci], ['lanci', 'Pomodori', 'da tirare a chi sbaglia', s.lanci !== false]].map(([k, n, t, on]) => `<button data-az="regola:${k}" class="${on ? 'on' : ''}" aria-pressed="${!!on}"><i></i><span>${n}<small>${t}</small></span></button>`).join('')}</div><button class="b si" data-az="comincia" style="width:100%;margin-top:auto" ${n < 2 ? 'disabled' : ''}>Comincia${n < 2 ? '<small>aspetta un amico, o aggiungi una creatura</small>' : ''}</button>` : `<div class="breve"><h3>In breve</h3><div>${T.cartaH(null)}<p>Dai carte coperte alla Bocca e giuri che sono <b>quelle che vuole lei</b>. Puoi mentire.</p></div><div>${icona('campana')}<p>Se non credi a qualcuno, grida <b class="r">«Bugiardo!»</b></p></div><div>${icona('dente')}<p>Chi ha torto preme i denti. <b>Uno morde</b>, e si prende un dito.</p></div></div><p style="margin:auto 0 0">Si parte con ${ditaH(s.ditaIniziali, s.ditaIniziali)} a testa.<br>Comincia <b class="o">${esc(capo ? capo.nome : '…')}</b> quando ci siete tutti.</p>`}
      <div style="display:flex;gap:calc(var(--u)*9);width:100%"><button class="b piano" data-az="regole" style="flex:1">Le regole</button><button class="b piano" data-az="casa" style="flex:1">Esci</button></div>`);
  };
  const cambiaSe = f => { if (!banco() || S().fase !== 'attesa') return; f(S()); G.cambia(); };
  Object.assign(G.AZ, {
    manda: async () => { const t = `Vieni a giocare a Mendax? La Bocca ha fame. ${link()}`; if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank'); },
    copia: async () => { try { await navigator.clipboard.writeText(link()); T.avviso('Link copiato'); } catch { G.foglio(`<h2>Il link</h2><p style="-webkit-user-select:text;user-select:text;word-break:break-all">${esc(link())}</p><button class="b si" data-az="chiudi">Fatto</button>`); } },
    creatura: () => cambiaSe(s => { const k = R.FACCE.filter(f => !s.gioc.some(x => x.cre === f)); if (k.length) { const c = R.scegli(k); R.entra(s, 'b' + Rete.caso(6), R.CRE[c].n, c, true); Suoni.voce(c, 3); } }), togli: id => cambiaSe(s => { s.gioc = s.gioc.filter(x => x.id !== id); }), dita: k => cambiaSe(s => { s.ditaIniziali = +k; durata = +k; }), regola: k => cambiaSe(s => { s[k] = s[k] === false ? true : false; }),
    cambiaFaccia: () => G.foglio(`<h2>Chi vuoi essere?</h2><div class="facce">${R.FACCE.map(k => { const o = S().gioc.some(x => x.id !== io && x.cre === k); return `<button data-az="faccia:${k}" class="${chi(io) && chi(io).cre === k ? 'on' : ''}" ${o ? 'disabled' : ''}><img src="${V.ritratto(k, { h: 92 })}" alt="">${R.CRE[k].n}</button>`; }).join('')}</div><button class="b si" data-az="chiudi">Fatto</button>`),
    comincia: () => { const s = S(); if (!banco() || s.gioc.length < 2) return; R.comincia(s, Date.now()); G.cambia(); }, inSala: () => { const s = S(); if (!banco()) return; s.fase = 'attesa'; s.gioc = s.gioc.filter(x => x.bot || x.on); for (const x of s.gioc) { x.fuori = false; x.attende = false; } G.cambia(); },
  });
  const disegna = () => { const s = S(); if (!s) return; if (!chi(io)) { if (s.gioc.length >= R.MAXG) stato('Il tavolo è pieno: ci stanno otto giocatori. Se se ne libera uno, entri tu.'); return; } if (s.fase === 'attesa') { A.sala(); return; } if (s.fase === 'fine' && G.modo() === 'finale') return finale(s); if (G.modo() !== 'tavolo') { if (s.fase === 'fine') return finale(s); G.chiudiFoglio(); G.metti(s, 'tavolo'); G.mostra(null); V.Z.sfondo = V.LUCI[['viola', 'rosso', 'verde', 'oro'][(stanza.charCodeAt(0) || 0) % 4]]; T.apri(s, io, finale); Suoni.musica('tavolo'); return; } T.aggiorna(s); };
  G.mostraStato = disegna; const vecchio = G.cambia; G.cambia = () => { const s = S(); if (!s || s.modo !== 'amici') return vecchio(); s.v++; s.salvato = Date.now(); if (banco()) G.mem.s('t_' + stanza, s); A.spedisci(); disegna(); };

  // ---------- fine partita: podio e premi ----------
  const finale = s => {
    if (s.fase !== 'fine') return disegna(); const l = R.classifica(s), io_ = l.findIndex(x => x.id === io), pr = R.premi(s), b = banco(), capo = chi(s.host), prima = G.modo() !== 'finale';
    if (prima) { G.metti(s, 'finale'); G.mostra('finale'); G.PremiaAmici && G.PremiaAmici(io_ === 0); const Z = V.Z; Z.cre = []; Z.bocca = []; Z.fame = 'oro'; Z.apT = 40; Z.sfondo = V.LUCI.oro; Suoni.musica('festa'); suona(io_ === 0 ? 'vince' : 'tavolo'); V.spruzza(Z.cx, 30, 60, { c: [12, 11, 7, 21, 27], v: 220, g: 130, d: 2.6, s: 4, largo: 150 }); }
    const p = (x, k) => x ? `<div class="p${k}"><img src="${V.ritratto(x.cre, { h: 112 })}" alt=""><div class="g"><b>${esc(x.nome)}</b><em>${k}°</em></div></div>` : '<div></div>';
    scrivi('#finale', `<h2 class="o">${l[0] ? (l[0].id === io ? 'Hai vinto tu!' : `Vince ${esc(l[0].nome)}!`) : 'Fine'}</h2><div class="podio">${p(l[1], 2)}${p(l[0], 1)}${p(l[2], 3)}</div>${l.length > 3 ? `<p class="altri">${l.slice(3).map((x, i) => `<span>${i + 4}° ${esc(x.nome)}</span>`).join(' ')}</p>` : ''}${s.gioc.reduce((a, x) => a + (x.vinte || 0), 0) > 1 ? `<p class="altri">Vittorie di stasera: ${s.gioc.filter(x => x.vinte).sort((a, b) => b.vinte - a.vinte).map(x => `<span><b class="o">${esc(x.nome)}</b> ${x.vinte}</span>`).join(' ')}</p>` : ''}${pr.length ? `<div class="premi">${pr.map(x => `<div>${icona(x.ic)}<span><b>${x.n}</b>${esc(chi(x.id).nome)}: ${x.t}</span></div>`).join('')}</div>` : ''}${G.sblocchi()}${b ? '<button class="b si" data-az="comincia">Rivincita</button>' : `<p style="margin:0">La rivincita la fa partire <b class="o">${esc(capo ? capo.nome : '…')}</b></p>`}<div style="display:flex;gap:calc(var(--u)*9);width:100%">${b ? '<button class="b piano" data-az="inSala" style="flex:1">Cambia tavolo</button>' : ''}<button class="b piano" data-az="casa" style="flex:1">Esci</button></div>`); G.sopraTitolo();
  };
  G.PremiaAmici = vinto => { if (vinto) { G.pro.amici = (G.pro.amici || 0) + 1; G.mem.s('pro', G.pro); } };

  // ---------- schermo acceso, e chi torna prima ascolta e poi parla ----------
  let luce = null; const sveglia = async () => { try { luce = await navigator.wakeLock.request('screen'); } catch { } };
  document.addEventListener('visibilitychange', () => { const s = S(); if (document.hidden) { via = Date.now(); return; } if (!s || s.modo !== 'amici') return; if (Date.now() - via > 6000) { zitto = Date.now() + 2500; ultimo = Date.now(); } Rete.sveglia(); sveglia(); if (!banco()) invia('ciao', { nome, cre: faccia, mano: G.miaMano() }); else setTimeout(() => A.spedisci(true), Math.max(0, zitto - Date.now()) + 50); });
  const linea = (s, ora) => {
    if (Rete.vivi() || document.hidden) senza = 0; else senza = senza || ora; if (G.modo() !== 'tavolo' || ora - detto < 6000) return; const c = chi(s.host);
    if (senza && ora - senza > 3500) { detto = ora; T.avviso('Linea persa. Mi ricollego…'); } else if (!senza && !banco() && ora > zitto && ora - ultimo > 6500 && c) { detto = ora; T.avviso(`Il telefono di ${c.nome} non risponde. Un attimo…`); }
  };
  // se il mazziere sparisce, subentra il primo che è ancora collegato
  setInterval(() => {
    const s = S(); if (!s || s.modo !== 'amici') return; prova(); const ora = Date.now(); linea(s, ora); if (banco() || document.hidden || ora < zitto || !Rete.vivi() || ora - ultimo < (s.fase === 'attesa' ? 60000 : 9000)) return;
    const l = s.gioc.filter(x => !x.bot && x.id !== s.host && (x.id === io || ora - (visto[x.id] || 0) < 13000)); if (!l[0] || l[0].id !== io) return;
    const vecchio = s.host; R.sposta(s, scarto); scarto = 0; s.host = io; s.ep++; G.imposta(s, 0); if (s.scade) s.scade = Math.max(s.scade, ora + 4000); R.scollega(s, vecchio, ora); for (const x of s.gioc) if (x.on && !x.bot && x.id !== io && ora - (visto[x.id] || 0) > 14000) R.scollega(s, x.id, ora); T.avviso('Adesso il banco lo tieni tu'); G.cambia(); sveglia();
  }, 400);
  setInterval(() => {
    const s = S(); if (!s || s.modo !== 'amici') return; const ora = Date.now();
    if (banco()) { let c = false; for (const x of [...s.gioc]) if (!x.bot && x.id !== io && x.on && visto[x.id] && ora - visto[x.id] > 15000) { if (s.fase === 'attesa') x.on = false; else R.scollega(s, x.id, ora); c = true; } if (c) G.cambia(); else A.spedisci(true); } else invia(chi(io) ? 'vivo' : 'ciao', { nome, cre: faccia, mano: G.miaMano() });
  }, 4000);
  A.info = () => ({ stanza, segreto, link: link(), scarto, attesa, vivi: Rete.vivi() });
})(window.Amici = {});
