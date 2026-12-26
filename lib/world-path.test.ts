import { readFileSync } from "node:fs";
import path from "node:path";
import { holds, reading, STOPS, travel } from "./world-path";

const screen = 800;
const heights = [800, 1500, 1500, 1500, 2900, 2600, 1900, 900, 1400, 1100];
const sections = heights.map((height, i) => {
  const top = heights.slice(0, i).reduce((sum, value) => sum + value, 0);
  return { top, bottom: top + height };
});
const page = sections.at(-1)!.bottom;
const stops = holds(sections, screen, page - screen);

describe("camera path", () => {
  it("starts at the portrait and ends at the last stop", () => {
    expect(travel(0, stops)).toBe(0);
    expect(travel(page - screen, stops)).toBeCloseTo(STOPS.length - 1, 1);
  });

  it("only moves forwards, without jumps", () => {
    let before = 0;
    for (let scroll = 0; scroll <= page - screen; scroll += 5) {
      const now = travel(scroll, stops);
      expect(now).toBeGreaterThanOrEqual(before - 1e-9);
      expect(now - before).toBeLessThan(0.08);
      before = now;
    }
  });

  it("stays at a project while its section is pinned", () => {
    for (const i of [1, 2, 3]) {
      expect(travel(sections[i].top, stops)).toBeCloseTo(i, 1);
      expect(travel(sections[i].bottom - screen, stops)).toBeCloseTo(i, 1);
    }
  });

  it("reports how much of a section has been read", () => {
    const last = STOPS.length - 1;
    expect(reading(travel(stops[5][0], stops), 5, last)).toBeCloseTo(0);
    expect(reading(travel((stops[5][0] + stops[5][1]) / 2, stops), 5, last)).toBeCloseTo(0.5);
    expect(reading(travel(stops[6][0], stops), 5, last)).toBe(1);
  });

  it("copes with sections shorter than the screen", () => {
    const short = holds([{ top: 0, bottom: 300 }, { top: 300, bottom: 400 }, { top: 400, bottom: 900 }], screen, 100);
    for (let i = 1; i < short.length; i++) expect(short[i][0]).toBeGreaterThan(short[i - 1][1]);
    expect(Number.isFinite(travel(50, short))).toBe(true);
  });
});

describe("page order", () => {
  it("has the sections in the order the camera visits them, and in the menu's order", () => {
    const read = (file: string) => readFileSync(path.join(process.cwd(), "app", file), "utf8");
    const order = [...read("page.tsx").matchAll(/<(\w+)Section \/>/g)].map(([, name]) => name.toLowerCase());
    expect(order).toEqual(["hero", "work", "skills", "experience", "credentials", "about", "contact"]);
    const menu = [...read("components/navbar.tsx").matchAll(/name: "(\w+)", href: "\/#(\w+)" \}/g)].map(([, , id]) => id);
    expect(menu.slice(0, 5)).toEqual(["work", "skills", "experience", "about", "contact"]);
  });
});
