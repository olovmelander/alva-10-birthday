#!/usr/bin/env node
/*
 * Äventyr 2 (Den magiska skogen) in a real browser, through the launcher's preview
 * (dev/play.html?adventure=2): the title, the whole prologue at Alva's table (Mira's
 * cloud drawn with "Rita åt mig"), the arrival at the nest, staged views of all
 * four pages (Flodstranden, Djupa skogen, Kristallgrottan, Åsktoppen), and the
 * finale from a saved game with all ten eggs: Mira's moon traced, Alva's stars,
 * the hatching, the epilogue and the ending card, with the completion saved.
 *
 *   node tests/browser/skoldhast-a2.mjs [--out dir] [--quick] [--only <words in a check's name>]
 *
 * --quick skips the prologue (the slowest part under software WebGL).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WORDS } from '../../skoldhast/adventures/adventure-2/content/sv.mjs';
import { serve, launch } from '../../scripts/skoldhast-shot.mjs';

const args = process.argv.slice(2);
const outArg = args.indexOf('--out');
const out = outArg >= 0 ? args[outArg + 1] : null;
const quick = args.includes('--quick');
const onlyArg = args.indexOf('--only');
const only = onlyArg >= 0 ? args[onlyArg + 1] : null;
if (out) fs.mkdirSync(out, { recursive: true });

const server = await serve(), browser = await launch();
const url = `http://127.0.0.1:${server.address().port}/skoldhast/dev/play.html?adventure=2&debug`;
const EGGS = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9', 'e10'].map(e => 'egg_' + e);
const SEEN = ['arrive', 'firstEgg', 'grove', 'klyft', 'fors', 'beetle', 'magpie', 'seeds', 'leapSeen', 'tree', 'skogArrive', 'lightning',
    'love2', 'love4', 'love6', 'love8', 'climb', 'crown', 'allEggs'].map(b => 'b:' + b);
let failures = 0;

// A check that fails before closing its page would leave a busy WebGL page running and slow every check after it.
const openPages = new Set();
async function page(viewport, save) {
    const p = await browser.newPage({ viewport });
    openPages.add(p); p.on('close', () => openPages.delete(p));
    p.errors = [];
    p.on('pageerror', e => p.errors.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error') p.errors.push(m.text()); });
    if (save) await p.addInitScript((s) => {
        localStorage.setItem('skoldhast.v2.index', JSON.stringify({ slots: ['alva'], last: 'alva', deleted: [] }));
        localStorage.setItem('skoldhast.v2.slot.alva', JSON.stringify(s));
    }, save);
    await p.goto(url);
    await p.waitForSelector('.a2-title .sk-pbtn.primary', { timeout: 30000 });
    return p;
}
const profile = (flags, checkpoint = 'start') => ({ v: 2, contentVersion: 1, label: 'Alva', updated: 1, settings: {}, activeAdventure: 'adventure-2',
    completedAdventures: ['havet-mellan-sidorna'], adventures: { 'adventure-2': { contentVersion: 1, flags, checkpoint, puz: {}, strokes: null, ended: false } } });
const dbg = (p, fn, arg) => p.evaluate(fn, arg);
const shot = async (p, name) => { if (out) await p.screenshot({ path: path.join(out, name + '.png') }); };

/** Records, for every line in the speech box, whether its speaker was shown: the speaking mark over them, or
 *  the edge badge pointing to them (src/ui.mjs). Alva's and Mira's pencils speak for them at the table. */
const watchSpeakers = p => dbg(p, () => {
    const seen = window.__a2Speakers = new Map();
    const tick = () => {
        const dlg = document.querySelector('.sk-dialogue.on');
        if (dlg) {
            const who = [...dlg.classList].find(c => c.startsWith('who-'))?.slice(4);
            const key = `${who}: ${dlg.querySelector('.sk-dlg-text').textContent}`;
            const s = seen.get(key) || { who, frames: 0, shown: 0 };
            s.frames++;
            const mark = document.querySelector('.sk-speaking.on, .sk-speaking-edge.on');
            if (mark?.dataset.speaker === who) s.shown++;
            seen.set(key, s);
        }
        requestAnimationFrame(tick);
    };
    tick();
});
const unseenSpeakers = p => dbg(p, () => [...window.__a2Speakers].filter(([, s]) => s.shown === 0).map(([line, s]) => ({ line, frames: s.frames })));

/** Answers dialogue and drawing prompts until done() is true. */
async function playThrough(p, done, { maxSeconds = 240, onDraw = null, label = '', read = 380 } = {}) {
    const end = Date.now() + maxSeconds * 1000;
    while (Date.now() < end) {
        if (await done()) return;
        if (await p.$('.sk-draw.on')) {
            await onDraw?.(await p.textContent('.sk-draw.on .sk-draw-prompt'));
            await p.click('.sk-draw.on .sk-draw-example', { timeout: 2000, force: true }).catch(() => {});
            await p.waitForTimeout(1600);
            await p.click('.sk-draw.on .sk-draw-done', { timeout: 2000, force: true }).catch(() => {});
        } else if (await p.$('.sk-panel.on .sk-ending')) {
            // Once Äventyr 3 is available, the primary button closes this world.
            // Stay in the forest to check its free-play objective and the saved ending.
            await p.getByRole('button', { name: WORDS.endingExplore, exact: true }).click();
        } else if (await p.$('.sk-dialogue.on')) {
            // Allow time for the camera and at least three rendered frames. On a
            // software GPU the whole reading delay can pass between two frames.
            await Promise.all([p.waitForTimeout(read), dbg(p, () => new Promise(resolve => {
                requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
            }))]);
            await p.click('.sk-dialogue.on .sk-dlg-next', { timeout: 1000, force: true }).catch(() => {});
        }
        await p.waitForTimeout(150);
    }
    throw new Error('timed out: ' + label);
}

async function check(name, fn) {
    if (only && !name.includes(only)) return;
    try { await fn(); console.log('ok -', name); }
    catch (err) { failures++; console.log('not ok -', name, '\n  ', err.message.split('\n').join('\n   ')); }
    finally { for (const p of [...openPages]) await p.close().catch(() => {}); }
}

if (!quick) await check('the prologue at Alva\'s table leads to the nest (844×390)', async () => {
    const p = await page({ width: 844, height: 390 });
    await shot(p, 'a2-title-844x390');
    // The sköldhäst that gallops in at the table must stand on its hooves. On 5 November its hooves reached for a
    // ground at the page's top (groundAt 0 under y 500), so it galloped in with its legs in the air.
    await dbg(p, () => {
        const legs = window.__a2Legs = { frames: 0, upside: 0 };
        const find = (n, test, found = []) => { if (test(n)) found.push(n); n.children?.forEach(c => find(c, test, found)); return found; };
        const tick = () => {
            const d = window.__skoldhast2?.debug, table = d && find(d.app.stage, n => n.label === 'a2-table')[0];
            for (const hero of table ? find(table, n => n.label === 'hero' && n.alpha > 0.3) : []) {
                const y = n => hero.toLocal(n.getGlobalPosition()).y;
                const head = find(hero, n => n.label === 'head')[0], hooves = find(hero, n => /\.hoof$/.test(n.label || ''));
                legs.frames++;
                // standing or galloping, every hoof is far below the head (about 200 below it in the hero's frame)
                if (!head || hooves.length !== 4 || hooves.some(h => y(h) < y(head) + 100)) legs.upside++;
            }
            requestAnimationFrame(tick);
        };
        tick();
    });
    await watchSpeakers(p);
    await p.click('.a2-title .sk-pbtn.primary');
    const drawn = [];
    await playThrough(p, () => dbg(p, () => { const d = window.__skoldhast2?.debug; return d?.mode === 'play' && !d.table.shown; }),
        { label: 'prologue', onDraw: async (prompt) => { drawn.push(prompt); await shot(p, `a2-draw${drawn.length}-844x390`); } });
    assert.ok(drawn.some(t => /Alva/.test(t)) && drawn.some(t => /Miras/.test(t)), 'the player draws with Alva\'s pencil (the first egg) and Mira\'s (the cloud): ' + drawn.join(' | '));
    assert.deepEqual(await unseenSpeakers(p), [], 'every speaker at the table and at the nest is shown while speaking');
    const legs = await dbg(p, () => window.__a2Legs);
    assert.ok(legs.frames > 10, `the sköldhäst gallops in at the table (${legs.frames} frames)`);
    assert.equal(legs.upside, 0, `the sköldhäst gallops in on its hooves (${legs.upside} of ${legs.frames} frames with a hoof up by its head)`);
    await playThrough(p, () => dbg(p, () => { const { G, story } = window.__skoldhast2.debug; return G.flags.has('b:arrive') && !story.running() && !G.busy; }), { label: 'arrival' });
    const st = await dbg(p, () => { const { G } = window.__skoldhast2.debug; return { scene: G.sceneId, tukan: G.actors.tukan?.visible, klo: G.actors.klo?.visible, clues: [...G.flags].filter(f => f.startsWith('clue_')) }; });
    assert.equal(st.scene, 'strand'); assert.ok(st.tukan && st.klo, 'Tukankrabban and Klo are at the nest');
    assert.ok(st.clues.includes('clue_moonRule'));
    const eggs = await p.textContent('.a2-eggs');
    assert.match(eggs, /0 av 10/);
    await shot(p, 'a2-arrival-844x390');
    assert.deepEqual(p.errors, []);
    await p.close();
});

await check('all four pages draw at phone portrait size (390×844)', async () => {
    const views = [['strand', 28.2, -0.39, -1], ['strand', 16.5, -0.6, -1], ['strand', 69.3, -1.95, -1], ['skog', 90.3, -0.6, -1], ['skog', 17, -6.58, 1],
        ['kristall', 3.0, -0.42, 1], ['kristall', 35, 2.2, 1], ['kristall', 56, -0.45, 1], ['topp', 12.6, -1.6, 1], ['topp', 49, -6.75, 1]];
    const p = await page({ width: 390, height: 844 }, profile([...SEEN, 'p2_bridge', 'p7_vine', 'p4_lit', 'lantern', 'storm_source', 'cave_reached',
        'b:kristall', 'b:caveLit', 'b:plates', 'b:lake', 'b:glitter', 'b:topp', 'b:gustSoon', 'b:windKlo', 'b:summit', 'topp_reached']));
    await p.click('.a2-title .sk-pbtn.primary');
    await p.waitForFunction(() => window.__skoldhast2?.debug?.mode === 'play', null, { timeout: 20000 });
    for (const [scene, x, y, facing] of views) {
        await dbg(p, ([scene, x, y, facing]) => { const { G, view } = window.__skoldhast2.debug; G.goto(scene, { x: x * 200, y: y * 200, facing, mode: y > 0.5 ? 'swim' : undefined }); view.cam.snap = true; }, [scene, x, y, facing]);
        // a new page is built on the next frames; wait for it rather than for a fixed time (software WebGL is slow)
        await p.waitForFunction(() => { const { G, view } = window.__skoldhast2.debug; return view.sceneId === G.sceneId; }, null, { timeout: 20000 });
        await dbg(p, () => { window.__skoldhast2.debug.view.cam.snap = true; });
        await p.waitForTimeout(1500);
        const r = await dbg(p, () => { const { G, view } = window.__skoldhast2.debug; const s = view.heroScreen(); return { scene: view.sceneId, x: s.x, y: s.y, w: innerWidth, h: innerHeight, sceneG: G.sceneId }; });
        assert.equal(r.scene, r.sceneG, 'the view shows the page the game is on');
        assert.ok(r.x > 0 && r.x < r.w && r.y > 0 && r.y < r.h, `the sköldhäst is on screen at ${scene} ${x}`);
        await shot(p, `a2-${scene}-${x}-390x844`);
    }
    assert.deepEqual(p.errors, []);
    await p.close();
});

await check('lightning bridge follows the start window and the gallop from either bank', async () => {
    const p = await page({ width: 390, height: 844 }, profile([...SEEN, 'lantern', 'storm_source', 'topp_reached',
        'wind_passed', 'b:topp', 'b:windKlo', 'b:blixtbro'], 'topp'));
    await p.click('.a2-title .sk-pbtn.primary');
    await p.waitForFunction(() => window.__skoldhast2.debug.mode === 'play', null, { timeout: 30000 });
    for (const dir of [1, -1]) {
        const result = await dbg(p, async dir => {
            const { STEP, C, stepPlayer, snapshot } = await import('/skoldhast/src/sim.mjs');
            const api = window.__skoldhast2, { G, app, view } = api.debug;
            api.pause();
            G.flags.delete('t2_bridge');
            G.flags.delete('flash');
            const d = G.sceneDef.dashed.find(d => d.inkWhen === 'flash');
            const [x, y] = dir === 1 ? d.pts[0] : d.pts.at(-1);
            G.goto('topp', { x: x - dir * 4, y, facing: dir, mode: 'ground' });
            view.setScene('topp');
            const span = app.stage.getChildByLabel('lightning-span', true);
            const state = () => {
                view.render(1 / 30, snapshot(G.player, 1, G.terrain, G.time));
                if (!span.visible) return 'dark';
                if (span.getChildByLabel('fixed-deck').visible) return 'solid';
                return span.getChildByLabel('live-dashes').visible ? 'lit' : 'missing';
            };
            const phases = [state()];
            G.flags.add('flash');
            phases.push(state());
            G.player.vx = dir * C.gallop;
            const step = () => stepPlayer(G.player, { x: dir, y: 0 }, G, STEP, []);
            step();
            G.flags.delete('flash');
            for (let i = 0; i < 30; i++) step();
            phases.push(G.player.mode, state());
            const ink = span.children.at(-1).getLocalBounds();
            const fromBank = Math.abs((dir === 1 ? ink.minX : ink.maxX) - x) < 20;
            for (let i = 0; i < 180 && !G.flags.has(d.flag); i++) step();
            phases.push(state());
            return { phases, fromBank, crossed: G.flags.has(d.flag) };
        }, dir);
        assert.deepEqual(result, { phases: ['dark', 'lit', 'streck', 'lit', 'solid'], fromBank: true, crossed: true });
    }
    assert.deepEqual(p.errors, []);
    await p.close();
});

await check('who speaks is seen on a phone held upright: the camera takes Klo in, or a badge points to him (390×844)', async () => {
    const p = await page({ width: 390, height: 844 }, profile([...SEEN]));
    await p.click('.a2-title .sk-pbtn.primary');
    await p.waitForFunction(() => window.__skoldhast2?.debug?.mode === 'play', null, { timeout: 20000 });
    await p.waitForFunction(() => { const { G, story } = window.__skoldhast2.debug; return !story.running() && !G.busy; }, null, { timeout: 20000 });
    // Klo stands a little ahead, out of the picture, and speaks
    const talk = (hl, line) => dbg(p, ([hl, line]) => {
        const { G, ui } = window.__skoldhast2.debug;
        Object.assign(G.actors.klo, { scene: G.sceneId, x: G.player.x + hl * 200, y: G.player.y, visible: true, follow: false, staged: true, pose: 'idle' });
        ui.say([['klo', line]]);
    }, [hl, line]);
    const state = () => dbg(p, () => {
        const { view } = window.__skoldhast2.debug, b = view.speakerBounds('klo'), hero = view.heroScreen();
        return { klo: b && { x: (b.minX + b.maxX) / 2, y: b.minY }, hero: { x: hero.x, y: hero.y, scale: hero.scale }, w: innerWidth, h: innerHeight,
            mark: !!document.querySelector('.sk-speaking.on'), edge: !!document.querySelector('.sk-speaking-edge.on') };
    });
    const before = await state();
    await talk(4, 'Hit!');
    await p.waitForFunction(() => document.querySelector('.sk-speaking.on'), null, { timeout: 10000 }).catch(() => {});
    const near = await state();
    await shot(p, 'a2-speaker-near-390x844');
    assert.ok(near.klo.x > 0 && near.klo.x < near.w, `the camera takes Klo in (${Math.round(near.klo.x)} of ${near.w})`);
    assert.ok(near.hero.x > 0 && near.hero.x < near.w, 'and keeps the sköldhäst');
    assert.ok(near.mark, 'the speaking mark is over Klo');
    await p.click('.sk-dialogue.on .sk-dlg-next', { force: true });
    await p.waitForTimeout(400);
    await talk(22, 'Här borta!');
    await p.waitForFunction(() => document.querySelector('.sk-speaking-edge.on'), null, { timeout: 10000 }).catch(() => {});
    const far = await state();
    await shot(p, 'a2-speaker-far-390x844');
    assert.ok(far.hero.x > 0 && far.hero.x < far.w, 'too far to take in: the sköldhäst stays in the picture');
    assert.ok(far.klo.x > far.w && far.edge, 'a badge with his face at the right edge points to him');
    // the box closes before the camera is asked to come back (a click that landed while the box was still opening
    // was lost under load, and the talk never ended)
    for (let i = 0; i < 4; i++) {
        await p.click('.sk-dialogue.on .sk-dlg-next', { force: true }).catch(() => {});
        const closed = await p.waitForFunction(() => !document.querySelector('.sk-dialogue.on'), null, { timeout: 1500 }).then(() => true, () => false);
        if (closed) break;
    }
    // Under software WebGL a wall-clock delay can mean only one frame.
    // Allow the same 1.5 seconds of play and check both position and distance.
    const closedAt = await dbg(p, () => window.__skoldhast2.debug.G.time);
    await p.waitForFunction(t => window.__skoldhast2.debug.G.time >= t + 1.5, closedAt, { timeout: 30000 });
    const after = await state();
    assert.ok(!after.edge && !after.mark && Math.abs(after.hero.x - before.hero.x) < 40, 'the camera returns when the talk ends');
    assert.ok(Math.abs(after.hero.scale - before.hero.scale) < 0.01, 'the exploration zoom is restored too');
    assert.deepEqual(p.errors, []);
    await p.close();
});

await check('what the lines are about is in the picture: Miras streckade bro at Klyftan (390×844)', async () => {
    const p = await page({ width: 390, height: 844 }, profile(SEEN.filter(f => f !== 'b:klyft')));
    await p.click('.a2-title .sk-pbtn.primary');
    await p.waitForFunction(() => window.__skoldhast2?.debug?.mode === 'play', null, { timeout: 20000 });
    await p.waitForFunction(() => { const { G, story } = window.__skoldhast2.debug; return !story.running() && !G.busy; }, null, { timeout: 20000 });
    // walk the last steps into Klyftan with the real keyboard
    await dbg(p, () => { const { G, view } = window.__skoldhast2.debug; G.goto('strand', { x: 10.6 * 200, y: -0.6 * 200, facing: -1 }); view.cam.snap = true; });
    await p.keyboard.down('ArrowLeft');
    await p.waitForFunction(() => window.__skoldhast2.debug.story.running(), null, { timeout: 15000 });
    await p.keyboard.up('ArrowLeft');
    await p.waitForSelector('.sk-dialogue.on', { timeout: 15000 });
    await p.waitForTimeout(1500);
    const seen = await dbg(p, () => {
        const { view } = window.__skoldhast2.debug, hero = view.heroScreen();
        const a = view.toScreen(1.5 * 200, -0.6 * 200), b = view.toScreen(6.5 * 200, -0.6 * 200);
        return { a: a.x, b: b.x, y: a.y, hero: hero.x, w: innerWidth, h: innerHeight, text: document.querySelector('.sk-dlg-text').textContent };
    });
    await shot(p, 'a2-klyft-bridge-390x844');
    assert.match(seen.text, /streckad/);
    assert.ok(seen.a >= 0 && seen.b <= seen.w && seen.y > 0 && seen.y < seen.h, `the whole dashed bridge is in the picture (${Math.round(seen.a)}–${Math.round(seen.b)} of ${seen.w})`);
    assert.ok(seen.hero > 0 && seen.hero < seen.w, 'and so is the sköldhäst');
    assert.deepEqual(p.errors, []);
    await p.close();
});

await check('a found egg flies into the egg count, which counts it as it lands (844×390)', async () => {
    const p = await page({ width: 844, height: 390 }, profile(SEEN));
    await p.click('.a2-title .sk-pbtn.primary');
    await p.waitForFunction(() => window.__skoldhast2?.debug?.mode === 'play', null, { timeout: 20000 });
    await p.waitForFunction(() => { const { G, story } = window.__skoldhast2.debug; return !story.running() && !G.busy; }, null, { timeout: 20000 });
    await dbg(p, () => { const { G, view } = window.__skoldhast2.debug; G.goto('strand', { x: 30.1 * 200, y: -0.4 * 200, facing: 1 }); view.cam.snap = true; });
    await p.waitForFunction(() => window.__skoldhast2.debug.G.context?.id === 'dig', null, { timeout: 15000 });
    await p.keyboard.press('e'); // dig where the sand glimmers
    await p.waitForFunction(() => window.__skoldhast2.debug.view.eggsArriving > 0, null, { timeout: 5000 });
    const flying = await dbg(p, () => ({ found: window.__skoldhast2.debug.G.eggs(), shown: document.querySelector('.a2-egg-text').textContent }));
    await shot(p, 'a2-egg-flight-844x390');
    assert.equal(flying.found, 1, 'the egg is found');
    assert.match(flying.shown, /^0 av 10/, 'while it flies, the count waits for it');
    await p.waitForFunction(() => window.__skoldhast2.debug.view.eggsArriving === 0, null, { timeout: 10000 });
    await p.waitForTimeout(200);
    assert.match(await p.textContent('.a2-egg-text'), /^1 av 10/, 'it is counted as it lands');
    assert.deepEqual(p.errors, []);
    await p.close();
});

await check('the finale: ten eggs in the nest, Mira\'s moon, the hatching, the table, completion saved (1440×900)', async () => {
    const p = await page({ width: 1440, height: 900 }, profile([...SEEN, ...EGGS, 'p2_bridge', 'p7_vine', 'p4_lit', 'cloud_met', 'coin_got', 'coin_given', 'clue_cloudCries', 'clue_afraid']));
    await watchSpeakers(p);
    await p.click('.a2-title .sk-pbtn.primary');
    await p.waitForFunction(() => window.__skoldhast2?.debug?.mode === 'play', null, { timeout: 20000 });
    const before = await dbg(p, () => window.__skoldhast2.debug.story.objective().id);
    assert.equal(before, 'nest', 'the goal is the nest');
    // walk to the nest with the real keyboard
    await p.keyboard.down('ArrowLeft');
    await p.waitForFunction(() => window.__skoldhast2.debug.G.areas.has('nest') || window.__skoldhast2.debug.story.running(), null, { timeout: 15000 });
    await p.keyboard.up('ArrowLeft');
    const traced = [];
    let sawHatch = false, sawTable = false;
    await playThrough(p, async () => {
        const s = await dbg(p, () => { const { G, table } = window.__skoldhast2.debug; return { ended: G.flags.has('ended'), hatched: G.flags.has('hatched'), table: table.shown }; });
        if (s.hatched && !sawHatch) { sawHatch = true; await shot(p, 'a2-hatched-1440x900'); }
        if (s.table && !sawTable) { sawTable = true; await p.waitForTimeout(1500); await shot(p, 'a2-epilogue-1440x900'); }
        return s.ended && !s.table && !(await p.$('.sk-panel.on')) && !(await p.$('.sk-dialogue.on')) && (await dbg(p, () => !window.__skoldhast2.debug.story.running()));
        // read each line long enough for the camera to reach its speaker, as a reader would
    }, { label: 'finale', maxSeconds: 480, read: 1000, onDraw: async (prompt) => { traced.push(prompt); await shot(p, `a2-finale-draw${traced.length}-1440x900`); } });
    assert.ok(/Mira/.test(traced[0]) && /Alva/.test(traced[1]), 'Mira traces the moon, then Alva the stars: ' + traced.join(' | '));
    assert.deepEqual(await unseenSpeakers(p), [], 'every speaker in the finale and at the table is shown while speaking');
    assert.ok(sawHatch && sawTable, 'the eggs hatch and the table shows the page');
    await p.waitForTimeout(1500);
    await shot(p, 'a2-moonlit-1440x900');
    const saved = await dbg(p, () => JSON.parse(localStorage.getItem('skoldhast.v2.slot.alva')));
    assert.ok(saved.completedAdventures.includes('adventure-2'), 'finishing saves the completion');
    assert.ok(saved.adventures['adventure-2'].ended);
    const st = await dbg(p, () => { const { G } = window.__skoldhast2.debug; return { storm: G.storm, obj: window.__skoldhast2.debug.story.objective().id }; });
    assert.equal(st.storm, 0); assert.equal(st.obj, 'free');
    assert.deepEqual(p.errors, []);
    await p.close();
});

// Seen, not just placed: the moon is drawn once without it and once with it, and the pixels inside its
// disc must change. Åsktoppen (portrait) and the forest (landscape) used to cover half of it or more.
await check('Mira\'s moon and Alva\'s stars are seen in the sky on phones (844×390, 390×844)', async () => {
    for (const vp of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
        const p = await page(vp, profile([...SEEN, ...EGGS, 'p2_bridge', 'p7_vine', 'p4_lit', 'cloud_met', 'coin_got', 'coin_given',
            'eggs_in_nest', 'moon', 'alva_stars', 'hatched', 'watch_given', 'skata_gift', 'ended'], 'nest'));
        await p.click('.a2-title .sk-pbtn.primary');
        await p.waitForFunction(() => window.__skoldhast2?.debug?.mode === 'play', null, { timeout: 20000 });
        // the finale's camera (cloudArrive), once the moon has risen
        await dbg(p, () => { const { G } = window.__skoldhast2.debug, c = G.sceneDef.spots.cloudSky; G.camHint = { x: c.x, y: c.y + 2.2 * 200, zoom: 0.85 }; });
        await p.waitForFunction(() => window.__skoldhast2.debug.view.moonParts().rise > 0.995, null, { timeout: 20000 });
        await p.waitForTimeout(1500);
        const seen = await dbg(p, () => {
            const { view, app } = window.__skoldhast2.debug, { moon, stars } = view.moonParts();
            const Rect = app.screen.constructor; // a PIXI.Rectangle, which extract needs for its frame
            const grab = (x, y, w, hgt) => app.renderer.extract.pixels({ target: app.stage, frame: new Rect(x, y, w, hgt) }).pixels;
            const changed = (part, x, y, w, hgt) => {
                part.visible = false; app.render(); const off = grab(x, y, w, hgt);
                part.visible = true; app.render(); const on = grab(x, y, w, hgt);
                return (i) => Math.abs(on[i] - off[i]) + Math.abs(on[i + 1] - off[i + 1]) + Math.abs(on[i + 2] - off[i + 2]);
            };
            const c = moon.getGlobalPosition(), r = Math.round(moon.scale.x * 60 * 0.8), x0 = Math.round(c.x - r), y0 = Math.round(c.y - r);
            const d = changed(moon, x0, y0, 2 * r, 2 * r);
            let inside = 0, differs = 0;
            for (let y = 0; y < 2 * r; y++) for (let x = 0; x < 2 * r; x++) {
                if ((x - r) ** 2 + (y - r) ** 2 > r * r) continue;
                inside++; if (d((y * 2 * r + x) * 4) > 30) differs++;
            }
            let starsSeen = 0;
            for (const s of stars.children) {
                const g = s.getGlobalPosition(), sx = Math.round(g.x - 3), sy = Math.round(g.y - 3);
                const ds = changed(s, sx, sy, 6, 6);
                let best = 0; for (let i = 0; i < 36; i++) best = Math.max(best, ds(i * 4));
                if (best > 40) starsSeen++;
            }
            return { moon: differs / inside, stars: starsSeen, of: stars.children.length, at: [Math.round(c.x), Math.round(c.y), r] };
        });
        assert.ok(seen.moon > 0.85, `${vp.width}×${vp.height}: the moon's disc is seen (${Math.round(seen.moon * 100)} % of it, at ${seen.at})`);
        assert.equal(seen.of, 10, 'the ten lights the children will miss in the next adventure');
        assert.ok(seen.stars >= seen.of - 1, `${vp.width}×${vp.height}: Alva's stars are seen (${seen.stars} of ${seen.of})`);
        await shot(p, `a2-moon-sky-${vp.width}x${vp.height}`);
        await p.close();
    }
});

await check('crystal sparks follow the next plate, with a still cue for reduced motion', async () => {
    const flags = [...SEEN, 'egg_e1', 'p2_bridge', 'p4_lit', 'lantern', 'storm_source', 'visited_kristall',
        'b:kristall', 'b:caveLit', 'b:plates', 'cave_reached'];
    const p = await page({ width: 390, height: 844 }, profile(flags, 'kristall'));
    await p.click('.a2-title .sk-pbtn.primary');
    await p.waitForFunction(() => {
        const { ui, G, story, mode } = window.__skoldhast2.debug;
        if (ui.dialogueOpen()) ui.advance();
        return mode === 'play' && !story.running() && !G.busy && G.sceneTime > 0.6;
    });
    const trace = await dbg(p, async () => {
        const api = window.__skoldhast2;
        api.pause();
        const { G, view, app } = api.debug;
        const { snapshot, STEP } = await import('../src/sim.mjs');
        const draw = () => view.render(STEP, snapshot(G.player, 0, G.terrain, G.time));
        const get = name => app.stage.getChildByLabel(name, true);
        const spark = () => get('crystal-spark-0');
        const advance = (x, done) => {
            for (let i = 0; i < 1200 && !done(); i++) {
                G.step({ x });
                if (i % 6 === 0) draw();
            }
            if (!done()) throw Error('missed a plate at ' + G.player.x);
            draw();
        };
        G.goto('kristall', { x: 200, y: -84, facing: 1 });
        G.lessMotion = false;
        advance(1, () => G.has('k1_c'));
        const start = spark().x;
        advance(1, () => spark().x < start - 300);
        const left = get('crystal-rays-k1_a').visible && spark().visible;
        advance(1, () => !spark().visible);
        G.lessMotion = true;
        advance(-1, () => G.has('k1_a'));
        return { left, middle: get('crystal-rays-k1_b').visible, still: !spark().visible };
    });
    assert.deepEqual(trace, { left: true, middle: true, still: true });
    assert.deepEqual(p.errors, []);
});

// K1's bridge lies over the chasm, under the pit's dark layer (L.fore over L.terrain): once the plates
// ring, that dark must sink below the deck, or the crystal bridge reads as a dark band.
await check('the crystal bridge over the lit chasm is seen, not under the pit\'s dark (844×390)', async () => {
    const flags = ['b:arrive', 'b:firstEgg', 'egg_e1', 'p2_bridge', 'p4_lit', 'lantern', 'storm_source', 'visited_kristall', 'b:kristall',
        'b:plates', 'cave_reached', 'k1_a', 'k1_b', 'k1_c', 'k1_lit', 'k1_bridge', 'b:k1Done'];
    const p = await page({ width: 844, height: 390 }, profile(flags, 'kristall'));
    await p.click('.a2-title .sk-pbtn.primary');
    await p.waitForFunction(() => window.__skoldhast2?.debug?.mode === 'play', null, { timeout: 20000 });
    for (let t = 0; t < 60; t++) { if (await dbg(p, () => { const { story, ui } = window.__skoldhast2.debug; if (ui.dialogueOpen()) ui.advance(); return !story.running(); })) break; await p.waitForTimeout(150); }
    await dbg(p, () => { const { G } = window.__skoldhast2.debug; G.goto('kristall', { x: 13.4 * 200, y: -0.3 * 200 }); });
    await p.waitForTimeout(3500); // the dark eases away
    const r = await dbg(p, () => {
        const { view, app } = window.__skoldhast2.debug;
        const find = (c) => { for (const ch of c.children || []) { if (ch.label === 'chasm-pit') return ch; const f = find(ch); if (f) return f; } return null; };
        const pit = find(app.stage), deck = view.toScreen(16.2 * 200, -0.2 * 200);
        const Rect = app.screen.constructor, frame = new Rect(Math.round(deck.x - 20), Math.round(deck.y - 2), 40, 6);
        const lum = () => { app.render(); const px = app.renderer.extract.pixels({ target: app.stage, frame }).pixels; let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i] + px[i + 1] + px[i + 2]; return s / (px.length / 4) / 3; };
        const shown = lum(); pit.visible = false; const bare = lum(); pit.visible = true;
        return { shown, bare };
    });
    assert.ok(r.shown > r.bare * 0.9, `the deck keeps its light under the lit chasm (${Math.round(r.shown)} of ${Math.round(r.bare)})`);
    await p.close();
});

await browser.close(); server.close();
if (failures) { console.log(`${failures} check(s) failed`); process.exit(1); }
console.log('all checks passed');
