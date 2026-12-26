import { live, type Moment } from "./live";

/** One soft chord for each stop along the hall, as steps above a low A. */
const CHORDS = [[0, 7, 12], [3, 10, 15], [5, 12, 17], [-2, 5, 14], [0, 7, 12], [3, 7, 14], [5, 9, 12], [-2, 5, 10], [0, 7, 15], [0, 7, 16]];
/** Notes that sound right over every chord, for single moments. */
const SCALE = [0, 3, 5, 7, 10];
const pitch = (step: number) => 110 * 2 ** (step / 12);
const note = (index: number) => pitch(24 + SCALE[index % 5] + 12 * Math.floor(index / 5));
const chordNow = () => CHORDS[Math.min(Math.max(Math.round(live.form), 0), CHORDS.length - 1)];

let on = false;
let frame = 0;
let engine: ReturnType<typeof build> | null = null;

/** Everything is made in the browser, with no audio files. */
function build() {
  const audio = new AudioContext({ latencyHint: "interactive" });
  const gain = (value: number, to: AudioNode) => {
    const node = audio.createGain();
    node.gain.value = value;
    node.connect(to);
    return node;
  };
  const filter = (type: BiquadFilterType, frequency: number, q: number, to: AudioNode) => {
    const node = audio.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(to);
    return node;
  };
  const tone = (type: OscillatorType, frequency: number, detune: number, to: AudioNode) => {
    const node = audio.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.detune.value = detune;
    node.connect(to);
    node.start();
    return node;
  };

  // A limiter at the end, so many sounds together never crackle.
  const limiter = audio.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.ratio.value = 12;
  limiter.connect(audio.destination);
  const master = gain(0, limiter);

  // The hall's echo: two and a half seconds of fading noise.
  const length = Math.round(audio.sampleRate * 2.5);
  const echo = audio.createBuffer(2, length, audio.sampleRate);
  for (const side of [0, 1]) {
    const samples = echo.getChannelData(side);
    for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  const hall = audio.createConvolver();
  hall.buffer = echo;
  hall.connect(gain(0.5, master));
  const bell = gain(1.5, master);
  bell.connect(hall);

  // A hum under everything, in the chord of the scene.
  const warmth = filter("lowpass", 420, 0.7, master);
  const hum = CHORDS[0].flatMap((step) => [-4, 4].map((detune) => tone("triangle", pitch(step), detune, gain(0.022, warmth))));

  // Wind, as strong as the camera is fast.
  const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const windLevel = gain(0, master);
  windLevel.connect(hall);
  const wind = filter("bandpass", 420, 0.9, windLevel);
  source.connect(wind);
  source.start();

  // The orb speaks: a low voice through two vowel shapes.
  const speech = gain(0, master);
  speech.connect(hall);
  const throat = gain(1, filter("bandpass", 520, 5, speech));
  throat.connect(filter("bandpass", 1150, 7, speech));
  const voice = tone("sawtooth", 138, 0, throat);

  // The sun: a wide major chord that swells as it rises.
  const sun = gain(0, master);
  sun.connect(hall);
  for (const step of [0, 7, 12, 16, 19, 24]) tone("sine", pitch(step), 3, gain(0.06, sun));

  const pluck = (frequency: number, loud: number, lasts: number, type: OscillatorType = "sine") => {
    const now = audio.currentTime;
    const level = gain(0, bell);
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(loud, now + 0.006);
    level.gain.exponentialRampToValueAtTime(0.0001, now + lasts);
    const string = tone(type, frequency, 0, level);
    string.stop(now + lasts + 0.05);
    string.onended = () => level.disconnect();
  };

  const moments: Record<Moment, (index: number) => void> = {
    gather: (i) => pluck(note(i), 0.03 + i * 0.002, 0.7),
    settle: () => chordNow().forEach((step) => pluck(pitch(step + 12), 0.09, 2.6, "triangle")),
    desk: (i) => [0, 2].forEach((up) => pluck(note(i + up + 3), 0.05, 0.45, "triangle")),
    tower: (i) => pluck(note(i + 1), 0.08, 1.2, "triangle"),
    card: (i) => pluck(note(i + 2), 0.06, 0.6),
    skill: (i) => pluck(note(i), 0.07, 0.9),
    beam: (i) => pluck(note(i) / 2, 0.09, 1.6, "triangle"),
    step: (i) => chordNow().forEach((step) => pluck(pitch(step + 12 + i * 2), 0.05, 1.4)),
    tap: () => pluck(pitch(chordNow()[Math.floor(Math.random() * 3)] + 24), 0.1, 1.4),
  };

  /** Follows the animation. The short time constants only take the edge off, so nothing lags behind the picture. */
  const follow = () => {
    const now = audio.currentTime;
    const chord = chordNow();
    hum.forEach((part, i) => part.frequency.setTargetAtTime(pitch(chord[Math.floor(i / 2)]), now, 0.18));
    const speed = Math.min(Math.max(live.rush, live.burst), 1);
    windLevel.gain.setTargetAtTime(speed * 0.3, now, 0.04);
    wind.frequency.setTargetAtTime(320 + speed * 900, now, 0.06);
    warmth.frequency.setTargetAtTime(420 + speed * 700, now, 0.08);
    speech.gain.setTargetAtTime(live.voice * 0.13, now, 0.025);
    voice.frequency.setTargetAtTime(118 + live.voice * 46, now, 0.05);
    sun.gain.setTargetAtTime(live.sun, now, 0.05);
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio.suspend();
    else if (on) audio.resume();
  });
  return { audio, master, moments, follow };
}

function loop() {
  if (!on || !engine) return;
  engine.follow();
  frame = requestAnimationFrame(loop);
}

/** Must first be called from a click, or browsers keep it silent. At the top of the page the opening plays again, with its sound. */
export function setSound(next: boolean) {
  on = next;
  if (!next && !engine) return;
  engine ??= build();
  const { audio, master, moments } = engine;
  cancelAnimationFrame(frame);
  live.play = next ? (moment, index) => moments[moment](index) : null;
  if (next) {
    audio.resume();
    loop();
    live.replay?.();
  }
  master.gain.setTargetAtTime(next ? 0.8 : 0, audio.currentTime, next ? 0.08 : 0.15);
}

export const soundOn = () => on;
