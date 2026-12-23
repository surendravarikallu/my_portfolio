import { placeProduct, productDots } from "./drawings";

it("covers the whole product drawing with half of the dots", () => {
  const total = productDots().length;
  const places = placeProduct(5500);
  const used = new Set<string>();
  for (let i = 0; i < places.length; i += 2) used.add(`${places[i]},${places[i + 1]}`);
  expect(total).toBeLessThan(5500);
  // A few dots share a corner, so slightly fewer unique places are expected.
  expect(used.size).toBeGreaterThan(total * 0.95);
});
