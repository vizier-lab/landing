// The things more than one page draws: the laptop, the server's rack unit, and the way between them.
import {
  g,
  EDGE,
  FACES,
  FAINT,
  INK,
  LIVE,
  MARK,
  MUTE,
  P,
  PAPER,
  SHELL,
  SIDE,
  TOP,
  add,
  cam,
  clamp,
  depth,
  foot,
  io,
  lerp,
  mix,
  pen,
  prism,
  put,
  seg,
  socket,
  still,
  text,
} from "./engine.js";
// ---- writing on a surface that faces any way. `at` maps the surface to the page. Too small to read, a line
// of words becomes a bar. `n` is how much of it has been typed.
function write(at, str, x, z, size, q = {}) {
  const { c = INK, w = 480, a = 1, al = "left", n = 1, y = 0 } = q;
  if (a <= 0 || n <= 0) return 0;
  const o = at(x, z, y),
    u = at(x + 1, z, y),
    v = at(x, z + 1, y),
    px = Math.hypot(v[0] - o[0], v[1] - o[1]) * size;
  g.save();
  g.globalAlpha *= a;
  g.transform((u[0] - o[0]) / 10, (u[1] - o[1]) / 10, (o[0] - v[0]) / 10, (o[1] - v[1]) / 10, o[0], o[1]);
  g.font = `${w} ${size * 10}px "Schibsted Grotesk Variable"`;
  g.textAlign = al;
  g.textBaseline = "middle";
  g.fillStyle = c;
  const full = g.measureText(str).width;
  if (px < 4.6) {
    g.globalAlpha *= 0.7;
    g.fillRect(al === "right" ? -full : al === "center" ? -full / 2 : 0, -size * 1.6, full * n, size * 3.2);
  } else g.fillText(str.slice(0, Math.ceil(str.length * n)), 0, 0);
  g.restore();
  return full / 10;
}
const wide = (str, size) => {
  g.save();
  g.font = `480 ${size * 10}px "Schibsted Grotesk Variable"`;
  const w = g.measureText(str).width / 10;
  g.restore();
  return w;
};
// ---- what the laptop shows. The words are real, the interface is only suggested: it keeps changing, and
// nobody should go looking for a button they saw here. `s` draws on the screen, `t` runs from 0 to 1.
const face = (s, i, x, z, d, a = 1, y = 0) => {
  s.box(x, x + d, z, z + d, d * 0.27, { fill: PAPER, a, y });
  FACES[i].forEach((row, j) =>
    row.forEach(
      (c, m) => c && s.dot(x + d * (0.16 + m * 0.0973), z + d * (0.84 - j * 0.0973), d * 0.037, INK, a, y),
    ),
  );
};
const vesper = (s, x, z, a = 1, y = 0) => {
  face(s, 0, x, z - 6, 12, a, y);
  s.text("Vesper", x + 17, z, 7.5, { w: 600, a, y });
};
function frame(s, app = 0) {
  s.box(-157, -136, app > 0.5 ? 128 : 191, app > 0.5 ? 149 : 212, 5, { w: 0, fill: SIDE });
  s.box(-132, 157, 23, 213, 7, { fill: PAPER });
  for (let i = 0; i < 3; i++) face(s, [0, 1, 4][i], -154, 194 - i * 21, 15);
  s.dot(-139.5, 195, 2.6, LIVE);
  if (app > 0) {
    for (let i = 0; i < 5; i++)
      s.dot(-146.5 + Math.sin(i * 1.257) * 3.6, 138.5 + Math.cos(i * 1.257) * 3.6, 2.1, INK, app);
    s.dot(-146.5, 138.5, 1.5, LIVE, app);
  }
  s.text("+", -146.5, app > 0 ? 117 : 138, 11, { c: MUTE, al: "center" });
}
const composer = (s, x0, x1, hint = "Message Vesper") => {
  s.box(x0, x1, 33, 57, 7, { fill: TOP, w: 0.9 });
  s.text(hint, x0 + 9, 45, 7.5, { c: MUTE });
  s.box(x1 - 19, x1 - 6, 38.5, 51.5, 4, { w: 0, fill: INK });
  s.text("↑", x1 - 12.5, 44.6, 8, { c: PAPER, al: "center", w: 700 });
};
// what you said, on the right; what came back, typed out on the left
const said = (s, rows, x1, z, size, a = 1, y = 0) => {
  const w = Math.max(...rows.map((r) => wide(r, size))) + size * 1.8,
    h = size * (1.4 * rows.length + 0.9);
  s.box(x1 - w, x1, z - h, z, 5, { w: 0, fill: SIDE, a, y });
  rows.forEach((r, i) => s.text(r, x1 - w + size * 0.9, z - size * (1.15 + i * 1.4), size, { a, y }));
};
const typed = (s, rows, x, z, size, t, y = 0) =>
  rows.forEach((r, i) =>
    s.text(r, x, z - i * size * 1.55, size, { n: seg(t, i / rows.length, (i + 1) / rows.length), y }),
  );
const button = (s, str, x0, x1, z, size, main, a, y = 0) => {
  s.box(x0, x1, z - size * 1.15, z + size * 1.15, 5, { w: 0, fill: main ? INK : SIDE, a, y });
  s.text(str, (x0 + x1) / 2, z, size, { al: "center", c: main ? PAPER : INK, w: 580, a, y });
};
function chat(s, t) {
  frame(s);
  vesper(s, -122, 201);
  s.box(-132, 157, 188, 188.1, 0, { w: 0.8 });
  said(s, ["Morning! What’s on today?"], 112, 182, 8);
  typed(
    s,
    [
      "Two things. The offsite budget is due at noon,",
      "and the train still isn’t booked.",
      "I’d start with the budget. It’s nearly there.",
    ],
    -84,
    142,
    8,
    seg(t, 0, 0.8),
  );
  const a = seg(t, 0.8, 0.95);
  s.box(-84, 34, 72, 101, 6, { fill: SIDE, a });
  for (let i = 0; i < 9; i++)
    s.box(-77 + (i % 3) * 6, -72 + (i % 3) * 6, 79 + ((i / 3) | 0) * 5.4, 83.4 + ((i / 3) | 0) * 5.4, 1, {
      w: 0,
      fill: i % 4 ? EDGE : LIVE,
      a,
    });
  s.text("Offsite budget.xlsx", -53, 91, 7, { w: 580, a });
  s.text("Two cells to go", -53, 81, 6.5, { c: MUTE, a });
  composer(s, -84, 112);
}
// The agent's pointer is live; when a page needs a person, it stops and the pointer is yours.
function browser(s, t) {
  frame(s);
  const asks = seg(t, 0.55, 0.65),
    found = seg(t, 0.38, 0.46);
  vesper(s, -122, 203);
  s.text(asks > 0.5 ? "Waiting for you" : "Comparing morning trains", 147, 203, 7, { al: "right", c: MUTE });
  s.box(-100, 128, 66, 194, 6, { fill: SIDE });
  s.box(-100, 128, 66, 176, 6, { fill: PAPER });
  s.text("‹", -90, 185.5, 10, { c: MUTE });
  s.text("›", -81, 185.5, 10, { c: MUTE });
  s.box(-70, 90, 180, 190, 4, { w: 0, fill: PAPER });
  s.text("trains.example/friday", 10, 185, 6.5, { al: "center", c: MUTE });
  s.dot(117, 185, 3, asks > 0.5 ? MUTE : LIVE);
  s.text("Friday morning", -88, 164, 9, { w: 620 });
  [
    ["07:25", "2h 40m", "Sold out"],
    ["08:10", "2h 15m", "4 seats"],
    ["09:40", "2h 50m", "12 seats"],
  ].forEach(([at, long, left], i) => {
    const z = 131 - i * 25,
      dim = i ? INK : MUTE;
    s.box(-90, 118, z, z + 20, 5, { w: 0, fill: SIDE });
    if (i === 1) s.box(-90, 118, z, z + 20, 5, { w: 1.6, c: LIVE, a: found });
    s.text(at, -80, z + 10, 8, { w: 620, c: dim });
    s.text(long, -30, z + 10, 7.5, { c: MUTE });
    s.text(left, 108, z + 10, 7.5, { al: "right", c: dim });
  });
  if (asks > 0) {
    s.box(-56, 84, 80, 152, 8, { fill: TOP, a: asks });
    s.text("Sign in to trains.example", -45, 138, 8.5, { w: 620, a: asks });
    s.text("Vesper carries on once you’re in.", -45, 124, 7, { c: MUTE, a: asks });
    button(s, "Take over", -45, 7, 100, 7.5, 1, asks);
    button(s, "Skip this", 13, 61, 100, 7.5, 0, asks);
  }
  const u = io(seg(t, 0.12, 0.4)),
    v = io(seg(t, 0.66, 0.9));
  s.pointer(lerp(lerp(92, 40, u), -10, v), lerp(lerp(158, 113, u), 95, v), asks > 0.5 ? INK : LIVE);
  composer(s, -100, 128);
}
// a small app takes shape on the left while you talk about it on the right
function maker(s, t) {
  frame(s, seg(t, 0.5, 0.6));
  s.box(56, 157, 23, 213, 7, { fill: PAPER });
  vesper(s, 64, 201);
  said(s, ["I keep forgetting", "to water the plants."], 149, 186, 7);
  typed(s, ["Done. Tick a dot when", "you’ve watered one."], 64, 150, 7, seg(t, 0.3, 0.5));
  said(s, ["Add the basil too"], 149, 124, 7, seg(t, 0.68, 0.74));
  s.text("It’s in.", 64, 92, 7, { a: seg(t, 0.82, 0.88) });
  composer(s, 64, 149, "Message");
  const on = (i) => seg(t, 0.2 + i * 0.07, 0.3 + i * 0.07);
  s.text("Plant care", -118, 197, 11, { w: 640, a: on(0) });
  s.text("Watered this week", -118, 181, 7, { c: MUTE, a: on(0) });
  [..."MTWTFSS"].forEach((d, k) => s.text(d, -52 + k * 15, 166, 6.5, { al: "center", c: MUTE, a: on(0) }));
  [
    ["Monstera", "1001000"],
    ["Fern", "1010100"],
    ["Pothos", "0100010"],
    ["Cactus", "0000001"],
    ["Basil", "1000000"],
  ].forEach(([name, week], i) => {
    const a = i < 4 ? on(i + 1) : seg(t, 0.8, 0.88),
      z = 149 - i * 20;
    if (a <= 0) return;
    s.text(name, -118, z, 8, { w: 540, a });
    [...week].forEach((c, k) => s.dot(-52 + k * 15, z, 4.6, +c ? LIVE : SIDE, a));
  });
  button(s, "Add a plant", -118, -62, 43, 7.5, 1, on(5));
}
// Companion: somebody else's window, and the agent's small one floating in front of it.
function beside(s, t) {
  s.box(-160, 160, 20, 216, 6, { w: 0, fill: SIDE });
  s.box(-142, 142, 28, 196, 8, { fill: PAPER });
  for (let i = 0; i < 3; i++) s.dot(-131 + i * 8, 186, 2.4, FAINT);
  s.text("Offsite budget.xlsx", -100, 186, 7, { c: MUTE });
  const filled = seg(t, 0.75, 0.85);
  [
    ["", "Planned", "Actual"],
    ["Venue", "2,400", "2,400"],
    ["Travel", "1,800", "2,150"],
    ["Food", "900", "870"],
    ["Swag", "300", "640"],
    ["Total", "5,400", "6,060"],
  ].forEach((row, r) => {
    const z = 163 - r * 24,
      hit = r === 2 || r === 4 ? seg(t, 0.45, 0.55) : 0,
      a = r === 5 ? filled : 1;
    s.box(-142, 142, z + 12, z + 12.1, 0, { w: 0.8 });
    s.box(91, 137, z - 9, z + 9, 3, { w: 1.8, c: LIVE, a: hit });
    s.text(row[0], -130, z, 8, { w: r === 5 ? 640 : 500 });
    s.text(row[1], -68, z, 8, { al: "right", c: r ? INK : MUTE, a });
    s.text(row[2], 130, z, 8, { al: "right", c: r ? INK : MUTE, a });
  });
  const a = seg(t, 0.05, 0.2),
    y = 34 * io(a);
  if (a <= 0) return;
  s.box(-52, 74, 82, 208, 11, { fill: TOP, a, y });
  vesper(s, -43, 194, a, y);
  said(s, ["Why are we over budget?"], 66, 180, 7, seg(t, 0.2, 0.28), y);
  typed(s, ["Travel is 350 over", "and swag is 340."], -43, 149, 7.5, seg(t, 0.3, 0.47), y);
  const ask = seg(t, 0.58, 0.66);
  s.text("Fill in the totals?", -43, 118, 7.5, { w: 600, a: ask, y });
  button(s, "Allow", -43, 1, 99, 7.5, 1, ask, y);
  button(s, "Don’t", 7, 51, 99, 7.5, 0, ask, y);
}
// ---- the laptop. `screens` are painted over one another: [sketch, how visible, how far along]
const DOCK = 38;
function lap(c, o = {}) {
  const { p = 1, a = 1, k = 1, sock = 1, screens = [[chat, 1, 1]] } = o;
  if (p <= 0 || a <= 0) return;
  put(0, depth(...c), () => {
    const at = (x, z, y = 0) => P(c[0] + x * k, c[1] + (y - 110) * k, z * k),
      Z = (x0, x1, z0, z1, r, y) =>
        foot((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, r).map(([x, z]) => at(x, z, y)),
      flat = foot(c[0], c[1], 340 * k, 224 * k, 18 * k);
    const s = {
      box: (x0, x1, z0, z1, r, q = {}) => pen(Z(x0, x1, z0, z1, r, q.y), { w: 0.8, ...q }),
      line: (x0, x1, z, col = MUTE, al = 1, y = 0) =>
        pen([at(x0, z, y), at(x1, z, y)], { close: false, w: 3 * k * cam.s, c: col, a: al }),
      text: (str, x, z, size, q) => write(at, str, x, z, size, q),
      dot(x, z, r, col, al = 1, y = 0) {
        const q = at(x, z, y),
          was = g.globalAlpha;
        g.globalAlpha = was * al;
        g.fillStyle = col;
        g.beginPath();
        g.arc(q[0], q[1], r * k * cam.s, 0, 7);
        g.fill();
        g.globalAlpha = was;
      },
      pointer: (x, z, col) =>
        pen(
          [
            [0, 0],
            [13, -8],
            [6.5, -9.5],
            [3.5, -15],
          ].map(([u, v]) => at(x + u, z + v)),
          { w: 1.2, c: PAPER, fill: col },
        ),
    };
    g.globalAlpha = a;
    pen(Z(-170, 170, 4, 226, 12), { p, fill: SIDE });
    pen(Z(-162, 162, 18, 218, 6), { p, fill: SHELL, w: 0.8 });
    if (p > 0.75) s.dot(0, 222, 1.3, EDGE);
    for (const [draw, al, t] of screens) {
      g.globalAlpha = a * seg(p, 0.75, 1) * al;
      if (g.globalAlpha > 0 && al > 0) draw(s, t);
    }
    g.globalAlpha = a;
    prism(flat, 0, 10 * k, { p, shade: 1 });
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 12; i++)
        pen(
          foot(c[0] + (i * 26 - 143) * k, c[1] + (r * 21 - 88) * k, 20 * k, 15 * k, 3 * k).map((q) =>
            P(q[0], q[1], 10 * k),
          ),
          {
            w: 0.8,
            a: seg(p, 0.6 + r * 0.05 + i * 0.015, 0.8 + r * 0.05 + i * 0.015) * seg(cam.sp, 0.1, 0.3),
          },
        );
    // the wide keys and the space bar, and the lip you open it by
    const low = seg(p, 0.75, 1) * seg(cam.sp, 0.1, 0.3),
      key = (x, y, w, h) =>
        pen(
          foot(c[0] + x * k, c[1] + y * k, w * k, h * k, 3 * k).map((q) => P(q[0], q[1], 10 * k)),
          { w: 0.8, a: low },
        );
    for (const m of [-1, 1]) {
      key(m * 143, -28, 20, 12);
      key(m * 117, -28, 20, 12);
      key(m * 85, -28, 32, 12);
    }
    key(0, -28, 126, 12);
    pen(
      [-26, 26].map((x) => P(c[0] + x * k, c[1] + 112 * k, 7 * k)),
      { close: false, w: 2.4 * k * cam.s, c: EDGE, a: low },
    );
    if (sock) socket(add(c, 0, DOCK * k), 10 * k, 0.86, seg(p, 0.7, 1), seg(cam.sp, 0.1, 0.3));
    g.globalAlpha = 1;
  });
}
// ---- the server: one rack unit, whether it stands in a stack or as a node of a cluster. The node that
// runs the others carries the mark.
const UNIT = 22,
  PITCH = 27;
function unit(c, z, o = {}) {
  const { p = 1, a = 1, k = 1, off = 0, socks = 0, seats = [-58, 58], mark = 0 } = o;
  if (p <= 0 || a <= 0) return;
  put(1, depth(c[0], c[1], z), () => {
    g.globalAlpha = a;
    const front = (x0, x1, h, q) =>
      pen([P(c[0] + x0 * k, c[1] + 64 * k, z + h * k), P(c[0] + x1 * k, c[1] + 64 * k, z + h * k)], {
        close: false,
        a: seg(p, 0.7, 1),
        ...q,
      });
    prism(foot(...c, 250 * k, 128 * k, 24 * k), z, UNIT * k, {
      p,
      shade: o.shade ? 1 : 0,
      top: mix(TOP, PAPER, off),
      side: mix(SIDE, PAPER, off),
    });
    for (let m = 0; m < 4; m++)
      front(m * 13 - 94, m * 13 - 88, 11, { w: 2.2 * k, c: m || off > 0.5 ? EDGE : LIVE });
    for (let m = 0; m < 2; m++) front(22, 92, 7 + m * 8, { w: 1 });
    if (socks > 0)
      seats.forEach((x) =>
        socket(add(c, x * k, 0), z + UNIT * k, 0.86, seg(p, 0.75, 1), socks * (1 - 0.5 * off)),
      );
    if (mark > 0)
      MARK.forEach((row, j) =>
        [...row].forEach((ch, m) => {
          // turned to the reader whichever way the unit faces: a slanted V stops looking like one
          const u = (m - 3.5) * 10 * k,
            v = (j - 3.5) * 11.5 * k,
            q = P(c[0] + u * cam.c + v * cam.n, c[1] - u * cam.n + v * cam.c, z + UNIT * k),
            r = (ch === "1" ? 3.5 : 1) * k * cam.s;
          g.globalAlpha = a * mark * seg(p, 0.7, 1);
          g.fillStyle = ch === "1" ? INK : FAINT;
          g.beginPath();
          g.ellipse(q[0], q[1], r, r * cam.sp, 0, 0, 7);
          g.fill();
        }),
      );
    g.globalAlpha = 1;
  });
}
// a whole server, `z` being where its top is
const rack = (c, top, p, o = {}) => {
  const k = o.k ?? 1;
  for (let i = 0; i < 4; i++)
    unit(c, top - ((3 - i) * PITCH + UNIT) * k, {
      ...o,
      p: clamp(p * 1.6 - i * 0.2),
      shade: !i,
      socks: i === 3 ? 1 : 0,
    });
};
// the way from one edition to the other: a dashed arc with the agent's signal on it
function arc(a, b, za, zb, h, now, al) {
  if (al <= 0) return;
  put(5, 0, () => {
    const at = (t) =>
      P(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(za, zb, t) + Math.sin(t * Math.PI) * h);
    pen(
      Array.from({ length: 41 }, (_, i) => at(i / 40)),
      { close: false, dash: [5, 5], a: al, w: 1.2, c: MUTE },
    );
    if (!still.matches) {
      const q = at(io((now * 0.3) % 1));
      g.globalAlpha = al;
      g.fillStyle = LIVE;
      g.beginPath();
      g.arc(q[0], q[1], 4, 0, 7);
      g.fill();
      g.globalAlpha = 1;
    }
  });
}
function under(s, sub, c, dy, a) {
  put(7, 0, () => {
    const q = P(...c);
    text(s, q[0], q[1] + dy * cam.s + 18, { al: "center", a, z: 13, b: 600 });
    if (sub && !cam.narrow)
      text(sub, q[0], q[1] + dy * cam.s + 38, { al: "center", a, c: MUTE, z: 12.5, b: 420 });
  });
}

export { PITCH, UNIT, arc, beside, browser, chat, lap, maker, rack, under, unit, wide, write };
