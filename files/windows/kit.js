// the pen behind the cards on the home page and the games' little screen: square dots, five shades.
const shades = (list) => list.map((v) => { const n = parseInt(v.slice(1), 16); return (255 << 24 | (n & 255) << 16 | n & 0xFF00 | n >> 16) >>> 0; });
// dark, dim, half, bright, and pale for what is happening right now
export const GREEN = shades(["#041107", "#0D3B1B", "#1C8A3B", "#3DFF6F", "#DCFFE4"]), AMBER = shades(["#110B00", "#3D2900", "#996700", "#FFAB00", "#FFECBE"]), RED = shades(["#110300", "#4A0E00", "#A82000", "#FF3100", "#FFD9C4"]);
export let W = 0, H = 0, dots, ink;
export const aim = (w, h, d, shade) => { W = w; H = h; dots = d; ink = shade; };   // whoever draws says where, every time: all of them share this
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// letters, three by five
const TYPE = { ",": "00024", ":": "02020", "/": "11244", A: "25755", B: "65656", C: "34443", D: "65556", E: "74647", F: "74644", G: "34553", H: "55755", I: "72227", K: "55655", L: "44447", M: "57755", N: "65555", O: "25552", P: "65644", R: "65655", S: "34216", T: "72222", U: "55557", V: "55522", W: "55775", X: "55255", Y: "55222", Z: "71247", 0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71111", 8: "75757", 9: "75717", "!": "22202", "?": "71202", "#": "57575", ".": "00002", "+": "02720", "-": "00700", ">": "42124", "%": "51245", "*": "05250", "^": "25000", "~": "03600", "=": "07070" };
const { floor, sin, cos, abs, min, max, hypot, round, PI } = Math;
export const hash = (a, c = 0) => { const n = sin(a * 127.1 + c * 311.7) * 43758.5453; return n - floor(n); };
export const mod = (a, n) => ((a % n) + n) % n;
export const dot = (x, y, c) => { x = floor(x); y = floor(y); if (x >= 0 && y >= 0 && x < W && y < H) dots[y * W + x] = ink[c]; };
export const box = (x, y, w, h, c) => { x = round(x); y = round(y); for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) dot(u, v, c); };
export const frame = (x, y, w, h, c) => { box(x, y, w, 1, c); box(x, y + h - 1, w, 1, c); box(x, y, 1, h, c); box(x + w - 1, y, 1, h, c); };
export const line = (x, y, u, v, c, skip = 1) => { const n = max(1, ceilish(max(abs(u - x), abs(v - y)))); for (let i = 0; i <= n; i += skip) dot(x + (u - x) * i / n, y + (v - y) * i / n, c); };
export const ceilish = (v) => floor(v + 0.999);
export const disc = (x, y, r, c) => { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= r * r + r * 0.5) dot(x + u, y + v, c); };
export const ring = (x, y, r, c, n = r * 7) => { for (let i = 0; i < n; i++) dot(x + cos(i / n * 2 * PI) * r + 0.5, y + sin(i / n * 2 * PI) * r + 0.5, c); };
export const haze = (x, y, w, h, v, c) => { x = round(x); y = round(y); const f = typeof v === "function"; for (let b = max(0, y); b < min(H, y + h); b++) for (let a = max(0, x); a < min(W, x + w); a++) if ((f ? v(a, b) : v) > (BAYER[(b & 3) * 4 + (a & 3)] + 0.5) / 16) dot(a, b, c); };
export const art = (rows, x, y, flip, k = 1) => { rows = rows.split("/"); rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== ".") box(floor(x) + (flip ? r.length - 1 - i : i) * k, floor(y) + j * k, k, k, +r[i]); }); };
export const say = (text, x, y, c) => { for (const k of String(text)) { if (k === "@") art(".111./1.1.1/1.111/1..../.111.".replace(/1/g, c), x - 1, y); if (k === "#") art(".1.1./11111/.1.1./11111/.1.1.".replace(/1/g, c), x - 1, y); const g = k !== "#" && TYPE[k]; if (g) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j] & 4 >> i) dot(x + i, y + j, c); x += 4; } };
