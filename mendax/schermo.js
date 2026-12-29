/* Mendax, il tavolo.
   Guarda lo stato della partita e lo racconta: scritte e pulsanti nella pagina, tutto il resto nella scena.
   Non decide niente: le regole stanno in regole.js. */
(function (T) {
  'use strict';
  const $ = s => document.querySelector(s), Z = V.Z, suona = Suoni.suona;
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const IC = 'spioncino,clessidra,piombo,piuma,dado,carta,chiodo,pupazzo,manette,guanto,fumo,soldo,scommessa,salvagente,catena,contratto,fiammifero,dente,spugna,gettone,lingua,ancora,piena,incudine,campana,tredici,rete,secchio,zampa,boomerang,tasca,gazza,martelletto,stoppino,pomodoro,uovo,torta,cuore,fulmine,ragno,fantasma,ruota,bolla,candela,spenta'.split(',');
  const icona = k => `<i class="i" style="--n:${IC.indexOf(k)}"></i>`;
  const cartaH = (c, cl = '') => c ? `<i class="c ${cl}" style="--x:${c.v - 1};--y:${c.s}"></i>` : `<i class="c dorso ${cl}"></i>`;
  const ditaH = (n, max) => `<span class="dita" role="img" aria-label="${n} ${n === 1 ? 'dito' : 'dita'} su ${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? '' : 'no'}"></i>`).join('')}</span>`;
  const scrivi = (q, h) => { const e = typeof q === 'string' ? $(q) : q; if (!e || e._h === h) return false; e._h = h; e.innerHTML = h; return true; };
  const COL = { rosso: 'rosso', viola: 'viola', verde: 'verde', oro: 'oro' };
  Object.assign(T, { esc, icona, cartaH, ditaH, scrivi });

  let S = null, io = null, aperto = false, timer = [], faseVista = '', evVisto = 0, ultimaVista = 0, scelte = new Set(), manoVista = '', ditaVis = {}, colpoVisto = 0, mira = null, miraDente = -1, h = 750, w = 390, fine = null;
  const g = () => S && R.chi(S, io), chi = id => R.chi(S, id), umano = () => { const m = g(); return m && !m.fuori && !m.attende; };
  const nomeDi = x => x ? (x.id === io ? 'tu' : esc(x.nome)) : '';
  const q = (ms, f) => { const id = setTimeout(() => { timer = timer.filter(x => x !== id); if (aperto) f(); }, Math.max(0, ms)); timer.push(id); return id; };
  const pulisciTimer = () => { timer.forEach(clearTimeout); timer = []; };
  T.vibra = p => { if (!G.opz.vibra) return; try { navigator.vibrate && navigator.vibrate(p); } catch { } };

  // ---------- misure ----------
  T.misura = () => {
    const W = innerWidth, H = innerHeight; h = H; w = Math.min(W, Math.max(300, Math.round(H * .64)));
    const u = Math.min(w / 390, H / 700), P = $('#palco'); P.style.width = w + 'px'; document.documentElement.style.setProperty('--u', u + 'px'); T.u = u; V.misura(w, H); posiziona(true);
  };
  const cssY = v => v * Z.u, virt = px => px / Z.u;
  const altri = () => { const l = S.gioc.filter(x => !x.attende), i = l.findIndex(x => x.id === io); return i < 0 ? l.filter(x => x.id !== io) : [...l.slice(i + 1), ...l.slice(0, i)]; };
  let alto = 70, zc = 1;
  const posiziona = subito => {
    if (!S || !aperto) return; const l = altri(), n = l.length, su = parseFloat(getComputedStyle($('#alto')).paddingTop) || 0; alto = 72 * T.u + su;
    const pan = ($('#pannello').offsetHeight - $('#fame').offsetTop) || 305 * T.u, uiTop = h - pan, ideale = virt(alto) + 262, max = virt(uiTop - 29 * T.u) - 54, my = Math.round(Math.min(ideale, Math.max(max, virt(alto) + 176)));
    Z.myT = my; if (subito || !T.mossoUnaVolta) { Z.my = my; T.mossoUnaVolta = true; }
    const spazio = my - 122 - virt(alto), perN = [1, 1, 1, 1, .8, .74, .68, .62][n] || .62; zc = Math.min(perN, spazio > 112 ? 1 : spazio > 84 ? .76 : spazio > 66 ? .6 : .5);
    if (S.duello) return;
    l.forEach((x, i) => { let c = Z.cre.find(c => c.id === x.id); if (!c) { c = V.creatura(x.id, x.cre); Z.cre.push(c); } c.cre = x.cre; c.z = zc; c.xT = Math.round(n === 1 ? Z.cx : n === 2 ? Z.W * (.28 + .44 * i) : Z.W * (i + .5) / n); if (subito || !c.x) c.x = c.xT; c.y = Math.round(virt(alto) + 3 + V.altezza(x.cre) * zc) + (n > 4 && i % 2 ? Math.min(16, Math.max(0, spazio - 124 * zc)) : 0); c.fila = n > 4 && i % 2 ? 1 : 0; c.fino = my - (Z.W > 405 ? 44 : 96); });
    Z.cre = Z.cre.filter(c => l.some(x => x.id === c.id)).sort((a, b) => a.fila - b.fila);
  };
  T.posiziona = posiziona;
  T.spalanca = () => Math.max(120, Math.min(208, Z.H - Z.myT - virt(118 * T.u)));

  // un nome troppo lungo per la sua targa si accorcia: «Alessan.»
  let mis = null; const corto = (t, px, larg) => { if (!mis) mis = document.createElement('canvas').getContext('2d'); mis.font = `${px}px J`; if (mis.measureText(t).width <= larg) return t; for (let k = t.length - 1; k > 2; k--) { const c = t.slice(0, k).trim() + '.'; if (mis.measureText(c).width <= larg) return c; } return t.slice(0, 3) + '.'; };
  // ---------- targhe ----------
  const targhe = () => {
    const l = S.duello ? [] : altri(), n = l.length, turno = S.fase === 'turno' ? S.turno : S.fase === 'bocca' && S.pena ? S.pena.id : null, note = (S.note || {})[io] || [], mw = n > 6 ? 53 : n > 5 ? 61 : n > 4 ? 74 : n > 3 ? 92 : 112, cn = n > 5 ? 14.5 : n > 4 ? 15.5 : 17;
    scrivi('#targhe', l.map((x, i) => {
      const lin = note.filter(y => y.t === 'lingua' && y.su === x.id).pop(), viste = x.fuori ? [] : x.mano.filter(c => (x.vista || []).includes(c.i)), d = ditaVis[x.id] ?? x.dita, piccola = n > 4;
      return `<button class="targa ${turno === x.id ? 'sua' : ''} ${x.fuori ? 'via' : ''} ${mira && R.bersagli(S, g(), mira).some(y => y.id === x.id) ? 'mira' : ''}" data-az="chi:${esc(x.id)}" style="left:${(n === 1 ? 50 : n === 2 ? 28 + 44 * i : (i + .5) / n * 100)}%;width:calc(var(--u)*${mw})"><b style="font-size:calc(var(--u)*${cn})">${esc(corto(x.nome, cn, (n > 5 ? Math.min(mw, 390 / n) : mw) - 9))}</b><span class="riga">${x.fuori ? (piccola ? 'fuori' : 'fantasma') : `${ditaH(d, x.max)}<span class="q">${x.mano.length}</span>${x.muto ? icona('manette') : ''}${x.ogg.length && !piccola ? `<span class="o">${'▪'.repeat(Math.min(4, x.ogg.length))}</span>` : ''}`}</span>${lin ? `<span class="nota">${lin.n} ${lin.n === 1 ? 'giusta' : 'giuste'}</span>` : ''}${!lin && viste.length ? `<span class="viste">${viste.map(c => cartaH(c)).join('')}</span>` : ''}</button>`;
    }).join('') + (S.duello && chi('mendax') ? `<button class="targa ${turno === 'mendax' ? 'sua' : ''}" data-az="chi:mendax" style="left:50%;width:calc(var(--u)*150)"><b>Mendax</b><span class="riga"><span class="o">${'●'.repeat(Math.max(0, ditaVis.mendax ?? chi('mendax').dita))}</span><span class="q">${chi('mendax').mano.length}</span>${chi('mendax').muto ? icona('manette') : ''}</span></button>` : ''));
    for (const x of l) { const c = Z.cre.find(c => c.id === x.id); if (!c) continue; if (!T.fermaCarte) c.carte = x.fuori ? 0 : x.mano.length; c.fuori = x.fuori && ditaVis[x.id] === 0 || (x.fuori && ditaVis[x.id] === undefined); c.viste = x.mano.map(k => (x.vista || []).includes(k.i) ? k : null); }
  };

  // ---------- nuvolette ----------
  T.dice = (id, t, cl = '') => {
    if (!t) return; let x = Z.cx, y = Z.myT + 6; const c = Z.cre.find(c => c.id === id);
    if (c) { x = c.xT; y = Z.myT - (zc > .9 ? 156 : 146); } else if (id !== 'mendax' && id !== 'bocca') return;
    const e = document.createElement('div'); e.className = 'nuvola ' + cl; e.textContent = t; e.style.top = cssY(y) + 'px'; e.dataset.di = id; $('#nuvole').append(e);
    const X = cssY(x), m = e.offsetWidth / 2 + 8, L = Math.max(m, Math.min(w - m, X)); e.style.left = L + 'px'; e.style.setProperty('--p', Math.max(-m + 24, Math.min(m - 24, X - L)) + 'px');
    for (const v of document.querySelectorAll('.nuvola')) if (v !== e && (v.dataset.di === id || Math.abs(parseFloat(v.style.left) - L) < (v.offsetWidth + e.offsetWidth) / 2 + 6)) v.remove();     // due nuvolette non si coprono mai setTimeout(() => e.remove(), cl.includes('lunga') ? 3400 : 2400);
  };
  const riparti = (e, cl) => { e.classList.remove(cl); void e.offsetWidth; e.classList.add(cl); };
  T.fatto = (ic, t, alt) => { const e = $('#fatto'); e.innerHTML = (ic ? icona(ic) : '') + `<span>${t}</span>`; e.style.top = cssY(alt ?? (S && S.fase === 'bocca' && aperto ? Z.myT + T.spalanca() + 34 : Z.myT - 34)) + 'px'; riparti(e, 'su'); };
  T.avviso = t => { const e = $('#avviso'); e.textContent = t; riparti(e, 'su'); };
  T.strilla = (t, p) => { const e = $('#strillo'); e.innerHTML = `<h1>${t}</h1>${p ? `<p>${p}</p>` : ''}`; e.style.top = cssY(Z.myT - 40) + 'px'; riparti(e, 'su'); };
  T.lampo = (bianco) => { const e = $('#lampo'); e.classList.toggle('bianco', !!bianco); riparti(e, 'su'); };

  // ---------- il pannello: fame, carte, oggetti, pulsanti ----------
  const pannello = () => {
    const m = g(); if (!m) return; const F = R.FAME[S.fame], buio = S.capriccio === 'buio', u = S.ultima, mio = S.fase === 'turno' && S.turno === io && !m.fuori;
    scrivi('#detto', detto(m, u, mio));
    if (F) {
      const tr = Math.max(0, S.dich - S.detto), n = Math.min(S.detto, 18); $('#fame').className = F.col;
      scrivi('#fame', `<i class="gemma"></i><span class="cosa"><b>Vuole ${F.tante}</b><small>${F.come}</small></span><span class="conto">${buio ? 'al buio<br>niente conti' : `<span class="palline ${n + tr > 11 ? 'fitte' : ''}">${Array.from({ length: n + Math.min(tr, 4) }, (_, i) => `<i class="${i >= n ? 'troppe' : i < S.dich ? 'si' : ''}"></i>`).join('')}</span>${tr ? `<span class="r">dichiarate ${S.dich} su ${S.detto}!</span>` : `dichiarate ${S.dich} su ${S.detto}`}`}</span>`);
    }
    if (m.fuori || m.attende) { fantasma(m, u); return; }
    // le carte: si rifanno solo se cambiano davvero
    const k = S.giro + '|' + S.fame + '|' + m.mano.map(c => c.i).join() + '|' + (m.vista || []).join(); scelte = new Set([...scelte].filter(i => m.mano.some(c => c.i === i)));
    if (k !== manoVista) { const nuova = manoVista.split('|')[0] !== String(S.giro); manoVista = k; scrivi('#mano', m.mano.map((c, j) => { const ok = R.buona(S, c); return `<button class="carta ${ok ? 'ok' : ''} ${nuova ? 'entra' : ''} ${(m.vista || []).includes(c.i) ? 'vista' : ''}" data-c="${c.i}" style="${nuova ? `animation-delay:${j * 70}ms` : ''}" aria-label="${c.v}, ${ok ? 'giusta' : 'falsa'}">${cartaH(c)}<span class="t">${ok ? 'giusta' : 'falsa'}</span></button>`; }).join('')); $('#mano')._h = ''; if (nuova) suona('dai'); }
    const b = S.capriccio === 'buio' && 0; for (const e of document.querySelectorAll('#mano .carta')) { const su = scelte.has(+e.dataset.c); e.classList.toggle('su', su); e.setAttribute('aria-pressed', su); }
    $('#mano').classList.toggle('ferma', !mio);
    scrivi('#mia', `<div id="vita">${ditaH(ditaVis[io] ?? m.dita, m.max)}<button id="furbo" data-az="furbo" aria-label="Carte false passate: ${m.furbo} su 3">${icona('lingua')}${[0, 1, 2].map(i => `<u class="${i < m.furbo ? 'si' : ''}"></u>`).join('')}</button></div><div class="zaino">${zaino(m)}</div>`);
    scrivi('#azioni', azioni(m, u, mio));
  };
  const SMILE = '<svg viewBox="0 0 11 11" style="width:62%;height:62%;fill:#ffce60" shape-rendering="crispEdges"><path d="M3 0h5v1h1v1h1v1h1v5h-1v1H9v1H8v1H3v-1H2V9H1V8H0V3h1V2h1V1h1zM3 3v2h1V3zm4 0v2h1V3zM2 6v1h1v1h1v1h3V8h1V7h1V6H8v1H3V6z" fill-rule="evenodd"/></svg>';
  const zaino = m => (S.modo === 'amici' ? `<button class="puo smorfia" data-az="smorfie" aria-label="Fai una smorfia">${SMILE}</button>` : '') + m.ogg.map(k => `<button class="${R.puoUsare(S, m, k) ? 'puo' : ''}" data-az="ogg:${k}" aria-label="${R.OGG[k].n}">${icona(R.OGG[k].ic)}</button>`).join('') + (m.ogg.length < 2 ? '<span class="vuoto"></span>'.repeat(2 - m.ogg.length) : '');
  const detto = (m, u, mio) => {
    if (mira) return `<span class="o">${R.OGG[mira].n}: tocca chi scegli.</span> <button class="g" data-az="annullaMira" style="text-decoration:underline">Annulla</button>`;
    if (S.fase === 'fame') return ''; if (S.fase !== 'turno') return ''; if (m.fuori) return '';
    if (S.duello && !u) return S.dubbio ? 'Tocca a te.' : `Mendax dice: <b class="o">${S.detto} su ${S.tot}</b>. Sarà vero?`;
    if (!u) return mio ? 'Tocca a te: scegli le carte da darle.' : `Comincia ${nomeDi(chi(S.turno))}.`;
    if (u.da === io) return u.finito ? 'Hai finito le carte! Se nessuno ti accusa, vinci la mano.' : 'Vediamo se ci cascano…';
    const n = nomeDi(chi(u.da)); if (u.fumo) return `C’è fumo: la giocata di ${n} non si può accusare.`;
    if (m.muto) return `${n} giura: ${R.dice(S.fame, u.n).toLowerCase()}. Tu hai le manette.`;
    if (u.finito) return `<span class="r">${n} ha finito le carte!</span> Se passa, un dente a testa.`;
    return `<b class="o">${n}</b> giura: ${R.dice(S.fame, u.n).toLowerCase()}. Ci credi?`;
  };
  const azioni = (m, u, mio) => {
    if (S.fase !== 'turno') return `<button class="b piano" disabled>${S.fase === 'fame' ? 'La Bocca sceglie…' : '…'}</button>`;
    const acc = R.puoAccusare(S, m), dub = R.puoDubitare(S, m), lim = R.limiti(S, m), n = scelte.size, F = R.FAME[S.fame], BUG = `<button class="b acc" data-az="${dub ? 'dubita' : 'accusa'}">Bugiardo!</button>`;
    if (u && u.finito && u.da !== io) return acc ? `<button class="b piano" data-az="credo" ${m.credo === u.q ? 'disabled' : ''}>Lascia passare</button>${BUG}` : `<button class="b piano" data-az="credo" ${m.credo === u.q ? 'disabled' : ''}>Lascia passare</button>`;
    if (mio) {
      const vere = [...scelte].filter(i => R.buona(S, m.mano.find(c => c.i === i))).length, troppo = n > lim.max, poco = n < lim.min;
      const testo = !n ? (acc || dub ? 'Scegli le carte' : `Scegli ${lim.min === lim.max ? (lim.min === 1 ? 'una carta' : lim.min + ' carte') : lim.min === 1 ? `da 1 a ${lim.max} carte` : `${lim.min} o ${lim.max} carte`}`) : poco ? 'Ne serve un’altra' : `Giura: ${R.dice(S.fame, n).toLowerCase()}`;
      const sotto = n && !poco && !troppo ? (vere === n ? '<small>è la verità</small>' : `<small>è una bugia${vere ? `: ${n - vere === 1 ? 'una è falsa' : n - vere + ' sono false'}` : ''}</small>`) : '';
      return `<button class="b si" data-az="gioca" ${!n || poco || troppo ? 'disabled' : ''}>${testo}${sotto}</button>${acc || dub ? BUG : ''}`;
    }
    if (acc) return `<button class="b piano" data-az="credo" ${m.credo === u.q ? 'disabled' : ''}>Ci credo${m.credo === u.q ? '' : '<small>avanti</small>'}</button>${BUG}`;
    const t = chi(S.turno); return `<button class="b piano" disabled>${u && u.da === io && !u.finito ? 'Ti stanno guardando…' : t ? `Tocca a ${nomeDi(t)}…` : '…'}</button>`;
  };
  // chi è fuori vede tutto e può suggerire, anche il falso
  const fantasma = (m, u) => {
    manoVista = ''; const puo = m.fuori && S.fase === 'turno' && u && (m.suss || 0) < u.q;
    scrivi('#detto', S.fase === 'fame' ? '' : m.attende ? 'Entri alla prossima partita.' : u && S.fase === 'turno' ? `Sei un fantasma e vedi tutto. <b class="o">${nomeDi(chi(u.da))}</b> ha dato queste:` : 'Sei un fantasma: vedi tutto, e puoi suggerire.');
    scrivi('#mano', u && !m.attende && S.fase === 'turno' ? u.carte.map(c => `<span class="carta ${u.ok.includes(c.i) ? 'ok' : ''}">${cartaH(c)}<span class="t">${u.ok.includes(c.i) ? 'giusta' : 'falsa'}</span></span>`).join('') : `<span style="--k:calc(var(--u)*2.2);align-self:center">${icona('fantasma')}</span>`);
    scrivi('#mia', ''); scrivi('#azioni', m.attende ? '<button class="b piano" disabled>Stai guardando…</button>' : `<button class="b piano" data-az="suss:vero" ${puo ? '' : 'disabled'}>«È sincero»<small>suggerisci a tutti</small></button><button class="b piano" data-az="suss:mente" ${puo ? '' : 'disabled'}>«Mente!»<small>vero o no, decidi tu</small></button>`);
  };

  // ---------- giocare le carte ----------
  const POSTI = [[0], [-34, 34], [-66, 0, 66]];
  const inghiotti = () => { if (!Z.bocca.length) return; for (const c of Z.bocca) { c.yT = -74; c.via = true; } const l = Z.bocca; setTimeout(() => { Z.bocca = Z.bocca.filter(c => !l.includes(c)); }, 230); };
  const imbocca = (u, dal, subito) => {
    inghiotti(); const n = u.n, posto = i => ({ x: Z.cx + POSTI[n - 1][i] + V.caso(-5, 5), y: 42 + V.caso(-4, 4), r: (i - (n - 1) / 2) * .16 + V.caso(-.1, .1) });
    if (subito) { Z.bocca = Array.from({ length: n }, (_, i) => { const p = posto(i); return { x: p.x, xT: p.x, y: p.y, yT: p.y, r: p.r, rT: p.r }; }); Z.apT = 30; return; }
    Z.vel = 14; Z.apT = 58; for (let i = 0; i < n; i++) { const p = posto(i); V.vola({ da: dal[i] || dal[0], a: [p.x, Z.myT + p.y], d: .40, ritardo: .05 + i * .08, r0: u.da === io ? 0 : V.caso(-2, 2), r1: p.r, z0: u.da === io ? 1.1 * T.u / Z.u : zc * .5, z1: .9, arco: u.da === io ? 46 : 26, dietro: u.da === io, fine: () => { Z.bocca.push({ x: p.x, xT: p.x, y: p.y, yT: p.y, r: p.r, rT: p.r }); suona('carta'); } }); }
    setTimeout(() => { if (Z.bocca.length && aperto && S.fase === 'turno') { Z.apT = 30; Z.occ.giuT = .12; } }, 640);
  };
  const giocata = (u, subito) => {
    const mio = u.da === io, c = Z.cre.find(c => c.id === u.da); let dal = [];
    if (mio) { dal = T.partenza && T.partenza.q ? T.partenza.l : []; if (!dal.length) dal = [[Z.cx, Z.H - 120]]; T.partenza = null; } else if (c) dal = [[c.xT, c.y - 34]]; else dal = [[Z.cx, Z.myT + 60]];
    imbocca(u, dal, subito); if (subito) return; suona('carta');
    if (!mio) { const d = R.dice(S.fame, u.n); V.recita(u.da, 'parla'); Suoni.voce(u.da === 'mendax' ? 'mendax' : (chi(u.da) || {}).cre, 2 + u.n); T.dice(u.da, chi(u.da).bot ? Testi.frase(chi(u.da).cre, 'gioca', d) : d + '!'); if (u.da === 'mendax') { Z.mastica = .5; }
      if (u.tic) q(560, () => { if (u.da === 'mendax') Z.occ.trema = 1.1; else V.recita(u.da, 'tic'); }); }
    if (u.fumo) V.spruzza(Z.cx, Z.myT + 40, 60, { c: [4, 5, 3], g: -40, v: 70, d: 1.6, s: 5, largo: 90, alto: 20 });
  };
  const sguardo = () => { // la Bocca guarda chi sta giocando
    const o = Z.occ, id = S.fase === 'turno' ? S.turno : S.fase === 'bocca' && S.pena ? S.pena.mano : null, c = Z.cre.find(c => c.id === id); if (S.fase === 'bocca') return; o.xT = c ? Math.max(-15, Math.min(15, (c.xT - Z.cx) / 10)) : 0; o.yT = c ? -7 : 8;
  };
  const luci = () => { const f = S.fase, id = f === 'turno' ? (S.ultima && G.ora() - S.ultima.ora < 2300 ? S.ultima.da : S.turno) : f === 'bocca' && S.pena ? S.pena.id : null; for (const c of Z.cre) c.KT = f === 'accusa' || f === 'scopri' ? (S.acc.da === c.id || S.acc.su === c.id ? 1.12 : .55) : f === 'fame' || f === 'finemano' || f === 'sazia' ? .85 : c.id === id ? 1.15 : .82; };

  // ---------- quando cambia la fase ----------
  const base = () => { // com'è la scena, a riposo, in questa fase
    const f = S.fase, bocca = f === 'bocca', b = S.bocca, D = Z.denti; Z.fame = S.fame && f !== 'finemano' ? COL[R.FAME[S.fame].col] : null; Z.buioT = S.capriccio === 'buio' && /^(turno|fame)$/.test(f) ? 1 : 0; Z.bagT = f === 'turno' || f === 'fame' ? .85 : bocca ? .55 : .3; $('#notte').classList.toggle('su', bocca);
    if (!bocca || S.pena.stato === 'entra' || D.k !== b.k) { if (!(bocca && S.pena.stato === 'esito' && S.pena.morso)) { D.k = b.k; D.n = b.n; D.offT = Array.from({ length: b.n }, (_, i) => b.premuti.includes(i) ? 31 : 0); D.rotti = []; } } else D.offT = D.offT.map((x, i) => b.premuti.includes(i) ? 31 : x);
    const nd = ((S.note || {})[io] || []).find(x => x.t === 'denti'); D.sicuri = nd && bocca ? nd.l.filter(i => !b.premuti.includes(i)) : [];
    $('#pannello').classList.toggle('annuncia', f === 'fame'); $('#pannello').classList.toggle('giu', bocca || f === 'accusa' || f === 'scopri' || f === 'sazia' || f === 'finemano' || (f === 'fine')); dentista();
    if (!bocca) { Z.mano.vT = 0; D.mira = -1; miraDente = -1; Suoni.batticuore(0); }
    if (f === 'turno') { Z.occ.suT = .12; Z.occ.iraT = 0; } if (f !== 'scopri' && f !== 'accusa') scrivi('#rivela', ''); if (f !== 'fame') $('#annuncio').classList.remove('su');
  };
  const entra = (e) => { // e = da quanto è cominciata la fase, in ms
    pulisciTimer(); const f = S.fase; base(); luci(); sguardo(); Z.vel = 12;
    if (f === 'fame') {
      const F = R.FAME[S.fame], an = $('#annuncio'); mira = null; ultimaVista = 0; T.fermaCarte = false; Z.bocca = []; Z.apT = 30; Z.occ.suT = .05; Z.occ.iraT = .2; Z.occ.strettaT = 1.3; Z.gemma = 1; an.className = COL[F.col];
      an.innerHTML = `<h2>Ho fame di <b>${F.tante}</b></h2><p>${S.duello ? `«Ce ne sono ${S.detto} su ${S.tot}. Parola mia.»` : `${S.detto} carte su ${S.tot} vanno bene: ${F.come}`}</p>${S.capriccio ? `<div class="cap"><b>${R.CAPRICCI[S.capriccio].n}</b>${R.CAPRICCI[S.capriccio].t}</div>` : ''}`; an.style.top = Math.max(cssY(Z.myT + 6), Math.min(cssY(Z.myT + 46), $('#pannello').offsetTop + $('#mano').offsetTop + 8 * T.u - an.offsetHeight)) + 'px'; an.classList.add('su'); suona('apre'); Suoni.voce('mendax', 4); Suoni.musica(S.duello ? 'duello' : 'tavolo');
      Z.mastica = .55; if (S.duello && S.ticDetto) q(900, () => { Z.occ.trema = 1.2; }); q(1500, () => { Z.apT = 6; });
    }
    if (f === 'turno') {
      Z.occ.strettaT = 1; if (!S.ultima) { Z.apT = 6; if (S.turno === io) { suona('turno'); T.vibra(25); } } else if (S.turno === io && S.ultima) T.vibra(18);
    }
    if (f === 'accusa') {
      const a = S.acc, A = chi(a.da), B = chi(a.su); suona('accusa'); T.vibra([40, 30, 60]); Z.scossa = 9; Z.occ.sgr = 1; Z.occ.suT = 0; Z.apT = 34; mira = null; T.strilla('Bugiardo!', a.da === io ? `Accusi ${nomeDi(B)}` : a.su === io ? `${nomeDi(A)} accusa te` : `${nomeDi(A)} accusa ${nomeDi(B)}`);
      if (a.da !== io) { Suoni.voce(A.cre, 3); V.recita(a.da, 'parla'); } const c = Z.cre.find(c => c.id === a.su); if (c) c.trema = 1.1;
    }
    if (f === 'scopri') scopri(e);
    if (f === 'bocca') bocca(e);
    if (f === 'sazia') {
      const v = chi(S.esito.vince), mio = v.id === io; inghiotti(); Z.mastica = .9; suona('gnam'); q(700, () => suona('rutto')); Z.occ.suT = .5; Z.occ.giuT = .3; q(300, () => { T.strilla(mio ? 'Pancia piena!' : 'Tutto finito!', mio ? 'Hai finito le carte: gli altri premono un dente' : `${nomeDi(v)} ha finito le carte: un dente a testa`); }); if (!mio) q(500, () => { V.recita(v.id, 'parla'); T.dice(v.id, Testi.frase(v.cre, 'ride')); Suoni.voce(v.cre, 4, 1); });
    }
    if (f === 'finemano') { Z.bocca = []; Z.apT = 0; Z.occ.giuT = 0; Z.occ.suT = .12; for (const x of S.gioc) ditaVis[x.id] = x.dita; }
    if (f === 'fine') { for (const x of S.gioc) ditaVis[x.id] = x.dita; Z.apT = 20; Z.bocca = []; q(S.modo === 'solo' ? 700 : 900, () => fine && fine(S)); }
  };

  // ---------- si scoprono le carte ----------
  const scopri = e => {
    const a = S.acc, u = S.ultima, n = a.n; Z.apT = 66; Z.vel = 20; Z.bocca = []; $('#rivela').style.top = cssY(Z.myT - 6) + 'px'; const perde = chi(a.vero ? a.da : a.su), denti = n + (S.capriccio === 'cattiva' ? 1 : 0), D = denti === 1 ? 'un dente' : denti + ' denti';
    const verdetto = () => { const t = a.vero ? (a.detto ? 'Il numero era giusto!' : 'Era la verità!') : (a.detto ? 'Mendax mentiva!' : 'Era una bugia!'); $('#rivela').insertAdjacentHTML('beforeend', `<div class="verdetto"><h2 class="${a.vero ? 'v' : 'r'}">${t}</h2><p>${perde.id === 'mendax' ? `Premi ${D} a Mendax` : perde.id === io ? `Premi ${D}` : `${nomeDi(perde)} preme ${D}`}</p></div>`);
      const bravo = a.vero ? a.su === io : a.da === io, colpa = perde.id === io; suona(bravo ? 'salvo' : colpa ? 'no' : 'giu'); T.vibra(colpa ? [80, 40, 80] : 20); T.scoperto && T.scoperto(S, a, u);
      if (a.su !== io && a.su !== 'mendax' && !a.vero) { const c = Z.cre.find(c => c.id === a.su); if (c) c.trema = 1.4; } if (perde.id !== io && a.vero && a.su !== io) { V.recita(a.su, 'parla'); T.dice(a.su, Testi.frase(chi(a.su).cre, 'ride')); Suoni.voce(chi(a.su).cre, 4, 1); } };
    if (a.detto) { scrivi('#rivela', `<div class="fila"><div class="verdetto" style="margin:0"><p>Aveva detto</p><h2>${S.detto}</h2></div><div class="verdetto" style="margin:0" id="r_num"><p>Sono</p><h2>?</h2></div></div>`); suona('rullo'); q(1000 - e, () => { const x = $('#r_num h2'); if (x) { x.textContent = S.buone; x.className = a.vero ? 'v' : 'r'; } suona(a.vero ? 'vera' : 'falsa'); }); q(1450 - e, verdetto); return; }
    const l = [...u.carte].sort((x, y) => u.ok.includes(y.i) - u.ok.includes(x.i)); scrivi('#rivela', `<div class="fila">${l.map((c, i) => `<div class="sc" id="s${i}" style="animation-delay:${i * 60}ms">${cartaH(null)}</div>`).join('')}</div>`); suona('rutto'); if (e < 200) suona('rullo');
    l.forEach((c, i) => q(520 + i * R.T.carta - e, () => { const x = $('#s' + i); if (!x) return; x.classList.add('gira'); setTimeout(() => { const ok = u.ok.includes(c.i); x.innerHTML = cartaH(c) + `<span class="bollo ${ok ? '' : 'no'}">${ok ? 'giusta' : 'falsa'}</span>`; x.classList.remove('gira'); suona(ok ? 'vera' : 'falsa'); if (!ok) { Z.scossa = 4; } }, 150); suona('scopri'); }));
    q(520 + n * R.T.carta - 120 - e, verdetto);
  };

  // ---------- la mano nella Bocca ----------
  const miaMano = () => S.fase === 'bocca' && S.pena.stato === 'scegli' && S.pena.mano === io;
  const dentista = () => {
    const D = $('#dentista'), on = S.fase === 'bocca'; D.hidden = !on; if (!on) { $('#targhe').style.visibility = ''; return; } $('#targhe').style.visibility = 'hidden';
    const p = S.pena, P = chi(p.id), mio = p.mano === io, contro = p.id === 'mendax', lib = R.liberi(S).length, m = g(), n = p.n, dd = n === 1 ? 'un dente' : n + ' denti', guarda = !mio;
    const h2 = contro ? `Premi ${dd} a Mendax` : p.id === io ? `Premi ${dd}` : `${nomeDi(P)} preme ${dd}`, sotto = contro ? `Ne ha ${lib}: uno è marcio. Trovalo!` : `${lib === 1 ? 'Ne è rimasto uno: è quello marcio' : `Ne restano ${lib}, uno è marcio`}${p.motivo === 'boomerang' ? '. Colpa del boomerang' : ''}`;
    if (p.stato !== 'esito') scrivi('#dentista .cima', `<h2>${h2}</h2><p>${sotto}</p>`);
    const ogg = mio && m ? m.ogg.filter(k => R.OGG[k].q === 'd' && R.puoUsare(S, m, k)) : [];
    scrivi('#dentista .basso', mira ? `<p><span class="o">${R.OGG[mira].n}: chi preme al posto tuo?</span></p><div class="zaino" style="flex-wrap:wrap">${R.bersagli(S, m, mira).map(x => `<button class="puo" data-az="chi:${esc(x.id)}" style="width:auto;padding:0 calc(var(--u)*12)">${esc(x.nome)}</button>`).join('')}</div><button class="b piano" data-az="annullaMira">Annulla</button>`
      : miaMano() ? `<div class="zaino">${ogg.map(k => `<button class="puo" data-az="ogg:${k}" aria-label="${R.OGG[k].n}">${icona(R.OGG[k].ic)}</button>`).join('')}</div><button class="b acc" data-az="premi" ${miraDente < 0 ? 'disabled' : ''}>${miraDente < 0 ? 'Tocca un dente' : 'Premi questo dente'}</button>`
        : guarda && p.stato !== 'esito' && S.lanci !== false ? `<p>${p.id === 'mendax' ? '' : 'Intanto tiragli qualcosa'}</p><div class="lanci">${[['pomodoro', 0], ['uovo', 1], ['torta', 2], ['cuore', 3], ['ragno', 4]].map(([k, i]) => `<button data-az="tira:${i}" aria-label="${k}">${icona(k)}</button>`).join('')}</div>` : '');
  };
  const spostaMano = (i, forte) => { const p = V.posDente(i), y = V.puntaDente(i) + (Z.denti.off[i] || 0); Z.mano.xT = p.x + 23; Z.mano.yT = y + 146 + (forte ? 4 : 13); Z.occ.xT = Math.max(-15, Math.min(15, (p.x - Z.cx) / 8)); Z.occ.yT = 13; };
  T.puntaDente = (i, daFuori) => { // si sceglie un dente, senza ancora premerlo
    if (!S || S.fase !== 'bocca' || !R.liberi(S).includes(i)) return; if (i === miraDente && !daFuori) return; miraDente = i; Z.denti.mira = i; spostaMano(i); if (!daFuori) { suona('mira'); G.mostraMira && G.mostraMira(i); dentista(); }
  };
  const bocca = e => {
    const p = S.pena, P = chi(p.id), M = chi(p.mano), m = Z.mano, contro = p.id === 'mendax';
    if (p.stato === 'entra' || e > 60 && !m.vT) { inghiotti(); Z.apT = T.spalanca(); Z.linguaT = 0; Z.occ.suT = .2; Z.occ.giuT = .22; Z.occ.iraT = .9; m.pal = M.id === io ? G.miaMano() : M.pelle && M.pelle !== 'ossa' && V.MANI[M.pelle] ? M.pelle : V.MANI[M.cre] ? M.cre : 'ossa'; m.n = Math.max(0, Math.min(3, M.dita + (p.stato === 'esito' && p.morso && !contro && !p.guanto ? 1 : 0))); m.vT = 1; m.xT = Z.cx + 23; m.yT = Z.myT + T.spalanca() + 46; m.x = Z.cx + 23; m.y = m.yT + 120; miraDente = -1; Z.denti.mira = -1; suona('apre'); Suoni.musica('bocca'); if (!contro && p.id !== io) { const c = Z.cre.find(c => c.id === p.id); if (c) { c.trema = .8; } } }
    if (p.stato === 'scegli') {
      Suoni.batticuore(p.mano === io ? (R.liberi(S).length <= 3 ? 520 : 720) : 1050); miraDente = -1; Z.denti.mira = -1; dentista(); if (p.mano === io) { T.vibra(20); m.yT = Z.myT + T.spalanca() + 30; }
      else if (M.bot || !M.on) { const l = R.liberi(S), giro = () => { if (S.fase !== 'bocca' || S.pena.stato !== 'scegli') return; const i = R.scegli(l); Z.denti.mira = i; spostaMano(i); q(420 + Math.random() * 380, giro); }; giro(); }
    }
    if (p.stato === 'esito') esito(p, P, M, e, contro);
  };
  const esito = (p, P, M, e, contro) => {
    Suoni.batticuore(0); const i = p.dente, m = Z.mano, ma = p.mano === io; if (i === null) return; Z.denti.mira = i; spostaMano(i); dentista();
    if (!p.morso) { q(230 - e, () => { spostaMano(i, true); m.spinta = 15; Z.denti.offT[i] = 31; Z.denti.mira = -1; suona('clic'); T.vibra(30); Z.scossa = 2; Z.mastica = .18; }); q(420 - e, () => { m.spinta = 0; m.yT += 40; if (contro) T.fatto('dente', 'Sano. Mendax ride.', Z.myT + 60); else if (ma) { suona('salvo'); } if (contro) Suoni.voce('mendax', 4, 1); else if (!ma && Math.random() < .6) { T.dice(p.id, Testi.frase(P.cre, 'salvo')); Suoni.voce(P.cre, 2); } scrivi('#dentista .cima', `<h2 class="v">${contro ? 'Dente sano' : 'Salvo!'}</h2><p>${p.n > 0 ? `Ancora ${p.n === 1 ? 'uno' : p.n}` : 'Per questa volta'}</p>`); }); return; }
    if (contro) { q(230 - e, () => { spostaMano(i, true); m.spinta = 15; Z.denti.rotti = [i]; Z.denti.mira = -1; suona('martello'); suona('dente'); T.lampo(true); Z.scossa = 14; Z.occ.sgr = 1; Z.occ.trema = 1.5; const d = V.posDente(i); V.spruzza(d.x, d.y + 30, 34, { c: [6, 7, 24, 15], v: 190, d: 1.1, s: 3 }); T.vibra([30, 30, 120]); Suoni.voce('mendax', 6, -1); T.dice('mendax', Testi.frase('mendax', 'morso'), 'acc'); ditaVis.mendax = P.dita; targhe(); scrivi('#dentista .cima', `<h2 class="v">Dente marcio!</h2><p>${P.dita > 0 ? `A Mendax ${P.dita === 1 ? 'resta una vita' : 'restano ' + P.dita + ' vite'}` : 'Mendax è finito!'}</p>`); }); q(700, () => { m.spinta = 0; m.vT = 0; }); return; }
    // il morso
    q(230 - e, () => { spostaMano(i, true); m.spinta = 12; Z.denti.offT[i] = 12; });
    q(330 - e, () => { Z.vel = 70; Z.apT = -6; m.scatto = true; m.spinta = 0; m.yT = Z.myT + 14; m.trema = 1.2; Z.scossa = 16; Z.occ.sgr = 1; Z.occ.iraT = 1; Z.denti.mira = -1; suona('morso'); T.lampo(); T.vibra([200, 60, 120]); V.spruzza(Z.cx + (m.xT - Z.cx) * .8, Z.myT + 20, 40, { c: [6, 7, 24, 5], v: 210, d: .9, s: 3 }); scrivi('#dentista .cima', '<h2 class="r">GNAM!</h2><p>Era quello marcio</p>'); });
    q(1000 - e, () => { Z.mastica = .5; suona('gnam'); });
    q(1650 - e, () => { Z.vel = 9; Z.apT = 74; m.scatto = false; m.trema = .9; if (!p.guanto) m.n = Math.max(0, m.n - 1); m.yT = Z.myT + 170; ditaVis[p.id] = P.dita; targhe(); pannello(); if (p.guanto) { suona('guanto'); T.fatto('guanto', p.id === io ? 'Il guanto ti salva il dito!' : `Il guanto salva ${nomeDi(P)}!`, Z.myT + 60); } else { suona('osso'); V.vola({ osso: true, da: [m.xT - 23, Z.myT + 30], a: [Z.cx, Z.myT + 60], d: .8, arco: 120, z0: 1.4, z1: 1, fine: () => { suona('gulp'); Z.mastica = .3; } }); } if (!p.guanto) scrivi('#dentista .cima', `<h2 class="r">${P.dita > 0 ? (p.id === io ? 'Un dito in meno' : `${nomeDi(P)} perde un dito`) : p.id === io ? 'Hai finito le dita' : `${nomeDi(P)} è fuori!`}</h2><p>${P.dita > 0 ? Testi.dallaBocca('morso') : p.id === io ? 'La Bocca se le tiene tutte' : S.modo === 'amici' ? 'Adesso è un fantasma' : 'Finito nella criniera'}</p>`); if (p.id !== io) { T.dice(p.id, Testi.frase(P.cre, 'morso'), 'acc'); Suoni.voce(P.cre, 4, -1); const c = Z.cre.find(c => c.id === p.id); if (c) { c.trema = 1.5; c.salto = 1; } } });
    q(2500 - e, () => { m.vT = 0; Z.apT = 24; Z.occ.suT = .5; Z.occ.giuT = .4; Z.occ.iraT = 0; });
  };

  // ---------- le cose successe ----------
  const cosa = e => {
    const a = chi(e.a || e.da), n = nomeDi(a), mio = a && a.id === io, su = chi(e.su), suMe = e.su === io;
    if (e.t === 'ogg') {
      const o = R.OGG[e.k], N = mio ? 'Usi' : `${n} usa`, S_ = { spioncino: 'spia', lingua: 'lingua', pupazzo: 'molla', manette: 'ferro', ruota: 'ruota', fumo: 'fumo', dado: 'dado', martelletto: 'martello', dente: 'dente', salvagente: 'guanto', boomerang: 'lancio' }[e.k]; suona('ogg'); q(120, () => suona(S_)); const note = (S.note || {})[io] || [];
      let t = `${N} ${o.n.toLowerCase()}`; const c = su && Z.cre.find(c => c.id === su.id); if (e.k === 'pupazzo') { t = `${suMe ? 'Ti è caduta una carta' : `A ${nomeDi(su)} cade una carta`}: tutti la vedono`; if (c) { c.trema = 1; c.salto = 1; } } if (e.k === 'manette') t = `${suMe ? 'Hai le manette' : `${nomeDi(su)} ha le manette`}: niente accuse in questa mano`; if (e.k === 'ruota') { t = `Cambia tutto: adesso vuole ${R.FAME[e.fame].tante}`; Z.gemma = 1; inghiotti(); manoVista = S.giro + '|'; } if (e.k === 'dado') t = mio ? 'Hai carte nuove' : `${n} ha cambiato le sue carte`; if (e.k === 'martelletto') t = `${mio ? 'Hai rotto' : `${n} ha rotto`} un dente sicuro: ne restano ${R.liberi(S).length}`; if (e.k === 'fumo') t = mio ? 'La tua prossima giocata non si può accusare' : `${n} si nasconde nel fumo`; if (e.k === 'boomerang') t = `Un dente lo preme ${suMe ? 'tu' : nomeDi(su)}`.replace('lo preme tu', 'lo premi tu');
      if (e.k === 'salvagente') t = `${mio ? 'Premi' : `${n} preme`} un dente in meno`; if (e.k === 'dente') { t = mio ? 'Quelli verdi sono sicuri' : `${n} vede due denti sicuri`; } if (mio && e.k === 'spioncino') { const s = note.filter(x => x.t === 'spia').pop(); if (s) { q(150, () => T.sbircia(s)); return; } } if (mio && e.k === 'lingua') { const s = note.filter(x => x.t === 'lingua').pop(); if (s) t = `${nomeDi(su)} confessa: ha ${s.n} ${s.n === 1 ? 'carta giusta' : 'carte giuste'}`; V.recita(su.id, 'parla'); } T.fatto(o.ic, t);
    }
    if (e.t === 'furbo') { suona('furbo'); T.fatto(e.k ? R.OGG[e.k].ic : 'lingua', mio ? `Tre carte false passate! ${e.k ? 'La Bocca ti regala: ' + R.OGG[e.k].n.toLowerCase() : 'La Bocca applaude'}` : `${n} vi ha fregati tre volte: la Bocca ${e.k ? 'gli fa un regalo' : 'applaude'}`); }
    if (e.t === 'regalo' && mio) q(e.morso ? 400 : 1700, () => { suona('premio'); T.fatto(R.OGG[e.k].ic, e.morso ? `Per il disturbo, la Bocca ti lascia: ${R.OGG[e.k].n.toLowerCase()}` : `Regalo: ${R.OGG[e.k].n.toLowerCase()}`); });
    if (e.t === 'fuori' && !mio) q(200, () => { ditaVis[e.a] = 0; targhe(); });
    if (e.t === 'sussurro') { suona('fantasma'); T.dice(e.da, e.x === 'mente' ? '«Mente!»' : '«È sincero»', 'sp lunga'); if (mio) T.fatto('fantasma', e.x === 'mente' ? 'Hai sussurrato: «Mente!»' : 'Hai sussurrato: «È sincero»'); }
    if (e.t === 'lento' && mio) T.avviso('Tempo scaduto: ha giocato la Bocca per te');
    if (e.t === 'entra') T.fatto(null, `${esc(e.nome)} è al tavolo`);
  };
  T.sbircia = s => { suona('scopri'); const e = $('#fatto'); e.innerHTML = `<span style="--k:calc(var(--u)*.8)">${cartaH(s.c)}</span><span>Hai sbirciato questa:<br><b class="${s.ok ? 'v' : 'r'}" style="font-size:1.3em">${s.ok ? 'è giusta' : 'è falsa!'}</b></span>`; e.style.top = cssY(Z.myT - 60) + 'px'; riparti(e, 'su'); };

  // ---------- da fuori ----------
  T.apri = (st, id, quandoFinisce) => { S = st; io = id; fine = quandoFinisce; aperto = true; faseVista = ''; evVisto = S.nev; ultimaVista = S.ultima ? S.ultima.q : 0; scelte.clear(); manoVista = ''; ditaVis = {}; for (const x of S.gioc) ditaVis[x.id] = x.dita; colpoVisto = (g() && g().colpo || {}).q || 0; mira = null; Z.cre = []; Z.bocca = []; Z.voli = []; Z.part = []; Z.facciaT = 1; Z.occ.xT = Z.occ.yT = 0; T.mossoUnaVolta = false; $('#gioco').hidden = false; posiziona(true); T.aggiorna(st); if (S.ultima) imbocca(S.ultima, [], true); };
  T.chiudi = () => { aperto = false; pulisciTimer(); $('#gioco').hidden = true; Z.cre = []; Z.bocca = []; Z.mano.vT = Z.mano.v = 0; Z.buioT = 0; Suoni.batticuore(0); scrivi('#rivela', ''); $('#annuncio').classList.remove('su'); $('#nuvole').innerHTML = ''; };
  T.aggiorna = st => {
    if (!aperto) return; S = st; const k = S.giro + '|' + S.fase + '|' + S.t0 + '|' + (S.pena ? S.pena.k + S.pena.stato : ''), e = Math.max(0, G.ora() - S.t0);
    if (!ditaVis[io] && g()) ditaVis[io] = g().dita; posiziona(false); const nuovi = (S.ev || []).filter(x => x.n > evVisto); evVisto = S.nev;
    if (S.fase === 'turno' && S.ultima && S.ultima.q !== ultimaVista) { const u = S.ultima; ultimaVista = u.q; giocata(u, G.ora() - u.ora > 1500); if (u.da === io) scelte.clear(); } if (S.fase === 'turno' && !S.ultima) { ultimaVista = 0; if (Z.bocca.length) inghiotti(); }
    if (k !== faseVista) { faseVista = k; entra(e); } else { base(); luci(); }
    targhe(); pannello(); $('#titolo').textContent = S.modo === 'solo' ? (S.guida ? 'Prova' : S.duello ? 'Il duello' : `Tavolo ${S.tavolo + 1} di 3 · ${R.TAVOLI[S.tavolo].n}`) : `Mano ${S.giro}`;
    for (const x of nuovi) cosa(x);
    const m = g(); if (m && m.colpo && m.colpo.q !== colpoVisto) { colpoVisto = m.colpo.q; if (!nuovi.some(x => x.t === 'furbo' && x.a === io)) q(250, () => { suona('furbo'); T.fatto('lingua', `Bugia passata! ${m.colpo.n === 1 ? 'Una carta falsa' : m.colpo.n + ' carte false'} in pancia`); }); }
  };
  // la barra del tempo e le luci, a ogni fotogramma
  T.ogni = () => { if (!aperto || !S) return; const o = $('#orologio'), t = S.fase === 'turno' && S.turno === io && S.scade ? S.scade - G.ora() : 0, d = S.capriccio === 'fretta' ? R.T.fretta : R.T.turno; o.hidden = !(t > 0); if (t > 0) { o.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, t / d))})`; const s = Math.ceil(t / 1000); if (s <= 4 && s !== T.ultimoTic) { T.ultimoTic = s; suona('tic'); } } if (S.fase === 'turno') luci(); };

  // ---------- tocchi ----------
  T.tocca = {
    carta: i => { const m = g(); if (!m || S.fase !== 'turno' && S.fase !== 'fame' || m.fuori) return; const lim = R.limiti(S, m); if (scelte.has(i)) { scelte.delete(i); suona('giu'); } else { if (scelte.size >= lim.max) { if (lim.max === 1) scelte.clear(); else { suona('no'); T.avviso(`Al massimo ${lim.max} carte per volta`); return; } } scelte.add(i); suona('alza'); } pannello(); T.dopoScelta && T.dopoScelta([...scelte]); },
    gioca: () => { const m = g(), l = [...scelte]; if (!l.length || S.fase !== 'turno' || S.turno !== io) return; const r = $('#palco').getBoundingClientRect(); T.partenza = { q: 1, l: l.map(i => { const e = document.querySelector(`.carta[data-c="${i}"]`); if (!e) return [Z.cx, Z.H - 100]; const b = e.getBoundingClientRect(); return [virt(b.left - r.left + b.width / 2), virt(b.top - r.top + b.height * .45)]; }) }; if (!G.mossa({ t: 'gioca', c: l })) T.partenza = null; },
    accusa: () => { if (S.ultima) G.mossa({ t: 'accusa', q: S.ultima.q }); }, dubita: () => G.mossa({ t: 'dubita' }), credo: () => { if (S.ultima) G.mossa({ t: 'credo', q: S.ultima.q }); },
    premi: () => { if (miaMano() && miraDente >= 0) G.mossa({ t: 'dente', x: miraDente }); }, suss: x => G.mossa({ t: 'sussurro', x }),
    ogg: k => { const m = g(), o = R.OGG[k], ok = R.puoUsare(S, m, k), quando = { t: 'Si usa quando tocca a te, prima di dare le carte.', a: 'Si usa quando un avversario ha appena giocato.', ta: 'Si usa durante i turni.', d: 'Si usa quando hai la mano nella Bocca.', s: 'Funziona da solo, quando serve.' }[o.q]; G.foglio(`<div class="pezzo">${icona(o.ic)}</div><h2 class="o">${o.n}</h2><p>${o.t}</p>${ok ? `<button class="b si" data-az="usa:${k}">Usa adesso</button><button class="b piano" data-az="chiudi">Non ancora</button>` : `<p class="g">${quando}</p><button class="b piano" data-az="chiudi">Ho capito</button>`}`, true); },
    usa: k => { G.chiudiFoglio(); if (!g() || !R.puoUsare(S, g(), k)) { suona('no'); return T.avviso('Troppo tardi: il momento è passato'); } if (R.OGG[k].su) { const b = R.bersagli(S, g(), k); if (!b.length) return T.avviso('Non c’è nessuno su cui usarlo'); if (b.length === 1) return G.mossa({ t: 'ogg', k, su: b[0].id }); mira = k; if (S.fase === 'bocca') { $('#dentista .basso')._h = ''; dentista(); } targhe(); pannello(); } else G.mossa({ t: 'ogg', k }); },
    annullaMira: () => { mira = null; targhe(); pannello(); dentista(); },
    chi: id => { if (mira) { const k = mira, ok = R.bersagli(S, g(), k).some(x => x.id === id); if (!ok) return; mira = null; G.mossa({ t: 'ogg', k, su: id }); targhe(); pannello(); return; } G.scheda && G.scheda(id); },
    furbo: () => G.foglio(`<div class="pezzo">${icona('lingua')}</div><h2 class="o">Lingua biforcuta</h2><p>Ogni carta falsa che nessuno scopre riempie una tacca. <b class="o">Alla terza la Bocca ti regala un oggetto.</b></p><p>Se ti scoprono, riparti da zero.</p><button class="b piano" data-az="chiudi">Ho capito</button>`, true),
  };
  // trascinare o toccare sulla tela: sceglie il dente
  T.punta = (x, y, giu) => { if (!aperto || !S || !miaMano() || mira) return false; const vx = virt(x), vy = virt(y); if (vy < Z.my - 40) return false; let b = -1, bd = 1e9; for (const i of R.liberi(S)) { const d = Math.abs(V.posDente(i).x - vx); if (d < bd) { bd = d; b = i; } } if (b < 0 || bd > 60) return false; if (giu && b === miraDente && G.ora() - (T.toccoPrima || 0) < 420) { T.tocca.premi(); return true; } if (giu) T.toccoPrima = G.ora(); T.puntaDente(b); return true; };
  T.tasto = d => { if (!miaMano()) return; const l = R.liberi(S), i = l.indexOf(miraDente); T.puntaDente(l[(i + d + l.length) % l.length]); };
  T.tira = (k, daId, suId) => { // pomodori e compagnia
    const su = Z.cre.find(c => c.id === suId), da = Z.cre.find(c => c.id === daId), a = su ? [su.xT, su.y - 66 * su.z] : [Z.cx + V.caso(-60, 60), Z.H * .55], p = da ? [da.xT, da.y - 50] : [Z.cx + V.caso(-90, 90), Z.H + 20]; suona('lancio');
    V.vola({ cosa: k, da: p, a, d: .5, arco: 90, z0: da ? .6 : 1.2, z1: su ? .8 : 1.9, fine: () => { const C = [[14, 15, 16], [24, 12, 7], [9, 6, 7], [14, 16, 17], [0, 25, 26]][k]; if (k === 3) { suona('cuore'); V.spruzza(a[0], a[1], 16, { c: [16, 17, 15], g: -60, v: 60, d: 1.1, s: 3 }); } else if (k === 4) { suona('ragno'); } else { suona('splat'); V.spruzza(a[0], a[1], 18, { c: C, v: 120 }); } if (su) { su.trema = .6; if (k < 3) su.bagna = { t: 0, x: V.caso(-14, 14), y: V.caso(-10, 10), c: C, s: V.caso(0, 6) }; } else if (suId === io && k < 3) { T.vibra(60); G.sporca && G.sporca(k); } } });
  };
  T.scelte = scelte; T.stato = () => S; T.rifai = () => { manoVista = ''; $('#mano')._h = ''; $('#azioni')._h = ''; if (aperto) T.aggiorna(S); };
  T.svuota = () => { scelte.clear(); };
})(window.Tavolo = {});
