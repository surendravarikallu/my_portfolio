import { BoxGeometry, Euler, InstancedBufferAttribute, InstancedMesh, type IUniform, Matrix4, Quaternion, ShaderMaterial, Vector2, Vector3 } from "three";
import { FLOOR, places } from "./places";
import { propFragment, propVertex } from "./shaders";

/** Solid things in the project scenes. The number tells the shader what it is painting. */
const KIND = { desk: 0, screen: 1, block: 2, tower: 3, bridge: 4, gate: 5, beam: 6 };

export const DESKS = { columns: 5, rows: 4, across: 1.75, deep: 1.55 };
export const BLOCKS = 5;
/** Company towers around the students: angle in radians, distance and height. */
export const TOWERS = [
  [0.16, 3.9, 2.6],
  [0.86, 3.5, 3.9],
  [1.57, 3.3, 3.1],
  [2.28, 3.5, 4.6],
  [2.98, 3.9, 2.9],
] as const;

export const towerAt = ([angle, distance]: readonly [number, number, number]) =>
  new Vector3(Math.cos(angle) * distance, 0, -Math.sin(angle) * distance * 0.75);

interface Box {
  kind: number;
  at: Vector3;
  size: Vector3;
  turn?: number;
  roll?: number;
}

function build(boxes: Box[], uniforms: Record<string, IUniform>, defines: Record<string, unknown>) {
  const mesh = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new ShaderMaterial({ uniforms, defines, vertexShader: propVertex, fragmentShader: propFragment }),
    boxes.length
  );
  const kinds = new Float32Array(boxes.length * 2);
  boxes.forEach(({ kind, at, size, turn = 0, roll = 0 }, i) => {
    mesh.setMatrixAt(i, new Matrix4().compose(at, new Quaternion().setFromEuler(new Euler(0, turn, roll)), size));
    kinds[i * 2] = kind;
    kinds[i * 2 + 1] = (Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
  });
  mesh.geometry.setAttribute("aKind", new InstancedBufferAttribute(kinds, 2));
  mesh.frustumCulled = false;
  return mesh;
}

type Shared = Record<string, IUniform>;

/** Skillnox: an exam hall that logs in all at once, and a ranking that reorders itself. Every value is made up. */
export function examHall(shared: Shared, defines: Record<string, unknown>) {
  const [x, , z] = places.skillnox.target;
  const boxes: Box[] = [];
  for (let row = 0; row < DESKS.rows; row++) {
    for (let column = 0; column < DESKS.columns; column++) {
      const at = new Vector3(x + (column - 2) * DESKS.across, FLOOR, z + row * DESKS.deep);
      boxes.push({ kind: KIND.desk, at: at.clone().setY(FLOOR + 0.62), size: new Vector3(1.15, 0.05, 0.6) });
      for (const side of [-0.5, 0.5]) boxes.push({ kind: KIND.desk, at: new Vector3(at.x + side, FLOOR + 0.3, at.z), size: new Vector3(0.05, 0.6, 0.5) });
      boxes.push({ kind: KIND.screen, at: new Vector3(at.x, FLOOR + 0.95, at.z - 0.1), size: new Vector3(0.78, 0.48, 0.04) });
    }
  }
  const first = boxes.length;
  for (let i = 0; i < BLOCKS; i++) boxes.push({ kind: KIND.block, at: new Vector3(x, FLOOR, z - 2.6), size: new Vector3(1, 1, 1) });
  const mesh = build(boxes, shared, defines);

  // Position and height of each block, shared with the dots that land on them.
  const blocks = Array.from({ length: BLOCKS }, (_, i) => new Vector2((i - 2) * 1.6, 1));
  const matrix = new Matrix4();
  let clock = 0;
  const update = (dt: number, act: number, pace: number) => {
    clock += dt * pace;
    const time = clock;
    const scores = blocks.map((_, i) => 2.5 + Math.sin(time * (0.23 + i * 0.05) + i * 2.1) * 1.15 + Math.sin(time * 0.11 + i * 4.4) * 0.6);
    blocks.forEach((block, i) => {
      const place = scores.filter((score) => score > scores[i]).length;
      const ease = 1 - Math.exp(-dt * 3);
      block.x += ((place - 2) * 1.6 - block.x) * ease;
      block.y += (Math.max(scores[i], 0.5) * (0.12 + 0.88 * Math.min(act * 1.4, 1)) - block.y) * ease;
      // A block that changes place steps round the others instead of passing through them.
      const aside = Math.sin(Math.min(Math.abs(block.x - (place - 2) * 1.6) / 1.6, 1) * Math.PI) * (i % 2 ? 0.9 : -0.9);
      matrix.makeScale(1.15, block.y, 0.8).setPosition(x + block.x, FLOOR + block.y / 2, z - 2.6 + aside);
      mesh.setMatrixAt(first + i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return { mesh, blocks, update };
}

/** KITAghire: bridges from the students in the middle to the companies around them. */
export function portal(shared: Shared, defines: Record<string, unknown>) {
  const [x, , z] = places.kitaghire.target;
  const boxes: Box[] = [];
  for (const tower of TOWERS) {
    const spot = towerAt(tower);
    const height = tower[2];
    boxes.push({ kind: KIND.tower, at: new Vector3(x + spot.x, FLOOR + height / 2, z + spot.z), size: new Vector3(1.1, height, 1.1) });
    const length = Math.hypot(spot.x, spot.z) - 1.1;
    const middle = spot.clone().multiplyScalar(0.5);
    boxes.push({
      kind: KIND.bridge,
      at: new Vector3(x + middle.x, FLOOR + 0.5, z + middle.z),
      size: new Vector3(length, 0.05, 0.42),
      turn: Math.atan2(-spot.z, spot.x),
    });
  }
  return build(boxes, shared, defines);
}

/** Gates of light that the camera flies through behind the smaller projects. Each is turned a little further. */
export function gates(shared: Shared, defines: Record<string, unknown>, from: number, to: number) {
  const boxes: Box[] = [];
  const [wide, tall] = [7.4, 4.8];
  let i = 0;
  for (let z = from; z > to; z -= 3.6, i++) {
    const roll = i * 0.12;
    const place = (x: number, y: number) =>
      new Vector3(x * Math.cos(roll) - y * Math.sin(roll), 0.5 + x * Math.sin(roll) + y * Math.cos(roll), z);
    for (const side of [-1, 1]) {
      boxes.push({ kind: KIND.gate, at: place((side * wide) / 2, 0), size: new Vector3(0.05, tall, 0.05), roll });
      boxes.push({ kind: KIND.gate, at: place(0, (side * tall) / 2), size: new Vector3(wide, 0.05, 0.05), roll });
    }
  }
  return build(boxes, shared, defines);
}

/** Beams along the timeline. They light up one after the other as the camera walks past. */
export function beams(shared: Shared, defines: Record<string, unknown>, from: number, to: number) {
  const boxes: Box[] = [];
  let side = 1;
  for (let z = from; z > to; z -= 4.2, side = -side) {
    boxes.push({ kind: KIND.beam, at: new Vector3(side * 4.4, FLOOR + 5, z), size: new Vector3(0.09, 10, 0.09) });
  }
  return build(boxes, shared, defines);
}
