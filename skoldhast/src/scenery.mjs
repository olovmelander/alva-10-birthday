/* Small, camera-bounded pencil highlights. No filters, render textures or RNG. */
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/** Screen y for a backdrop whose painted sea row `seaRow` (0…1 of its height)
 * should sit at world height `seaY`, never uncovering the top of the screen. */
export function seaAnchorY({ H, th, sc, seaY, seaRow, camY, zoom }) {
    return Math.min(0, H / 2 + (seaY - camY) * zoom - seaRow * th * sc);
}
const hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/**
 * Adds only surface light, so a mirror puzzle's actual reflected answer stays
 * untouched. Geometry is built once; each frame changes transforms and alpha.
 * The finite pool and shore edges clip each little mark analytically.
 */
export function createWaterLight(PIXI, water, { underwater = false } = {}) {
    const view = new PIXI.Container();
    const marks = [];
    const count = 36, cell = 185;
    for (let i = 0; i < count; i++) {
        const line = new PIXI.Graphics();
        // Broken and slightly offset strokes preserve a pencil edge at phone size.
        line.moveTo(-0.5, 0).lineTo(-0.13, -0.6).moveTo(-0.07, -0.5).lineTo(0.5, 0)
            .stroke({ width: 1.7, color: 0xffffff, alpha: 0.65 });
        line.moveTo(-0.35, 1.2).lineTo(0.34, 1.5).stroke({ width: 0.75, color: 0xffffff, alpha: 0.38 });
        view.addChild(line);
        marks.push(line);
    }
    let previousColor = -1;
    return {
        view,
        update({ time, cam, width, height, frozen = false, evening = false, lessMotion = false, ripple = 1 }) {
            const left = Math.max(water.x0, cam.x - width / cam.zoom / 2 - 120);
            const right = Math.min(water.x1, cam.x + width / cam.zoom / 2 + 120);
            const top = cam.y - height / cam.zoom / 2, bottom = cam.y + height / cam.zoom / 2;
            view.visible = right > left && bottom > water.top && top < water.top + 185;
            if (!view.visible) return;
            const color = evening ? 0xffe8ae : underwater ? 0xcce7db : 0xfffbec;
            if (color !== previousColor) { for (const mark of marks) mark.tint = color; previousColor = color; }
            const first = Math.floor(left / cell), columns = Math.min(18, Math.ceil((right - first * cell) / cell));
            const t = frozen || lessMotion ? 0 : time;
            const mirror = water.mirror ? 0.7 : 1;
            for (let i = 0; i < count; i++) {
                const col = i % 18, row = Math.floor(i / 18), mark = marks[i];
                if (col >= columns) { mark.visible = false; continue; }
                const n = first + col, seed = n * 3 + row * 517;
                const x = (n + 0.12 + hash(seed) * 0.7) * cell;
                const depth = 13 + row * 61 + hash(seed + 1) * 27;
                const length = 22 + hash(seed + 2) * (row ? 45 : 32);
                const bob = Math.sin(t * 0.65 + seed) * (frozen ? 0 : 1 + clamp(ripple, 0, 1) * 1.5);
                const half = Math.min(length / 2, x - water.x0 - 3, water.x1 - x - 3);
                mark.visible = half > 4;
                if (!mark.visible) continue;
                mark.x = x; mark.y = water.top + depth + bob;
                mark.scale.x = half * 2;
                mark.alpha = (0.17 + (lessMotion || frozen ? 0 : 0.04 * Math.sin(t * 0.7 + seed * 1.3))) * (1 - row * 0.28) * mirror;
            }
        }
    };
}

/** A finite field of pencil dust and underwater daylight. All geometry is
 * constructed once and stays behind the actors. Camera bounds, not world
 * length, determine the work. The waterline clips the shafts analytically. */
export function createAtmosphere(PIXI, { scene = 'land' } = {}) {
    const view = new PIXI.Container(); view.label = 'pencil-atmosphere';
    const rays = [], marks = [];
    // The slanted kelp shafts enter from a cell beyond the right edge.
    const rayCount = scene === 'kelp' ? 6 : 4;
    for (let i = 0; i < rayCount; i++) {
        const ray = new PIXI.Graphics();
        // Sparse broken hatching over a little reserved paper. The shafts have
        // real world depth; moving the camera cannot stretch them to the floor.
        // A soft wedge of light with only a few short, faint strokes inside it:
        // long thin parallel lines read as rain falling through the water.
        const drift = scene === 'kelp' ? -480 : 140;
        ray.poly([-18, 0, 18, 0, drift + 40, 1000, drift - 36, 1000]).fill({ color: 0xe9f0d5, alpha: .034 });
        ray.poly([-8, 0, 8, 0, drift + 10, 1000, drift - 12, 1000]).fill({ color: 0xf4f4d9, alpha: .028 });
        if (scene === 'kelp') {
            // The shallows split one shaft into bands. Fade them in short
            // overlapping sections, so no hard edge hangs just above the bed.
            for (let n = 0; n < 7; n++) {
                const end = 650 + 56 * n, at = (x, y) => x * (1 + y / 560) + drift * y / 1000;
                for (const [x, w, a] of [[-54, 118, 0.019], [-79, 11, 0.023], [23, 12, 0.02], [90, 35, 0.012]]) {
                    ray.poly([x, 0, x + w, 0, at(x + w, end), end, at(x, end), end])
                        .fill({ color: 0xcaffdf, alpha: a });
                }
            }
        }
        for (let j = 0; j < 3; j++) {
            const x = -10 + j * 10;
            for (let part = 0; part < 3; part++) {
                const y = 60 + part * 300 + j % 3 * 41, end = y + 70 - part * 10;
                ray.moveTo(x + y * drift / 1000, y).lineTo(x + end * drift / 1000 + j * 2, end)
                    .stroke({ width: 3 + j % 2, color: 0xf4f4d9, alpha: (.06 - part * .015) });
            }
        }
        view.addChild(ray); rays.push(ray);
    }
    for (let i = 0; i < 24; i++) {
        // A speck of sunlit pollen (or drifting plankton): reserved paper with
        // a faint halo and one short pencil mark, never a star or a glint,
        // which belong to the colouring pencils that can be picked up.
        const mark = new PIXI.Graphics();
        mark.circle(0, 0, 4.2).fill({ color: 0xffffff, alpha: .16 });
        mark.circle(0, 0, 1.7).fill({ color: 0xffffff, alpha: .85 });
        mark.moveTo(-2.5, 1.5).lineTo(1, -1.5).stroke({ width: 1.1, color: 0xffffff, alpha: .45 });
        view.addChild(mark); marks.push(mark);
    }
    const state = { count: marks.length, rays: rays.length, region: scene, reducedMotion: false };
    view.atmosphere = state;
    return {
        view,
        update({ cam, width, height, time, lessMotion = false, evening = false, waterTop = 0 }) {
            const underwater = scene === 'kelp' || scene === 'viken' && cam.y > waterTop - 250;
            const steppe = scene === 'land' && cam.x > 2000 && cam.x < 15700;
            view.visible = underwater || steppe;
            if (!view.visible) return;
            state.reducedMotion = lessMotion;
            const left = cam.x - width / cam.zoom / 2, top = cam.y - height / cam.zoom / 2;
            const right = cam.x + width / cam.zoom / 2, bottom = cam.y + height / cam.zoom / 2;
            const t = lessMotion ? 0 : time;
            const rayCell = 850, firstRay = Math.floor((left - 260) / rayCell);
            for (let i = 0; i < rays.length; i++) {
                const ray = rays[i], cell = firstRay + i;
                const depth = 1450 + hash(cell + 21) * 750;
                ray.visible = underwater && !evening && bottom > waterTop && top < waterTop + depth
                    && cell * rayCell < right + (scene === 'kelp' ? 850 : 60);
                if (!ray.visible) continue;
                ray.x = cell * rayCell + hash(cell + 83) * 145;
                // The land entrance is a roofed coastal tunnel. Open-water
                // daylight cannot slant back under the ceiling at x = 1400.
                if (scene === 'kelp' && ray.x - 810 < 1400) { ray.visible = false; continue; }
                ray.y = waterTop;
                ray.scale.y = depth / 1000;
                if (scene === 'kelp') ray.scale.x = 1 + Math.sin(t * 0.34 + cell) * 0.15;
                ray.alpha = scene === 'kelp' ? 1 : .45;
            }
            const cellW = underwater ? 620 : 300;
            const columns = Math.min(6, Math.max(2, Math.ceil((right - left) / cellW)));
            const cellH = underwater ? 580 : (bottom - top + 180) / Math.ceil(marks.length / columns);
            const driftX = steppe ? t * 13 : Math.sin(t * .17) * 9, driftY = underwater ? t * 4 : -t * 1.5;
            const firstX = Math.floor((left - driftX) / cellW), firstY = Math.floor((top + driftY) / cellH);
            for (let i = 0; i < marks.length; i++) {
                const mark = marks[i], col = firstX + i % columns, row = firstY + Math.floor(i / columns);
                const seed = col * 157 + row * 31;
                mark.x = (col + .1 + hash(seed) * .8) * cellW + driftX;
                mark.y = (row + .14 + hash(seed + 1) * .7) * cellH - driftY;
                mark.visible = mark.x > left - 20 && mark.x < right + 20 && mark.y > top - 20 && mark.y < bottom + 20 && (!underwater || mark.y > waterTop + 14);
                mark.tint = evening ? 0xffeabd : underwater ? 0xe6f4e2 : 0xfff3cf;
                // a slow twinkle as each speck turns in the light (still with reduced motion)
                const twinkle = .62 + .38 * Math.sin(t * (.7 + hash(seed + 3) * .8) + seed);
                mark.alpha = (underwater ? .3 : .62) * twinkle;
                mark.scale.set(underwater ? .7 + hash(seed + 2) * .6 : .8 + hash(seed + 2) * .5);
            }
        }
    };
}

/** The sea beyond the shallows, after PLASK. Coordinates are relative to the far horizon.
 * The sun is the original sprite, lowered between the headlands. */
export function createEveningCoast(PIXI) {
    const view = new PIXI.Container(), hills = new PIXI.Graphics(), light = new PIXI.Graphics();
    view.label = 'evening-coast';
    view.addChild(light, hills);
    // Warm sky over blue water, on top of the original streaks of pencil.
    for (let i = 12; i >= 1; i--) {
        light.ellipse(0, -85, i * 36, i * 20).fill({ color: i > 6 ? 0xf97162 : 0xfff0a2, alpha: i > 6 ? 0.045 : 0.13 });
    }
    for (let i = 0; i < 6; i++) {
        const y = -165 + i * 25, x = i % 2 ? 80 + i * 15 : -240 + i * 12;
        light.moveTo(x, y).quadraticCurveTo(x + 76, y + 2, x + 224, y - 6)
            .stroke({ width: 3 + hash(i) * 7, color: 0xffedb2, alpha: 0.28, cap: 'round' });
    }
    // A ragged blue edge and a second, nearer bank with a few pines in silhouette.
    const shore = (x, length, height, dir, color, seed, near) => {
        const line = [];
        for (let i = 0; i <= 96; i++) {
            const u = i / 96, px = x + dir * length * u;
            const y = -height * Math.pow(u, 0.64) * (0.74 + 0.15 * Math.sin(17 * u + seed) + 0.12 * Math.cos(34 * u) + 0.06 * hash(i));
            line.push(px, y);
            if (near && i > 7 && hash(i + seed) > 0.54) {
                const h = (10 + 28 * hash(i + 8)) * Math.sqrt(u);
                hills.poly([px - h * 0.25, y + 4, px + 1, y - h, px + h * 0.25, y + 4]).fill({ color, alpha: 0.56 });
            }
        }
        hills.poly([...line, x + dir * length, 2, x, 1]).fill({ color, alpha: near ? 0.63 : 0.36 });
        hills.poly(line, false).stroke({ width: 2, color, alpha: 0.6 });
    };
    shore(-46, 620, 69, -1, 0xab6878, 3, false);
    shore(72, 1520, 98, 1, 0xa96476, 8, false);
    shore(-170, 496, 72, -1, 0x58537a, 7, true);
    shore(590, 990, 117, 1, 0x645277, 1, true);
    for (let i = 0; i < 15; i++) {
        hills.rect(-680, i * 10, 2320, 10).fill({ color: 0x536a9b, alpha: 0.38 * (1 - i / 15) });
    }
    // Broken hatching widens towards the near shore. Two groups catch the light in turn.
    const glints = [new PIXI.Graphics(), new PIXI.Graphics()];
    for (let i = 0; i < 98; i++) {
        const y = hash(i) * 115, x = (hash(i + 97) - 0.5) * (105 + 1.6 * y), w = hash(i + 51) * 36 + 4;
        glints[i % 2].moveTo(x - w, y).lineTo(x + w, y - hash(i) * 2)
            .stroke({ width: 1 + hash(i + 9) * 4, color: 0xfff8bd, alpha: 0.72 - 0.004 * y, cap: 'round' });
    }
    view.addChild(...glints);
    return {
        view,
        update({ cam, width, height, time, seaY, sun }) {
            const scale = Math.max(width / 1500, height / 920);
            const horizon = height / 2 + (seaY - cam.y) * cam.zoom - 64 * scale;
            const x = width * 0.205 + clamp((21700 - cam.x) * cam.zoom * 0.055, -width * 0.09, width * 0.1);
            view.position.set(x, horizon);
            view.scale.set(scale);
            sun.position.set(x, horizon - 93 * scale);
            sun.scale.set(Math.min(scale * 0.89, width / 500));
            glints[0].alpha = 0.8 + 0.2 * Math.sin(time * 1.7);
            glints[1].alpha = 1.6 - glints[0].alpha;
        }
    };
}
