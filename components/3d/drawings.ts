/** The graduation year in the display font, on an even grid. Returns x and y for each dot, in scene units. */
export function sampleYear(count: number, family: string, gap: number) {
  const width = 480;
  const height = 200;
  const unitsWide = 4.5;
  const places = new Float32Array(count * 2);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return places;
  pen.font = `700 190px ${family}`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText("2027", width / 2, height / 2, width);

  const pixels = pen.getImageData(0, 0, width, height).data;
  const scale = width / unitsWide;
  const filled: [number, number][] = [];
  for (let row = 0; row * gap * 0.87 * scale < height; row++) {
    for (let x = (row % 2) * 0.5 * gap * scale; x < width; x += gap * scale) {
      const y = row * gap * 0.87 * scale;
      if (pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 128) filled.push([x, y]);
    }
  }
  for (let i = 0; i < count && filled.length; i++) {
    const [x, y] = filled[i % filled.length];
    places[i * 2] = (x - width / 2) / scale;
    places[i * 2 + 1] = (height / 2 - y) / scale;
  }
  return places;
}

/** One product: an app screen, connected to the server and the database behind it. */
export function productDots() {
  const dots: [number, number][] = [];
  const LINE = 4.6; // space between dots along a line
  const FILL = 6.4; // space between dots inside a solid shape

  const line = (x1: number, y1: number, x2: number, y2: number) => {
    const steps = Math.max(Math.round(Math.hypot(x2 - x1, y2 - y1) / LINE), 1);
    for (let i = 0; i <= steps; i++) dots.push([x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps]);
  };
  const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number) => {
    const steps = Math.round((Math.abs(to - from) * Math.sqrt((rx * rx + ry * ry) / 2)) / LINE);
    for (let i = 0; i <= steps; i++) {
      const angle = from + ((to - from) * i) / steps;
      dots.push([x + Math.cos(angle) * rx, y + Math.sin(angle) * ry]);
    }
  };
  const box = (x: number, y: number, w: number, h: number, r: number) => {
    line(x + r, y, x + w - r, y);
    line(x + r, y + h, x + w - r, y + h);
    line(x, y + r, x, y + h - r);
    line(x + w, y + r, x + w, y + h - r);
    arc(x + r, y + r, r, r, Math.PI, Math.PI * 1.5);
    arc(x + w - r, y + r, r, r, Math.PI * 1.5, Math.PI * 2);
    arc(x + w - r, y + h - r, r, r, 0, Math.PI / 2);
    arc(x + r, y + h - r, r, r, Math.PI / 2, Math.PI);
  };
  /** A solid block, given as columns and rows of dots. */
  const block = (x: number, y: number, columns: number, rows: number) => {
    for (let row = 0; row < rows; row++)
      for (let column = 0; column < columns; column++) dots.push([x + column * FILL, y + row * FILL]);
  };
  const light = (x: number, y: number) => {
    dots.push([x, y]);
    arc(x, y, 6, 6, 0, Math.PI * 2);
  };

  // App screen: window, menu, heading, text and a chart.
  box(50, 20, 800, 460, 28);
  line(50, 88, 850, 88);
  line(232, 88, 232, 480);
  [92, 120, 148].forEach((x) => light(x, 54));
  [126, 172, 218, 264].forEach((y, i) => block(88, y, i === 0 ? 18 : 14, i === 0 ? 3 : 2));
  block(276, 124, 46, 5);
  block(276, 180, 80, 2);
  block(276, 208, 62, 2);
  [11, 17, 14, 23, 19, 28, 33].forEach((rows, i) => block(276 + i * 77, 450 - rows * FILL, 8, rows));

  // Connections.
  line(450, 480, 450, 536);
  line(240, 536, 670, 536);
  line(240, 536, 240, 592);
  line(670, 536, 670, 588);
  line(410, 710, 518, 710);

  // Server: three rack units with lights and vents.
  [592, 676, 760].forEach((y) => {
    box(70, y, 340, 68, 14);
    light(106, y + 34);
    light(134, y + 34);
    block(214, y + 24, 25, 1);
    block(214, y + 34, 25, 1);
    block(214, y + 44, 25, 1);
  });

  // Database: a cylinder with three bands.
  arc(670, 624, 152, 36, 0, Math.PI * 2);
  [682, 740, 798].forEach((y) => arc(670, y, 152, 36, 0, Math.PI));
  line(518, 624, 518, 798);
  line(822, 624, 822, 798);
  return dots;
}

/** Shares out the dots over the drawing, so that even half of them cover all of it. */
export function placeProduct(count: number) {
  const dots = productDots();
  const places = new Float32Array(count * 2);
  // Stepping by a number with no common factor visits every place in a mixed order.
  let step = Math.floor(dots.length * 0.618);
  const shared = (a: number, b: number): number => (b ? shared(b, a % b) : a);
  while (shared(step, dots.length) !== 1) step++;
  for (let i = 0; i < count; i++) {
    const [x, y] = dots[(i * step) % dots.length];
    places[i * 2] = ((x - 450) / 900) * 4.6;
    places[i * 2 + 1] = ((430 - y) / 900) * 4.6;
  }
  return places;
}
