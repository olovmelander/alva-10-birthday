import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame as coast } from '../skoldhast/src/game.mjs';
import { createGame as forest } from '../skoldhast/adventures/adventure-2/game.mjs';
import { createGame as space } from '../skoldhast/adventures/adventure-3/game.mjs';
import { puzzleFeedback as forestFeedback, stepPuzzles as forestStep } from '../skoldhast/adventures/adventure-2/puzzles.mjs';
import { puzzleFeedback as spaceFeedback } from '../skoldhast/adventures/adventure-3/puzzles.mjs';
import { HINTS as forestHints } from '../skoldhast/adventures/adventure-2/content/sv.mjs';
import { createRobot as forestPlayer } from './skoldhast-a2-robot.mjs';
import { createRobot as spacePlayer } from './skoldhast-a3-robot.mjs';
import { heightOn, HL, STEP } from '../skoldhast/src/sim.mjs';

const step = (G, ticks, input = {}) => { for (let i = 0; i < ticks; i++) G.step(input); };
const front = (G, scene, object, facing) => {
    const d = G.scenes[scene][object], x = d.x0 - facing * 0.62 * HL;
    G.goto(scene, { x, y: d.path ? heightOn(d.path, x) ?? heightOn(d.path, d.x0) : d.y, facing });
    step(G, 100);
};
const hold = { actHeld: true }, press = { ...hold, act: true };
for (const [factory, scene, object, facing, count, goal] of [
    [coast, 'land', 'rail', 1, 4, 'p2_stone'],
    [forest, 'strand', 'ball', -1, 3, 'p5_washed'],
    [forest, 'kristall', 'glitterBall', 1, 3, 'k3_ball'],
    [space, 'ring', 'ice', 1, 19, 'ice_melted']
]) {
    test(object + ' can be tapped once or pushed to the finish with one hold', () => {
        const G = factory();
        front(G, scene, object, facing);
        let pushes = 0, talks = 0;
        G.on('push', () => pushes++);
        G.on('talk', () => talks++);
        assert.ok(G.context?.repeatPush);
        G.step(press);
        step(G, 40, hold);
        step(G, 100);
        assert.equal(pushes, 1, 'release before the first repeat');
        G.step(press);
        step(G, 1200, hold);
        assert.equal(pushes, count);
        assert.ok(G.flags.has(goal));
        assert.equal(talks, 0);
        assert.ok(!G.player.pushHold);
    });
}

test('turning, jumping, hiding and story locks cancel a hold until the next press', () => {
    for (const stop of [{ x: -1 }, { hop: true }, { hide: true }, { lock: true }]) {
        const G = space();
        front(G, 'ring', 'ice', 1);
        G.step(press);
        const first = G.puz.ice;
        if (stop.lock) G.inputLock = 0.1;
        G.step({ ...hold, ...stop });
        step(G, 100, hold);
        assert.equal(G.puz.ice, first);
        assert.ok(!G.player.pushHold);
    }
    const G = space();
    front(G, 'ring', 'ice', -1);
    let balks = 0;
    G.on('iceWrong', () => balks++);
    G.step(press);
    step(G, 100, hold);
    assert.equal(balks, 1, 'the wrong side gives just one reminder');
    assert.equal(G.puz.ice, null);
});

test('the eighth hoofbeat and second crystal strike still count across saves', () => {
    const G = forest();
    G.goto('strand', { x: 16 * HL, y: -HL });
    const beat = [{ type: 'hoof', speed: 1300 }];
    G.player.surface = { id: 'log' };
    G.areas.add('grove');
    for (let i = 0; i < 7; i++) forestStep(G, beat, STEP);
    assert.equal(forestFeedback(G)?.value, 7);
    const save = G.serialize();
    const B = forest();
    B.restore(save);
    B.player.surface = { id: 'log' };
    forestStep(B, beat, STEP);
    assert.ok(B.flags.has('p1_fallen'));
    B.goto('kristall', { x: 10.5 * HL, y: -0.5 * HL });
    B.player.surface = { crystal: 'k1_c' };
    forestStep(B, beat, STEP);
    const half = B.serialize();
    forestStep(B, beat, STEP);
    assert.equal(half.puz.crystal.k1_c, 1, 'the snapshot does not change while playing');
    const C = forest();
    C.restore(half);
    C.goto('kristall', { x: 10.5 * HL, y: -0.5 * HL });
    C.areas.add('k-plates');
    assert.equal(forestFeedback(C)?.value, 0.5);
    C.player.surface = { crystal: 'k1_c' };
    forestStep(C, beat, STEP);
    assert.ok(C.flags.has('k1_c'));
    assert.equal(forestFeedback(C)?.value, 1);
    C.restore({ flags: [], puz: {} });
    assert.equal(C.puz.drum, 0);
    assert.deepEqual(C.puz.crystal, {});
});

test('the belt restores only a playable sequence, or the full solved constellation', () => {
    const G = space();
    for (const [belt, expected] of [
        [['b1', 'b2'], []], [['b2', 'b2'], ['b2']], [['b2', 'b1', 'oops'], ['b2', 'b1']],
        [['b2', 'b1'], ['b2', 'b1']]
    ]) {
        G.restore({ flags: [], checkpoint: 'belt', puz: { belt } });
        assert.deepEqual(G.puz.belt, expected);
        G.areas.add('belt');
        assert.equal(spaceFeedback(G)?.value || 0, expected.length);
    }
    G.restore({ flags: ['belt_lit'], checkpoint: 'belt', puz: {} });
    assert.deepEqual(G.puz.belt, ['b2', 'b1', 'b3']);
    assert.equal(spaceFeedback(G), null);
});

test('the cave plate, freed egg, and return to the nest each get their own guidance', () => {
    const { G, story } = forestPlayer();
    const plate = G.scenes.kristall.plates[0];
    G.goto('kristall', { x: plate.x, y: plate.y });
    G.flags.add('b:glitter');
    G.flags.add('k3_ball');
    step(G, 1);
    assert.equal(story.activePuzzle(), 'k3');
    G.puz.plate = 0.5;
    assert.equal(forestFeedback(G)?.value, 0.5);
    G.flags.add('k3_open');
    assert.equal(forestFeedback(G), null);
    assert.equal(story.hint().text, forestHints.pickup[0]);
    G.flags.add('egg_e8');
    assert.notEqual(story.activePuzzle(), 'k3');
    for (let i = 1; i <= 10; i++) G.flags.add('egg_e' + i);
    G.flags.add('cloud_met');
    assert.equal(story.hint().puzzle, 'nest');
    G.flags.add('ended');
    assert.equal(story.hint().text, null);
});

test('a loose light on another platform cannot take over a local hint', () => {
    const { G, story } = spacePlayer();
    G.goto('stjarn', 'beltRock');
    G.flags.add('breakfast');
    G.flags.add('belt_lit');
    G.areas.add('belt');
    assert.equal(story.hint().puzzle, 'pickup');
    G.areas.clear(); G.areas.add('bear');
    assert.equal(story.hint().puzzle, 's3');
});

test('after the rocket leaves, hints follow each reveal and run-up even outside its trigger', () => {
    const { G, story } = spacePlayer();
    G.goto('sudd', { x: 0, y: 0 });
    G.flags.add('breakfast'); G.flags.add('rocket_gone');
    const check = (id, flag) => {
        if (flag) G.flags.add(flag);
        const peek = story.hint({ peek: true });
        assert.equal(peek.puzzle, id, flag);
        assert.ok(peek.text);
        assert.deepEqual(story.hint({ peek: true }), peek);
    };
    check('v1');
    check('v2', 'dent4');
    for (const group of G.sceneDef.fogGroups) {
        G.puz.fogStill = 1;
        assert.equal(spaceFeedback(G).total, group.seconds);
        check('v1', group.flag);
        check(group.n < 3 ? 'v2' : 'v1', group.id);
    }
    check('v3', 'bridge_refused');
    check('v4', 'bridge_crossed');
    check('v5', 'outline_gone');
    G.goto('vinter', { x: 0, y: 0 });
    check('g1', 'ride');
    check('f1', 'ride_done');
    G.goto('mane', { x: 0, y: 0 });
    check('f2', 'caught');
    check('home', 'moon_whole');
    G.flags.add('ended');
    assert.equal(story.hint().text, null);
});

test('both weather crossings show the real window from the start of the run-up', () => {
    const { G, story } = spacePlayer();
    G.goto('ring', { x: 71.6 * HL, y: -0.02 * HL });
    G.flags.add('breakfast');
    G.areas.add('cometLane');
    G.player.surface = G.sceneDef.surfaces.find(s => s.id === 'rest');
    G.time = 4;
    assert.equal(story.activePuzzle(), 'r4');
    const comet = G.sceneDef.comet;
    const approach = spaceFeedback(G);
    assert.equal(approach.phase, 'wait');
    assert.equal(approach.total, comet.period - comet.rest);
    assert.equal(approach.value, comet.period - G.time % comet.period);
    G.flags.add('comet_rest'); G.flags.add('light_l8');
    assert.equal(story.activePuzzle(), 'r5');
    const s = G.sceneDef.showers.find(s => s.id === 'gravelGap');
    G.time = s.period - s.phase + 0.1;
    const rain = spaceFeedback(G);
    assert.ok(Math.abs(rain.value - s.shower + 0.1) < 1e-6);
    G.time += s.shower;
    const clear = spaceFeedback(G);
    assert.equal(rain.phase, 'wait');
    assert.equal(clear.phase, 'open');
    assert.notEqual(clear.label, rain.label);
    assert.equal(clear.total, s.period - s.shower);
    G.flags.add('gap_drawn');
    assert.equal(spaceFeedback(G), null);

    const B = forest();
    B.goto('topp', { x: 21 * HL, y: -3 * HL });
    B.areas.add('t-chasm');
    const l = B.sceneDef.lightning;
    B.time = l.period - l.phase;
    assert.equal(forestFeedback(B).phase, 'open');
    assert.equal(forestFeedback(B).total, l.on);
    B.time += l.on + 0.1;
    const wait = forestFeedback(B);
    assert.equal(wait.phase, 'wait');
    assert.equal(wait.total, l.period - l.on);
    assert.ok(Math.abs(wait.value - wait.total + 0.1) < 1e-6);
    B.time += 0.2;
    assert.ok(forestFeedback(B).value < wait.value);
    B.flags.add('t2_bridge');
    assert.equal(forestFeedback(B), null);
});

// Each row is a point at which a child can ask for help. Check the first
// nudge through the explicit third line, including repeated notebook peeks.
function checkHelp(make, cases) {
    for (const [id, scene, area, ...flags] of cases) {
        const { G, story } = make();
        G.goto(scene, { x: 0, y: 0 });
        G.areas.add(area);
        for (const f of flags) G.flags.add(f);
        assert.equal(story.activePuzzle(), id, area);
        const lines = [];
        for (let level = 0; level < 3; level++) {
            const peek = story.hint({ peek: true });
            assert.equal(peek.level, level, id);
            assert.ok(peek.text?.trim(), id);
            assert.equal(peek.puzzle, id === 'bridge' ? 'v1' : id);
            assert.deepEqual(story.hint(), peek);
            lines.push(peek.text);
        }
        assert.equal(new Set(lines).size, 3, id);
        assert.equal(story.hint().text, lines.at(-1), id);
    }
}

test('every local forest puzzle has a usable three-step hint sequence', () => {
    checkHelp(forestPlayer, [
        ['dig', 'strand', 'dig'], ['p1', 'strand', 'grove', 'b:grove'],
        ['p2', 'strand', 'klyft', 'b:klyft'], ['p5', 'strand', 'beetle', 'b:beetle'],
        ['coin', 'strand', 'river', 'b:magpie'], ['trade', 'strand', 'magnest', 'b:magpie', 'coin_got'],
        ['p3', 'strand', 'fors', 'b:fors'], ['cave', 'strand', 'cave', 'cave_reached'],
        ['mush', 'skog', 'arrive', 'b:skogArrive'], ['p4', 'skog', 'seeds', 'b:seeds'],
        ['p7', 'skog', 'hill', 'b:leapSeen'], ['vine', 'skog', 'ledge', 'egg_e10'], ['tree', 'skog', 'tree'],
        ['k1', 'kristall', 'k-plates', 'b:plates'], ['k2', 'kristall', 'k-lake', 'b:lake'],
        ['k3', 'kristall', 'k-gate', 'b:glitter'], ['spring', 'kristall', 'k-spring', 'k3_open'],
        ['t1', 'topp', 't-wind'], ['t2', 'topp', 't-chasm', 'b:blixtbro'],
        ['t3', 'topp', 't-gap', 't2_bridge', 'b:medvind'],
        ['t3', 'topp', 't-climb', 't2_bridge', 'b:medvind'],
        ['summit', 'topp', 't-climb', 't2_bridge', 'gap_crossed']
    ]);
});

test('every local space puzzle has a usable three-step hint sequence', () => {
    checkHelp(spacePlayer, [
        ['m1', 'mane', 'crater'], ['m2', 'mane', 'deep'], ['m3', 'mane', 'night'],
        ['m4', 'mane', 'edge'], ['m5', 'mane', 'view'], ['fin', 'mane', 'landing', 'm5_view'],
        ['s1', 'stjarn', 'dock'], ['s2', 'stjarn', 'belt'], ['s3', 'stjarn', 'bear'], ['s4', 'stjarn', 'pip'],
        ['r1', 'ring', 'gravel'], ['r2', 'ring', 'sling'], ['r3', 'ring', 'shade'],
        ['r4', 'ring', 'cometLane'], ['r5', 'ring', 'gap'], ['v1', 'sudd', 'marks'], ['v2', 'sudd', 'fog'],
        ['bridge', 'sudd', 'lastBridge'], ['v3', 'sudd', 'lastBridge', 'bridge_refused'],
        ['v4', 'sudd', 'crumbs', 'bridge_crossed'], ['v5', 'sudd', 'crumbs', 'climax', 'outline_gone'],
        ['g1', 'vinter', 'tail', 'ride'], ['f1', 'vinter', 'cometHead', 'ride_done'],
        ['f2', 'mane', 'landing', 'caught', 'm5_view', 'fin_drawn'],
        ['home', 'mane', 'crater', 'caught', 'm5_view', 'fin_drawn', 'moon_whole']
    ].map(row => row[0] === 'm1' ? row : [...row, 'breakfast']));
});

test('misplaced objects in old saves return to a reachable position and can still be pushed', () => {
    for (const [create, scene, object, key, facing, goal] of [
        [forest, 'strand', 'ball', 'ball', -1, 'p5_washed'],
        [forest, 'kristall', 'glitterBall', 'glitter', 1, 'k3_ball'],
        [space, 'mane', 'box', 'box', -1, 'box_pushed'],
        [space, 'ring', 'ice', 'ice', 1, 'ice_melted']
    ]) {
        const G = create();
        for (const x of [-10000 * HL, 10000 * HL]) {
            G.restore({ flags: [], puz: { [key]: x } });
            assert.equal(G.puz[key], null, key);
            assert.ok(!G.has(goal), key + ' cannot be solved by an invalid position');
        }
        front(G, scene, object, facing);
        G.step(press);
        assert.ok(G.puz[key] !== null, key + ' has moved');
        const afterOne = create();
        afterOne.restore(G.serialize());
        assert.equal(afterOne.puz[key], G.puz[key], key + ' keeps the first push');
        step(G, 1200, hold);
        assert.ok(G.has(goal), key);
    }
});

test('a damaged bridge refusal count cannot make the final crossing impossible', () => {
    for (const n of [-1e20, 0.1, '1', 1]) {
        const G = space();
        G.restore({ flags: [], puz: { bridgeRubs: n } });
        assert.equal(G.puz.bridgeRubs, n === 1 ? 1 : 0);
    }
});

test('the comet remembers passed remarks on a rounded save and rejects impossible distances', () => {
    const G = space(), { length, marks } = G.scenes.vinter.ride;
    for (const distance of [0, marks[1].at, length, length * 2, -HL]) {
        G.puz.ride = distance;
        const Q = space();
        Q.restore(G.serialize());
        const valid = distance >= 0 && distance <= length;
        assert.equal(Q.puz.ride, valid ? distance : 0);
        assert.equal(Q.puz.rideMarks, valid ? marks.filter(m => m.at <= distance).length : 0);
    }
});
