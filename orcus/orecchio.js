/* L'orecchio: gira nel motore audio del telefono e passa la voce così com'è, senza comprimerla. */
class Orecchio extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(2048); this.n = 0; }
  process(q) { const x = q[0] && q[0][0]; if (x) for (let i = 0; i < x.length; i++) { this.b[this.n++] = x[i]; if (this.n === 2048) { this.port.postMessage(this.b.slice()); this.n = 0; } } return true; }
}
registerProcessor('orecchio', Orecchio);
