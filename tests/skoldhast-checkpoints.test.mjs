/** All three books share the save envelope. Each world owns its safe landing places. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODE_RESTORE } from '../skoldhast/src/save.mjs';

const stories = [
    ['src', [
        [[], 'start'], [CODE_RESTORE[1].flags, 'overlook'], [CODE_RESTORE[2].flags, 'viken'],
        [['ch2_end', 'p8_sea'], 'lineWindow'], [['p8_sea', 'ended'], 'beachEnd']
    ]],
    ['adventures/adventure-2', [
        [[], 'start'], [['visited_skog'], 'skog'], [['visited_kristall'], 'kristall'],
        [['visited_kristall', 'visited_topp'], 'topp'], [['visited_topp', 'cloud_met'], 'nest']
    ]],
    ['adventures/adventure-3', [
        [[], 'start'], [['visited_stjarn'], 'dock'], [['visited_ring'], 'icedock'],
        [['rocket_gone'], 'whiteEdge'], [['bridge_crossed', 'self_drawn'], 'crumbs'],
        [['ride'], 'tailTip'], [['ride', 'ride_done'], 'cometHead'],
        [['ride_done', 'caught', 'b:landed'], 'westRim'], [['moon_whole', 'ended'], 'home']
    ]]
];
for (const [dir, examples] of stories) {
    const { createGame } = await import('../skoldhast/' + dir + '/game.mjs');
    const { CHECKPOINTS } = await import('../skoldhast/' + dir + '/content/world.mjs');
    test(dir + ' restores every authored checkpoint after a round trip', () => {
        for (const [checkpoint, cp] of Object.entries(CHECKPOINTS)) {
            const original = createGame();
            original.restore({ flags: cp.when ? [cp.when] : [], checkpoint });
            const resumed = createGame();
            resumed.restore(JSON.parse(JSON.stringify(original.serialize())));
            assert.equal(resumed.checkpoint, checkpoint);
            assert.equal(resumed.sceneId, cp.scene);
            for (let i = 0; i < 10; i++) resumed.step({});
            assert.ok(Number.isFinite(resumed.player.x) && Number.isFinite(resumed.player.y), checkpoint);
        }
    });
    test(dir + ' recovers unknown bookmarks at an earned milestone without changing progress', () => {
        for (const [flags, expected] of examples) {
            for (const checkpoint of ['retired', '__proto__', 'constructor', 'toString']) {
                const game = createGame();
                game.restore({ flags, checkpoint });
                assert.equal(game.checkpoint, expected);
                assert.equal(game.sceneId, CHECKPOINTS[expected].scene);
                assert.ok(flags.every(f => game.flags.has(f)));
                assert.equal(game.flags.has('ended'), flags.includes('ended'));
                game.setCheckpoint(checkpoint);
                assert.equal(game.serialize().checkpoint, expected);
            }
        }
    });
}
