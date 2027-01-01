// what the project windows share: the amber tube.
const GLASS = [17, 11, 0], AMBER = [255, 171, 0], PALE = [255, 236, 190];
export const INK = new Uint32Array(256).map((_, i) => {   // 0..200 glass to amber, on to pale at 255
  const [a, b, t] = i <= 200 ? [GLASS, AMBER, i / 200] : [AMBER, PALE, (i - 200) / 55];
  const [r, g, u] = a.map((v, k) => Math.round(v + (b[k] - v) * t));
  return (255 << 24 | u << 16 | g << 8 | r) >>> 0;
});
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
