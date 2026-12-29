/* Mendax, le parole: cosa dicono la Bocca e le creature. {d} diventa la dichiarazione, per esempio «Due rosse». */
(function (T) {
  'use strict';
  T.CRE = {
    rospo: { gioca: ['{d}. Cra.', 'Ehm… {d}.', '{d}, lo giuro.', '{d}. Credo.'], accusa: ['Cra! Bugiardo!', 'B-bugiardo!'], morso: ['CRAAA!', 'Il mio dito!'], salvo: ['Fiuuu.', 'Cra… vivo.'], ride: ['Cra cra cra!'], passa: ['Se lo dici tu…', 'Mi fido.'] },
    falena: { gioca: ['{d}, tesoro.', '{d}. Che luce!', 'Oh, {d}!', '{d}, caro.'], accusa: ['Bugiardo, tesoro!', 'Ti ho visto!'], morso: ['Le mie ali!', 'Ahia, ahia!'], salvo: ['Per un pelo.', 'Che brivido!'], ride: ['Hihihi!'], passa: ['Che carino.', 'Passo, caro.'] },
    becco: { gioca: ['{d}. Parola di dottore.', '{d}. Punto.', 'Diagnosi: {d}.', '{d}, signori.'], accusa: ['Menzogna!', 'Bugia acuta!'], morso: ['CRAC!', 'Un cerotto!'], salvo: ['Prognosi: salvo.', 'Tutto sano.'], ride: ['Kra kra!'], passa: ['Plausibile.', 'Prosegua.'] },
    cerone: { gioca: ['{d}… sfrigola.', '{d}, brillante!', 'Tieni: {d}.', '{d}. Mi sciolgo.'], accusa: ['Puzza di bugia!', 'Bruci, bugiardo!'], morso: ['Mi spengo!', 'La mia cera!'], salvo: ['Ancora acceso.', 'Che caldo.'], ride: ['Fssss-ah-ah!'], passa: ['Mah. Vada.', 'Scotta, passo.'] },
    vedova: { gioca: ['{d}, naturalmente.', '{d}. Fidati.', '{d}, come i miei mariti.', '{d}. Shhh.'], accusa: ['Bugiardo. Come lui.', 'Ti ho nella rete.'], morso: ['Che maniere!', 'Un’altra zampa…'], salvo: ['Ovvio.', 'Elegante, no?'], ride: ['Eh eh eh.'], passa: ['Interessante.', 'Per ora ti credo.'] },
    lanterna: { gioca: ['{d}. Glub.', 'Dal fondo: {d}.', '{d}, bocconcino.', '{d}. Vieni a vedere.'], accusa: ['Glub! Bugia!', 'Ti ho pescato!'], morso: ['GLUB!', 'Mi hai morso TU?'], salvo: ['Acqua passata.', 'Glub glub.'], ride: ['Blob blob blob!'], passa: ['Abbocco.', 'Mmm… va bene.'] },
    palombaro: { gioca: ['…{d}…', '*bolle* {d}.', '{d}. Passo e chiudo.', '…{d}. Credo.'], accusa: ['*BOLLE* Bugiardo!', 'Emergenza! Bugia!'], morso: ['*BOLLE!*', 'Falla nel guanto!'], salvo: ['Ossigeno a posto.', '*bolla di sollievo*'], ride: ['Bl bl bl bl!'], passa: ['…ricevuto.', 'Affermativo.'] },
    caprone: { gioca: ['{d}. Beee-ne.', '{d}, mortale.', 'Per le mie corna: {d}.', '{d}. Trema.'], accusa: ['Mentitore!', 'Sento puzza di bugia.'], morso: ['BEEEE!', 'Pagherai!'], salvo: ['Il destino mi ama.', 'Patetico.'], ride: ['Beh-eh-eh-eh!'], passa: ['Sia.', 'Ti osservo.'] },
    mendax: { gioca: ['{d}. Puoi fidarti.', '{d}. Mai mentito.', '{d}, piccolo mio.', 'Assaggia: {d}.'], accusa: ['BUGIARDO! Come me!', 'Riconosco una bugia.'], morso: ['AAARGH! Il mio dente!', 'NON QUELLO!'], salvo: ['Ha ha. Sano.', 'Continua a cercare.'], ride: ['HA HA HA!'], passa: ['Mmm… gustoso.', 'Ti credo. Forse.'] },
  };
  T.bocca = {
    fame: ['Ho fame di {f}.', 'Datemi {f}.', 'Voglio {f}. Adesso.', 'Oggi mi va qualcosa: {f}.', 'Annuso {f}. Dove sono?'],
    bugia: ['Le bugie hanno un buon sapore.', 'Lo sapevo. Io so tutto.', 'Vieni qui con quella mano.', 'Che attore. Che peccato.'],
    vero: ['Diceva la verità. Che noia.', 'Fidarsi era gratis.', 'Accusare a caso costa.', 'E adesso la mano, prego.'],
    morso: ['Gnam.', 'Croccante.', 'Uno in più per la mia criniera.', 'Ne avete ancora?', 'Grazie dello spuntino.'],
    sazia: ['Buono. Burp.', 'Pancia piena. Adesso le mani.', 'Ha svuotato il piatto!'],
  };
  T.frase = (cre, cosa, d = '') => {
    const l = (T.CRE[cre] || T.CRE.becco)[cosa] || ['…'], f = l[Math.random() * l.length | 0];
    return f.replace('{d}', f.startsWith('{d}') ? d : d.charAt(0).toLowerCase() + d.slice(1));       // maiuscola solo a inizio frase
  };
  T.dallaBocca = (cosa, f) => { const l = T.bocca[cosa]; return l[Math.random() * l.length | 0].replace('{f}', f || ''); };
})(window.Testi = {});
