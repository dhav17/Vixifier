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
  const decifra = async b => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, chiave, b.slice(12))));

  // il postino e il disegnatore di codici QR pesano: si scaricano solo se si gioca con gli amici
  const uno = f => new Promise((si, no) => { const s = document.createElement('script'); s.src = f + V.coda; s.onload = si; s.onerror = () => { s.remove(); no(Error(f)); }; document.head.append(s); }); let pronta = null;
  N.prepara = () => pronta = pronta || Promise.all([window.mqtt ? 0 : uno('mqtt.js'), window.qrcode ? 0 : uno('qr.js')]).catch(e => { pronta = null; throw e; });
  N.vivi = () => fili.filter(c => c.connected).length;
  N.entra = async (stanza, segreto, quando, seCambia) => {
    N.esci(); ricevi = quando; stato = seCambia || stato;
    chiave = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('orcus ' + stanza + segreto)), 'AES-GCM', false, ['encrypt', 'decrypt']); base = 'orcus/v1/' + stanza;
    fili = POSTINI.map(u => {
      const c = mqtt.connect(u, { clientId: 'or_' + N.caso(12), clean: true, connectTimeout: 7000, reconnectPeriod: 2000, keepalive: 25 });
      c.on('connect', () => { c.subscribe([base + '/s', base + '/a'], { qos: 0 }, () => stato(N.vivi())); stato(N.vivi()); }); c.on('close', () => stato(N.vivi())); c.on('error', () => { });
      c.on('message', async (t, p) => {
        if (!p || !p.length) return;
        try { const o = await decifra(new Uint8Array(p)); if (visti.has(o.i)) return; visti.add(o.i); if (visti.size > 900) for (const x of [...visti].slice(0, 400)) visti.delete(x); ricevi(t.slice(base.length + 1), o.d); } catch { }
      });
      return c;
    });
  };
  // t: 's' lo stato (resta appeso per chi entra dopo), 'a' le azioni
  N.manda = async (t, d, resta = false) => { if (!chiave) return; const i = N.caso(10); visti.add(i); const b = await cifra({ i, d }); for (const c of fili) if (c.connected) c.publish(base + '/' + t, b, { qos: 0, retain: resta }); };
  N.pulisci = () => { for (const c of fili) if (c.connected) c.publish(base + '/s', '', { retain: true }); };
  N.esci = () => { for (const c of fili) c.end(true); fili = []; chiave = null; };
  N.sveglia = () => { for (const c of fili) if (!c.connected && !c.reconnecting) c.reconnect(); };
})(window.Rete = {});
