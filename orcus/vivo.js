/* ORCUS, le incisioni vive.
   Ogni tavola è un'immagine in cui conta solo quanto una riga è «accesa». La luce del gioco decide da che punto in poi una riga si vede:
   dove c'è più luce le righe si ingrossano, dove è buio spariscono. È lo stesso trucco che usava l'incisore, fatto sessanta volte al secondo.
   Le «ossa» sono zone morbide della tavola che si possono girare, spostare e gonfiare: così un disegno del 1861 respira. */
(function (V) {
  'use strict';
  const VS = 'attribute vec2 p;uniform mat3 m;varying vec2 u;void main(){u=p;vec3 q=m*vec3(p,1.);gl_Position=vec4(q.xy,0.,1.);}';
  const FS = `precision highp float;varying vec2 u;uniform sampler2D t;uniform vec2 b0,bd,sch;uniform float dpr,ora,amb,velo,neg,rosso,alfa,morb,bolle,lati,taglio;
uniform float sotto;uniform vec4 ossa[8],moti[8],luci[3],braci[4],fondo,acqua;uniform vec2 perni[8];uniform int n;uniform vec3 chiaro;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float r(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=b0+u*bd;float fo=floor(ora*6.);
if(bolle>0.)q+=(vec2(r(q*.075+fo*3.1),r(q*.075+fo*3.1+9.))-.5)*bolle;
if(acqua.y>0.){float w=smoothstep(acqua.x,acqua.x+90.,q.y);q.x+=sin(q.y*acqua.z+ora*acqua.w)*acqua.y*w;q.y+=sin(q.x*.028+ora*acqua.w*.62)*acqua.y*.8*w;}
for(int i=0;i<8;i++){if(i>=n)break;vec2 d=(q-ossa[i].xy)/ossa[i].zw;float e=dot(d,d);if(e<1.){float w=1.-e;w*=w*(1.+2.*e);float a=-moti[i].z*w,c=cos(a),s=sin(a);vec2 v=q-perni[i];v=vec2(c*v.x-s*v.y,s*v.x+c*v.y)/(1.+moti[i].w*w);q=perni[i]+v-moti[i].xy*w;}}
vec2 k=(q-b0)/bd;vec4 x=texture2D(t,k,-.7);float v=x.r;if(k.x<0.||k.y<0.||k.x>1.||k.y>1.){v=0.;x.a=0.;}
vec2 s=vec2(gl_FragCoord.x,sch.y*dpr-gl_FragCoord.y)/dpr;float L=amb;for(int i=0;i<3;i++){float d=distance(s,luci[i].xy)/max(luci[i].z,1.);L+=luci[i].w*exp(-d*d);}
float th=mix(.95,.36,clamp(L,0.,1.));if(velo<1.)th+=(1.-velo)*(.5+1.1*(r(q*.03)*.65+r(q*.13)*.35));
float g=smoothstep(th-morb,th+morb,v);g=mix(g,1.-g,neg);vec3 ink=vec3(.031,.024,.024),c=mix(ink,chiaro*(.46+.54*clamp(L,0.,1.15)),g);
c=mix(c,mix(ink,vec3(.80,.10,.12),g)*(.55+.6*L),rosso);
for(int i=0;i<4;i++){if(braci[i].w<=0.)continue;float d=distance(q,braci[i].xy)/braci[i].z;float e=exp(-d*d)*braci[i].w;c+=vec3(1.,.13,.06)*e*(.30+.70*g)+vec3(1.,.70,.34)*pow(e,3.)*.75;}
float f=smoothstep(fondo.x,fondo.y,s.y)*(1.-smoothstep(fondo.z,fondo.w,s.y));if(lati>0.)f*=smoothstep(0.,lati,u.x)*smoothstep(0.,lati,1.-u.x)*smoothstep(0.,lati,u.y)*smoothstep(0.,lati,1.-u.y);if(taglio>0.)f*=1.-smoothstep(taglio-34.,taglio,q.y);
c=mix(ink,c,f);float a=x.a*alfa;if(sotto>0.)a*=1.-smoothstep(sotto-30.,sotto,q.y);gl_FragColor=vec4(c*a,a);}`;
  const S = (t, p, f = 0) => Math.sin(6.28318 * (t / p + f)), lim = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, morbido = k => k * k * (3 - 2 * k); V.lim = lim;

  // ---------- i personaggi: cosa inquadrare e come si muovono (numeri in punti della tavola originale) ----------
  // o = ossa [centro x, centro y, raggio x, raggio y, perno x, perno y]; m = quanto si muove ognuna: [sposta x, sposta y, gira, gonfia]; b = braci [x, y, raggio, forza]
  const T = V.TAV = {
    caronte: { fig: [292, 285, 556, 640], dice: [318, 285, 536, 505], viso: [352, 285, 502, 440], acqua: [690, 2.4, .05, 1.7], o: [[395, 420, 100, 115, 395, 480], [428, 345, 78, 80, 440, 400], [480, 480, 120, 160, 462, 420]], m: (t, a) => [[0, 0, 0, .014 * S(t, 4.2)], [0, a.parla * 2 * S(t, .3), .03 * S(t, 6.1) + a.parla * .06 * S(t, .42), 0], [0, 0, .022 * S(t, 3.8), 0]], b: (t, a) => { const w = a.tic * (.8 + .2 * S(t, .13)) * 1.35; return [[413, 346, 9.5, w], [426, 345, 9.5, w], [419, 345, 34, w * .42]]; } },
    minosse: { fig: [372, 12, 905, 520], viso: [600, 10, 830, 230], o: [[785, 235, 175, 195, 800, 420], [690, 95, 115, 115, 735, 175], [722, 440, 118, 108, 722, 440], [425, 250, 98, 130, 445, 335], [305, 255, 90, 115, 352, 325]], m: (t, a) => [[0, 0, 0, .011 * S(t, 4.6)], [0, 0, .018 * S(t, 7) + a.parla * .045 * S(t, .42), 0], [0, 0, a.tic * .34 * S(t, .62), -a.tic * .05 * Math.abs(S(t, .62))], [0, 0, .03 * S(t, 3.3) + a.tic * .26 * S(t, .5, .2), 0], [0, 0, .05 * S(t, 2.7) + a.tic * .34 * S(t, .5), 0]] },
    cerbero: { fig: [446, 328, 806, 655], dice: [448, 326, 748, 648], viso: [520, 320, 670, 470], o: [[720, 480, 165, 115, 720, 520], [590, 375, 84, 88, 602, 458], [500, 400, 76, 98, 532, 484], [588, 588, 92, 86, 604, 500], [928, 470, 62, 64, 888, 470]], m: (t, a) => [[0, 0, 0, .016 * S(t, 2.1)], [0, a.tic * -5 * Math.abs(S(t, .3)), .022 * S(t, 3.1) + a.tic * .30 * S(t, .34) + a.parla * .13 * S(t, .3), a.tic * .06], [0, 0, .025 * S(t, 2.7, .3) + a.tic * .28 * S(t, .3, .4) + a.parla * .10 * S(t, .33, .3), 0], [0, 0, .02 * S(t, 1.9) - a.tic * (.40 + .08 * S(t, .26)), 0], [0, 0, .18 * S(t, .95), 0]] },
    gerione: { bolle: .2, fig: [118, 178, 604, 745], viso: [410, 235, 560, 385], o: [[350, 470, 290, 400, 350, 470], [185, 235, 215, 170, 300, 255], [520, 155, 120, 150, 440, 250], [485, 312, 72, 78, 452, 335], [365, 652, 98, 88, 300, 622], [345, 850, 265, 205, 425, 760]], m: (t, a) => [[0, 3.2 * S(t, 4.3), 0, 0], [0, 0, .04 * S(t, 2.9), 0], [0, 0, -.04 * S(t, 2.9), 0], [0, 0, .02 * S(t, 5) + a.parla * .08 * S(t, .38), 0], [0, 0, .018 * S(t, 3.1) + a.tic * .55 * S(t, .5), 0], [0, 0, .02 * S(t, 3.5, .2) + a.tic * .50 * S(t, .5, .22), 0]] },
    minotauro: { fig: [284, 104, 640, 480], dice: [366, 140, 626, 400], viso: [430, 180, 600, 340], o: [[420, 250, 115, 112, 420, 300], [512, 262, 94, 84, 452, 262], [545, 306, 76, 44, 595, 312], [330, 345, 90, 90, 370, 300]], m: (t, a) => [[0, 0, 0, .018 * S(t, 2.6)], [a.tic * 3 * S(t, .2), 0, .03 * S(t, 3.7) + a.tic * .30 * Math.max(0, S(t, .44)) + a.parla * .10 * S(t, .34), 0], [0, a.tic * -3 * Math.max(0, S(t, .44)), 0, 0], [0, 0, .02 * S(t, 4.3), 0]] },
    bertran: { fig: [322, 160, 572, 330], dice: [324, 178, 514, 330], viso: [330, 185, 430, 300], taglio: 350, o: [[376, 250, 60, 82, 386, 202], [452, 290, 92, 92, 452, 320], [418, 226, 62, 42, 462, 246]], m: (t, a) => [[0, 0, .10 * S(t, 2.9) + a.parla * .14 * S(t, .5) + a.tic * .10 * S(t, .7), 0], [0, 0, 0, .011 * S(t, 4)], [0, 0, .02 * S(t, 2.9), 0]], b: (t, a) => { const w = a.tic * (.85 + .15 * S(t, .15)) * 1.2; return [[369, 247.5, 5, w], [380.5, 246.5, 5, w], [375, 247, 20, w * .40]]; } },
    nembrotto: { fig: [84, 16, 664, 566], dice: [56, 24, 486, 446], viso: [430, 40, 692, 330], o: [[300, 330, 265, 225, 300, 480], [590, 190, 135, 155, 500, 292], [172, 148, 125, 135, 268, 132], [45, 700, 62, 115, 45, 642]], m: (t, a) => [[0, 0, 0, .012 * S(t, 4.4)], [0, 0, .018 * S(t, 6) + a.parla * .045 * S(t, .42), 0], [a.tic * 3 * S(t, .07), 0, .012 * S(t, 5) + a.tic * (.13 * S(t, .52) + .04 * S(t, .09)), a.tic * .10 * Math.max(0, S(t, .52))], [0, 0, .06 * S(t, 2.1), 0]] },
    fialte: { fig: [108, 10, 566, 560], viso: [170, 20, 420, 270], o: [[340, 330, 185, 205, 340, 480], [280, 110, 155, 135, 335, 195], [205, 462, 62, 74, 236, 416], [455, 432, 62, 92, 482, 368]], m: (t, a) => [[a.tic * 6 * S(t, .085), 0, a.tic * .03 * S(t, .31), .013 * S(t, 3.2)], [a.tic * 5 * S(t, .085), 0, .02 * S(t, 5) + a.parla * .05 * S(t, .44), 0], [0, 0, .05 * S(t, 2.2) + a.tic * .60 * S(t, .23), 0], [0, 0, .05 * S(t, 2.5) + a.tic * .55 * S(t, .25, .3), 0]] },
    orcus: { lum: 1.3, pieno: [222, 22, 536, 700], fig: [212, 84, 606, 428], dice: [244, 116, 566, 404], viso: [308, 196, 440, 336], acqua: [372, 1.6, .05, 1.2], o: [[402, 312, 122, 92, 402, 360], [372, 270, 64, 64, 396, 322], [218, 222, 178, 158, 332, 236], [560, 222, 195, 158, 442, 236]], m: (t, a) => [[0, 0, 0, .012 * S(t, 5)], [0, 0, .02 * S(t, 7) + a.parla * .07 * S(t, .42), 0], [0, 0, .018 * S(t, 3.7) + a.tic * .22 * S(t, .36), 0], [0, 0, -.018 * S(t, 3.7) - a.tic * .22 * S(t, .36), 0]], b: (t, a) => { const w = (a.sguardo || 0) * (.75 + .25 * S(t, 1.7)); return [[359, 274, 6, w], [378.5, 271, 6, w]]; } },
  };
  const M = V.MIS = /*MISURE*/{'caronte':{x:60,y:150,w:630,h:750},'minosse':{x:230,y:0,w:747,h:712},'cerbero':{x:420,y:250,w:559,h:448},'gerione':{x:0,y:90,w:696,h:898},'minotauro':{x:180,y:60,w:523,h:580},'bertran':{x:250,y:90,w:410,h:380},'nembrotto':{x:0,y:0,w:692,h:820},'fialte':{x:40,y:0,w:600,h:700},'orcus':{x:120,y:30,w:640,h:679},'pozzo':{x:0,y:250,w:1000,h:1300},'zanna0':{x:239,y:752,w:182,h:416},'zanna1':{x:580,y:753,w:182,h:413},'zanna2':{x:602,y:531,w:169,h:272},'zanna3':{x:229,y:530,w:177,h:275},'mano3':{x:163,y:247,w:417,h:1222},'mano2':{x:163,y:247,w:417,h:1222},'mano1':{x:163,y:247,w:417,h:1222},'artiglio':{x:141,y:153,w:477,h:1320}}/*FINE*/;

  // ---------- la macchina che disegna ----------
  let fino = 1, lento = 30, conta = 0, gl = null, prog, U = {}, tela, W = 390, H = 844, D = 1, zona = [56, 500], due = false, vivo = false, ultimo = 0, t0 = 0, spento = false; const TX = {}, ATT = {};
  const compila = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const prepara = () => {
    prog = gl.createProgram(); gl.attachShader(prog, compila(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, compila(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error('link'); gl.useProgram(prog);
    U = {}; for (let i = 0, k = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < k; i++) { const a = gl.getActiveUniform(prog, i), n = a.name.replace('[0]', ''); U[n] = gl.getUniformLocation(prog, a.name); }
    const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(.031, .024, .024, 1);
  };
  V.avvia = c => {
    tela = c; const op = { alpha: false, antialias: false, depth: false, powerPreference: 'default', preserveDrawingBuffer: false }; gl = c.getContext('webgl2', op); due = !!gl; if (!gl) gl = c.getContext('webgl', op); if (!gl) return false;
    try { prepara(); } catch (e) { console.error(e); gl = null; return false; }
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); vivo = false; }); c.addEventListener('webglcontextrestored', () => { prepara(); for (const k in TX) { const i = TX[k].im; delete TX[k]; if (i) carica(k, i); } vivo = true; }); vivo = true; V.misura(); requestAnimationFrame(giro); return true;
  };
  V.misura = () => { if (!tela) return; W = tela.clientWidth || innerWidth; H = tela.clientHeight || innerHeight; D = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1.9e6 / (W * H))) * fino; tela.width = Math.round(W * D); tela.height = Math.round(H * D); D = tela.width / W; if (gl) gl.viewport(0, 0, tela.width, tela.height); };
  V.zona = (a, b) => { zona = [a, b]; };
  const carica = (nome, im) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (due) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); TX[nome] = { x, im }; };
  V.base = 'img/'; V.coda = '';
  V.prendi = nome => ATT[nome] = ATT[nome] || new Promise(si => { const i = new Image(); i.onload = () => { try { if (gl) carica(nome, i); si(true); } catch (e) { console.error(e); si(false); } }; i.onerror = () => { delete ATT[nome]; si(false); }; i.src = V.base + nome + '.webp' + V.coda; });
  V.pronta = nome => !!TX[nome];

  // un disegno: tavola o pezzo ritagliato, con la sua posizione sullo schermo
  const Z8 = new Float32Array(32), Z4 = new Float32Array(16);
  const stampa = (nome, box, x, y, sc, op = {}) => {                 // x, y: dove finisce sullo schermo l'angolo (0,0) dei punti della tavola
    const tx = TX[nome]; if (!tx) return; gl.bindTexture(gl.TEXTURE_2D, tx.x); let sx = sc * (op.sx || 1), sy = sc * (op.sy || 1); const g = op.gira || 0, c = Math.cos(g), s = Math.sin(g), px = op.px || 0, py = op.py || 0;
    // punto della tavola → schermo: gira e scala attorno al perno (px, py), poi sposta
    const A = c * sx, B = s * sx, C = -s * sy, E = c * sy, ox = x + px * sc - (A * px + C * py), oy = y + py * sc - (B * px + E * py), w = box.w, h = box.h, X0 = A * box.x + C * box.y + ox, Y0 = B * box.x + E * box.y + oy, kx = 2 / W, ky = -2 / H;
    gl.uniformMatrix3fv(U.m, false, [A * w * kx, B * w * ky, 0, C * h * kx, E * h * ky, 0, X0 * kx - 1, Y0 * ky + 1, 1]); gl.uniform2f(U.b0, box.x, box.y); gl.uniform2f(U.bd, w, h); gl.uniform2f(U.sch, W, H); gl.uniform1f(U.dpr, D);
    gl.uniform1f(U.amb, op.amb ?? .5); gl.uniform1f(U.velo, op.velo ?? 1); gl.uniform1f(U.neg, op.neg || 0); gl.uniform1f(U.rosso, op.rosso || 0); gl.uniform1f(U.alfa, op.alfa ?? 1); gl.uniform1f(U.morb, op.morb || .13); gl.uniform1f(U.bolle, op.bolle ?? .5); gl.uniform1f(U.lati, op.lati || 0); gl.uniform1f(U.taglio, op.taglio || 0); gl.uniform1f(U.sotto, op.sotto || 0); gl.uniform3fv(U.chiaro, op.chiaro || OSSO); gl.uniform4fv(U.fondo, op.fondo || [-2, -1, 9998, 9999]); gl.uniform4fv(U.acqua, op.acqua || [0, 0, 0, 0]);
    const o = op.o || [], m = op.m || []; Z8.fill(0); const a1 = Z8.slice(), a2 = new Float32Array(16); o.forEach((k, i) => { a1.set([k[0], k[1], k[2], k[3]], i * 4); a2.set([k[4], k[5]], i * 2); }); gl.uniform4fv(U.ossa, a1); gl.uniform2fv(U.perni, a2); const a3 = new Float32Array(32); m.forEach((k, i) => a3.set(k, i * 4)); gl.uniform4fv(U.moti, a3); gl.uniform1i(U.n, o.length);
    const l = new Float32Array(12); (op.luci || LUCI).forEach((k, i) => l.set(k, i * 4)); gl.uniform4fv(U.luci, l); const b = new Float32Array(16); (op.b || []).forEach((k, i) => b.set(k, i * 4)); gl.uniform4fv(U.braci, b); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const OSSO = V.OSSO = [.933, .890, .796], ORO = [.94, .72, .30], SANGUE = [.80, .11, .13]; let LUCI = [[0, 0, 1, 0]];

  // ---------- lo stato della scena ----------
  const at = V.att = { umore: 0, tic: 0, parla: 0, ride: 0, colpo: 0, sguardo: 0, mangia: 0 }, voglio = { umore: 0, tic: 0, parla: 0, ride: 0, colpo: 0, sguardo: 0, mangia: 0 }; let ticFino = 0, parlaFino = 0, rideFino = 0, scossa = 0, neg = 0, rosso = 0, sangue = 0; V.buio = 0; V.dito = null;
  const sc = { ora: null, prima: null }, P = V.P = { su: 0, vuole: 0, zanne: [], mano: null, t: 0, chiudi: 0, chiudiV: 0, brace: .4, trema: -1, tremaDa: 0, respiro: 1 };
  // senza scheda grafica (rarissimo) la tavola si vede ferma, e il segnale lo dice una scritta
  V.viva = () => !!gl; const ferma_ = nome => { if (tela && !gl) { tela.classList.add('ferma'); tela.style.backgroundImage = nome ? `url("${V.base}${nome}.webp${V.coda}")` : ''; } };
  V.sfondo = ferma_; V.mostra = (nome, modo = 'fig', dur = 900) => { if (!gl) ferma_(nome); const s = sc.ora; if (s && s.nome === nome) { s.modo = modo; return; } sc.prima = s; if (s) s.fine = ora() + dur * .55; sc.ora = nome ? { nome, modo, k: null, nato: ora() + (s ? dur * .3 : 0), dur } : null; if (nome) V.prendi(nome); for (const k in voglio) if (k !== 'sguardo') { voglio[k] = 0; at[k] = 0; } ticFino = parlaFino = 0; };
  V.modo = m => { if (sc.ora) sc.ora.modo = m; }; V.nome = () => sc.ora && sc.ora.nome; const ora = () => performance.now(); V.umore = u => { voglio.umore = u; }; V.tic = ms => { ticFino = ora() + ms; }; V.fermaTic = () => { ticFino = 0; }; V.parla = ms => { parlaFino = ora() + ms; }; V.ride = ms => { rideFino = ora() + ms; parlaFino = rideFino; }; V.sguardo = k => { voglio.sguardo = k; };
  V.scossa = (k = 1) => { scossa = Math.max(scossa, k); }; V.lampo = (k = 1) => { neg = Math.max(neg, k); }; V.rosso = (k = 1) => { rosso = Math.max(rosso, k); }; V.colpo = () => { at.colpo = 1; }; V.mangia = k => { voglio.mangia = k; }; V.ferma = v => { spento = v; if (!v) requestAnimationFrame(giro); };

  const inquadra = (n, modo) => {                                      // quanto grande e dove, perché la figura stia nella sua zona su qualunque schermo
    const d = T[n], q = d[modo] || d.fig, za = modo === 'pieno' ? 0 : zona[0], zb = modo === 'pieno' ? H : zona[1], zh = zb - za, w = q[2] - q[0], h = q[3] - q[1]; const s = Math.min(W / w, zh / h) * (modo === 'viso' ? 1 : 1.04); return [s, W / 2 - (q[0] + w / 2) * s, za + zh / 2 - (q[1] + h / 2) * s];
  };
  const disegnaTavola = (s, t, velo) => {
    const d = T[s.nome], b = M[s.nome]; if (!d || !b || !TX[s.nome]) return; let k = inquadra(s.nome, s.modo); const zo = 1 + .075 * at.umore + .05 * at.colpo, cx = W / 2, cy = (zona[0] + zona[1]) / 2; k = [k[0] * zo, cx + (k[1] - cx) * zo, cy + (k[2] - cy) * zo]; if (s.k) { const e = s.nuovo ? 1 : 1 - Math.exp(-dtG * 7); k = k.map((v, i) => mix(s.k[i], v, e)); } s.k = k; s.nuovo = false;
    let [z, x, y] = k; const tt = t / 1000; if (d.vola) y += d.vola * S(tt, 4.1); x += scossaX; y += scossaY; if (at.ride > .02) y += at.ride * 5 * Math.abs(S(tt, .26));
    const fl = .94 + .028 * S(tt, .41) + .012 * S(tt, .13, .3) + .035 * S(tt, 1.9), m = zona[1] - zona[0], q = d[s.modo] || d.fig, fx = x + (q[0] + q[2]) / 2 * z, fy = y + (q[1] + q[3]) / 2 * z; let amb = mix(.30, .20, at.umore), l = [[fx - W * .10, fy - m * .14, Math.max(W * .55, m * .52), .72 * fl], [fx + W * .25, fy + m * .2, Math.max(W * .4, m * .36), .20 * fl], [0, 0, 1, 0]];
    if (d.lum) { amb *= d.lum; l = l.map(e => [e[0], e[1], e[2], e[3] * d.lum]); } if (V.buio > .01) { amb = mix(amb, .0, V.buio); l = l.map(e => [e[0], e[1], e[2], e[3] * (1 - V.buio * .97)]); const p = V.dito || [W / 2 + W * .3 * S(tt, 5), zona[0] + m * (.45 + .2 * S(tt, 3.7))]; l[2] = [p[0], p[1], Math.max(74, W * .20), 1.15 * V.buio * fl]; }
    if (s.modo === 'pieno' || s.fioca) { amb *= s.fioca || 1; }
    const g = zona[1], op = { o: d.o, m: d.m(tt, at), b: d.b ? d.b(tt, at) : [], luci: l, amb, velo, neg: neg > .5 ? 1 : 0, rosso: Math.max(rosso, at.umore * .0), lati: .07, acqua: d.acqua, taglio: d.taglio, fondo: s.modo === 'pieno' ? [-2, 10, H * .80, H] : [-10, 40, g - m * .16, g + 34], bolle: d.bolle || .42 };
    if (at.mangia > .001) { const e = at.mangia; op.gira = e * e * 1.5; op.sx = op.sy = Math.max(.02, 1 - e * .97); op.px = (q[0] + q[2]) / 2; op.py = (q[1] + q[3]) / 2; y += e * e * H * .30; op.velo = velo * (1 - e * .55); op.rosso = Math.max(op.rosso, e); }
    stampa(s.nome, b, x, y, z, op);
  };

  // ---------- il pozzo: la Bocca di Orcus, con le sue quattro zanne ----------
  const ZN = V.ZANNE = [{ f: 'zanna3', t: [398, 600], r: [318, 792] }, { f: 'zanna2', t: [606, 600], r: [686, 790] }, { f: 'zanna0', t: [402, 850], r: [322, 1160] }, { f: 'zanna1', t: [600, 850], r: [680, 1158] }];
  const vista = () => { const s = Math.max(Math.min(W / 830, H / 1180), W / 1000 * (W < 620 ? 1 : 0)); return [s, W / 2 - 500 * s, H * (P.centro || .5) - 850 * s]; }; V.puntoZanna = k => { const [s, x, y] = vista(), b = M[ZN[k].f]; return { x: x + (b.x + b.w / 2) * s, y: y + (b.y + b.h / 2) * s, w: b.w * s, h: b.h * s, tx: x + ZN[k].t[0] * s, ty: y + ZN[k].t[1] * s }; }; V.centroPozzo = () => { const [s, x, y] = vista(); return { x: x + 500 * s, y: y + 830 * s, s }; };
  const disegnaPozzo = (t, su) => {
    if (!TX.pozzo) return; const [s, X, Y] = vista(), tt = t / 1000, fl = .92 + .06 * S(tt, .41) + .05 * S(tt, .13, .2), x = X + scossaX, y = Y + scossaY, resp = P.respiro * .5 * (1 + S(tt, 3.4)), ch = P.chiudi, cx = x + 500 * s, cy = y + 820 * s, br = P.brace * fl * (1 + .5 * ch); let amb = .34, l = [[cx - 130 * s, cy - 210 * s, 620 * s, .62 * fl], [cx + 220 * s, cy + 230 * s, 420 * s, .22], [0, 0, 1, 0]]; if (V.buio > .01) { amb *= 1 - V.buio * .75; l[0][3] *= 1 - V.buio * .7; const p = V.dito; if (p) l[2] = [p[0], p[1], 90, .9 * V.buio]; }
    stampa('pozzo', M.pozzo, x, y, s, { luci: l, amb, alfa: su, velo: .55 + .45 * su, neg: neg > .5 ? 1 : 0, rosso, bolle: .7, lati: .05, o: [[500, 850, 560, 520, 500, 850]], m: [[0, 0, 0, -.035 * resp - .10 * ch]], b: [[500, 815, 175, br * .95], [500, 800, 330, br * .42]] });
    const ordine = [0, 1, 2, 3], man = P.mano; ordine.forEach(k => {
      const z = P.zanne[k]; if (!z) return; z.g = mix(z.g || 0, z.giu ? 1 : 0, 1 - Math.exp(-dtG * 14)); z.fuori = mix(z.fuori ?? 0, 1, 1 - Math.exp(-dtG * (6 + k * 1.3))); const b = M[ZN[k].f], dir = [500 - (b.x + b.w / 2), 800 - (b.y + b.h / 2)]; let dx = dir[0] * (.03 * resp + .60 * ch), dy = dir[1] * (.03 * resp + .55 * ch) + z.g * 74 + (1 - z.fuori) * 190, gi = (dir[0] > 0 ? 1 : -1) * (.03 * resp + .42 * ch) * (k < 2 ? 1.1 : .9);
      if (P.trema === k) { const e = t - P.tremaDa; if (e >= 0 && e < P.tremaPer) { const w = Math.sin(e / P.tremaPer * Math.PI) * P.tremaQ; dx += w * 9 * Math.sin(e * .16); gi += w * .045 * Math.sin(e * .13); } }
      if (z.scelta) { dy -= 10; } const cl = z.oro ? ORO : z.marcia ? SANGUE : OSSO; stampa(ZN[k].f, b, x + dx * s, y + dy * s, s, { luci: l, amb: .30 - z.g * .22 + (z.marcia ? .25 : 0), velo: Math.min(.4 + .6 * su, .3 + .7 * z.fuori), alfa: Math.min(su * 1.3, z.fuori), sotto: z.g > .01 ? b.y + b.h - 30 - z.g * 92 : 0, sy: 1 - .34 * z.g, sx: 1 - .05 * z.g, gira: gi, px: ZN[k].r[0], py: ZN[k].r[1], neg: neg > .5 ? 1 : 0, rosso: Math.max(rosso, z.marcia ? .7 : 0), chiaro: cl, bolle: .5 });
    });
    if (man && su > .5) disegnaMano(man, t, x, y, s, l, su);
  };
  // la mano entra, tocca la zanna, e se va bene torna indietro
  const TIP = { mano3: [290, 262, 385, 1450], mano2: [290, 262, 385, 1450], mano1: [290, 262, 385, 1450], artiglio: [278, 168, 372, 1460] };
  const disegnaMano = (m, t, X, Y, s, l, su) => {
    const nome = m.lui ? 'artiglio' : 'mano' + lim(m.n, 1, 3), b = M[nome]; if (!TX[nome]) return; const p = TIP[nome], z = ZN[m.k], or = m.lui ? [500 + (z.t[0] - 500) * .5, -260] : [500 + (z.t[0] - 500) * -.10 + 40, 1960], e = t - m.da; let q = morbido(lim(e / 620, 0, 1)); if (m.via) q = Math.min(q, 1 - morbido(lim((t - m.via) / (m.veloce ? 200 : 520), 0, 1)));
    const T0 = [z.t[0], z.t[1] + (P.zanne[m.k] && P.zanne[m.k].giu ? 40 : 0)], ax = mix(or[0], T0[0], q), ay = mix(or[1] - (m.lui ? 700 : -700), T0[1], q), a0 = Math.atan2(p[2] - p[0], p[3] - p[1]), a1 = Math.atan2(or[0] - T0[0], or[1] - T0[1]), gi = a0 - a1 + .012 * Math.sin(t / 300), fa = m.lui ? .80 : .82, tr = m.trema ? 5 * Math.sin(t * .09) : 0;
    stampa(nome, b, X + (ax + tr) * s - p[0] * s * fa, Y + ay * s - p[1] * s * fa, s * fa, { gira: gi, px: p[0], py: p[1], luci: l, amb: .26, velo: su, rosso: Math.max(rosso, m.sangue ? .85 * lim((t - m.sangue) / 200, 0, 1) : 0), neg: neg > .5 ? 1 : 0, bolle: .4 });
  };

  // ---------- il giro di ogni fotogramma ----------
  let dtG = .016, scossaX = 0, scossaY = 0; V.ms = 0;
  const giro = t => {
    if (spento) return; requestAnimationFrame(giro); if (!vivo || document.hidden) { ultimo = t; return; } const svelto = scossa > .01 || P.su > 0 || t < veloceFino || neg > 0 || rosso > 0; if (!svelto && t - ultimo < 24) return; dtG = lim((t - ultimo) / 1000, .001, .16); if (!V.fissa && t - ultimo < 400) { lento += (t - ultimo - lento) * .04; if (++conta > 70 && lento > 50 && fino > .5) { fino *= .8; conta = 0; lento = 34; V.misura(); } } ultimo = t; const A = ora();     // telefono lento: disegna un po' più in piccolo
    voglio.tic = t < ticFino ? 1 : 0; voglio.parla = t < parlaFino ? 1 : 0; voglio.ride = t < rideFino ? 1 : 0; for (const k in at) { if (k === 'colpo') at[k] = Math.max(0, at[k] - dtG * 3); else if (k === 'mangia') at[k] = voglio[k] > at[k] ? Math.min(voglio[k], at[k] + dtG * .85) : voglio[k]; else at[k] += (voglio[k] - at[k]) * (1 - Math.exp(-dtG * (k === 'tic' ? 13 : k === 'parla' ? 16 : 5))); }
    scossa *= Math.exp(-dtG * 6.5); if (scossa < .01) scossa = 0; scossaX = scossa * 15 * Math.sin(t * .083) * Math.cos(t * .031); scossaY = scossa * 12 * Math.sin(t * .071 + 1); neg = Math.max(0, neg - dtG * 6); rosso = Math.max(0, rosso - dtG * 1.7); P.chiudi += (P.chiudiV - P.chiudi) * (1 - Math.exp(-dtG * (P.chiudiV > P.chiudi ? 26 : 5))); P.su += (P.vuole - P.su) * (1 - Math.exp(-dtG * 7)); if (Math.abs(P.vuole - P.su) < .004) P.su = P.vuole; if (V.buioV !== undefined) V.buio += (V.buioV - V.buio) * (1 - Math.exp(-dtG * 4));
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (P.su < .995) { const p = sc.prima, s = sc.ora; if (p && t < p.fine) disegnaTavola(p, t, morbido(lim((p.fine - t) / 480, 0, 1)) * (1 - P.su)); else sc.prima = null; if (s && t >= s.nato && TX[s.nome]) { if (!s.apre) s.apre = t; disegnaTavola(s, t, morbido(lim((t - s.apre) / s.dur, 0, 1)) * (1 - P.su)); } }
    if (P.su > .004) disegnaPozzo(t, P.su); V.ms = V.ms * .9 + (ora() - A) * .1;
  };
  let veloceFino = 0; V.svelta = ms => { veloceFino = Math.max(veloceFino, ora() + ms); };
  V.fermo = (nome, w, h) => null; void t0; void Z4; void sangue;
})(window.V = {});
