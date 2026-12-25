// The drawing engine behind the three landing pages: an orthographic projection on a canvas, painted
// back to front. Everything is a pure function of T, the section the reader is at plus how far through it.
import { MARK, sigil, signal } from "./sigil.js";
// ink, muted, unlit dot, panel, object top, object side, object edge, live, screen shell, shadow
const THEMES = {
  light: [
    "#111114",
    "#5b5b66",
    "#d4d4da",
    "#ffffff",
    "#fcfcfd",
    "#e9e9ec",
    "#bdbdc6",
    "#059669",
    "#f1f1f3",
    "rgba(17,17,20,.17)",
  ],
  dark: [
    "#f2f2f5",
    "#a0a0aa",
    "#3a3a42",
    "#0b0b0c",
    "#1c1c20",
    "#121215",
    "#575760",
    "#10b981",
    "#070708",
    "rgba(0,0,0,.75)",
  ],
};
let INK, MUTE, FAINT, PAPER, TOP, SIDE, EDGE, LIVE, SHELL, SHADOW;
const root = document.documentElement;
function palette() {
  [INK, MUTE, FAINT, PAPER, TOP, SIDE, EDGE, LIVE, SHELL, SHADOW] =
    THEMES[root.dataset.theme === "light" ? "light" : "dark"];
}
palette();
new MutationObserver(palette).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
const cv = document.getElementById("c"),
  g = cv.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const D = Math.PI / 180,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a)),
  io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out = (t) => 1 - Math.pow(1 - t, 4);
const S = (t, a, b) => io(seg(t, a, b));
const YAW = 35 * D,
  at = (u, v) => [u * Math.cos(YAW) + v * Math.sin(YAW), -u * Math.sin(YAW) + v * Math.cos(YAW)];
const add = (p, x, y) => [p[0] + x, p[1] + y];
// ---- camera: T is "section index + progress through it"
//      T, target, z, pitch, yaw, span w, span h
let PAGE;
let W = 0,
  H = 0,
  cam = {},
  mx = 0,
  my = 0,
  smx = 0,
  smy = 0,
  Q = [];
function setCam(T) {
  const CAM = (innerWidth <= 820 && PAGE.narrow) || PAGE.cam;
  let i = 0;
  while (i < CAM.length - 2 && T > CAM[i + 1][0]) i++;
  const a = CAM[i],
    b = CAM[i + 1],
    t = io(seg(T, a[0], b[0])),
    narrow = W <= 820,
    L = (k) => Math.exp(lerp(Math.log(a[k]), Math.log(b[k]), t));
  const aw = narrow ? W * 0.86 : W * 0.55,
    ah = narrow ? H * 0.47 : H * 0.84;
  const hero = PAGE.top ? 1 - S(T, 0.1, 0.7) : 0,
    sway = PAGE.sway ? PAGE.sway(T) : 1;
  const yaw = (lerp(a[4], b[4], t) + smx * 7 * sway) * D,
    ph = (lerp(a[3], b[3], t) - smy * 3 * sway) * D;
  cam = {
    x: lerp(a[1][0], b[1][0], t),
    y: lerp(a[1][1], b[1][1], t),
    z: lerp(a[2], b[2], t),
    s: Math.min(aw / L(5), ah / L(6)),
    c: Math.cos(yaw),
    n: Math.sin(yaw),
    sp: Math.sin(ph),
    cp: Math.cos(ph),
    ox: narrow ? W * lerp(0.47, 0.5, hero) : W * 0.68,
    oy: narrow ? H * lerp(0.36, 0.3, hero) : H * 0.52,
    narrow,
  };
}
const P = (x, y, z = 0) => {
  x -= cam.x;
  y -= cam.y;
  z -= cam.z;
  const u = x * cam.c - y * cam.n,
    v = x * cam.n + y * cam.c;
  return [cam.ox + u * cam.s, cam.oy + (v * cam.sp - z * cam.cp) * cam.s];
};
const depth = (x, y, z = 0) => (x * cam.n + y * cam.c) * cam.cp + z * cam.sp;
const put = (layer, d, fn) => Q.push([layer, d, fn]);
// ---- pen
function pen(pts, o = {}) {
  const { close = true, p = 1, w = 1.1, c = EDGE, dash, a = 1, fill } = o;
  if (p <= 0 || a <= 0) return;
  const base = g.globalAlpha;
  g.beginPath();
  pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  if (close) g.closePath();
  if (fill) {
    g.globalAlpha = base * a * seg(p, 0.45, 1);
    g.fillStyle = fill;
    g.fill();
  }
  g.lineWidth = w;
  g.strokeStyle = c;
  g.lineJoin = "round";
  g.lineCap = dash ? "butt" : "round";
  if (dash) {
    g.globalAlpha = base * a * p;
    g.setLineDash(dash);
  } else {
    g.globalAlpha = base * a;
    if (p < 1) {
      let l = 0;
      for (let i = 1; i < pts.length + (close ? 1 : 0); i++) {
        const m = pts[i - 1],
          n = pts[i % pts.length];
        l += Math.hypot(n[0] - m[0], n[1] - m[1]);
      }
      g.setLineDash([l * p, l + 1]);
    } else g.setLineDash([]);
  }
  if (w) g.stroke();
  g.setLineDash([]);
  g.globalAlpha = base;
}
function hull(ps) {
  ps = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
    h = (q) => {
      const r = [];
      for (const p of q) {
        while (r.length > 1 && x(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop();
        r.push(p);
      }
      r.pop();
      return r;
    };
  return h(ps).concat(h(ps.reverse()));
}
// a rounded footprint; `key` cuts one corner straight, so an agent and its socket match one way round
function foot(x, y, w, d, r, key) {
  const o = [],
    a = w / 2,
    b = d / 2;
  [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ].forEach(([i, j], k) => {
    if (key && k === 0) {
      const c = r * 1.35;
      o.push([x + a, y + b - c], [x + a - c, y + b]);
      return;
    }
    for (let n = 0; n <= 7; n++) {
      const t = (k * 90 + (n * 90) / 7) * D;
      o.push([x + i * (a - r) + Math.cos(t) * r, y + j * (b - r) + Math.sin(t) * r]);
    }
  });
  return o;
}
// A canvas blurs a shadow anew on every fill, which is most of a frame's cost in some browsers. So each
// footprint is blurred once, flat, and that picture is laid on the floor through the projection.
const shades = new Map(),
  SOFT = 34;
function shade(f, z, a, drop) {
  const xs = f.map((q) => q[0]),
    ys = f.map((q) => q[1]);
  const x = Math.min(...xs),
    y = Math.min(...ys),
    w = Math.max(...xs) - x,
    deep = Math.max(...ys) - y;
  // Seen edge-on, the floor would squash the blur into a hard line. The footprint flattens with the floor;
  // its softness stops at 0.3.
  const flat = Math.max(0.3, cam.sp),
    d = (deep * cam.sp) / flat;
  const key = [SHADOW, Math.round(w / 8), Math.round(d / 8), f.length].join();
  let pic = shades.get(key);
  if (!pic) {
    pic = document.createElement("canvas");
    pic.width = Math.ceil(w + 2 * SOFT);
    pic.height = Math.ceil(d + 2 * SOFT);
    const c = pic.getContext("2d"),
      off = pic.width * 2;
    c.shadowColor = SHADOW;
    c.shadowBlur = 28;
    c.shadowOffsetX = off;
    c.beginPath();
    f.forEach((q) => c.lineTo(q[0] - x + SOFT - off, ((q[1] - y) * d) / deep + SOFT));
    c.fill();
    pic.w = w;
    pic.d = d;
    shades.set(key, pic);
  }
  const mid = P(x + w / 2, y + deep / 2, z),
    u = w / pic.w,
    v = d / pic.d;
  const i = [cam.c * cam.s * u, cam.n * flat * cam.s * u],
    j = [-cam.n * cam.s * v, cam.c * flat * cam.s * v];
  g.save();
  g.globalAlpha *= a;
  g.transform(i[0], i[1], j[0], j[1], mid[0], mid[1] + drop * cam.s);
  g.drawImage(pic, -pic.width / 2, -pic.height / 2);
  g.restore();
}
function prism(f, z, h, o = {}) {
  const b = f.map((q) => P(q[0], q[1], z)),
    t = f.map((q) => P(q[0], q[1], z + h));
  const u = hull(b.concat(t)),
    p = o.p ?? 1;
  if (o.shade && p > 0.5) {
    shade(f, z, seg(p, 0.5, 1), o.shade === 2 ? 32 : 12);
  }
  pen(u, { ...o, w: 1.1, fill: o.side ?? SIDE });
  pen(t, { ...o, w: 1, fill: o.top ?? TOP });
  return t;
}
function text(s, x, y, o = {}) {
  const { al = "left", a = 1, c = INK, z = 13, b = 550, mono, bare } = o;
  if (a <= 0) return;
  const k = g.globalAlpha;
  g.globalAlpha = k * a;
  g.font = `${b} ${z}px ${mono ? '"JetBrains Mono Variable"' : '"Schibsted Grotesk Variable"'}`;
  g.textAlign = al;
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = 5;
  g.strokeStyle = PAPER;
  if (!bare) g.strokeText(s, x, y);
  g.fillStyle = c;
  g.fillText(s, x, y);
  g.globalAlpha = k;
}
function leader(p, dx, dy, run, title, sub, a, mono, live) {
  if (a <= 0) return;
  const e = [p[0] + dx * a, p[1] + dy * a],
    f = [e[0] + run * a, e[1]],
    s = Math.sign(run);
  pen([p, e, f], { close: false, w: 1.2, c: MUTE, a });
  g.beginPath();
  g.arc(p[0], p[1], 2.5, 0, 7);
  g.fillStyle = MUTE;
  const k = g.globalAlpha;
  g.globalAlpha = k * a;
  g.fill();
  g.globalAlpha = k;
  const al = s > 0 ? "left" : "right",
    x = f[0] + 7 * s,
    o = seg(a, 0.5, 1);
  text(title, x, f[1] - (sub ? 8 : 0), { al, a: o, mono, z: mono ? 12 : 13 });
  if (sub) {
    if (live) {
      g.globalAlpha = k * o;
      g.fillStyle = LIVE;
      g.beginPath();
      g.arc(x + 4, f[1] + 10, 3.5, 0, 7);
      g.fill();
      g.globalAlpha = k;
    }
    text(sub, x + (live ? 14 : 0), f[1] + 10, {
      al,
      a: o,
      c: live ? LIVE : MUTE,
      z: live ? 11.5 : 12.5,
      b: 420,
      mono: live,
    });
  }
}
// ---- the agent
const FACES = ["vesper", "research", "nancy", "shen", "ledger", "talos", "mira", "scout"].map(sigil);
const LAYERS = [
  ["Model", "any provider, or a local one"],
  ["Tools", "web, shell, MCP servers"],
  ["Skills", "gets good at your work"],
  ["Memory", "never starts from zero"],
  ["Core", "who it is"],
];
function agent([x, y], z, k, face, o = {}) {
  const { live = 0, ex = 0, p = 1, a = 1, layer = 2, lab = 0, now = 0 } = o;
  if (a <= 0 || p <= 0) return;
  put(layer, depth(x, y, z), () => {
    const ga = g.globalAlpha;
    g.globalAlpha = ga * a;
    const h = 8.4 * k,
      gap = 1.6 * k;
    LAYERS.forEach((L, i) => {
      const zz = z + i * (h + gap) + ex * i * 34 * k,
        core = i === 4,
        pp = clamp(p * 1.6 - i * 0.12);
      const f = foot(x, y, 100 * k, 100 * k, 20 * k, true);
      const top = prism(f, zz, h, { p: pp, top: core ? PAPER : TOP, shade: i === 0 ? (o.fly ? 2 : 1) : 0 });
      if (core && live > 0) {
        const l = top.reduce((n, q, j) => {
          const m = top[(j + 1) % top.length];
          return n + Math.hypot(m[0] - q[0], m[1] - q[1]);
        }, 0);
        g.save();
        g.globalAlpha *= live;
        g.beginPath();
        top.forEach((q, j) => (j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
        g.closePath();
        g.strokeStyle = LIVE;
        g.lineCap = "round";
        if (still.matches) g.lineWidth = 1.4;
        else {
          g.globalAlpha *= 0.3;
          g.lineWidth = 1.2;
          g.stroke();
          g.globalAlpha /= 0.3;
          g.lineWidth = 2;
          g.setLineDash([l * 0.2, l * 0.8]);
          g.lineDashOffset = -now * l * 0.32;
        }
        g.stroke();
        g.restore();
      }
      if (i === 3 && ex > 0.02)
        for (let r = 0; r < 4; r++)
          pen(
            [
              P(x - 30 * k, y - 24 * k + r * 16 * k, zz + h),
              P(x + (r % 2 ? 14 : 30) * k, y - 24 * k + r * 16 * k, zz + h),
            ],
            { close: false, w: 1, a: ex },
          );
      if (i === 2 && ex > 0.02)
        for (let r = 0; r < 3; r++)
          pen(
            foot(x - 26 * k + r * 26 * k, y, 18 * k, 44 * k, 5 * k).map((q) => P(q[0], q[1], zz + h)),
            { w: 1, a: ex },
          );
      if (i === 1 && ex > 0.02)
        for (let r = 0; r < 4; r++)
          pen(
            foot(
              x + (r % 2 ? 20 : -20) * k,
              y + (r > 1 ? 20 : -20) * k,
              26 * k,
              26 * k,
              r === 0 ? 13 * k : 4 * k,
            ).map((q) => P(q[0], q[1], zz + h)),
            { w: 1, a: ex },
          );
      if (i === 0 && ex > 0.02)
        pen(
          foot(x, y, 52 * k, 52 * k, 8 * k).map((q) => P(q[0], q[1], zz + h)),
          { w: 1, a: ex, dash: [4, 3] },
        );
      if (core) {
        const u = 9.3 * k,
          d = seg(p, 0.55, 1),
          F = FACES[face],
          sg = signal(F);
        F.forEach((row, j) =>
          row.forEach((c, m) => {
            const q = P(x + (m - 3.5) * u, y + (j - 3.5) * u, zz + h),
              on = c === 1,
              r = (on ? 3.25 : 0.95) * k * cam.s * d;
            if (r <= 0.15) return;
            g.beginPath();
            g.ellipse(q[0], q[1], r, r * cam.sp, 0, 0, 7);
            g.fillStyle = on ? (sg === j * 8 + m ? mix(INK, LIVE, live) : INK) : FAINT;
            g.fill();
          }),
        );
      }
      if (lab > 0) {
        const q = P(x, y, zz + h / 2),
          e = 70 * k * cam.s,
          l = seg(lab, i * 0.1, 0.55 + i * 0.1);
        leader([q[0] + e * 0.93, q[1]], 0, 0, cam.narrow ? 18 : 54, L[0], cam.narrow ? null : L[1], out(l));
      }
    });
    g.globalAlpha = ga;
  });
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  mix = (a, b, t) => {
    if (t <= 0) return a;
    if (a[0] === "r") return a;
    const m = hex(a),
      n = hex(b[0] === "#" ? b : LIVE);
    const v = m.map((q, i) => Math.round(lerp(q, n[i], t)));
    return "#" + v.map((q) => q.toString(16).padStart(2, "0")).join("");
  };
const socket = ([x, y], z, k, p, a = 1) =>
  pen(
    foot(x, y, 108 * k, 108 * k, 23 * k, true).map((q) => P(q[0], q[1], z)),
    { dash: [4, 4], w: 1, p, a },
  );
function floor(I) {
  put(-2, 0, () => {
    let p = 24;
    while (p * cam.s < 22) p *= 2;
    while (p * cam.s >= 44) p /= 2;
    const half = (p * cam.s - 22) / 22,
      cx = Math.round(cam.x / p),
      cy = Math.round(cam.y / p),
      n = Math.ceil((Math.hypot(W, H / Math.max(0.3, cam.sp)) / (p * cam.s)) * 0.75),
      A = new Path2D(),
      B = new Path2D(),
      on = seg(I, 0, 0.8) * seg(cam.sp, 0.08, 0.3);
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const x = (cx + i) * p,
          y = (cy + j) * p,
          q = P(x, y);
        if (q[0] < 0 || q[1] < 0 || q[0] > W || q[1] > H) continue;
        const t = (cx + i) % 2 || (cy + j) % 2 ? B : A;
        t.moveTo(q[0] + 1.3, q[1]);
        t.ellipse(q[0], q[1], 1.3, 1.3 * Math.max(0.6, cam.sp), 0, 0, 7);
      }
    g.fillStyle = FAINT;
    g.globalAlpha = 0.62 * on;
    g.fill(A);
    g.globalAlpha = 0.62 * on * half;
    g.fill(B);
    g.globalAlpha = 1;
    if (!cam.narrow) {
      const f = g.createLinearGradient(W * 0.3, 0, W * 0.52, 0);
      f.addColorStop(0, PAPER);
      f.addColorStop(1, PAPER + "00");
      g.fillStyle = f;
      g.fillRect(0, 0, W, H);
    }
  });
}
// draw something already queued through another camera, so an agent can turn to face you
function through(c, layer, d, fn) {
  const old = Q;
  Q = [];
  fn();
  const q = Q.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  Q = old;
  put(layer, d, () => {
    const keep = cam;
    cam = c;
    q.forEach((e) => e[2]());
    cam = keep;
  });
}
// real UI follows the same clock: data-at="1.2-1.9" is on between those two moments
const timed = [...document.querySelectorAll("[data-at]")].map((e) => [
  e,
  e.dataset.at.split(",").map((r) => {
    const [a, b] = r.split("-").map(Number);
    return [a, b || 99];
  }),
]);
function steps(T) {
  for (const [e, r] of timed) {
    const on = r.some(([a, b]) => T >= a && T < b);
    if (e._on !== on) {
      e._on = on;
      e.classList.toggle("on", on);
    }
  }
}
// ---- loop
const secs = [...document.querySelectorAll("main>section")],
  copies = secs.map((s) => s.firstElementChild);
function progress() {
  const y = scrollY;
  let T = 0;
  secs.forEach((s, i) => {
    if (y >= s.offsetTop) T = i + clamp((y - s.offsetTop) / s.offsetHeight);
  });
  return T;
}
const HELD =
  new URLSearchParams(location.search).get("at") === null
    ? null
    : Number(new URLSearchParams(location.search).get("at"));
let T = 0,
  t0 = performance.now(),
  last = t0;
function frame(ms) {
  const dt = Math.min(0.05, (ms - last) / 1000);
  last = ms;
  let want = progress(),
    I = (ms - t0) / 1000,
    now = I;
  if (still.matches) {
    want = PAGE.hold[Math.min(PAGE.hold.length - 1, Math.round(want))];
    T = want;
    I = 9;
    now = 0;
    smx = smy = 0;
  } else {
    T += (want - T) * (1 - Math.exp(-dt * 9));
    if (Math.abs(want - T) < 1e-4) T = want;
    smx += (mx - smx) * (1 - Math.exp(-dt * 4));
    smy += (my - smy) * (1 - Math.exp(-dt * 4));
    if (want > 0.05) I = Math.max(I, 3.2);
  }
  // `?at=2.5` holds the page at one moment, for screenshots
  if (HELD != null) {
    T = HELD;
    I = 9;
  }
  if (!still.matches)
    copies.forEach((c, i) => {
      const h = secs[i].offsetHeight,
        y = (scrollY - secs[i].offsetTop - (h - innerHeight)) / innerHeight,
        o = i === secs.length - 1 ? 1 : 1 - clamp((y + 0.02) / 0.26);
      if (c._o !== o) {
        c._o = o;
        c.style.opacity = o;
        c.style.visibility = o ? "visible" : "hidden";
      }
    });
  setCam(T);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  Q = [];
  floor(I);
  PAGE.draw(T, I, now);
  Q.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const q of Q) {
    g.globalAlpha = 1;
    q[2]();
  }
  steps(T);
  requestAnimationFrame(frame);
}
let dpr = 1;
function size() {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = cv.clientWidth;
  H = cv.clientHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
}
addEventListener("resize", size);
addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType === "mouse") {
      mx = (e.clientX / W) * 2 - 1;
      my = (e.clientY / H) * 2 - 1;
    }
  },
  { passive: true },
);
function run(page) {
  PAGE = page;
  size();
  document.fonts.ready.then(() => {
    t0 = last = performance.now();
    requestAnimationFrame(frame);
  });
}

export {
  D,
  EDGE,
  FACES,
  FAINT,
  INK,
  LIVE,
  MARK,
  MUTE,
  P,
  PAPER,
  S,
  SHELL,
  SIDE,
  T,
  TOP,
  add,
  agent,
  at,
  cam,
  clamp,
  depth,
  foot,
  g,
  hull,
  io,
  leader,
  lerp,
  mix,
  out,
  pen,
  prism,
  put,
  run,
  seg,
  shade,
  socket,
  steps,
  still,
  text,
  through,
};
