/* Il guardaroba: maschere e guanti che si sbloccano giocando. Qui si contano le imprese, e si dice cosa manca. */
'use strict';
const Guardaroba = (() => {
  // cosa si conta: ogni voce sale di uno quando succede davvero, in qualunque tipo di partita
  const VUOTI = { partite: 0, vinte: 0, morsi: 0, sfide: 0, lanci: 0, oro: 0, boss: 0 };
  // tipo m: maschera, g: guanto. Si apre quando il conto arriva a n
  const PREMI = [
    { t: 'g', k: 'nero', c: 'partite', n: 2, dice: 'Gioca due partite' },
    { t: 'm', k: 'gufo', c: 'partite', n: 5, dice: 'Gioca cinque partite' },
    { t: 'g', k: 'rosso', c: 'morsi', n: 8, dice: 'Fatti mordere otto volte' },
    { t: 'g', k: 'losanghe', c: 'lanci', n: 10, dice: 'Tira dieci cose in faccia a qualcuno' },
    { t: 'm', k: 'ariete', c: 'vinte', n: 5, dice: 'Vinci cinque partite' },
    { t: 'g', k: 'ossa', c: 'boss', n: 4, dice: 'Batti la Luna, nella discesa' },
    { t: 'm', k: 'teschio', c: 'morsi', n: 20, dice: 'Fatti mordere venti volte' },
    { t: 'g', k: 'serpe', c: 'sfide', n: 10, dice: 'Vinci dieci sfide' },
    { t: 'g', k: 'oro', c: 'oro', n: 5, dice: 'Salvati su cinque denti d’oro' },
    { t: 'm', k: 're', c: 'boss', n: 8, dice: 'Batti il Sole, nella discesa' },
    { t: 'm', k: 'orcus', c: 'boss', n: 9, dice: 'Batti Orcus, in fondo alla discesa' },
  ];
  let C = { ...VUOTI, ...MEMORIA.leggi('conti', {}) }, visti = MEMORIA.leggi('sbloccati', []); const D0 = MEMORIA.leggi('discesa', null); if (!MEMORIA.leggi('conti', null)) { C.partite = MEMORIA.leggi('partite', 0); if (D0) C.boss = D0.record ? 9 : D0.b || 0; }
  const fatto = p => C[p.c] >= p.n, id = p => p.t + '_' + p.k, salva = () => { MEMORIA.scrivi('conti', C); MEMORIA.scrivi('sbloccati', visti); };
  const foto = p => p.t === 'm' ? `img/${p.k}_0_a.webp` : `img/mano_mia${p.k === 'raso' ? '' : '_' + p.k}.webp`, chieste = new Set();
  // appena un premio si apre la sua figura si scarica, così alla fine della partita è già lì
  const presto = () => { for (const p of PREMI) if (fatto(p) && !visti.includes(id(p)) && !chieste.has(id(p))) { chieste.add(id(p)); new Image().src = foto(p); } };
  const conta = (k, n = 1) => { C[k] = (C[k] || 0) + n; salva(); presto(); }, arriva = (k, n) => { if (n > (C[k] || 0)) { C[k] = n; salva(); presto(); } };
  // quello che si è aperto dall'ultima volta: lo si mostra alla fine della partita, una volta sola
  const nuovi = () => { const l = PREMI.filter(p => fatto(p) && !visti.includes(id(p))); if (l.length) { visti = [...visti, ...l.map(id)]; salva(); } return l; };
  const aperte = () => [...MASCHERE, ...RARE.filter(([m]) => PREMI.some(p => p.t === 'm' && p.k === m && fatto(p)))], guanti = () => GUANTI.filter(([g]) => g === 'raso' || PREMI.some(p => p.t === 'g' && p.k === g && fatto(p)));
  const mio = () => { const g = MEMORIA.leggi('guanto', 'raso'); return guanti().some(x => x[0] === g) ? g : 'raso'; }, metti = g => { MEMORIA.scrivi('guanto', g); Scena.prendi(Scena.maniDi(g, true)); };
  const nome = p => p.t === 'm' ? NOMI[p.k] : (GUANTI.find(g => g[0] === p.k) || GUANTI[0])[2], figura = (p, cl = '') => p.t === 'm' ? `<div class="testa ${cl}"><img src="${foto(p)}" alt=""></div>` : `<div class="testa mano ${cl}"><img src="${foto(p)}" alt=""></div>`;
  // il foglio: prima quello che puoi mettere, sotto quello che manca
  const pagina = scelta => { const g = mio(), manca = PREMI.filter(p => !fatto(p)); return `<h2>Guardaroba</h2><h3>Maschera</h3><div class="griglia">${aperte().map(([m, n]) => `<button data-v="vestiM" data-m="${m}" class="${m === scelta ? 'on' : ''}">${figura({ t: 'm', k: m })}<span>${n.replace(/^(Il |La |L’)/, '')}</span></button>`).join('')}</div><h3>Guanti</h3><div class="griglia">${guanti().map(([k, n]) => `<button data-v="vestiG" data-g="${k}" class="${k === g ? 'on' : ''}">${figura({ t: 'g', k })}<span>${n}</span></button>`).join('')}</div>${manca.length ? `<h3>Da sbloccare</h3>${manca.map(p => `<div class="manca">${figura(p, 'ignota')}<p><b>${nome(p)}</b><span>${p.dice}</span></p><i>${Math.min(C[p.c] || 0, p.n)}<small>/${p.n}</small></i></div>`).join('')}` : '<p class="mezzo">Hai sbloccato tutto.</p>'}<button class="b" data-v="chiudi">Fatto</button>`; };
  // alla fine: «hai sbloccato»
  const festa = () => { const l = nuovi(); if (!l.length) return ''; setTimeout(() => suona('sblocca'), 500); return `<div class="sblocca">${l.map(p => `<div>${figura(p)}<p><small>Hai sbloccato</small><b>${nome(p)}</b></p><button class="b tre" data-v="${p.t === 'm' ? 'vestiM' : 'vestiG'}" data-${p.t}="${p.k}" data-qui="1">${p.t === 'm' ? 'Mettila' : 'Mettili'}</button></div>`).join('')}</div>`; };
  return { conta, arriva, aperte, guanti, mio, metti, pagina, festa, PREMI, get C() { return C; }, prova: c => { C = { ...VUOTI, ...c }; salva(); } };
})();
