"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** One particle per virtual user in the Skillnox load test. */
const USER_COUNT = 5000;

// Seeded so the swarm looks the same on every visit.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const vertexShader = /* glsl */ `
  attribute vec4 aSeed; // four random values per user
  attribute float aIndex;
  uniform float uTime;
  uniform float uIntro;
  uniform float uStage; // 0 crowd, 1 server workers, 2 cache layers, 3 finished
  uniform float uPixelRatio;
  uniform vec2 uPointer;
  varying float vHeat;
  varying float vAlpha;

  const float TAU = 6.28318;

  void main() {
    // Stage 0: the crowd spirals from the rim into one core, then starts again.
    float p = fract(aSeed.x + uTime * 0.018);
    float radius = mix(2.75, 0.13, pow(p, 0.8));
    radius += (aSeed.w - 0.5) * 0.3 * (1.0 - p);
    float arm = floor(aSeed.y * 5.0) / 5.0 * TAU;
    float angle = arm + (fract(aSeed.y * 5.0) - 0.5) * 0.82 + 2.9 / (radius + 0.35) + uTime * 0.05;
    vec3 crowd = vec3(cos(angle) * radius, -1.15 / (radius + 0.32) + 0.55, sin(angle) * radius);
    crowd.y += (aSeed.z - 0.5) * 0.16 * (1.0 - p) + sin(angle * 2.0 + uTime * 0.5) * 0.03 * radius;
    float crowdHeat = smoothstep(0.62, 0.97, p);
    float crowdAlpha = smoothstep(0.0, 0.08, p) * smoothstep(1.0, 0.985, p);

    // Stage 1: one stream splits into eight worker lanes.
    float q = fract(aSeed.x + uTime * 0.05);
    float lane = floor(aSeed.y * 8.0) - 3.5;
    float split = smoothstep(0.08, 0.5, q);
    vec3 lanes = vec3(
      mix(-2.35, 2.2, q),
      lane * 0.46 * split + (aSeed.w - 0.5) * mix(0.42, 0.13, split),
      (aSeed.z - 0.5) * mix(0.5, 0.15, split)
    );
    float lanesHeat = smoothstep(0.62, 0.9, q);
    float lanesAlpha = smoothstep(0.0, 0.08, q) * smoothstep(1.0, 0.94, q);

    // Stage 2: three stacked cache layers, checked from the top down.
    float layer = floor(aSeed.y * 3.0);
    float spin = aSeed.w * TAU + uTime * (0.16 - layer * 0.05);
    float disc = sqrt(aSeed.x) * 1.95;
    vec3 layers = vec3(cos(spin) * disc, (1.0 - layer) * 1.3 + (aSeed.z - 0.5) * 0.05, sin(spin) * disc);
    float layersHeat = smoothstep(0.45, 0.95, sin(uTime * 1.3 - layer * 1.5));

    // Stage 3: all 5,000 accounted for, in a grid of 100 by 50.
    float col = mod(aIndex, 100.0);
    float row = floor(aIndex / 100.0);
    vec3 grid = vec3((col - 49.5) * 0.043, (24.5 - row) * 0.043, 0.0);
    float gridHeat = step(aIndex / 5000.0, clamp((uStage - 2.3) / 0.65, 0.0, 1.0) * 1.001);

    // Users leave each shape at slightly different moments.
    float s = uStage + (aSeed.w - 0.5) * 0.5 * sin(fract(uStage) * 3.14159);
    float toLanes = smoothstep(0.0, 1.0, s);
    float toLayers = smoothstep(1.0, 2.0, s);
    float toGrid = smoothstep(2.0, 3.0, s);
    vec3 pos = mix(mix(mix(crowd, lanes, toLanes), layers, toLayers), grid, toGrid);
    vHeat = mix(mix(mix(crowdHeat, lanesHeat, toLanes), layersHeat, toLayers), gridHeat, toGrid);
    float alpha = mix(mix(mix(crowdAlpha, lanesAlpha, toLanes), 1.0, toLayers), 1.0, toGrid);

    pos += (vec3(aSeed.w, aSeed.z, aSeed.y) - 0.5) * (1.0 - uIntro) * 3.8;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    vec4 clip = projectionMatrix * mv;

    // Dots part slightly around the cursor.
    vec2 away = clip.xy / clip.w - uPointer;
    clip.xy += normalize(away + 0.0001) * smoothstep(0.32, 0.0, length(away)) * 0.07 * clip.w;
    gl_Position = clip;

    vAlpha = alpha * uIntro * mix(mix(0.34, 1.0, aSeed.z), 0.95, toGrid);
    float size = mix(1.7 + aSeed.z * 1.7 + vHeat * 0.7, 2.3, toGrid);
    gl_PointSize = max(size * (6.4 / -mv.z), 1.6) * uPixelRatio;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uCrowd;
  uniform vec3 uServed;
  varying float vHeat;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float disc = smoothstep(0.5, 0.36, d);
    if (disc < 0.01) discard;
    gl_FragColor = vec4(mix(uCrowd, uServed, vHeat), disc * vAlpha);
  }
`;

/** Group tilt for each stage, as [x, y, z] rotation. */
const TILT = [
  [0.62, 0, -0.2],
  [0.08, -0.3, 0],
  [0.24, 0, -0.05],
  [0, 0, 0],
];

/** The hero fills the first screen, then each story step fills one more. */
function readStage(screenHeight: number) {
  const raw = Math.min(Math.max(window.scrollY / screenHeight - 1, 0), 3);
  const base = Math.min(Math.floor(raw), 2);
  // Hold each shape while its text is centred, and move between them.
  return base + THREE.MathUtils.smoothstep(raw - base, 0.2, 0.85);
}

function Swarm({ still }: { still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const pointer = useRef(new THREE.Vector2(10, 10));
  const { viewport, size, gl, invalidate } = useThree();
  const wide = size.width >= 1024;

  const { positions, seeds, indices } = useMemo(() => {
    const random = mulberry32(5000);
    const seeds = new Float32Array(USER_COUNT * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = random();
    const indices = Float32Array.from({ length: USER_COUNT }, (_, i) => i);
    return { positions: new Float32Array(USER_COUNT * 3), seeds, indices };
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uStage: { value: 0 },
      uPixelRatio: { value: 1 },
      uPointer: { value: new THREE.Vector2(10, 10) },
      uCrowd: { value: new THREE.Color("#efe9dd").convertLinearToSRGB() },
      uServed: { value: new THREE.Color("#ff6a3d").convertLinearToSRGB() },
    }),
    []
  );

  useEffect(() => {
    if (still || !window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      const box = gl.domElement.getBoundingClientRect();
      pointer.current.set(
        ((e.clientX - box.left) / box.width) * 2 - 1,
        1 - ((e.clientY - box.top) / box.height) * 2
      );
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [gl, still]);

  useEffect(() => {
    invalidate();
    if (!still) return;
    // With reduced motion nothing drifts; the shape only changes per step.
    const onScroll = () => invalidate();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [still, size, invalidate]);

  // Beside the text on wide screens, below it on narrow ones.
  const scale = wide ? Math.min(viewport.width / 9.4, 1.15) : Math.min(viewport.width / 6.3, 0.62);
  const position: [number, number, number] = wide
    ? [viewport.width * 0.27, 0.2, 0]
    : [0, -viewport.height * 0.25, 0];

  useFrame((_, delta) => {
    const u = material.current?.uniforms;
    if (!u || !group.current) return;
    const dt = Math.min(delta, 0.05);
    const target = readStage(size.height);
    u.uPixelRatio.value = gl.getPixelRatio();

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
    const from = Math.min(Math.floor(stage), 2);
    const [x, y, z] = TILT[from].map((value, axis) => value + (TILT[from + 1][axis] - value) * (stage - from));
    group.current.rotation.set(x, y, z);

    // The later shapes are wider, so pull them in from the screen edge.
    const later = Math.min(stage, 1);
    group.current.scale.setScalar(scale * (wide ? 1 - 0.17 * later : 1));
    group.current.position.set(position[0] * (1 - 0.1 * later), position[1], 0);
  });

  return (
    <group ref={group}>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-aSeed" args={[seeds, 4]} />
          <bufferAttribute attach="attributes-aIndex" args={[indices, 1]} />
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

export default function HeroScene() {
  const container = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const still = useReducedMotion();

  useEffect(() => {
    if (!container.current) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} className="absolute inset-0">
      <Canvas
        frameloop={still ? "demand" : inView ? "always" : "never"}
        dpr={[1, 1.5]}
        flat
        camera={{ position: [0, 0, 7], fov: 45 }}
        gl={{ antialias: false, alpha: true, powerPreference: "default" }}
        style={{ pointerEvents: "none" }}
      >
        <Swarm still={still} />
      </Canvas>
    </div>
  );
}
