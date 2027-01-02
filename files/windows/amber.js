// what the project windows share: the amber tube.
const GLASS = [17, 11, 0], AMBER = [255, 171, 0], PALE = [255, 236, 190];
export const INK = new Uint32Array(256).map((_, i) => {   // 0..200 glass to amber, on to pale at 255
  const [a, b, t] = i <= 200 ? [GLASS, AMBER, i / 200] : [AMBER, PALE, (i - 200) / 55];
  const [r, g, u] = a.map((v, k) => Math.round(v + (b[k] - v) * t));
  return (255 << 24 | u << 16 | g << 8 | r) >>> 0;
});
// letters as sharp as the page's own: the dots are 1 to 1, these are drawn for the screen it is on
export function sharp(canvas) {
  const over = document.createElement("canvas"), c = over.getContext("2d"); over.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;image-rendering:auto"; canvas.after(over);
  return Object.assign((W, H) => { const k = Math.max(1, devicePixelRatio), w = Math.round(W * k), h = Math.round(H * k); if (over.width !== w || over.height !== h) { over.width = w; over.height = h; over.style.width = W + "px"; over.style.height = H + "px"; } c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(k, 0, 0, k, 0, 0); return c; }, { remove() { over.remove(); } });
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
