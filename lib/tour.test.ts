import { glide, isFling, nextStop, previousStop, tourStops } from "./tour";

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

  it("goes back one stop at a time, to the top from the first, and not from further down", () => {
    const stops = [1050, 2050, 3050, 4100];
    expect(previousStop(stops, 4100)).toBe(3050);
    expect(previousStop(stops, 3050)).toBe(2050);
    expect(previousStop(stops, 2200)).toBe(1050);
    expect(previousStop(stops, 1050)).toBe(0);
    expect(previousStop(stops, 0)).toBeUndefined();
    expect(previousStop(stops, 5000)).toBeUndefined();
    expect(previousStop([], 500)).toBeUndefined();
  });

  it("travels from start to end without turning back", () => {
    const way = Array.from({ length: 21 }, (_, i) => glide(i / 20));
    expect(way[0]).toBe(0);
    expect(way[20]).toBe(1);
    expect(way.every((at, i) => i === 0 || at > way[i - 1])).toBe(true);
  });

  it("starts only for a fast flick, and knows its direction", () => {
    const start = [{ y: 600, time: 0 }];
    expect(isFling(start, { y: 400, time: 90 })).toBe(1);
    expect(isFling(start, { y: 400, time: 250 })).toBe(0);
    expect(isFling(start, { y: 800, time: 90 })).toBe(-1);
    // A long drag that ends slowly, and one that ends with a flick.
    expect(isFling([...start, { y: 420, time: 600 }], { y: 400, time: 800 })).toBe(0);
    expect(isFling([...start, { y: 560, time: 600 }], { y: 300, time: 700 })).toBe(1);
    expect(isFling([], { y: 0, time: 10 })).toBe(0);
  });
});
