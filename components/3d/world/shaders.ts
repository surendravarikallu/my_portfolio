/** Shared by everything solid in the hall. Lights are simple enough to add up in one go, even on phones. */
const hall = /* glsl */ `
  uniform vec3 uFog;
  uniform float uTime;
  uniform vec3 uLamps[LAMPS];
  uniform vec3 uLights[LAMPS];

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

    gl_FragColor = vec4(fogged(result, d) + grain(gl_FragCoord.xy), 1.0);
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

/** Every dot on the site. They leave the portrait and stream ahead to build the next scene. */
export const dotsVertex = /* glsl */ `
  attribute vec4 aSeed;
  attribute vec3 aPortrait;
  uniform float uTime;
  uniform float uIntro;
  uniform float uTravel;
  uniform float uPixelRatio;
  uniform float uLens; // CSS pixels per world unit at a distance of one unit
  uniform float uDotScale;
  uniform float uVoice;
  uniform vec3 uOrb;
  uniform vec2 uPointer;
  varying float vHeat;
  varying float vAlpha;
  const float TAU = 6.28318;

  void main() {
    // 0: the portrait. Flat and still, so the face is never distorted.
    float tone = aPortrait.z;
    vec3 portrait = vec3(aPortrait.xy, 0.0);
    float sweep = mix(-4.0, 7.0, fract(uTime * 0.125 + 0.45));
    float shine = smoothstep(0.75, 0.0, abs(aPortrait.x + aPortrait.y * 0.45 - sweep));
    float twinkle = 0.9 + 0.1 * sin(uTime * 1.1 + aSeed.x * TAU);
    float portraitAlpha = min(mix(0.3, 1.0, tone) * twinkle * (1.0 + shine * 0.7), 1.0);

    // 1: sound spreading out around the orb.
    float ring = floor(aSeed.y * 9.0);
    float angle = aSeed.x * TAU + uTime * 0.05 * (1.0 - ring * 0.08);
    float out1 = 2.15 + ring * 0.24 + (aSeed.z - 0.5) * 0.05;
    float voice = sin(angle * 5.0 + uTime * 1.4) * 0.5 + sin(angle * 13.0 - uTime * 3.1 + ring * 0.7) * 0.5 * uVoice;
    float swell = voice * mix(0.34, 0.05, ring / 8.0);
    vec3 sound = uOrb + vec3(cos(angle) * out1, swell, sin(angle) * out1);
    sound.y += sound.x * 0.16 - uOrb.x * 0.16;
    float soundHeat = smoothstep(0.1, 0.45, abs(voice)) * mix(1.0, 0.2, ring / 8.0);
    float soundAlpha = mix(0.95, 0.28, ring / 8.0);

    // 2: dust hanging in the hall, always around the camera.
    vec3 dust = vec3((aSeed.x - 0.5) * 15.0, mix(FLOOR + 0.2, 5.5, aSeed.y), 0.0);
    dust.y += sin(uTime * 0.2 + aSeed.w * 40.0) * 0.25;
    dust.z = cameraPosition.z - 2.0 - mod(aSeed.z * 34.0 + cameraPosition.z + uTime * 0.05, 34.0);
    float dustAlpha = step(0.94, aSeed.w) * 0.42;

    float late = aSeed.w * 0.35;
    float t1 = smoothstep(0.1 + late * 0.5, 0.78 + late * 0.45, uTravel);
    float t2 = smoothstep(1.12 + late * 0.5, 1.6 + late, uTravel);
    vec3 pos = mix(mix(portrait, sound, t1), dust, t2);

    // On the way they swirl along the line of light instead of flying straight.
    float air = sin(t1 * 3.14159) * (1.0 - t2);
    float curl = aSeed.y * TAU + t1 * 5.0;
    pos.xy += vec2(cos(curl), sin(curl) * 0.75) * air * mix(0.5, 2.9, aSeed.z);
    pos += (vec3(aSeed.w, aSeed.z, aSeed.y) - 0.5) * (1.0 - uIntro) * 3.8;
    // Near the end of the intro's view, the dots lean away from the cursor.
    vec4 mv = viewMatrix * vec4(pos, 1.0);
    vec4 clip = projectionMatrix * mv;
    vec2 away = clip.xy / clip.w - uPointer;
    clip.xy += normalize(away + 0.0001) * smoothstep(0.24, 0.0, length(away)) * 0.045 * t1 * clip.w;
    gl_Position = clip;

    float d = -mv.z;
    float unit = uLens / max(d, 0.1);
    float size = mix(mix(mix(0.011, 0.021, tone), mix(0.02, 0.036, soundHeat), t1), 0.035, t2) * unit;
    gl_PointSize = clamp(size * uDotScale, 1.0, 11.0) * uPixelRatio;
    vHeat = mix(mix((1.0 - uIntro) * step(0.6, aSeed.w), soundHeat, t1), 0.25, t2);
    vHeat = max(vHeat, air * step(0.55, aSeed.x));
    vAlpha = mix(mix(portraitAlpha, soundAlpha, t1), dustAlpha, t2) * uIntro * smoothstep(0.4, 2.0, d);
    vAlpha *= mix(1.0, exp(-d * d * 0.0011), t1);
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
