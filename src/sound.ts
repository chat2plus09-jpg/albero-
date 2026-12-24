let ctx: AudioContext | undefined
// Colpetto sintetico: rumore filtrato che si spegne in fretta
export function clack(freq = 700) {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length / 8))
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter()
    f.type = 'bandpass'; f.frequency.value = freq; src.buffer = buf
    src.connect(f).connect(ctx.destination); src.start()
  } catch { /* audio non disponibile */ }
}
