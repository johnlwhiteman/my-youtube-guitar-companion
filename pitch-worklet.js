/* My YouTube Guitar Companion · pitch shifter for the video's sound (Loops ▸ Pitch)
 *
 * Moves the pitch without changing the speed: two read heads go round a short delay
 * line a little faster (higher) or slower (lower) than it's written, each fading in
 * and out (sine²) half a window apart, so together they always add up to the input
 * level. Simple, light, and clean for the few half steps a re-tuned song needs.
 * Used as an AudioWorklet; content.js has the same code for when a worklet can't load.
 */
class MygcPitchShift extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = 1;
    this.W = Math.round(sampleRate * 0.055);     // window: 55 ms
    this.N = 1 << 15;                            // delay line (well over a window)
    this.buf = [new Float32Array(this.N), new Float32Array(this.N)];
    this.w = 0;
    this.d = 0;
    this.port.onmessage = (e) => { if (e.data && Number.isFinite(e.data.ratio)) this.ratio = e.data.ratio; };
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, chans = out.length;
    if (!inp || !inp.length) { for (const o of out) o.fill(0); return true; }
    if (this.ratio === 1) { for (let c = 0; c < chans; c++) out[c].set(inp[Math.min(c, inp.length - 1)]); return true; }
    const { W, N, buf } = this, mask = N - 1, half = W / 2, step = this.ratio - 1;
    let w = this.w, d = this.d;
    for (let i = 0; i < n; i++) {
      d -= step;
      if (d < 0) d += W; else if (d >= W) d -= W;
      let d2 = d + half; if (d2 >= W) d2 -= W;
      const g1 = Math.sin(Math.PI * d / W) ** 2, g2 = 1 - g1;
      for (let c = 0; c < chans; c++) {
        const b = buf[c] || buf[0];
        b[w] = inp[Math.min(c, inp.length - 1)][i];
        const r1 = w - d - 2, i1 = Math.floor(r1), f1 = r1 - i1;
        const r2 = w - d2 - 2, i2 = Math.floor(r2), f2 = r2 - i2;
        const a1 = b[i1 & mask], b1 = b[(i1 + 1) & mask], a2 = b[i2 & mask], b2 = b[(i2 + 1) & mask];
        out[c][i] = g1 * (a1 + (b1 - a1) * f1) + g2 * (a2 + (b2 - a2) * f2);
      }
      w = (w + 1) & mask;
    }
    this.w = w; this.d = d;
    return true;
  }
}
registerProcessor('mygc-pitch-shift', MygcPitchShift);
