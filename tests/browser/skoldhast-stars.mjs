#!/usr/bin/env node
// Run with node tests/browser/skoldhast-stars.mjs [--out path].
// A player who has reached the crater loses their connection and later reloads mid-drawing.
import assert from 'node:assert/strict';
import path from 'node:path';
import { serve, launch } from '../../scripts/skoldhast-shot.mjs';
import { FIRST_ADVENTURE } from '../../skoldhast/src/adventures.mjs';

const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;
const server = await serve(), browser = await launch();
const url = 'http://127.0.0.1:' + server.address().port + '/skoldhast/';
const flags = ['b:arrive', 'breakfast', 'b:breakfast', 'b:firstLight', 'm5_view', 'b:view', 'fin_drawn', 'b:fin',
    'rocket_gone', 'self_drawn', 'tenth_drawn', 'ride', 'ride_done', 'caught', 'moon_whole', 'b:rimHeals',
    'lights_home', 'gold', ...Array.from({ length: 10 }, (_, i) => 'light_l' + (i + 1))];
const profile = {
    v: 2, contentVersion: 1, label: 'Alva', settings: { voice: 0, lessMotion: true },
    activeAdventure: FIRST_ADVENTURE, completedAdventures: [FIRST_ADVENTURE, 'adventure-2'],
    adventures: { 'adventure-3': { flags, checkpoint: 'home', puz: {} } }
};
try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, reducedMotion: 'reduce' });
    page.setDefaultTimeout(75000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(data => {
        if (localStorage.getItem('skoldhast.v2.index')) return;
        localStorage.setItem('skoldhast.v2.index', JSON.stringify({ last: 'alva', slots: ['alva'] }));
        localStorage.setItem('skoldhast.v2.slot.alva', JSON.stringify(data));
    }, profile);
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('skoldhast.v2.slot.alva')));
    const enter = async () => {
        await page.locator('.a3-title .primary').tap();
        await page.waitForFunction(() => {
            const d = window.__skoldhast.debug;
            if (d.ui?.dialogueOpen()) d.ui.advance();
            return !!document.querySelector('.sk-draw.on');
        });
    };
    const progress = () => page.locator('.sk-draw.on .sk-draw-progress').getAttribute('aria-valuenow');
    const touch = async index => {
        const [x, y] = await page.evaluate(i => window.__skoldhast.debug.view.drawGuide('constellation').anchors[i], index);
        await page.touchscreen.tap(x, y);
    };
    const openSpace = async () => {
        await page.locator('.sk-title .sk-choose-adventure').tap();
        await page.locator('.sk-adventure-card[data-adventure-id="adventure-3"] .sk-adventure-play').tap();
    };
    await page.route('**/adventure-3/a3.css', route => route.abort(), { times: 1 });
    await page.goto(url);
    await openSpace();
    await page.waitForSelector('#opening .retry');
    assert.equal((await saved()).activeAdventure, FIRST_ADVENTURE);
    await page.locator('#opening .retry').tap();
    await openSpace();
    await enter();
    assert.equal(await progress(), '0');
    console.log('The book recovered from a failed adventure switch.');

    await touch(0);
    assert.equal((await saved()).adventures['adventure-3'].puz.joinedStars, 1);
    await page.locator('.sk-draw-redo').tap();
    assert.equal(await progress(), '0');
    assert.ok(!(await saved()).adventures['adventure-3'].puz.joinedStars);
    const finger = await page.context().newCDPSession(page);
    const drag = async (type, index) => {
        const [x, y] = await page.evaluate(i => window.__skoldhast.debug.view.drawGuide('constellation').anchors[i], index);
        await finger.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y }] });
    };
    await drag('touchStart', 0);
    await drag('touchMove', 1);
    assert.equal((await saved()).adventures['adventure-3'].puz.joinedStars, 2);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await finger.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    assert.equal(await progress(), '2', 'losing focus keeps the stars already lit');
    for (let i = 2; i < 7; i++) await touch(i);
    await drag('touchStart', 7);
    await drag('touchMove', 8);
    assert.equal(await progress(), '9');
    assert.equal((await saved()).adventures['adventure-3'].puz.joinedStars, 9);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => !document.querySelector('.sk-draw.drawing'));
    await finger.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    assert.equal(await progress(), '9', 'rotation during a stroke keeps the current count');
    console.log('Reset, blur and rotation before lifting a finger all kept the right number of stars.');
    await page.reload();
    await enter();
    assert.equal(await progress(), '9');
    if (out) {
        for (const [width, height] of [[390, 844], [320, 568], [568, 320], [844, 390], [1440, 900]]) {
            await page.setViewportSize({ width, height });
            await page.waitForFunction(w => window.__skoldhast.debug.app.screen.width === w, width);
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            await page.screenshot({ path: path.join(out, 'stars-' + width + '.png') });
            assert.equal(await progress(), '9');
        }
    }
    await touch(9);
    await page.waitForFunction(() => window.__skoldhast.debug.G.has('constellation'));
    const final = (await saved()).adventures['adventure-3'];
    assert.ok(final.flags.includes('constellation'));
    assert.ok(!final.puz.joinedStars);
    assert.deepEqual(errors, []);
    console.log('Reloaded in portrait on star ten. Finishing saved the constellation and cleared the draft.');
} finally {
    await browser.close();
    server.close();
}
