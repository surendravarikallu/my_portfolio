import { createSpeedCheck, qualities } from "./quality";

function run(gap: number, frames: number) {
  let slow = 0;
  const check = createSpeedCheck(() => slow++);
  for (let i = 1; i <= frames; i++) check(1000 + i * gap);
  return slow;
}

describe("speed check", () => {
  it("leaves smooth devices alone", () => {
    expect(run(16.7, 600)).toBe(0);
    expect(run(8.3, 600)).toBe(0);
  });

  it("steps down on slow devices", () => {
    expect(run(40, 200)).toBeGreaterThan(0);
  });

  it("ignores a hidden tab", () => {
    expect(run(1000, 200)).toBe(0);
  });
});

it("only gets lighter down the list", () => {
  for (let i = 1; i < qualities.length; i++) {
    expect(qualities[i].dpr).toBeLessThanOrEqual(qualities[i - 1].dpr);
    expect(qualities[i].dots).toBeLessThanOrEqual(qualities[i - 1].dots);
    expect(qualities[i].interval).toBeGreaterThanOrEqual(qualities[i - 1].interval);
  }
});
