/**
 * Run with node tests/skoldhast-resume-audit.mjs. Replay distinct checkpoint
 * and story saves from a full run of each book in fresh game instances.
 * The route helpers use ordinary input and skip the wait for spoken dialogue.
 */
import assert from 'node:assert/strict';
import { ADVENTURES } from '../skoldhast/src/adventures.mjs';
import { createSave } from '../skoldhast/src/save.mjs';
import { createRobot as coast } from './skoldhast-robot.mjs';
import { createRobot as forest } from './skoldhast-a2-robot.mjs';
import { createRobot as space } from './skoldhast-a3-robot.mjs';
import * as sky from './skoldhast-a3-route.mjs';

// Import the route helpers without registering their ordinary node:test runs.
process.env.NO_TEST = '1';
const sea = await import('./skoldhast-playthrough.test.mjs');
const woods = await import('./skoldhast-a2-playthrough.test.mjs');
const { mountainFirst } = await import('./skoldhast-a2-order.test.mjs');

async function audit(number, createRobot, ...routes) {
    const { id } = ADVENTURES.find(a => a.number === number);
    const snapshots = new Set();
    function record(data) {
        if (data.flags.includes(number === 1 ? 'intro_done' : 'b:arrive')) snapshots.add(JSON.stringify(data));
    }
    for (const play of routes) {
        const run = createRobot(), { G } = run;
        G.on('checkpoint', () => record(G.serialize()));
        if (number === 1) G.on('scene', () => { if (!G.vista) record(G.serialize()); });
        // The player can lock their phone while reading a line or watching an
        // effect, including the gap between a pickup and its notebook entry.
        const push = run.log.push;
        run.log.push = function (entry) {
            if (entry.kind === 'say' || entry.kind === 'fx') record(G.serialize());
            return push.call(this, entry);
        };
        await play(run);
        assert.ok(G.has('ended'), id + ' reached the ending');
        record(G.serialize());
        for (const entry of run.saves || run.log.filter(e => e.kind === 'save')) record(entry.data);
    }
    assert.ok(snapshots.size > 0);
    async function resume(data, variant) {
        const saver = createSave(); // Node uses the session fallback, including JSON and migrations.
        saver.store('alva', 'Alva', data, id);
        const resumed = createRobot(), world = resumed.G;
        const where = id + ' / ' + data.checkpoint + ' / ' + variant;
        world.restore(saver.load('alva', id).data);
        resumed.story.start?.();
        await resumed.settle(90);
        assert.ok(Number.isFinite(world.player.x) && Number.isFinite(world.player.y), where);
        assert.ok(!world.busy && !resumed.story.running(), where);
        assert.ok(resumed.story.objective() || world.has('ended'), where + ' needs a goal');
        for (const flag of data.flags) {
            if (/^(egg_|light_|penna_|color_|clue_|mark_|p[1-8]_|ch[12]_end|ended)/.test(flag)) {
                assert.ok(world.has(flag), where + ' lost ' + flag);
            }
        }
        if (number === 2 && world.has('coin_given') && !world.has('cloud_met')) {
            assert.ok(world.has('egg_e7') && world.has('clue_cloudCries'), where + ' incomplete trade');
        }
        if (number === 3) {
            if (world.has('bear_nose')) assert.ok(world.has('light_l5') && world.has('clue_rubber'), where + ' unfinished bear');
            if (world.has('pip_met')) assert.ok(world.has('light_l6') && world.has('clue_photo'), where + ' unfinished photo');
            if (world.has('b:stjarnArrive') && world.has('b:ringArrive')) assert.ok(world.has('clue_gone'), where + ' missing eraser');
            if (world.has('b:hypothesis3') && world.has('b:cometSaw')) assert.ok(world.has('clue_crooked'), where + ' missing fourth hypothesis');
        }
        if (world.has('p8_sea') && !world.has('ended')) assert.equal(world.checkpoint, 'lineWindow', where);
        if (world.sceneId === 'vinter' && !world.has('ended')) assert.ok(world.has('ride'), where);
        if (world.sceneId === 'sudd') assert.ok(!world.has('ride'), where);
        if (world.sceneId === 'mane' && world.has('rocket_gone')) assert.ok(world.has('caught') || world.has('ended'), where);
    }
    for (const json of snapshots) {
        const data = JSON.parse(json);
        await resume(data, 'original');
        await resume({ ...data, checkpoint: 'retired' }, 'unknown');
        await resume({ ...data, checkpoint: null }, 'missing');
    }
    console.log(id, snapshots.size, 'distinct saves resumed with original, unknown and missing bookmarks');
}

await audit(1, coast, async r => {
    await sea.chapter1(r);
    await sea.chapter2(r);
    await sea.chapter3(r);
}, async r => {
    await sea.earlyLandFirst(r);
    await sea.seaFragment(r);
    await r.flag('ch2_end', {}, 60);
    await r.settle();
    await r.swimTo(36, 8.5, { max: 60 });
    if (!r.p().hidden) await r.hide();
    await r.until(() => r.G.sceneId === 'viken', {}, 30, 'enter the bay after the land-first route');
    await r.flag('b:k3_arrive', {}, 30);
    await r.settle();
    if (r.p().hidden) await r.hide();
    await sea.chapter3FromViken(r);
    await r.settle();
});
await audit(2, forest, woods.wholeAdventure, mountainFirst);
const spaceRoute = order => async r => {
    await sky.begin(r);
    await sky.breakfast(r);
    await sky.moon(r);
    const dock = { mane: 3.6, stjarn: 3.4, ring: 2.4 };
    for (const to of order) {
        await sky.travel(r, to, dock[r.G.sceneId]);
        if (to === 'stjarn') await sky.constellations(r);
        else await sky.ring(r);
    }
    await sky.travel(r, 'sudd', dock[r.G.sceneId]);
    await sky.white(r);
    await sky.climax(r);
    await sky.home(r);
};
await audit(3, space, spaceRoute(['stjarn', 'ring']), spaceRoute(['ring', 'stjarn']));

// An idle character with a goal can still be on the wrong side of an exit.
// Put the book down between legs, then actually play from each new spawn.
async function finishAcrossReloads(number, createRobot, ...legs) {
    const { id } = ADVENTURES.find(a => a.number === number);
    const saver = createSave();
    let run = createRobot();
    for (const [i, play] of legs.entries()) {
        if (i) {
            const { sceneId, checkpoint } = run.G;
            saver.store('alva', 'Alva', run.G.serialize(), id);
            run = createRobot();
            run.G.restore(saver.load('alva', id).data);
            run.story.start?.();
            await run.settle(90);
            assert.equal(run.G.sceneId, sceneId, id + ' resumed on the wrong page at ' + checkpoint);
        }
        await play(run);
    }
    assert.ok(run.has('ended'), id + ' must finish after repeated reloads');
    console.log(id, 'finished across', legs.length - 1, 'reloads');
}

await finishAcrossReloads(1, coast, sea.chapter1, sea.chapter2, sea.chapter3);
await finishAcrossReloads(2, forest,
    async r => { await woods.begin(r); await woods.digAndCocoa(r); },
    woods.bridgeAndForest, woods.climbTree, woods.backToStrand, woods.eastBank, woods.mountain, woods.peak);
await finishAcrossReloads(3, space,
    async r => { await sky.begin(r); await sky.breakfast(r); },
    async r => { await sky.moon(r); await sky.travel(r, 'stjarn', 3.6); },
    async r => { await sky.constellations(r); await sky.travel(r, 'ring', 3.4); },
    async r => { await sky.ring(r); await sky.travel(r, 'sudd', 2.4); },
    sky.white, sky.climax, sky.home);
