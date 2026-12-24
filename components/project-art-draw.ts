import type { CaseStudy } from "@/content/projects";

/**
 * Moving dot drawings of what each project does. They are illustrations: every value here is made up
 * by a formula, and nothing comes from the real apps.
 */
export interface Stage {
  pen: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Seconds since the drawing started. */
  time: number;
  /** Cursor position in CSS pixels, or null. */
  pointer: { x: number; y: number } | null;
  /** The right side is kept clear for the phone on wide screens. */
  wide: boolean;
  /**
   * Which part of the story to act out, on a case study. It can be between two steps.
   * Without it, the drawing runs on its own.
   */
  step?: number;
  /** Makes every dot larger, for big pictures. */
  bold?: number;
  /** Dots fade out past this x, where the text is. */
  limit?: number;
  /** Font family for labels. */
  font: string;
}

const LIGHT = "#efe9dd";
const SIGNAL = "#ff6a3d";
const TAU = Math.PI * 2;
/** Repeatable "random" number from 0 to 1. */
const chance = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));

/** Draws one dot, nudged away from the cursor. */
function dot({ pen, pointer, limit, bold = 1 }: Stage, x: number, y: number, r: number, color: string, alpha: number) {
  if (limit && x > limit) alpha *= clamp(1 - (x - limit) / 70);
  if (alpha < 0.02) return;
  if (pointer) {
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    const away = Math.hypot(dx, dy) || 1;
    const push = Math.max(1 - away / 95, 0) ** 2 * 26;
    x += (dx / away) * push;
    y += (dy / away) * push;
  }
  pen.globalAlpha = Math.min(alpha, 1);
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, r * bold, 0, TAU);
  pen.fill();
}

function label({ pen, font, wide }: Stage, text: string, x: number, y: number, color = LIGHT, align: CanvasTextAlign = "center", alpha = 1) {
  if (alpha < 0.02) return;
  pen.globalAlpha = alpha;
  pen.font = `500 ${wide ? 14 : 12}px ${font}`;
  pen.textAlign = align;
  pen.textBaseline = "middle";
  if (align === "center") {
    const half = pen.measureText(text).width / 2 + 8;
    pen.fillStyle = "#11110f";
    pen.fillRect(x - half, y - 11, half * 2, 22);
  }
  pen.fillStyle = color;
  pen.fillText(text, x, y);
}

/** Points spread evenly over a turning ball. `shape` can push each one in or out. */
function ball(stage: Stage, cx: number, cy: number, radius: number, count: number, turn: number, color: string, shape = (_y: number, _a: number) => 1) {
  for (let i = 0; i < count; i++) {
    const up = 1 - (2 * (i + 0.5)) / count;
    const angle = i * 2.39996 + turn;
    const ring = Math.sqrt(1 - up * up);
    const r = radius * shape(up, angle);
    const depth = Math.sin(angle) * ring;
    dot(stage, cx + Math.cos(angle) * ring * r, cy + up * r, 0.9 + (depth + 1) * 0.55, color, 0.22 + (depth + 1) * 0.36);
  }
}

/** KITAghire: students, the placement office, companies and alumni, all in one system. */
function network(stage: Stage) {
  const { width, height, time, wide } = stage;
  const { step } = stage;
  const told = step !== undefined;
  const cx = width * (wide ? (told ? 0.33 : 0.37) : 0.5);
  const cy = height * 0.5;
  // The story starts close to the students and pulls back until the alumni are in view.
  const zoom = told ? 1.55 - 0.2 * smooth(step - 1) - 0.35 * smooth(step - 2) : 1;
  const size = Math.min(width * (wide ? (told ? 0.3 : 0.33) : 0.47), height * 0.98) * zoom;
  /** How much a step is in focus, from 0.3 to 1. */
  const focus = (i: number) => (told ? 1 - 0.7 * smooth(Math.abs(step - i)) : 1);
  const lean = stage.pointer ? (stage.pointer.y / height - 0.5) * 0.08 : 0;
  // Tilted on wide screens, rounder on phones, and never taller than the card.
  const flat = Math.min(wide ? (told ? 0.56 : 0.43) : 0.8, (height * 0.5 - 18) / (size / zoom)) + lean;
  const at = (radius: number, angle: number) => [cx + Math.cos(angle) * radius * size, cy + Math.sin(angle) * radius * size * flat] as const;
  const near = (angle: number) => 0.45 + (Math.sin(angle) + 1) * 0.275;
  const [STUDENTS, COMPANIES, ALUMNI] = [0.46, 0.73, 1];

  for (const radius of [STUDENTS, COMPANIES, ALUMNI]) {
    const steps = Math.round((radius * size * 5) / 9);
    for (let i = 0; i < steps; i++) dot(stage, ...at(radius, (i / steps) * TAU), 0.7, LIGHT, 0.2);
  }
  for (let i = 0; i < 130; i++) {
    const angle = chance(i) * TAU + time * 0.1;
    dot(stage, ...at(STUDENTS + (chance(i + 200) - 0.5) * 0.13, angle), 1 + chance(i + 400) * 0.8, LIGHT, near(angle) * focus(0));
  }
  for (let i = 0; i < 110; i++) {
    const angle = chance(i + 600) * TAU + time * 0.035;
    dot(stage, ...at(ALUMNI + (chance(i + 800) - 0.5) * 0.09, angle), 1.1 + chance(i + 900) * 0.9, i % 3 ? LIGHT : SIGNAL, near(angle) * focus(3));
  }

  const COMPANY_COUNT = 8;
  const company = (i: number) => (i / COMPANY_COUNT) * TAU - time * 0.055 + 0.3;
  for (let i = 0; i < COMPANY_COUNT; i++) {
    const [x, y] = at(COMPANIES, company(i));
    for (let k = 0; k < 16; k++) dot(stage, x + ((k % 4) - 1.5) * 4.6, y + (Math.floor(k / 4) - 1.5) * 4.6, 1.5, told && i === 0 && step > 1.7 ? SIGNAL : LIGHT, (near(company(i)) + 0.1) * focus(2));
  }

  // Each traveller goes from the students, through the office, to a company, and joins the alumni.
  const TRAVELLERS = 12;
  for (let i = 0; i < TRAVELLERS; i++) {
    const progress = (time * 0.075 + i / TRAVELLERS) % 1;
    const goal = company((i * 3) % COMPANY_COUNT);
    for (let tail = 0; tail < 9; tail++) {
      const p = progress - tail * 0.006;
      if (p < 0) break;
      const radius =
        p < 0.35
          ? STUDENTS + (0.1 - STUDENTS) * smooth(p / 0.35)
          : p < 0.7
            ? 0.1 + (COMPANIES - 0.1) * smooth((p - 0.35) / 0.35)
            : COMPANIES + (ALUMNI - COMPANIES) * smooth((p - 0.7) / 0.3);
      const angle = goal + (p < 0.35 ? (0.35 - p) * 5 : 0) + Math.max(p - 0.7, 0) * 1.6;
      dot(stage, ...at(radius, angle), 2.6 - tail * 0.2, SIGNAL, (1 - tail / 9) * smooth(progress * 12) * smooth((1 - progress) * 12) * (told ? 0.3 : 1));
    }
  }

  ball(stage, cx, cy, size * 0.15, 210, time * 0.35, LIGHT);
  const tone = (i: number) => (told ? (Math.round(step) === i ? SIGNAL : "#a8a498") : i === 3 ? SIGNAL : LIGHT);
  label(stage, "Placement office", cx, cy - size * 0.15 - 18, tone(1));
  label(stage, "Students", ...at(STUDENTS, Math.PI / 2), tone(0));
  const show = (radius: number) => (at(radius, Math.PI / 2)[1] < height - 12 ? 1 : 0);
  label(stage, "Companies", ...at(COMPANIES, Math.PI / 2), tone(2), "center", show(COMPANIES));
  label(stage, "Alumni", ...at(ALUMNI, Math.PI / 2), tone(3), "center", show(ALUMNI));
  if (told) {
    // One student makes the whole trip.
    const place = (s: number) => {
      const radius =
        s < 1
          ? STUDENTS * (1 - smooth(s))
          : s < 2
            ? COMPANIES * smooth(s - 1)
            : COMPANIES + (ALUMNI - COMPANIES) * smooth(s - 2);
      return at(radius, company(0) + (1 - Math.min(s, 1)) * 1.5 + Math.max(s - 2, 0) * 1.1);
    };
    for (let tail = 14; tail > 0; tail--) {
      if (step - tail * 0.03 > 0) dot(stage, ...place(step - tail * 0.03), 5 - tail * 0.28, SIGNAL, 0.7 - tail * 0.045);
    }
    const [x, y] = place(step);
    dot(stage, x, y, 6, SIGNAL, 1);
    for (let ring = 0; ring < 2; ring++) {
      const grow = (time * 0.55 + ring / 2) % 1;
      for (let i = 0; i < 26; i++) {
        const angle = (i / 26) * TAU;
        dot(stage, x + Math.cos(angle) * (9 + grow * 24), y + Math.sin(angle) * (9 + grow * 24), 1.1, SIGNAL, (1 - grow) * 0.8);
      }
    }
  }
}

/** Skillnox.AI: an interviewer that asks, listens and scores. */
function voice(stage: Stage) {
  const { width, height, time, wide } = stage;
  const { step } = stage;
  const told = step !== undefined;
  const cx = width * (wide ? (told ? 0.33 : 0.37) : 0.5);
  const cy = height * (told ? 0.5 : 0.48);
  const radius = Math.min(width * 0.2, height * (told ? 0.31 : 0.27));
  const beat = time % 10;
  const near = Math.round(step ?? 0);
  const part = told ? [0, 1, 0, 2][near] : beat < 3.4 ? 0 : beat < 7 ? 1 : 2;
  const partEnd = [3.4, 7, 10][part];
  const partStart = [0, 3.4, 7][part];
  const level =
    (told ? smooth(1 - Math.abs(step - near) * 2) : smooth((beat - partStart) * 2.5) * smooth((partEnd - beat) * 2.5)) *
    (part === 2 ? 0.12 : 1);
  const color = part === 0 ? SIGNAL : LIGHT;

  // Speech spreads out from the interviewer, or runs in towards it.
  const gap = wide ? 8 : 5;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; ; i++) {
      const x = cx + side * (radius * 1.3 + i * gap);
      if (x < 0 || x > width) break;
      const flow = i * 0.33 + (part === 0 ? -time : time) * 6;
      const speech = Math.abs(Math.sin(flow) * Math.sin(flow * 0.37 + 1.3) + 0.35 * Math.sin(flow * 1.9));
      const tall = 1 + speech * level * (height * 0.2) * Math.exp(-i * gap * (wide ? 0.0032 : 0.008));
      for (let y = 0; y < tall; y += gap) {
        const alpha = (0.85 - (y / (height * 0.2)) * 0.5) * (1 - (i * gap) / (width * 0.9));
        dot(stage, x, cy - y, 1.6, color, alpha);
        if (y) dot(stage, x, cy + y, 1.6, color, alpha);
      }
    }
  }

  ball(stage, cx, cy, radius, 760, time * 0.25, color, (up, angle) => 1 + 0.13 * (0.25 + level) * Math.sin(up * 5 + time * 3) * Math.sin(angle * 2 + time * 1.4));

  // A follow-up grows out of the answer.
  if (told && near === 2) {
    for (let ring = 0; ring < 3; ring++) {
      const grow = (time * 0.4 + ring / 3) % 1;
      const reach = radius * (1.2 + grow * 0.55);
      for (let i = 0; i < 80; i++) {
        const angle = (i / 80) * TAU;
        dot(stage, cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach, 1.4, SIGNAL, (1 - grow) * 0.7 * level);
      }
    }
  }

  // The score fills a ring.
  const marks = 72;
  const score = told ? smooth((step - 2.5) * 2) * 0.84 : part === 2 ? smooth((beat - 7) / 1.6) * 0.84 * smooth((10 - beat) * 2.5) : 0;
  for (let i = 0; i < marks; i++) {
    const angle = (i / marks) * TAU - Math.PI / 2;
    const lit = i / marks < score;
    dot(stage, cx + Math.cos(angle) * radius * 1.2, cy + Math.sin(angle) * radius * 1.2, lit ? 2.4 : 1, lit ? SIGNAL : LIGHT, lit ? 1 : 0.25);
  }
  if (!told) label(stage, ["Asks a question", "Listens to the answer", "Scores it"][part], cx, cy + radius * 1.2 + 30, part === 1 ? LIGHT : SIGNAL);
}

/** Skillnox: a leaderboard that reorders itself while the exam runs. */
function leaderboard(stage: Stage) {
  const { width, height, time, wide } = stage;
  const { step } = stage;
  const told = step !== undefined;
  const all = told ? smooth(step - 2) : 0;
  const rows = 8;
  const left = width * (wide ? 0.05 : 0.07) + 26;
  const room = width * (wide ? (told ? 0.61 : 0.64) : 0.93) - left;
  const top = height * (wide ? 0.17 : 0.16);
  const space = (height * (wide ? 0.72 : 0.74)) / rows;
  const gap = Math.min(space / 5, 8);
  const score = (i: number, at: number) => 0.56 + 0.2 * Math.sin(at * 0.21 + i * 2.4) + 0.13 * Math.sin(at * 0.37 + i * 4.1) + 0.05 * Math.sin(at * 0.9 + i);
  const scores = Array.from({ length: rows }, (_, i) => score(i, time));

  for (let i = 0; i < rows; i++) {
    // Counting who is just ahead, softly, makes rows glide past each other instead of jumping.
    let place = 0;
    for (let k = 0; k < rows; k++) if (k !== i) place += smooth((scores[k] - scores[i]) / 0.05 + 0.5);
    const y = top + place * space;
    const leading = clamp(1 - place);
    // In the last step every request gets its answer, so every row fills.
    const long = (scores[i] + (1 - scores[i]) * all) * room;
    for (let x = 0; x < room; x += gap) {
      const filled = x < long;
      const head = filled && x > long - gap * 5 && all < 0.5;
      const wave = told && step > 1.5 && step < 2.6 ? Math.max(1 - Math.abs(((time * 0.42) % 1.3) * room - x) / 60, 0) : 0;
      for (let line = 0; line < 3; line++) {
        let dx = left + x + (line % 2) * gap * 0.5;
        let dy = y + (line - 1) * gap * 0.87;
        let size = filled ? gap * 0.29 : 0.7;
        let alpha = filled ? 0.5 + 0.5 * leading + (head ? 0.3 : 0) + 0.12 * Math.sin(x * 0.03 - time * 4) : 0.14;
        let color = leading > 0.5 || head || wave > 0.35 ? SIGNAL : LIGHT;
        if (told && step < 1) {
          // Before the ranking there is a crowd, streaming in from both sides.
          const seed = i * 977 + Math.round(x / gap) * 13 + line * 3.7;
          const settled = smooth(step * 1.7 - chance(seed + 5) * 0.7);
          const side = chance(seed) < 0.5 ? -1 : 1;
          const come = (chance(seed + 1) + time * (0.04 + chance(seed + 2) * 0.05)) % 1;
          const middle = left + room / 2;
          const crowdX = middle + side * (1 - come * 1.2) * (room / 2 + 40);
          const crowdY = height * 0.5 + (chance(seed + 3) - 0.5) * height * (0.5 + 0.45 * (1 - come) ** 2);
          dx = crowdX + (dx - crowdX) * settled;
          dy = crowdY + (dy - crowdY) * settled;
          size = 0.8 + chance(seed + 4) * 1.4 + (size - 0.8 - chance(seed + 4) * 1.4) * settled;
          alpha = smooth(come * 6) * smooth((1 - come) * 6) * 0.75 * (1 - settled) + alpha * settled;
          if (settled < 0.5) color = chance(seed + 6) < 0.12 ? SIGNAL : LIGHT;
        }
        dot(stage, dx, dy, size, color, alpha + wave * 0.5);
      }
    }
  }
  const labels = told ? smooth(step * 3 - 2) * (1 - all) : 1;
  for (let i = 0; i < rows; i++) label(stage, String(i + 1), left - 18, top + i * space, i ? "#a8a498" : SIGNAL, "right", labels);
  label(stage, "Live leaderboard", left, top - space * 0.75, LIGHT, "left", labels);
}

export const drawings: Record<CaseStudy["slug"], { draw: (stage: Stage) => void; description: string; still: number }> = {
  "skillnox-ai": { draw: voice, description: "Illustration: a voice made of dots asks a question, listens to the answer, then scores it", still: 1.4 },
  skillnox: { draw: leaderboard, description: "Illustration: a leaderboard made of dots, changing order as scores come in", still: 6 },
  kitaghire: { draw: network, description: "Illustration: students move through the placement office to companies, then join the alumni", still: 6 },
};
