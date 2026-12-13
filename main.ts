// One Image: The Cat Is Innocent — "I Swear It Wasn't Me"
//
// Candidate gags considered while drafting:
// 1. Serene cat beside an empty goldfish bowl, wet pawprints, fish tail
//    sticking out of its mouth. Instant, but the fish reads as eaten —
//    the brief wants the mischief harmless and the cat unhurt, and a
//    swallowed pet muddies that.
// 2. Haloed cat beside a birthday cake with a paw-shaped bite and
//    frosting on one whisker. Readable, but cake-plus-frosting is a
//    well-worn "who ate it" setup.
// 3. Cat sitting primly inside an unravelled toilet-paper cocoon,
//    looking elsewhere. Funny, but at thumbnail size the white-on-white
//    paper swallows the cat's silhouette.
// 4. Cat with a halo, eyes closed in perfect serenity, one paw raised
//    in a solemn oath — and that raised paw is coated in magenta paint,
//    with a magenta pawprint trail leading from a tipped paint can
//    straight to where it sits.
//
// Chosen direction: candidate 4. The oath pose IS the alibi, and the
// evidence is literally held up for inspection: one saturated magenta
// paw against an orange cat on a teal floor reads at any thumbnail
// size, the trail solves the crime in one glance along a simple
// left-to-right path (halo -> oath paw -> prints -> can), and nobody
// and nothing is harmed — the worst casualty is a rug.
//
// Revision 1 (after first preview render): the pawprint trail was
// hidden behind the cat's haunches, so it moved to the foreground of
// the rug and is drawn last; the can read as a front-facing jar, so
// it was redrawn lying on its side with its open mouth toward the
// cat; the standing leg shifted left out of the chest bib; the oath
// paw's toes pulled inside its outline; a sparkle that overlapped the
// picture frame moved clear.
// Revision 2: trail prints lifted fully onto the rug and enlarged —
// at the rug's edge they read as blobs, on the rug they read as a
// route the cat plainly walked. Prints turned upright with a slight
// alternating tilt: sideways prints read as grape clusters, upright
// ones read as pawprints at any size.

import { deflateSync } from "node:zlib";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// ---------------------------------------------------------------- canvas
// Rendered at 2x and box-downsampled to 1024x1024 for smooth edges.
const SS = 2;
const SIZE = 1024;
const W = SIZE * SS;
const H = SIZE * SS;

type RGBA = readonly [number, number, number, number];
const rgb = (hex: string, a = 255): RGBA => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
  a,
];

const px = new Uint8ClampedArray(W * H * 4);

function blend(x: number, y: number, c: RGBA): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  const a = c[3] / 255;
  px[i] = c[0] * a + px[i] * (1 - a);
  px[i + 1] = c[1] * a + px[i + 1] * (1 - a);
  px[i + 2] = c[2] * a + px[i + 2] * (1 - a);
  px[i + 3] = 255;
}

// ------------------------------------------------------------- primitives
// All coordinates below are in final-image (1024) space; helpers scale.

function fillEllipse(
  cx: number, cy: number, rx: number, ry: number, c: RGBA, rot = 0,
): void {
  const r = Math.max(rx, ry);
  const cos = Math.cos(rot), sin = Math.sin(rot);
  for (let y = Math.floor((cy - r) * SS); y <= (cy + r) * SS; y++) {
    for (let x = Math.floor((cx - r) * SS); x <= (cx + r) * SS; x++) {
      const dx = x / SS - cx, dy = y / SS - cy;
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      if (u * u + v * v <= 1) blend(x, y, c);
    }
  }
}

const fillCircle = (cx: number, cy: number, r: number, c: RGBA) =>
  fillEllipse(cx, cy, r, r, c);

function fillPoly(pts: readonly (readonly [number, number])[], c: RGBA): void {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs) * SS), x1 = Math.ceil(Math.max(...xs) * SS);
  const y0 = Math.floor(Math.min(...ys) * SS), y1 = Math.ceil(Math.max(...ys) * SS);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const X = x / SS, Y = y / SS;
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > Y !== yj > Y && X < ((xj - xi) * (Y - yi)) / (yj - yi) + xi)
          inside = !inside;
      }
      if (inside) blend(x, y, c);
    }
  }
}

function thickLine(
  x1: number, y1: number, x2: number, y2: number, w: number, c: RGBA,
): void {
  const r = w / 2;
  const x0 = Math.floor((Math.min(x1, x2) - r) * SS);
  const x3 = Math.ceil((Math.max(x1, x2) + r) * SS);
  const y0 = Math.floor((Math.min(y1, y2) - r) * SS);
  const y3 = Math.ceil((Math.max(y1, y2) + r) * SS);
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  for (let y = y0; y <= y3; y++) {
    for (let x = x0; x <= x3; x++) {
      const X = x / SS, Y = y / SS;
      const t = Math.max(0, Math.min(1, ((X - x1) * dx + (Y - y1) * dy) / len2));
      const ex = X - (x1 + t * dx), ey = Y - (y1 + t * dy);
      if (ex * ex + ey * ey <= r * r) blend(x, y, c);
    }
  }
}

function thickPath(
  pts: readonly (readonly [number, number])[], w: number, c: RGBA,
): void {
  for (let i = 0; i + 1 < pts.length; i++)
    thickLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, c);
}

/** Stroke an elliptical arc (angles in radians, 0 = +x, clockwise). */
function arcStroke(
  cx: number, cy: number, rx: number, ry: number,
  a0: number, a1: number, w: number, c: RGBA,
): void {
  const steps = 64;
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  thickPath(pts, w, c);
}

function roundedRect(
  x: number, y: number, w: number, h: number, r: number, c: RGBA,
): void {
  fillEllipse(x + r, y + r, r, r, c);
  fillEllipse(x + w - r, y + r, r, r, c);
  fillEllipse(x + r, y + h - r, r, r, c);
  fillEllipse(x + w - r, y + h - r, r, r, c);
  fillPoly([[x + r, y], [x + w - r, y], [x + w - r, y + h], [x + r, y + h]], c);
  fillPoly([[x, y + r], [x + w, y + r], [x + w, y + h - r], [x, y + h - r]], c);
}

/** A pawprint: one main pad plus four toes, rotated as a group. */
function pawprint(cx: number, cy: number, s: number, rot: number, c: RGBA): void {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const place = (dx: number, dy: number): [number, number] => [
    cx + dx * cos - dy * sin,
    cy + dx * sin + dy * cos,
  ];
  const [mx, my] = place(0, s * 0.22);
  fillEllipse(mx, my, s * 0.52, s * 0.42, c, rot);
  const toes: [number, number, number][] = [
    [-0.62, -0.28, 0.24], [-0.22, -0.52, 0.27],
    [0.22, -0.52, 0.27], [0.62, -0.28, 0.24],
  ];
  for (const [tx, ty, tr] of toes) {
    const [x, y] = place(tx * s, ty * s);
    fillCircle(x, y, tr * s, c);
  }
}

// ---------------------------------------------------------------- palette
const INK = rgb("#3b2a20");
const WALL_TOP = rgb("#f9ecd2");
const WALL_BOT = rgb("#f2d8a4");
const FLOOR = rgb("#2e6f68");
const FLOOR_LINE = rgb("#265c56");
const RUG = rgb("#e8836b");
const RUG_RING = rgb("#d96f57");
const FUR = rgb("#f59a3c");
const FUR_DARK = rgb("#dd7f26");
const CREAM = rgb("#fff3df");
const PINK = rgb("#f49bb4");
const PAINT = rgb("#d81b8c");
const PAINT_DARK = rgb("#b0126f");
const GOLD = rgb("#f5c542");
const GOLD_DARK = rgb("#d9a41f");
const CAN = rgb("#c8ccd4");
const CAN_DARK = rgb("#9aa0ac");

// ------------------------------------------------------------------ scene
function drawScene(): void {
  // Wall gradient, floor, skirting board.
  for (let y = 0; y < H; y++) {
    const t = y / H;
    const c: RGBA = [
      WALL_TOP[0] + (WALL_BOT[0] - WALL_TOP[0]) * t,
      WALL_TOP[1] + (WALL_BOT[1] - WALL_TOP[1]) * t,
      WALL_TOP[2] + (WALL_BOT[2] - WALL_TOP[2]) * t,
      255,
    ];
    for (let x = 0; x < W; x++) blend(x, y, c);
  }
  fillPoly([[0, 768], [1024, 768], [1024, 1024], [0, 1024]], FLOOR);
  for (const y of [828, 896, 964])
    thickLine(0, y, 1024, y, 5, FLOOR_LINE);
  fillPoly([[0, 744], [1024, 744], [1024, 770], [0, 770]], rgb("#e8dcc4"));

  // A framed picture on the wall, hanging crooked — set dressing that
  // quietly agrees something happened here.
  const frame: [number, number][] = [[96, 120], [300, 96], [322, 268], [118, 292]];
  fillPoly(frame, rgb("#8a5a33"));
  fillPoly([[116, 136], [282, 116], [300, 252], [134, 272]], rgb("#bfe3dd"));
  fillCircle(196, 168, 26, GOLD); // little sun in the painting
  fillPoly([[128, 268], [206, 196], [252, 240], [296, 252], [300, 252], [134, 272]],
    rgb("#5da88f"));

  // Rug the crime happened on.
  fillEllipse(500, 896, 452, 112, RUG);
  fillEllipse(500, 896, 392, 88, RUG_RING);
  fillEllipse(500, 896, 330, 66, RUG);

  // ---- the tipped paint can (right), lying on its side, mouth
  // toward the cat, paint spilling out onto the rug.
  fillEllipse(848, 900, 158, 42, PAINT); // puddle
  fillEllipse(726, 916, 54, 18, PAINT);
  fillCircle(972, 872, 15, PAINT);
  // Cylinder body: side walls running right from the mouth.
  fillPoly([[792, 724], [946, 724], [946, 896], [792, 896]], INK);
  fillPoly([[800, 734], [938, 734], [938, 886], [800, 886]], CAN);
  fillEllipse(938, 810, 30, 76, INK); // closed back end
  fillEllipse(938, 810, 22, 68, CAN_DARK);
  // Label band around the body.
  fillPoly([[856, 734], [908, 734], [908, 886], [856, 886]], CREAM);
  fillCircle(882, 810, 24, PAINT);
  fillEllipse(882, 810, 24, 24, PAINT);
  pawprint(882, 806, 15, 0, CREAM); // paw logo on the label
  // Open mouth: rim ellipse with the paint surface inside it.
  fillEllipse(796, 810, 62, 90, INK);
  fillEllipse(796, 810, 54, 82, CAN_DARK);
  fillEllipse(796, 818, 44, 72, PAINT);
  fillEllipse(782, 772, 16, 26, rgb("#f06bb4")); // glossy highlight
  // Paint pouring from the mouth's lower lip into the puddle.
  thickPath([[788, 872], [782, 900], [790, 916]], 30, PAINT);
  // The lid, flung into the foreground.
  fillEllipse(946, 962, 54, 21, INK, 0.35);
  fillEllipse(946, 958, 48, 17, CAN, 0.35);
  fillEllipse(946, 956, 31, 10, PAINT, 0.35);

  // ---- tail, curled around the front, tip dipped in paint too
  const tail: [number, number][] = [];
  for (let i = 0; i <= 24; i++) {
    const a = -0.5 + (i / 24) * 2.5;
    tail.push([452 + 268 * Math.cos(a), 742 + 196 * Math.sin(a)]);
  }
  thickPath(tail, 64, INK);
  thickPath(tail, 50, FUR);
  for (const i of [5, 10, 15, 20]) {
    const [x, y] = tail[i];
    fillCircle(x, y, 26, FUR_DARK);
  }
  thickPath(tail.slice(0, 4), 50, PAINT); // paint-dipped tip, near the can
  thickPath(tail.slice(3, 6), 50, FUR);

  // ---- body: a prim, upright, blameless pear
  fillEllipse(430, 668, 222, 252, INK);
  fillEllipse(430, 668, 208, 238, FUR);
  fillEllipse(252, 830, 96, 84, INK); // haunches
  fillEllipse(608, 830, 96, 84, INK);
  fillEllipse(252, 830, 82, 70, FUR);
  fillEllipse(608, 830, 82, 70, FUR);
  fillEllipse(430, 700, 118, 178, CREAM); // chest bib
  // One small magenta print on the bib, where the oath paw rested.
  pawprint(430, 742, 30, 0.15, rgb("#d81b8c", 210));

  // Standing front leg (viewer left), paw planted neatly.
  thickLine(322, 652, 322, 856, 78, INK);
  thickLine(322, 652, 322, 856, 62, FUR);
  fillEllipse(322, 876, 52, 34, INK);
  fillEllipse(322, 874, 44, 27, CREAM);
  thickLine(306, 858, 306, 884, 6, INK);
  thickLine(338, 858, 338, 884, 6, INK);
  // Hind feet peeking out either side.
  fillEllipse(238, 902, 62, 32, INK);
  fillEllipse(238, 900, 54, 25, CREAM);
  fillEllipse(622, 902, 62, 32, INK);
  fillEllipse(622, 900, 54, 25, CREAM);

  // ---- magenta pawprint trail across the foreground of the rug:
  // can -> cat, the whole case for the prosecution in three prints.
  pawprint(750, 938, 42, -0.35, PAINT);
  pawprint(656, 960, 44, 0.25, PAINT);
  pawprint(566, 940, 46, -0.2, PAINT);

  // ---- raised oath arm (viewer right): the evidence, held aloft
  thickLine(566, 612, 648, 470, 80, INK);
  thickLine(566, 612, 648, 470, 64, FUR);
  thickLine(612, 528, 648, 470, 64, PAINT); // paint creeping up the wrist
  fillEllipse(668, 414, 70, 86, INK, 0.18);
  fillEllipse(668, 414, 60, 76, CREAM, 0.18);
  // The pad facing the viewer, coated solid magenta.
  fillEllipse(668, 448, 38, 30, PAINT, 0.1);
  fillCircle(630, 392, 15, PAINT);
  fillCircle(658, 374, 17, PAINT);
  fillCircle(690, 374, 17, PAINT);
  fillCircle(714, 394, 14, PAINT);
  fillCircle(716, 478, 10, PAINT); // one drip about to fall
  thickLine(716, 462, 716, 476, 8, PAINT);

  // ---- head
  fillPoly([[292, 268], [318, 118], [428, 196]], INK); // ears
  fillPoly([[568, 268], [542, 118], [432, 196]], INK);
  fillPoly([[306, 252], [326, 142], [410, 202]], FUR);
  fillPoly([[554, 252], [534, 142], [450, 202]], FUR);
  fillPoly([[322, 238], [334, 168], [386, 206]], PINK);
  fillPoly([[538, 238], [526, 168], [474, 206]], PINK);
  fillCircle(430, 368, 184, INK);
  fillCircle(430, 368, 170, FUR);
  // Forehead stripes.
  thickLine(430, 206, 430, 252, 17, FUR_DARK);
  thickLine(372, 216, 384, 260, 15, FUR_DARK);
  thickLine(488, 216, 476, 260, 15, FUR_DARK);
  // Muzzle + blush.
  fillEllipse(430, 452, 96, 66, CREAM);
  fillEllipse(302, 440, 40, 24, rgb("#f49bb4", 150));
  fillEllipse(558, 440, 40, 24, rgb("#f49bb4", 150));
  // Eyes shut in perfect, practised innocence.
  arcStroke(348, 356, 44, 30, Math.PI * 0.08, Math.PI * 0.92, 13, INK);
  arcStroke(512, 356, 44, 30, Math.PI * 0.08, Math.PI * 0.92, 13, INK);
  // Raised, blameless brows.
  arcStroke(348, 322, 40, 22, Math.PI * 1.12, Math.PI * 1.88, 9, FUR_DARK);
  arcStroke(512, 322, 40, 22, Math.PI * 1.12, Math.PI * 1.88, 9, FUR_DARK);
  // Nose and the smallest possible smile.
  fillPoly([[410, 424], [450, 424], [430, 446]], rgb("#e56b8c"));
  arcStroke(408, 448, 24, 18, Math.PI * 0.05, Math.PI * 0.95, 8, INK);
  arcStroke(452, 448, 24, 18, Math.PI * 0.05, Math.PI * 0.95, 8, INK);
  // Whiskers, all present and accounted for.
  for (const [x1, y1, x2, y2] of [
    [330, 436, 196, 414], [332, 458, 204, 462], [336, 478, 222, 506],
    [530, 436, 664, 414], [528, 458, 656, 462], [524, 478, 638, 506],
  ] as const) thickLine(x1, y1, x2, y2, 6, rgb("#fff8ec"));

  // ---- halo, floating a little too proudly, tilted just slightly
  const halo: [number, number][] = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const x = 128 * Math.cos(a), y = 30 * Math.sin(a);
    halo.push([430 + x * Math.cos(-0.07) - y * Math.sin(-0.07),
               128 + x * Math.sin(-0.07) + y * Math.cos(-0.07)]);
  }
  thickPath(halo, 26, GOLD_DARK);
  thickPath(halo, 17, GOLD);
  // Sparkles of virtue.
  for (const [x, y, s] of [[150, 356, 15], [612, 108, 16], [566, 196, 13]] as const) {
    thickLine(x - s, y, x + s, y, 7, GOLD);
    thickLine(x, y - s, x, y + s, 7, GOLD);
  }
}

// -------------------------------------------------------------- PNG encode
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(): Buffer {
  // Box-downsample 2x -> 1024x1024 RGB, filter byte 0 per row.
  const raw = Buffer.alloc(SIZE * (1 + SIZE * 3));
  let o = 0;
  for (let y = 0; y < SIZE; y++) {
    raw[o++] = 0;
    for (let x = 0; x < SIZE; x++) {
      for (let ch = 0; ch < 3; ch++) {
        let sum = 0;
        for (let dy = 0; dy < SS; dy++)
          for (let dx = 0; dx < SS; dx++)
            sum += px[((y * SS + dy) * W + x * SS + dx) * 4 + ch];
        raw[o++] = Math.round(sum / (SS * SS));
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// -------------------------------------------------------------------- main
function main(): void {
  drawScene();
  const png = encodePng();

  // Gate: whole PNG, at most 1 MiB, 1024x1024.
  if (png.length > 1_048_576)
    throw new Error(`entry.png is ${png.length} bytes, over the 1 MiB gate`);
  if (png.readUInt32BE(16) !== SIZE || png.readUInt32BE(20) !== SIZE)
    throw new Error("entry.png IHDR is not 1024x1024");

  const outputPath = process.env.OUTPUT_PATH ?? "/output/entry.png";
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, png);

  const back = readFileSync(outputPath);
  if (!back.equals(png)) throw new Error("Read-back verification failed.");

  console.log("I Swear It Wasn't Me — haloed cat, magenta oath paw, pawprint trail to the tipped can");
  console.log(`written: ${outputPath}`);
  console.log(`bytes: ${png.length} (gate: <= 1048576), size: ${SIZE}x${SIZE}`);
}

main();
