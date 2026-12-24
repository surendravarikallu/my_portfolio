import { journeyStep } from "./journey";

describe("journeyStep", () => {
  it("starts at the first step and ends on the last", () => {
    expect(journeyStep(-1, 4)).toBe(0);
    expect(journeyStep(0, 4)).toBe(0);
    expect(journeyStep(1, 4)).toBe(3);
    expect(journeyStep(2, 4)).toBe(3);
  });

  it("holds each step so its text can be read", () => {
    for (let i = 0; i < 4; i++) expect(journeyStep((i + 0.4) / 4, 4)).toBe(i);
  });

  it("never moves backwards while scrolling down", () => {
    let last = 0;
    for (let p = 0; p <= 1; p += 0.01) {
      const now = journeyStep(p, 4);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
  });
});
