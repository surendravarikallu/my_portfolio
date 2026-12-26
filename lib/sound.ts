import { live } from "./live";

/** One soft chord for each stop along the hall, as steps above a low A. */
const CHORDS = [[0, 7, 12], [3, 10, 15], [5, 12, 17], [-2, 5, 14], [0, 7, 12], [3, 7, 14], [5, 9, 12], [-2, 5, 10], [0, 7, 15], [0, 7, 16]];
const pitch = (step: number) => 110 * 2 ** (step / 12);

let context: AudioContext | null = null;
let master: GainNode;
let voices: OscillatorNode[] = [];
let wind: GainNode;
let tone: BiquadFilterNode;
let frame = 0;
let on = false;
let taps = 0;

/** Everything is made in the browser: a hum that changes chord with the scene, and wind that follows the speed. */
function build() {
  const audio = new AudioContext();
  master = audio.createGain();
  master.gain.value = 0;
  master.connect(audio.destination);

  tone = audio.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 420;
  tone.connect(master);
  voices = CHORDS[0].flatMap((step) =>
    [-4, 4].map((detune) => {
      const voice = audio.createOscillator();
      const level = audio.createGain();
      voice.type = "triangle";
      voice.frequency.value = pitch(step);
      voice.detune.value = detune;
      level.gain.value = 0.05;
      voice.connect(level).connect(tone);
      voice.start();
      return voice;
    })
  );

  const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const band = audio.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 520;
  band.Q.value = 0.8;
  wind = audio.createGain();
  wind.gain.value = 0;
  source.connect(band).connect(wind).connect(master);
  source.start();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio.suspend();
    else if (on) audio.resume();
  });
  return audio;
}

function chime(audio: AudioContext) {
  const note = audio.createOscillator();
  const level = audio.createGain();
  const chord = CHORDS[Math.round(live.form)] ?? CHORDS[0];
  note.frequency.value = pitch(chord[live.taps % 3] + 24);
  level.gain.setValueAtTime(0.09, audio.currentTime);
  level.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 1.4);
  note.connect(level).connect(master);
  note.start();
  note.stop(audio.currentTime + 1.5);
}

function follow() {
  if (!context || !on) return;
  frame = requestAnimationFrame(follow);
  const now = context.currentTime;
  const chord = CHORDS[Math.round(live.form)] ?? CHORDS[0];
  voices.forEach((voice, i) => voice.frequency.setTargetAtTime(pitch(chord[Math.floor(i / 2)]), now, 0.5));
  wind.gain.setTargetAtTime(live.rush * 0.16, now, 0.12);
  tone.frequency.setTargetAtTime(420 + live.rush * 900, now, 0.2);
  if (live.taps !== taps) {
    taps = live.taps;
    chime(context);
  }
}

/** Must first be called from a click, or browsers keep it silent. */
export function setSound(next: boolean) {
  on = next;
  if (!next && !context) return;
  context ??= build();
  cancelAnimationFrame(frame);
  if (next) {
    context.resume();
    taps = live.taps;
    follow();
  }
  master.gain.setTargetAtTime(next ? 0.55 : 0, context.currentTime, 0.35);
}

export const soundOn = () => on;
