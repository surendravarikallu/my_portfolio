import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  IcosahedronGeometry,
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
  WebGLRenderer,
} from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { holds, STOPS, travel } from "@/lib/world-path";
import { createSpeedCheck, qualities } from "../quality";
import { FLOOR, frames, places } from "./places";
import { examHall, portal, TOWERS, towerAt } from "./props";
import * as glsl from "./shaders";

const FOG = "#0c0c0b";
const PORTRAIT_SIZE = places.portrait.size[0];
const defines = { LAMPS: STOPS.length, FLOOR: FLOOR.toFixed(2) };

/** Colours are mixed in the shaders exactly as they appear on screen. */
const plain = (hex: string) => new Color(hex).convertLinearToSRGB();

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
  for (let z = 9; z > -188; z -= 6.5) {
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
  dispose(): void;
}

interface Options {
  canvas: HTMLCanvasElement;
  /** Laid over the world to dim it behind text. */
  shade: HTMLElement;
  portrait: Uint16Array;
  startLevel: number;
  onLost: () => void;
}

/** Builds the hall and moves the camera through it as the page scrolls. */
export function createWorld({ canvas, shade, portrait, startLevel, onLost }: Options): World {
  const renderer = new WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 2, alpha: false, stencil: false });
  const scene = new Scene();
  scene.background = new Color(FOG);
  const camera = new PerspectiveCamera(45, 1, 0.1, 90);

  const shared: Record<string, IUniform> = {
    uTime: { value: 0 },
    uFog: { value: plain(FOG) },
    uLamps: {
      value: STOPS.map((stop) => {
        const [x, y, z] = places[stop].target;
        // The last light is the sun itself, far beyond the end of the hall.
        if (stop === "contact") return new Vector3(x, 1.5, -226);
        return new Vector3(x, stop === "portrait" ? 3.4 : y + 0.6, stop === "portrait" ? -5 : z);
      }),
    },
    uLights: {
      value: STOPS.map((stop) => {
        const { r, g, b } = plain(places[stop].light);
        return new Vector3(r, g, b).multiplyScalar(places[stop].glow);
      }),
    },
  };
  scene.add(pillars(shared));

  // The floor. Strong computers get a real reflection, everyone else a painted one.
  const floor = new Reflector(new PlaneGeometry(60, 260), {
    textureWidth: 512,
    textureHeight: 512,
    multisample: 0,
    shader: {
      name: "Floor",
      uniforms: { tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null }, uMirror: { value: 1 }, ...shared },
      vertexShader: glsl.floorVertex,
      fragmentShader: glsl.floorFragment,
    },
  });
  const floorMaterial = floor.material as ShaderMaterial;
  // The mirror copies its uniforms, so the shared ones are put back.
  Object.assign(floorMaterial.uniforms, shared);
  floorMaterial.defines = { ...defines };
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR, -105);
  floor.frustumCulled = false;
  const mirror = floor.onBeforeRender;
  scene.add(floor);

  // Skillnox.AI: a voice you can see.
  const orbAt = new Vector3(...places["skillnox-ai"].target);
  const voice = { value: 0 };
  const orb = new Mesh(
    new IcosahedronGeometry(1, 42),
    new ShaderMaterial({ uniforms: { uTime: shared.uTime, uVoice: voice }, vertexShader: glsl.orbVertex, fragmentShader: glsl.orbFragment })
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
  const network = portal(shared, defines);
  scene.add(exam.mesh, network);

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
    uTravel: { value: 0 },
    uPixelRatio: { value: 1 },
    uLens: { value: 1000 },
    uDotScale: { value: 1 },
    uOrb: { value: orbAt },
    uSea: { value: 0 },
    uExam: { value: new Vector3(places.skillnox.target[0], FLOOR, places.skillnox.target[2]) },
    uPortal: { value: new Vector3(places.kitaghire.target[0], FLOOR, places.kitaghire.target[2]) },
    uBlocks: { value: exam.blocks },
    uTowers: { value: TOWERS.map((tower) => new Vector3(towerAt(tower).x, towerAt(tower).z, tower[2])) },
    uPointer: { value: new Vector2(10, 10) },
    uAccent: { value: plain(places.portrait.light) },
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
  scene.add(dots);

  let level = startLevel;
  let width = 1;
  let height = 1;
  let stops: (readonly [number, number])[] = [];
  let path = new CatmullRomCurve3([new Vector3(0, 0, 9), new Vector3()]);
  let looks = path;
  let shifts: { x: number; y: number }[] = [];
  let progress = -1;
  const pointer = new Vector2(10, 10);
  const lean = new Vector2();
  const look = new Vector3();
  const lights = STOPS.map((stop) => plain(places[stop].light));
  // The Reflector is typed to accept any arguments, but expects exactly these.
  const noMirror = () => {};

  /** Places the camera at every stop so that each scene fills the space the page leaves for it. */
  const layout = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    camera.fov = width < height ? 52 : 45;
    camera.aspect = width / height;
    const lens = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    dotUniforms.uLens.value = lens;
    const spaces = frames(width, height);
    shifts = spaces.map(({ x, y }) => ({ x: width / 2 - x, y: height / 2 - y }));
    path = new CatmullRomCurve3(
      STOPS.map((stop, i) => {
        const { target, turn, rise } = places[stop];
        const away = lens / spaces[i].unit;
        return new Vector3(
          target[0] + Math.sin(turn) * Math.cos(rise) * away,
          Math.max(target[1] + Math.sin(rise) * away, FLOOR + 0.8),
          target[2] + Math.cos(turn) * Math.cos(rise) * away
        );
      }),
      false,
      "centripetal"
    );
    looks = new CatmullRomCurve3(STOPS.map((stop) => new Vector3(...places[stop].target)), false, "centripetal");

    const quality = qualities[level];
    const ratio = Math.min(window.devicePixelRatio, quality.dpr * (width < 768 ? 4 / 3 : 1));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    dotUniforms.uPixelRatio.value = ratio;
    dotUniforms.uDotScale.value = quality.dots < 1 ? 1.35 : 1;
    cloud.setDrawRange(0, Math.floor(total * quality.dots));
    const mirrored = Boolean(quality.mirror) && width >= 768;
    floorMaterial.uniforms.uMirror.value = mirrored ? 1 : 0;
    floor.onBeforeRender = mirrored ? mirror : noMirror;
    if (mirrored) floor.getRenderTarget().setSize(Math.round(width * 0.6), Math.round(height * 0.6));
    document.documentElement.dataset.quality = String(level);

    const sections = STOPS.map((stop) => {
      const box = document.querySelector(`[data-world="${stop}"]`)?.getBoundingClientRect();
      return { top: (box?.top ?? 0) + window.scrollY, bottom: (box?.bottom ?? 0) + window.scrollY };
    });
    stops = holds(sections, window.innerHeight, document.documentElement.scrollHeight - height);
  };

  const point = (curve: CatmullRomCurve3, at: number, into: Vector3) => curve.getPoint(at / (STOPS.length - 1), into);

  const draw = (dt: number) => {
    if (!stops.length) return;
    const goal = travel(window.scrollY, stops);
    const jump = progress < 0 || Math.abs(goal - progress) > 2.5;
    progress = jump ? goal : progress + (goal - progress) * (1 - Math.exp(-dt * 7));
    const from = Math.min(Math.floor(progress), STOPS.length - 2);
    const part = progress - from;
    const mix = (a: number, b: number) => a + (b - a) * part;

    shared.uTime.value += dt;
    const time = shared.uTime.value;
    // Speech comes in phrases, with short pauses.
    voice.value = Math.max(0, Math.sin(time * 1.1) * 0.6 + Math.sin(time * 2.7) * 0.4 + 0.25) * 0.8;
    dotUniforms.uIntro.value += (1 - dotUniforms.uIntro.value) * (1 - Math.exp(-dt * 2.2));
    dotUniforms.uTravel.value = progress;
    dotUniforms.uPointer.value.lerp(pointer, 1 - Math.exp(-dt * 7));
    dotUniforms.uAccent.value.copy(lights[from]).lerp(lights[from + 1], part);

    const near = Math.abs(pointer.x) <= 1;
    lean.x += ((near ? pointer.x : 0) - lean.x) * (1 - Math.exp(-dt * 2.5));
    lean.y += ((near ? pointer.y : 0) - lean.y) * (1 - Math.exp(-dt * 2.5));
    point(path, progress, camera.position);
    point(looks, progress, look);
    camera.position.x += lean.x * 0.45;
    camera.position.y += lean.y * 0.22;
    camera.lookAt(look);
    camera.setViewOffset(width, height, mix(shifts[from].x, shifts[from + 1].x), mix(shifts[from].y, shifts[from + 1].y), width, height);

    const z = camera.position.z;
    // It lights up as the camera sets off, so nothing competes with the portrait.
    const lit = Math.min(Math.max((progress - 0.06) / 0.4, 0), 1);
    const grown = lit * lit * (3 - 2 * lit);
    orb.visible = halo.visible = grown > 0 && Math.abs(z - orbAt.z) < 45;
    orb.scale.setScalar(1.45 * grown);
    haloPower.value = 0.5 * grown;
    // Scenes far from the camera are not drawn.
    exam.mesh.visible = Math.abs(z - places.skillnox.target[2]) < 42;
    if (exam.mesh.visible) exam.update(time, dt);
    network.visible = Math.abs(z - places.kitaghire.target[2]) < 42;
    // The sea appears and the sun comes up only once the words have moved clear of them.
    const left = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
    const sunrise = Math.min(Math.max((progress - 6.2) / 0.7, 0), 1) * Math.min(Math.max((height * 0.5 - left) / (height * 0.25), 0), 1);
    dotUniforms.uSea.value = Math.min(Math.max((height * 0.8 - left) / (height * 0.3), 0), 1);
    rise.value = jump ? sunrise : rise.value + (sunrise - rise.value) * (1 - Math.exp(-dt * 4));
    sun.visible = rise.value > 0;
    sun.position.set(0, -8 + 9.6 * rise.value, -240);
    // At the end the lights come up together with the sea.
    const dimAt = (i: number) => (STOPS[i] === "contact" ? 0.7 + (places.contact.dim - 0.7) * dotUniforms.uSea.value : places[STOPS[i]].dim);
    shade.style.opacity = mix(dimAt(from), dimAt(from + 1)).toFixed(3);
    renderer.render(scene, camera);
  };

  const check = createSpeedCheck((average) => {
    const next = Math.min(level + 1, qualities.length - 1);
    // A steady 30 frames a second, as in battery saver, keeps a light animation.
    if (next === level || (qualities[next].still && average < 45)) return;
    if (qualities[next].still) return onLost();
    level = next;
    layout();
  });

  let frame = 0;
  let last = 0;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    check(now);
    // The dimmed world behind text needs half the frames, which saves battery.
    const quiet = Number(shade.style.opacity) > 0.7 && Math.abs(travel(window.scrollY, stops) - progress) < 0.002;
    if (now - last < Math.max(qualities[level].interval, quiet ? 30 : 0)) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    draw(dt);
  };

  const onMove = (event: PointerEvent) => pointer.set((event.clientX / width) * 2 - 1, 1 - (event.clientY / height) * 2);
  // A finger only pushes the dots while it is on the screen.
  const onEnd = (event: PointerEvent) => event.pointerType !== "mouse" && pointer.set(10, 10);
  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  window.addEventListener("pointermove", onMove, options);
  window.addEventListener("pointerup", onEnd, options);
  window.addEventListener("pointercancel", onEnd, options);
  canvas.addEventListener("webglcontextlost", onLost, { once: true, signal: listeners.signal });

  layout();
  const observer = new ResizeObserver(layout);
  observer.observe(document.body);
  observer.observe(canvas);
  frame = requestAnimationFrame(loop);

  return {
    dispose() {
      cancelAnimationFrame(frame);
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
