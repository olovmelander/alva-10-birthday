#!/usr/bin/env node
// Run with node tests/browser/skoldhast-release.mjs [--out path].
// Break loading and saving in an isolated touch browser. Use real UI to recover.
import assert from 'node:assert/strict';
import path from 'node:path';
import { serve, launch } from '../../scripts/skoldhast-shot.mjs';

const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;
const sizes = [[320, 568], [568, 320], [390, 844], [1440, 900], [844, 390]];
const server = await serve();
const ticket = 'http://127.0.0.1:' + server.address().port + '/';
const base = ticket + 'skoldhast/';
const browser = await launch();
try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, reducedMotion: 'reduce' });
    page.setDefaultTimeout(75000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    // The full ticket has a separate integration test (skoldhast-launch.mjs).
    await page.route(ticket, route => route.fulfill({ contentType: 'text/html', body: '<p>Biljetten</p>' }));
    const tap = selector => page.locator(selector).tap();
    const exit = () => tap('.sk-pause .quiet');
    const retry = () => page.getByText('Försök spara igen', { exact: true }).tap();
    const play = async () => page.waitForFunction(() => {
        const d = window.__skoldhast.debug;
        if (d.ui?.dialogueOpen()) d.ui.advance();
        return d.G?.sceneId === 'kelp' && !d.G.busy && !d.story.running() && d.G.sceneTime > .4;
    });
    async function checkLayout(state, selector) {
        await page.evaluate(() => document.fonts.ready);
        for (const [width, height] of sizes) {
            await page.setViewportSize({ width, height });
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            const overflow = await page.locator(selector).evaluate(el => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]);
            if (out) await page.screenshot({ path: path.join(out, state + '-' + width + '.png') });
            assert.ok(overflow.every(n => n <= 1), state + ' overflows at ' + width + ' by ' + overflow);
        }
    }

    let unblock;
    const wait = new Promise(resolve => { unblock = resolve; });
    await page.route('**/src/launcher.mjs', async route => { await wait; await route.abort(); }, { times: 1 });
    await page.goto(base, { waitUntil: 'commit' });
    await page.waitForSelector('#opening h1');
    await page.evaluate(() => document.querySelector('#opening img').decode());
    await checkLayout('load', '#opening');
    unblock();
    await page.waitForSelector('#opening .retry');
    await checkLayout('error', '#opening');
    await page.route('**/assets/manifest.json', route => route.fulfill({ status: 503, body: 'Offline' }), { times: 1 });
    await tap('#opening .retry');
    await page.waitForSelector('.sk-message .primary');
    assert.equal(await page.locator('.sk-title').count(), 0, 'a missing manifest must not open a pictureless book');
    await tap('.sk-message .primary');
    await page.waitForSelector('.sk-title .primary');
    assert.ok(await page.locator('#opening').isHidden());
    console.log('The book opens after retrying both the launcher and the art manifest.');

    await page.getByText('Jag har en kod').tap();
    await page.fill('.sk-code-input', 'KELP MÅS SKAL');
    await page.locator('.sk-panel button', { hasText: 'Fortsätt' }).tap();
    await play();
    const savedAt = () => page.evaluate(() => JSON.parse(localStorage.getItem('skoldhast.v2.slot.alva')).updated);
    const before = await savedAt();
    await page.evaluate(() => {
        const write = Storage.prototype.setItem;
        window.allowWrites = () => { Storage.prototype.setItem = write; };
        Storage.prototype.setItem = function (key, value) {
            if (key.startsWith('skoldhast.v2.')) throw new DOMException('Full', 'QuotaExceededError');
            return write.call(this, key, value);
        };
    });
    await tap('.sk-pause-btn');
    await exit();
    await page.waitForSelector('.sk-save-check .primary:focus');
    await checkLayout('unsaved', '.sk-save-check');
    await tap('.sk-save-check .primary');
    await tap('.sk-pause-btn');
    await page.waitForSelector('.sk-pause-head .sk-save-warning');
    await exit();
    await retry();
    await page.waitForSelector('.sk-save-check .sk-ask-q:text("Det gick inte att spara")');
    assert.equal(page.url(), base);
    assert.equal(await savedAt(), before, 'failed retries left the older checkpoint intact');
    await page.evaluate(() => window.allowWrites());
    await retry();
    await page.waitForURL(ticket);
    assert.ok(await savedAt() > before, 'the successful retry actually rewrote the save');
    console.log('Stay, try again, persist the checkpoint and return to the ticket.');

    // A damaged point in an old drawing cannot keep the whole journey from loading.
    await page.evaluate(() => {
        const key = 'skoldhast.v2.slot.alva';
        const data = JSON.parse(localStorage.getItem(key));
        data.adventures[data.activeAdventure].strokes = { gull: [[10, 7], null, {}, [8, 3], [1e9, 8]] };
        localStorage.setItem(key, JSON.stringify(data));
    });
    await page.goto(base + 'dev/play.html?debug');
    const resume = page.locator('.sk-title .primary');
    assert.match(await resume.innerText(), /Fortsätt/);
    await resume.tap();
    await play();
    assert.deepEqual(await page.evaluate(() => window.__skoldhast.debug.G.userStrokes.gull), [[10, 7], [8, 3]]);
    await tap('.sk-pause-btn');
    await exit();
    await page.waitForURL(ticket);
    console.log('The previously shared link resumes in kelp and its exit returns to the ticket.');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
    server.close();
}
