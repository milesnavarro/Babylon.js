import { random } from "./geometry";
// Local, non-musical wind and stream noise. Starts only from a user gesture.
export class Ambience {
  private audio?: AudioContext;
  private layers: GainNode[] = [];
  start() {
    if (this.audio || !window.AudioContext) return;
    const audio = (this.audio = new AudioContext()),
      rand = random(24);
    const buffer = audio.createBuffer(1, audio.sampleRate * 6, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = rand() * 2 - 1;
    for (const hz of [290, 1550, 4100]) {
      const src = audio.createBufferSource(),
        filter = audio.createBiquadFilter(),
        volume = audio.createGain();
      src.buffer = buffer;
      src.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = hz;
      filter.Q.value = 0.64;
      volume.gain.value = 0;
      src.connect(filter).connect(volume).connect(audio.destination);
      src.start(0, hz % 5.3);
      this.layers.push(volume);
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void audio.suspend();
      else void audio.resume();
    });
  }
  adjust(bank: number, wind: number, rain: number, hour: number) {
    if (!this.audio) return;
    const t = this.audio.currentTime;
    const level = [
      (0.029 + wind * 0.069) * (0.84 + 0.16 * Math.sin(t * 0.76)) * (hour > 6 && hour < 19 ? 1 : 0.64),
      0.061 * Math.exp(-Math.max(0, bank) * 0.26),
      rain * 0.045,
    ];
    this.layers.forEach((gain, i) => gain.gain.setTargetAtTime(level[i], t, 0.4));
  }
}
