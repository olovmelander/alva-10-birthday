import test from 'node:test';
import assert from 'node:assert/strict';
import { HL } from '../skoldhast/src/sim.mjs';
import { clearControls, coastPixels, followX, phoneFollow, wideZoom } from '../skoldhast/src/camera.mjs';

test('portrait framing fades out before tablet sizes and leaves authored shots alone', () => {
    for (const [w, h] of [[320, 568], [360, 640], [390, 844], [430, 932]]) {
        assert.equal(phoneFollow(w, h, {}), 1);
        assert.equal(phoneFollow(h, w, {}), 0);
        for (const key of ['camHint', 'camLook', 'busy', 'hideHero', 'vista']) {
            assert.equal(phoneFollow(w, h, { [key]: true }), 0, key);
        }
    }
    assert.equal(phoneFollow(520, 800, {}), .5);
    assert.equal(phoneFollow(768, 1024, {}), 0);
    assert.equal(phoneFollow(390, 400, {}), 0);
});

test('the first adventure has room for an approach and a steady reduced motion scale', () => {
    for (const w of [320, 360, 375, 390, 412, 430]) {
        const rest = coastPixels(w, 0, false), run = coastPixels(w, 1, false);
        assert.ok(w / rest >= 4.2 && rest >= 76);
        assert.ok(w / run >= 5.8 && run >= 55);
        const steady = coastPixels(w, 0, true);
        assert.ok(run < steady && steady < rest);
        assert.equal(coastPixels(w, 1, true), steady);
    }
});

test('forest and space widen only narrow views and keep wider climbs and jumps', () => {
    const normal = 844 / (14 * HL);
    const widened = wideZoom(390, 844, normal, 1);
    assert.ok(390 / (widened * HL) >= 7 && widened * HL > 54);
    assert.equal(wideZoom(390, 844, normal, 0), normal);
    for (const zoom of [normal * .86, normal * .82, 568 / (14 * HL)]) {
        assert.equal(wideZoom(390, 844, zoom, 1), zoom);
    }
    assert.ok(wideZoom(320, 920, 920 / (14 * HL), 1) >= 920 / (15.5 * HL));
});

test('at either page edge the camera stops with its target even if the player keeps going', () => {
    for (const sign of [-1, 1]) {
        const cam = { x: 0, lastHeroX: 0 };
        cam.x = followX(cam, 10 * sign, 4 * sign, .1, 1);
        assert.equal(cam.x, 4 * sign);
        cam.x = followX(cam, 20 * sign, 4 * sign, .1, 1);
        assert.equal(cam.x, 4 * sign);
        assert.equal(followX(cam, 10 * sign, -6 * sign, .1, 1), -6 * sign);
        assert.equal(followX(cam, 0, -6 * sign, .1, 0), 3 * sign);
    }
});

test('a short screen can use some of the painted ground under the page for touch controls', () => {
    const height = 568, zoom = 55 / HL;
    const y = clearControls(-.17 * height / zoom, 0, zoom, height, 1);
    assert.ok(height / 2 - y * zoom < height - 220);
    assert.equal(clearControls(0, 0, zoom, height, 1), 0);
    assert.equal(clearControls(0, 10 * HL, zoom, height, 1), 1.5 * HL);
});
