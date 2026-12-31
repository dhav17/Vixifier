/* Due cose che contano quando il gioco sta su un sito vero: il tasto «indietro» del telefono e la versione nuova. */
'use strict';
const Telefono = (() => {
  const PROVA = /claude|anthropic/.test(location.hostname), foglio = () => $('#foglio'), su = () => foglio().classList.contains('su'), menu = () => document.body.classList.contains('menu');
  // ---------- indietro: chiude quello che è aperto, o mette in pausa. Dal tavolo degli amici si esce premendolo due volte
  // il trucco: quando c'è qualcosa da perdere si aggiunge una tappa alla cronologia; «indietro» consuma quella invece di uscire dalla pagina
  const arma = () => { if (menu() && !su()) return; try { if (!(history.state && history.state.orcus)) history.pushState({ orcus: 1 }, '', location.href); } catch { } };
  const premi = v => { const b = $(`#foglio [data-v="${v}"]`); if (!b || b.disabled) return false; b.click(); return true; }; let uscita = -9999;
  // vero: ho chiuso qualcosa io. Falso: non c'era niente da chiudere, si esce davvero
  const indietro = () => {
    if (!su()) { if (menu()) return false; if (Scherzi.aperto()) { Scherzi.chiudi(true); return true; } if (Partita.tipoS) { Partita.chiudiScheda(); return true; } if (!Partita.S.finito) $('#bPausa').click(); return true; }
    const q = foglio().dataset.q; if (q === 'talismani' || q === 'patto') return true;      // qui si deve scegliere
    if (premi('riprendi') || premi('chiudi') || premi('amiciTavolo') || q === 'come' && premi('pausa')) return true;
    if (Amici.attivo()) { if (ora() - uscita < 3000) return premi('amiciEsci') || true; uscita = ora(); Amici.avviso('Premi ancora «indietro» per uscire dal tavolo'); return true; }
    return premi('amiciEsci') || premi('menu') || premi('discesa') || true;
  };
  const torna = () => { if (history.state && history.state.orcus) return; try { history.replaceState(history.state, '', Amici.attivo() ? Amici.info().link : location.pathname + location.search); } catch { } if (!indietro()) history.back(); };
  // ---------- la versione: se sul sito ce n'è una più nuova la pagina si ricarica da sola. Mai a partita iniziata
  let vista = -1e6; const calmo = () => menu() && (!Amici.attivo() || !Amici.info().P || Amici.info().P.fase === 'attesa');
  const nuova = async () => { if (PROVA || ora() - vista < 15000) return; vista = ora(); try { const r = await fetch('versione.txt?t=' + Date.now(), { cache: 'no-store' }), n = r.ok ? +(await r.text()).trim() : 0; const u = new URL(location.href); if (n > VERS && calmo() && u.searchParams.get('v') !== '' + n) { u.searchParams.set('v', n); location.replace(u.href); } } catch { } };
  const collega = () => { if (PROVA) return; for (const t of ['pointerup', 'click']) addEventListener(t, () => setTimeout(arma, 0), true); addEventListener('popstate', torna); document.addEventListener('visibilitychange', () => { if (!document.hidden && calmo() && ora() - vista > 6e5) nuova(); }); nuova(); };
  return { collega, nuova, indietro };
})();
