/** Run with node tests/browser/skoldhast-puzzles.mjs. Test the actual Pixi
 * objects and the action button where fixed-step playthroughs cannot see them. */
import assert from 'node:assert/strict';
import { serve, launch } from '../../scripts/skoldhast-shot.mjs';

const game = {
    contentVersion: 1, checkpoint: 'belt', puz: {}, strokes: null, ended: false,
    flags: [
        'b:arrive', 'breakfast', 'b:breakfast', 'b:firstLight', 'b:hypothesis1',
        'visited_mane', 'm5_view', 'b:view', 'fin_drawn', 'b:fin',
        'light_l1', 'light_l2', 'light_l3', 'beam_used', 'visited_stjarn',
        'b:stjarnArrive', 'wagon_drawn', 'b:wagonDone', 'visited_ring',
        'b:ringArrive', 'b:ringo', 'gravel_passed', 'slung', 'b:shade', 'b:sun'
    ]
};
const save = {
    v: 2, contentVersion: 1, label: 'Alva', updated: 1, settings: { voice: 0, lessMotion: true },
    activeAdventure: 'adventure-3', completedAdventures: ['havet-mellan-sidorna', 'adventure-2'],
    adventures: { 'adventure-3': game }
};
const browser = await launch(), server = await serve();
try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const errors = [];
    p.on('pageerror', e => { errors.push(e.message); console.error(e); });
    p.setDefaultTimeout(75000);
    await p.addInitScript(s => {
        localStorage.setItem('skoldhast.v2.index', JSON.stringify({ slots: ['alva'], last: 'alva', deleted: [] }));
        localStorage.setItem('skoldhast.v2.slot.alva', JSON.stringify(s));
    }, save);
    await p.goto('http://127.0.0.1:' + server.address().port + '/skoldhast/dev/play.html?adventure=3');
    await p.click('.a3-title .sk-pbtn.primary');
    await p.waitForFunction(() => {
        window.d = window.__skoldhast3.debug;
        if (d.ui.dialogueOpen()) d.ui.advance();
        return d.mode === 'play' && !d.G.busy && d.G.areas.has('belt');
    });
    console.log('At the belt');
    await p.evaluate(() => { window.flashes = []; });
    const replay = p.locator('.sk-act').filter({ hasText: 'Visa igen' });
    await replay.waitFor({ state: 'visible' });
    assert.equal(await p.evaluate(() => d.G.context.who), 'nova');
    await replay.tap();
    await p.waitForFunction(() => {
        if (d.ui.dialogueOpen()) d.ui.advance();
        const get = label => d.app.stage.getChildByLabel(label, true);
        const stars = ['b1', 'b2', 'b3'].map(id => get('belt-signal-' + id));
        const active = stars.findIndex(star => star?.visible);
        if (active >= 0 && active !== flashes.at(-1)?.stone) {
            const lamps = [...get('nova-lamps').children].sort((a, b) => a.getGlobalPosition().x - b.getGlobalPosition().x);
            const bodies = [...stars, ...lamps];
            const box = stars[active].getBounds();
            if (box.x < 0 || box.x + box.width > innerWidth || box.width < 45)
                throw Error('A numbered star does not fit on screen');
            if (!d.ui.controls.classList.contains('off')) throw Error('Touch controls cover the lesson');
            const visible = bodies.every(sprite => {
                const { x, y } = sprite.getGlobalPosition();
                return x > 0 && x < innerWidth && y > 0 && y < innerHeight;
            });
            flashes.push({ stone: active, lamp: lamps.findIndex(l => l.children[1].scale.x > 1), visible });
        }
        return flashes.length && !d.G.busy;
    });
    const flashes = await p.evaluate(() => window.flashes);
    console.log('Orion in portrait', flashes);
    assert.deepEqual(flashes, [1, 0, 2].map(stone => ({ stone, lamp: 2 * stone, visible: true })));
    assert.ok(await p.evaluate(() => !d.ui.controls.classList.contains('off')), 'return control after the demonstration');
    await p.setViewportSize({ width: 844, height: 390 });
    await p.evaluate(() => {
        d.G.goto('ring', { x: 46.58 * 200, y: -0.04 * 200, facing: 1 });
        d.view.cam.snap = true;
    });
    await p.waitForFunction(() => {
        if (d.ui.dialogueOpen()) d.ui.advance();
        return !d.G.busy && d.G.context?.id === 'push-ice' && d.view.sceneId === 'ring';
    });
    const button = p.locator('.sk-act[data-hold]');
    await button.waitFor({ state: 'visible' });
    const { x, y, width, height } = await button.boundingBox();
    console.log('Pushing in landscape');
    const device = await p.context().newCDPSession(p);
    const touch = (type, touchPoints = []) => device.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', [{ x: x + width / 2, y: y + height / 2 }]);
    await p.waitForFunction(() => d.G.puz.ice > 49 * 200);
    await touch('touchEnd');
    await p.waitForFunction(() => !d.G.player.pushHold);
    const stop = await p.evaluate(() => ({ time: d.G.time, ice: d.G.puz.ice }));
    await p.waitForFunction(t => d.G.time > t + 0.75, stop.time);
    assert.equal(await p.evaluate(() => d.G.puz.ice), stop.ice);
    assert.match(await p.locator('.sk-tally').innerText(), /Mot solen/);
    console.log('Touch released at', stop.ice / 200);
    await p.keyboard.down('e');
    await p.waitForFunction(() => d.G.flags.has('ice_melted'));
    await p.keyboard.up('e');
    assert.equal(await p.evaluate(() => d.G.flags.has('light_l7')), true);
    assert.deepEqual(errors, []);
    console.log('The keyboard finished the push and recovered the light.');
} finally {
    await browser.close();
    server.close();
}
