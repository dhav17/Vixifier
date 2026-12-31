/* Si comincia: prima il tavolo, poi il resto delle maschere mentre si legge il menu. */
'use strict';
(async () => {
  Scena.monta(); Partita.collega(); Scherzi.collega(); Telefono.collega(); let v = 0; const gira = () => { clearTimeout(v); v = setTimeout(() => Scena.misura(), 60); }; addEventListener('resize', gira); addEventListener('orientationchange', gira); Menu.apri();
  // prima quello che si vede subito, e intanto la riga sulla tenda si riempie. Se la linea è lentissima, dopo un po' si entra lo stesso
  const primi = [...Scena.TAVOLO, ...Scena.V.posti.flatMap(p => Scena.volti(p.m))]; let n = 0; for (const q of primi) Scena.prendi([q]).then(() => $('#tenda i').style.setProperty('--p', ++n / primi.length));
  await Promise.race([Scena.prendi(primi), new Promise(s => setTimeout(s, 12000))]); $('#gioco').classList.add('pronto'); Amici.avvia(); if (window.Suoni) Suoni.scarica();
  await Scena.prendi(Scena.CANDELE); await Scena.prendi(Scena.BOCCHE); await Scena.prendi([...Scena.MANI, ...Scena.maniDi(Guardaroba.mio(), true), ...Scena.ATTR, ...Scena.PANNO]); await Scena.prendi([...Scena.FILA, ...Scena.TALI]); Scena.faiOmbre(); await Scena.prendi([...Scena.ORI, ...Scena.SCHERZI]); for (const [m] of [...MASCHERE, ...RARE]) await Scena.prendi(Scena.volti(m));
})();
