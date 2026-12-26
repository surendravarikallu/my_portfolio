import { createCrossings } from "./crossings";

describe("crossings", () => {
  it("reports each step once on the way up, and again after going back", () => {
    const seen: number[] = [];
    const look = createCrossings([0.2, 0.4, 0.6]);
    for (const value of [0, 0.1, 0.25, 0.3, 0.65, 0.65, 0.1, 0.25]) look(value, (i) => seen.push(i));
    expect(seen).toEqual([0, 1, 2, 0]);
  });

  it("stays quiet about steps that were already behind", () => {
    const seen: number[] = [];
    const look = createCrossings([0.2, 0.4]);
    look(0.3, (i) => seen.push(i));
    look(0.5, (i) => seen.push(i));
    expect(seen).toEqual([1]);
  });
});
