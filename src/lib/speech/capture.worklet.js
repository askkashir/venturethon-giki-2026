class LedgerCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.batch = new Float32Array(2048);
    this.length = 0;
    this.active = true;
    this.port.onmessage = ({ data }) => {
      if (data !== "stop") return;
      this.active = false;
      this.flush();
      this.port.postMessage("stopped");
    };
  }

  flush() {
    if (!this.length) return;
    const audio = this.batch.slice(0, this.length);
    this.port.postMessage(audio, [audio.buffer]);
    this.length = 0;
  }

  process(inputs) {
    if (!this.active) return false;
    const mono = inputs[0]?.[0];
    if (!mono) return true;
    for (const sample of mono) {
      this.batch[this.length++] = sample;
      if (this.length === this.batch.length) this.flush();
    }
    return true;
  }
}

registerProcessor("ledger-capture", LedgerCapture);
