/*
 * Continuation of skoldhast-journey.mjs --series. Use the profile the first
 * adventure actually earned. The browser owns story, save, HUD, effects and
 * navigation. The route helpers supply stick values and button edges at 120 Hz.
 * Fast-forward travel between rendered frames and advance speech automatically.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import * as sky from '../skoldhast-a3-route.mjs';

const books = ['havet-mellan-sidorna', 'adventure-2', 'adventure-3'];
const profile = page => page.evaluate(() => {
    const { last } = JSON.parse(localStorage.getItem('skoldhast.v2.index'));
    return JSON.parse(localStorage.getItem('skoldhast.v2.slot.' + last));
});

export async function continueSeries(page, out) {
    const forest = await import('../skoldhast-a2-playthrough.test.mjs');
    page.setDefaultTimeout(90000);
    const first = await profile(page);
    assert.deepEqual(first.completedAdventures, books.slice(0, 1));
    await page.reload();
    await page.locator('.sk-title .sk-choose-adventure').click();
    await page.locator('[data-adventure-id="adventure-2"] .sk-adventure-play').click();

    for (const number of [2, 3]) {
        const start = page.locator(`.a${number}-title .sk-pbtn.primary`);
        await start.waitFor();
        const before = await profile(page);
        assert.equal(before.label, first.label);
        assert.deepEqual(before.completedAdventures, books.slice(0, number - 1));
        assert.ok(!before.adventures[books[number - 1]]?.ended);
        const stages = number === 2 ? ['digAndCocoa', 'bridgeAndForest', 'climbTree', 'backToStrand', 'eastBank', 'mountain', 'peak']
            : ['breakfast', 'moon', ['travel', 'stjarn', 3.6], 'constellations', ['travel', 'ring', 3.4], 'ring', ['travel', 'sudd', 2.4], 'white', 'climax', 'home'];
        const routes = number === 2 ? forest : sky;
        const script = [...new Set(stages.map(s => Array.isArray(s) ? s[0] : s))].map(k => routes[k].toString());
        console.log('Beginning adventure', number);
        await start.click();
        const report = await page.evaluate(play, { number, stages, script });
        await fs.writeFile(path.join(out, `adventure-${number}.json`), JSON.stringify(report, null, 2));
        assert.equal(report.found, 10);
        assert.equal(report.ended, true);
        const after = await profile(page);
        assert.deepEqual(after.completedAdventures, books.slice(0, number));
        for (const id of books.slice(0, number - 1)) assert.deepEqual(after.adventures[id], before.adventures[id], id + ' kept its progress');
        console.log('Adventure', number, report.steps, 'steps,', report.lines.length, 'lines and', report.found, 'finds');
        // Real next-adventure button in the forest, free play on the Moon.
        await page.locator('.sk-ending .primary').click();
    }
    await page.waitForFunction(() => {
        const d = window.__skoldhast.debug;
        if (d.ui.dialogueOpen()) d.ui.advance();
        return d.G.has('ended') && !d.G.busy && !d.ui.panelOpen() && !d.story.running();
    });
    await page.reload();
    await page.waitForSelector('.a3-title .primary');
    await page.locator('.a3-title .primary').click();
    await page.waitForFunction(() => {
        const d = window.__skoldhast.debug;
        if (d.ui.dialogueOpen()) d.ui.advance();
        return d.mode === 'play' && d.G.has('ended') && !d.G.busy && !d.ui.panelOpen() && !d.story.running();
    });
    await page.evaluate(() => window.journeyShot('post-credits'));
    assert.deepEqual((await profile(page)).completedAdventures, books);
    console.log('All three adventures complete. Free play resumed after reload.');
}

async function play({ number, stages, script }) {
    const { G, story, view, ui, app } = window.__skoldhast.debug;
    const { STEP, HL, snapshot } = await import('/skoldhast/src/sim.mjs');
    const { drive } = await import(`/tests/skoldhast-a${number}-robot.mjs`);
    const events = [], lines = [], seen = new Set();
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const frame = () => new Promise(requestAnimationFrame);
    const ending = () => !!document.querySelector('.sk-ending .primary');
    const deadline = Date.now() + 20 * 60 * 1000;
    let steps = 0, to = null;
    // A voice already speaking a thought finishes before a dialogue opens.
    // Wait for the real audio, even when no speech card is visible yet.
    const say = ui.say;
    let speaking = 0;
    ui.say = async (...args) => {
        speaking++;
        try { return await say(...args); } finally { speaking--; }
    };
    const assert = {
        ok(v, label) { if (!v) throw Error(label || 'assertion failed'); },
        equal(a, b, label) { if (a !== b) throw Error(label + ': ' + a + ' !== ' + b); },
        async rejects(promise, pattern, label) {
            try { await promise; } catch (e) { if (pattern.test(e.message)) return; throw e; }
            throw Error(label);
        }
    };
    // Keep scene updates and transitions ticking while fast-forwarding. Only
    // submit frames for the screenshots to the software WebGL renderer.
    const paint = app.render;
    app.render = () => {};
    const shot = async id => {
        if (seen.has(id)) return;
        seen.add(id);
        await frame();
        paint.call(app);
        await window.journeyShot('a' + number + '-' + id);
    };
    const pump = async () => {
        assert.ok(Date.now() < deadline, 'browser deadline in ' + G.sceneId);
        if (ui.dialogueOpen()) {
            const who = ui.speaker();
            const text = document.querySelector('.sk-dlg-text').textContent;
            lines.push({ scene: G.sceneId, who, text });
            await sleep(360);
            await shot((window.__skoldhast.debug.mode === 'table' ? 'table' : G.sceneId) + '-' + who);
            ui.advance();
        } else if (document.querySelector('.sk-draw.on')) {
            const layer = document.querySelector('.sk-draw.on');
            await shot('drawing-' + layer.querySelector('.sk-draw-prompt').textContent.replace(/[^a-zåäö]+/gi, '-'));
            const button = layer.querySelector(layer.classList.contains('preview') ? '.sk-draw-done' : '.sk-draw-example');
            button.click();
            await sleep(350);
        } else if (ui.panelOpen() && to) {
            const button = document.querySelector(`button[data-place="${to}"]`);
            assert.ok(button && !button.disabled, 'can travel to ' + to);
            await shot('travel-' + to);
            to = null;
            button.click();
        } else await frame();
    };
    G.on('*', (type, e) => {
        if (!['hoof', 'ink', 'paddle'].includes(type)) events.push({ type, ...e });
    });
    // The production animation loop keeps updating the view and menus. Supply
    // fixed steps here instead of also letting the loop spend the same input.
    const realStep = G.step;
    const card = Symbol('ending');
    const step = async (input = {}) => {
        while (speaking || ui.dialogueOpen() || ui.panelOpen() || document.querySelector('.sk-draw.on') || window.__skoldhast.debug.mode !== 'play') {
            if (ending()) throw card;
            await pump();
        }
        realStep.call(G, { x: 0, y: 0, ...input });
        steps++;
        if (G.sceneId !== view.sceneId) await frame();
        if (steps % 12 === 0 && G.sceneId === view.sceneId) {
            view.render(STEP * 12, snapshot(G.player, 0, G.terrain, G.time));
        }
        if (steps % 480 === 0) { assert.ok(Date.now() < deadline); await frame(); }
        else if (G.busy && steps % 20 === 0) await sleep(20);
    };
    // The finale has no movement challenge left. Its narration and effects
    // use wall time, so don't charge them to the last movement's time limit.
    const move = async input => {
        await step(input);
        while (G.busy && (G.has('eggs_in_nest') || G.has('lights_home'))) await step();
    };
    const R = drive({ G, story, events, step: move, travel: id => { to = id; } });
    try {
        while (window.__skoldhast.debug.mode !== 'play' || !G.has('b:arrive')) await pump();
        G.step = () => {};
        await R.settle();
        for (const stage of stages) {
            const [name, ...args] = Array.isArray(stage) ? stage : [stage];
            const route = script.find(s => s.startsWith('async function ' + name + '('));
            assert.ok(route, name);
            await new Function('assert', 'HL', 'return (' + route + ')')(assert, HL)(R, ...args);
            await shot(name + (args[0] || ''));
        }
        await R.until(ending, {}, 120, 'ending card');
    } catch (e) {
        if (e !== card) throw e;
    } finally { G.step = realStep; ui.say = say; app.render = paint; }
    assert.ok(ending(), 'earned the ending card');
    await shot('ending');
    return { steps, lines, ended: G.has('ended'), found: number === 2 ? G.eggs() : G.lights() };
}
