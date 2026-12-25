// The desktop app page: one laptop all the way down, and what an agent does on it.
import {
  g,
  run,
  INK,
  LIVE,
  MUTE,
  P,
  PAPER,
  S,
  SIDE,
  TOP,
  add,
  agent,
  at,
  foot,
  hull,
  lerp,
  out,
  pen,
  put,
  seg,
  still,
} from "./engine.js";
import { arc, beside, browser, chat, lap, maker, rack, under, wide, write } from "./props.js";
const O = [0, 0],
  DOCK = [0, 38],
  SRV = at(330, 20);
const HOME = [[0, -10], 78, 30, 35, 455, 455],
  LEFT = [[0, -40], 96, 20, 26, 400, 370],
  RIGHT = [[0, -40], 96, 20, -18, 400, 370],
  OUT = [[56, 10], 92, 20, 22, 470, 380],
  END = [at(165, 10), 40, 30, 35, 800, 520];
const PHONE = [118, 95, 108, 214]; // left edge, plane, width, height
function phone(ph, t, now) {
  const [x, y, w, h] = PHONE,
    lift = lerp(-60, 2, ph),
    Z = (x0, x1, z0, z1, r, back = 0) =>
      foot(x + (x0 + x1) / 2, lift + (z0 + z1) / 2, x1 - x0, z1 - z0, r).map(([u, v]) => P(u, y - back, v)),
    on = (u, v) => P(x + u, y, lift + v),
    say = (str, u, v, q) => write(on, str, u, v, 8, q),
    // what you sent, against the right edge
    sent = (str, v, a) => {
      pen(Z(88 - wide(str, 8), 101, v - 9, v + 9, 6), { w: 0, fill: SIDE, a });
      say(str, 94, v, { al: "right", a });
    };
  // it is the same chat, reaching back to the browser on the laptop
  put(3, 0, () => {
    const a = [40, 60],
      b = [x + 10, y - 6];
    pen([P(...a, 11), P(...b, 11)], { close: false, w: 1.3, a: ph, dash: [4, 4], c: MUTE });
    if (still.matches) return;
    const u = 1 - Math.abs(((now * 0.8) % 2) - 1),
      q = P(lerp(a[0], b[0], u), lerp(a[1], b[1], u), 11);
    g.globalAlpha = ph;
    g.fillStyle = LIVE;
    g.beginPath();
    g.arc(q[0], q[1], 4, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  });
  put(5, 0, () => {
    g.globalAlpha = ph;
    pen(hull(Z(0, w, 0, h, 15).concat(Z(0, w, 0, h, 15, 9))), { fill: SIDE });
    pen(Z(0, w, 0, h, 15), { fill: PAPER, w: 0.9 });
    say("Vesper", 12, 196, { w: 620 });
    pen([on(0, 184), on(w, 184)], { close: false, w: 0.8 });
    sent("Which train?", 167, 1);
    say("The 08:10. It’s the", 9, 142, { n: seg(t, 0.1, 0.25) });
    say("fastest, 2h 15m.", 9, 130, { n: seg(t, 0.25, 0.35) });
    sent("Any seats left?", 104, seg(t, 0.45, 0.52));
    say("Just looked. Four.", 9, 78, { n: seg(t, 0.6, 0.75) });
    pen(Z(8, 100, 12, 40, 9), { fill: TOP, w: 0.9 });
    say("Message", 16, 26, { c: MUTE });
    pen(Z(78, 94, 18, 34, 5), { w: 0, fill: INK });
    say("↑", 86, 25.6, { c: PAPER, al: "center", w: 700 });
    g.globalAlpha = 1;
  });
}
const PAGE = {
  cam: [
    [0, ...HOME],
    [0.42, ...HOME],
    [0.95, ...LEFT],
    [1.62, ...LEFT],
    [1.96, ...RIGHT],
    [2.62, ...RIGHT],
    [2.96, ...OUT],
    [3.62, ...OUT],
    [3.96, ...LEFT],
    [4.62, ...LEFT],
    [4.97, ...END],
    [6, ...END],
  ],
  hold: [0, 1.5, 2.55, 3.5, 4.55, 5],
  draw(T, I, now) {
    const between = (a, b) => seg(T, a, a + 0.1) * (1 - seg(T, b, b + 0.1));
    lap(O, {
      p: out(seg(I, 0.1, 1.5)),
      screens: [
        [chat, 1, seg(I, 1.6, 3.2)],
        // it goes on browsing at the desk while you are out with the phone
        [browser, between(0.75, 1.75), seg(T, 0.95, 1.65)],
        [maker, between(1.75, 2.7), seg(T, 1.95, 2.65)],
        [browser, between(2.7, 3.7), 0.45],
        [beside, between(3.7, 4.68), seg(T, 3.9, 4.55)],
      ],
    });
    agent(DOCK, 10, 0.86, 0, { live: seg(I, 1.6, 2.2), p: out(seg(I, 0.5, 1.9)), now, layer: 2 });
    const ph = S(T, 2.72, 3) * (1 - S(T, 3.6, 3.82));
    if (ph > 0) phone(ph, seg(T, 3, 3.6), now);
    const e = S(T, 4.66, 4.96);
    if (e > 0) {
      rack(SRV, 103, e);
      arc(DOCK, add(SRV, -58, 0), 66, 113, 110, now, seg(e, 0.7, 1));
      under("This computer", "up when you are", O, 150, seg(e, 0.7, 1));
      under("A server", "always up", SRV, 125, seg(e, 0.7, 1));
    }
  },
};

run(PAGE);
