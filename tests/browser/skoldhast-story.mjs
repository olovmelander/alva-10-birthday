/** Run with node tests/browser/skoldhast-story.mjs. Exercise the real journals, including the animated spread.
 * Fit the whole voice inventory on the paper dialogue card as a stress test. Some clips normally play as asides. */
import assert from 'node:assert/strict';
import { serve, launch } from '../../scripts/skoldhast-shot.mjs';
import { voiceScript } from '../../scripts/skoldhast-voice.mjs';
import { POSTCARDS, NOTEBOOK } from '../../skoldhast/adventures/adventure-3/content/sv.mjs';
import { UI } from '../../skoldhast/src/content/sv.mjs';
import { createRobot } from '../skoldhast-a3-robot.mjs';
import { LIGHT_IDS } from '../../skoldhast/adventures/adventure-3/content/world.mjs';

const { G, story } = createRobot();
G.goto('mane', 'home');
for (const f of ['b:arrive', 'breakfast', 'b:breakfast', 'lights_home', ...LIGHT_IDS.map(id => 'light_' + id)]) G.flags.add(f);
const returned = story.notebook();
G.flags.add('gold');
G.puz.joinedStars = 4;
const drawing = story.notebook();
for (const f of ['constellation', 'ended', 'card_mane', 'card_ring', 'card_stjarn', 'b:suddArrive']) G.flags.add(f);
G.puz.joinedStars = 0;
const before = story.notebook();
G.flags.add('card_answer');
const after = story.notebook();

const server = await serve(), browser = await launch(), script = voiceScript();
try {
    const page = await browser.newPage({ hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/skoldhast/dev/menus.html?m=hud&shot=1`);
    for (const n of [2, 3]) await page.addStyleTag({ url: `../adventures/adventure-${n}/a${n}.css` });
    await page.evaluate(async () => {
        const { createUI } = await import('../src/ui.mjs');
        const { createA2UI } = await import('../adventures/adventure-2/ui.mjs');
        const { createA3UI } = await import('../adventures/adventure-3/ui.mjs');
        const host = document.querySelector('.sk-root');
        host.replaceChildren();
        const handlers = { getSettings: () => ({}), resume() {}, novaNamed: () => true };
        window.views = [createUI, createA2UI, createA3UI].map(create => create(host, { assetBase: '../', handlers }));
        window.space = window.views[2];
        await document.fonts.ready;
    });
    for (const [width, height] of [[320, 568], [568, 320], [390, 844], [844, 390], [1440, 900]]) {
        await page.setViewportSize({ width, height });
        const overflow = await page.evaluate(async lines => {
            // Step through the 350 ms accidental-tap guard without making the test wait for each card.
            let now = performance.now();
            performance.now = () => now;
            const problems = [];
            for (const [i, ui] of window.views.entries()) {
                ui.root.classList.toggle('sk-touch', innerWidth < 1000);
                ui.root.classList.add('less-motion');
                ui.setEggs?.(10, 10);
                ui.setLights?.(10, 10);
                const card = ui.root.querySelector('.sk-dialogue');
                const copy = card.querySelector('.sk-dlg-text');
                for (const big of [false, true]) {
                    ui.setBigText(big);
                    const counter = ui.root.querySelector('.a2-eggs, .a3-kupa')?.getBoundingClientRect();
                    for (const { speaker: who, text, src } of lines) {
                        if (!src.startsWith('a' + (i + 1) + ' ')) continue;
                        const turn = ui.say([[who, text]]);
                        if (copy.textContent.replaceAll('\u00ad', '') !== text) throw new Error(src);
                        const rect = card.getBoundingClientRect(), name = card.querySelector('.sk-dlg-name').getBoundingClientRect();
                        if (counter && name.width && name.top < counter.bottom && name.right > counter.left && name.left < counter.right) {
                            problems.push({ src, who, big, nameTop: name.top, counterBottom: counter.bottom });
                        }
                        if (!rect.height || name.top < -1 || rect.top < -1 || rect.bottom > innerHeight + 1 || copy.scrollWidth > copy.clientWidth + 1) {
                            problems.push({ src, big, height: rect.height, top: rect.top, nameTop: name.top, extraWidth: copy.scrollWidth - copy.clientWidth });
                        }
                        now += 400;
                        ui.advance();
                        await turn;
                    }
                }
            }
            delete performance.now;
            return problems;
        }, script);
        assert.deepEqual(overflow, [], `card at ${width}×${height}: ${JSON.stringify(overflow.slice(0, 4))}`);
        await page.evaluate(state => window.space.journal(state), returned);
        const sky = page.locator('.a3-constellation');
        assert.equal(await sky.locator('svg > path').first().getAttribute('d'), '', 'no connecting lines until Alva draws them');
        assert.equal(await sky.locator('circle').count(), 0, 'no gold glow until Alva colours the stars');
        await page.evaluate(state => { window.space.closePanel(); window.space.journal(state); }, drawing);
        assert.equal(await sky.locator('circle').count(), 10);
        assert.equal(await sky.locator('svg > path').first().evaluate(path => path.getAttribute('d').split('L').length), 4);
        assert.equal(await page.locator('.a3-read-answer').count(), 0);
        await page.evaluate(state => { window.space.closePanel(); window.space.journal(state); }, before);
        assert.equal(await page.locator('.a3-read-answer').count(), 0);
        for (const reduced of [true, false]) {
            await page.evaluate(({ state, reduced }) => {
                const ui = window.space;
                ui.closePanel();
                ui.root.classList.toggle('less-motion', reduced);
                ui.setBigText(reduced);
                ui.setMail(true);
                window.reads = 0;
                ui.journal({ ...state, readAnswer() { window.reads++; ui.setMail(false); } });
            }, { state: after, reduced });
            const badge = page.locator('.a3-mail-badge');
            const journal = page.locator('.a3 .sk-journal-btn');
            assert.equal(await badge.evaluate(el => el.hidden), false);
            assert.equal(await journal.getAttribute('aria-label'), NOTEBOOK.unread);
            const read = page.locator('.a3-read-answer');
            assert.ok(await read.evaluate(b => {
                // The handmade border overhangs its button by 5px. Measure the actual words and the stamp.
                const range = document.createRange();
                range.selectNodeContents(b.lastChild);
                const label = range.getBoundingClientRect(), box = b.getBoundingClientRect();
                return label.right <= box.right && b.firstChild.getBoundingClientRect().left >= box.left;
            }), 'the whole postcard button fits');
            const bookTop = () => page.locator('.sk-j-book').evaluate(el => el.getBoundingClientRect().top);
            // Measure after the opening animation. It can start late on a busy renderer.
            await page.locator('.sk-sheet-journal').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
            assert.equal(await page.evaluate(() => window.reads), 0, 'opening the journal leaves the mail unread');
            const y = await bookTop();
            await read.click();
            const answer = page.locator('.a3-postcard.answer:focus');
            await answer.waitFor({ timeout: 10000 });
            assert.equal(await answer.innerText(), POSTCARDS.answer);
            assert.ok(Math.abs((await bookTop()) - y) < 2, 'only the paper scrolls to the letter');
            const pos = await answer.evaluate(n => {
                const box = n.closest('.sk-j-page'), a = n.getBoundingClientRect(), b = box.getBoundingClientRect();
                return { top: a.top - b.top, bottom: b.bottom - a.bottom, height: a.height, available: b.height, extra: box.scrollWidth - box.clientWidth };
            });
            assert.ok(pos.extra <= 2 && pos.top >= -1 && (pos.bottom >= -1 || pos.height > pos.available), JSON.stringify(pos));
            assert.equal(await badge.evaluate(el => el.hidden), true);
            assert.equal(await journal.getAttribute('aria-label'), UI.journal);
            assert.equal(await page.evaluate(() => window.reads), 1);
            await page.evaluate(() => window.space.closePanel());
        }
        // A player can also turn to the measurements and scroll through Klo's letters.
        await page.evaluate(state => {
            window.reads = 0;
            window.space.root.classList.add('less-motion');
            window.space.journal({ ...state, readAnswer() { window.reads++; } });
        }, after);
        await page.locator('.a3 .sk-j-tab.t5').click();
        await page.locator('.a3-postcard.answer').scrollIntoViewIfNeeded();
        await page.waitForFunction(() => window.reads === 1, null, { timeout: 10000 });
        await page.evaluate(() => window.space.closePanel());
        console.log(width, height, script.length, 'lines at both text sizes, unfinished sky, mail before and after delivery, both page turns');
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close(); server.close();
}
