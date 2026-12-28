import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRobot as forest } from './skoldhast-a2-robot.mjs';
import { createRobot as space } from './skoldhast-a3-robot.mjs';
import { ALVA_STARS, moonGuide } from '../skoldhast/adventures/adventure-2/moon.mjs';
import { STORY } from '../skoldhast/adventures/adventure-3/content/sv.mjs';
import { starPositions, tracingRect } from '../skoldhast/adventures/adventure-3/star-picture.mjs';

const ten = prefix => Array.from({ length: 10 }, (_, i) => prefix + (i + 1));
const nest = ['b:arrive', 'b:firstEgg', 'cloud_met', ...ten('egg_e')];
const crater = ['b:arrive', 'breakfast', 'b:breakfast', 'b:firstLight', 'm5_view', 'b:view', 'fin_drawn', 'b:fin',
    'rocket_gone', 'self_drawn', 'tenth_drawn', 'ride', 'ride_done', 'caught', 'moon_whole', 'b:rimHeals', ...ten('light_l')];

async function resume(create, data) {
    const r = create();
    const before = new Map(), push = r.log.push;
    // Serialize the same state that closing the tab during each action would save.
    r.log.push = function (e) {
        if (e.kind === 'fx') before.set(e.name, r.G.serialize());
        return push.call(this, e);
    };
    r.G.restore(data);
    r.story.start();
    await r.settle();
    return { ...r, before, effects: r.log.filter(e => e.kind === 'fx').map(e => e.name) };
}

test('ten stars round Mira’s moon, ten numbered points clear of both rows of controls', () => {
    assert.equal(ALVA_STARS.length, 10);
    for (const [w, h, top, bottom] of [[390, 844, 175, 708], [667, 375, 134, 310], [844, 390, 110, 335], [1440, 900, 118, 822]]) {
        const area = { top, bottom }, moon = { x: w * 0.7, y: 205, r: Math.max(34, Math.min(w, h) * 0.09) };
        const stars = starPositions(tracingRect(w, area));
        assert.equal(stars.length, 10);
        for (const [x, y] of [...stars, ...['moonDraw', 'starsDraw'].flatMap(k => moonGuide(k, moon, w, h, area).anchors)]) {
            assert.ok(x >= 15 && x <= w - 15 && y >= top + 15 && y <= bottom - 15, [w, h, x, y]);
        }
    }
});

test('the forest remembers Mira’s moon, Alva’s stars, the hatchlings and the watch', async () => {
    const r = await resume(forest, { flags: nest, checkpoint: 'nest' });
    for (const [at, done] of [['moonrise', 'moonDraw'], ['starsShine', 'starsDraw'], ['gift', 'hatch']]) {
        assert.ok(r.before.has(at), at);
        const q = await resume(forest, r.before.get(at));
        assert.ok(!q.effects.includes(done), done);
        assert.ok(q.has('hatched') && q.has('watch_given') && q.has('ended'));
    }
});

test('the tenth star stays drawn if the game closes before the comet arrives', async () => {
    const flags = [...crater.filter(f => !['caught', 'ride', 'ride_done', 'moon_whole', 'b:rimHeals'].includes(f)), 'moon_bitten', 'outline_gone'];
    const r = await resume(space, { flags, checkpoint: 'crumbs' });
    assert.ok(!r.effects.includes('starDraw') && !r.effects.includes('selfWhole'));
    assert.ok(r.has('ride') && r.has('light_l10'));
    assert.equal(r.G.sceneId, 'vinter');
});

test('Nova returns the stars before counting them, and a reload keeps each drawing and gift', async () => {
    const r = await resume(space, { flags: crater, checkpoint: 'home' });
    const sequence = r.log.flatMap(e => e.kind === 'say' ? e.lines.map(l => l[1]) : [e.name]);
    for (const [a, b] of [[STORY.finale[0][1], 'lightsHome'], ['lightsHome', STORY.finale[1][1]],
        ['gold', 'constellationDraw'], ['giveTelescope', STORY.telescope[1][1]], ['finishedSky', 'epilogue']]) {
        assert.ok(sequence.includes(a) && sequence.indexOf(a) < sequence.indexOf(b), a + ' before ' + b);
    }
    for (const [at, done] of [['gold', 'lightsHome'], ['constellationDraw', 'gold'], ['supernova', 'constellationDraw'],
        ['giveTelescope', 'supernova'], ['finishedSky', 'giveTelescope']]) {
        assert.ok(r.before.has(at), at);
        const q = await resume(space, r.before.get(at));
        assert.ok(!q.effects.includes(done), done);
        assert.ok(q.effects.includes(at), at);
        assert.ok(q.has('telescope') && q.has('notes_ink') && q.has('ended'));
    }
});

for (const [name, create, flags, checkpoint] of [['forest', forest, nest, 'nest'], ['space', space, crater, 'home']]) {
    test(name + ' saves the unlock before the desk, replays a missed page once and leaves exploration open', async () => {
        const r = await resume(create, { flags, checkpoint });
        const saved = r.saves.find(s => s.ended);
        assert.ok(saved && saved.data.flags.includes('epilogue_pending'));
        const q = await resume(create, saved.data);
        assert.deepEqual(q.effects.filter(f => f !== 'focus'), ['epilogue', 'ending']);
        assert.ok(q.has('ended') && !q.has('epilogue_pending'));
        const after = await resume(create, q.G.serialize());
        assert.ok(!after.effects.includes('epilogue') && !after.effects.includes('ending'));
    });
}

test('the last drawing keeps the joined stars through a reload and clears them after the reveal', async () => {
    const flags = [...crater, 'lights_home', 'gold'];
    const r = space();
    const restore = (joinedStars, stage = flags) => {
        r.G.restore({ flags: stage, checkpoint: 'home', puz: { joinedStars } });
        return r.G.puz.joinedStars;
    };
    for (const value of [undefined, -1, 1.1, 11, '9']) assert.equal(restore(value), 0);
    assert.equal(restore(9, crater), 0);
    assert.equal(restore(9, [...flags, 'constellation']), 0);
    assert.equal(restore(10), 10, 'the last stroke may finish just before the reveal');
    assert.equal(restore(9), 9);
    const q = await resume(space, r.G.serialize());
    assert.equal(q.before.get('constellationDraw').puz.joinedStars, 9);
    assert.ok(!q.log.some(e => e.kind === 'say' && e.lines[0][1] === STORY.constellation[0][1]));
    assert.ok(!q.before.get('supernova').puz.joinedStars);
    assert.ok(q.has('constellation') && q.has('telescope') && q.has('ended'));
});
