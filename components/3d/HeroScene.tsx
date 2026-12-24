"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { placeProduct, sampleYear } from "./drawings";
import { createSpeedCheck, qualities } from "./quality";
import { measureStages, STAGES } from "./scroll-stage";
import { isBeside, portraitPlace, shapePlaces } from "./portrait-place";

// Seeded so the dots look the same on every visit.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const vertexShader = /* glsl */ `
  attribute vec4 aSeed; // four random values per dot
  attribute vec3 aPortrait; // x, y and tone of the portrait
  attribute vec2 aProduct; // a place inside the product drawing
  attribute vec2 aYear; // a place inside the text "2027"
  uniform float uTime;
  uniform float uIntro;
  uniform float uStage; // see STAGES in scroll-stage.ts
  uniform float uScroll; // in screens
  uniform float uCount;
  uniform float uDotScale; // makes up for drawing fewer dots
  uniform vec2 uView; // scene units visible across the screen
  uniform float uPixelRatio;
  uniform float uUnit; // CSS pixels per scene unit
  uniform vec2 uPointer;
  uniform vec2 uLanes; // rows of dots in each lane, and dots along each row
  uniform float uGap; // space between neighbouring dots in the lanes, in scene units
  uniform float uGridDot; // size of evenly spaced dots, in CSS pixels
  uniform float uKeep; // share of the crowd that is drawn
  uniform float uFloor; // how far the sea is raised to rest on the footer
  varying float vHeat;
  varying float vAlpha;
  varying float vSharp;

  const float TAU = 6.28318;

  void main() {
    // 0: the portrait. It stays flat and still so the face is never distorted.
    float tone = aPortrait.z;
    vec3 portrait = vec3(aPortrait.xy, 0.0);
    float twinkle = 0.9 + 0.1 * sin(uTime * 1.1 + aSeed.x * TAU);

    // Now and then a soft light passes over it. Only brightness changes, never shape.
    float sweep = mix(-4.0, 7.0, fract(uTime * 0.125 + 0.45));
    float shine = smoothstep(0.75, 0.0, abs(aPortrait.x + aPortrait.y * 0.45 - sweep));

    // 1: one product: an app screen, its server and its database.
    // A pulse of light runs from the screen down to the data.
    vec3 product = vec3(aProduct, 0.0);
    // The bars of its chart rise and fall, as live figures would.
    float inChart = step(-0.92, aProduct.x) * step(aProduct.x, 1.8) * step(-0.12, aProduct.y) * step(aProduct.y, 1.02);
    float bar = floor((aProduct.x + 0.92) / 0.3936);
    product.y -= inChart * (aProduct.y + 0.1) * (0.2 + 0.2 * sin(uTime * 1.3 + bar * 1.7));
    float pulse = mix(2.7, -2.7, fract(uTime * 0.2));
    float productHeat = smoothstep(0.5, 0.0, abs(aProduct.y - pulse));

    // 2: heavy traffic splits into eight steady lanes. The dots march in even rows,
    // so they stay apart on small screens and crisp on large ones.
    float laneId = float(gl_VertexID);
    float lane = mod(laneId, 8.0) - 3.5;
    float laneRow = mod(floor(laneId / 8.0), uLanes.x);
    float place = floor(laneId / (8.0 * uLanes.x));
    float q = fract((place + 0.5 * mod(laneRow, 2.0)) / uLanes.y + uTime * 0.05);
    float split = smoothstep(0.08, 0.5, q);
    float rowGap = mix(0.138 / uLanes.x, uGap * 0.87, split);
    vec3 lanes = vec3(mix(-2.35, 2.2, q), lane * mix(0.138, 0.46, split) + (laneRow - (uLanes.x - 1.0) * 0.5) * rowGap, 0.0);
    float lanesHeat = smoothstep(0.62, 0.9, q);
    // Bursts of requests run along the lanes, each at its own moment.
    float burst = smoothstep(0.75, 1.0, sin(q * 14.0 - uTime * 2.6 + lane * 1.9));
    float lanesAlpha = mix(0.62, 1.0, burst) * smoothstep(0.0, 0.08, q) * smoothstep(1.0, 0.94, q) * step(place, uLanes.y - 0.5);

    // 3: people gather around one centre.
    float p = fract(aSeed.x + uTime * 0.018);
    float radius = mix(2.75, 0.13, pow(p, 0.8));
    radius += (aSeed.w - 0.5) * 0.3 * (1.0 - p);
    float arm = floor(aSeed.y * 5.0) / 5.0 * TAU;
    float angle = arm + (fract(aSeed.y * 5.0) - 0.5) * 0.82 + 2.9 / (radius + 0.35) + uTime * 0.05;
    vec3 crowd = vec3(cos(angle) * radius, -1.15 / (radius + 0.32) + 0.55, sin(angle) * radius);
    crowd.y += (aSeed.z - 0.5) * 0.16 * (1.0 - p) + sin(angle * 2.0 + uTime * 0.5) * 0.03 * radius;
    float crowdHeat = smoothstep(0.62, 0.97, p);
    float crowdAlpha = smoothstep(0.0, 0.08, p) * smoothstep(1.0, 0.985, p);
    crowdAlpha *= step(fract(aSeed.x * 97.0), uKeep);

    // 4: the graduation year.
    // A slow ripple of colour runs through it.
    vec3 year = vec3(aYear, 0.0);
    float ripple = sin(aYear.x * 1.5 - aYear.y * 0.8 - uTime * 1.4);
    year.y += ripple * 0.045;
    float yearHeat = smoothstep(0.35, 1.0, ripple);

    // 5: a few large, soft dots behind the reading sections. They stay faint and
    // out of focus so they are never mistaken for part of the text.
    float depth = aSeed.z;
    float rise = fract(aSeed.y + uScroll * mix(0.1, 0.32, depth) + uTime * 0.004);
    vec3 field = vec3((aSeed.x - 0.5) * uView.x * 1.5, (rise - 0.5) * uView.y * 1.5, mix(-3.0, 0.5, depth));
    float fieldAlpha = step(0.988, aSeed.w) * mix(0.05, 0.13, depth);
    float fieldHeat = step(0.997, aSeed.w);

    // 6: a slow sea of dots along the bottom of the last screen.
    float id = float(gl_VertexID);
    float col = mod(id, 160.0) / 159.0 - 0.5;
    float row = floor(id / 160.0) / (uCount / 160.0);
    float far = mix(1.5, -7.0, row);
    float across = col * uView.x * mix(1.0, 2.3, row);
    float swell = sin(across * 1.1 + uTime * 0.7) * 0.5 + sin(far * 1.4 + across * 0.45 - uTime * 0.55) * 0.5;
    vec3 waves = vec3(across, -uView.y * mix(0.36, 0.46, row) + swell * 0.27, far);
    float wavesHeat = smoothstep(0.5, 0.95, swell);
    float wavesAlpha = mix(1.0, 0.22, row);

    // Dots leave each shape at slightly different moments.
    float s = uStage + (aSeed.w - 0.5) * 0.5 * sin(fract(uStage) * 3.14159);
    float t1 = smoothstep(0.0, 1.0, s);
    float t2 = smoothstep(1.0, 2.0, s);
    float t3 = smoothstep(2.0, 3.0, s);
    float t4 = smoothstep(3.0, 4.0, s);
    float t5 = smoothstep(4.0, 5.0, s);
    float t6 = smoothstep(5.0, 6.0, s);
    vec3 pos = mix(mix(mix(mix(portrait, product, t1), lanes, t2), crowd, t3), year, t4);
    pos = mix(mix(pos, field, t5), waves, t6);
    // Between shapes the dots curl through the air instead of taking a straight line.
    float moving = sin(fract(uStage) * 3.14159);
    float curl = aSeed.x * TAU + moving * 2.4;
    pos.xy += vec2(cos(curl), sin(curl)) * moving * mix(0.12, 0.5, aSeed.y);
    float portraitHeat = (1.0 - uIntro) * step(0.6, aSeed.w);
    vHeat = mix(mix(mix(mix(portraitHeat, productHeat, t1), lanesHeat, t2), crowdHeat, t3), yearHeat, t4);
    vHeat = mix(mix(vHeat, fieldHeat, t5), wavesHeat, t6);
    float soft = mix(0.3, 0.85, aSeed.z);
    float shapeAlpha = mix(mix(lanesAlpha * 0.92, crowdAlpha * soft, t3), 0.9, t4);
    shapeAlpha = mix(0.75, shapeAlpha, t2);
    float alpha = mix(min(mix(0.3, 1.0, tone) * twinkle * (1.0 + shine * 0.7), 1.0), shapeAlpha, t1);
    alpha = mix(mix(alpha, fieldAlpha, t5), wavesAlpha, t6);

    pos += (vec3(aSeed.w, aSeed.z, aSeed.y) - 0.5) * (1.0 - uIntro) * 3.8;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    vec4 clip = projectionMatrix * mv;

    // Dots part around the cursor, except in the portrait and the drawing,
    // which always keep their exact shape.
    vec2 away = clip.xy / clip.w - uPointer;
    float near = smoothstep(0.26, 0.0, length(away));
    clip.xy += normalize(away + 0.0001) * near * 0.05 * t2 * clip.w;
    clip.y += uFloor * t6 * clip.w;
    gl_Position = clip;

    vAlpha = alpha * uIntro;
    float portraitSize = mix(0.011, 0.021, tone) * uUnit;
    float shapeSize = max((1.5 + aSeed.z * 1.5 + vHeat * 0.6) * (6.4 / -mv.z), 1.3);
    float gridSize = uGridDot / uDotScale;
    shapeSize = mix(mix(gridSize, shapeSize, t3), gridSize, t4 * (1.0 - t5));
    shapeSize = mix(max(0.0185 * uUnit, 1.9) / uDotScale, shapeSize, t2);
    float blur = t5 * (1.0 - t6);
    shapeSize = mix(shapeSize, mix(7.0, 20.0, depth), blur * step(0.988, aSeed.w));
    vSharp = mix(mix(0.36, 0.43, t2), 0.0, blur);
    gl_PointSize = max(mix(portraitSize, shapeSize, t1) * uDotScale, 1.0) * uPixelRatio;

    // Skip dots nobody can see.
    if (vAlpha < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision mediump float;
  uniform vec3 uBase;
  uniform vec3 uAccent;
  varying float vHeat;
  varying float vAlpha;
  varying float vSharp;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float disc = (1.0 - smoothstep(vSharp, 0.5, d));
    gl_FragColor = vec4(mix(uBase, uAccent, vHeat), disc * vAlpha);
  }
`;

/** Group tilt for each stage, as [x, y, z] rotation. */
const TILT = [
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
  [0.62, 0, -0.2],
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
];

/** Width and height of the portrait in scene units. */
const PORTRAIT_SIZE = 4.9;
const LAST_STAGE = STAGES.length - 1;

interface DotsProps {
  portrait: Uint16Array;
  reduced: boolean;
  startLevel: number;
}

function Dots({ portrait, reduced, startLevel }: DotsProps) {
  const [level, setLevel] = useState(startLevel);
  const quality = qualities[level];
  const still = reduced || Boolean(quality.still);
  const geometry = useRef<THREE.BufferGeometry>(null);
  const stageAt = useRef<(scroll: number) => number>(() => 0);
  const footerTop = useRef(0);
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const pointer = useRef(new THREE.Vector2(10, 10));
  const lean = useRef(new THREE.Vector2());
  const { viewport, size, gl, advance, setDpr } = useThree();
  const beside = isBeside(size.width, size.height);

  const { positions, seeds, places, products } = useMemo(() => {
    const count = portrait.length / 3;
    const random = mulberry32(5000);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = random();
    const places = new Float32Array(count * 3);
    for (let i = 0; i < places.length; i += 3) {
      places[i] = (portrait[i] / 65535 - 0.5) * PORTRAIT_SIZE;
      places[i + 1] = (0.5 - portrait[i + 1] / 65535) * PORTRAIT_SIZE;
      places[i + 2] = portrait[i + 2] / 65535;
    }
    return { positions: new Float32Array(count * 3), seeds, places, products: placeProduct(count) };
  }, [portrait]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uStage: { value: 0 },
      uScroll: { value: 0 },
      uCount: { value: 1 },
      uDotScale: { value: 1 },
      uView: { value: new THREE.Vector2(9, 6) },
      uPixelRatio: { value: 1 },
      uUnit: { value: 150 },
      uFloor: { value: 0 },
      uLanes: { value: new THREE.Vector2(3, 90) },
      uGap: { value: 0.04 },
      uGridDot: { value: 2 },
      uKeep: { value: 1 },
      uPointer: { value: new THREE.Vector2(10, 10) },
      uBase: { value: new THREE.Color("#efe9dd").convertLinearToSRGB() },
      uAccent: { value: new THREE.Color("#ff6a3d").convertLinearToSRGB() },
    }),
    []
  );

  useEffect(() => {
    if (still) return;
    const onMove = (e: PointerEvent) =>
      pointer.current.set((e.clientX / size.width) * 2 - 1, 1 - (e.clientY / size.height) * 2);
    // A finger only pushes the dots while it is on the screen.
    const onEnd = (e: PointerEvent) => e.pointerType !== "mouse" && pointer.current.set(10, 10);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onEnd, { passive: true });
    window.addEventListener("pointercancel", onEnd, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };
  }, [size, still]);

  useEffect(() => {
    const measure = () => {
      stageAt.current = measureStages(size.height);
      const footer = document.querySelector("[data-footer]");
      footerTop.current = footer ? footer.getBoundingClientRect().top + window.scrollY : document.documentElement.scrollHeight;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [size]);

  useEffect(() => {
    const count = Math.floor((portrait.length / 3) * quality.dots);
    geometry.current?.setDrawRange(0, count);
    const u = material.current?.uniforms;
    if (u) {
      u.uCount.value = count;
      u.uDotScale.value = quality.dots < 1 ? 1.35 : 1;
    }
    // Phones have few pixels to fill, so they can afford a sharper picture.
    const sharpness = quality.dpr * (window.innerWidth < 768 ? 4 / 3 : 1);
    setDpr(Math.min(window.devicePixelRatio, sharpness));
    document.documentElement.dataset.quality = String(level);
  }, [level, portrait, quality, setDpr]);

  useEffect(() => {
    // Without motion, a frame is drawn only when the page moves.
    if (still) {
      let queued = 0;
      const draw = () => {
        cancelAnimationFrame(queued);
        queued = requestAnimationFrame((now) => advance(now / 1000));
      };
      draw();
      window.addEventListener("scroll", draw, { passive: true });
      return () => {
        cancelAnimationFrame(queued);
        window.removeEventListener("scroll", draw);
      };
    }

    const check = createSpeedCheck((average) =>
      setLevel((value) => {
        const next = Math.min(value + 1, qualities.length - 1);
        // A steady 30 frames a second, as in battery saver, keeps a light animation.
        return qualities[next].still && average < 45 ? value : next;
      })
    );
    let frame = 0;
    let drawn = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      check(now);
      // The quiet field behind the text needs half the frames, which saves battery.
      const stage = material.current?.uniforms.uStage.value ?? 0;
      const quiet = Math.abs(stage - 5) < 0.001 && Math.abs(stageAt.current(window.scrollY) - 5) < 0.001;
      if (now - drawn < Math.max(quality.interval, quiet ? 30 : 0)) return;
      drawn = now;
      advance(now / 1000);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [advance, quality, size, still]);

  // Scale and position for every stage. The portrait is measured from the hero text.
  // Story shapes go beside the text, or right below it on narrow screens.
  const stops = useMemo(() => {
    const unit = size.height / viewport.height;
    const { side, x, y } = portraitPlace(size.width, size.height);
    const hero = { scale: side / unit / PORTRAIT_SIZE, x: (x - size.width / 2) / unit, y: (size.height / 2 - y) / unit };
    const shapes = shapePlaces(size.width).map((place, i) => {
      // The crowd turns, so it needs more room than the drawings to stay clear of the edge.
      const crowd = i === 2;
      return beside
        ? {
            scale: (size.width >= 1024 ? Math.min(viewport.width / 11.3, 0.95) : 0.78) * (crowd ? 0.86 : 1),
            x: viewport.width * (crowd ? 0.215 : 0.243),
            y: 0.2,
          }
        : { scale: place.zoom / unit, x: 0, y: (size.height / 2 - place.y) / unit };
    });
    const screen = { scale: 1, x: 0, y: 0 };
    return [hero, ...shapes, screen, screen];
  }, [size, viewport.width, viewport.height, beside]);

  // Evenly spaced shapes keep the same gap on screen at any size, so dots never clump.
  const spacing = beside ? 4.4 : 4;
  const pixelsPerUnit = (stage: number) => Math.max((size.height / viewport.height) * stops[stage].scale, 20);
  const yearGap = spacing / pixelsPerUnit(4);
  const years = useMemo(() => {
    const family = getComputedStyle(document.querySelector("h1") ?? document.body).fontFamily;
    return sampleYear(portrait.length / 3, family, yearGap);
  }, [portrait, yearGap]);

  useEffect(() => {
    const u = material.current?.uniforms;
    if (!u) return;
    const gap = spacing / pixelsPerUnit(2);
    // At most 5,000 dots, one for each virtual user in the load test.
    const rows = beside ? 5 : 3;
    u.uLanes.value.set(rows, Math.min(Math.floor(4.55 / gap), Math.floor(5000 / 8 / rows)));
    u.uGap.value = gap;
    u.uGridDot.value = spacing * 0.6;
    u.uKeep.value = beside ? 1 : 0.5;
  });

  useFrame((_, delta) => {
    const u = material.current?.uniforms;
    if (!u || !group.current) return;
    const dt = Math.min(delta, 0.05);
    const target = stageAt.current(window.scrollY);
    u.uScroll.value = window.scrollY / size.height;
    u.uView.value.set(viewport.width, viewport.height);
    u.uPixelRatio.value = gl.getPixelRatio();
    // The sea rests on the footer, wherever the browser's bars put the end of the screen.
    const floor = (footerTop.current - window.scrollY) / size.height;
    u.uFloor.value = 2 * (1 - Math.min(floor, 2)) - 0.08;

    if (still) {
      u.uIntro.value = 1;
      u.uTime.value = 12;
      u.uStage.value = Math.round(target);
    } else {
      u.uTime.value += dt;
      u.uIntro.value += (1 - u.uIntro.value) * (1 - Math.exp(-dt * 2.2));
      u.uStage.value += (target - u.uStage.value) * (1 - Math.exp(-dt * 9));
      u.uPointer.value.lerp(pointer.current, 1 - Math.exp(-dt * 7));
    }

    const stage = u.uStage.value;
    const from = Math.min(Math.floor(stage), LAST_STAGE - 1);
    const [x, y, z] = TILT[from].map((value, axis) => value + (TILT[from + 1][axis] - value) * (stage - from));
    // The whole shape turns slightly towards the cursor, like a card held in the hand.
    const near = Math.abs(pointer.current.x) <= 1 && stage < 4.5;
    lean.current.x += ((near ? pointer.current.x : 0) - lean.current.x) * (1 - Math.exp(-dt * 3));
    lean.current.y += ((near ? pointer.current.y : 0) - lean.current.y) * (1 - Math.exp(-dt * 3));
    group.current.rotation.set(x - lean.current.y * 0.08, y + lean.current.x * 0.16, z);

    const { lerp } = THREE.MathUtils;
    const [a, b] = [stops[from], stops[from + 1]];
    const zoom = lerp(a.scale, b.scale, stage - from);
    group.current.scale.setScalar(zoom);
    group.current.position.set(lerp(a.x, b.x, stage - from), lerp(a.y, b.y, stage - from), 0);
    u.uUnit.value = (size.height / viewport.height) * zoom;
  });

  return (
    <group ref={group}>
      <points frustumCulled={false}>
        <bufferGeometry ref={geometry}>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-aSeed" args={[seeds, 4]} />
          <bufferAttribute attach="attributes-aPortrait" args={[places, 3]} />
          <bufferAttribute attach="attributes-aProduct" args={[products, 2]} />
          <bufferAttribute attach="attributes-aYear" args={[years, 2]} />
        </bufferGeometry>
        <shaderMaterial
          ref={material}
          uniforms={uniforms}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          transparent
          depthWrite={false}
          depthTest={false}
        />
      </points>
    </group>
  );
}

interface HeroSceneProps {
  portrait: Uint16Array;
  startLevel: number;
  onLost: () => void;
}

export default function HeroScene({ portrait, startLevel, onLost }: HeroSceneProps) {
  const reduced = useReducedMotion();

  return (
    <Canvas
      frameloop="never"
      dpr={1}
      flat
      camera={{ position: [0, 0, 7], fov: 45 }}
      gl={{ antialias: false, alpha: true, depth: false, stencil: false, powerPreference: "default" }}
      style={{ pointerEvents: "none" }}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onLost, { once: true })}
    >
      <Dots portrait={portrait} reduced={reduced} startLevel={startLevel} />
    </Canvas>
  );
}
