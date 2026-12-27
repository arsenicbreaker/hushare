import { C, at, cake, coin, envelope, friend, hat, heart, hush, lens, present, shoot, star, stock, veil } from "/toys.js";
// The four friends and Hush. Every picture on the site is one of these scenes.
const ani = (o) => friend({ skin: 0xf2b98c, shirt: C.coral, pants: C.violet, hair: "bun", hairColor: 0x3a1d2e, ...o });
const budi = (o) => friend({ skin: 0xb9774d, shirt: C.mint, pants: 0x2b3a67, hair: "spike", hairColor: 0x1d1a26, shoes: C.sun, ...o });
const citra = (o) => friend({ skin: 0xffd9b8, shirt: C.sun, pants: C.sky, hair: "bob", hairColor: 0x8a4b2a, badge: C.coral, glasses: C.violet, ...o });
const maya = (o) => friend({ skin: 0x8c5637, shirt: C.sky, pants: C.white, hair: "cap", hairColor: C.pink, shoes: C.coral, ...o });
const up = { a: 2.6 }, upL = { a: -2.6 };
const card = { w: 6, h: 3.1, px: 1200, ground: true };
window.scenes = {
  cast: () => shoot([
    at(ani({ mood: "happy", armL: { a: -2.5 } }), -3.6, 0, 0, 0.25), at(budi({ armR: { a: 0.35 } }), -1.95, 0, -0.3, 0.12),
    at(hush({ armR: { a: 2.4 } }), 0.1, 0, 0.5, -0.05), at(citra({ armL: { a: -0.4 } }), 2.3, 0, -0.3, -0.15), at(maya({ mood: "wink", armR: up }), 3.95, 0, 0, -0.25),
  ], { w: 11.4, h: 3.9, y: 1.55, x: 0.3, px: 2200 }),
  trio: () => shoot([at(ani({ mood: "happy", armL: { a: -2.7 } }), -1.75, 0, 0, 0.25), at(hush({ armR: { a: 0.6 } }), 0.05, 0, 0.6, 0), at(citra({ armR: { a: 2.7 } }), 1.85, 0, 0, -0.2)], { w: 6.4, h: 3.8, y: 1.55, x: 0.15, px: 1300 }),
  "hush-hi": () => shoot([at(hush({ mood: "wink", armR: { a: 2.3 } }), 0, 0, 0, -0.22)], { w: 3.7, h: 3.6, y: 1.5, x: 0.1, px: 720 }),
  "hush-shh": () => shoot([at(hush({ shh: true }), 0, 0, 0, -0.12)], { w: 3.5, h: 3.6, y: 1.5, px: 900 }),
  "hush-yay": () => shoot([at(hush({ mood: "happy", armL: { a: -2.4 }, armR: { a: 2.4 }, legL: { a: -0.3 }, legR: { a: 0.3 } }), 0, 0.35, 0, 0.12, 0.05), at(star(), -1.75, 2.9, 0, 0.3, 0.2), at(heart(), 1.7, 2.95, 0, -0.3, -0.2), at(star(C.mint, 0.2), 1.85, 1.0, 0, 0, 0.3), at(coin(), -1.75, 0.95, 0, 0.5, 0, 0.7)], { w: 4.6, h: 4, y: 1.7, px: 900 }),
  "hush-look": () => shoot([at(hush({ armR: { a: 1.7, f: 0.4 } }), -0.3, 0, 0, 0.1), at(lens(), 1.55, 1.95, 0.5, -0.2, -0.45)], { w: 4.6, h: 3.6, y: 1.5, x: 0.15, px: 800 }),
  "hush-wrap": () => shoot([at(hush({ mood: "happy", armL: { a: -0.3, f: 1.2 }, armR: { a: 0.9 } }), -0.75, 0, -0.2, 0.25), at(present({ s: 1.05 }), 1.15, 0, 0.7, -0.5), at(stock("nvidia", C.sun), 1.05, 2.45, 0.6, -0.3, 0.15, 0.42), at(stock("apple", C.mint), 2.05, 2.1, 0.4, -0.4, -0.15, 0.36)], { w: 5, h: 3.8, y: 1.55, x: 0.25, px: 1000 }),
  givers: () => shoot([at(budi({ mood: "happy", armR: { a: 2.5 } }), -1.55, 0, 0, 0.3), at(citra({ armL: { a: -2.5 } }), 1.55, 0, 0, -0.3), at(present({ s: 1.05, open: false }), 0, 0, 0.4, -0.5), at(coin(), -0.42, 2.35, 0.4, 0.5, 0.2), at(coin(C.mint), 0.45, 2.75, 0.3, -0.5)], { w: 5.5, h: 3.7, y: 1.5, x: 0.12, px: 1100 }),
  opens: () => shoot([at(maya({ mood: "happy", armL: upL, armR: up }), -0.95, 0, 0, 0.25), at(present({ s: 1.1, open: true }), 0.95, 0, 0.3, -0.4), at(stock("tesla", C.coral), 0.75, 1.75, 0.4, -0.2, 0.1, 0.42), at(star(C.sun, 0.2), 0.05, 2.75, 0, 0, 0.3), at(star(C.mint, 0.16), 1.6, 1.25, 0.6, 0, 0.2)], { w: 5.3, h: 3.7, y: 1.55, x: 0.35, px: 1100 }),
  jump: () => shoot([at(ani({ mood: "happy", armL: upL, armR: up, legL: { a: -0.35 }, legR: { a: 0.3, f: -0.5 } }), 0, 0.3, 0, 0.35, -0.08), at(coin(), -1.15, 2.95, 0.3, 0.5, 0.2, 0.8), at(coin(C.mint), 1.25, 2.75, 0, -0.5, 0, 0.8)], { w: 4.2, h: 3.7, y: 1.65, x: 0.15, px: 800 }),
  mail: () => shoot([at(budi({ mood: "wink", armR: { a: 2.2 } }), -0.4, 0, 0, 0.25), at(envelope(), 1.15, 2.15, 0.2, -0.2, 0.15, 0.85)], { w: 3.6, h: 3.6, y: 1.5, x: 0.25, px: 700 }),
  gift: () => shoot([at(present(), 0, 0, 0, -0.5)], { w: 2.4, h: 2.4, y: 0.85, px: 500, tiltDown: 0.25 }),
  "gift-base": () => shoot([at(present({ parts: "base" }), 0, 0, 0, -0.5)], { w: 2.2, h: 2.2 * 843 / 800, y: 0.85, px: 800, tiltDown: 0.3 }),
  "gift-lid": () => shoot([at(present({ parts: "lid" }), 0, 0, 0, -0.5)], { w: 2.2, h: 2.2 * 843 / 800, y: 0.85, px: 800, tiltDown: 0.3, ground: false }),
  "card-birthday": () => shoot([at(hush({ mood: "happy", armL: { a: -2.3 }, armR: { a: 0.9 } }), -0.95, 0, 0, 0.2, 0, 0.8), at(hat(), -1.0, 1.75, 0.35, 0, 0.1, 0.8), at(cake(), 1.2, 0, 0.4), at(star(C.coral, 0.2), 2.4, 2.2, 0, 0, 0.3), at(star(C.violet, 0.16), 0.55, 2.5, 0, 0, 0.1), at(heart(C.coral, 0.2), -2.45, 0.9)], { ...card, y: 1.2, bg: 0xffd56b }),
  "card-new-year": () => shoot([at(budi({ mood: "happy", armL: upL, armR: up }), -1.3, 0, 0, 0.2, 0, 0.8), at(hat([C.sun, C.coral]), -1.3, 2.3, 0.1, 0, 0.12, 0.7), at(citra({ mood: "happy", armL: upL, armR: up }), 1.3, 0, 0, -0.2, 0, 0.8), at(hat([C.coral, C.white]), 1.3, 2.1, 0.1, 0, -0.12, 0.7), at(star(C.sun, 0.34), 0, 1.9, 0, 0, 0.1), at(star(C.coral, 0.2), -0.35, 1.0), at(star(C.white, 0.17), 0.4, 1.2), at(star(C.sun, 0.2), 2.6, 1.9), at(star(C.white, 0.2), -2.6, 1.7), at(star(C.mint, 0.16), 2.4, 0.7), at(star(C.pink, 0.16), -2.4, 0.6)], { ...card, y: 1.35, bg: 0x6b4ff0 }),
  "card-wedding": () => shoot([at(maya({ hair: "bob", hairColor: 0x2b1b3d, shirt: C.white, pants: C.white, shoes: C.white, badge: C.pink, mood: "happy", armR: { a: 0.4 } }), -0.72, 0, 0, 0.2, 0, 0.85), at(veil(), -0.72, 2.28, 0.05, 0.2, 0, 0.8), at(budi({ shirt: 0x2b3a67, badge: C.coral, armL: { a: -0.4 } }), 0.8, 0, 0, -0.2, 0, 0.85), at(heart(C.coral, 0.36), 0, 2.55, 0.2, 0.2), at(heart(C.white, 0.2), 2.1, 1.9, 0, -0.3, -0.2), at(heart(C.coral, 0.22), -2.2, 1.5, 0, 0.3, 0.2), at(heart(C.coral, 0.15), 2.4, 0.9)], { ...card, y: 1.42, bg: 0xffb6d6 }),
  "card-thanks": () => shoot([at(citra({ mood: "happy", armL: { a: -0.35, f: 1.5 }, armR: { a: 0.35, f: 1.5 } }), 0, 0, 0, 0, 0, 0.85), at(heart(C.coral, 0.42), 0, 0.98, 0.95), at(star(C.sun, 0.24), -1.8, 1.9, 0, 0, 0.2), at(star(C.white, 0.2), 1.8, 2.0, 0, 0, -0.2), at(heart(C.white, 0.18), 2.3, 0.9), at(heart(C.sun, 0.18), -2.3, 0.8)], { ...card, y: 1.25, bg: 0x7fe0bd }),
  star: () => shoot([at(star(), 0, 1, 0, 0.3, 0.15)], { w: 0.9, h: 0.9, y: 1, px: 220, ground: false }),
  heart: () => shoot([at(heart(), 0, 1.02, 0, -0.3, -0.12)], { w: 0.95, h: 0.95, y: 1, px: 220, ground: false }),
  coin: () => shoot([at(coin(), 0, 1, 0, 0.45, 0.12)], { w: 1.05, h: 1.05, y: 1, px: 220, ground: false }),
  "coin-mint": () => shoot([at(coin(C.mint), 0, 1, 0, -0.45, -0.1)], { w: 1.05, h: 1.05, y: 1, px: 220, ground: false }),
  ...Object.fromEntries([["apple", C.lilac], ["nvidia", C.mint], ["tesla", C.coral], ["microsoft", C.sky]].map(([n, rim]) => [`stock-${n}`, () => shoot([at(stock(n, rim), 0, 2, 0, -0.28)], { w: 2.4, h: 2.4, y: 2, px: 400, tiltDown: 0.08, ground: false })])),
};
/** Moving toys. `k` swings from -1 to 1 over the frames, and the page plays them forth and back. */
export const FRAMES = 7;
const moving = {
  cast: (k) => [[
    at(ani({ mood: "happy", armL: { a: -2.5 + 0.3 * k }, armR: { a: 0.35 + 0.1 * k } }), -3.6, 0, 0, 0.25, 0.03 * k), at(budi({ armR: { a: 0.4 - 0.15 * k }, armL: { a: -0.3 - 0.15 * k }, tilt: -0.06 * k }), -1.95, 0, -0.3, 0.12, -0.03 * k),
    at(hush({ armR: { a: 2.4 + 0.35 * k }, armL: { a: -0.6 + 0.15 * k } }), 0.1, 0, 0.5, -0.05, -0.035 * k), at(citra({ armL: { a: -0.45 + 0.15 * k }, armR: { a: 0.4 + 0.15 * k }, tilt: 0.06 * k }), 2.3, 0, -0.3, -0.15, 0.03 * k), at(maya({ mood: "wink", armR: { a: 2.55 - 0.3 * k } }), 3.95, 0, 0, -0.25, -0.03 * k),
  ], { w: 11.6, h: 4, y: 1.6, x: 0.3, px: 1400 }],
  trio: (k) => [[at(ani({ mood: "happy", armL: { a: -2.6 + 0.3 * k } }), -1.75, 0, 0, 0.25, 0.035 * k), at(hush({ armR: { a: 0.7 + 0.25 * k }, armL: { a: -0.7 + 0.25 * k } }), 0.05, 0.06 + 0.06 * k, 0.6, 0, -0.03 * k), at(citra({ armR: { a: 2.6 + 0.3 * k }, tilt: -0.05 * k }), 1.85, 0, 0, -0.2, 0.035 * k)], { w: 6.5, h: 3.9, y: 1.6, x: 0.15, px: 900 }],
  "hush-hi": (k) => [[at(hush({ mood: "wink", armR: { a: 2.25 + 0.4 * k }, armL: { a: -0.7 - 0.25 * k }, legL: { f: 0.25 * k }, legR: { f: -0.25 * k } }), 0, 0.12 - 0.06 * k, 0, -0.22 + 0.05 * k, -0.06 * k)], { w: 4, h: 3.9, y: 1.6, x: 0.1, px: 720 }],
  "hush-shh": (k) => [[at(hush({ shh: true, armL: { a: -0.5 - 0.12 * k } }), 0, 0.22 + 0.16 * k, 0, -0.12, 0.02 * k), at(star(C.sun, 0.2), -1.55, 2.6 - 0.12 * k, 0, 0.3, 0.2 + 0.2 * k), at(heart(C.pink, 0.2), 1.6, 2.4 + 0.12 * k, 0, -0.3, -0.15 * k)], { w: 4, h: 4, y: 1.7, px: 760 }],
  "hush-yay": (k) => [[at(hush({ mood: "happy", armL: { a: -2.35 - 0.3 * k }, armR: { a: 2.35 + 0.3 * k }, legL: { a: -0.3 - 0.15 * k }, legR: { a: 0.3 + 0.15 * k } }), 0, 0.4 + 0.3 * k, 0, 0.12, 0.04 * k)], { w: 3.9, h: 4.6, y: 2.05, px: 480 }],
  "hush-look": (k) => [[at(hush({ armR: { a: 1.7 + 0.1 * k, f: 0.4 }, legL: { f: 0.15 * k }, legR: { f: -0.15 * k } }), -0.3 + 0.08 * k, 0, 0, 0.1 + 0.08 * k, -0.03 * k), at(lens(), 1.55 + 0.16 * k, 1.95 + 0.1 * k, 0.5, -0.2, -0.45 - 0.1 * k)], { w: 4.9, h: 3.8, y: 1.55, x: 0.2, px: 760 }],
  "hush-wrap": (k) => [[at(hush({ mood: "happy", armL: { a: -0.3, f: 1.2 + 0.2 * k }, armR: { a: 0.9 + 0.2 * k } }), -0.75, 0, -0.2, 0.25, 0.025 * k), at(present({ s: 1.05 }), 1.15, 0, 0.7, -0.5), at(stock("nvidia", C.sun), 1.05, 2.45 + 0.13 * k, 0.6, -0.3 + 0.3 * k, 0.15, 0.42), at(stock("apple", C.mint), 2.05, 2.1 - 0.13 * k, 0.4, -0.4 - 0.3 * k, -0.15, 0.36)], { w: 5.2, h: 4, y: 1.6, x: 0.25, px: 800 }],
  jump: (k) => [[at(ani({ mood: "happy", armL: { a: -2.35 - 0.35 * k }, armR: { a: 2.35 + 0.35 * k }, legL: { a: -0.15 - 0.22 * k }, legR: { a: 0.12 + 0.2 * k, f: -0.3 - 0.3 * k } }), 0, 0.4 + 0.36 * k, 0, 0.35, -0.06), at(coin(), -1.3, 2.9 - 0.15 * k, 0.3, 0.5 + 0.35 * k, 0.2, 0.8), at(coin(C.mint), 1.4, 2.7 + 0.15 * k, 0, -0.5 - 0.35 * k, 0, 0.8)], { w: 4.4, h: 4.3, y: 1.95, x: 0.1, px: 520 }],
  mail: (k) => [[at(budi({ mood: "wink", armR: { a: 2.2 + 0.22 * k }, armL: { a: -0.35 - 0.2 * k }, tilt: 0.07 * k, legL: { f: 0.2 * k }, legR: { f: -0.2 * k } }), -0.4, 0.03, 0, 0.25, 0.03 * k), at(envelope(), 1.15 - 0.1 * k, 2.15 + 0.17 * k, 0.2, -0.2, 0.15 + 0.14 * k, 0.85)], { w: 3.9, h: 3.8, y: 1.6, x: 0.25, px: 560 }],
};
for (const [name, pose] of Object.entries(moving))
  for (let i = 0; i < FRAMES; i++) window.scenes[`live-${name}-${i}`] = () => shoot(...pose(-Math.cos((Math.PI * i) / (FRAMES - 1))));
window.ready = 1;
