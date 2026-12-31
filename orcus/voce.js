/* I vocali: fino a otto secondi, con la voce com'è. Si registra senza comprimere, si pulisce il minimo, si manda in un formato leggero e fedele.
   Il formato è QOA (Quite OK Audio, di Dominic Szablewski, licenza MIT), riscritto qui a 24000 campioni al secondo:
   ogni campione si indovina da quelli prima, e si manda solo l'errore, in tre bit. Otto secondi pesano 77 KB. */
(function (N) {
  'use strict';
  const FS = 24000, MAX = 8000, SF = [1, 7, 21, 45, 84, 138, 211, 304, 421, 562, 731, 928, 1157, 1419, 1715, 2048], RIC = SF.map(s => Math.ceil(65536 / s)), QU = [7, 7, 7, 5, 5, 3, 3, 1, 0, 0, 2, 2, 4, 4, 6, 6, 6], DEQ = SF.map(s => [.75, -.75, 2.5, -2.5, 4.5, -4.5, 7, -7].map(q => Math.sign(q) * Math.round(Math.abs(q) * s))), stringi = (x, a, b) => x < a ? a : x > b ? b : x;
  const nuovo = () => ({ h: [0, 0, 0, 0], w: [0, 0, -8192, 16384] }), indovina = l => Math.floor((l.w[0] * l.h[0] + l.w[1] * l.h[1] + l.w[2] * l.h[2] + l.w[3] * l.h[3]) / 8192), impara = (l, x, r) => { const d = r >> 4; for (let i = 0; i < 4; i++) l.w[i] += l.h[i] < 0 ? -d : d; l.h[0] = l.h[1]; l.h[1] = l.h[2]; l.h[2] = l.h[3]; l.h[3] = x; };
  N.codifica = y => {
    const n = y.length, x = new Int32Array(n), S = Math.ceil(n / 20), b = new Uint8Array(8 + S * 8), D = new DataView(b.buffer); for (let i = 0; i < n; i++) x[i] = Math.round(stringi(y[i], -1, 1) * 32767); b[0] = 79; b[1] = 86; b[2] = 1; D.setUint32(4, n); let l = nuovo(), prima = 0;
    for (let s = 0; s < S; s++) {
      const a = s * 20, z = Math.min(n, a + 20); let meglio = Infinity, M = null, Q = null, K = 0;
      for (let j = 0; j < 16; j++) { const k = (j + prima) % 16, m = { h: [...l.h], w: [...l.w] }, q = new Uint8Array(20), r = RIC[k], d = DEQ[k]; let e = 0; for (let i = a; i < z; i++) { const p = indovina(m), v = x[i] - p; let u = Math.floor((v * r + 32768) / 65536); u += Math.sign(v) - Math.sign(u); const t = QU[stringi(u, -8, 8) + 8], g = stringi(p + d[t], -32768, 32767), c = x[i] - g; e += c * c; if (e > meglio) break; impara(m, g, d[t]); q[i - a] = t; } if (e < meglio) { meglio = e; M = m; Q = q; K = k; } }
      prima = K; l = M; let hi = K << 28, lo = 0; for (let i = 0; i < 9; i++) hi |= Q[i] << (25 - 3 * i); hi |= Q[9] >> 2; lo = (Q[9] & 3) << 30; for (let i = 10; i < 20; i++) lo |= Q[i] << (57 - 3 * i); D.setUint32(8 + s * 8, hi >>> 0); D.setUint32(12 + s * 8, lo >>> 0);
    } return b;
  };
  N.decodifica = b => {
    if (!b || b.length < 16 || b[0] !== 79 || b[1] !== 86 || b[2] !== 1) return null; const D = new DataView(b.buffer, b.byteOffset, b.length), n = Math.min(D.getUint32(4), FS * (MAX + 500) / 1000), S = Math.min(Math.ceil(n / 20), Math.floor((b.length - 8) / 8)), y = new Float32Array(Math.min(n, S * 20)), l = nuovo();
    for (let s = 0; s < S; s++) { const hi = D.getUint32(8 + s * 8), lo = D.getUint32(12 + s * 8), d = DEQ[hi >>> 28]; for (let i = 0; i < 20 && s * 20 + i < y.length; i++) { const q = i < 9 ? hi >>> (25 - 3 * i) & 7 : i === 9 ? (hi & 1) << 2 | lo >>> 30 : lo >>> (57 - 3 * i) & 7, g = stringi(indovina(l) + d[q], -32768, 32767); impara(l, g, d[q]); y[s * 20 + i] = g / 32768; } } return y;
  };
  // via i rimbombi sotto la voce, via il silenzio prima e dopo, volume giusto. Niente effetti: deve restare la tua voce
  N.volume = y => {
    const f = Math.round(FS * .02), E = []; for (let i = 0; i + f <= y.length; i += f) { let e = 0; for (let j = i; j < i + f; j++) e += y[j] * y[j]; E.push(Math.sqrt(e / f)); } if (!E.length) return new Float32Array(0); const top = [...E].sort((a, b) => b - a)[Math.floor(E.length * .04)] || 0; if (top < .0022) return new Float32Array(0);
    const so = Math.max(.0015, top * .055); let a = E.findIndex(e => e > so), b = E.length - 1; while (b > a && E[b] <= so) b--; a = Math.max(0, a - 6) * f; b = Math.min(y.length, (b + 9) * f); const x = y.slice(a, b), vivi = E.filter(e => e > top * .16), rms = Math.sqrt(vivi.reduce((s, e) => s + e * e, 0) / Math.max(1, vivi.length)), g = Math.min(12, .125 / rms);
    // un freno morbido solo sui picchi: guarda 5 ms avanti e abbassa prima che arrivino, così non si schiaccia niente
    const av = Math.round(FS * .005), n = x.length, tetto = .90, ch = new Float32Array(n); for (let i = 0; i < n; i++) { const p = Math.abs(x[i] * g); ch[i] = p > tetto ? tetto / p : 1; } const mi = new Float32Array(n), dq = []; for (let i = 0, e = 0; i < n; i++) { for (; e < Math.min(n, i + av); e++) { while (dq.length && ch[dq[dq.length - 1]] >= ch[e]) dq.pop(); dq.push(e); } while (dq[0] < i) dq.shift(); mi[i] = ch[dq[0]]; }
    let q = 1; const at = 1 - Math.exp(-1 / (FS * .0014)), ri = 1 - Math.exp(-1 / (FS * .09)); for (let i = 0; i < n; i++) { q += (mi[i] - q) * (mi[i] < q ? at : ri); x[i] = stringi(x[i] * g * q, -.98, .98); } const s = Math.min(n >> 1, Math.round(FS * .012)); for (let i = 0; i < s; i++) { x[i] *= i / s; x[n - 1 - i] *= i / s; } return x;
  };
  const pulisci = async (x, fs) => { const o = new OfflineAudioContext(1, Math.max(1, Math.ceil(x.length * FS / fs)), FS), b = o.createBuffer(1, x.length, fs); b.copyToChannel(x, 0); const s = o.createBufferSource(), h = o.createBiquadFilter(); s.buffer = b; h.type = 'highpass'; h.frequency.value = 80; h.Q.value = .7; s.connect(h); h.connect(o.destination); s.start(); return N.volume((await o.startRendering()).getChannelData(0)); };
  // il microfono si accende solo quando lo chiedi, e si spegne appena finisci
  N.registra = async su => {
    const M = navigator.mediaDevices; if (!M || !M.getUserMedia) throw Error('manca'); let f; try { f = await M.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { throw Error(/NotAllowed|Security|Permission/.test(e.name) ? 'no' : 'manca'); }
    const ac = new (window.AudioContext || window.webkitAudioContext)(), fs = ac.sampleRate, L = []; let n = 0, vivo = true, nodo; const tot = Math.ceil(fs * MAX / 1000), chiudi = () => { if (!vivo) return; vivo = false; for (const t of f.getTracks()) t.stop(); try { nodo && nodo.disconnect(); } catch { } ac.close().catch(() => { }); };
    const prendi = x => { if (!vivo || n >= tot) return; let e = 0; for (const q of x) e += q * q; L.push(x); n += x.length; su && su({ t: n / fs * 1000, v: Math.sqrt(e / x.length) }); }; try { await ac.resume(); } catch { } const s = ac.createMediaStreamSource(f);
    try { await ac.audioWorklet.addModule('orecchio.js?v=ebada394'); nodo = new AudioWorkletNode(ac, 'orecchio', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' }); nodo.port.onmessage = e => prendi(e.data); } catch { nodo = ac.createScriptProcessor(4096, 1, 1); nodo.onaudioprocess = e => prendi(new Float32Array(e.inputBuffer.getChannelData(0))); } s.connect(nodo); nodo.connect(ac.destination);
    return { butta: chiudi, ferma: async () => { chiudi(); if (!n) return null; const y = new Float32Array(Math.min(n, tot)); let i = 0; for (const x of L) { const r = Math.min(x.length, y.length - i); if (r <= 0) break; y.set(r < x.length ? x.subarray(0, r) : x, i); i += r; } return pulisci(y, fs); } };
  };
  // chi ascolta: uno alla volta, nell'ordine in cui arrivano
  let coda = [], suonando = false; const avanti = () => { const q = coda.shift(); if (!q) { suonando = false; window.Suoni && Suoni.abbassa(1); return; } suonando = true; const ms = q.y.length / FS * 1000; window.Suoni && Suoni.abbassa(.22); q.su && q.su(ms); let via = false; const fine = () => { if (via) return; via = true; setTimeout(avanti, 220); }; setTimeout(fine, ms + 900); if (window.Suoni) Suoni.voce(q.y, FS, fine); };
  N.arriva = (y, su) => { if (coda.length > 4) return; coda.push({ y, su }); if (!suonando) avanti(); }; N.zitto = () => { coda = []; window.Suoni && Suoni.zittaVoce && Suoni.zittaVoce(); };
  Object.assign(N, { FS, MAX });
})(typeof window !== 'undefined' ? window.Voce = {} : module.exports = {});
