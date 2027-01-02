import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  type IUniform,
  Matrix4,
  Mesh,
  NormalBlending,
  AdditiveBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { createCrossings } from "@/lib/crossings";
import { live, type Moment } from "@/lib/live";
import { holds, reading, STOPS, travel } from "@/lib/world-path";
import { createSpeedCheck, qualities } from "../quality";
import { HOLD } from "@/lib/tour";
import { FLOOR, frames, isHome, places, type Shot } from "./places";
import { beams, examHall, gates, portal, TOWERS, towerAt } from "./props";
import { createLabels } from "./labels";
import * as glsl from "./shaders";

/** A time that never comes round, for steps that play once and then stay to be read. */
const ONCE = 1e6;
/** When each step of a case study makes a sound: every so many seconds, at these shares of that time. */
const cues: Record<string, { every: number; at: number[]; sound: Moment }> = {
  "1-0": { every: ONCE, at: [0.4, 0.9, 1.4, 1.9].map((t) => t / ONCE), sound: "gather" },
  "1-1": { every: ONCE, at: [0.6, 1.6, 2.6, 3.6].map((t) => t / ONCE), sound: "gather" },
  "1-2": { every: ONCE, at: [0.3, 1.6, 3.4].map((t) => t / ONCE), sound: "skill" },
  "2-0": { every: 6, at: [0.44], sound: "settle" },
  "2-2": { every: 3.6, at: [0.02], sound: "tower" },
  "2-3": { every: ONCE, at: [1, 2, 3, 4, 5, 6, 7.2].map((t) => t / ONCE), sound: "gather" },
  "3-0": { every: ONCE, at: [0.7, 2.1, 3.5, 5].map((t) => t / ONCE), sound: "gather" },
  "3-1": { every: 10, at: [0.2, 0.3, 0.4, 0.5, 0.6], sound: "desk" },
  "3-3": { every: 3.33, at: [0.1], sound: "card" },
};

/** The camera layer of the opening. Everything else is on layer 0. */
const OPENING = 1;
const FOG = "#0c0c0b";
const PORTRAIT_SIZE = places.portrait.size[0];
/** Only the nearest lights are added up, to keep phones fast. */
const LAMPS = 5;
const END = places.contact.target[2];
const defines = {
  LAMPS,
  FLOOR: FLOOR.toFixed(2),
  EXAM_X: `(${places.skillnox.target[0].toFixed(2)})`,
  EXAM_Z: `(${places.skillnox.target[2].toFixed(2)})`,
  PORTAL: `vec2(${places.kitaghire.target[0].toFixed(2)}, ${places.kitaghire.target[2].toFixed(2)})`,
};

/** Seconds in which the dots gather into the portrait. */
const GATHER = 1.2;

/** Colours are mixed in the shaders exactly as they appear on screen. */
const plain = (hex: string) => new Color(hex).convertLinearToSRGB();
const fog = plain(FOG);

// Seeded so the dots look the same on every visit.
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pillars(uniforms: Record<string, IUniform>) {
  const spots: Matrix4[] = [];
  const add = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    spots.push(new Matrix4().compose(new Vector3(x, y, z), new Quaternion(), new Vector3(w, h, d)));
  // The hall ends before the last stop, where it opens up.
  for (let z = 9; z > END + 12; z -= 6.5) {
    for (const side of [-1, 1]) {
      add(side * 8.6, FLOOR + 5.5, z, 1.5, 11, 1.5);
      add(side * 14, FLOOR + 5.5, z - 3.2, 1.8, 11, 1.8);
    }
    add(0, FLOOR + 10.4, z, 30, 0.9, 1.1);
  }
  const mesh = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new ShaderMaterial({ uniforms, defines, vertexShader: glsl.wallVertex, fragmentShader: glsl.wallFragment }),
    spots.length
  );
  spots.forEach((spot, i) => mesh.setMatrixAt(i, spot));
  mesh.frustumCulled = false;
  return mesh;
}

export interface World {
  /** Moves the camera to the page now on screen, or stops drawing when it has no hall. */
  show(shots?: Shot[]): void;
  dispose(): void;
}

interface Options {
  canvas: HTMLCanvasElement;
  /** Laid over the world to dim it behind text. */
  shade: HTMLElement;
  /** Holds the words that belong to the scenes. */
  words: HTMLElement;
  portrait: Uint16Array;
  startLevel: number;
  onLost: () => void;
}

/** Builds the hall and moves the camera through it as the page scrolls. */
export function createWorld({ canvas, shade, words, portrait, startLevel, onLost }: Options): World {
  const renderer = new WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 2, alpha: false, stencil: false });
  const scene = new Scene();
  scene.background = new Color(FOG);
  const camera = new PerspectiveCamera(45, 1, 0.1, 90);

  const shared: Record<string, IUniform> = {
    uTime: { value: 0 },
    uFog: { value: plain(FOG) },
    uWake: { value: 0 },
    uAct: { value: new Vector3() },
    uSolid: { value: new Vector3() },
    uTale: { value: new Vector4() },
    uClock: { value: new Vector4() },
    uRanks: { value: Array.from({ length: 5 }, () => new Vector2()) },
    uLamps: { value: Array.from({ length: LAMPS }, () => new Vector3()) },
    uLights: { value: Array.from({ length: LAMPS }, () => new Vector3()) },
  };
  const lamps = STOPS.map((stop) => {
    const { target, light, glow } = places[stop];
    const [x, y, z] = target;
    const { r, g, b } = plain(light);
    // The last light is the sun itself, far beyond the end of the hall.
    const at = stop === "contact" ? new Vector3(x, 1.5, END - 26) : stop === "portrait" ? new Vector3(x, 3.4, -5) : new Vector3(x, y + 0.6, z);
    return { at, light: new Vector3(r, g, b).multiplyScalar(glow) };
  });
  // The gates are a long stretch, so a second light covers its far end.
  lamps.push({ at: new Vector3(0, 1, places.more.target[2] - 16), light: lamps[4].light });
  const setLamps = (z: number) => {
    const near = [...lamps].sort((a, b) => Math.abs(a.at.z - z + 16) - Math.abs(b.at.z - z + 16));
    for (let i = 0; i < LAMPS; i++) {
      shared.uLamps.value[i].copy(near[i].at);
      shared.uLights.value[i].copy(near[i].light);
    }
  };
  scene.add(pillars(shared));

  // The floor. Strong computers get a real reflection, everyone else a painted one.
  const floor = new Reflector(new PlaneGeometry(60, -END + 60), {
    textureWidth: 512,
    textureHeight: 512,
    multisample: 0,
    shader: {
      name: "Floor",
      uniforms: { tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null }, uMirror: { value: 1 }, uTouch: { value: null }, uTint: { value: null }, ...shared },
      vertexShader: glsl.floorVertex,
      fragmentShader: glsl.floorFragment,
    },
  });
  const floorMaterial = floor.material as ShaderMaterial;
  // The mirror copies its uniforms, so the shared ones are put back.
  const touch = new Vector4(0, 0, 9, 0);
  const accent = plain(places.portrait.light);
  Object.assign(floorMaterial.uniforms, shared, { uTouch: { value: touch }, uTint: { value: accent } });
  floorMaterial.defines = { ...defines };
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR, END / 2);
  floor.frustumCulled = false;
  const mirror = floor.onBeforeRender;
  scene.add(floor);

  // Skillnox.AI: a voice you can see.
  const orbAt = new Vector3(...places["skillnox-ai"].target);
  const voice = { value: 0 };
  const orb = new Mesh(
    // Its fine shape takes a moment to build, so that waits until the opening is over. See `prepare`.
    new BufferGeometry(),
    new ShaderMaterial({ uniforms: { uTime: shared.uTime, uVoice: voice, uSolid: shared.uSolid }, vertexShader: glsl.orbVertex, fragmentShader: glsl.orbFragment })
  );
  orb.position.copy(orbAt);
  orb.scale.setScalar(1.45);
  const haloPower = { value: 0 };
  const halo = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      uniforms: { uColor: { value: plain("#6a55ff") }, uPower: haloPower },
      vertexShader: glsl.haloVertex,
      fragmentShader: glsl.haloFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })
  );
  halo.position.copy(orbAt);
  halo.scale.setScalar(9);
  halo.frustumCulled = false;
  scene.add(orb, halo);

  const exam = examHall(shared, defines);
  shared.uRanks.value = exam.blocks;
  const network = portal(shared, defines);
  const more = places.more.target[2];
  const tunnel = gates(shared, defines, more + 12, more - 28);
  const walk = places.experience.target[2];
  const timeline = beams(shared, defines, walk + 9, walk - 27);
  scene.add(exam.mesh, network, tunnel, timeline);

  const rushing = { value: 0 };
  const streaks = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new ShaderMaterial({
      uniforms: { uRush: rushing, uTime: shared.uTime, uTint: { value: accent } },
      vertexShader: glsl.streakVertex,
      fragmentShader: glsl.streakFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    110
  );
  streaks.geometry.setAttribute("aSeed", new InstancedBufferAttribute(Float32Array.from({ length: 440 }, seeded(77)), 4));
  streaks.frustumCulled = false;
  scene.add(streaks);

  const rise = { value: 0 };
  const sun = new Mesh(
    new PlaneGeometry(64, 64),
    new ShaderMaterial({
      uniforms: { uRise: rise },
      vertexShader: glsl.haloVertex,
      fragmentShader: glsl.sunFragment,
      transparent: true,
      depthWrite: false,
    })
  );
  sun.frustumCulled = false;
  scene.add(sun);

  // The dots.
  const total = portrait.length / 3;
  const random = seeded(5000);
  const seeds = Float32Array.from({ length: total * 4 }, random);
  const spots = new Float32Array(total * 3);
  for (let i = 0; i < spots.length; i += 3) {
    spots[i] = (portrait[i] / 65535 - 0.5) * PORTRAIT_SIZE;
    spots[i + 1] = (0.5 - portrait[i + 1] / 65535) * PORTRAIT_SIZE;
    spots[i + 2] = portrait[i + 2] / 65535;
  }
  const cloud = new BufferGeometry();
  cloud.setAttribute("position", new BufferAttribute(new Float32Array(total * 3), 3));
  cloud.setAttribute("aSeed", new BufferAttribute(seeds, 4));
  cloud.setAttribute("aIndex", new BufferAttribute(Float32Array.from({ length: total }, (_, i) => i), 1));
  cloud.setAttribute("aPortrait", new BufferAttribute(spots, 3));
  const dotUniforms = {
    uTime: shared.uTime,
    uVoice: voice,
    uIntro: { value: 0 },
    uAct: shared.uAct,
    uTale: shared.uTale,
    uClock: shared.uClock,
    uBorn: { value: new Vector3() },
    uTravel: { value: 0 },
    uPixelRatio: { value: 1 },
    uLens: { value: 1000 },
    uDotScale: { value: 1 },
    uOrb: { value: orbAt },
    uSea: { value: 0 },
    uScore: { value: 0 },
    uSkill: { value: 0 },
    uEnd: { value: END },
    uTap: { value: new Vector3(0, 0, 9) },
    uWide: { value: 1 },
    uCore: { value: new Vector3(...places.skills.target) },
    uHelix: { value: new Vector3(...places.credentials.target) },
    uExam: { value: new Vector3(places.skillnox.target[0], FLOOR, places.skillnox.target[2]) },
    uPortal: { value: new Vector3(places.kitaghire.target[0], FLOOR, places.kitaghire.target[2]) },
    uBlocks: { value: exam.blocks },
    uTowers: { value: TOWERS.map((tower) => new Vector3(towerAt(tower).x, towerAt(tower).z, tower[2])) },
    uPointer: { value: new Vector2(10, 10) },
    uAccent: { value: accent },
  };
  const dots = new Points(
    cloud,
    new ShaderMaterial({
      uniforms: dotUniforms,
      defines,
      vertexShader: glsl.dotsVertex,
      fragmentShader: glsl.dotsFragment,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
    })
  );
  dots.frustumCulled = false;
  dots.renderOrder = 2;
  dots.layers.enable(OPENING);
  scene.add(dots);

  // The opening shows only the dots, so it starts early and runs smoothly. The hall is prepared once the portrait has
  // settled, and appears around it as this cover fades. The dots themselves are never swapped or redrawn elsewhere.
  const veil = { value: 1 };
  const cover = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: { // Exactly the page's own colour, so nothing dims as the canvas arrives.
      uColor: { value: plain(getComputedStyle(document.body).backgroundColor) }, uVeil: veil },
      vertexShader: glsl.veilVertex,
      fragmentShader: glsl.veilFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  cover.frustumCulled = false;
  cover.renderOrder = 1;
  // Not on the layer that the floor reflects.
  cover.layers.set(OPENING);
  scene.add(cover);
  camera.layers.set(OPENING);

  const labels = createLabels(words);
  let level = startLevel;
  let width = 1;
  let height = 1;
  let shots: Shot[] = [];
  let stops: (readonly [number, number])[] = [];
  let path = new CatmullRomCurve3([new Vector3(0, 0, 9), new Vector3()]);
  let looks = path;
  let shifts: { x: number; y: number }[] = [];
  let progress = -1;
  const pointer = new Vector2(10, 10);
  const lean = new Vector2();
  const look = new Vector3();
  let fov = 45;
  const sized = new Vector2();
  const ray = new Vector3();
  const tilt = new Vector2();
  const lights = STOPS.map((stop) => plain(places[stop].light));
  // The Reflector is typed to accept any arguments, but expects exactly these.
  const noMirror = () => {};

  /** Places the camera at every shot so that each scene fills the space the page leaves for it. */
  const layout = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height || !shots.length) return;
    fov = width < height ? 52 : 45;
    camera.aspect = width / height;
    const lens = height / (2 * Math.tan((fov * Math.PI) / 360));
    dotUniforms.uLens.value = lens;
    dotUniforms.uWide.value = width / height;
    const spaces = frames(shots, width, height);
    shifts = spaces.map(({ x, y }) => ({ x: width / 2 - x, y: height / 2 - y }));
    path = new CatmullRomCurve3(
      shots.map(({ target, turn, rise }, i) => {
        const away = lens / spaces[i].unit;
        return new Vector3(
          target[0] + Math.sin(turn) * Math.cos(rise) * away,
          Math.min(Math.max(target[1] + Math.sin(rise) * away, FLOOR + 0.8), 6.8),
          target[2] + Math.cos(turn) * Math.cos(rise) * away
        );
      }),
      false,
      "centripetal"
    );
    looks = new CatmullRomCurve3(shots.map(({ target }) => new Vector3(...target)), false, "centripetal");

    const quality = qualities[level];
    const ratio = Math.min(window.devicePixelRatio, quality.dpr * (width < 768 ? 4 / 3 : 1));
    // Setting the size clears the picture, so only when it has changed.
    if (ratio !== renderer.getPixelRatio() || width !== sized.x || height !== sized.y) {
      sized.set(width, height);
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    }
    dotUniforms.uPixelRatio.value = ratio;
    const mirrored = Boolean(quality.mirror) && width >= 768;
    floorMaterial.uniforms.uMirror.value = mirrored ? 1 : 0;
    floor.onBeforeRender = mirrored ? mirror : noMirror;
    if (mirrored) floor.getRenderTarget().setSize(Math.round(width * 0.6), Math.round(height * 0.6));
    document.documentElement.dataset.quality = String(level);

    const screen = window.innerHeight;
    const sections = shots.map(({ section, slice }) => {
      const element = document.querySelector(section);
      const box = element?.getBoundingClientRect();
      // The main projects share one pinned screen, and each has an equal part of its scroll distance.
      const stack = element?.closest<HTMLElement>("[data-stack]");
      const pin = stack?.querySelector<HTMLElement>("[data-pin]");
      if (stack && pin && getComputedStyle(pin).position === "sticky") {
        const items = [...pin.querySelectorAll("[data-world]")];
        const part = (stack.offsetHeight - pin.offsetHeight) / items.length;
        const start = stack.getBoundingClientRect().top + window.scrollY + part * items.indexOf(element!);
        return { top: start + screen * 0.12, bottom: start + part * HOLD + screen * 0.95 };
      }
      const top = (box?.top ?? 0) + window.scrollY;
      const bottom = (box?.bottom ?? 0) + window.scrollY;
      if (!slice) return { top, bottom };
      // These undo the margins that `holds` adds, so the hold is exactly the first half of the slice.
      return { top: top + screen * 0.12, bottom: top + (bottom - top) * 0.5 + screen * 0.95 };
    });
    stops = holds(sections, screen, document.documentElement.scrollHeight - height);
  };

  const point = (curve: CatmullRomCurve3, at: number, into: Vector3) => curve.getPoint(at / (shots.length - 1), into);

  // Where the camera was when the page changed. It flies on from there.
  const old = { at: new Vector3(), look: new Vector3(), shift: new Vector2(), form: 0, dim: 0, score: 0 };
  const seen = { look: new Vector3(), shift: new Vector2(), form: 0, dim: 0, score: 0 };
  let flight = 1;
  let speed = 0;
  let wake = 0;
  let shown = false;
  let ready = false;
  let hall: "waiting" | "preparing" | "ready" = "waiting";
  let warm = 0;
  let scattering = false;
  /** How much of the opening's time has passed, from 0 to 1. */
  let gathering = 0;
  let share = qualities[startLevel].dots;
  let burst = 0;
  // The moments that make a sound, at the values where the shaders show them.
  const gathered = createCrossings(Array.from({ length: 12 }, (_, i) => 0.12 + (i / 11) * 0.72));
  const whole = createCrossings([0.93]);
  const forming = [0, 1, 2].map(() => createCrossings([0.1, 0.22, 0.36, 0.52, 0.72, 0.95, 1.25, 1.6]));
  const desks = createCrossings([0.08, 0.25, 0.42, 0.59]);
  const offices = createCrossings([0.26, 0.38, 0.5, 0.62, 0.74]);
  const beamsLit = createCrossings(Array.from({ length: 9 }, (_, i) => i));
  let group = -1;

  /** Notes for the case study steps, in the same moments in which `tales` in shaders.ts shows them. */
  const sayStep = (form: number, step: number, from: number, to: number) => {
    const cue = cues[`${form}-${step}`];
    if (!cue) return;
    cue.at.forEach((share, i) => {
      const when = share * cue.every;
      if (Math.floor((from - when) / cue.every) < Math.floor((to - when) / cue.every)) live.play?.(cue.sound, i);
    });
  };

  /** Prepares every scene in the background, so none stutters the first time it comes into view. */
  const prepare = () => {
    hall = "preparing";
    orb.geometry = new IcosahedronGeometry(1, 42);
    renderer
      .compileAsync(scene, camera)
      .catch(() => {})
      .then(() => {
        hall = "ready";
        camera.layers.enable(0);
      });
  };

  const draw = (dt: number) => {
    if (!stops.length) return;
    const snap = Boolean(qualities[level].still);
    const goal = travel(window.scrollY, stops);
    const jump = snap || progress < 0 || Math.abs(goal - progress) > 2.5;
    const before = progress;
    progress = jump ? goal : progress + (goal - progress) * (1 - Math.exp(-dt * 7));
    speed += ((jump || !dt ? 0 : (progress - before) / dt) - speed) * (1 - Math.exp(-dt * 6));
    const last = shots.length - 1;
    const from = Math.min(Math.floor(progress), last - 1);
    const part = progress - from;
    const mix = (a: number, b: number) => a + (b - a) * part;
    const a = shots[from];
    const b = shots[from + 1];

    shared.uTime.value += dt;
    const time = shared.uTime.value;
    // Speech comes in phrases, with short pauses.
    voice.value = Math.max(0, Math.sin(time * 1.1) * 0.6 + Math.sin(time * 2.7) * 0.4 + 0.25) * 0.8;
    const intro = dotUniforms.uIntro;
    if (snap) {
      scattering = false;
      gathering = 1;
      intro.value = 1;
    } else if (scattering) {
      intro.value = Math.max(intro.value - dt * 2.4, 0);
      scattering = intro.value > 0;
      gathering = 0;
    } else {
      // Fast at first and gentle at the end, but it does end: recruiters should not wait for a face.
      gathering = Math.min(gathering + dt / GATHER, 1);
      intro.value = 1 - (1 - gathering) ** 3;
    }
    // When the device needs fewer dots they leave a few at a time, so nothing blinks.
    share += Math.min(Math.max(qualities[level].dots - share, -dt * 0.4), dt * 0.4);
    cloud.setDrawRange(0, Math.floor(total * share));
    dotUniforms.uDotScale.value = 1 + (1 - share) * 0.7;
    if (dotUniforms.uTravel.value < 0.1) {
      gathered(dotUniforms.uIntro.value, (i) => live.play?.("gather", i));
      whole(dotUniforms.uIntro.value, () => live.play?.("settle", 0));
    }
    if (hall === "waiting" && (intro.value > 0.997 || window.scrollY > 40 || !isHome(shots))) prepare();
    if (hall === "ready") {
      // The first few pictures of the hall take longest, so they are drawn while it is still covered.
      warm++;
      if (snap) {
        veil.value = 0;
        wake = Math.max(wake, 1);
      } else if (warm > 4) {
        veil.value = Math.max(veil.value - dt / (window.scrollY > 40 ? 0.5 : 0.8), 0);
        wake += dt;
      }
      cover.visible = veil.value > 0;
    }
    shared.uWake.value = Math.max(wake - 0.35, 0) * 30;
    dotUniforms.uPointer.value.lerp(pointer, 1 - Math.exp(-dt * 7));
    dotUniforms.uSkill.value += (live.skill - dotUniforms.uSkill.value) * (1 - Math.exp(-dt * 6));
    dotUniforms.uTap.value.z += dt;
    touch.z += dt;

    const near = Math.abs(pointer.x) <= 1;
    lean.x += ((near ? pointer.x : tilt.x) - lean.x) * (1 - Math.exp(-dt * 2.5));
    lean.y += ((near ? pointer.y : tilt.y) - lean.y) * (1 - Math.exp(-dt * 2.5));
    point(path, progress, camera.position);
    point(looks, progress, look);
    // While a section is read the camera keeps moving: it circles the scene or walks down the hall.
    for (const i of [from, from + 1]) {
      const { swing = 0, walk: steps = 0 } = shots[i];
      const weight = Math.max(1 - Math.abs(progress - i), 0) * (reading(progress, i, last) - 0.5);
      if (steps) {
        camera.position.z -= steps * weight;
        look.z -= steps * weight;
      }
      if (swing) {
        const x = camera.position.x - look.x;
        const z = camera.position.z - look.z;
        const turn = swing * weight;
        camera.position.x = look.x + x * Math.cos(turn) + z * Math.sin(turn);
        camera.position.z = look.z + z * Math.cos(turn) - x * Math.sin(turn);
      }
    }
    const shift = { x: mix(shifts[from].x, shifts[from + 1].x), y: mix(shifts[from].y, shifts[from + 1].y) };
    let form = mix(a.form, b.form);
    let score = mix(Number(a.score ?? 0), Number(b.score ?? 0));
    // At the end the lights come up together with the sea.
    const dimAt = (shot: Shot) => (shot.form === STOPS.length - 1 ? 0.7 + (shot.dim - 0.7) * dotUniforms.uSea.value : shot.dim);
    let dim = mix(dimAt(a), dimAt(b));

    if (flight < 1) {
      flight = Math.min(flight + dt / 1.5, 1);
      const t = flight * flight * (3 - 2 * flight);
      const blend = (x: number, y: number) => x + (y - x) * t;
      camera.position.lerpVectors(old.at, camera.position, t);
      look.lerpVectors(old.look, look, t);
      shift.x = blend(old.shift.x, shift.x);
      shift.y = blend(old.shift.y, shift.y);
      form = blend(old.form, form);
      score = blend(old.score, score);
      dim = blend(old.dim, dim);
    }
    // The step of the case study being read. Its clock starts when it comes into view.
    const tale = shared.uTale.value as Vector4;
    const clock = shared.uClock.value as Vector4;
    for (let k = 0; k < 4; k++) {
      const goalTale = mix(Number(a.step === k + 1), Number(b.step === k + 1));
      const share = tale.getComponent(k) + (goalTale - tale.getComponent(k)) * (1 - Math.exp(-dt * 6));
      const since = clock.getComponent(k);
      tale.setComponent(k, share < 0.001 ? 0 : share);
      clock.setComponent(k, share < 0.02 ? 0 : since + dt);
      if (share > 0.6) sayStep(Math.round(a.form), k, since, since + dt);
    }
    // On the home page a scene plays as its section is scrolled. A case study shows it complete.
    for (let i = 1; i <= 3; i++) {
      const played = Math.min(Math.max((progress - i + 0.3) / 0.26, 0), 1) * 0.3 + reading(progress, i, last) * 0.7;
      // While a student's record is filled in no company is open yet, and one opens with the drive.
      const closed = i === 3 ? shared.uTale.value.x * 0.85 + shared.uTale.value.y * 0.4 : 0;
      const goalAct = isHome(shots) ? played : 1 - closed;
      const now = shared.uAct.value.getComponent(i - 1);
      shared.uAct.value.setComponent(i - 1, jump ? goalAct : now + (goalAct - now) * (1 - Math.exp(-dt * 6)));
    }
    seen.look.copy(look);
    seen.shift.set(shift.x, shift.y);
    Object.assign(seen, { form, score, dim });
    dotUniforms.uTravel.value = form;
    dotUniforms.uScore.value = score;
    // Arriving at a project sets its dots gathering. Leaving lets the object fall apart, ready for the next time.
    const touring = document.documentElement.dataset.touring !== undefined;
    for (let i = 0; i < 3; i++) {
      const born = dotUniforms.uBorn.value.getComponent(i);
      const off = Math.abs(form - i - 1);
      const next = off < 0.5 ? Math.min(born + dt * (touring ? 1.6 : 1), 6) : off > 0.62 ? Math.max(Math.min(born, 2.4) - dt * 4, 0) : born;
      dotUniforms.uBorn.value.setComponent(i, next);
      const solid = Math.min(Math.max((next - 0.9) / 1.1, 0), 1);
      shared.uSolid.value.setComponent(i, solid * solid * (3 - 2 * solid));
      forming[i](next, (step) => off < 0.5 && (step < 7 ? live.play?.("gather", step + i * 2) : live.play?.("settle", 0)));
    }
    const color = Math.min(Math.floor(form), lights.length - 2);
    accent.copy(lights[color]).lerp(lights[color + 1], form - color);

    // It stays between the pillars and leans with the cursor, or with the phone in the hand.
    camera.position.x = Math.min(Math.max(camera.position.x, -6.8), 6.8) + lean.x * 0.8;
    camera.position.y = Math.max(camera.position.y + lean.y * 0.4, FLOOR + 0.5);
    // Moving fast widens the view and tips it a little.
    const rush = Math.min(Math.abs(speed) / 2.2, 1) * (form > 0.02 ? 1 : 0);
    camera.fov = fov + rush * 13;
    // Between the projects the whole hall fills with the next colour, and light streaks past.
    const between = isHome(shots) && form < 4 ? Math.sin((form % 1) * Math.PI) ** 2 : 0;
    const streaking = Math.min(rush * 1.1 + between * 0.35, 1) * (form > 0.15 && form < STOPS.length - 1.6 ? 1 : 0);
    rushing.value += (streaking - rushing.value) * (1 - Math.exp(-dt * 6));
    streaks.visible = rushing.value > 0.01;
    shared.uFog.value.copy(fog).lerp(accent, between * 0.13);
    (scene.background as Color).copy(shared.uFog.value).convertSRGBToLinear();
    live.form = form;
    live.rush = Math.max(rush, rushing.value * 0.6);
    const opened = Math.min(Math.max((form - 0.05) / 0.37, 0), 1);
    live.burst = dt && !jump ? Math.min(Math.abs(opened - burst) / dt / 1.6, 1) : 0;
    burst = opened;
    // It makes room for the transcript, the conversation and the scorecard below it.
    const above = Math.max(score, tale.y, tale.z);
    live.voice = voice.value * Math.max(1 - Math.abs(form - 1) * 2.2, 0) * (1 - above);
    if (isHome(shots)) {
      desks(shared.uAct.value.y, (i) => Math.abs(form - 2) < 0.4 && live.play?.("desk", i));
      offices(shared.uAct.value.z, (i) => Math.abs(form - 3) < 0.4 && live.play?.("tower", i));
      if (Math.abs(form - 5) < 0.2 && live.skill !== group) {
        group = live.skill;
        live.play?.("skill", group);
      }
    }
    camera.up.set(Math.sin(rush * Math.sign(speed) * 0.05 * Math.sin(form * Math.PI)), 1, 0);
    camera.lookAt(look);
    camera.setViewOffset(width, height, shift.x, shift.y, width, height);
    camera.updateMatrixWorld();

    // The cursor's light falls where it points on the floor.
    ray.set(near ? pointer.x : 9, near ? pointer.y : 9, 0.5).unproject(camera).sub(camera.position);
    const lit2 = near && ray.y < -0.001;
    if (lit2) ray.multiplyScalar((FLOOR - camera.position.y) / ray.y).add(camera.position);
    if (lit2 && touch.z > 1.6) {
      touch.x = ray.x;
      touch.y = ray.z;
    }
    touch.w += ((lit2 && touch.z > 1.6 ? 1 : 0) - touch.w) * (1 - Math.exp(-dt * 5));

    const z = camera.position.z;
    setLamps(z);
    const grown = 1 - above * 0.58;
    orb.visible = halo.visible = shared.uSolid.value.x > 0 && Math.abs(z - orbAt.z) < 45;
    orb.scale.setScalar(1.45 * grown);
    orb.position.y = halo.position.y = orbAt.y + above * 1.75;
    haloPower.value = 0.5 * grown * shared.uSolid.value.x;
    // Scenes far from the camera are not drawn.
    exam.mesh.visible = Math.abs(z - places.skillnox.target[2]) < 42;
    if (exam.mesh.visible) exam.update(dt, shared.uAct.value.y * (1 - tale.x * 0.95) * (1 - tale.w * 0.95), 1 + tale.y);
    network.visible = Math.abs(z - places.kitaghire.target[2]) < 42;
    tunnel.visible = z < more + 55 && form > 3.2 && form < 4.55;
    beamsLit((walk + 9 - z + 15.5) / 4.2, (i) => Math.abs(form - 6) < 0.6 && live.play?.("beam", i));
    timeline.visible = z < walk + 50 && form > 5.3 && form < 6.7;
    // The sea appears and the sun comes up only once the words have moved clear of them.
    const left = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
    const ending = Math.min(Math.max((form - STOPS.length + 1.8) / 0.7, 0), 1);
    const sunrise = ending * Math.min(Math.max((height * 0.5 - left) / (height * 0.25), 0), 1);
    dotUniforms.uSea.value = Math.min(Math.max((height * 0.8 - left) / (height * 0.3), 0), 1);
    rise.value = jump ? sunrise : rise.value + (sunrise - rise.value) * (1 - Math.exp(-dt * 4));
    live.sun = rise.value;
    sun.visible = rise.value > 0.001;
    sun.position.set(0, -8 + 9.6 * rise.value, END - 40);
    shade.style.opacity = dim.toFixed(3);
    labels.draw(camera, form, tale, clock, exam.blocks, dotUniforms.uLens.value, width, height);
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      canvas.style.opacity = "1";
    }
  };

  const check = createSpeedCheck((average) => {
    const next = Math.min(level + 1, qualities.length - 1);
    // A steady 30 frames a second, as in battery saver, keeps a light animation.
    if (next === level || (qualities[next].still && average < 45)) return;
    level = next;
    layout();
    // Stay mounted in scroll-only mode rather than calling onLost(), which would hide the sun/waves and sound toggle.
    if (qualities[level].still && shown && started) draw(0);
  });

  let frame = 0;
  let scrollFrame = 0;
  let last = 0;
  let started = false;
  const loop = (now: number) => {
    if (qualities[level].still) return;
    frame = requestAnimationFrame(loop);
    if (!shown || !started) return;
    // Loading is not a sign of a slow device, so the check starts once the hall is there.
    if (!veil.value) check(now);
    // The dimmed world behind text needs half the frames, which saves battery.
    const quiet = flight === 1 && Number(shade.style.opacity) > 0.65 && Math.abs(travel(window.scrollY, stops) - progress) < 0.002;
    if (now - last < Math.max(qualities[level].interval, quiet ? 30 : 0)) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    draw(dt);
  };
  const onScroll = () => {
    if (!qualities[level].still || !shown || !started) return;
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => draw(0));
  };

  const onMove = (event: PointerEvent) => pointer.set((event.clientX / width) * 2 - 1, 1 - (event.clientY / height) * 2);
  // A finger only pushes the dots while it is on the screen.
  const onEnd = (event: PointerEvent) => event.pointerType !== "mouse" && pointer.set(10, 10);
  const onDown = (event: PointerEvent) => {
    onMove(event);
    live.play?.("tap", 0);
    dotUniforms.uTap.value.set(pointer.x, pointer.y, 0);
    ray.set(pointer.x, pointer.y, 0.5).unproject(camera).sub(camera.position);
    if (ray.y > -0.001) return;
    ray.multiplyScalar((FLOOR - camera.position.y) / ray.y).add(camera.position);
    touch.set(ray.x, ray.z, 0, touch.w);
  };
  // Phones that share how they are held, without asking, let the view follow the hand.
  let rest: { x: number; y: number } | null = null;
  const onTilt = ({ gamma, beta }: DeviceOrientationEvent) => {
    if (gamma === null || beta === null) return;
    rest ??= { x: gamma, y: beta };
    // It slowly accepts the way the phone is held as the new middle.
    rest.x += (gamma - rest.x) * 0.01;
    rest.y += (beta - rest.y) * 0.01;
    tilt.set(Math.min(Math.max((gamma - rest.x) / 22, -1), 1), Math.min(Math.max((rest.y - beta) / 22, -1), 1));
  };
  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  window.addEventListener("pointermove", onMove, options);
  window.addEventListener("pointerdown", onDown, options);
  window.addEventListener("deviceorientation", onTilt, options);
  window.addEventListener("pointerup", onEnd, options);
  window.addEventListener("pointercancel", onEnd, options);
  window.addEventListener("scroll", onScroll, options);
  canvas.addEventListener("webglcontextlost", onLost, { once: true, signal: listeners.signal });

  renderer
    .compileAsync(dots, camera, scene)
    .catch(() => {})
    .then(() => (started = true));
  live.replay = () => {
    if (dotUniforms.uTravel.value < 0.05) scattering = true;
  };

  const observer = new ResizeObserver(() => {
    layout();
    // The new size is empty until something is drawn, which would show as a flash.
    if (shown && ready) draw(0);
  });
  observer.observe(document.body);
  observer.observe(canvas);
  frame = requestAnimationFrame(loop);

  return {
    show(next) {
      shown = Boolean(next);
      if (!next) canvas.style.opacity = "0";
      else if (ready) canvas.style.opacity = "1";
      if (!next || next === shots) return;
      const flying = shots.length > 0 && last > 0 && performance.now() - last < 1000;
      if (flying) {
        old.at.copy(camera.position);
        old.look.copy(seen.look);
        old.shift.copy(seen.shift);
        Object.assign(old, { form: seen.form, dim: seen.dim, score: seen.score });
      }
      shots = next;
      progress = -1;
      flight = flying ? 0 : 1;
      layout();
    },
    dispose() {
      labels.dispose();
      live.replay = null;
      Object.assign(live, { rush: 0, burst: 0, voice: 0, sun: 0 });
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      observer.disconnect();
      listeners.abort();
      scene.traverse((item) => {
        if (!(item instanceof Mesh || item instanceof Points)) return;
        item.geometry.dispose();
        (item.material as ShaderMaterial).dispose();
      });
      floor.dispose();
      renderer.dispose();
    },
  };
}
