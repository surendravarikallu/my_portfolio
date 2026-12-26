/** Stops along the hall on the home page, in page order. Each matches a `data-world` attribute on the page. */
export const STOPS = ["portrait", "skillnox-ai", "skillnox", "kitaghire", "more", "skills", "experience", "credentials", "about", "contact"] as const;
export type Stop = (typeof STOPS)[number];

/** How far the camera creeps while a section is being read, as a share of the way to the next stop. */
const DRIFT = 0.08;

export interface Section {
  top: number;
  bottom: number;
}

/** Scroll positions between which the camera stays at each stop. They never overlap, and the last is always reachable. */
export function holds(sections: Section[], screen: number, maxScroll: number) {
  let earliest = 0;
  return sections.map(({ top, bottom }, i) => {
    const start = i === 0 ? 0 : Math.max(Math.min(top - screen * 0.12, maxScroll), earliest);
    const end = i === 0 ? Math.max(bottom - screen * 0.95, 0) : Math.max(bottom - screen * 0.95, start);
    earliest = end + 1;
    return [start, end] as const;
  });
}

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** Where the camera is for a scroll position: 0 at the first stop, 1 at the second, and between them on the way. */
export function travel(scroll: number, stops: readonly (readonly [number, number])[]) {
  const last = stops.length - 1;
  for (let i = 0; i <= last; i++) {
    const [start, end] = stops[i];
    const arrive = i === 0 ? 0 : i - DRIFT / 2;
    const leave = i === last ? i : i + DRIFT / 2;
    if (scroll <= end || i === last) {
      const read = end > start ? clamp((scroll - start) / (end - start)) : 1;
      return arrive + (leave - arrive) * read;
    }
    const next = stops[i + 1][0];
    if (scroll < next) {
      const t = clamp((scroll - end) / (next - end));
      return leave + (i + 1 - DRIFT / 2 - leave) * t * t * (3 - 2 * t);
    }
  }
  return last;
}

/** How far through a stop's section the reader is, from 0 to 1, for a position from `travel`. */
export function reading(at: number, i: number, last: number) {
  const arrive = i === 0 ? 0 : i - DRIFT / 2;
  const leave = i === last ? i : i + DRIFT / 2;
  return clamp((at - arrive) / (leave - arrive));
}
