/* ORCUS, il tavolo: mostra a che punto è la partita e raccoglie le tue mosse. Vale da soli e con gli amici.
   Ogni volta che la partita cambia fase, qui parte la scena di quella fase. Se il telefono è rimasto indietro, salta al punto giusto. */
(function (T) {
  'use strict';
  const $ = T.$ = s => document.querySelector(s), esc = T.esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), suona = (...a) => Suoni.suona(...a);
  let S = null, io = 'io', op = {}, passo = -1, prima = null, scelte = new Set(), attese = [], chiaveMano = '', aperto = false, blocco = null, viste = null, pensieri = 0;
  T.scarto = 0; const adesso = () => Date.now() - T.scarto, chi = id => S.gioc.find(g => g.id === id), me = () => chi(io), amici = () => S.modo === 'amici', nome = g => g.id === io ? 'Tu' : g.nome;
  const poi = (ms, f) => { if (ms <= 0) return f(); attese.push(setTimeout(f, ms)); }, ferma = () => { attese.forEach(clearTimeout); attese = []; };
  const metti = (s, h) => { const e = typeof s === 'string' ? $(s) : s; if (e.__h !== h) { e.__h = h; e.innerHTML = h; } return e; }; T.metti = metti; const on = (s, v) => $(s).classList.toggle('on', !!v);
  T.stato = () => S; T.simbolo = c => R.SIMB[c]; const im = c => `<img src="${V.base}s_${R.SIMB[c]}.webp" alt="">`, imb = c => `<img src="${V.base}b_${R.SIMB[c]}.webp" alt="">`; T.im = im; T.imb = imb;
  T.avviso = (t, ms = 2300) => { const a = $('#avviso'); a.textContent = t; a.classList.add('on'); clearTimeout(T._a); T._a = setTimeout(() => a.classList.remove('on'), ms); };

  // ---------- misure: tutto si adatta allo schermo, la figura prende quello che resta ----------
  T.misura = () => {
    const W = innerWidth, H = innerHeight, u = Math.min(1.75, Math.max(.60, Math.min(W / 390, H / 770))); document.documentElement.style.setProperty('--u', u.toFixed(4) + 'px'); T.u = u; const p = $('#palco'), cs = getComputedStyle(p), su = parseFloat(getComputedStyle($('#alto')).top) || 0; void cs;
    const np = amici_() ? S.gioc.filter(g => !g.attende).length : 0, fila = !np ? 0 : np < 6 ? 90 : 74; document.documentElement.style.setProperty('--pz', np && np < 6 ? 54 : 38); document.documentElement.style.setProperty('--fila', `calc(var(--u) * ${fila})`); const giu = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--giuPx')) || 0; V.zona(su + (74 + fila) * u, H - giu - 372 * u); V.misura(); T.fossaPosti();
  };
  const amici_ = () => aperto && S && amici();

  // ---------- pezzi fissi ----------
  const insegna = () => metti('#insegna', S.vuole < 0 ? '' : `<span>Orcus vuole</span><b>${X.VUOLE[S.vuole]}</b>${imb(S.vuole)}`);
  const ditaMie = () => { const g = me(); if (!g) return metti('#dita', ''); const n = Math.max(op.ditaMax || 3, g.dita), h = [...Array(n).keys()].map(i => `<i class="dito ${i < g.dita ? '' : 'no'}"></i>`).join(''), e = $('#dita'); if (e && !e.__ferma) { metti(e, h); e.setAttribute('aria-label', `Ti restano ${g.dita} dita`); } };
  T.ditaMie = ditaMie; const chiMostro = () => { if (!amici()) return chi('lui'); if (S.fase === 'dubbio' || S.fase === 'svela') return chi(S.ult.chi); if (S.fase === 'gioca' && S.t !== io) return chi(S.t); return null; };
  const lui = (umore = null, frase = '') => {
    const g = chiMostro(); if (!g) return metti('#lui', ''); const n = g.c.length; metti('#lui', `<b>${esc(g.id === io ? 'Tu' : g.nome)}</b>${(op.vite || 1) > 1 && !amici() ? `<span class="vite" aria-label="gli restano ${g.dita} vite">${[...Array(op.vite).keys()].map(i => `<i class="${i < g.dita ? '' : 'no'}"></i>`).join('')}</span>` : ''}<span class="dorsi" aria-label="ha ${n} carte">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? '' : 'no'}"></i>`).join('')}</span>${frase ? `<em class="${umore ? 's' : ''}">${frase}</em>` : ''}`);
  };
  const corto = (n, k) => n.length > k ? n.slice(0, k - 1).trim() + '.' : n;
  const fila = () => { if (!amici()) return metti('#fila', ''); const lun = S.gioc.filter(g => !g.attende).length < 6 ? 8 : 7; const att = S.fase === 'dubbio' || S.fase === 'svela' ? S.ult.chi : S.t; metti('#fila', S.gioc.filter(g => !g.attende).map(g => `<div class="pz ${g.id === att ? 'on' : ''} ${g.fuori ? 'fuori' : ''} ${g.on ? '' : 'via'}" data-chi="${g.id}"><img src="${V.base}v_${g.cre}.webp" alt=""><span>${esc(g.id === io ? 'Tu' : corto(g.nome, lun))}</span>${g.fuori ? '' : `<u>${g.c.length}</u>`}<div class="v">${[...Array(Math.max(g.dita, S.ditaIniziali)).keys()].map(i => `<i class="${i < g.dita ? '' : 'no'}"></i>`).join('')}</div></div>`).join('')); };
  const figura = (modo = 'fig') => { const g = chiMostro(); if (g) V.mostra(g.cre, modo, 700); else if (amici()) { V.mostra(null); V.P.vuole = 1; V.P.centro = .36; zanne(); return true; } return false; };
  const detto = (t, sotto = '', cl = 'd') => metti('#mezzo', t ? `<div class="${cl} ${cl === 'd' && t.length > 13 ? 'lungo' : ''}">${t}</div>${sotto ? `<div class="q">${sotto}</div>` : ''}` : (sotto ? `<div class="q">${sotto}</div>` : ''));
  const date = (n, su) => { const e = $('#date'); e.className = su ? 'su' : ''; e.__h = null; e.innerHTML = '<i></i>'.repeat(n); };
  const orologio = () => amici() && S.scade ? `<span class="orologio"><i style="animation-duration:${Math.max(200, S.scade - adesso())}ms"></i></span>` : '';

  // ---------- la mano ----------
  const mano = (arriva = false) => {
    const g = me(), c = g && !g.fuori && !g.attende ? g.c : [], k = S.mano + ':' + S.vuole + ':' + c.join(''); if (k !== chiaveMano) { chiaveMano = k; scelte.clear(); metti('#mano', c.map((x, i) => `<button class="k ${R.giusta(S, x) ? 'si' : 'no'} ${arriva ? 'arriva' : ''}" style="--i:${i}" data-k="${i}" aria-label="${X.nomeCarta(x)}${R.giusta(S, x) ? ', carta giusta' : ''}">${im(x)}</button>`).join('')); }
    $('#mano').classList.toggle('ferma', !(S.fase === 'gioca' && S.t === io));
  };
  const segna = () => { document.querySelectorAll('#mano .k').forEach((e, i) => e.classList.toggle('su', scelte.has(i))); };
  T.scegli = i => {
    if (!S || S.fase !== 'gioca' || S.t !== io || !me().c[i] && me().c[i] !== 0) return; const c = me().c[i], ok = R.giusta(S, c); if (blocco && blocco.carta && !scelte.has(i) && !blocco.carta(ok)) { suona('no'); const e = document.querySelectorAll('#mano .k')[i]; if (e) e.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 160 }); return; }
    if (scelte.has(i)) { scelte.delete(i); suona('giu'); } else { if (scelte.size >= (blocco && blocco.max || 3)) scelte.delete([...scelte][0]); scelte.add(i); suona('su'); } segna(); tasti(); if (op.scelto) op.scelto([...scelte].map(j => R.giusta(S, me().c[j])));
  };
  T.dai = () => { if (!scelte.size || !S || S.fase !== 'gioca' || S.t !== io) return; const c = [...scelte]; scelte.clear(); suona('lancia'); op.mossa({ t: 'dai', c }); };

  // ---------- i pulsanti ----------
  const tasti = () => {
    const g = me(); if (!g) return metti('#tasti', ''); if (g.attende) return metti('#tasti', '<p class="fuori">Entri alla prossima partita.</p>'); if (g.fuori) return metti('#tasti', op.gesti ? op.gesti(S) : ''); if (S.fase === 'dubbio' && S.ult.chi === io) return metti('#tasti', op.gesti ? op.gesti(S) : '');
    if (S.fase === 'gioca' && S.t === io) {
      const n = scelte.size, c = [...scelte].map(i => me().c[i]), vero = c.every(x => R.giusta(S, x)), ultime = n === me().c.length;
      return metti('#tasti', n ? `<button class="b g ${vero ? 'o' : 'p'}" data-az="dai">${X.dichiara(n, S.vuole)}<small>${ultime ? 'ultime carte: si scoprono' : vero ? 'è la verità' : 'è una bugia'}</small></button>${orologio()}` : `<button class="b" disabled>Scegli le carte<small>da una a tre</small></button>${orologio()}`);
    }
    if (S.fase === 'dubbio' && S.ult.chi !== io && !me().fuori && !me().attende) { if (S.ok && S.ok[io]) return metti('#tasti', '<button class="b" disabled>Ci credi<small>vediamo gli altri</small></button>'); const solo = blocco && blocco.tasto; return metti('#tasti', `<button class="b" data-az="credo" ${solo === 'bugia' ? 'disabled' : ''}>Ci credo</button><button class="b p g ${solo === 'bugia' ? 'batte' : ''}" data-az="bugia" ${solo === 'credo' ? 'disabled' : ''}>Bugiardo!</button>${orologio()}`); }
    metti('#tasti', '');
  };
  T.inviata = () => { if (S.fase === 'gioca' || S.fase === 'dubbio') metti('#tasti', '<button class="b" disabled>Un attimo…</button>'); else $('#fossa').className = 'aspetta'; };
  // i gesti degli amici: chi è davanti a tutti si muove, gli altri fanno una nuvoletta
  T.gesto = (id, k, t) => {
    const g = chi(id), m = chiMostro(), davanti = m && m.id === id && !$('#tavolo').classList.contains('via') && !V.P.vuole; if (!g) return; const e = document.querySelector(`.pz[data-chi="${id}"]`); if (k === 'segno') { if (davanti) { V.tic(1900); V.svelta(2100); } suona('tic', g.cre); } else if (k === 'ridi') { if (davanti) V.ride(1500); Suoni.voce(g.cre, 'ride'); } else { if (davanti) V.parla(800); Suoni.voce(g.cre, k); }
    if (!e) return; e.classList.remove('fa'); void e.offsetWidth; e.classList.add('fa'); if (!t) return; const f = document.createElement('div'), r = e.getBoundingClientRect(); f.className = 'fumo'; f.textContent = t; $('#palco').append(f); const w = f.offsetWidth; f.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; f.style.top = r.bottom + 4 + 'px'; setTimeout(() => f.remove(), 1700);
  };
  T.blocca = b => { blocco = b; if (S && aperto) tasti(); };

  // ---------- la fossa ----------
  const zanne = () => { const b = S.bocca, P = V.P; for (let k = 0; k < 4; k++) { const c = k < b.n; if (!c) { P.zanne[k] = null; continue; } const z = P.zanne[k] = P.zanne[k] || {}; z.giu = b.giu.includes(k); z.marcia = false; z.oro = b.oro === k; z.scelta = false; } P.chiudiV = 0; P.trema = -1; P.mano = null; }; T.zanne = zanne; T.zanneFuori = () => { for (let k = 0; k < 4; k++) V.P.zanne[k] = { giu: false }; V.P.mano = null; V.P.trema = -1; };
  T.fossaPosti = () => { if ($('#fossa').hidden) return; document.querySelectorAll('#fossa button[data-z]').forEach(e => { const p = V.puntoZanna(+e.dataset.z), w = Math.max(p.w, 60 * T.u), h = Math.max(p.h, 80 * T.u); e.style.cssText = `left:${p.x - w / 2}px;top:${p.y - h / 2}px;width:${w}px;height:${h}px`; }); };
  let tremaTimer = 0; const tremolio = () => {                         // la zanna marcia, ogni tanto, si tradisce
    clearInterval(tremaTimer); const forza = op.trema ?? .8; if (!forza || S.fase !== 'dente') return; const giro = () => { if (!S || S.fase !== 'dente') return clearInterval(tremaTimer); const l = S.bocca.m.filter(k => !S.bocca.giu.includes(k)); if (!l.length) return; const P = V.P; P.trema = R.scegli(l); P.tremaDa = performance.now(); P.tremaPer = 360; P.tremaQ = forza; V.svelta(420); }; poi(850, giro); tremaTimer = setInterval(giro, op.ritmo || 2100);
  };

  // ---------- grida, sangue ----------
  const grido = (chi_, t, neutro) => { const g = $('#grido'); g.className = 'on' + (neutro ? ' neutro' : ''); g.innerHTML = `<div>${chi_ ? `<small>${chi_}</small>` : ''}${t}</div>`; poi(720, () => { g.classList.add('esce'); poi(160, () => { g.className = ''; }); }); };
  const sangue = n => { const p = V.centroPozzo(), q = $('#sangue'); q.innerHTML = [...Array(n).keys()].map(i => `<img src="${V.base}sangue${i % 3}.webp" alt="" style="left:${p.x + (i ? (Math.random() - .5) * innerWidth * .8 : 0)}px;top:${p.y + (i ? (Math.random() - .5) * innerHeight * .6 : 0)}px;rotate:${Math.random() * 360 | 0}deg;scale:${i ? .30 + Math.random() * .5 : .86};animation-delay:${170 + i * 45}ms">`).join(''); setTimeout(() => { q.innerHTML = ''; }, 2900); };
  T.virgilio = (t, dove = 'basso') => { const e = $('#virgilio'); $('#mezzo').classList.toggle('zitto', !!t && dove === 'basso'); if (!t) { e.classList.remove('on'); return; } e.innerHTML = `<div><b>Virgilio</b>${t}</div>`; e.style.cssText = dove === 'alto' ? 'top:calc(var(--su) + var(--u) * 82)' : dove === 'fondo' ? 'bottom:calc(var(--giu) + var(--u) * 26)' : dove === 'mano' ? 'bottom:calc(var(--giu) + var(--u) * 110)' : 'bottom:calc(var(--giu) + var(--u) * 232)'; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };

  // ---------- le scene ----------
  const pronto = arriva => { on('#voglia', 0); on('#svela', 0); $('#grido').className = ''; $('#fossa').hidden = true; clearInterval(tremaTimer); V.P.vuole = 0; $('#tavolo').hidden = false; $('#tavolo').classList.remove('via'); insegna(); fila(); mano(arriva); ditaMie(); lui(); };
  const SC = {
    voglia(e) {
      $('#tavolo').classList.add('via'); on('#svela', 0); $('#grido').className = ''; $('#fossa').hidden = true; zanne(); V.P.vuole = 1; V.P.centro = .52; V.P.brace = .75; Suoni.batticuore(0); V.umore(0); V.fermaTic(); date(0); detto(''); ditaMie(); $('#insegna').__h = null; metti('#insegna', '');
      const dura = Math.max(2500, (S.scade || 0) - S.da), novi = amici() && S.novita && S.novMano === S.mano ? X.NOV[S.novita] : null; if (e < 1500) { metti('#voglia', `<p>Orcus vuole</p><h2>${X.VUOLE[S.vuole]}</h2>${imb(S.vuole)}${novi ? `<div class="sorpresa"><b>${novi.t}</b>${novi.d}</div>` : ''}`); on('#voglia', 1); suona('voglia'); poi(260, () => Suoni.voce('orcus', 'v' + S.vuole)); }
      poi(dura - 650 - e, () => { on('#voglia', 0); V.P.vuole = 0; insegna(); fila(); chiaveMano = ''; mano(true); $('#tavolo').hidden = false; $('#tavolo').classList.remove('via'); metti('#tasti', ''); if (!amici()) { V.mostra('' + chi('lui').cre, 'fig', 700); lui(); } else metti('#lui', ''); suona('carte'); });
    },
    gioca(e) {
      pronto(); const mio = S.t === io, g = chi(S.t), a = !amici() && chi('lui'); V.fermaTic(); let r = 0; date(0); Suoni.batticuore(0);
      if (prima && prima.fase === 'dubbio' && prima.ult.chi === io && e < 900) { const x = amici() ? null : a; if (x) { detto('«Ci credo»'); V.parla(600); V.umore(0); Suoni.voce(x.cre, 'credo'); } else detto('Ci credono'); suona(prima.ult.vera ? 'ok' : 'cascato'); if (op.creduto) op.creduto(prima.ult.vera); r = 1050; metti('#tasti', ''); }
      if (!mio) { const p = figura(); poi(r, () => { detto('', `${esc(g.nome)} sceglie le carte…`); tasti(); }); if (p) V.P.centro = .36; return; }
      figura(); if (r) { $('#mano').classList.add('ferma'); }
      poi(r, () => { if (a) { V.umore(a.u); lui(a.u, a.u ? 'sospetta di te' : 'si fida'); if (a.u) suona('sospetto'); } else lui(); $('#mano').classList.remove('ferma'); detto('Tocca a te', me().c.length === 1 ? 'è la tua ultima carta: si scopre per forza' : me().c.length <= 3 ? 'tieni una carta giusta per la fine' : `di’ che sono ${X.VUOLE[S.vuole]}, anche se non è vero`, 't'); tasti(); if (amici()) { suona('turno'); vibra(40); } if (op.tocca) op.tocca(); });
    },
    dubbio(e) {
      pronto(); const u = S.ult, g = chi(u.chi), t = `«${X.dichiara(u.n, S.vuole)}»`; tasti();
      if (u.chi === io) { V.umore(amici() ? 0 : 1); figura(amici() ? 'dice' : 'fig'); if (amici()) { V.modo('dice'); lui(); } detto(t, amici() ? 'gli altri ti guardano: convincili' : `${esc(chi('lui').nome)} ti guarda negli occhi…`); date(u.n, true); if (!amici()) lui(); Suoni.batticuore(1); return; }
      V.umore(0); figura('dice'); V.modo('dice'); detto(t, amici() ? `giura ${esc(g.nome)}` : ''); date(u.n); lui(); if (e < 900) { V.parla(850); Suoni.voce(g.cre, 'd' + S.vuole + u.n); suona('lancia'); }
      if (op.buio) { V.buioV = 1; } if (u.tic) poi(Math.max(0, 420 - e), () => { if (!V.viva()) detto(t, X.CRE[g.cre].tic); V.tic(op.ticMs || 60000); if ((op.ticMs || 0) > 9000) suona('tic', g.cre); }); Suoni.batticuore(.45); if (op.dubita) op.dubita(u);
    },
    svela(e) {
      const v = S.sv, g = chi(v.chi), n = v.c.length; Suoni.batticuore(0); V.fermaTic(); V.buioV = 0; V.umore(0); T.virgilio(''); metti('#tasti', ''); lui(); detto(''); fila(); ditaMie(); mano(); if (amici()) { V.P.vuole = 0; figura('dice'); } const a = v.acc && chi(v.acc);
      if (e < 700) { if (a) { grido(a.id === io ? 'gridi tu' : `grida ${esc(a.nome)}`, 'Bugiardo!'); V.lampo(1.2); V.scossa(1.1); suona('grido'); vibra([30, 40, 60]); if (a.id !== io) Suoni.voce(a.cre, 'bugiardo'); else V.colpo(); } else { grido('', 'Ultime carte', true); suona('schiaffo'); } }
      poi(830 - e, () => { date(0); metti('#svela', `<div class="c">${v.c.map(c => `<div class="gira"><div class="die"></div><div class="dav ${R.giusta(S, c) ? 'vera' : 'falsa'}">${im(c)}</div></div>`).join('')}</div><h2></h2><p></p>`); on('#svela', 1); $('#tavolo').classList.add('via'); });
      v.c.forEach((c, i) => poi(1080 + 420 * i - e, () => { const q = document.querySelectorAll('#svela .gira')[i]; if (q) q.classList.add('on'); suona('gira'); poi(260, () => suona(R.giusta(S, c) ? 'vera' : 'falsa')); }));
      poi(1130 + 420 * n - e, () => {
        const h = $('#svela h2'), p = $('#svela p'), tu = v.chi === io, bene = v.perde && v.perde !== io || v.vince === io; if (!h) return; h.textContent = v.vera ? (tu ? 'Dicevi il vero' : 'Diceva il vero') : tu ? 'Mentivi' : 'Mentiva'; h.className = 'on ' + (v.vera ? '' : 'r'); const q = v.perde && chi(v.perde);
        p.textContent = !q ? (v.vince === io ? 'Scegli tu chi mette la mano nella Bocca.' : `${chi(v.vince).nome} sceglie chi mette la mano nella Bocca.`) : q.id === io ? 'Metti la mano nella Bocca.' : `${q.nome} mette la mano nella Bocca.`; p.className = 'on'; suona(bene ? 'bene' : 'male'); if (bene) V.colpo(); if (!bene && !amici()) Suoni.voce(chi('lui').cre, 'ride'); if (op.svelato) op.svelato(v);
      });
    },
    manda() { on('#svela', 0); const mio = S.t === io; $('#tavolo').classList.add('via'); V.P.vuole = 1; V.P.centro = .5; zanne(); const f = $('#fossa'); f.hidden = false; f.className = ''; f.__h = null; f.innerHTML = `<div class="ti"><h2>${mio ? 'Chi ci mandi?' : 'Un attimo…'}</h2><p>${mio ? 'Scegli chi mette la mano nella Bocca.' : `${esc(chi(S.t).nome)} sceglie chi mette la mano nella Bocca.`}</p></div>${mio ? `<div class="chi" style="position:absolute;left:calc(var(--u)*20);right:calc(var(--u)*20);width:auto;top:calc(50% - var(--u)*150)">${R.vivi(S).filter(g => g.id !== io).map(g => `<button data-az="manda:${g.id}" style="position:static;border-radius:0"><img src="${V.base}v_${g.cre}.webp" alt="">${esc(g.nome)}</button>`).join('')}</div>` : ''}`; if (mio) vibra(40); },
    dente(e) {
      on('#svela', 0); $('#grido').className = ''; $('#tavolo').classList.add('via'); fila(); ditaMie(); zanne(); V.P.vuole = 1; V.P.centro = .5; V.P.brace = .5; const vit = chi(S.t), mio = S.sceglie === io, b = S.bocca, l = [...Array(b.n).keys()].filter(k => !b.giu.includes(k)), nm = b.m.filter(k => !b.giu.includes(k)).length, f = $('#fossa'); f.hidden = false; f.className = mio ? 'scegli' : ''; f.__h = null;
      const quante = l.length === nm ? (l.length === 1 ? 'Ne resta una sola. È quella marcia.' : 'Sono tutte marce.') : nm > 1 ? 'Due sono marce.' : 'Una è marcia.';
      f.innerHTML = `<div class="ti"><h2>${vit.id === io ? 'Tocca a te' : `Tocca a ${esc(vit.nome)}`}</h2><p>${mio ? (vit.id === io ? 'Scegli una zanna. ' : 'Scegli la zanna per lui. ') : `${esc(vit.nome)} allunga la mano… `}${quante}</p></div>${mio ? l.map(k => `<button data-z="${k}" aria-label="zanna ${k + 1}"></button>`).join('') : ''}<div class="sotto">${amici() && S.scade && mio ? '<span class="orologio" style="top:auto;bottom:-14px"><i style="animation-duration:' + Math.max(200, S.scade - adesso()) + 'ms"></i></span>' : ''}</div>`;
      if (!V.viva()) V.sfondo('pozzo'); T.fossaPosti(); setTimeout(T.fossaPosti, 60); if (e < 500) suona('fossa'); Suoni.batticuore(vit.id === io ? 1 : .55); if (mio) { tremolio(); if (amici()) vibra(60); } if (op.dente) op.dente(vit);
    },
    esito(e) {
      const r = S.es, vit = chi(r.chi), mio = r.chi === io, P = V.P, f = $('#fossa'), z = P.zanne[r.k]; clearInterval(tremaTimer); T.virgilio(''); f.hidden = false; f.className = ''; f.__h = null; f.innerHTML = ''; $('#tavolo').classList.add('via'); P.vuole = 1; P.trema = -1; if (z) { z.giu = false; } const t0 = performance.now() - e, n0 = vit.dita + (r.r === 'morso' ? 1 : 0) - (r.r === 'oro' && vit.dita < 3 ? 0 : 0); if (r.r === 'morso' && mio && $('#dita')) { $('#dita').__ferma = true; }
      P.mano = { lui: !mio, n: Math.min(3, n0), k: r.k, da: t0 }; suona('mano'); V.svelta(3800); const testo = (t, cl = '') => { f.insertAdjacentHTML('beforeend', `<div class="esito ${cl}">${t}</div>`); };
      if (r.r !== 'morso') { poi(640 - e, () => { if (z) z.giu = true; suona(r.r === 'oro' ? 'oro' : 'clic'); V.scossa(.16); vibra(25); Suoni.batticuore(0); testo(r.r === 'oro' ? 'Un dito in più' : mio ? 'Salvo' : 'Si salva'); ditaMie(); poi(230, () => { if (P.mano) P.mano.via = performance.now(); }); }); return; }
      poi(620 - e, () => { suona('clic'); if (P.mano) P.mano.trema = true; Suoni.batticuore(1.3); });
      poi(1120 - e, () => { if (z) z.marcia = true; P.chiudiV = 1; P.brace = 1.6; if (P.mano) P.mano.sangue = performance.now(); Suoni.batticuore(0); suona('morso'); V.scossa(2.2); V.rosso(1.2); V.lampo(.9); sangue(mio ? 6 : 5); vibra([90, 40, 160]); poi(150, () => mio ? suona('urlo') : Suoni.voce(vit.cre, 'urlo')); if ($('#dita') && mio) { $('#dita').__ferma = false; $('#dita').__h = null; ditaMie(); const l = document.querySelectorAll('#dita .dito'); if (l[vit.dita]) l[vit.dita].classList.add('via'); } });
      poi(1900 - e, () => testo(vit.fuori ? (mio ? 'Divorato' : `Addio, ${esc(vit.nome)}`) : 'Morso!', 'r')); poi(2350 - e, () => { P.chiudiV = 0; P.brace = .5; if (P.mano) { P.mano.via = performance.now(); P.mano.trema = false; } });
    },
    fine() { on('#svela', 0); on('#voglia', 0); $('#fossa').hidden = true; $('#tavolo').classList.add('via'); Suoni.batticuore(0); if (op.fine) op.fine(S); },
    attesa() { if (op.attesa) op.attesa(S); },
  };
  const vibra = T.vibra = p => { try { if (T.vibrazione !== false && navigator.vibrate) navigator.vibrate(p); } catch { } };

  T.apri = (s, id, o = {}) => { ferma(); S = s; io = id; op = o; passo = -1; prima = null; blocco = null; chiaveMano = ''; aperto = true; scelte.clear(); V.buioV = 0; $('#tavolo').hidden = false; $('#alto').hidden = false; metti('#mezzo', ''); metti('#tasti', ''); metti('#mano', ''); metti('#lui', ''); metti('#insegna', ''); date(0); T.misura(); T.aggiorna(s); };
  T.chiudi = () => { ferma(); aperto = false; clearInterval(tremaTimer); $('#tavolo').hidden = true; $('#fossa').hidden = true; on('#voglia', 0); on('#svela', 0); $('#grido').className = ''; T.virgilio(''); Suoni.batticuore(0); V.P.vuole = 0; V.P.mano = null; V.P.chiudiV = 0; V.umore(0); V.fermaTic(); V.buioV = 0; metti('#fila', ''); if ($('#dita')) { $('#dita').__ferma = false; metti('#dita', ''); } S = null; T.misura(); };
  T.aperto = () => aperto; T.opzioni = () => op;
  T.aggiorna = s => {
    if (!aperto) return; S = s; if (s.passo !== passo) { ferma(); const salto = passo >= 0 && s.passo - passo > 1; if (salto) { prima = null; } passo = s.passo; if (s.fase !== 'voglia') on('#voglia', 0); if (s.fase !== 'svela') on('#svela', 0); if (!/^(manda|dente|esito)$/.test(s.fase)) $('#fossa').hidden = true; if (s.fase !== 'dubbio') blocco = blocco && blocco.resta ? blocco : null; (SC[s.fase] || (() => { }))(Math.max(0, adesso() - s.da)); prima = JSON.parse(JSON.stringify({ fase: s.fase, ult: s.ult })); if (op.entra) op.entra(s.fase, s); return; }
    fila(); if (s.fase === 'dubbio' || s.fase === 'gioca' && s.t === io && !scelte.size) tasti(); if (s.fase !== 'esito') ditaMie();
  };
  T.mossa = m => op.mossa && op.mossa(m);
  void viste; void pensieri;

  // ---------- le dita di chi gioca ----------
  document.addEventListener('click', ev => {
    const k = ev.target.closest('[data-k]'); if (k && aperto) { T.scegli(+k.dataset.k); return; } const z = ev.target.closest('[data-z]'); if (z && aperto && S.fase === 'dente' && S.sceglie === io) { suona('scelta'); op.mossa({ t: 'dente', k: +z.dataset.z }); return; }
    const b = ev.target.closest('[data-az]'); if (b) { if (b.disabled) return; const [a, ...x] = b.dataset.az.split(':'); if (aperto && S) { if (a === 'dai') return T.dai(); if (a === 'credo') { suona('scelta'); return op.mossa({ t: 'credo' }); } if (a === 'bugia') return op.mossa({ t: 'bugia' }); if (a === 'manda' && S.fase === 'manda') { suona('scelta'); return op.mossa({ t: 'manda', x: x.join(':') }); } } G.fai(a, x.join(':')); return; }
    if (aperto && S && !amici() && /^(voglia|svela|esito)$/.test(S.fase) && adesso() - S.da > (S.fase === 'esito' ? 1500 : S.fase === 'svela' ? 1700 + 420 * S.sv.c.length : 700)) op.mossa({ t: 'salta' });
  });
  document.addEventListener('keydown', ev => { if (!aperto || !S || ev.target.tagName === 'INPUT') return; if (/^[1-5]$/.test(ev.key)) { if (S.fase === 'dente' && S.sceglie === io) { const l = [...document.querySelectorAll('#fossa [data-z]')]; if (l[ev.key - 1]) l[ev.key - 1].click(); } else T.scegli(ev.key - 1); } else if (ev.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') T.dai(); else if (ev.key === 'b' && S.fase === 'dubbio') op.mossa({ t: 'bugia' }); else if (ev.key === 'c' && S.fase === 'dubbio') op.mossa({ t: 'credo' }); });
  const torcia = ev => { V.dito = [ev.clientX, ev.clientY]; }; addEventListener('pointermove', torcia, { passive: true }); addEventListener('pointerdown', torcia, { passive: true });
})(window.T = {});
