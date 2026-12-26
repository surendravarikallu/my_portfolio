/** Shared by everything solid in the hall. Lights are simple enough to add up in one go, even on phones. */
const hall = /* glsl */ `
  uniform vec3 uFog;
  uniform float uTime;
  uniform vec3 uLamps[LAMPS];
  uniform vec3 uLights[LAMPS];
  uniform float uWake; // how far down the hall the lights have come on
  uniform vec3 uSolid; // how much of each project's objects has appeared
  uniform vec3 uAct; // how far each of the three project scenes has played, driven by scrolling

  // Where the line of light runs along the floor.
  float lineAt(float z) {
    return sin(z * 0.1047 + 1.9) * 2.1 + sin(z * 0.043) * 0.9;
  }

  vec3 lit(vec3 p, vec3 n) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < LAMPS; i++) {
      vec3 to = uLamps[i] - p;
      float d2 = dot(to, to);
      sum += uLights[i] * (dot(n, to) * inversesqrt(d2) * 0.5 + 0.5) * 9.0 / (9.0 + d2);
    }
    return sum;
  }

  // The colour of the nearest lights, at full strength.
  vec3 zone(float z) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < LAMPS; i++) {
      float d = (uLamps[i].z - z) / 11.0;
      sum += uLights[i] * exp(-d * d);
    }
    return sum;
  }

  // A little grain, so dark gradients do not show bands.
  float grain(vec2 p) {
    return (fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 128.0;
  }

  vec3 fogged(vec3 color, float d) {
    return mix(uFog, color, exp(-d * d * 0.00085));
  }
`;

export const wallVertex = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vLocal;
  void main() {
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vPos = world.xyz;
    vNormal = normal;
    vLocal = position;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const wallFragment = /* glsl */ `
  ${hall}
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vLocal;
  void main() {
    vec3 color = vec3(0.016, 0.016, 0.014) + lit(vPos, vNormal) * 0.34;
    // Light from the line on the floor climbs the lower part of each pillar.
    color += vec3(1.0, 0.36, 0.16) * exp(-(vPos.y - FLOOR) * 0.75) * 0.09;
    // A thin strip of light runs up the side that faces the path.
    float faces = step(0.5, -vNormal.x * sign(vPos.x)) * step(abs(vPos.x), 10.0);
    // None beside the portrait, where they would run behind the text.
    faces *= step(vPos.z, -12.0);
    float strip = smoothstep(0.035, 0.012, abs(vLocal.z)) * faces;
    // The lights come on one after the other when the site opens.
    float since = uWake + vPos.z - cameraPosition.z;
    strip *= smoothstep(0.0, 9.0, since);
    color = mix(color, zone(vPos.z) * 0.85 + 0.04, strip * 0.9);
    gl_FragColor = vec4(fogged(color, distance(vPos, cameraPosition)) + grain(gl_FragCoord.xy), 1.0);
  }
`;

export const floorVertex = /* glsl */ `
  uniform mat4 textureMatrix;
  varying vec4 vMirror;
  varying vec3 vPos;
  void main() {
    vMirror = textureMatrix * vec4(position, 1.0);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPos = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const floorFragment = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec3 color;
  uniform float uMirror;
  uniform vec4 uTouch; // place on the floor, seconds since the last tap, and strength of the cursor's light
  uniform vec3 uTint;
  ${hall}
  varying vec4 vMirror;
  varying vec3 vPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    vec3 away = vPos - cameraPosition;
    float d = length(away);
    vec3 ray = away / d;
    vec3 base = vec3(0.014) + lit(vPos, vec3(0.0, 1.0, 0.0)) * 0.16;

    // Wet patches reflect more than dry ones.
    float wet = noise(vPos.xz * 0.55) * 0.6 + noise(vPos.xz * 2.1) * 0.4;
    float shine = mix(0.24, 0.92, pow(1.0 - abs(ray.y), 3.0)) * mix(0.45, 1.0, smoothstep(0.25, 0.7, wet));
    vec2 ripple = (vec2(noise(vPos.xz * 3.0), noise(vPos.xz * 3.0 + 9.7)) - 0.5);
    vec3 seen = vec3(0.0);
    if (uMirror > 0.5) {
      vec2 uv = vMirror.xy / vMirror.w;
      // Blurred up and down, the way a wet floor smears light.
      for (int i = 0; i < 5; i++) {
        float k = float(i) - 2.0;
        seen += texture2D(tDiffuse, uv + ripple * 0.014 + vec2(0.0, k * 0.0045)).rgb;
      }
      seen *= 0.2;
    } else {
      // Without a mirror, each light still leaves a soft reflection.
      vec3 r = reflect(ray, normalize(vec3(ripple.x * 0.1, 1.0, ripple.y * 0.1)));
      for (int i = 0; i < LAMPS; i++) {
        vec3 to = uLamps[i] - vPos;
        float along = max(dot(to, r), 0.0);
        vec3 miss = to - r * along;
        miss.y *= 0.45;
        seen += uLights[i] * exp(-dot(miss, miss) * 0.28) * 0.42 * exp(-d * 0.02);
      }
      seen += uFog;
    }
    vec3 result = base + seen * shine;

    // Seams between the slabs.
    vec2 slab = abs(fract(vPos.xz / 3.2) - 0.5) * 3.2;
    vec2 width = fwidth(vPos.xz) + 0.012;
    float seam = max(smoothstep(width.x, 0.0, 1.6 - slab.x), smoothstep(width.y, 0.0, 1.6 - slab.y));
    result *= 1.0 - seam * 0.45 * exp(-d * 0.06);

    // The line of light, with pulses running ahead along it.
    float slope = (lineAt(vPos.z + 0.1) - lineAt(vPos.z - 0.1)) / 0.2;
    float off = abs(vPos.x - lineAt(vPos.z)) / sqrt(1.0 + slope * slope);
    float edge = fwidth(off);
    float core = smoothstep(0.035 + edge, 0.02, off);
    float pulse = pow(0.5 + 0.5 * sin(vPos.z * 0.42 + uTime * 1.9), 12.0);
    vec3 orange = vec3(1.0, 0.36, 0.16);
    result += orange * (exp(-off * 2.1) * (0.13 + pulse * 0.16) + exp(-off * 11.0) * 0.4);
    result = mix(result, mix(orange, vec3(1.0, 0.86, 0.74), 0.35 + pulse * 0.6), core);

    // The cursor carries a pool of light, and a tap sends a ring across the wet floor.
    float reach = distance(vPos.xz, uTouch.xy);
    result += uTint * exp(-reach * reach * 0.55) * uTouch.w * (0.1 + wet * 0.14);
    float front = reach - uTouch.z * 7.0;
    result += uTint * (exp(-front * front * 5.0) + exp(-(front + 1.0) * (front + 1.0) * 9.0) * 0.4) * exp(-uTouch.z * 1.5) * 0.75;

    gl_FragColor = vec4(fogged(result, d) + grain(gl_FragCoord.xy), 1.0);
  }
`;

/** Objects appear out of the dots, speck by speck, with a bright edge. Returns the brightness of that edge. */
const appear = /* glsl */ `
  float appear(vec3 at, float solid) {
    float speck = fract(sin(dot(floor(at * 22.0), vec3(12.99, 78.23, 37.72))) * 43758.5453);
    if (speck >= solid) discard;
    return smoothstep(0.16, 0.0, solid - speck) * step(solid, 0.999);
  }
`;

/** Desks, screens, ranking blocks, towers and bridges. See props.ts. */
export const propVertex = /* glsl */ `
  attribute vec2 aKind;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vLocal;
  varying vec3 vSize;
  varying vec2 vKind;
  void main() {
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vPos = world.xyz;
    vNormal = normalize(mat3(instanceMatrix) * normal);
    vLocal = position;
    vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vKind = vec2(aKind.x, abs(aKind.y));
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const propFragment = /* glsl */ `
  ${hall}
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vLocal;
  varying vec3 vSize;
  varying vec2 vKind;
  uniform vec4 uTale;
  uniform vec4 uClock;
  uniform vec2 uRanks[5]; // place and height of each ranking block
  ${appear}

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
  }

  void main() {
    float born = appear(vPos, vKind.x < 2.5 ? uSolid.y : vKind.x < 4.5 ? uSolid.z : 1.0);
    vec3 n = normalize(vNormal);
    vec3 light = zone(vPos.z);
    vec3 color = vec3(0.03, 0.032, 0.03) + lit(vPos, n) * 0.2;
    float up = step(0.9, n.y);
    vec2 face = abs(n.x) > abs(n.z) ? vec2(vLocal.z * vSize.z, vLocal.y * vSize.y) : vec2(vLocal.x * vSize.x, vLocal.y * vSize.y);

    if (vKind.x > 0.5 && vKind.x < 1.5) {
      // Screens switch on row by row, from the front, as the section is scrolled.
      float t = fract(uTime / 14.0);
      float row = (EXAM_Z + 4.65 - vPos.z) / 1.55;
      float turn = row * 0.17 + vKind.y * 0.12;
      float on = smoothstep(turn, turn + 0.05, uAct.y);
      // In the case study they all come on together, just as the room arrives.
      float beat = fract(uClock.x / 6.0);
      on = mix(on, smoothstep(0.42, 0.47, beat) * (1.0 - smoothstep(0.94, 1.0, beat)), uTale.x);
      float front = step(0.9, n.z);
      vec2 uv = vLocal.xy + 0.5;
      float line = floor(uv.y * 7.0);
      float written = hash(vec2(line, floor(vKind.y * 90.0))) * 0.6 + 0.2;
      float ink = step(0.12, uv.x) * step(uv.x, 0.12 + written * smoothstep(0.0, 0.6, t * 2.2 - (6.0 - line) * 0.1)) * step(0.35, fract(uv.y * 7.0)) * step(0.5, line) * step(line, 5.5);
      // Every screen agrees: each shows the ranking as it stands, and flashes as the change reaches it.
      float bars = 0.0;
      for (int i = 0; i < 5; i++) {
        float place = (uRanks[i].x / 1.6 + 2.5) / 5.0;
        bars = max(bars, step(abs(uv.x - place), 0.075) * step(uv.y, 0.1 + uRanks[i].y * 0.19));
      }
      ink = mix(ink, bars * step(0.1, uv.y), step(0.5, uTale.z));
      float spread = distance(vPos.xz, vec2(EXAM_X, EXAM_Z - 2.3)) - fract(uClock.z / 3.6) * 9.0;
      color = mix(color, light * (0.24 + ink * 0.62 + exp(-spread * spread * 2.5) * 0.5 * uTale.z) + 0.02, front * on);
    } else if (vKind.x > 1.5 && vKind.x < 2.5) {
      // Ranking blocks: brighter with height, with a lit cap.
      float height = vLocal.y + 0.5;
      float rim = smoothstep(0.05, 0.0, min(vSize.x * 0.5 - abs(vLocal.x * vSize.x), vSize.z * 0.5 - abs(vLocal.z * vSize.z)));
      float edge = smoothstep(0.045, 0.0, vSize.y * (0.5 - vLocal.y));
      color += light * (height * height * 0.3 * smoothstep(0.4, 4.0, vSize.y) + edge * 0.45);
      color = mix(color, light * (0.62 + rim * 0.4), up);
    } else if (vKind.x > 2.5 && vKind.x < 3.5) {
      // Offices with some of the windows lit.
      vec2 cell = vec2(face.x / 0.22, (face.y + vSize.y * 0.5) / 0.26);
      vec2 id = floor(cell);
      vec2 in1 = fract(cell);
      float pane = step(0.22, in1.x) * step(in1.x, 0.78) * step(0.25, in1.y) * step(in1.y, 0.75);
      float lamp = hash(id + vKind.y * 37.0 + n.xz * 5.0);
      float glow = step(0.5, lamp) * (0.45 + 0.55 * sin(uTime * 0.5 + lamp * 60.0) * 0.5 + 0.2);
      // The offices light up from the ground as students reach them.
      glow *= smoothstep(vLocal.y + 0.35, vLocal.y + 0.5, uAct.z * 1.9 - 0.4);
      color += light * pane * glow * 0.75 * (1.0 - up);
      color += light * smoothstep(0.05, 0.0, vSize.y * (0.5 - vLocal.y)) * 0.7;
    } else if (vKind.x > 4.5 && vKind.x < 5.5) {
      // Gates of light. A pulse runs ahead through them.
      float beat = pow(0.5 + 0.5 * sin(vPos.z * 0.32 + uTime * 2.2), 6.0);
      color = mix(vec3(1.0, 0.36, 0.16), vec3(1.0, 0.82, 0.66), beat) * (0.4 + beat * 0.7);
    } else if (vKind.x > 5.5) {
      // Beams beside the timeline light up as the camera reaches them.
      float reached = smoothstep(-19.0, -12.0, vPos.z - cameraPosition.z);
      float climb = smoothstep(reached * 12.0, reached * 12.0 - 1.5, vPos.y - FLOOR);
      color = mix(vec3(0.05, 0.045, 0.04), mix(vec3(1.0, 0.36, 0.16), vec3(1.0, 0.86, 0.74), 0.35), climb * reached);
    } else if (vKind.x > 3.5) {
      float edge = smoothstep(0.035, 0.0, vSize.z * (0.5 - abs(vLocal.z)));
      float built = smoothstep(0.0, 0.35, uAct.z * 5.2 - distance(vPos.xz, PORTAL));
      color += light * (edge * 0.7 + 0.08) * up * built;
    }
    color += light * born * 0.8;
    gl_FragColor = vec4(fogged(min(color, 1.0), distance(vPos, cameraPosition)) + grain(gl_FragCoord.xy), 1.0);
  }
`;

/** The sun that rises where the hall opens up. */
export const sunFragment = /* glsl */ `
  uniform float uRise;
  varying vec2 vUv;
  void main() {
    float d = length(vUv) * 2.0;
    float edge = fwidth(d);
    float disc = smoothstep(0.25 + edge, 0.25 - edge, d);
    vec3 color = mix(vec3(0.93, 0.2, 0.14), vec3(1.0, 0.62, 0.32), smoothstep(-0.125, 0.125, vUv.y));
    float glow = pow(max(1.0 - d, 0.0), 3.0) * 0.55;
    gl_FragColor = vec4(mix(vec3(1.0, 0.34, 0.16), color, disc), max(disc, glow * uRise) * smoothstep(0.0, 0.2, uRise));
  }
`;

/** A ball of dark glass that ripples as if it were speaking. */
export const orbVertex = /* glsl */ `
  uniform float uTime;
  uniform float uVoice;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying float vWave;

  float wave(vec3 p) {
    float t = uTime;
    float slow = sin(p.x * 2.1 + t * 0.9) * sin(p.y * 1.7 - t * 0.7) * sin(p.z * 1.9 + t * 0.6);
    float fast = sin(p.y * 9.0 - t * 5.2 + sin(p.x * 3.0 + t) * 1.3);
    return slow * 0.1 + fast * 0.045 * uVoice;
  }
  vec3 shape(vec3 p) {
    return p * (1.0 + wave(p));
  }
  void main() {
    vec3 n = normalize(position);
    vec3 side = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0)));
    vec3 up = cross(n, side);
    vec3 p = shape(n);
    vec3 a = shape(normalize(n + side * 0.012));
    vec3 b = shape(normalize(n + up * 0.012));
    vNormal = normalize(cross(b - p, a - p));
    if (dot(vNormal, n) < 0.0) vNormal = -vNormal;
    vWave = wave(n);
    vec4 world = modelMatrix * vec4(p, 1.0);
    vPos = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const orbFragment = /* glsl */ `
  uniform vec3 uSolid;
  ${appear}
  uniform float uTime;
  uniform float uVoice;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying float vWave;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vPos);
    float facing = max(dot(n, view), 0.0);
    float rim = pow(1.0 - facing, 2.4);
    vec3 violet = vec3(0.42, 0.32, 1.0);
    vec3 blue = vec3(0.3, 0.72, 1.0);
    vec3 hot = vec3(1.0, 0.5, 0.36);
    vec3 r = reflect(-view, n);

    vec3 color = vec3(0.022, 0.016, 0.06);
    color += mix(violet, blue, smoothstep(-0.5, 0.9, n.y + n.x * 0.35)) * rim * 1.15;
    color += hot * pow(max(-n.y, 0.0), 2.0) * rim * 0.9;
    // Tall lamps mirrored in the glass.
    float lamp = smoothstep(0.075, 0.0, abs(r.x - 0.58)) * smoothstep(0.9, 0.2, abs(r.y - 0.1));
    float lamp2 = smoothstep(0.03, 0.0, abs(r.x + 0.72)) * smoothstep(0.7, 0.1, abs(r.y));
    color += vec3(0.86, 0.84, 1.0) * (lamp * 0.75 + lamp2 * 0.5);
    // Something glows inside, in time with the voice.
    float inside = pow(facing, 3.0) * (0.16 + 0.3 * uVoice);
    color += violet * inside + blue * smoothstep(0.02, 0.16, vWave) * 0.22;
    color += violet * appear(vPos, uSolid.x) * 1.2;
    gl_FragColor = vec4(min(color, 1.0), 1.0);
  }
`;

export const haloVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv - 0.5;
    vec4 middle = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    middle.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
    gl_Position = projectionMatrix * middle;
  }
`;

export const haloFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uPower;
  varying vec2 vUv;
  void main() {
    float d = length(vUv) * 2.0;
    float glow = pow(max(1.0 - d, 0.0), 2.4);
    gl_FragColor = vec4(uColor, glow * uPower);
  }
`;

/**
 * What the dots act out in each step of a case study. `uTale` holds how much each of the four steps is on show, and
 * `uClock` the seconds since each came into view, so every little story starts at its beginning.
 */
const tales = /* glsl */ `
  uniform vec4 uTale;
  uniform vec4 uClock;

  // A small standing figure, one unit tall. It always faces the front.
  vec3 person(float a, float b) {
    if (a < 0.34) {
      float turn = b * 6.28318;
      return vec3(vec2(cos(turn), sin(turn)) * sqrt(a / 0.34) * 0.17 + vec2(0.0, 0.83), 0.0);
    }
    float tall = (a - 0.34) / 0.66;
    return vec3((b - 0.5) * 0.56 * sqrt(1.0 - tall * tall * 0.8), tall * 0.58, 0.0);
  }
  // Loops from 0 to 1, and is dark for a moment before it starts again.
  float loop(float clock, float period) { return fract(clock / period); }
  float ending(float beat) { return 1.0 - smoothstep(0.94, 1.0, beat); }

  void interview(float a, float b, float c, float d, float r1, float r3, vec4 on, inout vec3 pos, inout float alpha, inout float heat) {
    // It asks out loud: waves of sound leave the orb on both sides.
    float wave = floor(b * 7.0);
    float gone = fract(wave / 7.0 + uClock.x * 0.2);
    float bend = (a - 0.5) * 1.5;
    float away = 1.75 + gone * 2.4;
    pos = mix(pos, uOrb + vec3((step(0.5, r3) * 2.0 - 1.0) * cos(bend) * away, sin(bend) * away, (c - 0.5) * 0.2), on.x);
    alpha = mix(alpha, smoothstep(0.0, 0.1, gone) * (1.0 - gone), on.x);
    heat = mix(heat, 1.0 - gone, on.x);

    // It listens: the student's voice, and the transcript being written below it.
    vec3 voice;
    float seen = 0.95;
    float warm = 0.0;
    if (d < 0.5) {
      float bar = floor(a * 46.0);
      float loud = abs(sin(bar * 0.9 + uClock.y * 2.7) * sin(bar * 0.37 - uClock.y * 1.6)) * sin((bar + 0.5) / 46.0 * 3.14159);
      voice = vec3((bar / 45.0 - 0.5) * 4.3 + (r3 - 0.5) * 0.035, 0.42 + (r1 - 0.5) * (0.08 + loud * 1.1), 0.9);
    } else {
      float line = floor(b * 4.0);
      float reach = line < 0.5 ? 1.0 : line < 1.5 ? 0.86 : line < 2.5 ? 0.94 : 0.52;
      float written = clamp(loop(uClock.y, 9.0) * 5.0 - line, 0.0, 1.0);
      voice = vec3((a - 0.5) * 4.3, -0.55 - line * 0.4 + (c - 0.5) * 0.13, 0.9);
      seen = step(a, written * reach) * step(0.17, fract(a * (6.0 + line) + line * 0.37)) * ending(loop(uClock.y, 9.0));
      warm = smoothstep(0.09, 0.0, written * reach - a) * step(written, 0.999);
    }
    pos = mix(pos, uOrb + voice, on.y);
    alpha = mix(alpha, seen, on.y);
    heat = mix(heat, warm, on.y);

    // It follows up: a question, the answer, and the next question, which picks up a word of that answer.
    float beat = loop(uClock.z, 9.0);
    float turn = floor(b * 3.4);
    vec2 middle = turn < 0.5 ? vec2(0.6, 0.48) : turn < 1.5 ? vec2(-0.6, -0.5) : vec2(0.6, -1.48);
    vec3 talk;
    float asked = turn > 0.5 && turn < 1.5 ? 0.0 : 0.85;
    float shown = smoothstep(turn * 0.24, turn * 0.24 + 0.07, beat);
    if (turn > 2.5) {
      float go = fract(r1 + uClock.z * 0.45);
      talk = vec3(mix(vec2(0.35, -0.38), vec2(-0.2, -1.36), go) + vec2(sin(go * 3.14159) * 0.6, 0.0), 0.95);
      asked = 1.0;
      shown = smoothstep(0.4, 0.47, beat) * 0.8;
    } else if (r3 < 0.5) {
      vec2 round = vec2(cos(a * 6.28318), sin(a * 6.28318));
      talk = vec3(middle + sign(round) * pow(abs(round), vec2(0.28, 0.45)) * vec2(1.6, 0.38), 0.9);
    } else {
      float line = step(0.5, r1);
      talk = vec3(middle + vec2((a - 0.5) * 2.6, 0.12 - line * 0.24 + (c - 0.5) * 0.09), 0.9);
      shown *= step(0.16, fract(a * 6.0 + line * 0.4 + turn * 0.2)) * step(a, 1.0 - line * 0.35);
      // The word that is picked up.
      float word = (1.0 - line) * (turn < 1.5 ? step(0.86, a) : step(a, 0.2));
      asked = turn > 0.5 ? mix(asked, 1.0, word) : asked;
    }
    pos = mix(pos, uOrb + talk, on.z);
    alpha = mix(alpha, shown * ending(beat) * 0.95, on.z);
    heat = mix(heat, asked, on.z);
  }

  void examDay(float a, float b, float c, float d, vec3 desk, vec3 screen, vec4 on, inout vec3 pos, inout float alpha, inout float heat) {
    // Everyone arrives at once: the whole room reaches its desks in the same moment, and every screen comes on.
    float beat = loop(uClock.x, 6.0);
    float go = smoothstep(d * 0.1, 0.38 + d * 0.1, beat);
    vec3 door = uExam + vec3((step(0.5, c) * 2.0 - 1.0) * (6.5 + b * 2.0), 0.6 + c * 1.2, 0.5 + b * 4.0);
    vec3 come = mix(door, screen, go);
    come.y += sin(go * 3.14159) * 0.8;
    pos = mix(pos, come, on.x);
    alpha = mix(alpha, smoothstep(0.02, 0.2, go) * mix(0.95, 0.3, smoothstep(0.46, 0.56, beat)) * ending(beat), on.x);
    heat = mix(heat, go, on.x);

    // Every screen agrees: each change spreads from the ranking over every desk.
    if (d < 0.6) {
      float front = loop(uClock.z, 3.6);
      float turn = a * 3.14159;
      float far = front * 9.0 + b * 0.3;
      pos = mix(pos, uExam + vec3(cos(turn) * far, 1.3 + (c - 0.5) * 0.08, -2.3 + sin(turn) * far), on.z);
      alpha = mix(alpha, (1.0 - front) * smoothstep(0.0, 0.08, front), on.z);
      heat = mix(heat, 1.0, on.z);
    } else alpha *= 1.0 - on.z * 0.75;

    // Nothing gets dropped: 5,000 requests, one for each virtual user, and each lands in its own place.
    float fill = loop(uClock.w, 10.0);
    float row = floor(aIndex / 100.0);
    vec3 slot = uExam + vec3((mod(aIndex, 100.0) - 49.5) * 0.088, 1.5 + row * 0.088, -2.6);
    float leaves = row / 50.0 * 0.52 + d * 0.08;
    float lands = smoothstep(leaves, leaves + 0.14, fill);
    vec3 sent = mix(desk, slot, lands);
    sent.z += sin(lands * 3.14159) * 0.9;
    pos = mix(pos, sent, on.w);
    alpha = mix(alpha, step(aIndex, 4999.5) * smoothstep(leaves, leaves + 0.02, fill) * ending(fill), on.w);
    heat = mix(heat, 0.35 + 0.65 * smoothstep(0.0, 0.2, fill - leaves - 0.1), on.w);
  }

  void placement(float a, float b, float c, float d, float r1, float r2, float r3, vec3 alumni, vec3 wait, vec4 on, inout vec3 pos, inout float alpha, inout float heat) {
    // Follow one student: grades and results stream in from both sides and complete one record.
    vec3 one;
    float seen;
    float warm;
    if (d < 0.36) {
      one = person(r1, r2) * 2.3 + vec3(0.0, 0.55, 0.3);
      // The figure fills up with colour from the feet.
      warm = smoothstep(0.1, 0.0, one.y - 0.55 - loop(uClock.x, 7.0) * 3.2) * 0.9;
      seen = 0.95;
    } else if (d < 0.86) {
      float row = floor(b * 8.0);
      float side = mod(row, 2.0) * 2.0 - 1.0;
      float go = fract(a + uClock.x * 0.12);
      one = vec3(side * mix(3.5, 0.2, go), mix(0.75 + row * 0.3, 1.3 + (row - 3.5) * 0.06, go * go) + (c - 0.5) * 0.07, 0.3);
      seen = step(0.34, fract(a * 7.0 + row * 0.3)) * smoothstep(0.0, 0.12, go) * smoothstep(1.0, 0.9, go);
      warm = go;
    } else {
      one = vec3(cos(a * 6.28318) * 1.05, 0.56, 0.3 + sin(a * 6.28318) * 1.05);
      seen = 0.7;
      warm = 1.0;
    }
    pos = mix(pos, uPortal + one, on.x);
    alpha = mix(alpha, seen, on.x);
    heat = mix(heat, warm, on.x);

    // The office opens a drive: the rules sweep over the students, and those who qualify light up and step forward.
    float beat = loop(uClock.y, 7.0);
    float line = mix(-3.6, 3.6, smoothstep(0.1, 0.62, beat));
    vec3 crowd;
    if (d < 0.07) {
      crowd = vec3(line, c * 1.7, a * 3.7);
      warm = 1.0;
      seen = 0.8 * (1.0 - smoothstep(0.6, 0.66, beat));
    } else {
      vec2 at = floor(vec2(a * 11.0, b * 6.0));
      float fits = step(0.52, fract(sin(dot(at, vec2(12.99, 78.23))) * 437.585));
      float x = (at.x - 5.0) * 0.58;
      float judged = smoothstep(0.0, 0.5, line - x);
      crowd = person(r1, r2) * 0.56 + vec3(x + mod(at.y, 2.0) * 0.2, 0.02 + fits * judged * 0.22, 0.2 + at.y * 0.62);
      warm = fits * judged;
      seen = mix(0.6, mix(0.14, 1.0, fits), judged);
    }
    pos = mix(pos, uPortal + crowd, on.y);
    alpha = mix(alpha, seen * ending(beat) * smoothstep(0.0, 0.04, beat), on.y);
    heat = mix(heat, warm, on.y);

    // The student meets a company: those students cross the bridges, each to a company.
    float who = floor(a * 30.0);
    vec3 firm = uTowers[int(mod(who, 5.0))];
    // Six on each bridge, evenly apart.
    float walk = fract(floor(who / 5.0) / 6.0 + mod(who, 5.0) * 0.13 + uClock.z * 0.06);
    vec3 way = vec3(firm.x, 0.0, firm.y);
    vec3 stride = way * mix(0.2, 0.86, walk) + person(r1, r2) * 0.74 + vec3(0.0, 0.55 + abs(sin(walk * 50.0)) * 0.05, 0.0);
    pos = mix(pos, uPortal + stride, on.z);
    alpha = mix(alpha, smoothstep(0.0, 0.08, walk) * smoothstep(1.0, 0.93, walk), on.z);
    heat = mix(heat, smoothstep(0.3, 0.85, walk), on.z);

    // A graduate stays in touch: news runs back from the ring of alumni to the college in the middle.
    vec3 touch = alumni;
    seen = 0.9;
    warm = 0.8;
    if (d > 0.9) {
      touch = wait;
      warm = 0.0;
    } else if (d > 0.45) {
      float which = floor(a * 12.0);
      float turn = which / 12.0 * 6.28318 - uClock.w * 0.06;
      vec3 from = vec3(cos(turn) * 4.75, 2.5, sin(turn) * 3.42);
      touch = mix(from, vec3(0.0, 0.75, 0.0), r1) + vec3(0.0, sin(r1 * 3.14159) * 1.3, 0.0) + (vec3(c, r2, r3) - 0.5) * 0.06;
      float news = fract(r1 - uClock.w * 0.3 + which * 0.37);
      seen = 0.3 + 0.7 * pow(news, 5.0);
      warm = 1.0 - news * 0.6;
    }
    pos = mix(pos, uPortal + touch, on.w);
    alpha = mix(alpha, seen, on.w);
    heat = mix(heat, warm, on.w);
  }
`;

/** Every dot on the site. They leave the portrait and stream ahead to build the next scene. */
export const dotsVertex = /* glsl */ `
  attribute vec4 aSeed;
  attribute vec3 aPortrait;
  attribute float aIndex;
  uniform float uTime;
  uniform float uIntro;
  uniform float uTravel;
  uniform float uPixelRatio;
  uniform float uLens; // CSS pixels per world unit at a distance of one unit
  uniform float uDotScale;
  uniform float uVoice;
  uniform vec3 uOrb;
  uniform float uSea;
  uniform float uScore; // the orb's sound becomes a scorecard
  uniform float uSkill; // which group of skills is being read
  uniform vec3 uAct;
  uniform vec3 uBorn; // seconds since each project's dots began to gather
  uniform vec3 uCore;
  uniform vec3 uHelix;
  uniform float uEnd;
  uniform vec3 uTap; // place on the screen, and seconds since the tap
  uniform float uWide;
  uniform vec3 uExam;
  uniform vec3 uPortal;
  uniform vec2 uBlocks[5]; // place and height of each ranking block
  uniform vec3 uTowers[5]; // place around the students, and height
  uniform vec2 uPointer;
  varying float vHeat;
  varying float vAlpha;
  const float TAU = 6.28318;
  ${tales}

  void main() {
    // 0: the portrait. Flat and still, so the face is never distorted.
    float tone = aPortrait.z;
    vec3 portrait = vec3(aPortrait.xy, 0.0);
    float sweep = mix(-4.0, 7.0, fract(uTime * 0.125 + 0.7));
    float shine = smoothstep(0.75, 0.0, abs(aPortrait.x + aPortrait.y * 0.45 - sweep));
    float twinkle = 0.9 + 0.1 * sin(uTime * 1.1 + aSeed.x * TAU);
    // Leaving the first screen, the portrait bursts open and the camera flies through it.
    float burst = smoothstep(0.05, 0.42, uTravel);
    portrait.xy *= 1.0 + burst * (0.5 + aSeed.w * 2.2);
    portrait.z += burst * (aSeed.z * 20.0 - 13.0);
    float portraitAlpha = min(mix(0.3, 1.0, tone) * twinkle * (1.0 + shine * 0.7), 1.0);

    // 1: sound spreading out around the orb.
    float ring = floor(aSeed.y * 9.0);
    float angle = aSeed.x * TAU + uTime * 0.05 * (1.0 - ring * 0.08);
    float out1 = 2.15 + ring * mix(0.06, 0.24, uAct.x) + (aSeed.z - 0.5) * 0.05;
    float voice = sin(angle * 5.0 + uTime * 1.4) * 0.5 + sin(angle * 13.0 - uTime * 3.1 + ring * 0.7) * 0.5 * uVoice;
    float swell = voice * mix(0.34, 0.05, ring / 8.0);
    vec3 sound = uOrb + vec3(cos(angle) * out1, swell, sin(angle) * out1);
    sound.y += sound.x * 0.16 - uOrb.x * 0.16;
    float soundHeat = smoothstep(0.1, 0.45, abs(voice)) * mix(1.0, 0.2, ring / 8.0);
    float soundAlpha = mix(0.95, 0.28, ring / 8.0);

    // In the case study the sound settles into a scorecard: five marks, each a row of dots.
    float line = floor(aSeed.y * 5.0);
    float along = aSeed.x;
    float mark = 0.62 + 0.32 * fract(sin(line * 12.9 + 4.0) * 43.7);
    vec3 card = uOrb + vec3((along - 0.5) * 4.0, 0.55 - line * 0.5 + (aSeed.z - 0.5) * 0.15, 0.9);
    float filled = step(along, mark * smoothstep(line * 0.12, line * 0.12 + 0.5, uScore));
    sound = mix(sound, card, smoothstep(aSeed.w * 0.3, 0.7 + aSeed.w * 0.3, uScore));
    soundHeat = mix(soundHeat, filled, uScore);
    soundAlpha = mix(soundAlpha, mix(0.13, 0.95, filled), uScore);

    // 2: answers fly from every desk to the ranking.
    float which = floor(aSeed.x * 20.0);
    float block = floor(fract(aSeed.x * 20.0) * 5.0);
    float going = fract(aSeed.y + uTime * 0.13);
    vec3 desk = uExam + vec3((mod(which, 5.0) - 2.0) * 1.75, 1.15, floor(which / 5.0) * 1.55);
    vec2 goal = block < 0.5 ? uBlocks[0] : block < 1.5 ? uBlocks[1] : block < 2.5 ? uBlocks[2] : block < 3.5 ? uBlocks[3] : uBlocks[4];
    vec3 top = uExam + vec3(goal.x, goal.y, -2.6);
    vec3 exam = mix(desk, top, going);
    exam.y += sin(going * 3.14159) * (1.1 + aSeed.w * 0.25);
    exam += (vec3(aSeed.w, aSeed.z, fract(aSeed.w * 7.0)) - 0.5) * vec3(0.12, 0.08, 0.12);
    float used = step(aSeed.z, 0.62);
    float examHeat = smoothstep(0.25, 0.9, going);
    float started = smoothstep(0.0, 0.12, uAct.y - (3.0 - floor(which / 5.0)) * 0.17);
    float examAlpha = used * started * smoothstep(0.0, 0.12, going) * smoothstep(1.0, 0.94, going) * mix(0.3, 0.95, pow(fract(aSeed.y * 5.0), 3.0));

    // 3: students wait in the middle, cross to a company, and join the ring of alumni.
    float part = fract(aSeed.x * 9.0);
    float tower = floor(aSeed.y * 5.0);
    vec3 firm = tower < 0.5 ? uTowers[0] : tower < 1.5 ? uTowers[1] : tower < 2.5 ? uTowers[2] : tower < 3.5 ? uTowers[3] : uTowers[4];
    float walk = fract(aSeed.w + uTime * 0.045);
    vec3 cross1 = vec3(firm.x, 0.0, firm.y) * mix(0.2, 0.88, walk);
    vec3 beside = normalize(vec3(-firm.y, 0.0, firm.x));
    cross1 += beside * (aSeed.z - 0.5) * 0.36;
    cross1.y = 0.6 + abs(sin(walk * 60.0 + aSeed.z * 6.0)) * 0.05;
    float seat = sqrt(aSeed.w) * 0.85;
    float seatAngle = aSeed.z * TAU + uTime * 0.12;
    vec3 wait = vec3(cos(seatAngle) * seat, 0.58 + sin(seat * 9.0 - uTime * 2.0) * 0.05, sin(seatAngle) * seat);
    float around = aSeed.z * TAU - uTime * 0.06;
    float wide = 4.75 + (aSeed.w - 0.5) * 0.34;
    vec3 alumni = vec3(cos(around) * wide, 2.5 + sin(around * 3.0 + uTime * 0.5) * 0.12 + (aSeed.y - 0.5) * 0.16, sin(around) * wide * 0.72);
    vec3 network = uPortal + (part < 0.3 ? wait : part < 0.62 ? cross1 : alumni);
    float networkHeat = part < 0.3 ? 0.0 : part < 0.62 ? smoothstep(0.1, 0.9, walk) : 0.75;
    float networkAlpha = part < 0.3 ? 0.9 : part < 0.62 ? smoothstep(0.0, 0.1, walk) * smoothstep(1.0, 0.92, walk) * smoothstep(walk, walk + 0.08, uAct.z * 1.5) : mix(0.35, 0.9, aSeed.w) * smoothstep(aSeed.z * 0.6 + 0.35, aSeed.z * 0.6 + 0.4, uAct.z * 1.05);

    // Each project opens as the portrait does. Dots float around it and settle, most of them first as the object itself:
    // the orb, the screens and ranking blocks, or the towers. Once it has turned solid they go on to their own work.
    float builds = step(fract(aSeed.w * 13.0), 0.62);
    vec3 done = smoothstep(vec3(1.15), vec3(2.3), uBorn - aSeed.z * 0.4);
    vec3 held = builds * (1.0 - done);
    float r1 = fract(aSeed.x * 57.0);
    float r2 = fract(aSeed.z * 43.0);
    float up1 = 1.0 - 2.0 * aSeed.x;
    vec3 ball = uOrb + vec3(cos(aSeed.y * TAU) * sqrt(1.0 - up1 * up1), up1, sin(aSeed.y * TAU) * sqrt(1.0 - up1 * up1)) * 1.52;
    sound = mix(sound, ball, held.x);
    soundAlpha = mix(soundAlpha, 0.9, held.x);
    vec3 screen = desk + vec3((r1 - 0.5) * 0.78, (r2 - 0.5) * 0.48 - 0.2, -0.06);
    vec3 pile = uExam + vec3(goal.x + (r1 - 0.5) * 1.15, r2 * goal.y, -2.17);
    exam = mix(exam, fract(aSeed.w * 31.0) < 0.55 ? screen : pile, held.y);
    examAlpha = mix(examAlpha, 0.9, held.y);
    float wall = floor(aSeed.x * 4.0);
    vec2 foot = wall < 0.5 ? vec2(r1 - 0.5, 0.52) : wall < 1.5 ? vec2(0.52, r1 - 0.5) : wall < 2.5 ? vec2(r1 - 0.5, -0.52) : vec2(-0.52, r1 - 0.5);
    network = mix(network, uPortal + vec3(firm.x + foot.x * 1.1, r2 * firm.z, firm.y + foot.y * 1.1), held.z);
    networkAlpha = mix(networkAlpha, 0.9, held.z);

    // In a case study the dots act out the step being read.
    if (uTale.x + uTale.y + uTale.z + uTale.w > 0.001) {
      vec4 on = smoothstep(vec4(aSeed.w * 0.3), vec4(0.7 + aSeed.w * 0.3), uTale);
      float r3 = fract(aSeed.y * 71.0);
      if (uTravel < 1.5) interview(aSeed.x, aSeed.y, aSeed.z, aSeed.w, r1, r3, on, sound, soundAlpha, soundHeat);
      else if (uTravel < 2.5) examDay(aSeed.x, aSeed.y, aSeed.z, aSeed.w, desk, screen, on, exam, examAlpha, examHeat);
      else placement(aSeed.x, aSeed.y, aSeed.z, aSeed.w, r1, r2, r3, alumni, wait, on, network, networkAlpha, networkHeat);
    }

    // 5: skills as rings turning around one centre. The group being read lights up and swings out.
    float ringId = floor(aSeed.x * 8.0);
    float chosen = smoothstep(1.0, 0.25, abs(ringId - uSkill));
    float spin = aSeed.y * TAU + uTime * (0.16 + ringId * 0.02) * (mod(ringId, 2.0) * 2.0 - 1.0);
    float size5 = 1.05 + ringId * 0.21 + chosen * 0.22 + (aSeed.z - 0.5) * mix(0.03, 0.2, chosen);
    vec3 core = vec3(cos(spin), 0.0, sin(spin)) * size5;
    core.y += (aSeed.w - 0.5) * mix(0.02, 0.2, chosen);
    float lift = ringId * 0.7 + uTime * 0.09;
    float sway = ringId * 0.39 + uTime * 0.05;
    core.yz = mat2(cos(lift), sin(lift), -sin(lift), cos(lift)) * core.yz;
    core.xy = mat2(cos(sway), sin(sway), -sin(sway), cos(sway)) * core.xy;
    core += uCore;
    float coreAlpha = mix(0.34, 1.0, chosen);

    // 7: certificates climb a double spiral.
    float strand = step(0.5, aSeed.x) * 3.14159;
    float tall = fract(aSeed.y + uTime * 0.012);
    float twist = tall * 11.0 + uTime * 0.25;
    float rung = step(0.72, aSeed.z);
    float level = floor(tall * 26.0) / 26.0;
    twist = mix(twist + strand, level * 11.0 + uTime * 0.25, rung);
    float reach = mix(1.35 + (aSeed.w - 0.5) * 0.14, (aSeed.w - 0.5) * 2.7, rung);
    vec3 helix = uHelix + vec3(cos(twist) * reach, mix(tall, level, rung) * 8.6 - 4.0, sin(twist) * reach);
    float helixHeat = mix(smoothstep(0.55, 1.0, sin(tall * 20.0 - uTime * 1.6)), 0.1, rung);
    float helixAlpha = mix(0.85, 0.4, rung) * smoothstep(0.0, 0.08, tall) * smoothstep(1.0, 0.92, tall);

    // Last: a sea of dots under the rising sun.
    float column = mod(aIndex, 180.0) / 179.0 - 0.5;
    float row = floor(aIndex / 180.0) / 61.0;
    float far = uEnd + mix(2.0, -36.0, row);
    float over = column * mix(26.0, 84.0, row);
    float wave = sin(over * 0.9 + uTime * 0.7) * 0.5 + sin(far * 0.8 + over * 0.35 - uTime * 0.6) * 0.5;
    vec3 sea = vec3(over, FLOOR + 0.55 + wave * 0.3, far);
    float seaHeat = max(smoothstep(0.3, 0.95, wave), exp(-over * over * 0.02) * 0.8);
    float seaAlpha = mix(0.9, 0.5, row) * uSea;

    // Between sections: dust hanging in the hall, always around the camera.
    vec3 dust = vec3((aSeed.x - 0.5) * 15.0, mix(FLOOR + 0.2, 5.5, aSeed.y), 0.0);
    dust.y += sin(uTime * 0.2 + aSeed.w * 40.0) * 0.25;
    dust.z = cameraPosition.z - 2.0 - mod(aSeed.z * 34.0 + cameraPosition.z + uTime * 0.05, 34.0);
    float dustAlpha = step(0.94, aSeed.w) * 0.42;

    float late = aSeed.w * 0.35;
    float t1 = smoothstep(0.34 + late * 0.4, 0.8 + late * 0.45, uTravel);
    float t2 = smoothstep(1.1 + late * 0.5, 1.78 + late * 0.45, uTravel);
    float t3 = smoothstep(2.1 + late * 0.5, 2.78 + late * 0.45, uTravel);
    float t4 = smoothstep(3.1 + late * 0.5, 3.6 + late, uTravel);
    float t5 = smoothstep(4.1 + late * 0.5, 4.78 + late * 0.45, uTravel);
    float t6 = smoothstep(5.1 + late * 0.5, 5.6 + late, uTravel);
    float t7 = smoothstep(6.1 + late * 0.5, 6.78 + late * 0.45, uTravel);
    float t8 = smoothstep(7.1 + late * 0.5, 7.6 + late, uTravel);
    float t9 = smoothstep(8.1 + late * 0.5, 8.7 + late * 0.5, uTravel);
    vec3 pos = mix(mix(mix(mix(portrait, sound, t1), exam, t2), network, t3), dust, t4);
    pos = mix(mix(mix(mix(mix(pos, core, t5), dust, t6), helix, t7), dust, t8), sea, t9);

    // On the way they swirl along the line of light instead of flying straight.
    float air = sin(t1 * 3.14159) + sin(t2 * 3.14159) + sin(t3 * 3.14159) + sin(t5 * 3.14159) + sin(t7 * 3.14159);
    float curl = aSeed.y * TAU + (t1 + t2 + t3 + t5 + t7) * 5.0;
    pos.xy += vec2(cos(curl), sin(curl) * 0.75) * air * mix(0.5, 2.9, aSeed.z);
    // The opening: dots float around their places, slow down and settle into the face.
    float loose = 1.0 - uIntro;
    pos += (vec3(aSeed.w, aSeed.z, aSeed.y) - 0.5) * loose * vec3(5.2, 4.2, 3.8);
    pos.xy += vec2(sin(uTime * 1.3 + aSeed.x * TAU), cos(uTime * 1.1 + aSeed.y * TAU)) * loose * 0.16;
    vec3 adrift = exp(-uBorn * 2.3) * vec3(t1 * (1.0 - t2), t2 * (1.0 - t3), t3 * (1.0 - t4));
    float floating = adrift.x + adrift.y + adrift.z;
    pos += (vec3(aSeed.w, aSeed.z, aSeed.y) - 0.5) * floating * vec3(7.0, 5.0, 5.0);
    pos.xy += vec2(sin(uTime * 1.3 + aSeed.x * TAU), cos(uTime * 1.1 + aSeed.y * TAU)) * floating * 0.2;
    // Near the end of the intro's view, the dots lean away from the cursor.
    vec4 mv = viewMatrix * vec4(pos, 1.0);
    vec4 clip = projectionMatrix * mv;
    vec2 away = clip.xy / clip.w - uPointer;
    clip.xy += normalize(away + 0.0001) * smoothstep(0.24, 0.0, length(away)) * 0.045 * t1 * clip.w;
    // A tap pushes a ring of dots outwards.
    vec2 fromTap = (clip.xy / clip.w - uTap.xy) * vec2(uWide, 1.0);
    float ringAt = length(fromTap) - uTap.z * 1.5;
    clip.xy += normalize(fromTap + 0.0001) / vec2(uWide, 1.0) * exp(-ringAt * ringAt * 60.0) * exp(-uTap.z * 2.2) * 0.1 * clip.w;
    gl_Position = clip;

    float d = -mv.z;
    float unit = uLens / max(d, 0.1);
    float size = mix(mix(0.011, 0.021, tone), mix(0.02, 0.036, soundHeat), t1);
    size = mix(mix(mix(size, 0.04, t2), 0.045, t3), 0.035, t4);
    size = mix(mix(mix(mix(mix(size, mix(0.026, 0.044, chosen), t5), 0.035, t6), 0.042, t7), 0.035, t8), mix(0.05, 0.12, row), t9) * unit;
    // Small figures need finer dots to be recognised.
    if (uTravel > 2.5 && uTravel < 3.5) size *= 1.0 - 0.42 * max(uTale.y, uTale.z);
    gl_PointSize = clamp(size * uDotScale, 1.0, mix(11.0, 20.0, burst * (1.0 - t1))) * uPixelRatio;
    vHeat = mix(mix(mix(loose * step(0.6, aSeed.w), soundHeat, t1), examHeat, t2), networkHeat, t3);
    vHeat = mix(mix(mix(mix(mix(mix(vHeat, 0.25, t4), chosen, t5), 0.25, t6), helixHeat, t7), 0.25, t8), seaHeat, t9);
    vHeat = max(vHeat, max(air * step(0.55, aSeed.x), floating * step(0.6, aSeed.w)));
    vAlpha = mix(mix(mix(portraitAlpha, soundAlpha, t1), examAlpha, t2), networkAlpha, t3);
    // On the way every dot can be seen, so the stream never thins out.
    vAlpha = max(vAlpha, min(air, 1.0) * 0.6);
    vAlpha = mix(vAlpha, dustAlpha, t4 * (1.0 - min(air, 1.0)));
    vAlpha = mix(mix(mix(mix(mix(vAlpha, coreAlpha, t5), dustAlpha, t6), helixAlpha, t7), dustAlpha, t8), seaAlpha, t9);
    vAlpha *= uIntro * smoothstep(0.4, 2.0, d);
    vAlpha *= mix(1.0, exp(-d * d * 0.0011), t1 * (1.0 - t9));
    if (vAlpha < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export const dotsFragment = /* glsl */ `
  uniform vec3 uAccent;
  varying float vHeat;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float disc = 1.0 - smoothstep(0.36, 0.5, d);
    gl_FragColor = vec4(mix(vec3(0.937, 0.914, 0.867), uAccent, vHeat), disc * vAlpha);
  }
`;

/** Covers the hall, but not the dots, until it is ready to be seen. */
export const veilVertex = /* glsl */ `
  void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const veilFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uVeil;
  void main() { gl_FragColor = vec4(uColor, uVeil); }
`;

/** Streaks of light that rush past while the camera travels between scenes. */
export const streakVertex = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uRush;
  uniform float uTime;
  varying float vFade;
  varying float vAlong;
  void main() {
    float angle = aSeed.x * 6.28318;
    float reach = mix(2.6, 7.4, aSeed.y);
    vec3 at = vec3(cos(angle) * reach, sin(angle) * reach * 0.62 + 0.8, 0.0);
    // They wrap around the camera, so a few are enough.
    at.z = cameraPosition.z - 3.0 - mod(aSeed.z * 46.0 + cameraPosition.z * 0.6 - uTime * 3.0, 46.0);
    vec3 pos = at + position * vec3(0.022, 0.022, 0.4 + uRush * (4.0 + aSeed.w * 8.0));
    gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
    float d = cameraPosition.z - at.z;
    vFade = uRush * smoothstep(3.0, 8.0, d) * smoothstep(48.0, 26.0, d) * (0.35 + aSeed.w * 0.65);
    vAlong = position.z + 0.5;
    if (vFade < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export const streakFragment = /* glsl */ `
  uniform vec3 uTint;
  varying float vFade;
  varying float vAlong;
  void main() {
    gl_FragColor = vec4(mix(uTint, vec3(1.0), 0.35), vFade * sin(vAlong * 3.14159) * 0.75);
  }
`;
