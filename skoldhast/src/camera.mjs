/* Side-scrolling on narrow upright screens. All distances in the camera are
 * world units except the sizes in CSS pixels per horse length. */
import { HL } from './sim.mjs';

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

// Fade out for a tablet or a nearly square window. A staged shot keeps its
// own composition, including the scale used to fit a speaker and a prop.
export function phoneFollow(width, height, game) {
    if (game.camHint || game.camLook || game.busy || game.hideHero || game.vista) return 0;
    return clamp((600 - width) / 160, 0, 1) * clamp((height / width - 1.15) / .3, 0, 1);
}

// The coast has a closer camera than the other books. With reduced motion
// hold one intermediate distance through starts, stops and changes of gait.
export function coastPixels(width, gallop, reduced) {
    const rest = clamp(width / 4.4, 76, 92);
    const run = clamp(width / 5.9, 55, 70);
    return rest + (run - rest) * (reduced ? .5 : gallop);
}

// Forest and space already show lots of ground on shorter phones. Widen
// only tight views, without also shrinking the tree climb or the star jumps.
export function wideZoom(width, height, zoom, phone) {
    const limit = Math.max(width / 7.15, height / 15.5, 48) / HL;
    return zoom + (Math.min(zoom, limit) - zoom) * phone;
}

// The two rows of touch buttons take 184px plus the bottom inset. Leave
// a little room above them for the hooves. The ground is drawn four lengths
// beyond the bottom of the page, so a short phone can use some of that space.
export function clearControls(y, feet, zoom, height, phone) {
    const belowCentre = Math.max(.04 * height, height / 2 - 232);
    return y + phone * clamp(feet - y - belowCentre / zoom, 0, 1.5 * HL);
}

// Smoothing the entire pan puts the camera up to a few lengths behind a
// gallop. Carry the player's actual travel and ease only the remaining pan.
// Stop at the target, including when a page edge prevents more scrolling.
export function followX(cam, x, target, k, phone) {
    const dx = x - (cam.lastHeroX ?? x);
    cam.lastHeroX = x;
    const gap = target - cam.x;
    const travel = Math.abs(dx) > HL ? 0 : dx * phone;
    const from = cam.x + clamp(travel, Math.min(0, gap), Math.max(0, gap));
    return from + (target - from) * k;
}
