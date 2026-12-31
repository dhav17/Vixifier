/* ORCUS, il banco. Tiene i denti, ascolta le mosse, fa giocare i bot e racconta a ognuno solo quello che può sapere.
   Non disegna niente: lo stesso banco serve alla partita da solo, a chi ospita gli amici e alle simulazioni.

   La regola è una: comanda chi ha appena messo la mano. Chi comanda sceglie chi la mette adesso (lui o un altro),
   chi la mette sceglie il dente. Se morde, una candela si spegne. Vince l'ultimo che ne ha una accesa.
   Prima che la mano scenda gli altri possono sfidare: indicano un dente, e da lì non si muovono più.

   Ogni bocca è un round. Nei round pari Orcus impone una regola, in quelli dispari può spuntare il dente d'oro.
   Le regole valgono subito, si vedono sul tavolo e cambiano quello che conviene fare: niente castighi rimandati al round dopo. */
'use strict';
const BANCO = (() => {
  const orologio = { ora: () => performance.now(), tra: (ms, f) => setTimeout(f, ms), basta: id => clearTimeout(id) };

  /* gli oggetti, si usano una volta sola. C: quando comandi. S: quando la mano la metti tu. tocca: cosa va toccato dopo.
     peso: quanto spesso esce. Chi pesa di più nella partita (specchio, guanto, benzina, fiammifero) esce più di rado: misurato con prove/bravo.js */
  const OGGETTI = {
    lente: { nome: 'Lente', dice: 'Guardi un dente: solo tu sai se morde.', C: 1, S: 1, tocca: 'dente', peso: 5 },
    tenaglia: { nome: 'Tenaglia', dice: 'Strappi un dente. Tutti vedono se mordeva.', C: 1, S: 1, tocca: 'dente', peso: 4 },
    guanto: { nome: 'Guanto di ferro', dice: 'Se questa mano viene morsa, non perdi niente.', S: 1, peso: 2.5 },
    specchio: { nome: 'Specchio', dice: 'La mano la mette chi ti ha scelto.', S: 1, peso: 2 },
    catena: { nome: 'Catena', dice: 'Dopo questa mano comandi ancora tu.', C: 1, peso: 3 },
    fili: { nome: 'Fili', dice: 'Il dente lo scegli tu al posto suo.', C: 1, peso: 2 },
    benzina: { nome: 'Benzina', dice: 'Se la prossima mano viene morsa, si spengono due candele.', C: 1, peso: 2 },
    fiammifero: { nome: 'Fiammifero', dice: 'Riaccendi una tua candela.', C: 1, S: 1, peso: 1.5 },
    stetoscopio: { nome: 'Stetoscopio', dice: 'Ascolti un dente e i suoi vicini: senti quanti ne mordono.', C: 1, S: 1, tocca: 'dente', peso: 4 },
    corda: { nome: 'Corda', dice: 'Se questa mano viene morsa, si spegne una candela anche a chi ti ha scelto. Mai l’ultima.', S: 1, peso: 3 },
    gancio: { nome: 'Gancio', dice: 'Rubi un oggetto a chi vuoi.', C: 1, tocca: 'persona', peso: 3 },
    sonnifero: { nome: 'Sonnifero', dice: 'Orcus sbadiglia: ne morde uno in meno.', C: 1, S: 1, peso: 3 },
    peperoncino: { nome: 'Peperoncino', dice: 'Orcus si arrabbia: ne morde uno in più.', C: 1, peso: 2.5 },
    manette: { nome: 'Manette', dice: 'Chi scegli non può usare oggetti per tutto il round.', C: 1, tocca: 'persona', peso: 2 },
    clessidra: { nome: 'Clessidra', dice: 'Chi scegli ha tre secondi per premere.', C: 1, peso: 2.5 },
    moneta: { nome: 'Moneta', dice: 'Testa, prendi due oggetti. Croce, la mano la metti tu.', C: 1, peso: 2.5 },
  };
  const BASE = ['lente', 'tenaglia', 'guanto', 'specchio', 'catena', 'fili', 'benzina', 'fiammifero'], NUOVI = ['stetoscopio', 'corda', 'gancio', 'sonnifero', 'peperoncino', 'manette', 'clessidra', 'moneta'];

  /* le regole dei round: una riga, si capisce subito. breve: il promemoria sulla targa sotto i denti */
  const REGOLE = {
    tutti: { nome: 'Tutti insieme', dice: 'Ognuno sceglie un dente in\u00a0segreto. Poi Orcus chiude la\u00a0bocca.', breve: '' },
    miccia: { nome: 'La miccia', dice: 'Brucia mentre si sceglie. Quando finisce, chi sta scegliendo perde una candela.', breve: 'la miccia brucia' },
    piatto: { nome: 'Il piatto', dice: 'Chi si salva prende il piatto. Chi viene morso ci lascia i suoi oggetti.', breve: 'c’è un piatto in palio' },
    taglia: { nome: 'La taglia', dice: 'Chi fa mordere il ricercato prende due oggetti. Poi il ricercato è lui.', breve: 'c’è una taglia' },
    giostra: { nome: 'La giostra', dice: 'Una luce corre sui denti. Dove la fermi, premi.', breve: 'ferma la luce' },
    burattini: { nome: 'I burattini', dice: 'Il dente lo sceglie chi ti manda.', breve: 'burattini' },
    cieca: { nome: 'A luci spente', dice: 'Non si sa quanti denti mordono.' },
    ingorda: { nome: 'Doppio morso', dice: 'In questo round ogni morso spegne due candele.', breve: 'doppio morso' },
    corda: { nome: 'Stessa corda', dice: 'Se chi hai scelto viene morso, perdi una candela anche tu. Mai l’ultima.', breve: 'stessa corda' },
    consiglio: { nome: 'Orcus consiglia', dice: 'Indica un dente sicuro. Una volta su tre mente.', breve: 'Orcus consiglia' },
    leste: { nome: 'Mani leste', dice: 'Chi si salva ruba un oggetto a chi l’ha scelto.', breve: 'mani leste' },
    ballo: { nome: 'Denti ballerini', dice: 'Dopo ogni mano, quelli che mordono cambiano posto.', breve: 'denti ballerini' },
    fame: { nome: 'Orcus ha fame', dice: 'Da adesso ogni morso spegne due candele.' },
  };

  /* i talismani: durano tutta la partita. Al tavolo se ne sceglie uno fra tre, nella discesa uno dopo ogni boss.
     da: sotto questo numero di giocatori non esce, perché in due varrebbe troppo o quasi niente. I numeri stanno in MISURE */
  const TALISMANI = {
    candela: { nome: 'Cero lungo', dice: 'Cominci con una candela in più.', boss: 1 },
    guanto: { nome: 'Ditale di ferro', dice: 'Cominci con due guanti di ferro in tasca.', da: 3 },
    occhio: { nome: 'Monocolo', dice: 'Nei round senza regole vedi com’è un dente a caso.' },
    tasche: { nome: 'Tasca segreta', dice: 'Puoi tenere sei oggetti, e cominci con due.' },
    pelle: { nome: 'Ferro di cavallo', dice: 'Il primo morso non ti fa niente.' },
    mancia: { nome: 'Soldo bucato', dice: 'Ogni volta che ti salvi prendi un oggetto in più.' },
    brace: { nome: 'Pietra focaia', dice: 'Quando resti con una candela sola se ne riaccende un’altra. Una volta sola.', boss: 1 },
    comando: { nome: 'Campanella', dice: 'A ogni round cominci tu, con un oggetto in più.', boss: 1 },
    fortuna: { nome: 'Quadrifoglio', dice: 'Una volta su sei, il morso non ti fa niente.' },
    corno: { nome: 'Corno rosso', dice: 'Se qualcuno ti sceglie e ti salvi, una volta su tre gli rubi un oggetto.', da: 3 },
    lupo: { nome: 'Dente di lupo', dice: 'Quando vieni morso prendi due oggetti.' },
    vetro: { nome: 'Occhio di vetro', dice: 'Quando un altro guarda o ascolta un dente, lo sai anche tu.', tavolo: 1, da: 3 },
    sale: { nome: 'Sale grosso', dice: 'Le regole di Orcus non ti fanno male, e ogni volta prendi un oggetto.', tavolo: 1 },
    elastico: { nome: 'Elastico', dice: 'Una volta su tre, l’oggetto che usi ti torna in tasca.' },
    dado: { nome: 'Dado truccato', dice: 'Se vinci una sfida prendi due oggetti. Se la perdi, non dai niente.', da: 3 },
  };

  /* i boss della discesa: ognuno bara in un modo solo, e lo dice. nuovi: quanti oggetti nuovi girano, per impararli un po' alla volta */
  const BOSS = [
    { m: 'larva', nome: 'La Bauta', trucco: null, dice: 'Non bara. Ti guarda e basta.', candele: 2, mie: 3, senza: true, nuovi: 0 },
    { m: 'volpe', nome: 'La Volpe', trucco: 'volpe', dice: 'A ogni round nuovo ti ruba un oggetto.', candele: 2, nuovi: 0 },
    { m: 'gatto', nome: 'Il Gatto', trucco: 'gatto', dice: 'Ha più vite di te: quattro candele.', candele: 4, nuovi: 2 },
    { m: 'luna', nome: 'La Luna', trucco: 'luna', dice: 'Spegne le luci rosse: non sai quanti mordono. Lei sì.', candele: 4, nuovi: 3 },
    { m: 'giullare', nome: 'Il Giullare', trucco: 'giullare', dice: 'Ne mordono sempre tre, e dopo ogni mano li rimescola.', candele: 4, ogg: 2, doni: 1, nuovi: 3 },
    { m: 'dottore', nome: 'Il Dottore', trucco: 'dottore', dice: 'Quando tu vieni morso, lui riaccende una candela.', candele: 5, ogg: 1, nuovi: 5 },
    { m: 'medusa', nome: 'La Medusa', trucco: 'medusa', dice: 'Quando ti sceglie resti di pietra: cinque secondi e niente oggetti.', candele: 5, ogg: 1, nuovi: 6 },
    { m: 'sole', nome: 'Il Sole', trucco: 'sole', dice: 'Vede tutto: sa sempre quali denti mordono.', candele: 5, ogg: 2, nuovi: 7 },
    { m: 'orcus', nome: 'Orcus', trucco: 'orcus', dice: 'È il padrone di casa. Ogni morso spegne due candele.', candele: 10, ogg: 4, doni: 1, nuovi: 8 },
  ];

  // come ragiona ogni maschera: fegato (rischia di suo) e fiducia (crede a chi la sfida)
  const INDOLE = { larva: [.45, 0], volpe: [.35, -.8], luna: [.2, -.4], sole: [.8, .2], giullare: [.9, .9], dottore: [.25, -.2], farfalla: [.55, .6], moretta: [.3, -.6], cervo: [.6, .4], gatto: [.5, -.5], piangente: [.15, .5], medusa: [.6, -.7], orcus: [.7, -.9], gufo: [.3, .3], teschio: [.95, 0], ariete: [.85, -.3], re: [.5, -.8] };
  const FRASI = {
    scelgo: ['Tocca a te.', 'Prego.', 'Vai tu.', 'Con permesso.', 'Ti vedo comodo.'], vendetta: ['Adesso ridi.', 'Te la ricordi?', 'Ricambio.', 'Ero in debito.'], io: ['Faccio io.', 'Guardate.', 'Che sarà mai.', 'Me lo sento.'], salvo: ['Niente.', 'Tutto qui?', 'Ancora intera.', 'Buono, Orcus.'], morso: ['Ahi!', 'Maledetto!', 'La mia mano!', 'Non ridete.'], indica: ['Ti sfido.', 'Quello, se hai fegato.', 'Fidati.', 'Quello è sicuro.'],
    sfotto: ['Che peccato.', 'Era ovvio.', 'Una di meno.', 'Io l’avevo detto.', 'Ti è rimasto un dito?', 'Ci vediamo sotto.'], fretta: ['Allora?', 'Si fa notte.', 'Orcus ha fame.', 'Coraggio.'], ferito: ['Questa te la rendo.', 'Bravo, ridi.', 'Segnato.', 'La mia giacca!'], grazie: ['Che gentile.', 'Per me?', 'Mi commuovi.'],
    gesto: ['Fidati.', 'Quello no!', 'Vai tu!', 'Codardo!', 'Ah ah ah!', 'Questa la paghi.', 'Ti trema la mano?', 'Hai paura?', 'Lo sapevo.', 'Ti è andata bene.', 'Muoviti!', 'Bravo.'],
  };
  /* le provocazioni: gesti della mano, cose da tirare, scherzi. Non cambiano la partita */
  const GESTI = { corna: 'Le corna', borsa: 'Ma che vuoi?', no: 'Eh no', ciao: 'Ciao ciao', applauso: 'Applauso', pollice: 'Pollice giù' };
  const LANCI = { pomodoro: 'Pomodoro', uovo: 'Uovo', scarpa: 'Scarpa', rosa: 'Rosa' };

  // i numeri che decidono quanto pesano i talismani, tutti qui: si cambiano e si riprovano con migliaia di partite (prove/tarat.js, prove/bravot.js)
  const MISURE = { fortuna: 1 / 6, corno: 1 / 3, elastico: 1 / 3, tasche: 2, ditali: 2, lupo: 2, sale: 1, dado: 2 };
  const T_COMANDO = 20000, T_SCELTA = 14000, T_TALISMANO = 20000, T_INSIEME = 9000, T_MICCIA = 15000, MAXO = 4;
  const mescola = (l, c) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(c() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const lim = x => x < 0 ? 0 : x > 1 ? 1 : x, fila = n => Array.from({ length: n }, (_, i) => i);
  const candeleDi = n => n <= 4 ? 3 : 2;
  // più siete vivi, più denti ha: sei fino a quattro, poi spunta la seconda fila
  const dentiPer = v => v <= 4 ? 6 : v <= 6 ? 8 : v <= 8 ? 10 : 12;
  // quanto restano aperte le sfide: se c'è una persona che può lanciarne, le si lascia il tempo di farlo
  const T_SFIDA = 2800, T_SFIDA_BOT = 1300;

  class Banco {
    constructor({ posti, dico, tempo = orologio, caso = Math.random, scuola = false, boss = null, patti = [], ritmo = 1, talismani = false }) {
      Object.assign(this, { posti, dico, T: tempo, caso, scuola, boss, ritmo }); const n = posti.length;
      this.conTalismani = talismani && !boss && !scuola; this.tal = posti.map((_, p) => boss && p === boss.io ? [...patti] : []); this.offerte = {};
      this.pool = boss ? [...BASE, ...NUOVI.slice(0, boss.nuovi || 0)] : scuola ? ['lente', 'tenaglia', 'guanto', 'specchio', 'catena', 'fiammifero'] : ['lente', 'fiammifero', ...mescola([...BASE, ...NUOVI].filter(k => k !== 'lente' && k !== 'fiammifero'), caso).slice(0, 7)];
      this.g = posti.map((_, i) => { const m = boss ? i === boss.io ? boss.mie || 3 : boss.candele : candeleDi(n); return { max: m, candele: m, ogg: [], tornato: false, sa: {}, senti: [], brace: false, pelle: false, bende: 0 }; });
      if (boss) for (let i = 0; i < (boss.ogg || 0); i++) this.g[1 - boss.io].ogg.push(this.pesca(1 - boss.io)); posti.forEach((_, p) => this.corredo(p));
      this.capo = scuola ? n - 1 : boss ? boss.io : Math.floor(caso() * n); this.mano = null; this.da = null; this.nBocca = 0; this.denti = []; this.umore = null; this.fame = false; this.oro = null; this.piatto = []; this.taglia = null; this.micc = null; this.scelte = {}; this.nInsieme = 0; this.fase = 'attesa'; this.indici = {}; this.dito = null; this.azzeraMano();
      this.timer = new Set(); this.chiuso = false; this.fermo = null; this.finita = false; this.nMani = 0; this.scade = 0; this.nTornati = 0; this.fretta = n >= 8 ? .65 : 1; this.sfide = false; this.tApre = null; this.passati = new Set(); this.occhiate = {}; this.viste = []; this.usciti = [];
      this.torti = posti.map(() => ({})); this.zitti = {}; this.scherzi = {}; this.conti = posti.map(() => ({ sole: 0, mandati: 0, morsi: 0, tentati: 0, salve: 0 }));
    }
    // quello che i talismani danno prima di cominciare
    corredo(p) { const G = this.g[p]; if (this.ha(p, 'candela')) { G.max++; G.candele++; } if (this.ha(p, 'pelle')) G.pelle = true; if (this.ha(p, 'guanto')) for (let i = 0; i < MISURE.ditali; i++) G.ogg.push('guanto'); if (this.ha(p, 'tasche')) this.regala(p, MISURE.tasche); }
    azzeraMano() { this.catena = null; this.benzina = false; this.guanto = false; this.fili = false; this.corda = false; this.clessidra = false; }

    // ---- il tempo: ogni attesa si può fermare (pausa) e riprendere da dove era
    tra(ms, f) { const o = { f, resta: ms, da: this.T.ora(), id: null }; if (this.fermo === null) o.id = this.T.tra(ms, () => { this.timer.delete(o); if (!this.chiuso) f(); }); this.timer.add(o); return o; }
    basta(o) { if (o) { this.T.basta(o.id); this.timer.delete(o); } }
    pausa(si) {
      if (si === (this.fermo !== null) || this.chiuso) return; const t = this.T.ora();
      if (si) { this.fermo = t; for (const o of this.timer) { this.T.basta(o.id); o.resta -= t - o.da; } return; }
      this.scade += t - this.fermo; this.fermo = null; for (const o of this.timer) { o.da = t; o.id = this.T.tra(Math.max(0, o.resta), () => { this.timer.delete(o); if (!this.chiuso) o.f(); }); }
    }
    chiudi() { this.chiuso = true; for (const o of this.timer) this.T.basta(o.id); this.timer.clear(); }

    // ---- domande semplici
    a(p, ev) { this.dico(p, ev, null); } tutti(ev, priv = null) { this.dico(null, ev, priv); }
    bot(p) { return this.posti[p].bot; } vivo(p) { return this.g[p] && this.g[p].candele > 0; } ha(p, t) { return this.tal[p].includes(t); }
    get vivi() { return this.g.map((q, i) => q.candele > 0 ? i : -1).filter(i => i >= 0); }
    su() { return this.denti.map((d, i) => d.s === 'su' ? i : -1).filter(i => i >= 0); } mordono() { return this.denti.filter(d => d.s === 'su' && d.m).length; }
    maxO(p) { return this.ha(p, 'tasche') ? 6 : MAXO; } posto(p) { return this.g[p].ogg.length < this.maxO(p); }
    doppio() { return this.umore === 'ingorda' || this.fame || !!(this.boss && this.boss.trucco === 'orcus'); }
    // quante luci rosse vede ognuno: con le luci spente nessuno, contro la Luna solo lei
    luci(p) { if (this.umore === 'cieca') return null; if (this.boss && this.boss.trucco === 'luna' && p === this.boss.io) return null; return this.mordono(); }
    // i due denti accanto, nella stessa fila
    vicini(i) { const a = i < 6 ? 0 : 6, b = i < 6 ? 5 : this.denti.length - 1; return [i - 1, i, i + 1].filter(j => j >= a && j <= b && this.denti[j].s === 'su'); }
    mali() { return this.g.map(q => ({ b: q.bende === this.nBocca && this.nBocca > 0 })); }
    // quando mordono tutti i denti rimasti, chi vede le luci sa già come va a finire: non c'è più niente da sfidare
    certo(p) { return this.luci(p) !== null && this.mordono() === this.su().length; }

    // ---- quello che si racconta a chi arriva adesso, o a chi ha perso un pezzo
    vista(p) {
      const G = this.g[p]; return {
        t: 'tutto', io: p, posti: this.posti, g: this.g.map(q => ({ max: q.max, candele: q.candele, n: q.ogg.length, tornato: q.tornato })), mali: this.mali(), tal: this.tal, pool: this.pool, ogg: [...G.ogg], maxO: this.maxO(p),
        denti: this.denti.map(d => ({ s: d.s, m: d.s === 'su' ? undefined : d.m })), oro: this.oro, sa: { ...G.sa }, senti: G.senti.map(s => ({ l: [...s.l], n: s.n, i: s.i })), luci: this.luci(p), umore: this.umore, fame: this.fame, nBocca: this.nBocca, fase: this.fase, capo: this.capo, mano: this.mano, da: this.da, dito: this.dito, indici: { ...this.indici }, oracolo: this.fase === 'scelta' ? this.oracolo : null,
        piatto: [...this.piatto], taglia: this.taglia, miccia: this.mic(), pronti: Object.keys(this.scelte).map(Number), scelto: this.scelte[p] === undefined ? null : this.scelte[p],
        fili: this.fili, benzina: this.benzina, catena: this.catena, guanto: this.guanto, corda: this.corda, clessidra: this.clessidra, resta: Math.max(0, this.scade - this.T.ora()), sfide: this.sfide, sfida: this.fase === 'scelta' && this.sfide && this.puoSfidare(p), tre: this.fase === 'talismani' && !this.tal[p].length ? this.offerte[p] : null, vince: this.vince, boss: this.boss ? { ...this.boss } : null,
      };
    }
    // ---- la copia che gli altri telefoni tengono da parte: se il banco sparisce, si riparte da qui con un round nuovo
    salva() { return { nTornati: this.nTornati, fame: !!this.fame, tal: this.tal.map(l => [...l]), pool: [...this.pool], usciti: [...this.usciti], viste: [...this.viste], g: this.g.map(q => ({ ...q, ogg: [...q.ogg], sa: {}, senti: [] })), capo: this.capo, nBocca: this.nBocca, conti: this.conti.map(c => ({ ...c })), nMani: this.nMani }; }
    riprendi(s) { this.g = s.g.map(q => ({ ...q, ogg: [...(q.ogg || [])], sa: {}, senti: [] })); this.tal = this.posti.map((_, p) => [...((s.tal || [])[p] || [])]); this.pool = s.pool || this.pool; this.usciti = [...(s.usciti || [])]; this.viste = [...(s.viste || [])]; this.capo = s.capo; this.nBocca = Math.max(0, s.nBocca - 1); this.conti = s.conti.map(c => ({ ...c })); this.nMani = s.nMani; this.nTornati = s.nTornati || 0; this.fame = !!s.fame; this.senzaRegalo = true; this.tutti({}, p => this.vista(p)); this.tra(1200, () => this.bocca()); }
    // un posto passa dal bot a una persona, o il contrario
    diventa(p, bot, dati = {}) { Object.assign(this.posti[p], dati, { bot }); this.tuttiPronti(); if (!bot) return; if (this.fase === 'talismani') return this.prendeTalismano(p, null); if (this.fase === 'insieme' && this.scelte[p] === undefined) this.tra(700, () => this.punta(p, this.suoDente(p))); if (this.fase === 'comando' && this.capo === p) this.tra(900, () => this.pensaComando(p)); if (this.fase === 'scelta' && this.chiPreme() === p && !this.sfide) this.tra(900, () => this.pensa(p)); }

    // ---- si comincia: prima i talismani, poi il primo round
    inizia() { this.tutti({}, p => ({ ...this.vista(p), t: 'inizio' })); this.tra(1000, () => this.conTalismani ? this.offri() : this.bocca()); }
    offri() {
      this.fase = 'talismani'; const mazzo = Object.keys(TALISMANI).filter(k => !TALISMANI[k].boss && this.posti.length >= (TALISMANI[k].da || 0)); this.posti.forEach((_, p) => { const l = mescola(mazzo, this.caso).slice(0, 3); this.offerte[p] = l; });
      const ms = T_TALISMANO; this.scade = this.T.ora() + ms; this.tutti({ t: 'talismani', ms }, p => ({ tre: this.offerte[p] })); this.tScade = this.tra(ms + 500, () => this.posti.forEach((_, p) => this.prendeTalismano(p, null)));
      this.posti.forEach((_, p) => { if (this.bot(p)) this.prendeTalismano(p, null); });
    }
    prendeTalismano(p, k) {
      if (this.fase !== 'talismani' || this.tal[p].length) return; const l = this.offerte[p]; this.tal[p] = [l.includes(k) ? k : l[Math.floor(this.caso() * l.length)]]; this.tutti({ t: 'scelse', p, quanti: this.tal.filter(x => x.length).length }); if (!this.tal.every(x => x.length)) return;
      this.basta(this.tScade); this.fase = 'attesa'; this.posti.forEach((_, q) => this.corredo(q)); this.tutti({ t: 'patto', tal: this.tal, pool: this.pool, g: this.g.map(q => ({ max: q.max, candele: q.candele, n: q.ogg.length, tornato: false })) }, q => ({ ogg: [...this.g[q].ogg], maxO: this.maxO(q) })); this.tra(1900, () => this.bocca());
    }

    // ---- gli oggetti che arrivano
    pesca(p, no = []) { const n = this.posti.length, l = this.pool.filter(k => !no.includes(k) && !(p !== undefined && this.g[p].ogg.filter(x => x === k).length > 1)), pe = k => OGGETTI[k].peso * (k === 'fiammifero' && n > 7 ? .4 : 1); let s = l.reduce((a, k) => a + pe(k), 0) * this.caso(); for (const k of l) { s -= pe(k); if (s <= 0) return k; } return 'lente'; }
    regala(p, n = 1) { const l = []; for (let i = 0; i < n && this.posto(p); i++) { const k = this.pesca(p, l); this.g[p].ogg.push(k); l.push(k); } return l; }
    // un oggetto a caso passa da una tasca all'altra
    ruba(da, a) { const D = this.g[da], A = this.g[a]; if (!D.ogg.length || !this.posto(a)) return null; const k = D.ogg.splice(Math.floor(this.caso() * D.ogg.length), 1)[0]; A.ogg.push(k); return k; }

    // ---- un round nuovo: tanti denti quanti siete, e tante luci rosse quanti ne mordono
    quanti(D) { const v = this.vivi.length, c = this.caso(), tra = (a, p, q) => a + (c < p ? 0 : c < q ? 1 : 2); if (this.boss && this.boss.trucco === 'giullare') return 3; if (this.nBocca === 1 && this.scuola) return 1; if (D === 12) return tra(4, .3, .75); if (D === 10) return tra(3, .25, .7); if (D === 8) return tra(2, .2, .7); return v >= 3 ? tra(1, .15, .7) : tra(1, .3, .7); }
    // nei round pari una regola, mai la stessa due volte finché non sono finite. Alcune in due non hanno senso, e il doppio morso solo se le candele erano tre
    regola() {
      const v = this.vivi.length, si = k => !(k === 'fame') && !(k === 'ingorda' && (this.fame || v < 3 || candeleDi(this.posti.length) < 3)) && !(/^(corda|leste|taglia)$/.test(k) && v < 3) && !(k === 'corda' && this.vivi.every(p => this.g[p].candele < 2)) && !(k === 'taglia' && this.ricercato() === null);
      let l = Object.keys(REGOLE).filter(k => si(k) && !this.viste.includes(k)); if (!l.length) { this.viste = []; l = Object.keys(REGOLE).filter(si); } const k = l[Math.floor(this.caso() * l.length)]; this.viste.push(k); return k;
    }
    // la taglia va su chi sta meglio: più candele, poi più oggetti
    ricercato(no = null) { const l = mescola(this.vivi.filter(p => p !== no && !this.ha(p, 'sale')), this.caso).sort((a, b) => this.g[b].candele - this.g[a].candele || this.g[b].ogg.length - this.g[a].ogg.length); return l.length ? l[0] : null; }
    bocca() {
      this.nBocca++; this.frena(); const v = this.vivi, N = this.posti.length, senza = this.boss && this.boss.senza, libero = !this.boss && !this.scuola; this.umore = null; this.oro = null; this.piatto = []; this.taglia = null; this.micc = null; this.scelte = {};
      /* se la partita va per le lunghe Orcus si affama, e da lì in poi ogni morso ne spegne due */
      if (libero && !this.fame && this.nBocca >= (N > 9 ? 3 : N > 7 ? 4 : N > 4 ? 5 : 7) && v.length > 1) { this.fame = true; this.umore = 'fame'; } else if (libero && this.nBocca % 2 === 0) this.umore = this.regola();
      const D = this.boss ? 6 : dentiPer(v.length), n = this.quanti(D); let m = mescola(fila(D), this.caso).slice(0, n);
      // il dente d'oro: nei round senza regola, dal secondo in poi. Morde una volta su due, qualunque cosa dicano le luci
      if (!this.umore && !this.scuola && this.nBocca > 1 && !senza && this.caso() < (this.boss ? .34 : 1)) { this.oro = Math.floor(this.caso() * D); const altri = mescola(fila(D).filter(i => i !== this.oro), this.caso); m = this.caso() < .5 ? [this.oro, ...altri.slice(0, n - 1)] : altri.slice(0, n); }
      this.denti = fila(D).map(i => ({ s: 'su', m: m.includes(i) })); this.occhiate = {}; this.fase = 'bocca'; this.mano = this.da = null; this.indici = {}; this.dito = null; this.azzeraMano(); for (const q of this.g) { q.sa = {}; q.senti = []; }
      // il regalo di inizio round va a chi ha meno di due oggetti: fare scorta non conviene, e chi è rimasto senza si riprende
      const doni = {}; if (this.nBocca > 1 && !senza && !this.senzaRegalo && !(N > 7 && this.nBocca % 2)) for (const p of v) if (this.boss || this.g[p].ogg.length < 2) doni[p] = this.regala(p, this.boss ? (this.nBocca === 2 || p !== this.boss.io && this.boss.doni ? 2 : 1) : v.length === 2 ? 2 : 1); this.senzaRegalo = false; let ruba = null;
      if (this.boss) { const io = this.boss.io, lui = 1 - io, G = this.g[io]; if (this.boss.trucco === 'volpe' && G.ogg.length > 1) { ruba = G.ogg.splice(Math.floor(this.caso() * G.ogg.length), 1)[0]; if (this.posto(lui)) this.g[lui].ogg.push(ruba); } if (this.boss.trucco === 'sole') for (const i of m) this.g[lui].sa[i] = true; }
      for (const p of v) { if (this.ha(p, 'occhio') && !this.umore) { const i = Math.floor(this.caso() * D); this.g[p].sa[i] = m.includes(i); } if (this.ha(p, 'sale') && this.umore) doni[p] = [...(doni[p] || []), ...this.regala(p, MISURE.sale)]; if (this.ha(p, 'comando')) { this.capo = p; if (this.nBocca > 1 && !senza) doni[p] = [...(doni[p] || []), ...this.regala(p)]; } }
      if (!this.vivo(this.capo)) this.capo = this.dopo(this.capo);
      if (this.umore === 'piatto') this.piatto = [this.pesca(), this.pesca()]; if (this.umore === 'taglia') this.taglia = this.ricercato(); if (this.umore === 'miccia') this.micc = { tot: T_MICCIA, resta: T_MICCIA, o: null };
      this.tutti({ t: 'bocca', n: this.nBocca, nd: D, umore: this.umore, piatto: [...this.piatto], taglia: this.taglia, miccia: this.mic(), fame: this.fame, oro: this.oro, ruba, capo: this.capo, quanti: this.g.map(q => q.ogg.length), mali: this.mali() }, p => ({ luci: this.luci(p), doni: doni[p] || [], ogg: [...this.g[p].ogg], sa: { ...this.g[p].sa } }));
      this.tra((this.umore ? 4700 : ruba || this.oro !== null ? 4200 : 2700) + (Object.keys(doni).length ? 700 : 0), () => this.umore === 'tutti' ? this.insieme() : this.comanda());
    }
    dopo(p) { const n = this.posti.length; for (let i = 1; i <= n; i++) if (this.vivo((p + i) % n)) return (p + i) % n; return p; }

    // ---- chi comanda sceglie chi mette la mano
    comanda() {
      if (this.vivi.length <= 1) return this.fine(); if (!this.vivo(this.capo)) this.capo = this.dopo(this.capo); if (!this.mordono() || !this.su().length) return this.bocca();
      this.fase = 'comando'; this.nUsi = 0; this.mano = this.da = null; this.azzeraMano(); this.indici = {}; this.dito = null;
      const p = this.capo, ms = Math.round(T_COMANDO * this.fretta) + (this.scuola && this.nMani < 4 ? 25000 : 0); this.scade = this.T.ora() + ms; this.brucia(); this.tutti({ t: 'comanda', p, ms, miccia: this.mic() }); this.tScade = this.tra(ms + 400, () => this.manda(p, p)); if (this.bot(p)) this.tra((900 + this.caso() * 1300) * this.ritmo, () => this.pensaComando(p)); else this.impaziente(p, 'comando');
    }
    manda(da, a) {
      if (this.fase !== 'comando' || da !== this.capo || !this.vivo(a)) return; if (this.fili && a === da) return; this.basta(this.tScade); this.frena(); this.mano = a; this.da = da; if (a !== da && this.umore === 'burattini' && !this.ha(a, 'sale')) this.fili = true; if (a !== da) { this.torti[a][da] = (this.torti[a][da] || 0) + 1; } else this.conti[a].sole++; this.scelta(a === da ? 'io' : 'altro');
    }

    // ---- chi mette la mano sceglie il dente; prima però gli altri hanno un momento per sfidarlo
    scelta(modo) {
      this.fase = 'scelta'; this.modo = modo; this.nUsi = 0; this.indici = {}; this.dito = null; this.guanto = false; this.corda = false; const p = this.mano, pietra = !!(this.boss && this.boss.trucco === 'medusa' && p === this.boss.io && this.da !== p); this.pietra = pietra;
      const ms = this.clessidra ? 3600 : pietra ? 5500 : Math.round(T_SCELTA * this.fretta) + (this.scuola && this.nMani < 4 ? 20000 : 0), chi = this.chiPreme();
      this.basta(this.tApre); this.basta(this.tScade); this.passati = new Set(); const pronti = this.fili || pietra || this.clessidra || this.nMani < 2 && this.scuola ? [] : this.posti.map((_, q) => q).filter(q => this.puoSfidare(q)), umani = pronti.some(q => !this.bot(q)), finta = this.boss && this.boss.trucco === 'luna' && !pronti.length && !this.fili && !this.clessidra, attesa = finta ? T_SFIDA_BOT : !pronti.length ? 0 : umani ? T_SFIDA + (this.scuola && this.nMani < 5 ? 3200 : 0) : Math.round(T_SFIDA_BOT * Math.max(.5, this.ritmo));
      this.sfide = attesa > 0; this.aperte = this.T.ora(); this.scade = this.T.ora() + attesa + ms; this.oracolo = null; if (this.umore === 'consiglio') { const su = this.su(), buoni = su.filter(i => !this.denti[i].m), cattivi = su.filter(i => this.denti[i].m), l = this.caso() < 2 / 3 && buoni.length || !cattivi.length ? buoni : cattivi; this.oracolo = l[Math.floor(this.caso() * l.length)]; }
      if (!attesa) this.brucia(); this.tutti({ t: 'scelto', p, da: this.da, modo, fili: this.fili, pietra, clessidra: this.clessidra, oracolo: this.oracolo, ms, attesa, miccia: this.mic() }, q => ({ sfida: pronti.includes(q) }));
      this.tScade = this.tra(attesa + ms + 900, () => { const l = this.su(); this.premi(chi, l[Math.floor(this.caso() * l.length)]); }); if (attesa) { this.tApre = this.tra(attesa, () => this.chiudiSfide()); this.pensaSfide(pronti.filter(q => this.bot(q))); } else if (this.bot(chi)) this.tra((this.clessidra ? 500 : 900 + this.caso() * 900) * this.ritmo, () => this.pensa(chi)); if (!this.bot(chi)) this.impaziente(chi, 'scelta');
    }
    // chi può sfidare: i vivi, e le ombre che possono ancora tornare. Mai quando è già sicuro che morde
    puoSfidare(p) { return p !== this.mano && p !== this.chiPreme() && !this.certo(p) && (this.vivo(p) || !this.g[p].tornato && !this.boss && this.nTornati < this.maxTornati() && this.vivi.length >= 3); }
    maxTornati() { return this.posti.length > 7 ? 2 : 3; }
    // appena tutte le persone hanno deciso (un dente, o «passo») non si aspetta oltre
    tuttiPronti() { if (!this.sfide) return; const l = this.posti.map((_, q) => q).filter(q => !this.bot(q) && this.puoSfidare(q)); if (l.length && l.every(q => this.indici[q] !== undefined || this.passati.has(q))) { this.basta(this.tApre); this.tApre = this.tra(Math.max(380, 950 - (this.T.ora() - this.aperte)), () => this.chiudiSfide()); } }
    chiudiSfide() { if (!this.sfide) return; this.sfide = false; this.basta(this.tApre); this.tApre = null; if (this.fase !== 'scelta') return; const chi = this.chiPreme(); this.brucia(); this.tutti({ t: 'chiuse', ms: Math.max(1500, this.scade - this.T.ora()), miccia: this.mic() }); if (this.bot(chi)) this.tra((220 + this.caso() * 620) * this.ritmo, () => this.pensa(chi)); }
    pensa(p) { return this.fili ? this.pensaFili(p) : this.pensaScelta(p); }
    chiPreme() { return this.fili ? this.da : this.mano; }

    // ---- il dente è premuto: qui si decide tutto, in una volta sola
    premi(p, i) {
      if (this.fase !== 'scelta' || this.sfide || p !== this.chiPreme() || !this.denti[i] || this.denti[i].s !== 'su') return; this.basta(this.tScade); this.frena(); this.fase = 'dente'; this.nMani++;
      if (this.scuola && this.nMani < 3 && this.denti[i].m) { const j = this.denti.findIndex((d, q) => q !== i && d.s === 'su' && !d.m); if (j >= 0) { this.denti[i].m = false; this.denti[j].m = true; } }
      const m = this.mano, da = this.da, solo = da === m, G = this.g[m], d = this.denti[i], morde = d.m, oro = this.oro === i, senza = this.boss && this.boss.senza, sale = this.ha(m, 'sale'), sfidanti = Object.keys(this.indici).map(Number).filter(q => this.indici[q] === i && q !== m); d.s = morde ? 'morso' : 'giu'; if (oro) this.oro = null;
      let perse = 0, salvo = null, brace = false, cura = false, pegno = 0, trascina = null, dono = [], conforto = [], bottino = [], preda = null, ruba = null, brilla = null; const premiati = [], torna = [];
      if (morde) {
        this.conti[m].morsi++; if (!solo) this.conti[da].mandati++;
        perse = (this.umore === 'ingorda' && !sale || this.fame || this.boss && this.boss.trucco === 'orcus' ? 2 : 1) * (this.benzina ? 2 : 1) * (oro ? 2 : 1); if (this.guanto) { perse = 0; salvo = 'guanto'; } else if (G.pelle) { perse = 0; G.pelle = false; salvo = 'pelle'; } else if (this.ha(m, 'fortuna') && this.caso() < MISURE.fortuna) { perse = 0; salvo = 'fortuna'; } perse = Math.min(perse, G.candele); G.candele -= perse;
        if (perse) {
          // la corda, regola o oggetto: tira giù anche chi ti ha scelto, ma mai la sua ultima candela
          if (!solo && (this.umore === 'corda' && !this.ha(da, 'sale') || this.corda) && this.g[da].candele > 1) { this.g[da].candele--; trascina = da; }
          if (this.umore === 'piatto' && !sale) { pegno = G.ogg.length; this.piatto.push(...G.ogg); G.ogg = []; }
          // la taglia: due oggetti a chi l'ha fatto mordere, e adesso il ricercato è lui
          if (this.taglia === m) { if (!solo) { preda = this.regala(da, 2); this.taglia = this.ha(da, 'sale') ? this.ricercato(m) : da; } else if (G.candele <= 0) this.taglia = this.ricercato(m); }
          if (this.boss && this.ha(m, 'brace') && G.candele === 1 && !G.brace) { G.brace = true; G.candele = 2; brace = true; } if (this.ha(m, 'lupo') && G.candele > 0) conforto = this.regala(m, MISURE.lupo);
          if (this.boss && this.boss.trucco === 'dottore' && m === this.boss.io) { const L = this.g[1 - m]; if (L.candele < L.max) { L.candele++; cura = true; } }
        }
        for (const P of sfidanti) { if (this.vivo(P)) { this.conti[P].tentati++; premiati.push([P, this.regala(P, this.ha(P, 'dado') ? MISURE.dado : 1)]); } else if (!this.g[P].tornato && !torna.length && this.nTornati < this.maxTornati() && this.vivi.length >= 3 && !this.boss) { this.conti[P].tentati++; torna.push(P); } }
        for (const P of torna) { this.nTornati++; this.g[P].tornato = true; this.g[P].candele = 1; this.usciti = this.usciti.filter(q => q !== P); }
      } else {
        this.conti[m].salve++;
        /* chi si salva: un oggetto se si era scelto da solo, e uno se ha accettato una sfida */
        if (this.umore === 'piatto') while (this.piatto.length && this.posto(m)) { bottino.push(this.piatto[0]); G.ogg.push(this.piatto.shift()); }
        dono = this.regala(m, (solo && !senza ? 1 : 0) + (this.ha(m, 'mancia') ? 1 : 0) + (sfidanti.some(q => !this.ha(q, 'dado')) ? this.ha(m, 'dado') ? MISURE.dado : 1 : 0));
        if (!solo && (this.umore === 'leste' && !this.ha(da, 'sale') || this.ha(m, 'corno') && this.caso() < MISURE.corno)) { const k = this.ruba(da, m); if (k) ruba = { a: da, k }; }
        if (oro) { if (G.candele < G.max) { G.candele++; brilla = 'candela'; } else { conforto = this.regala(m, 2); brilla = 'oggetti'; } }
      }
      this.ricorda(i, morde); const fuori = G.candele <= 0, attesa = Math.round(450 + this.caso() * 850), giul = !!(this.boss && this.boss.trucco === 'giullare' && !fuori), rimescola = giul && !morde; if (fuori) this.usciti.push(m); this.indici = {}; this.dito = null; this.oracolo = null;
      this.tutti({ t: 'dente', p: m, da, i, morde, perse, salvo, oro, brilla, trascina, pegno, piatto: [...this.piatto], bottino, taglia: this.taglia, preda: preda ? preda.length : null, ruba: ruba ? ruba.a : null, conforto: conforto.length, candele: this.g.map(q => q.candele), fuori, attesa, sfidanti, premiati: premiati.map(x => x[0]), torna, brace, cura, quanti: this.g.map(q => q.ogg.length), dono: dono.length },
        q => ({ luci: this.luci(q), dono: q === m ? dono : dono.length, conforto: q === m ? conforto : conforto.length, preso: ruba && (q === m || q === ruba.a) ? ruba.k : null, vinto: (premiati.find(x => x[0] === q) || [])[1] || null, preda: preda ? q === da ? preda : preda.length : null, ogg: [...this.g[q].ogg] }));
      this.commenta(m, da, morde, perse, attesa);
      const poi = this.catena !== null && this.vivo(this.catena) ? this.catena : fuori ? (this.vivo(da) && !solo ? da : this.dopo(m)) : m, piu = (trascina !== null ? 700 : 0) + (pegno ? 650 + pegno * 130 : 0) + (bottino.length ? 500 + bottino.length * 210 : 0) + (preda ? 1450 : 0) + (conforto.length || brilla ? 700 : 0) + (ruba ? 700 : 0), balla = !morde && this.umore === 'ballo' && this.mordono() > 0 && this.su().length > 1;
      this.tra(attesa + (morde ? (salvo ? 2500 : 3200) + (fuori ? 1500 : 0) + (torna.length ? 1900 : 0) + (premiati.length ? 700 : 0) : 1300 + (dono.length ? 500 : 0)) + piu, () => { this.capo = poi; if (rimescola) return this.rimescola(); if (giul && this.vivi.length > 1) return this.bocca(); if (balla) return this.balla(); this.comanda(); });
    }
    // quello che ognuno sapeva si aggiorna quando un dente non c'è più
    ricorda(i, morde) { for (const G of this.g) { delete G.sa[i]; for (const s of G.senti) if (s.l.includes(i)) { s.l = s.l.filter(j => j !== i); if (morde) s.n--; } this.deduci(G); } }
    // se fra i denti ascoltati non ne morde nessuno, o mordono tutti, non c'è più dubbio
    deduci(G) { G.senti = G.senti.filter(s => { if (!s.l.length) return false; if (s.n > 0 && s.n < s.l.length) return true; for (const j of s.l) G.sa[j] = s.n > 0; return false; }); }
    dimentica(i = null) { for (const G of this.g) { if (i === null) { G.sa = {}; G.senti = []; } else { delete G.sa[i]; G.senti = G.senti.filter(s => !s.l.includes(i)); } } }
    // chi morde cambia posto: il trucco del Giullare rialza anche i denti, i denti ballerini no
    rimescola() { const n = 3, m = mescola(fila(this.denti.length), this.caso).slice(0, n); this.denti = this.denti.map((d, i) => ({ s: 'su', m: m.includes(i) })); this.occhiate = {}; this.dimentica(); this.tutti({ t: 'rimescola' }, p => ({ luci: this.luci(p) })); this.tra(1900, () => this.comanda()); }
    balla() { const su = this.su(), n = this.mordono(), m = mescola(su, this.caso).slice(0, n); for (const i of su) this.denti[i].m = m.includes(i); this.occhiate = {}; this.dimentica(); this.tutti({ t: 'ballo' }); this.tra(1100, () => this.comanda()); }

    // ---- usare un oggetto
    puo(p, k) {
      const o = OGGETTI[k], G = this.g[p]; if (!o || !G.ogg.includes(k) || G.bende === this.nBocca) return false;
      if (this.fase === 'comando' && p === this.capo) { if (!o.C) return false; } else if (this.fase === 'scelta' && p === this.mano && !this.fili) { if (!o.S || this.pietra) return false; } else return false;
      const su = this.su().length, altri = this.vivi.filter(q => q !== p);
      return !(k === 'fiammifero' && G.candele >= G.max || (k === 'specchio' || k === 'corda') && this.da === p || k === 'guanto' && this.guanto || k === 'corda' && this.corda || k === 'catena' && this.catena !== null || k === 'fili' && (this.fili || this.umore === 'burattini') || k === 'benzina' && this.benzina || k === 'clessidra' && this.clessidra || k === 'tenaglia' && su < 2 || k === 'peperoncino' && su - this.mordono() < 2 || k === 'gancio' && !altri.some(q => this.g[q].ogg.length) || k === 'manette' && !altri.some(q => this.g[q].bende !== this.nBocca));
    }
    usa(p, k, x = null) {
      if (!this.puo(p, k)) return this.a(p, { t: 'no', che: k }); const o = OGGETTI[k], G = this.g[p];
      if (o.tocca === 'dente' && !(this.denti[x] && this.denti[x].s === 'su')) return; if (o.tocca === 'persona' && (!this.vivo(x) || x === p || k === 'gancio' && !this.g[x].ogg.length)) return this.a(p, { t: 'no', che: k });
      G.ogg.splice(G.ogg.indexOf(k), 1); const torna = this.ha(p, 'elastico') && this.caso() < MISURE.elastico; if (torna) G.ogg.push(k); this.nUsi++; this.scade += 2500; this.basta(this.tScade); this.frena(); const fase = this.fase, giro = this.nMani, resta = Math.max(2500, this.scade - this.T.ora());
      const ev = { t: 'oggetto', p, k, i: o.tocca === 'dente' ? x : null, a: o.tocca === 'persona' ? x : null, torna, n: G.ogg.length }, mie = q => q === p ? { ogg: [...G.ogg] } : {}, luci = q => ({ luci: this.luci(q), ...mie(q) }); let priv = mie, dopo = null;
      const nuovo = () => { this.capo = fase === 'scelta' ? this.mano : p; this.bocca(); };
      if (k === 'lente') { (this.occhiate[p] = this.occhiate[p] || []).push(x); const m = this.denti[x].m; for (let q = 0; q < this.g.length; q++) if (q === p || this.vivo(q) && this.ha(q, 'vetro')) this.g[q].sa[x] = m; priv = q => q === p ? { ogg: [...G.ogg], morde: m } : this.vivo(q) && this.ha(q, 'vetro') ? { spia: m } : {}; }
      if (k === 'stetoscopio') { const l = this.vicini(x), n = l.filter(i => this.denti[i].m).length; G.senti.push({ i: x, l, n }); this.deduci(G); this.g.forEach((H, q) => { if (q !== p && this.vivo(q) && this.ha(q, 'vetro')) { H.senti.push({ i: x, l: [...l], n }); this.deduci(H); } }); priv = q => q === p || this.vivo(q) && this.ha(q, 'vetro') ? { ...mie(q), sente: { i: x, l, n }, sa: { ...this.g[q].sa } } : {}; }
      if (k === 'tenaglia') { const d = this.denti[x]; d.s = 'via'; ev.morde = d.m; ev.oro = this.oro === x; if (ev.oro) this.oro = null; if (this.dito === x) this.dito = null; for (const q in this.indici) if (this.indici[q] === x) delete this.indici[q]; if (this.oracolo === x) this.oracolo = null; this.ricorda(x, d.m); priv = luci; if (!this.mordono()) dopo = nuovo; }
      if (k === 'sonnifero' || k === 'peperoncino') { const su = k === 'peperoncino', l = this.su().filter(i => this.denti[i].m !== su), i = l[Math.floor(this.caso() * l.length)]; this.denti[i].m = su; this.occhiate = {}; this.dimentica(i); priv = q => ({ ...luci(q), sa: { ...this.g[q].sa }, senti: this.g[q].senti.map(s => ({ ...s })) }); if (!this.mordono()) dopo = nuovo; }
      if (k === 'gancio') { const c = this.ruba(x, p); ev.n = G.ogg.length; ev.na = this.g[x].ogg.length; priv = q => q === p || q === x ? { ogg: [...this.g[q].ogg], preso: c } : {}; }
      if (k === 'manette') { this.g[x].bende = this.nBocca; ev.mali = this.mali(); }
      if (k === 'moneta') { ev.testa = this.caso() < .5; if (ev.testa) { const l = this.regala(p, 2); ev.n = G.ogg.length; ev.dono = l.length; priv = q => q === p ? { ogg: [...G.ogg], dono: l } : {}; } else dopo = () => { this.fase = 'comando'; this.fili = false; this.manda(p, p); }; }
      if (this.sfide && !this.posti.some((_, q) => this.puoSfidare(q) && this.indici[q] === undefined)) { this.basta(this.tApre); this.tApre = this.tra(1500, () => this.chiudiSfide()); }
      if (k === 'guanto') this.guanto = true; if (k === 'catena') this.catena = p; if (k === 'benzina') this.benzina = true; if (k === 'fili') this.fili = true; if (k === 'corda') this.corda = true; if (k === 'clessidra') this.clessidra = true; if (k === 'fiammifero') { G.candele++; ev.candele = G.candele; }
      if (k === 'specchio') { const a = this.da; dopo = () => { this.torti[a][p] = (this.torti[a][p] || 0) + 1; this.mano = a; this.da = p; this.catena = null; this.scelta('specchio'); }; }
      this.tutti(ev, priv); if (dopo) { this.fase = 'dopo'; this.sfide = false; this.basta(this.tApre); this.tra(1700, dopo); return; }
      this.tScade = this.tra(resta + 400, () => { if (fase === 'comando') { if (this.fili) this.fili = false; this.manda(p, p); } else { const l = this.su(); this.premi(this.chiPreme(), l[Math.floor(this.caso() * l.length)]); } }); if (this.micc) this.tra(1700, () => { if (this.fase === fase && this.nMani === giro && !this.sfide) this.brucia(); }); this.tutti({ t: 'tempo', ms: resta, miccia: this.micc ? { ...this.mic(), v: !this.sfide } : null });
    }

    // ---- tutti insieme: ognuno punta un dente in segreto, poi la bocca si chiude su tutti. Dopo si va avanti coi denti rimasti
    insieme() {
      this.fase = 'insieme'; this.scelte = {}; this.pronta = false; this.mano = this.da = null; const ms = T_INSIEME; this.scade = this.T.ora() + ms; this.tutti({ t: 'insieme', ms }); this.tScade = this.tra(ms + 500, () => this.serra());
      for (const p of this.vivi) if (this.bot(p)) this.tra((700 + this.caso() * 2700) * Math.max(.5, this.ritmo), () => this.punta(p, this.suoDente(p)));
    }
    punta(p, i) {
      if (this.fase !== 'insieme' || !this.vivo(p) || !this.denti[i] || this.denti[i].s !== 'su' || this.scelte[p] === i) return; const nuovo = this.scelte[p] === undefined; this.scelte[p] = i; if (nuovo) this.tutti({ t: 'pronto', p });
      if (!this.pronta && this.vivi.every(q => this.scelte[q] !== undefined)) { this.pronta = true; this.basta(this.tScade); this.tScade = this.tra(700, () => this.serra()); }
    }
    serra() {
      if (this.fase !== 'insieme') return; this.fase = 'dente'; this.basta(this.tScade); const l = this.vivi, su = this.su(), quanto = this.fame ? 2 : 1, salvi = {}, colpiti = []; for (const p of l) if (this.scelte[p] === undefined) this.scelte[p] = this.aCaso(su);
      const scelte = { ...this.scelte }, morsi = l.filter(p => this.denti[scelte[p]].m); this.scelte = {};
      for (const p of morsi) { this.conti[p].morsi++; if (this.g[p].pelle) { this.g[p].pelle = false; salvi[p] = 'pelle'; } else if (this.ha(p, 'fortuna') && this.caso() < MISURE.fortuna) salvi[p] = 'fortuna'; else colpiti.push(p); }
      // se resterebbero tutti al buio il morso non conta: qualcuno deve pur vincere
      const grazia = colpiti.length === l.length && l.every(p => this.g[p].candele <= quanto), fuori = [], conforti = {}; if (!grazia) for (const p of colpiti) { const G = this.g[p]; G.candele = Math.max(0, G.candele - quanto); if (!G.candele) fuori.push(p); else if (this.ha(p, 'lupo')) conforti[p] = this.regala(p, MISURE.lupo); }
      for (const p of l) if (!morsi.includes(p)) this.conti[p].salve++; for (const i of new Set(Object.values(scelte))) { const d = this.denti[i]; d.s = d.m ? 'morso' : 'giu'; this.ricorda(i, d.m); } this.usciti.push(...mescola(fuori, this.caso));
      this.tutti({ t: 'serra', scelte, morsi, salvi, colpiti: grazia ? [] : colpiti, grazia, fuori, candele: this.g.map(q => q.candele), quanti: this.g.map(q => q.ogg.length) }, q => ({ luci: this.luci(q), ogg: [...this.g[q].ogg], conforto: conforti[q] || [] }));
      this.tra(3050 + (morsi.length ? 1000 + colpiti.length * 240 : 0) + (fuori.length ? 1300 : 0) + (Object.keys(conforti).length ? 700 : 0), () => this.comanda());
    }
    // ---- la miccia: brucia solo mentre qualcuno sta decidendo. Oggetti, sfide e morsi la fermano
    restaMiccia() { const m = this.micc; return m.o ? Math.max(0, m.o.resta - (this.fermo !== null ? 0 : this.T.ora() - m.o.da)) : m.resta; }
    mic() { return this.micc ? { r: Math.round(this.restaMiccia()), tot: this.micc.tot, v: !!this.micc.o } : null; }
    brucia() { const m = this.micc; if (m && !m.o) m.o = this.tra(m.resta, () => this.scoppia()); }
    frena() { const m = this.micc; if (m && m.o) { m.resta = Math.max(1250, this.restaMiccia()); /* chi la riceve ha sempre il tempo di premere, se è svelto */ this.basta(m.o); m.o = null; } }
    scoppia() {
      this.micc = null; if (this.fase !== 'comando' && this.fase !== 'scelta') return; const p = this.fase === 'comando' ? this.capo : this.chiPreme(), G = this.g[p], salvo = this.ha(p, 'sale'); this.basta(this.tScade); this.basta(this.tApre); this.basta(this.tBot); this.tBot = null; this.fase = 'scoppio'; this.sfide = false; this.indici = {}; this.dito = null; this.azzeraMano();
      if (!salvo) G.candele--; const fuori = G.candele <= 0; if (fuori) this.usciti.push(p); this.tutti({ t: 'scoppio', p, salvo, candele: this.g.map(q => q.candele), fuori }); this.tra(2150 + (fuori ? 1200 : 0), () => { this.capo = fuori ? this.dopo(p) : p; this.comanda(); });
    }

    // ---- la sfida: si indica un dente finché le sfide sono aperte. Se lo preme e morde, un oggetto a chi ha sfidato; se si salva, a chi ha messo la mano
    indica(p, i) { if (this.fase !== 'scelta' || !this.sfide || !this.puoSfidare(p) || !this.denti[i] || this.denti[i].s !== 'su') return; if (this.indici[p] === i) return; this.indici[p] = i; this.tutti({ t: 'indica', p, i }); this.tuttiPronti(); }
    passa(p) { if (this.fase !== 'scelta' || !this.sfide || !this.puoSfidare(p)) return; this.passati.add(p); this.tuttiPronti(); }
    mettiDito(p, i) { if (this.fase !== 'scelta' || this.sfide || p !== this.chiPreme()) return; if (i !== null && !(this.denti[i] && this.denti[i].s === 'su')) return; if (this.dito === i) return; this.dito = i; this.tutti({ t: 'dito', p: this.mano, i }); if (i !== null) this.buhDeiBot(p); }
    mossa(p, m) {
      if (this.chiuso || this.fermo !== null || !m) return;
      switch (m.t) { case 'manda': return this.manda(p, m.a); case 'premi': return this.premi(p, m.i); case 'usa': return this.usa(p, String(m.k), m.x === undefined ? null : m.x); case 'indica': return this.indica(p, m.i); case 'passo': return this.passa(p); case 'punta': return this.punta(p, m.i); case 'dito': return this.mettiDito(p, m.i === undefined ? null : m.i); case 'talismano': return this.prendeTalismano(p, String(m.k)); case 'voce': return this.parla(p, 'gesto', m.k); case 'gesto': case 'tira': case 'soffia': case 'bussa': case 'buh': return this.provoca(p, m); }
    }
    fine() { if (this.finita) return; this.finita = true; this.fase = 'fine'; this.vince = this.vivi[0]; this.tutti({ t: 'fine', vince: this.vince, mani: this.nMani, premi: this.premi_(), ordine: [this.vince, ...[...this.usciti].reverse()].filter((q, i, l) => q !== undefined && l.indexOf(q) === i) }); }
    // tre titoli per riderci su, ognuno a una persona diversa
    premi_() { const presi = new Set(), l = []; for (const k of ['mandati', 'sole', 'morsi', 'tentati', 'salve']) { const q = this.conti.map((c, p) => [c[k], p]).filter(x => x[0] > 1 && !presi.has(x[1])).sort((a, b) => b[0] - a[0])[0]; if (q && l.length < 3) { presi.add(q[1]); l.push({ k, p: q[1], n: q[0] }); } } return l; }

    // ---- le parole e le provocazioni: non cambiano niente, ma fanno compagnia
    parla(p, tipo, k) { const t = this.T.ora(); if (t < (this.zitti[p] || 0) || tipo !== 'gesto' && t < (this.zitti.tutti || 0) || !FRASI[tipo]) return; const l = FRASI[tipo]; if (tipo === 'gesto') { if (!(k >= 0 && k < l.length)) return; this.zitti[p] = t + 1700; this.tutti({ t: 'voce', p, tipo, k: Math.floor(k) }); return this.rispondono(p); } this.zitti[p] = t + 5000; this.zitti.tutti = t + 900; this.tutti({ t: 'voce', p, tipo, k: Math.floor(this.caso() * l.length) }); }
    // gesti, lanci e scherzi hanno un tempo di riposo, così nessuno può esagerare
    provoca(p, m) {
      const t = this.T.ora(), Z = this.scherzi, libero = (k, ms) => t >= (Z[k + p] || 0) && (Z[k + p] = t + ms, true), a = m.a, su = a !== p && this.posti[a];
      if (m.t === 'gesto') { if (!GESTI[m.k] || !libero('g', 1900)) return; this.tutti({ t: 'gesto', p, k: m.k }); return this.rispondono(p); }
      if (m.t === 'tira') { if (!LANCI[m.k] || !su || !libero('t', 2600)) return; this.tutti({ t: 'tira', p, a, k: m.k }); return this.offeso(a, p, m.k); }
      if (m.t === 'soffia') { if (!su || !this.vivo(a) || !libero('s', 6000)) return; this.tutti({ t: 'soffia', p, a }); return this.offeso(a, p, 'soffio'); }
      if (m.t === 'bussa') { if (!libero('b', 5000)) return; return this.tutti({ t: 'bussa', p }); }
      // «Buh!», una volta a round: una persona può staccare il dito dallo spavento, un bot ogni tanto ci casca e cambia dente
      if (m.t === 'buh') {
        const v = this.chiPreme(); if (this.fase !== 'scelta' || this.sfide || p === v || Z['h' + p] === this.nBocca) return; Z['h' + p] = this.nBocca; const i = this.dito, l = i === null ? [] : this.su().filter(j => j !== i), salta = this.bot(v) && this.tBot && l.length && this.caso() < .4; this.tutti({ t: 'buh', p, a: v, salta: !!salta }); if (!salta) return;
        this.basta(this.tBot); this.tBot = null; this.mettiDito(v, null); this.tra(800, () => this.bottone(v, l[Math.floor(this.caso() * l.length)]));
      }
    }
    // un bot colpito spesso ricambia
    offeso(a, p, k) { if (!this.bot(a) || this.bot(p)) return; const c = this.caso; this.tra(1300 + c() * 900, () => { if (k === 'rosa') return this.parla(a, 'grazie'); const r = c(); if (r < .45) this.provoca(a, { t: 'tira', a: p, k: ['pomodoro', 'uovo', 'scarpa'][Math.floor(c() * 3)] }); else if (r < .75) this.provoca(a, { t: 'gesto', k: ['corna', 'borsa', 'no'][Math.floor(c() * 3)] }); else this.parla(a, 'ferito'); }); }
    rispondono(p) { if (this.bot(p) || this.caso() > .4) return; const l = this.vivi.filter(q => this.bot(q)); if (!l.length) return; const q = l[Math.floor(this.caso() * l.length)], K = Object.keys(GESTI); this.tra(900 + this.caso() * 900, () => this.provoca(q, { t: 'gesto', k: K[Math.floor(this.caso() * K.length)] })); }
    // dopo ogni mano qualcuno ha sempre da ridire
    commenta(m, da, morde, perse, attesa) {
      const c = this.caso; if (this.bot(m) && c() < .4) this.tra(attesa + (morde ? 2100 : 700), () => this.parla(m, morde ? 'morso' : 'salvo')); if (!morde || !perse || this.bot(m)) return;
      const l = this.vivi.filter(q => q !== m && this.bot(q)); if (!l.length || c() > .5) return; const q = l.includes(da) && c() < .6 ? da : l[Math.floor(c() * l.length)]; this.tra(attesa + 2500, () => { const r = c(); if (r < .35) this.parla(q, 'sfotto'); else if (r < .75) this.provoca(q, { t: 'gesto', k: ['corna', 'applauso', 'ciao', 'pollice'][Math.floor(c() * 4)] }); else this.provoca(q, { t: 'tira', a: m, k: c() < .6 ? 'pomodoro' : 'uovo' }); });
    }
    // se una persona ci mette troppo, qualcuno bussa sul tavolo
    impaziente(p, fase) { const n = this.nMani, l = this.vivi.filter(q => q !== p && this.bot(q)); if (this.scuola || !l.length || this.caso() > .55) return; this.tra(7600 + this.caso() * 2500, () => { if (this.fase !== fase || this.nMani !== n || this.fermo !== null) return; const q = l[Math.floor(this.caso() * l.length)]; if (!this.vivo(q)) return; this.provoca(q, { t: 'bussa' }); if (this.caso() < .5) this.tra(350, () => this.parla(q, 'fretta')); }); }
    buhDeiBot(p) { if (this.bot(p) || this.scuola || this.nMani < 6 || this.caso() > .07) return; const l = this.vivi.filter(q => q !== p && this.bot(q)); if (l.length) this.tra(330 + this.caso() * 260, () => this.provoca(l[Math.floor(this.caso() * l.length)], { t: 'buh' })); }

    // ---- come ragionano i bot: contano i denti, ricordano i torti, e non sono perfetti
    // pr: per ogni dente, quanto è probabile che morda secondo quello che questo giocatore sa
    stima(p) {
      const G = this.g[p], su = this.su(), l = this.luci(p), tot = l === null ? Math.min(su.length, Math.max(1, Math.round(this.denti.length * .37))) : l, cat = su.filter(i => G.sa[i] === true), sic = su.filter(i => G.sa[i] === false), boh = su.filter(i => G.sa[i] === undefined), pr = {}; for (const i of cat) pr[i] = 1; for (const i of sic) pr[i] = 0;
      let resto = Math.max(0, tot - cat.length); const fuori = new Set(boh); if (this.oro !== null && fuori.has(this.oro) && tot > cat.length) { pr[this.oro] = .5; fuori.delete(this.oro); resto -= .5; } for (const s of G.senti) { const u = s.l.filter(i => fuori.has(i)); if (!u.length) continue; const r = lim((s.n - s.l.filter(i => G.sa[i] === true).length) / u.length); for (const i of u) { pr[i] = r; fuori.delete(i); } resto -= r * u.length; } const q = fuori.size ? lim(resto / fuori.size) : boh.length ? lim((tot - cat.length) / boh.length) : 1; for (const i of fuori) pr[i] = q; if (this.oracolo !== null && this.oracolo !== undefined && G.sa[this.oracolo] === undefined && pr[this.oracolo] !== undefined) pr[this.oracolo] = 1 / 3;
      const zero = su.filter(i => pr[i] === 0); return { su, cat, sic: zero, boh, q: boh.length ? lim((tot - cat.length) / boh.length) : 1, pr, mio: Math.min(...su.map(i => pr[i])) };
    }
    indole(p) { return INDOLE[this.posti[p].maschera] || [.5, 0]; }
    attendiBot(f, min = 1500, piu = 700) { this.tra((min + this.caso() * piu) * this.ritmo, f); }
    aCaso(l) { return l[Math.floor(this.caso() * l.length)]; }
    pensaComando(p) {
      if (this.fase !== 'comando' || this.capo !== p || !this.bot(p)) return; if (this.attende(p)) return; const G = this.g[p], c = this.caso, S = this.stima(p), [feg] = this.indole(p), ha = k => this.nUsi < 2 && this.puo(p, k), io = () => this.pensaComando(p), v = this.vivi, altri = v.filter(q => q !== p);
      if (ha('fiammifero') && c() < .85) { this.usa(p, 'fiammifero'); return this.attendiBot(io); }
      if (ha('gancio') && this.posto(p) && c() < .75) { const a = altri.filter(q => this.g[q].ogg.length).sort((a, b) => this.g[b].ogg.length - this.g[a].ogg.length)[0]; this.usa(p, 'gancio', a); return this.attendiBot(io); }
      if (!S.sic.length && S.boh.length > 1 && S.q > 0 && S.q < 1) { const k = ha('lente') && c() < .7 ? 'lente' : ha('stetoscopio') && S.boh.length > 2 && c() < .7 ? 'stetoscopio' : null; if (k) { this.usa(p, k, this.aCaso(S.boh)); return this.attendiBot(io, 1900); } }
      if (this.scuola && this.nMani < 2) { const u = v.find(q => !this.bot(q)); return this.manda(p, this.nMani && u !== undefined ? u : p); }
      if (ha('moneta') && G.ogg.length < 3 && S.mio < .45 && c() < .4 + .3 * feg) { this.usa(p, 'moneta'); return this.attendiBot(io, 2100); }
      let soglia = .19 + .20 * feg; if (v.length === 2) soglia += S.su.length % 2 ? -.04 : .10; const pieno = !this.posto(p); if (this.oro !== null && G.candele < G.max && S.pr[this.oro] < .5 && c() < .55) soglia = 1;
      if (!this.fili && (S.mio === 0 && !(pieno && c() < .5) || S.mio <= soglia && c() < .85)) { if (c() < .3) this.parla(p, 'io'); return this.manda(p, p); }
      if (ha('tenaglia') && S.boh.length > 2 && S.q > .3 && S.q < .7 && c() < .25) { this.usa(p, 'tenaglia', this.aCaso(S.boh)); return this.attendiBot(io, 2000); }
      if (ha('fili') && (S.cat.length || S.q > .6) && c() < .9) { this.usa(p, 'fili'); return this.attendiBot(io); }
      if (ha('peperoncino') && S.q >= .2 && c() < .75) { this.usa(p, 'peperoncino'); return this.attendiBot(io); }
      if (ha('benzina') && S.q >= .5 && v.some(q => q !== p && this.g[q].candele > 1) && c() < .8) { this.usa(p, 'benzina'); return this.attendiBot(io); }
      if (ha('clessidra') && S.q >= .3 && c() < .6) { this.usa(p, 'clessidra'); return this.attendiBot(io); }
      if (ha('manette') && c() < .6) { const a = altri.filter(q => this.g[q].bende !== this.nBocca && this.g[q].ogg.length > 1).sort((a, b) => this.g[b].ogg.length - this.g[a].ogg.length)[0]; if (a !== undefined) { this.usa(p, 'manette', a); return this.attendiBot(io); } }
      if (ha('catena') && S.q > .15 && S.q < .75 && c() < .7) { this.usa(p, 'catena'); return this.attendiBot(io); }
      const l = altri.map(q => [q, this.g[q].candele * .45 + Math.min(3, this.torti[p][q] || 0) * .55 + c() * 1.9 - (this.ha(q, 'corno') ? .1 : 0) + (this.taglia === q ? 1.5 : 0)]).sort((a, b) => b[1] - a[1]), a = l[0][0]; if (c() < .32) this.parla(p, (this.torti[p][a] || 0) > 1 ? 'vendetta' : 'scelgo'); this.torti[p][a] = Math.max(0, (this.torti[p][a] || 0) - 1); this.manda(p, a);
    }
    // con la miccia corta i bot fanno i furbi: aspettano, e passano la mano all'ultimo
    attende(p) { const m = this.micc; if (!m || !m.o || this.nUsi || this.furbo === this.nMani) return false; const r = this.restaMiccia(); if (r > 6500 || r < 1500 || this.caso() > .7) return false; this.furbo = this.nMani; this.tra(Math.max(100, r - 1150 - this.caso() * 1500), () => this.pensaComando(p)); return true; }
    suoDente(p) { const S = this.stima(p); return this.aCaso(S.su.filter(i => S.pr[i] === S.mio)); }
    pensaFili(p) { if (this.fase !== 'scelta' || !this.fili || this.da !== p) return; const S = this.stima(p), m = Math.max(...S.su.map(i => S.pr[i])); this.bottone(p, this.mira(this.aCaso(S.su.filter(i => S.pr[i] === m)))); }
    pensaScelta(p) {
      if (this.fase !== 'scelta' || this.sfide || this.mano !== p || this.fili || !this.bot(p)) return; const c = this.caso, S = this.stima(p), ha = k => !this.clessidra && this.nUsi < 2 && this.puo(p, k), io = () => this.pensaScelta(p);
      if (ha('fiammifero') && c() < .6) { this.usa(p, 'fiammifero'); return this.attendiBot(io); }
      if (S.mio > .3 && ha('specchio') && c() < .85) { if (c() < .5) this.parla(p, 'vendetta'); return this.usa(p, 'specchio'); }
      if (!S.sic.length && S.boh.length > 1 && S.mio > .12 && S.mio < 1) { const k = ha('lente') && c() < .85 ? 'lente' : ha('stetoscopio') && S.boh.length > 2 && c() < .8 ? 'stetoscopio' : null; if (k) { this.usa(p, k, this.aCaso(S.boh)); return this.attendiBot(io, 1900); } }
      if (S.mio > .28 && ha('sonnifero') && c() < .8) { this.usa(p, 'sonnifero'); return this.attendiBot(io, 1700); }
      if (S.mio > .32 && ha('guanto') && c() < .85) { this.usa(p, 'guanto'); return this.attendiBot(io, 1200); }
      if (S.mio > .25 && !this.guanto && ha('corda') && this.g[this.da].candele > 1 && c() < .85) { this.usa(p, 'corda'); return this.attendiBot(io, 1200); }
      if (S.mio > .4 && ha('tenaglia') && c() < .75) { this.usa(p, 'tenaglia', this.aCaso(S.cat.length ? S.cat : S.boh.length ? S.boh : S.su)); return this.attendiBot(io, 2000); }
      this.bottone(p, this.mira(this.scegliDente(p, S)), S);
    }
    // con la giostra anche i bot sbagliano mira: la luce si ferma spesso sul dente accanto
    mira(i) { if (this.umore !== 'giostra' || this.caso() < .4) return i; const l = this.ruota(), k = l.indexOf(i); return l[(k + (this.caso() < .5 ? 1 : l.length - 1)) % l.length]; }
    ruota() { return [...this.su().filter(i => i < 6), ...this.su().filter(i => i >= 6).reverse()]; }
    // quale dente: pesa il rischio, quello che c'è da vincere (una sfida, il dente d'oro) e quanto si fida di chi lo sfida
    scegliDente(p, S) {
      const c = this.caso, G = this.g[p], [feg, fid] = this.indole(p), posto = this.posto(p), base = (this.doppio() ? 2 : 1) * (this.benzina ? 2 : 1), costo = n => this.guanto ? .05 : (n >= G.candele ? 1.6 + .5 * G.candele : n) * (1.2 - .45 * feg); let b = S.su[0], bu = -99;
      for (const i of S.su) {
        const chi = Object.keys(this.indici).map(Number).filter(q => this.indici[q] === i), oro = this.oro === i; let r = S.pr[i], vale = 0;
        if (chi.length) { if (r > 0 && r < 1) r += (1 - r) * lim((chi.some(q => (this.occhiate[q] || []).includes(i)) ? .45 : .13) - .16 * fid); if (posto) vale += .34 + (this.ha(p, 'dado') ? .2 : 0); } if (oro) vale += G.candele < G.max ? 1 : posto ? .55 : 0;
        const u = (1 - r) * vale - r * costo(base * (oro ? 2 : 1)) + c() * .16; if (u > bu) { bu = u; b = i; }
      } return b;
    }
    // il dito del bot: a volte ci ripensa a metà
    bottone(p, i, S = null) { const c = this.caso, giro = S && !this.clessidra && !/^(miccia|giostra)$/.test(this.umore) && !S.sic.length && S.boh.length > 1 && c() < .34 ? this.aCaso(S.boh.filter(x => x !== i)) : null, giu = () => { if (this.fase !== 'scelta' || this.denti[i].s !== 'su') return this.fase === 'scelta' && this.pensa(p); this.mettiDito(p, i); this.tBot = this.tra(1150 * Math.max(.4, this.ritmo), () => { this.tBot = null; this.premi(p, i); }); }; if (giro === null || giro === undefined) return giu(); this.mettiDito(p, giro); this.tra((600 + c() * 400) * this.ritmo, () => { this.mettiDito(p, null); this.tra((350 + c() * 500) * this.ritmo, giu); }); }
    // chi sa che un dente morde ci prova quasi sempre; al buio sfida volentieri quando i rossi sono tanti
    pensaSfide(l) { const c = this.caso, f = Math.min(1, 3.4 / Math.max(1, l.length)), T = T_SFIDA_BOT * Math.max(.5, this.ritmo); for (const q of l) { const S = this.stima(q), [feg] = this.indole(q), p = !this.vivo(q) ? .9 : S.cat.length ? .85 : S.q >= .5 ? .60 : S.q >= .3 ? .22 + .22 * feg : .08 + .16 * feg; if (c() > p * f) continue; this.tra(T * (.22 + c() * .62), () => { if (this.fase !== 'scelta' || !this.sfide || this.indici[q] !== undefined) return; const S = this.stima(q), u = S.cat.length && c() < .85 ? S.cat : S.boh.length ? S.boh : S.su; if (!u.length) return; this.indica(q, this.aCaso(u)); if (c() < .16) this.parla(q, 'indica'); }); } }
  }
  return { MISURE, T_MICCIA, Banco, OGGETTI, BASE, NUOVI, REGOLE, TALISMANI, BOSS, FRASI, GESTI, LANCI, MAXO, dentiPer, candeleDi, mescola, T_COMANDO, T_SCELTA };
})();
if (typeof module !== 'undefined') module.exports = BANCO;
