#!/usr/bin/env node
// Run with node tests/browser/skoldhast-portrait.mjs. Measure the moving horse,
// including the first second of a gallop, with the real controls and terrain.
import assert from 'node:assert/strict';
import { launch, serve } from '../../scripts/skoldhast-shot.mjs';
import { CODE_RESTORE } from '../../skoldhast/src/save.mjs';

const server = await serve(), browser = await launch();
try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(75000);
    await page.addInitScript(saved => {
        const first = 'havet-mellan-sidorna';
        localStorage.setItem('skoldhast.v2.index', JSON.stringify({ slots: ['alva'], last: 'alva', deleted: [] }));
        localStorage.setItem('skoldhast.v2.slot.alva', JSON.stringify({
            v: 2, contentVersion: 1, label: 'Alva', updated: 1, settings: { voice: 0 },
            activeAdventure: first, completedAdventures: [],
            adventures: { [first]: { ...saved, checkpoint: 'steppe', contentVersion: 1, puz: {}, ended: false } }
        }));
    }, CODE_RESTORE[2]);
    await page.goto(`http://127.0.0.1:${server.address().port}/skoldhast/`);
    await page.getByRole('button', { name: 'Fortsätt', exact: true }).first().tap();
    await page.waitForFunction(() => {
        const { ui, view, G, story } = window.__skoldhast.debug;
        if (ui.dialogueOpen()) ui.advance();
        return G?.sceneId === 'land' && view.built('land') && !G.busy && !story.running();
    });
    await page.evaluate(() => {
        window.__skoldhast.pause();
        const { G, guide, ui } = window.__skoldhast.debug;
        G.story = null;
        guide.show(false);
        ui.showControls(true);
    });
    for (const [width, height] of [[320, 568], [390, 844], [430, 932]]) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction(w => window.__skoldhast.debug.app.screen.width === w, width);
        const results = await page.evaluate(async () => {
            const { G, view, heroHit, heroScreen } = window.__skoldhast.debug;
            const { stepPlayer, snapshot, STEP, HL } = await import('./src/sim.mjs');
            const actionTop = document.querySelector('.sk-act').getBoundingClientRect().top;
            const results = [];
            for (const dir of [-1, 1]) for (const reduced of [false, true]) {
                G.goto('land', { x: (dir > 0 ? 50 : 65) * HL, y: -.8 * HL, facing: dir }, { silent: true });
                G.lessMotion = reduced;
                G.camHint = null;
                G.camLook = null;
                const p = G.player, cam = view.cam;
                cam.snap = true;
                cam.gal = 0;
                let closest = Infinity, sight = Infinity, clearance = Infinity, atRest, atSpeed;
                // Two simulation ticks per rendered frame. The route crosses the
                // low hurdles, brakes before the ditch and comes to a full stop.
                for (let frame = 0; frame <= 258; frame++) {
                    if (frame) for (let j = 0; j < 2; j++) {
                        stepPlayer(p, { x: frame <= 156 ? dir : 0 }, { terrain: G.terrain, flags: G.flags }, STEP, []);
                        G.time += STEP;
                    }
                    view.render(snapshot(p, 1, G.terrain, G.time), frame ? STEP * 2 : 0);
                    const z = HL * cam.zoom;
                    const x = view.world.x + p.x * cam.zoom;
                    const ahead = dir === 1 ? innerWidth - x : x;
                    closest = Math.min(closest, x / z, (innerWidth - x) / z);
                    const feet = view.world.y + p.y * cam.zoom;
                    clearance = Math.min(clearance, actionTop - feet);
                    if (frame === 0) atRest = z;
                    if (frame >= 60 && frame <= 156) sight = Math.min(sight, ahead / z - .65);
                    if (frame === 156) atSpeed = { speed: Math.abs(p.vx), size: z, ahead: ahead / z - .65 };
                }
                const hero = heroScreen();
                results.push({ dir, reduced, atRest, atSpeed, closest, clearance, sight,
                    stopped: HL * cam.zoom, tappable: heroHit(hero.x + 20, hero.y) });
            }
            return results;
        });
        for (const r of results) {
            const detail = `${width}×${height} ${JSON.stringify(r)}`;
            assert.ok(r.atSpeed.speed >= 1000 && r.closest >= 1 && r.tappable, detail);
            assert.ok(r.clearance >= 4, detail);
            assert.ok(r.sight > 2.2 && r.atSpeed.ahead > (r.reduced ? 2.4 : 3.3), detail);
            assert.ok(Math.abs(r.stopped - r.atRest) < 3, detail);
            if (r.reduced) assert.equal(r.atRest, r.atSpeed.size);
        }
        console.log(width, height, 'both directions and motion settings passed');
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
    server.close();
}
