class Pcm16kWorkletProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetRate = 16000;
    this.chunkSamples = 16000; // 1.0 second chunks at 16 kHz
    this.buffer = new Int16Array(this.chunkSamples);
    this.bufferOffset = 0;
    this.phase = 0;
    this.rmsSumSq = 0;
    this.rmsCount = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0] || input[0].length === 0) return true;

    const channel = input[0];
    const ratio = sampleRate / this.targetRate;

    // Emit instant RMS meter ticks every ~100ms worth of input
    for (let i = 0; i < channel.length; i++) {
      this.rmsSumSq += channel[i] * channel[i];
      this.rmsCount += 1;
    }
    if (this.rmsCount >= sampleRate * 0.1) {
      const instantRms = Math.sqrt(this.rmsSumSq / this.rmsCount);
      this.port.postMessage({ type: 'rms', rms: instantRms });
      this.rmsSumSq = 0;
      this.rmsCount = 0;
    }

    // Linear interpolation resample from AudioContext sampleRate -> 16 kHz Int16
    while (this.phase < channel.length) {
      const idx = Math.floor(this.phase);
      const frac = this.phase - idx;
      const s0 = channel[idx];
      const s1 = idx + 1 < channel.length ? channel[idx + 1] : s0;
      const sample = Math.max(-1, Math.min(1, s0 + (s1 - s0) * frac));
      this.buffer[this.bufferOffset++] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;

      if (this.bufferOffset >= this.chunkSamples) {
        let sumSq = 0;
        for (let j = 0; j < this.chunkSamples; j++) {
          const norm = this.buffer[j] / 32768;
          sumSq += norm * norm;
        }
        const chunkRms = Math.sqrt(sumSq / this.chunkSamples);
        const out = this.buffer.slice(0);
        this.port.postMessage({ type: 'chunk', pcm: out.buffer, rms: chunkRms }, [out.buffer]);
        this.bufferOffset = 0;
      }

      this.phase += ratio;
    }

    this.phase -= channel.length;
    return true;
  }
}

registerProcessor('pcm-16k-worklet', Pcm16kWorkletProcessor);
