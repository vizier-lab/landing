// The home page: one agent, followed from its circle into a file, a laptop, a cluster and a product.
import {
  g,
  run,
  D,
  EDGE,
  LIVE,
  MUTE,
  P,
  PAPER,
  S,
  SIDE,
  add,
  agent,
  at,
  cam,
  clamp,
  depth,
  foot,
  hull,
  io,
  leader,
  lerp,
  mix,
  out,
  pen,
  prism,
  put,
  seg,
  shade,
  socket,
  still,
  text,
} from "./engine.js";
import { UNIT, chat, lap, rack, unit } from "./props.js";
// ---- layout: stations sit in view coordinates (u right, v toward the reader) at the base yaw
const RING = [0, 0],
  LAP = at(960, 0),
  CLU = at(1010, 1480),
  TRI = at(60, 1500);
const R = 205,
  N = 8,
  seat = (i, turn = 0) => {
    const t = ((i * 360) / N - 45 + turn) * D;
    return [Math.cos(t) * R, Math.sin(t) * R];
  };
// The closing picture sees the circle from lower down, where the same sizes would cover one another. There
// everything is smaller, and the ring is turned so the king stands between two agents.
// In the opening one they are just small enough that none covers the next, at any tilt the pointer gives it.
const OPEN = 0.8,
  SMALL = 0.66,
  TURN = -12.5;
const LAPS = add(LAP, 0, 38);
const WY = [-185, 0, 185],
  WX = 85,
  slot = (w, k) => add(CLU, WX + (k ? 58 : -58), WY[w]);
const tri = (k) => {
  const q = at((k - 1) * 300, 0);
  return add(TRI, q[0], q[1]);
};
const CLUV = add(CLU, 30, 0);
const CAM = [
  [0, RING, 24, 45, 28, 565, 505],
  [0.42, RING, 24, 40, 32, 600, 520],
  [0.8, seat(0), 78, 30, 33, 330, 350],
  [1, seat(0), 84, 30, 35, 330, 350],
  [1.5, seat(0), 84, 30, 52, 330, 350],
  [1.9, seat(0), 24, 32, 35, 240, 230],
  [2.45, seat(0), 24, 32, 24, 240, 230],
  [2.95, LAP, 60, 32, 35, 480, 480],
  [3.5, LAP, 60, 32, 46, 480, 480],
  [3.98, CLUV, 20, 38, 35, 790, 560],
  [4.6, CLUV, 20, 38, 28, 790, 560],
  [4.98, TRI, 40, 30, 35, 850, 470],
  [5.5, TRI, 40, 30, 40, 850, 470],
  [5.98, at(488, 770), 0, 32, 35, 1960, 1420],
  [7, at(488, 770), 0, 32, 35, 1960, 1420],
];
// ---- scenes, each a pure function of T (and of `now` for what is alive)
// The reader, as the king of the set: a vizier is the counsellor who stands beside one. Same flat sides and
// thin line as the agents, but in one piece.
const HEAD = 124,
  // half its width at a height: broad foot, narrow waist, broad square head
  girth = (z) => (z < 66 ? 13 + 20 * Math.pow(1 - z / 66, 2.1) : 13 + 14 * Math.pow((z - 66) / 58, 1.7));
const CROWN = [
  [0, -3.5],
  [3.4, 0],
  [6.5, -5.5],
  [9.6, 0],
  [13, -3.5],
  [11.6, 5],
  [1.4, 5],
];
function king(p, label, a, KING) {
  if (p <= 0 || a <= 0) return;
  put(0, 2, () => {
    g.globalAlpha = a * seg(p, 0, 0.35);
    shade(foot(0, 0, 66 * KING, 66 * KING, 16 * KING), 0, 1, 10);
  });
  put(1, depth(0, 0), () => {
    const square = (r, z) =>
      foot(0, 0, r * 2 * KING, r * 2 * KING, r * 0.4 * KING).map((q) => P(q[0], q[1], z * KING));
    // it grows out of the floor, then the cap settles on it
    const tall = HEAD * out(seg(p, 0, 0.7)),
      cap = out(seg(p, 0.5, 1)),
      rows = Array.from({ length: 25 }, (_, i) => square(girth((i / 24) * HEAD), (i / 24) * tall)),
      body = new Path2D();
    rows.slice(1).forEach((row, i) => {
      hull(rows[i].concat(row)).forEach((q, j) => (j ? body.lineTo(q[0], q[1]) : body.moveTo(q[0], q[1])));
      body.closePath();
    });
    g.globalAlpha = a * seg(p, 0, 0.35);
    // the line goes under the fill, so only the outline of the whole is left of it
    g.lineJoin = "round";
    g.lineWidth = 2.2;
    g.strokeStyle = EDGE;
    g.stroke(body);
    g.fillStyle = SIDE;
    g.fill(body);
    // the side turned away is a shade off, and one line runs down the corner between the two
    const corner = rows.map((r) => [(r[3][0] + r[4][0]) / 2, (r[3][1] + r[4][1]) / 2]),
      away = (r) => [...r.slice(24).reverse(), ...r.slice(0, 4)];
    g.save();
    g.clip(body);
    g.fillStyle = mix(SIDE, EDGE, 0.16);
    g.beginPath();
    rows.slice(1).forEach((row, i) => {
      hull([...away(rows[i]), corner[i], ...away(row), corner[i + 1]]).forEach((q, j) =>
        j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]),
      );
      g.closePath();
    });
    g.fill();
    g.restore();
    pen(corner, { close: false, w: 1 });
    pen(rows[24], { w: 1, fill: PAPER });
    g.globalAlpha = a * cap;
    const up = tall + (1 - cap) * 24,
      top = square(15, up + 14);
    const low = square(9.5, up),
      edge = [low, top].map((r) => [(r[3][0] + r[4][0]) / 2, (r[3][1] + r[4][1]) / 2]);
    pen(hull(low.concat(top)), { fill: SIDE });
    pen(edge, { close: false, w: 1 });
    pen(top, { w: 1, fill: PAPER });
    g.globalAlpha = 1;
  });
  if (label > 0)
    put(6, 1, () => {
      g.globalAlpha = a * label;
      // from the left of the waist, into the open floor
      const waist = foot(0, 0, 27 * KING, 27 * KING, 5 * KING).map((q) => P(q[0], q[1], 62 * KING)),
        from = waist.reduce((m, q) => (q[0] < m[0] ? q : m)),
        [dx, dy, run] = cam.narrow ? [-4, -9, -2] : [-16, -24, -16],
        x = from[0] + dx + run - (cam.narrow ? 3 : 7),
        y = from[1] + dy;
      leader(from, dx, dy, run, "", null, 1);
      pen(
        CROWN.map(([u, v]) => [x - 43 + u, y + v]),
        { w: 1.4, c: LIVE, fill: PAPER },
      );
      text("You", x, y + 0.5, { al: "right" });
      g.globalAlpha = 1;
    });
}
function ring(T, I, now, final) {
  const gone = S(T, 0.42, 0.78),
    a = Math.max(1 - gone, final);
  if (a <= 0) return;
  const turn = final > 0 ? TURN : 0,
    size = final > 0 ? SMALL : OPEN;
  const pulse = still.matches ? -1 : (now * 0.42) % N,
    who = Math.floor(pulse),
    f = pulse - who,
    to = [3, 6, 1, 4, 7, 2, 5, 0][who];
  put(0, 0, () => {
    g.globalAlpha = a;
    const cir = (r, s = 0, n = 90) =>
      Array.from({ length: n + 1 }, (_, i) =>
        P(Math.cos((i / n) * 2 * Math.PI + s) * r, Math.sin((i / n) * 2 * Math.PI + s) * r),
      );
    const p = out(seg(I, 0.1, 1.3));
    pen(cir(R), { close: false, w: 1.1, p });
    if (to !== undefined && I > 3 && f < 0.5) {
      const q = seat(to, turn),
        t = io(f * 2),
        m = lerp(46, R - 52, t) / R,
        b = P(q[0] * m, q[1] * m),
        c = P((q[0] * 46) / R, (q[1] * 46) / R);
      pen([c, b], { close: false, w: 1.4, c: LIVE });
      g.beginPath();
      g.arc(b[0], b[1], 4, 0, 7);
      g.fillStyle = LIVE;
      g.fill();
    }
    g.globalAlpha = 1;
  });
  king(out(seg(I, 0.3, 1.4)), seg(I, 2.1, 2.7) * (1 - S(T, 0.12, 0.4)) * (1 - final), a, final > 0 ? 0.8 : 1);
  // the gap between two neighbours, called out as on a drawing
  const more = seg(I, 2.4, 3) * (1 - S(T, 0.12, 0.4));
  if (more > 0 && !(cam.narrow && innerHeight < 720))
    put(0, 1, () => {
      const on = (deg, r) => P(Math.cos(deg * D) * r, Math.sin(deg * D) * r),
        q = on(67.5, R + 84);
      pen(
        Array.from({ length: 19 }, (_, i) => on(90 - i * 2.5, R + 84)),
        { close: false, w: 0.9, p: more },
      );
      for (const deg of [45, 90])
        pen([on(deg, R + 78), on(deg, R + 90)], { close: false, w: 0.9, a: seg(more, 0.6, 1) });
      text("as many as you like", q[0], q[1] + 18, { al: "center", a: seg(more, 0.6, 1) });
    });
  for (let i = 1; i < N; i++)
    agent(seat(i, turn), 0, size, i, {
      p: out(seg(I, 0.35 + i * 0.14, 1.7 + i * 0.14)),
      a,
      layer: 1,
      now,
      live: to === i && f > 0.42 && I > 3 ? Math.sin(seg(f, 0.42, 1) * Math.PI) : 0,
    });
  if (T > 2.6 && !final)
    put(0, 1, () => {
      g.globalAlpha = a;
      socket(seat(0), 0, OPEN, 1);
      g.globalAlpha = 1;
    });
}
function laptop(T, final) {
  const p = S(T, 2.48, 2.96),
    a = Math.max(1 - S(T, 3.55, 3.85), final);
  if (p <= 0 || a <= 0) return;
  lap(LAP, { p, a, screens: [[chat, 1, Math.max(seg(T, 3, 3.42), final)]] });
  if (!final)
    put(1, 0, () => {
      g.globalAlpha = a;
      leader(
        P(LAP[0] + 170, LAP[1] + 60, 5),
        18,
        34,
        24,
        "Your machine",
        cam.narrow ? null : "one program, SQLite inside",
        out(seg(T, 2.95, 3.1)),
      );
      g.globalAlpha = 1;
    });
}
function cluster(T, now, final) {
  const p = S(T, 3.5, 3.98),
    a = Math.max(1 - S(T, 4.68, 4.86), final);
  if (p <= 0 || a <= 0) return;
  const down = final ? 0 : S(T, 4.16, 4.26);
  put(0, -1e6, () => {
    g.globalAlpha = a;
    const X = (x, y) => P(CLU[0] + x, CLU[1] + y),
      b = seg(p, 0.3, 0.9);
    pen([X(-140, 0), X(-95, 0)], { close: false, p: b, w: 2 });
    pen([X(-95, WY[0]), X(-95, WY[2])], { close: false, p: b, w: 2 });
    WY.forEach((y, i) =>
      pen([X(-95, y), X(-40, y)], { close: false, p: b, w: 2, a: i === 0 ? 1 - 0.6 * down : 1 }),
    );
    if (p >= 1 && !still.matches)
      WY.forEach((y, i) => {
        if (i === 0 && down > 0.5) return;
        const t = (now * 0.55 + i * 0.33) % 1,
          q =
            t < 0.45
              ? [lerp(-140, -95, t / 0.45), 0]
              : t < 0.75
                ? [-95, lerp(0, y, (t - 0.45) / 0.3)]
                : [lerp(-95, -40, (t - 0.75) / 0.25), y],
          e = X(...q);
        g.beginPath();
        g.arc(e[0], e[1], 4.2, 0, 7);
        g.fillStyle = LIVE;
        g.fill();
      });
    g.globalAlpha = 1;
  });
  const boss = add(CLU, -265, 0);
  unit(boss, 0, { p, a, shade: 1, mark: 1 });
  WY.forEach((y, i) => {
    const d = i === 0 ? down : 0;
    unit(add(CLU, WX, y), 0, {
      p: clamp(p * 1.5 - i * 0.2),
      a: a * (1 - 0.35 * d),
      shade: d < 0.5,
      off: d,
      socks: 1,
    });
  });
  if (!final)
    put(7, 0, () => {
      g.globalAlpha = a;
      const q = P(boss[0], boss[1] + 64, 0),
        m = seg(T, 3.92, 4.05);
      text("master", q[0], q[1] + 24, { al: "center", a: m, mono: 1, z: 12 });
      if (!cam.narrow)
        text("places the agents", q[0], q[1] + 42, { al: "center", a: m, c: MUTE, z: 13, b: 420 });
      WY.forEach((y, i) => {
        const stopped = i === 0 && down > 0.5;
        leader(
          P(CLU[0] + WX + 125, CLU[1] + y - 20, 11),
          cam.narrow ? 4 : 16,
          cam.narrow ? -10 : -18,
          cam.narrow ? 6 : 22,
          `worker-${i + 1}`,
          stopped ? "stopped" : !cam.narrow && i === 1 && T > 4.5 ? "Vesper carries on here" : null,
          out(seg(T, 3.95 + i * 0.03, 4.1 + i * 0.03)),
          true,
        );
      });
      g.globalAlpha = 1;
    });
  const h = S(T, 3.86, 4.02),
    mv = (from, to, s, e, face) => {
      const t = final ? 1 : S(T, s, e),
        q = [lerp(from[0], to[0], t), lerp(from[1], to[1], t)];
      agent(q, UNIT + Math.sin(t * Math.PI) * 120 + (1 - h) * 60, 0.8, face, {
        a: a * h,
        layer: t > 0 && t < 1 ? 4 : 2,
        now,
      });
    };
  mv(slot(0, 1), slot(2, 1), 4.3, 4.52, 3);
  mv(slot(1, 0), slot(1, 0), 9, 10, 5);
  mv(slot(2, 0), slot(2, 0), 9, 10, 6);
}
const MINI = 0.6;
function trio(T, now, final) {
  const p = S(T, 4.66, 4.96);
  if (p <= 0) return;
  const names = [
      ["Desktop app", "for you"],
      ["Server edition", "for everyone"],
      ["Yours", "whatever you’re making"],
    ],
    solid = Math.max(S(T, 4.98, 5.16), final);
  names.forEach((n, i) => {
    const c = tri(i),
      pp = clamp(p * 1.4 - i * 0.2),
      // where the agent stands: on the laptop's deck, on top of the rack, in whatever you make
      dock = [add(c, 0, 38 * MINI), c, c][i],
      z = [10 * MINI, 12, 12][i];
    if (i === 0) lap(c, { p: pp, k: MINI });
    if (i === 1) rack(c, z, pp, { k: 0.8, seats: [0] });
    put(1, depth(...c) - 80, () => {
      if (i === 2) {
        const f = foot(...c, 168, 132, 24);
        if (solid < 1) {
          const t = f.map((q) => P(q[0], q[1], 12)),
            b = f.map((q) => P(q[0], q[1], 0));
          pen(hull(t.concat(b)), { dash: [8, 6], p: pp, fill: PAPER, w: 1.1 });
          pen(t, { dash: [8, 6], p: pp, w: 1.1 });
        }
        if (solid > 0) prism(f, 0, 12, { p: solid, shade: 1 });
        pen(hull(f.map((q) => P(q[0], q[1], 12)).concat(f.map((q) => P(q[0], q[1], 128)))), {
          dash: [7, 6],
          p: pp,
          w: 1.1,
        });
        pen(
          f.map((q) => P(q[0], q[1], 128)),
          { dash: [7, 6], p: pp, w: 1.1 },
        );
      }
      if (i === 2) socket(c, z, 0.86, seg(pp, 0.8, 1));
      if (!final) {
        const q = P(c[0], c[1], 0),
          y = P(...TRI, 0)[1] + (cam.narrow ? 82 : 122 * cam.s + 26);
        text(n[0], q[0], y, { al: "center", a: seg(pp, 0.7, 1), z: cam.narrow ? 12.5 : 14, b: 600 });
        if (!cam.narrow)
          text(n[1], q[0], y + 21, { al: "center", a: seg(pp, 0.7, 1), c: MUTE, b: 420, z: 12.5 });
      }
    });
    if (i < 2) agent(dock, z + (1 - S(T, 4.86, 5)) * 70, 0.8, 0, { live: 1, a: S(T, 4.84, 4.95), now });
  });
}
// the one part the whole page follows
function vesper(T, I, now) {
  const legs = [
    [2.5, 2.98, seat(0), 0, 1, LAPS, 10, 0.8],
    [3.5, 3.98, LAPS, 10, 0.8, slot(0, 0), UNIT, 0.8],
    [4.28, 4.5, slot(0, 0), UNIT, 0.8, slot(1, 1), UNIT, 0.8],
    [4.64, 5, slot(1, 1), UNIT, 0.8, tri(2), 12, 0.8],
  ];
  let pos = seat(0),
    z = 0,
    k = lerp(OPEN, 0.98, S(T, 0.42, 0.8)),
    fly = 0;
  for (const [a, b, p0, z0, k0, p1, z1, k1] of legs) {
    if (T < a) break;
    const t = S(T, a, b);
    pos = [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)];
    z = lerp(z0, z1, t) + Math.sin(t * Math.PI) * 150;
    k = lerp(k0, k1, t);
    fly = t > 0 && t < 1;
  }
  const ex = S(T, 0.55, 0.98) * (1 - S(T, 1.52, 1.86)),
    stop = S(T, 4.18, 4.26) * (1 - S(T, 4.46, 4.54));
  agent(pos, z, k, 0, {
    live: seg(I, 2.2, 2.8) * (1 - stop),
    ex,
    p: out(seg(I, 0.35, 1.8)),
    layer: fly ? 5 : 2,
    fly,
    lab: ex > 0.75 ? seg(ex, 0.75, 1) : 0,
    now,
  });
  const b = S(T, 1.84, 2.08) * (1 - S(T, 2.94, 3.08));
  if (b > 0)
    put(6, 0, () => {
      const f = foot(...pos, 122 * k, 122 * k, 24 * k, true),
        lo = f.map((q) => P(q[0], q[1], z - 6 * k)),
        hi = f.map((q) => P(q[0], q[1], z + lerp(150, 60, b) * k));
      pen(lo, { p: b, w: 1, dash: [4, 4] });
      pen(hull(lo.concat(hi)), { p: b, w: 1.3, c: MUTE });
      pen(hi, { p: b, w: 1.1, c: MUTE });
      leader(
        [Math.max(...hi.map((q) => q[0])), hi[0][1] + 26],
        0,
        0,
        cam.narrow ? 14 : 46,
        "vesper.vz",
        cam.narrow ? null : "the whole agent, in one file",
        out(seg(T, 2, 2.14)) * (1 - S(T, 2.45, 2.55)),
        true,
      );
    });
  const nm = seg(I, 2.4, 3) * (1 - S(T, 0.12, 0.4));
  if (nm > 0 && !cam.narrow)
    put(6, 1, () => {
      const rim = foot(...pos, 100 * k, 100 * k, 20 * k, true).map((q) => P(q[0], q[1], 50 * k)),
        q = rim.reduce((m, r) => (r[0] > m[0] ? r : m));
      // no room for the name beside it on a small window
      if (q[0] + 84 < innerWidth - 24) leader(q, 16, -24, 16, "Vesper", "live", nm, false, true);
    });
}
function names(a) {
  put(7, 0, () =>
    [
      ["Your circle", RING, 170],
      ["Your laptop", LAP, 150],
      ["Your cluster", CLU, 215],
      ["Your platform", TRI, 135],
    ].forEach(([n, c, d]) => {
      const q = P(...c);
      text(n, q[0], q[1] + d * cam.s + 16, { al: "center", a, z: cam.narrow ? 12 : 13, b: 600 });
    }),
  );
}
const PAGE = {
  cam: CAM,
  top: true,
  hold: [0, 1.2, 2.2, 3.45, 4.6, 5.3, 6],
  draw(T, I, now) {
    const fin = S(T, 5.55, 5.9);
    ring(T, I, now, fin);
    laptop(T, fin);
    cluster(T, now, fin);
    trio(T, now, fin);
    vesper(T, I, now);
    if (fin > 0) {
      names(seg(fin, 0.6, 1));
      agent(seat(0, TURN), 0, SMALL, 0, { live: 1, a: fin, now });
      agent(LAPS, 10, 0.8, 0, { live: 1, a: fin, now });
      agent(slot(1, 1), UNIT, 0.8, 0, { live: 1, a: fin, now });
    }
  },
};

run(PAGE);
