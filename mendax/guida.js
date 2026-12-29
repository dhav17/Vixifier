/* Mendax, la prova guidata: due mani già preparate, dove la Bocca spiega e si gioca davvero. */
(function (A) {
  'use strict';
  const $ = s => document.querySelector(s), T = Tavolo; let S = null, viva = 0, avanti = null;
  const attendi = ms => { const k = viva; return new Promise((ok, no) => { const da = Date.now(); let perso = 0; const id = setInterval(() => { if (k !== viva) { clearInterval(id); no('fine'); return; } if (G.fermo()) { perso += 80; return; } if (Date.now() - da - perso >= ms) { clearInterval(id); ok(); } }, 80); }); };
  const finche = f => { const k = viva; return new Promise((ok, no) => { const id = setInterval(() => { if (k !== viva) { clearInterval(id); no('fine'); } else if (!G.fermo() && f()) { clearInterval(id); ok(); } }, 80); }); };
  const parla = (t, bottone, dove) => {
    const e = $('#guida'); e.hidden = false; e.innerHTML = `<div>${t}</div>${bottone ? `<button class="b si" id="guidaOk">${bottone}</button>` : ''}`; const b = S.fase === 'bocca' || dove === 'bocca'; e.style.bottom = b ? 'calc(var(--u)*104)' : ($('#pannello').offsetHeight - 22 * T.u) + 'px'; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
    V.Z.mastica = .5; Suoni.voce('mendax', 3); if (bottone) return new Promise(ok => { avanti = ok; $('#guidaOk').onclick = () => { Suoni.suona('tocca'); ok(); }; });
  };
  const zitta = () => { $('#guida').hidden = true; for (const x of document.querySelectorAll('.punta')) x.classList.remove('punta'); };
  let dita = null; const indica = q => { dita = q; }; setInterval(() => { if (!S) return; for (const x of document.querySelectorAll('.punta')) if (!dita || !x.matches(dita)) x.classList.remove('punta'); if (dita) for (const x of document.querySelectorAll(dita)) x.classList.add('punta'); }, 120);
  const mano = (fame, mia, sua, tocca) => { // prepara una mano su misura
    let i = 0; const c = l => l.map(([v, s]) => ({ v, s, k: 0, i: i++ })), io = R.chi(S, 'io'), ro = R.chi(S, 'rospo'); S.fame = fame; S.capriccio = null; io.mano = c(mia); ro.mano = c(sua); io.vista = ro.vista = []; S.resto = []; S.tot = 10; S.buone = S.detto = [...io.mano, ...ro.mano].filter(x => R.buona(S, x)).length; S.turno = tocca; S.primo = tocca; for (const g of [io, ro]) { g.h0 = g.mano.length; g.b0 = g.mano.filter(x => R.buona(S, x)).length; g.dich = 0; }
  };
  const copione = async () => {
    let giro = 0; G.dopoPasso = st => { if (st !== S || st.giro === giro) return; giro = st.giro; if (giro === 2) mano('viola', [[1, 2], [3, 0], [7, 1], [9, 3], [10, 0]], [[4, 0], [5, 1], [8, 2], [2, 3], [6, 0]], 'io'); if (giro === 3) S.fase = 'premio'; };
    const io = R.chi(S, 'io'), ro = R.chi(S, 'rospo'), solo = f => { G.permesso = f; }; solo(() => false);
    await finche(() => S.fase === 'turno');
    await parla('Ciao, carne fresca. Sono <b>la Bocca</b>. In un minuto ti insegno a mentire.', 'Avanti');
    solo(m => m.t === 'gioca' && m.c.every(i => R.buona(S, io.mano.find(c => c.i === i)))); T.dopoScelta = l => { if (S.giro === 1 && !S.ultima && l.some(i => !R.buona(S, io.mano.find(c => c.i === i)))) { T.svuota(); T.rifai(); T.avviso('Quella è falsa. Per ora prendine una giusta'); } };
    parla('Ho fame di <b>rosse</b>. Tocca una carta con scritto «giusta», poi premi <b>Giura</b>.'); indica('#mano .carta.ok:not(.su), [data-az="gioca"]:not(:disabled)');
    await finche(() => S.ultima); indica(null); T.dopoScelta = null; solo(() => false); zitta(); await attendi(1500);
    parla('Buona. Era la verità, e il Rospo ci crede. Adesso tocca a lui: <b>guardagli la gola</b>.'); await attendi(3000); zitta();
    R.gioca(S, ro, ro.mano.filter(c => !R.buona(S, c)).slice(0, 2).map(c => c.i), Date.now(), true); G.cambia(); await attendi(2300);
    parla('Visto? Gli si è <b>gonfiata la gola</b>. È il suo tic: sta mentendo. Accusalo!'); solo(m => m.t === 'accusa'); indica('[data-az="accusa"]');
    await finche(() => S.fase !== 'turno'); indica(null); zitta(); solo(() => false); await finche(() => S.fase === 'bocca' && S.pena.stato === 'scegli');
    S.bocca = { ...S.bocca, n: 5, marcio: 3, premuti: [] }; parla('Due carte, <b>due denti</b>. Uno solo è marcio.'); await attendi(2100); R.mossa(S, 'rospo', { t: 'dente', x: 1 }, Date.now()); G.cambia(); await finche(() => S.pena && S.pena.stato === 'scegli' && S.pena.n === 1); await attendi(1300); zitta(); R.mossa(S, 'rospo', { t: 'dente', x: 3 }, Date.now()); G.cambia();
    await finche(() => S.giro === 2 && S.fase === 'turno'); await attendi(300);
    parla('Adesso voglio <b>viola</b> e tu non ne hai. Allora menti: dammi <b>una carta falsa</b> e giura lo stesso.'); T.dopoScelta = l => { if (l.length > 1) { T.svuota(); T.rifai(); T.avviso('Una sola: meno carte, meno denti'); } }; solo(m => m.t === 'gioca' && m.c.length === 1); indica('#mano .carta:not(.su), [data-az="gioca"]:not(:disabled)');
    await finche(() => S.ultima); indica(null); T.dopoScelta = null; solo(() => false); zitta(); await attendi(2600); R.mossa(S, 'rospo', { t: 'accusa', q: S.ultima.q }, Date.now()); G.cambia();
    await finche(() => S.fase === 'bocca' && S.pena.stato === 'scegli'); parla('Ti ha scoperto! Una carta, un dente. <b>Toccane uno</b>, poi premilo.'); solo(m => { if (m.t !== 'dente') return false; if (S.bocca.marcio === m.x) S.bocca.marcio = (m.x + 1) % S.bocca.n; return true; }); await finche(() => S.fase !== 'bocca' || S.pena.stato === 'esito'); zitta(); solo(() => false);
    await finche(() => S.giro === 3 || S.fase === 'premio'); S.fase = 'premio'; $('#pannello').classList.add('giu');
    await parla('Questa volta è andata bene. Se ti mordo perdi un <b>dito</b>: ne hai tre.', 'Avanti', 'bocca'); await parla('E se fai passare <b>tre carte false</b> senza farti scoprire, ti regalo un oggetto. Adesso vai: ti aspettano.', 'Sono pronto', 'bocca');
    chiudi(); G.solo();
  };
  const chiudi = () => { viva++; S = null; dita = null; G.permesso = null; G.dopoPasso = null; T.dopoScelta = null; zitta(); $('#salta').hidden = true; };
  A.apri = () => {
    viva++; S = R.nuovo('prova', 'solo'); S.guida = true; S.gioc = [{ id: 'io', nome: 'Tu', cre: 'ossa', bot: false, on: true, dita: 3, max: 3, mano: [], ogg: [], fuori: false, attende: false, st: {}, fama: [1, 3], vista: [], furbo: 0 }];
    G.metti(S, 'tavolo'); G.mostra(null); V.Z.sfondo = V.LUCI.verde; R.tavolo(S, 0, Date.now()); S.gioc = S.gioc.filter(g => g.id !== 'falena'); const ro = R.chi(S, 'rospo'); ro.dita = ro.max = 2; ro.ogg = []; mano('rosse', [[2, 0], [4, 1], [5, 3], [8, 0], [10, 2]], [[1, 0], [3, 1], [4, 2], [6, 0], [7, 3]], 'io'); S.buone = S.detto = 3;
    T.apri(S, 'io', () => { }); $('#salta').hidden = false; copione().catch(e => { if (e !== 'fine') console.error(e); });
  };
  A.salta = () => { chiudi(); G.casa(); };
  $('#salta').addEventListener('click', () => { Suoni.suona('tocca'); A.salta(); });
  A.chiudi = chiudi; A.attiva = () => !!S;
})(window.Guida = {});
