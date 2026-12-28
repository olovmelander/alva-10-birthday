/** Run with node tests/browser/skoldhast-researchers.mjs [--out path].
 * Exercise the shipped title menus with touch, including a sibling's unlocked books. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { serve, launch } from '../../scripts/skoldhast-shot.mjs';
import { FIRST_ADVENTURE as first } from '../../skoldhast/src/adventures.mjs';
import { CODE_RESTORE } from '../../skoldhast/src/save.mjs';
import { UI, WORD_CODES } from '../../skoldhast/src/content/sv.mjs';

const second = 'adventure-2', third = 'adventure-3';
const out = process.argv.includes('--out') && process.argv[process.argv.indexOf('--out') + 1];
if (out) await fs.mkdir(out, { recursive: true });
const browser = await launch(), server = await serve();
const errors = [];
try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
    p.setDefaultTimeout(75000);
    p.on('pageerror', e => errors.push(e.message));
    const alva = { v: 2, label: 'Alva', activeAdventure: third, completedAdventures: [first, second],
        settings: {}, adventures: {
            [first]: { ...CODE_RESTORE[2], note: 'Min egen resa', strokes: { gull: [] } },
            [second]: { flags: ['b:arrive'], checkpoint: 'east' }
        } };
    await p.addInitScript(data => {
        if (localStorage.getItem('skoldhast.v2.index')) return;
        localStorage.setItem('skoldhast.v2.slot.alva', JSON.stringify(data));
        localStorage.setItem('skoldhast.v2.index', JSON.stringify({ slots: ['alva'], last: 'alva' }));
    }, alva);
    const profile = id => p.evaluate(key => JSON.parse(localStorage.getItem('skoldhast.v2.slot.' + key)), id);
    const menu = name => p.locator('.sk-title').getByRole('button', { name, exact: true }).tap();
    const modal = name => p.locator('.sk-panel').getByRole('button', { name, exact: true }).tap();
    const book = async id => {
        await p.waitForFunction(id => window.__skoldhast?.state === 'open' && window.__skoldhast.activeAdventure === id, id);
        await p.waitForSelector('.sk-title');
        assert.equal(await p.evaluate(() => window.__skoldhast.debug.G.lessMotion), true, 'honour device preference when the toggle is unset');
        console.log('Opened', id);
    };
    async function checkPanel(key) {
        for (const [width, height] of [[320, 568], [844, 390], [1440, 900], [390, 844]]) {
            await p.setViewportSize({ width, height });
            await p.waitForTimeout(300);
            const overflow = await p.locator('.sk-panel .sk-card').evaluate(el => el.scrollWidth - el.clientWidth);
            assert.ok(overflow <= 1, key + ' horizontal overflow at ' + width);
            if (out && width !== 320) await p.screenshot({ path: path.join(out, `${key}-${width}x${height}.png`) });
        }
    }
    await p.goto(`http://127.0.0.1:${server.address().port}/skoldhast/`);
    await book(third);
    const original = await profile('alva');
    // The only researcher just unlocked the third adventure. No save in that book yet.
    await menu(UI.switchResearcher);
    await modal(UI.newResearcher);
    const input = p.locator('.sk-name-input');
    await input.fill('  ALVA ');
    await modal(UI.cont);
    assert.equal(await p.locator('.sk-code-msg').textContent(), UI.researcherTaken);
    await checkPanel('duplicate');
    await input.fill('Sol Måne');
    await modal(UI.cont);
    await book(first);
    const sol = await profile('r-sol-måne');
    assert.equal(sol.label, 'Sol Måne');
    assert.deepEqual(sol.adventures, {});
    assert.deepEqual(sol.completedAdventures, []);
    assert.deepEqual((await profile('alva')).adventures, original.adventures);
    await p.reload();
    await book(first);
    await menu(UI.switchResearcher);
    await p.locator('.sk-slot', { hasText: 'Alva' }).tap();
    await book(third);

    // Sol has also unlocked the third book but last played the second one.
    await p.evaluate(({ alva, second }) => {
        localStorage.setItem('skoldhast.v2.slot.r-sol-måne', JSON.stringify({
            ...alva, label: 'Sol Måne', activeAdventure: second
        }));
    }, { alva, second });
    await menu(UI.switchResearcher);
    await p.locator('.sk-slot', { hasText: 'Sol Måne' }).tap();
    await book(second);
    await menu(UI.switchResearcher);
    await modal(UI.newResearcher);
    await input.fill('Sol-Måne');
    await modal(UI.cont);
    await book(first);
    assert.equal((await profile('r-sol-måne-2')).label, 'Sol-Måne');
    assert.equal((await profile('r-sol-måne')).label, 'Sol Måne');
    assert.equal((await profile('r-sol-måne')).activeAdventure, second);

    await p.evaluate(async id => window.__skoldhast.switchAdventure(id, 'alva'), first);
    await book(first);
    const before = await profile('alva');
    await menu(UI.haveCode);
    await p.fill('.sk-code-input', 'okänd');
    await modal(UI.cont);
    assert.equal(await p.locator('.sk-code-msg').textContent(), UI.codeBad);
    await p.fill('.sk-code-input', WORD_CODES[1].normalize('NFD'));
    await modal(UI.cont);
    assert.equal(await p.locator('.sk-confirm .sk-ask-q').textContent(), UI.replaceCode(2));
    assert.equal(await p.evaluate(() => document.activeElement.textContent), UI.cancel, 'Enter cannot confirm a replacement by default');
    await checkPanel('code');
    await modal(UI.cancel);
    assert.equal(await p.evaluate(() => document.activeElement.textContent), UI.haveCode);
    assert.deepEqual(await profile('alva'), before, 'cancelling keeps the drawing and progress');
    await menu(UI.haveCode);
    await p.fill('.sk-code-input', WORD_CODES[1]);
    await modal(UI.cont);
    await modal(UI.useCode);
    await p.waitForFunction(() => window.__skoldhast.debug.G?.sceneId === 'kelp');
    await p.waitForFunction(id => JSON.parse(localStorage.getItem('skoldhast.v2.slot.alva')).adventures[id].checkpoint === 'overlook', first);
    const after = await profile('alva');
    assert.deepEqual(after.adventures[second], before.adventures[second]);
    assert.deepEqual(after.completedAdventures, before.completedAdventures);
    assert.deepEqual(errors, []);
    console.log('Researcher creation, switching, reload, duplicate names and chapter replacement passed.');
} finally {
    await browser.close();
    server.close();
}
