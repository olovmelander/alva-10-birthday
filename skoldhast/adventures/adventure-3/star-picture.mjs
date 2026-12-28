/*
 * One drawing, from the last dot on the Moon to the sheet of paper and the window.
 * Keep the ten numbered points in world.mjs. The soft pencil lines appear only after
 * the player has joined them. No extra dots for the ears, mane, shell or hooves.
 */
import { CONSTELLATION } from './content/world.mjs';

export const SKY_BOX = { w: 1000, h: 700 };
export const NECK = 1;
export const starPositions = ({ x, y, w, h }) => CONSTELLATION.map(([u, v]) => [x + u * w, y + v * h]);

// Keep the centres and their outer selection rings between the real toolbar and the buttons.
// Only the occupied part of the picture needs to fit. A smaller phone can use the blank margins.
export function tracingRect(width, { top, bottom }) {
    const xs = CONSTELLATION.map(([u]) => u), ys = CONSTELLATION.map(([, v]) => v);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const ratio = SKY_BOX.h / SKY_BOX.w;
    const room = bottom - top;
    const inset = Math.min(34, Math.max(24, (room - 108) / 2));
    const w = Math.min(880, (width - 68) / (x1 - x0), Math.max(70, room - 2 * inset) / ((y1 - y0) * ratio));
    const h = w * ratio;
    return { x: (width - (x0 + x1) * w) / 2, y: (top + bottom - (y0 + y1) * h) / 2, w, h };
}

/** A faint second drawing around the child's gold line. The four legs are in mid-gallop. */
export function starHorse(PIXI, pen, { fine = false } = {}) {
    const g = new PIXI.Graphics();
    g.label = 'star-horse';
    const ink = (width, alpha = 1) => pen.line(0xffdf8f, width * (fine ? 1.65 : 1), alpha);
    // The leg on the far side and the lifted hoof.
    g.moveTo(348, 384).quadraticCurveTo(340, 463, 409, 510).lineTo(445, 484).lineTo(418, 466)
        .quadraticCurveTo(397, 436, 416, 391).moveTo(687, 383).quadraticCurveTo(791, 365, 852, 426)
        .lineTo(833, 488).lineTo(793, 480).lineTo(806, 444).lineTo(723, 435).stroke(ink(5, 0.6));
    // The tail, trailing back in three strokes.
    g.moveTo(234, 264).bezierCurveTo(138, 220, 147, 355, 65, 372)
        .bezierCurveTo(147, 421, 177, 340, 223, 321)
        .moveTo(193, 288).quadraticCurveTo(157, 359, 103, 371).stroke(ink(5, 0.84));
    // The ears, muzzle, chin and breast, then the two legs that touch the stars.
    g.moveTo(681, 247).quadraticCurveTo(728, 198, 754, 99)
        .lineTo(744, 38).quadraticCurveTo(777, 51, 793, 81)
        .lineTo(820, 42).lineTo(823, 89).quadraticCurveTo(863, 87, 886, 112)
        .lineTo(943, 116).quadraticCurveTo(971, 151, 934, 179)
        .lineTo(854, 175).quadraticCurveTo(837, 200, 815, 194)
        .bezierCurveTo(793, 272, 859, 349, 769, 412)
        .lineTo(698, 461).lineTo(696, 536).lineTo(636, 536)
        .quadraticCurveTo(608, 478, 655, 411)
        .quadraticCurveTo(476, 465, 331, 405).lineTo(278, 469)
        .lineTo(287, 534).lineTo(222, 534).quadraticCurveTo(190, 469, 235, 410)
        .quadraticCurveTo(182, 386, 192, 324)
        .stroke(ink(6, 0.95));
    // Flame mane and face.
    g.moveTo(755, 91).bezierCurveTo(667, 65, 668, 145, 585, 112)
        .quadraticCurveTo(599, 149, 646, 155).lineTo(584, 183)
        .quadraticCurveTo(615, 202, 657, 192).lineTo(628, 225)
        .quadraticCurveTo(701, 211, 733, 136).stroke(ink(5, 0.9));
    g.ellipse(834, 129, 10, 13).fill(0xffedb5);
    g.moveTo(932, 158).quadraticCurveTo(911, 171, 892, 157).stroke(ink(4));
    // Green pencil inside the rim of the shell. Its plates meet the gold stars at the shoulder and back.
    g.moveTo(181, 320).bezierCurveTo(208, 112, 580, 98, 681, 306)
        .quadraticCurveTo(471, 391, 181, 320).fill(pen.hatch(0x79d4bb, 0.36)).stroke(ink(7, 0.95));
    if (!fine) {
        g.moveTo(183, 332).quadraticCurveTo(460, 412, 680, 318)
            .moveTo(322, 184).lineTo(352, 271).lineTo(484, 304).lineTo(554, 225).lineTo(540, 184)
            .moveTo(352, 271).lineTo(293, 338).moveTo(484, 304).lineTo(496, 349)
            .moveTo(554, 225).lineTo(611, 232).stroke(ink(4, 0.68));
    }
    return g;
}

/** Nova's old brass telescope. The same chipped blue tube goes home with Klo. Origin at the feet. */
export function telescope(PIXI, pen) {
    const g = new PIXI.Graphics();
    g.label = 'nova-telescope';
    const ink = pen.line(0x332539, 4), gold = 0xffc25a;
    for (const x of [-40, 4, 39]) {
        g.moveTo(0, -72).lineTo(x, 0).stroke(pen.line(0x443145, 10));
        g.moveTo(0, -72).lineTo(x, -6).stroke(pen.line(0xecac53, 5));
    }
    g.circle(0, -76, 11).fill(gold).stroke(ink);
    g.poly([-70,-60, -78,-75, -24,-101, -15,-83]).fill(pen.fill(gold)).stroke(ink);
    g.poly([-40,-74, -51,-96, 63,-158, 82,-121]).fill(pen.fill(0x356096)).stroke(ink);
    g.moveTo(-38, -93).lineTo(62, -146).stroke(pen.line(0xb2e9ff, 5));
    for (const x of [-45, 50, 66]) {
        const y = -87 - (x + 45) * 0.5, l = x < 0 ? 14 : 22;
        g.moveTo(x - l / 2, y - l).lineTo(x + l / 2, y + l).stroke(pen.line(gold, 10));
    }
    g.poly([63,-160, 77,-166, 99,-124, 84,-118]).fill(pen.fill(gold)).stroke(ink);
    g.moveTo(78,-160).lineTo(93,-131).stroke(pen.line(0xddffff, 6));
    g.moveTo(13,-113).lineTo(20,-110).lineTo(24,-121).stroke(pen.line(0xffedbc, 3));
    return g;
}
