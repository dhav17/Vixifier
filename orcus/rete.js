/* ORCUS, la rete.
   I telefoni si parlano passando da un "postino" pubblico (un broker MQTT: un servizio che smista messaggi a chi è nella stessa stanza).
   Se ne usano quattro insieme: se uno non risponde bastano gli altri.
   I messaggi sono cifrati con una chiave che sta solo nel link: il postino li porta ma non li può leggere. */
(function (N) {
  'use strict';
  const PROVA = new URLSearchParams(location.search).get('b'), LOCALE = PROVA && /^(localhost|127\.)/.test(location.hostname);
  const POSTINI = LOCALE ? PROVA.split(',') : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
  let fili = [], chiave = null, base = '', ricevi = () => { }, stato = () => { }; const visti = new Set();
  N.caso = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');

  const cifra = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chiave, new TextEncoder().encode(JSON.stringify(o)))), r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return r; };
  const decifraB = async b => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, chiave, b.slice(12))), decifra = async b => JSON.parse(new TextDecoder().decode(await decifraB(b)));

  // il postino e il disegnatore di codici QR pesano: si scaricano solo se si gioca con gli amici
  const uno = f => new Promise((si, no) => { const s = document.createElement('script'); s.src = f; s.onload = si; s.onerror = () => { s.remove(); no(Error(f)); }; document.head.append(s); }); let pronta = null;
  N.prepara = () => pronta = pronta || Promise.all([window.mqtt ? 0 : uno('mqtt.js?v=2a1cb8e3'), window.qrcode ? 0 : uno('qr.js?v=fbb6b69b')]).catch(e => { pronta = null; throw e; });
  N.vivi = () => fili.filter(c => c.connected).length;
  N.entra = async (stanza, segreto, quando, seCambia) => {
    N.esci(); ricevi = quando; stato = seCambia || stato;
    chiave = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('orcus ' + stanza + segreto)), 'AES-GCM', false, ['encrypt', 'decrypt']); base = 'orcus/v5/' + stanza;
    fili = POSTINI.map(u => {
      const c = mqtt.connect(u, { clientId: 'or_' + N.caso(12), clean: true, connectTimeout: 7000, reconnectPeriod: 2000, keepalive: 25 });
      c.on('connect', () => { c.subscribe([base + '/s', base + '/a', base + '/e', base + '/x'], { qos: 0 }, () => stato(N.vivi())); stato(N.vivi()); }); c.on('close', () => stato(N.vivi())); c.on('error', () => { });
      c.on('message', async (t, p) => {
        if (!p || !p.length) return;
        try { const q = t.slice(base.length + 1); let o, b = null; if (q === 'x') { const r = await decifraB(new Uint8Array(p)), n = r[0] << 8 | r[1]; o = JSON.parse(new TextDecoder().decode(r.subarray(2, 2 + n))); b = r.slice(2 + n); } else o = await decifra(new Uint8Array(p)); if (visti.has(o.i)) return; visti.add(o.i); if (visti.size > 4000) for (const x of [...visti].slice(0, 2000)) visti.delete(x); ricevi(q, o.d, b); } catch { }
      });
      return c;
    });
  };
  // t: 's' il tavolo (resta appeso per chi entra dopo), 'a' le mosse, 'e' i fatti della partita
  N.manda = async (t, d, resta = false) => { if (!chiave) return; const i = N.caso(10); visti.add(i); const b = await cifra({ i, d }); for (const c of fili) if (c.connected) c.publish(base + '/' + t, b, { qos: 0, retain: resta }); };
  // t: 'x' i pezzi dei vocali: poche parole davanti, poi i byte così come sono. Bastano due postini; gli altri servono se un pezzo si perde
  N.mandaB = async (t, d, dati, quanti = 2) => { if (!chiave) return; const i = N.caso(10); visti.add(i); const h = new TextEncoder().encode(JSON.stringify({ i, d })), m = new Uint8Array(2 + h.length + dati.length), iv = crypto.getRandomValues(new Uint8Array(12)); m[0] = h.length >> 8; m[1] = h.length & 255; m.set(h, 2); m.set(dati, 2 + h.length); const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chiave, m)), b = new Uint8Array(12 + c.length); b.set(iv); b.set(c, 12); for (const f of fili.filter(f => f.connected).slice(0, quanti)) f.publish(base + '/' + t, b, { qos: 0 }); };
  N.pulisci = () => { for (const c of fili) if (c.connected) c.publish(base + '/s', '', { retain: true }); };
  N.esci = () => { for (const c of fili) c.end(true); fili = []; chiave = null; };
  N.sveglia = () => { for (const c of fili) if (!c.connected && !c.reconnecting) c.reconnect(); };
})(window.Rete = {});
