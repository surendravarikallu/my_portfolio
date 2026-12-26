import { isFling, tourStops } from "./tour";

describe("project tour", () => {
  it("pauses in the middle of each project's hold and ends at the next section", () => {
    expect(tourStops(800, 3000, 3, 4100)).toEqual([1050, 2050, 3050, 4100]);
  });

  it("starts only for a fast flick upwards", () => {
    const start = [{ y: 600, time: 0 }];
    expect(isFling(start, { y: 400, time: 90 })).toBe(true);
    expect(isFling(start, { y: 400, time: 250 })).toBe(false);
    expect(isFling(start, { y: 800, time: 90 })).toBe(false);
    // A long drag that ends slowly, and one that ends with a flick.
    expect(isFling([...start, { y: 420, time: 600 }], { y: 400, time: 800 })).toBe(false);
    expect(isFling([...start, { y: 560, time: 600 }], { y: 300, time: 700 })).toBe(true);
    expect(isFling([], { y: 0, time: 10 })).toBe(false);
  });
});
