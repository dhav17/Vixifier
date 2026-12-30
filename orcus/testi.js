/* ORCUS, le parole. */
(function (X) {
  'use strict';
  X.VUOLE = ['cuori', 'occhi', 'teschi']; const UNO = ['cuore', 'occhio', 'teschio'], N = ['', 'Un', 'Due', 'Tre'];
  X.dichiara = (n, v) => `${N[n]} ${n === 1 ? UNO[v] : X.VUOLE[v]}`; X.quante = (n, v) => `${n} ${n === 1 ? UNO[v] : X.VUOLE[v]}`; X.nomeCarta = c => c === 3 ? 'jolly' : UNO[c];
  // il verso di Dante dice dove guardare
  X.CRE = {
    caronte: { verso: 'Caron dimonio,<br>con occhi di bragia', dove: 'Guardagli gli occhi', tic: 'gli si accendono gli occhi', mio: 'Accendi gli occhi' },
    minosse: { verso: 'cignesi con la coda<br>tante volte', dove: 'Guardagli la coda', tic: 'gli si muove la coda', mio: 'Muovi la coda' },
    cerbero: { verso: 'con tre gole<br>caninamente latra', dove: 'Guardagli le teste', tic: 'agita le teste', mio: 'Agita le teste' },
    minotauro: { verso: 'e quando vide noi,<br>sé stesso morse', dove: 'Guarda se si morde', tic: 'si morde', mio: 'Morditi' },
    gerione: { verso: 'Ecco la fiera<br>con la coda aguzza', dove: 'Guardagli la coda', tic: 'agita la coda', mio: 'Agita la coda' },
    bertran: { verso: 'e ’l capo tronco<br>tenea per le chiome', dove: 'Guarda la testa mozza', tic: 'la testa mozza apre gli occhi', mio: 'Apri gli occhi' },
    nembrotto: { verso: 'tienti col corno,<br>e con quel ti disfoga', dove: 'Guardagli il corno', tic: 'gli trema il corno', mio: 'Fai tremare il corno' },
    fialte: { verso: 'come Fïalte<br>a scuotersi fu presto', dove: 'Guarda se si scuote', tic: 'scuote le catene', mio: 'Scuoti le catene' },
    orcus: { verso: 'Non avean penne,<br>ma di vispistrello', dove: 'Guardagli le ali', tic: 'gli battono le ali', mio: 'Batti le ali' },
  };
  X.NOV = {
    jolly: { t: 'Il giullare', d: 'Vale sempre. Orcus lo mangia per buono qualunque cosa voglia.' },
    oro: { t: 'La zanna d’oro', d: 'Una zanna è d’oro. Chi la tocca ritrova un dito.' },
    buio: { t: 'Il buio', d: 'Quando parla il mostro si spengono le luci. Muovi il dito sullo schermo: fai luce tu.' },
    marci: { t: 'Due zanne marce', d: 'Adesso mordono in due.' },
  };
  // Virgilio, la guida: dice una cosa sola, quando serve
  X.V = {
    vere: v => `Orcus vuole ${X.VUOLE[v]}. Tocca le carte giuste: sono quelle in luce.`,
    dai: 'Adesso dalle a Orcus.',
    tic: k => `${{ caronte: 'Occhi di brace: sta mentendo!' }[k] || 'Eccolo il segnale: sta mentendo!'} Grida «Bugiardo!»`,
    zanna: 'Chi ha torto tocca una zanna. Una è marcia e morde: scegli tu quale fargli toccare.',
    mia: 'Tocca a te. Una zanna è marcia: guarda bene, ogni tanto trema.',
    menti: v => `Puoi mentire anche tu. Dagli una carta spenta e giura che è ${['un cuore', 'un occhio', 'un teschio'][v]}.`,
    cascato: 'Ci è cascato.',
    fine: 'Le ultime carte si scoprono sempre. Tieni una carta giusta per la fine.',
    fissa: 'Ti sta fissando: se menti adesso, ti scopre. Se dici il vero e ti accusa, paga lui.',
    fida: 'È tranquillo: è il momento di mentire.',
    conta: (n, v) => `Fai il conto: ci sono solo ${n} ${X.VUOLE[v]} in giro, e guarda quanti ne hai tu.`,
  };
})(window.X = {});
