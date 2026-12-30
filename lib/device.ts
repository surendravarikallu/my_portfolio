/** True for phones and computers that are likely to struggle with constant animation. */
export function isLowPower() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return Boolean(nav.connection?.saveData) || (nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2;
}

const lessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)");

/** True when the visitor's system asks for less motion. */
export const prefersLessMotion = () => lessMotion().matches;

export function watchMotion(listener: () => void) {
  const setting = lessMotion();
  setting.addEventListener("change", listener);
  return () => setting.removeEventListener("change", listener);
}

/** Checks WebGL support, and whether a real graphics chip is behind it. */
export function checkGraphics(): "none" | "software" | "hardware" {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return "none";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software|basic render/i.test(name) ? "software" : "hardware";
  } catch {
    return "none";
  }
}
