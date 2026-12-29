/** All three books share the save envelope. Each world owns its safe landing places. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODE_RESTORE, createSave } from '../skoldhast/src/save.mjs';

const stories = [
    ['src', [
        [[], 'start'], [CODE_RESTORE[1].flags, 'overlook'], [CODE_RESTORE[2].flags, 'viken'],
        [['ch2_end', 'p8_sea'], 'lineWindow'], [['p8_sea', 'ended'], 'beachEnd']
    ]],
    ['adventures/adventure-2', [
        [[], 'start'], [['visited_skog'], 'skog'], [['visited_kristall'], 'kristall'],
        [['visited_kristall', 'visited_topp'], 'topp'], [['visited_topp', 'cloud_met'], 'nest'],
        [['visited_skog', 'coin_given'], 'east'], [['visited_skog', 'egg_e10'], 'ledge'],
        [['visited_skog', 'coin_given', 'b:tradeThanks', 'egg_e2'], 'start']
    ]],
    ['adventures/adventure-3', [
        [[], 'start'], [['visited_stjarn'], 'dock'], [['visited_ring'], 'icedock'],
        [['visited_ring', 'visited_stjarn', 'bear_nose'], 'bear'],
        [['visited_ring', 'visited_stjarn', 'pip_met'], 'pip'], [['visited_ring', 'comet_rest'], 'gap'],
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
            for (const checkpoint of [null, 'retired', '__proto__', 'constructor', 'toString']) {
                const game = createGame(), save = createSave();
                const id = dir === 'src' ? 'havet-mellan-sidorna' : dir.split('/').at(-1);
                save.store('alva', 'Alva', { flags, checkpoint }, id);
                game.restore(save.load('alva', id).data);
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

test('a stale but recognisable bookmark cannot leave the player on a planet without a rocket', async () => {
    const { createGame } = await import('../skoldhast/adventures/adventure-3/game.mjs');
    for (const [checkpoint, flags, expected] of [
        ['shade', [], 'whiteEdge'], ['belt', ['bridge_crossed'], 'crumbs'],
        ['night', ['ride'], 'tailTip'], ['lastBridge', ['ride', 'ride_done'], 'cometHead'],
        ['cometHead', ['ride', 'ride_done', 'caught', 'b:landed'], 'westRim'],
        ['icedock', ['moon_whole'], 'home'], ['westRim', ['ride_done', 'caught'], 'westRim'],
        ['tailMid', ['ride'], 'tailMid'], ['fog', [], 'fog'], ['belt', ['ended'], 'belt']
    ]) {
        const G = createGame();
        G.restore({ flags: ['rocket_gone', ...flags], checkpoint });
        assert.equal(G.checkpoint, expected, checkpoint);
        assert.ok(flags.every(flag => G.has(flag)));
    }
});
