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

async function audit(number, createRobot, play) {
    const { id } = ADVENTURES.find(a => a.number === number);
    const run = createRobot(), { G } = run;
    const snapshots = new Set();
    function record(data) {
        if (data.flags.includes(number === 1 ? 'intro_done' : 'b:arrive')) snapshots.add(JSON.stringify(data));
    }
    G.on('checkpoint', () => record(G.serialize()));
    if (number === 1) G.on('scene', () => { if (!G.vista) record(G.serialize()); });
    await play(run);
    assert.ok(G.has('ended'), id + ' reached the ending');
    record(G.serialize()); // Closing the page after the last conversation.
    for (const entry of run.saves || run.log.filter(e => e.kind === 'save')) record(entry.data);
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
            if (/^(egg_|light_|pencil_|mark_|p[1-8]_|ch[12]_end|ended)/.test(flag)) {
                assert.ok(world.has(flag), where + ' lost ' + flag);
            }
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
});
await audit(2, forest, woods.wholeAdventure);
await audit(3, space, async r => {
    await sky.begin(r);
    await sky.breakfast(r);
    await sky.moon(r);
    await sky.travel(r, 'stjarn', 3.6);
    await sky.constellations(r);
    await sky.travel(r, 'ring', 3.4);
    await sky.ring(r);
    await sky.travel(r, 'sudd', 2.4);
    await sky.white(r);
    await sky.climax(r);
    await sky.home(r);
});
