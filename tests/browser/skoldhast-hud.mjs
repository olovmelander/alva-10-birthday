/** Run with node tests/browser/skoldhast-hud.mjs. Use the actual DOM interfaces
 * so all three titles, the HUD and pause can be measured without a GPU. */
import assert from 'node:assert/strict';
import { serve, launch } from '../../scripts/skoldhast-shot.mjs';
import { UI, CONTEXT_LABELS } from '../../skoldhast/src/content/sv.mjs';
import { CONTEXT, FEEDBACK } from '../../skoldhast/adventures/adventure-2/content/sv.mjs';
import { CONTEXT as SPACE } from '../../skoldhast/adventures/adventure-3/content/sv.mjs';

const server = await serve(), browser = await launch();
try {
    const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' });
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
        const handlers = {
            saveProgress: () => false, chooseAdventure() {}, getSettings: () => ({ help: 'ask', music: .8, sfx: .9, voice: 1, bigText: true }),
            setSetting() {}
        };
        window.views = [createUI, createA2UI, createA3UI].map(create => {
            const ui = create(host, { assetBase: '../', handlers });
            ui.root.classList.add('sk-touch', 'less-motion');
            ui.setBigText(true);
            ui.title({ hasSave: true, slots: [], onSwitch() {}, onAdventures() {}, onContinue() {} });
            return ui;
        });
        await Promise.all([...document.images].map(img => img.decode()));
        await document.fonts.ready;
    });
    const sizes = [[320, 568], [568, 320], [390, 844], [844, 390], [1440, 900]];
    async function checkLayout(selectors) {
        for (const [width, height] of sizes) {
            await page.setViewportSize({ width, height });
            const issues = await page.evaluate(sel => {
                const issues = [];
                for (const n of document.querySelectorAll(sel)) {
                    if (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1) {
                        issues.push([n.className, n.scrollWidth - n.clientWidth, n.scrollHeight - n.clientHeight]);
                    }
                    for (const b of n.querySelectorAll('.sk-pbtn, .sk-radio, .sk-toggle, .sk-slider')) {
                        if (b.offsetHeight < 44) issues.push([b.textContent, b.offsetHeight]);
                    }
                }
                return issues;
            }, selectors);
            if (issues.length) errors.push({ width, height, issues });
        }
    }
    await checkLayout('.sk-title');
    for (const [view, labels] of [CONTEXT_LABELS, CONTEXT, SPACE].entries()) {
        const unlabeled = await page.evaluate(({ view, labels }) => {
            const ui = window.views[view];
            return Object.values(labels).filter(label => {
                ui.setContext(label, false);
                return ui.actBtn.dataset.art === 'star' || ui.actBtn.textContent !== label;
            });
        }, { view, labels });
        assert.deepEqual(unlabeled, []);
    }
    await page.evaluate(() => {
        const [one, two, ui] = window.views;
        one.root.remove(); two.root.remove();
        document.querySelector('.sk-title .primary').click();
        ui.guide.show(true);
        ui.guide.goal('Någon tar dem. Vem – och varför?', 'Hitta Alvas stjärnor (3 av 10)');
        ui.showControls(true);
    });
    const context = (label, hidden = false, hold = false, push = false) =>
        page.evaluate(args => window.views[2].setContext(...args), [label, hidden, hold, push]);
    for (const label of new Set([...Object.values(CONTEXT_LABELS), ...Object.values(CONTEXT), ...Object.values(SPACE)])) {
        await context(label);
        assert.equal(await page.locator('.sk-act').textContent(), label);
        assert.ok(await page.locator('.sk-act').evaluate(b => {
            const r = b.getBoundingClientRect();
            const t = document.createRange();
            t.selectNodeContents(b.querySelector('.sk-action-label'));
            return [...t.getClientRects()].every(c => c.left > r.left && c.right < r.right && c.bottom < r.bottom);
        }), label);
    }
    await context(CONTEXT.push, false, false, true);
    assert.equal(await page.locator('.sk-act').getAttribute('data-hold'), UI.pushHold);
    for (const hold of [true, false]) {
        await context(null, true, hold);
        assert.equal(await page.locator('.sk-hide').getAttribute('aria-pressed'), 'true');
        assert.ok((await page.locator('.sk-hide').getAttribute('aria-label')).includes(hold ? UI.release : UI.show));
        assert.equal(await page.locator('.sk-hop').textContent(), UI.show);
        assert.equal(await page.locator('.sk-act').isVisible(), false);
    }
    await context(CONTEXT.talk);
    assert.equal(await page.locator('.sk-act').getAttribute('data-hold'), null);
    assert.equal(await page.locator('.sk-act').getAttribute('data-art'), 'talk');
    assert.equal(await page.locator('.sk-hide').getAttribute('aria-label'), null);
    const feedback = task => page.evaluate(t => window.views[2].guide.feedback(t), task);
    const tally = page.locator('.sk-tally');
    for (const [phase, label] of [['wait', FEEDBACK.sky], ['open', FEEDBACK.lightning]]) {
        await feedback({ phase, label, value: 1.01, total: 3 });
        assert.equal(await tally.getAttribute('data-phase'), phase);
        assert.equal(await tally.locator('.sk-tally-count').textContent(), '2 s');
        await feedback({ phase, label, value: 1, total: 3 });
        assert.equal(await tally.locator('.sk-tally-count').textContent(), '1 s');
    }
    await feedback({ label: FEEDBACK.drum, stamp: 'hoof', value: 3, total: 8 });
    assert.equal(await tally.getAttribute('data-phase'), null);
    assert.equal(await tally.locator('.sk-tally-mark').count(), 8);
    await feedback(null);
    assert.equal(await tally.isVisible(), false);
    await page.evaluate(() => window.views[2].pauseMenu());
    assert.equal(await page.locator('.sk-pause .sk-pbtn').count(), 5);
    assert.equal(await page.locator(':focus').textContent(), UI.resume);
    await checkLayout('.sk-pause');
    await page.locator('.sk-pause-help').tap();
    assert.equal(await page.locator('.sk-panel').getAttribute('aria-label'), UI.stuck);
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.views[2].pauseMenu());
    await page.locator('.sk-pause-settings').tap();
    await checkLayout('.sk-settings');
    await page.locator('.sk-slider input').first().press('ArrowLeft');
    assert.equal(await page.locator('.sk-volume').first().textContent(), '75%');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.sk-panel').isVisible(), false);
    await page.evaluate(() => window.views[2].pauseMenu());
    const goal = page.locator('.sk-pause-goal');
    const before = await goal.textContent();
    await page.evaluate(() => window.views[2].saveResult(false));
    assert.equal(await goal.textContent(), UI.unsaved);
    await page.evaluate(() => window.views[2].saveResult(true));
    assert.equal(await goal.textContent(), before);
    await page.locator('.sk-pause .quiet').tap();
    assert.equal(await page.locator(':focus').textContent(), UI.resume);
    assert.equal(await page.locator('.sk-panel').getAttribute('aria-label'), UI.unsaved);
    await checkLayout('.sk-save-check');
    await page.getByText(UI.retrySave).tap();
    assert.equal(await page.locator('.sk-save-check .sk-ask-q').textContent(), UI.saveFailed);
    await checkLayout('.sk-save-check');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.sk-panel').isVisible(), false);
    assert.deepEqual(errors, []);
    console.log('Three returning-player titles, touch controls, phase clocks, pause, save warnings and settings passed at five sizes.');
} finally {
    await browser.close();
    server.close();
}
