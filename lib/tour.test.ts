import { isFling, nextStop, tourStops } from "./tour";

describe("project tour", () => {
  it("stops in the middle of each project's hold and ends at the next section", () => {
    expect(tourStops(800, 3000, 3, 4100)).toEqual([1050, 2050, 3050, 4100]);
  });

  it("goes one stop at a time, and nowhere after the last", () => {
    const stops = [1050, 2050, 3050, 4100];
    expect(nextStop(stops, 0)).toBe(1050);
    expect(nextStop(stops, 1050)).toBe(2050);
    // The first project is already on screen here, so it is not the next one.
    expect(nextStop(stops, 800)).toBe(2050);
    expect(nextStop(stops, 3050)).toBe(4100);
    expect(nextStop(stops, 4100)).toBeUndefined();
    expect(nextStop([], 0)).toBeUndefined();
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
