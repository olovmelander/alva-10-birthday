/** Run with node tests/browser/skoldhast-thought.mjs [--out path].
 * A seed has just landed by the stone. Its spoken thought and the push instruction
 * used to occupy the same space on a portrait phone in Guida mig. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { serve, launch } from '../../scripts/skoldhast-shot.mjs';
import { CODE_RESTORE } from '../../skoldhast/src/save.mjs';
import { STORY, GUIDANCE } from '../../skoldhast/src/content/sv.mjs';

const out = process.argv.includes('--out') && process.argv[process.argv.indexOf('--out') + 1];
if (out) await fs.mkdir(out, { recursive: true });
const browser = await launch(), server = await serve();
try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(saved => {
        localStorage.setItem('skoldhast.v1.slot.alva', JSON.stringify(saved));
    }, { v: 1, checkpoint: 'steppe', flags: [...CODE_RESTORE[1].flags, 'p1_inked', 'ch2_open', 'b:k2_open',
        'b:k1_p1', 'b:k1_branten', 'p3_seed_t1', 'p3_t1', 'p3_seed_t2'], settings: { help: 'guided', lessMotion: true, voice: 0 } });
    await p.goto(`http://127.0.0.1:${server.address().port}/skoldhast/`);
    await p.locator('.sk-title .primary').tap();
    await p.waitForFunction(() => window.__skoldhast.debug.view?.built('land'));
    await p.evaluate(async () => {
        window.__skoldhast.pause();
        await document.fonts.ready;
        const { G, ui, guide } = window.__skoldhast.debug;
        G.story = null;
        G.busy = 0;
        G.goto('land', { x: 39.17 * 200, y: -1.91 * 200, facing: 1 }, { silent: true });
        G.step({});
        ui.showControls(true);
        ui.setContext(G.context?.label, false);
        guide.clear();
        guide.show(true);
    });
    for (const [width, height] of [[390,844], [320,568], [844,390], [1440,900]]) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(250);
        for (const big of [false, true]) {
            const state = await p.evaluate(async ({ text, big }) => {
                const { G, guide, ui, view, app, story } = window.__skoldhast.debug;
                const { snapshot } = await import('./src/sim.mjs');
                ui.setBigText(big);
                view.cam.snap = true;
                G.guidance = story.guidance();
                view.render(snapshot(G.player, 1, G.terrain, G.time), 1 / 60);
                app.render();
                guide.goal(G.guidance.goal);
                guide.context(G.guidance);
                guide.think(text, 30000);
                guide.update();
                await Promise.all(document.querySelector('.sk-think').getAnimations().map(anim => anim.finished));
                const thought = document.querySelector('.sk-think');
                const a = thought.getBoundingClientRect();
                const colliding = [...document.querySelectorAll('.sk-goal,.sk-context-guide,.sk-btns button,.sk-pause-btn,.sk-journal-btn')].filter(el => {
                    const b = el.getBoundingClientRect();
                    return b.width && getComputedStyle(el).visibility === 'visible' &&
                        a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
                });
                if (getComputedStyle(thought).opacity !== '1') throw Error('thought still fading');
                return { instruction: G.guidance.instruction, collisions: colliding.map(el => el.className),
                    shown: a.width > 0 && a.left >= 0 && a.top >= 0 && a.right <= innerWidth && a.bottom <= innerHeight,
                    action: getComputedStyle(document.querySelector('.sk-context-guide')).visibility };
            }, { text: STORY.k1.seedWaiting[1], big });
            await p.waitForTimeout(300);
            console.log(width, height, big, state);
            if (out) await p.screenshot({ path: `${out}/${width}x${height}${big ? '-large' : ''}.png` });
            assert.equal(state.instruction, GUIDANCE.steps.p3PinPush);
            assert.ok(state.shown);
            assert.deepEqual(state.collisions, []);
            if (width === 390 && !big) assert.equal(state.action, 'visible', 'room for both pieces of information');
            const after = await p.evaluate(() => {
                const { guide, G } = window.__skoldhast.debug;
                guide.clear(); guide.context(G.guidance); guide.update();
                return getComputedStyle(document.querySelector('.sk-context-guide')).visibility;
            });
            assert.equal(after, 'visible');
        }
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
    server.close();
}
