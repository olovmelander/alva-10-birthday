/*
 * Sköldhästen – the DOM interface: title, dialogue, choices, toasts, captions,
 * the journal (Forskningsdagbok), pause and settings, chapter reports, and the
 * drawing overlay for Alva's pencil. All text is Swedish (content/sv.mjs).
 *
 * The menus are a hand-made research notebook (skoldhast.css): paper, pencil
 * frames and colored-pencil fills, tape, a stamp and drawn icons (all drawn in
 * code by scripts/skoldhast-art/ui.mjs), plus a few of the game's own drawings
 * (Klo, her pencils, the eraser) cut from atlases the game has already loaded.
 *
 * The UI never changes the game directly; it returns promises and calls the
 * handlers main.mjs gives it.
 */
import { UI, CONTEXT_LABELS, ADVENTURE_UI, NAMES, JOURNAL, HINTS, HER_TEXT, WORD_CODES, FAMILY, MENU, MAP, DRAWING, THREAD, KLO_COMPANION } from './content/sv.mjs';
import { codeToChapter } from './save.mjs';
import { describeThread } from './story-thread.mjs';

import { createMapBook, createMapThumb } from './mapbook.mjs';
import { createDrawing } from './drawing.mjs';

const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
};

// the handwriting (@font-face in skoldhast.css): ask for it at once, so the title rarely has to swap fonts
const wantFont = () => { try { document.fonts?.load('20px "Patrick Hand"').catch(() => {}); } catch { /* no font loading API */ } };
wantFont();

/** A drawn icon from ui-icons.webp (names as in scripts/skoldhast-art/ui.mjs). */
const icon = (name, cls = '') => {
    const i = el('span', `sk-ic sk-ic-${name}${cls ? ' ' + cls : ''}`);
    i.setAttribute('aria-hidden', 'true');
    return i;
};

// Small spot illustrations use the journal's own drawings where possible.
// The remaining silhouettes need to read at thumb size, even without colour.
const stairs = `<path d="M4 28h9v-7h9v-8h11v18H5Z" fill="#e1ae6d"/>
    <path d="M6 17 20 4M8 5l12-1v10" stroke="#286585" stroke-width="3"/>`;
const glyphs = {
    climb: stairs,
    descend: `<path d="M34 28h-9v-7h-9v-8H5v18h29Z" fill="#e1ae6d"/>
        <path d="m18 4 14 13M21 16l11 1V6" stroke="#286585" stroke-width="3"/>`,
    pull: `<path d="M32 6C18 8 20 17 12 16Q3 14 5 23c2 8 12 6 13-1s-1-8 13-12" fill="none" stroke-width="6"/>
        <path d="M32 6C18 8 20 17 12 16Q3 14 5 23c2 8 12 6 13-1s-1-8 13-12" stroke="#e3ac56" stroke-width="3"/>
        <path d="m6 11-2-3m7 1-1-5m13 19 5 3" stroke="#9e6124"/>`,
    dig: `<path d="m12 21 14-14 3 2-13 15Z" fill="#cd8246"/>
        <path d="M22 6q6-9 13 1l-5 6Z" fill="#d38844"/>
        <path d="M13 14Q3 20 4 31q9 2 17-8Z" fill="#8fbfe0"/><path d="M8 27l8-8M24 6l6 4" stroke="#fdfcf0"/>`,
    coin: `<ellipse cx="18" cy="18" rx="13" ry="14" fill="#eba23e"/>
        <ellipse cx="20" cy="17" rx="12" ry="14" fill="#ffda59"/>
        <path d="M23 7q-9-2-11 8" stroke="#fff9cd" stroke-width="3"/>
        <path d="m21 10 2 5 5 1-4 4 1 5-5-3-5 2 1-5-3-4 5-1Z" fill="#ed9842" stroke="#ac6125" stroke-width="1.3"/>`,
    replay: `<path d="M6 17A13 13 0 1 1 10 27" stroke-width="3"/>
        <path d="M2 12 6 21 14 14Z" fill="#88b9d1"/>
        <path d="m20 8 3 6 6 1-5 5 1 6-6-3-6 3 2-7-5-4 7-1Z" fill="#ffda66"/>`,
    rocket: `<path d="m11 18-7 3 9-11 7 1 7 7-1 7-10 7 1-8" fill="#e78144"/>
        <path d="M10 19Q20 2 34 3q-2 15-17 22Z" fill="#fffcf4"/>
        <circle cx="23" cy="13" r="4" fill="#75b9de"/>
        <path d="M7 25 3 30m9-3-4 6" stroke="#d56d23" stroke-width="3"/>`,
    leap: `<path d="M4 20 18 4l16 13-9 1 1 12-13 1-1-12Z" fill="#6ba6da"/>
        <path d="m8 17 10-10 5 4M15 22l1 6" stroke="#edf9ff" stroke-width="2.3"/>
        <path d="M7 25 6 30m24-8 2 5M3 11l3 2m25-6-2 3" stroke="#3572a8"/>
        <path d="m18 27 4-5m-2 7 4-5M9 16l9-12 15 13" opacity=".5" stroke-width="1"/>`,
    talk: `<path d="M12 25C0 22 1 8 13 5 27 1 36 8 34 17q-2 10-15 9l-10 6Z" fill="#fffdf3"/>
        <path d="M8 19q4 5 12 4 9 0 11-6" stroke="#edb85a" stroke-width="2.7"/>
        <g fill="#413830" stroke="none"><circle cx="12" cy="15" r="2.2"/><circle cx="19" cy="14" r="2.1"/><circle cx="26" cy="14" r="2.3"/></g>`,
    push: `<path d="M14 30q-5-3-7-10c-1-5 2-6 4-3l3 3-2-12c0-4 4-4 5 0l1 7-1-10c0-4 5-4 5 0l1 10V7c1-3 5-3 5 1v9l2-6c2-2 5 0 4 3l-2 10-5 6Z" fill="#ffbf78"/>
        <path d="m15 26 9 1m-6-4 10 2M8 9 4 6m3 7-5-1m2 12-2 2" stroke="#bd5d2f" stroke-width="1.7"/>`,
    adjust: `<path d="m5 9 28-1M4 18l29-1M5 26l27 1"/>
        <circle cx="14" cy="9" r="4" fill="#86bbdb"/><circle cx="25" cy="17" r="4" fill="#f3a96f"/><circle cx="11" cy="26" r="4" fill="#9fc875"/>`,
    ticket: `<path d="M3 12 30 4l2 7q-6 2 1 6l2 6-26 8-2-7q5-4-2-6Z" fill="#f3d996"/>
        <path d="m23 8 5 16" stroke-dasharray="2 3"/><path d="m11 15 8-2m-7 7 6-2" stroke="#97512a"/>`
};
function glyph(name) {
    if (!Object.hasOwn(glyphs, name)) return icon(name);
    const node = el('span', 'sk-ic sk-glyph');
    node.setAttribute('aria-hidden', 'true');
    node.innerHTML = `<svg viewBox="0 0 38 35" fill="none" stroke="#403932" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" focusable="false">${glyphs[name].replace(/>\s+</g, '><')}</svg>`;
    return node;
}

const actionArt = [
    [CONTEXT_LABELS.talk, 'talk'], [CONTEXT_LABELS.push, 'push'], [CONTEXT_LABELS.read, 'note'],
    [CONTEXT_LABELS.color, 'pencil'], [CONTEXT_LABELS.kelpPull, 'kelp'], [CONTEXT_LABELS.kelpRelease, 'kelp'],
    [CONTEXT_LABELS.dropIn, 'wave'], [CONTEXT_LABELS.swimIn, 'wave'], [CONTEXT_LABELS.shake, 'wave'],
    [CONTEXT_LABELS.pull, 'pull'], [CONTEXT_LABELS.taste, 'kelp'],
    [CONTEXT_LABELS.up, 'climb'], [CONTEXT_LABELS.down, 'descend']
];

// Changing a nearby action must keep the actual button (and pointer capture).
function controlFace(button, name, label) {
    if (button.dataset.art === name && button.lastChild?.textContent === label) return;
    button.dataset.art = name;
    button.classList.toggle('long', label.length > 7);
    button.replaceChildren(glyph(name), el('span', 'sk-action-label', label));
}

/** A doodle in the margin (the third row of ui-icons.webp), placed by its class in skoldhast.css. */
const doodle = (name, cls) => icon(name, 'sk-doodle ' + cls);

// the journal's tabs: one icon for each page
const TAB_ICONS = ['shell', 'pencil', 'bulb', 'watch', 'lens', 'report', 'note'];

// Mira's purple pencil (Äventyr 2's table draws the same one)
const MIRA_PENCIL = '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M8 40 L44 8 L52 14 L16 46 Z" fill="#a98ad0" stroke="#5e4a7d" stroke-width="2"/>'
    + '<path d="M8 40 L4 47 L16 46 Z" fill="#f3e3c4" stroke="#5e4a7d" stroke-width="1.5"/><path d="M4 47 L7 43" stroke="#3b3530" stroke-width="2"/></svg>';

export function createUI(host, { assetBase, handlers, voice = null, actionIcons = [] }) {
    const controlArt = new Map([...actionArt, ...actionIcons]);
    const root = el('div', 'sk-ui');
    host.appendChild(root);
    wantFont();
    // iOS Safari shows :active (the buttons' press) only under a touchstart listener
    root.addEventListener('touchstart', () => {}, { passive: true });
    // Capturing runs before a button replaces its sheet; keyboard clicks and
    // touch therefore get the same quiet notebook feedback. Page turns have
    // their own sound below, including the arrow-key shortcut.
    root.addEventListener('click', e => {
        const b = e.target.closest?.('button');
        if (!b || b.disabled || b.closest('.sk-controls, .sk-dialogue, .sk-draw, .sk-mapbook') || b.matches('.sk-j-tab, .sk-j-arrow, .sk-journal-btn')) return;
        handlers.onMenuSound?.('ui');
    }, true);
    root.addEventListener('change', e => { if (e.target.matches?.('.sk-settings input')) handlers.onMenuSound?.('ui'); });
    // absolute, because a url() inside a CSS variable resolves against the stylesheet, not the page
    const asset = (file) => new URL(`${assetBase}assets/${file}`, document.baseURI).href;
    const img = (name) => asset(`${name}.webp`);
    for (const [v, name] of [
        ['paper', 'ui-paper'], ['frame', 'ui-frame'], ['frame-sm', 'ui-frame-sm'], ['hatch', 'ui-hatch'], ['tape', 'ui-tape'],
        ['grunge', 'ui-grunge'], ['icons', 'ui-icons'], ['ring', 'ui-btn'], ['knob', 'ui-stick-knob'],
        ['desk', 'desk-wood'], ['line', 'stroke-graphite'], ['crease', 'stroke-crease']
    ]) root.style.setProperty(`--sk-${v}`, `url("${img(name)}")`);

    // A few of the game's own drawings (Klo, her pencils) as decorations, cut from the atlases the
    // game has already downloaded: frame rectangles from the atlas JSON, so a rebuilt atlas still fits.
    const atlases = new Map();
    const atlas = (name) => {
        if (!atlases.has(name)) atlases.set(name, fetch(asset(`${name}.json`)).then((r) => (r.ok ? r.json() : null)).then(async j => {
            if (!j) return null;
            const picture = new Image(); picture.src = asset(j.meta.image);
            await picture.decode();
            return j;
        }).catch(() => null));
        return atlases.get(name);
    };
    function art(atlasName, frame, cls = '') {
        const d = el('span', `sk-art sk-art-${frame}${cls ? ' ' + cls : ''}`);
        d.setAttribute('aria-hidden', 'true');
        atlas(atlasName).then((j) => {
            const f = j?.frames?.[frame];
            if (!f || f.rotated) { d.remove(); return; }
            const { x, y, w, h } = f.frame, IW = j.meta.size.w, IH = j.meta.size.h;
            d.style.aspectRatio = `${w} / ${h}`;
            d.style.backgroundImage = `url("${asset(j.meta.image)}")`;
            d.style.backgroundSize = `${(IW / w) * 100}% ${(IH / h) * 100}%`;
            d.style.backgroundPosition = `${IW > w ? (x / (IW - w)) * 100 : 0}% ${IH > h ? (y / (IH - h)) * 100 : 0}%`;
            d.classList.add('on');
        });
        return d;
    }
    const tape = (cls = '') => { const t = el('span', 'sk-tape' + (cls ? ' ' + cls : '')); t.setAttribute('aria-hidden', 'true'); return t; };
    const lessMotion = () => root.classList.contains('less-motion') || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Small portraits use the same atlas drawings as the characters on the page.
    // Keep them beside the existing name, with no new portrait asset to download.
    function portrait(who, pose) {
        // another adventure can draw its own characters' faces (null: no face)
        if (handlers.portrait) { const own = handlers.portrait(who, pose); if (own !== undefined) return own; }
        const face = el('span', 'sk-speaker-face face-' + who);
        face.setAttribute('aria-hidden', 'true');
        if (who === 'horse') face.append(art('hero', 'hero-head'), art('hero', 'hero-eye-open'), art('hero', 'hero-forelock'));
        else if (who === 'klo') face.append(art('npcs', pose === 'peek' ? 'klo-peek' : 'klo-idle-1'));
        else if (who === 'kv') face.append(art('npcs-bay', 'kv-part-head-normal'));
        else if (who === 'signe') face.append(art('npcs-land', 'turtle-signe'));
        // Alva and Mira are never drawn: each is her pencil, the same one that speaks on the table's page
        else if (who === 'alva') face.append(art('table', 'alva-pencil'));
        else if (who === 'mira') face.innerHTML = MIRA_PENCIL;
        else return null;
        return face;
    }
    atlas('hero'); atlas('npcs');
    // The name on a speaker's tab. Another adventure names its own characters (handlers.speakerName; undefined:
    // the shared names). Äventyr 3's were missing, so Stora björnen, Suddet, Kometen and Pip spoke under a face alone.
    function speakerName(who, text) {
        const own = handlers.speakerName?.(who, text);
        return own !== undefined ? own : (NAMES[who] || '');
    }

    // ---------------------------------------------------------------------------
    // HUD: journal and pause buttons, pencil counter, caption line
    // ---------------------------------------------------------------------------
    const hud = el('div', 'sk-hud');
    const journalBtn = el('button', 'sk-round sk-journal-btn');
    journalBtn.type = 'button';
    journalBtn.setAttribute('aria-label', UI.journal);
    journalBtn.innerHTML = `<img alt="" src="${img('ui-journal')}">`;
    const hintMark = el('span', 'sk-hint-mark');
    hintMark.style.backgroundImage = `url("${img('ui-hint-mark')}")`;
    journalBtn.appendChild(hintMark);
    const pauseBtn = el('button', 'sk-round sk-pause-btn');
    pauseBtn.type = 'button';
    pauseBtn.setAttribute('aria-label', UI.pause);
    pauseBtn.innerHTML = `<img alt="" src="${img('ui-pause')}">`;
    const pencilCount = el('div', 'sk-pencils');
    pencilCount.setAttribute('aria-live', 'polite');
    const caption = el('div', 'sk-caption');
    caption.setAttribute('aria-live', 'polite');
    hud.append(journalBtn, pencilCount, pauseBtn);
    root.append(hud, caption);
    journalBtn.addEventListener('click', () => { hintMark.classList.remove('on'); handlers.openJournal(); });
    pauseBtn.addEventListener('click', () => handlers.openPause());

    // ---------------------------------------------------------------------------
    // Controls: separate jump, shell and nearby-object buttons.
    // ---------------------------------------------------------------------------
    const controls = el('div', 'sk-controls');
    const stickZone = el('div', 'sk-stick-zone');
    const stickBase = el('div', 'sk-stick-base');
    const stickKnob = el('div', 'sk-stick-knob');
    stickBase.style.backgroundImage = `url("${img('ui-stick-base')}")`;
    stickKnob.style.backgroundImage = `url("${img('ui-stick-knob')}")`;
    stickBase.appendChild(stickKnob);
    stickZone.appendChild(stickBase);
    const btnWrap = el('div', 'sk-btns');
    const hopBtn = el('button', 'sk-btn sk-hop', UI.hop);
    hopBtn.type = 'button';
    hopBtn.setAttribute('aria-keyshortcuts', 'Space ArrowUp W');
    hopBtn.title = UI.jumpHelp;
    const actBtn = el('button', 'sk-btn sk-act', UI.interact);
    actBtn.type = 'button';
    actBtn.setAttribute('aria-keyshortcuts', 'E Enter');
    actBtn.title = UI.interactHelp;
    actBtn.disabled = true;
    const hideBtn = el('button', 'sk-btn sk-hide', UI.hide);
    hideBtn.type = 'button';
    hideBtn.setAttribute('aria-keyshortcuts', 'G ArrowDown S');
    hideBtn.title = UI.hideHelp;
    hideBtn.setAttribute('aria-pressed', 'false');
    controlFace(hopBtn, 'leap', UI.hop);
    controlFace(actBtn, 'star', UI.interact);
    controlFace(hideBtn, 'shell', UI.hide);
    btnWrap.append(hideBtn, actBtn, hopBtn);
    controls.append(stickZone, btnWrap);
    root.appendChild(controls);
    // Keyboard and gamepad play: the key and the action it does here, by the horse.
    // (Screen readers already have the action button's name and shortcuts.)
    const keyNote = el('div', 'sk-keynote');
    const TOP_BAR = '.sk-goal:not(.empty), .sk-hud:not(.off) .sk-round, .sk-hud:not(.off) .a2-eggs, .sk-hud:not(.off) .sk-pencils, .sk-klo-call:not([hidden])';
    let topBar = null; // the top bar's rects for the key prompt, measured at most four times a second
    const keyCap = el('span', 'sk-keycap');
    const keyLabel = el('span', 'sk-keynote-label');
    // "E Prata" shows who you would talk to: their small face, as in the speaking badge (6 November)
    const keyFace = el('span', 'sk-key-face');
    let keyWho = null;
    keyNote.setAttribute('aria-hidden', 'true');
    keyNote.append(keyCap, keyFace, keyLabel);
    root.appendChild(keyNote);

    // ---------------------------------------------------------------------------
    // Dialogue: a strip of paper with the speaker's name on a tab
    // ---------------------------------------------------------------------------
    const dlg = el('div', 'sk-dialogue');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-live', 'polite');
    const dlgName = el('div', 'sk-dlg-name');
    const dlgText = el('div', 'sk-dlg-text');
    const dlgNext = el('button', 'sk-dlg-next', '▸');
    dlgNext.type = 'button';
    dlgNext.setAttribute('aria-label', UI.tapToGo);
    dlg.append(dlgName, dlgText, dlgNext);
    root.appendChild(dlg);
    let dlgResolve = null;
    let dlgReadyAt = 0;
    let speaker = null;
    function advance() {
        if (!dlgResolve || performance.now() < dlgReadyAt) return;
        const r = dlgResolve; dlgResolve = null; r();
    }
    dlg.addEventListener('pointerup', (e) => { e.stopPropagation(); advance(); });
    dlgNext.addEventListener('click', (e) => { e.stopPropagation(); advance(); });

    async function say(lines, { onSpeaker } = {}) {
        voice?.prefetch(lines);
        // a thought or a hint still being said ends its sentence first (up to 6 s): the box then opens
        // with its own voice, rather than cutting the other off mid-sentence
        if (voice?.speaking === 'aside') await voice.asideEnd?.(6);
        for (const [who, text] of lines) {
            if (!text) continue;
            speaker = who;
            dlg.className = 'sk-dialogue on who-' + who;
            dlgName.textContent = who === 'note' || who === 'caption' ? '' : speakerName(who, text);
            const face = portrait(who);
            if (face) dlgName.prepend(face);
            dlgText.textContent = handlers.printLine?.(text) ?? text;
            onSpeaker?.(who);
            const voiced = !!voice?.play(who, text, 'say');
            handlers.onSay?.(who, text, voiced);
            dlgReadyAt = performance.now() + 350;
            await new Promise((r) => { dlgResolve = r; });
            voice?.stop('say'); // the reader moved on: so does the voice
        }
        speaker = null;
        onSpeaker?.(null);
        dlg.className = 'sk-dialogue';
    }

    // A quiet pencil speech mark connects the paper card to its actual speaker.
    // It follows the rendered head (including the opening's paper/camera transforms).
    const speaking = el('div', 'sk-speaking');
    speaking.setAttribute('aria-hidden', 'true');
    speaking.innerHTML = '<svg viewBox="0 0 36 30" fill="none"><path class="sk-speaking-paper" d="M6 3 Q17 1 28 3 Q33 4 33 10 L32 17 Q31 21 24 21 L17 28 L17 22 Q3 24 3 16 L2 9 Q2 4 6 3Z"/><path class="sk-speaking-pencil" d="M6 3 Q17 1 28 3 Q33 4 33 10 L32 17 Q31 21 24 21 L17 28 L17 22 Q3 24 3 16 L2 9 Q2 4 6 3Z"/><path class="sk-speaking-dots" d="M10 12h1 M17 12h1 M24 12h1"/></svg>';
    root.appendChild(speaking);
    // A speaker drawn on the page but outside the picture (Klo a little ahead on a phone held upright) gets a
    // round badge with their face at that edge of the screen, its point turned toward them.
    const edge = el('div', 'sk-speaking-edge');
    edge.setAttribute('aria-hidden', 'true');
    const edgePoint = el('span', 'sk-edge-point'), edgeFace = el('span', 'sk-edge-face');
    edge.append(edgePoint, edgeFace);
    root.appendChild(edge);
    let edgeWho = null;
    const EDGE_R = 25, EDGE_M = 22; // the margin leaves room for the point
    const hits = (cx, cy, r) => cx + EDGE_R > r.left - 4 && cx - EDGE_R < r.right + 4 && cy + EDGE_R > r.top - 4 && cy - EDGE_R < r.bottom + 4;
    function showEdge(who, x, y, W, H) {
        if (edgeWho !== who) { edgeFace.replaceChildren(...[portrait(who)].filter(Boolean)); edgeWho = who; }
        const lo = EDGE_R + EDGE_M, hiX = W - lo, hiY = H - lo;
        if (!edgeFace.firstChild || hiX < lo || hiY < lo) { edge.classList.remove('on'); return; }
        const cx = Math.min(hiX, Math.max(lo, x));
        let cy = Math.min(hiY, Math.max(lo, y));
        // slide along the edge past the speech box and the round buttons, to the nearer free side
        for (let i = 0; i < 4; i++) {
            const r = obstacles.find(o => hits(cx, cy, o));
            if (!r) break;
            const up = r.top - 4 - EDGE_R, down = r.bottom + 4 + EDGE_R;
            cy = up >= lo && (down > hiY || cy - up <= down - cy) ? up : down;
        }
        if (cy < lo || cy > hiY || obstacles.some(o => hits(cx, cy, o))) { edge.classList.remove('on'); return; }
        edge.style.transform = `translate(${Math.round(cx - EDGE_R)}px, ${Math.round(cy - EDGE_R)}px)`;
        edgePoint.style.transform = `rotate(${Math.atan2(y - cy, x - cx).toFixed(3)}rad)`;
        edge.dataset.speaker = who;
        edge.classList.add('on');
    }
    let obstacles = [], measureAt = 0, markWho = null;
    function updateSpeaker(who, bounds) {
        // Alva and Mira are never drawn. Away from the table's page (in the world, where they draw the moon and the
        // stars), each speaks from her side of the table, beyond the edge of the page: her pencil in the badge.
        const girl = !bounds && (who === 'alva' || who === 'mira');
        if (!who || (!bounds && !girl) || panel.classList.contains('on')) { speaking.classList.remove('on'); edge.classList.remove('on'); markWho = null; return; }
        const W = root.clientWidth, H = root.clientHeight;
        if (girl) bounds = who === 'alva' ? { minX: W + 300, maxX: W + 300, minY: H * .32, maxY: H * .32 } : { minX: -300, maxX: -300, minY: H * .32, maxY: H * .32 };
        const x = (bounds.minX + bounds.maxX) / 2, y = bounds.minY;
        const now = performance.now();
        if (now >= measureAt || markWho !== who) {
            const origin = root.getBoundingClientRect();
            // (and the touch buttons: Suddet's badge sat on "Prata" on a phone on its side)
            obstacles = [...root.querySelectorAll('.sk-dialogue.on, .sk-hintbubble.on, .sk-think.on, .sk-goal:not(.empty), .sk-hud:not(.off) .sk-round, .sk-hud:not(.off) .a2-eggs, .sk-hud:not(.off) .sk-pencils, .sk-klo-call:not([hidden]), .sk-controls:not(.off) .sk-btn')]
                .filter(n => !n.closest('.sk-guide.off')).map(n => {
                    const r = n.getBoundingClientRect();
                    return { left: r.left - origin.left, right: r.right - origin.left, top: r.top - origin.top - (n === dlg ? 38 : 0), bottom: r.bottom - origin.top };
                }).filter(r => r.right > r.left);
            measureAt = now + 150;
        }
        markWho = who;
        const left = x - 18, top = y - 36;
        // the mark above the head does not fit on the screen: the speaker is out of the picture, or at its very edge
        if (left < 4 || left + 36 > W - 4 || bounds.maxY < 4 || y > H - 4) {
            speaking.classList.remove('on');
            showEdge(who, x, (bounds.minY + bounds.maxY) / 2, W, H);
            return;
        }
        edge.classList.remove('on');
        // above the head first; if the speech box or a button is there (Molnet just under the box), beside the head
        const fits = ([l, t]) => l >= 4 && l + 36 <= W - 4 && t >= 4 && t + 30 <= H - 4 &&
            !obstacles.some(r => l < r.right + 4 && l + 36 > r.left - 4 && t < r.bottom + 4 && t + 30 > r.top - 4);
        // (under the speaker last: a head just under the speech box at 1440×900, as in Äventyr 2's finale)
        const spot = [[left, top], [bounds.maxX + 2, y + 14], [bounds.minX - 38, y + 14], [left, bounds.maxY + 6]].find(fits);
        speaking.classList.toggle('on', !!spot);
        speaking.dataset.speaker = who;
        if (spot) speaking.style.transform = `translate(${Math.round(spot[0])}px, ${Math.round(spot[1])}px)`;
    }

    // choices (the prologue)
    const choiceBox = el('div', 'sk-choice');
    root.appendChild(choiceBox);
    function choice(labels) {
        choiceBox.innerHTML = '';
        choiceBox.classList.add('on');
        return new Promise((resolve) => {
            labels.forEach((l, i) => {
                const b = el('button', 'sk-choice-btn', l);
                b.type = 'button';
                b.addEventListener('click', () => { choiceBox.classList.remove('on'); choiceBox.innerHTML = ''; resolve(i); });
                choiceBox.appendChild(b);
            });
            choiceBox.querySelector('button')?.focus();
        });
    }

    // toasts (pencil notes that fade)
    const toasts = el('div', 'sk-toasts');
    toasts.setAttribute('aria-live', 'polite');
    root.appendChild(toasts);
    function toast(text, ms = 2600) {
        if (!text) return;
        const t = el('div', 'sk-toast', text);
        toasts.appendChild(t);
        requestAnimationFrame(() => t.classList.add('on'));
        setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 500); }, ms);
    }
    let capTimer = 0;
    /** A caption; the narrator reads it if it is recorded. Resolves when the reading ends. */
    function captionShow(text, ms = 1600) {
        if (!text) return Promise.resolve();
        caption.textContent = text;
        caption.classList.add('on');
        clearTimeout(capTimer);
        const read = voice?.play('caption', text, 'narration');
        const seconds = read ? voice.seconds('caption', text) : 0;
        capTimer = setTimeout(() => caption.classList.remove('on'), Math.max(ms, seconds * 1000 + 600));
        return read || Promise.resolve();
    }

    function pulse(which) {
        const n = which === 'hide' ? hideBtn : which === 'journal' ? journalBtn : actBtn;
        if (which === 'journal') hintMark.classList.add('on');
        n.classList.remove('pulse'); void n.offsetWidth; n.classList.add('pulse');
    }

    // ---------------------------------------------------------------------------
    // Panels: journal, pause, settings, report, title. A panel holds one sheet of
    // paper (.sk-card, which scrolls when it must); tape, Klo and the ✕ sit on the
    // sheet around it (.sk-sheet), so the card's scrolling never hides them.
    // Every panel closes the same three ways: its own button (Stäng, Fortsätt …),
    // the ✕ in the corner, or a tap on the dim backdrop beside the sheet.
    // ---------------------------------------------------------------------------
    const panel = el('div', 'sk-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    root.appendChild(panel);
    let panelClose = null;
    function openPanel(build, { onClose, kind = 'card' } = {}) {
        panel.innerHTML = '';
        const sheet = el('div', `sk-sheet sk-sheet-${kind}`);
        const card = el('div', 'sk-card');
        sheet.appendChild(card);
        panel.appendChild(sheet);
        build(card, sheet);
        panel.setAttribute('aria-label', card.querySelector('h2, .sk-ask-q')?.textContent || UI.journal);
        const x = el('button', 'sk-x');
        x.type = 'button';
        x.setAttribute('aria-label', UI.close);
        x.title = UI.close;
        x.addEventListener('click', () => closePanel());
        sheet.appendChild(x);
        panel.classList.add('on');
        panelClose = onClose || null;
        const first = card.querySelector('[data-focus]') || card.querySelector('button, input, textarea');
        first?.focus({ preventScroll: true });
    }
    function closePanel() {
        panel.classList.remove('on');
        panel.innerHTML = '';
        const c = panelClose; panelClose = null;
        c?.();
    }
    // a tap on the backdrop (pressed and released there, so a drag out of the card doesn't count)
    let downOnBackdrop = false;
    panel.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === panel; });
    panel.addEventListener('click', (e) => {
        const hit = e.target === panel && downOnBackdrop;
        downOnBackdrop = false;
        if (hit && panel.classList.contains('on')) closePanel();
    });
    panel.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePanel(); return; }
        if (e.key !== 'Tab') return;
        const focusable = [...panel.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), summary, [tabindex="0"]')]
            .filter(n => n.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    });
    const btn = (label, fn, cls = '') => { const b = el('button', 'sk-pbtn ' + cls, label); b.type = 'button'; b.addEventListener('click', fn); return b; };
    const list = (items, cls = 'sk-j-list') => { const ul = el('ul', cls); for (const l of items) ul.append(el('li', '', l)); return ul; };

    // --- the journal ------------------------------------------------------------
    // One page on a phone, a two-page spread on a wide screen (the first page is a right-hand page,
    // with the inside of the cover to its left). Tabs jump to a page; pages turn in 3D.
    const spreadQuery = window.matchMedia?.('(min-width: 900px) and (min-height: 520px)');
    function journal(state) {
        let showJournalPage = () => {};
        const pages = [
            (c) => {
                c.classList.add('sk-j-cover-page');
                c.append(el('h2', 'sk-j-title', JOURNAL.title));
                c.append(el('p', 'sk-j-latin', JOURNAL.latin));
                c.append(el('p', 'sk-j-small', JOURNAL.latinNote));
                c.append(art('table', 'hoofprint-wet', 'sk-j-print'));
                c.append(el('p', 'sk-j-credit', UI.credit));
            },
            (c) => {
                c.append(el('h3', '', JOURNAL.field));
                c.append(el('p', 'sk-j-quote', HER_TEXT.full || JOURNAL.fieldFallback));
                // a little sketch in the margin: her sea, the gulls and the sun
                const sketch = el('div', 'sk-j-doodles');
                sketch.setAttribute('aria-hidden', 'true');
                sketch.append(doodle('sun', 'd-sun'), doodle('gull', 'd-g1'), doodle('gull2', 'd-g2'), doodle('wave', 'd-w1'), doodle('kelp', 'd-k'), doodle('fish', 'd-f'), doodle('wave', 'd-w2'));
                c.append(sketch);
                c.append(art('table', 'alva-pencil', 'sk-j-hand'));
            },
            (c) => {
                c.classList.add('sk-j-known');
                const thread = describeThread(state.flags, state.objective);
                c.append(el('h3', '', THREAD.missionLabel));
                c.append(el('p', 'sk-j-question sk-j-mission', thread.mission));
                c.append(el('p', 'sk-j-recap', state.companion?.recap || thread.recap));
                if (state.companion) {
                    const help = state.companion, W = KLO_COMPANION.ui;
                    c.append(el('h4', '', W.remember));
                    const answer = el('p', 'sk-j-margin');
                    answer.style.backgroundImage = `url("${img('ui-claw')}")`;
                    answer.setAttribute('aria-live', 'polite');
                    const request = btn('', () => {
                        Object.assign(help, help.request());
                        refresh();
                        answer.scrollIntoView?.({ block: 'nearest', behavior: lessMotion() ? 'auto' : 'smooth' });
                    }, 'sk-j-help');
                    request.dataset.focus = '';
                    const refresh = () => {
                        answer.textContent = help.text || W.question;
                        answer.classList.toggle('on', help.level > 0);
                        request.textContent = [W.hint, W.nudge, W.exact, W.repeat][help.level];
                        request.prepend(icon('bulb'));
                    };
                    refresh(); c.append(answer, request);
                } else {
                c.append(el('h4', '', THREAD.whyLabel));
                c.append(el('p', 'sk-j-purpose', thread.why));
                c.append(el('h4', '', THREAD.nextLabel));
                const hint = state.hint || thread.conversation?.hint || HINTS[state.objective] || HINTS.explore;
                c.append(el('p', 'sk-j-question', hint.q));
                const note = el('p', 'sk-j-margin');
                note.style.backgroundImage = `url("${img('ui-claw')}")`;
                const sketch = el('p', 'sk-j-sketch');
                // on a short screen the page scrolls: bring what was just revealed into view
                const reveal = (n) => { try { n.scrollIntoView({ block: 'nearest', behavior: lessMotion() ? 'auto' : 'smooth' }); } catch { /* old browsers */ } };
                const b1 = btn(UI.hint, () => {
                    note.textContent = hint.note; note.classList.add('on'); b1.remove();
                    if (hint.sketch) { note.after(b2); b2.focus({ preventScroll: true }); reveal(b2); } else reveal(note);
                }, 'sk-j-help');
                const b2 = btn(UI.hintMore, () => { sketch.textContent = hint.sketch; sketch.classList.add('on'); b2.remove(); reveal(sketch); }, 'sk-j-help more');
                b1.prepend(icon('bulb'));
                b2.prepend(icon('bulb'));
                b1.dataset.focus = '';
                c.append(b1, note, sketch);
                }
                // the same map as the clue page, small: the pieces found so far
                c.append(createMapThumb(state, { mapUrl: img('map-page'), onOpen: () => showJournalPage(4) }));
                c.append(btn(MAP.inspect, () => showJournalPage(4), 'sk-mapbook-open'));
                c.append(art('npcs', 'klo-point', 'sk-j-klo'));
            },
            (c) => {
                c.append(el('h3', '', JOURNAL.measurements));
                const ul = el('ul', 'sk-j-list sk-j-checks');
                for (const id of ['fart', 'djup', 'gom', 'gnagg', 'sprang', 'smak', 'eko']) if (state.flags.has('exp_' + id)) ul.append(el('li', '', JOURNAL.experiments[id]));
                if (!ul.children.length) { ul.className = 'sk-j-list'; ul.append(el('li', 'sk-j-small', JOURNAL.empty)); }
                c.append(ul);
                const signs = el('p', 'sk-j-tally', state.tally > 0 ? JOURNAL.tallyHorse : state.tally < 0 ? JOURNAL.tallyTurtle : JOURNAL.tallyEven);
                // the verdict, with the sign Klo holds up for it
                const verdict = el('div', 'sk-j-verdict');
                verdict.append(signs, art('npcs', state.tally > 0 ? 'sign-hast' : state.tally < 0 ? 'sign-skoldpadda' : 'klo-signs', 'sk-j-sign'));
                c.append(verdict);
                c.append(art('npcs', 'klo-stopwatch', 'sk-j-klo'));
            },
            (c) => {
                c.append(el('h3', '', JOURNAL.clues));
                const ul = el('ul', 'sk-j-list sk-j-clues');
                for (const [k, text] of Object.entries(JOURNAL.clueText)) if (state.flags.has('clue_' + k)) ul.append(el('li', '', text));
                c.append(createMapBook(state, { mapUrl: img('map-page'), onSound: handlers.onMenuSound }));
                if (!ul.children.length) { ul.className = 'sk-j-list'; ul.append(el('li', 'sk-j-small', '…')); }
                c.append(ul);
                c.append(art('npcs', 'klo-map-corner', 'sk-j-klo'));
            },
            (c) => {
                c.append(el('h3', '', UI.report + 'er'));
                for (const n of [1, 2]) {
                    if (!state.flags.has(n === 1 ? 'ch1_end' : 'ch2_end')) continue;
                    c.append(el('h4', '', `${UI.report} nr ${n}`));
                    c.append(list(JOURNAL.reports[n], 'sk-j-list sk-j-checks'));
                    c.append(codeNote(n));
                }
                if (!state.flags.has('ch1_end')) c.append(el('p', 'sk-j-small', '…'));
                c.append(art('npcs', 'klo-notebook', 'sk-j-klo'));
            },
            (c) => {
                if (state.flags.has('conclusion') || state.flags.has('ended')) c.append(el('p', 'sk-j-conclusion', JOURNAL.conclusionFull || JOURNAL.conclusion));
                c.append(el('h3', '', JOURNAL.yourNote));
                const ta = el('textarea', 'sk-j-note');
                ta.maxLength = 200;
                ta.value = state.note || '';
                ta.addEventListener('input', () => { state.note = ta.value; handlers.setNote(ta.value); });
                c.append(ta);
                const pc = el('p', 'sk-j-pencils', `${UI.pencils}: ${state.pencils} / ${state.pencilsTotal}`);
                pc.prepend(icon('pencil'));
                c.append(pc);
                if (state.pencilRegions?.length) {
                    const regions = list(state.pencilRegions.filter(r => r.total).map(r => UI.pencilRegion(r.title, r.found, r.total)), 'sk-j-list sk-j-small sk-j-pencil-regions');
                    c.append(regions);
                }
                c.append(art('table', 'pencils-lying', 'sk-j-crayons'));
            }
        ];
        // the inside of the front cover, left of the first page on a spread
        const insideCover = (c) => {
            c.classList.add('sk-j-inside');
            c.append(el('p', 'sk-j-inside-title', UI.journal));
            c.append(art('npcs', 'klo-notebook', 'sk-j-inside-klo'));
            c.append(doodle('cloud', 'd-cloud'), doodle('gull', 'd-g1'), doodle('gull2', 'd-g2'), doodle('fish', 'd-fish'), doodle('wave', 'd-wave'));
        };

        book({
            pages, tabs: MENU.tabs.slice(0, pages.length).map((label, i) => ({ label, icon: TAB_ICONS[i] })), head: UI.journal,
            page: Math.max(0, Math.min(6, state.page ?? 2)), insideCover, bind: (go) => { showJournalPage = go; }, onClose: () => state.onClose?.()
        });
    }

    /**
     * A notebook with tabs: one page on a phone, a two-page spread on a wide screen (the first page is a right-hand
     * page, with the inside of the cover to its left). Tabs jump to a page; pages turn in 3D. Äventyr 1's
     * Forskningsdagbok and Äventyr 2's are both this book with their own pages.
     *   pages: functions that fill a page element; tabs: [{ label, icon }]; head: the name on the spine;
     *   page: where it opens; insideCover(c): the endpaper left of the first page; bind(go): lets a page turn the book;
     *   focusTab: the open page's tab takes the first focus (otherwise a page's [data-focus], or its first button);
     *   cls: extra classes on the book; onClose: after it closes.
     */
    function book({ pages, tabs: tabDefs, head, page: start = 0, insideCover = () => {}, bind, focusTab = false, cls = '', onClose }) {
        const N = pages.length;
        let page = Math.max(0, Math.min(N - 1, start));
        let settle = () => {}, unlisten = () => {};
        hintMark.classList.remove('on'); // however it was opened (button, goal note, key), what was new is being read
        openPanel((card, sheet) => {
            card.classList.add('sk-journal');
            if (cls) card.classList.add(...cls.split(' '));
            sheet.classList.add('sk-sheet-journal');
            const tabs = el('div', 'sk-j-tabs');
            tabs.setAttribute('role', 'tablist');
            tabs.setAttribute('aria-label', head);
            const tabBtns = tabDefs.slice(0, N).map(({ label, icon: name }, i) => {
                const b = el('button', `sk-j-tab t${i}`);
                b.type = 'button';
                b.setAttribute('role', 'tab');
                b.title = label;
                b.append(icon(name), el('span', 'sk-j-tab-label', label));
                b.addEventListener('click', () => go(i));
                tabs.append(b);
                return b;
            });
            // the open page's tab takes the first focus: the top of the book, not a button half-way down a page
            if (focusTab) tabBtns[page].dataset.focus = '';
            const leaves = el('div', 'sk-j-book');
            const slotL = el('div', 'sk-j-leaf l'), slotR = el('div', 'sk-j-leaf r');
            leaves.append(slotL, slotR);
            const nav = el('div', 'sk-j-nav');
            const prev = btn('‹', () => step(-1), 'sk-j-arrow');
            prev.setAttribute('aria-label', UI.prev);
            const next = btn('›', () => step(1), 'sk-j-arrow');
            next.setAttribute('aria-label', UI.next);
            const closeB = btn(UI.close, closePanel, 'sk-close');
            const dots = el('span', 'sk-j-dots');
            nav.append(prev, dots, next, closeB);
            // the name on the spine; "– Den magiska skogen" / "· De försvunna stjärnorna" only where the spine is long enough
            const spine = el('div', 'sk-j-head');
            const [, bookName, storyName] = head.match(/^(.*?)(\s+[–·]\s+.*)?$/);
            spine.append(el('span', '', bookName));
            if (storyName) spine.append(el('span', 'sk-j-head-story', storyName));
            card.append(spine, tabs, leaves, nav);

            let spread = false;
            const spreadOf = (p) => Math.floor((p + 1) / 2);
            const shown = () => (spread ? [2 * spreadOf(page) - 1, 2 * spreadOf(page)] : [page]);
            function pageEl(i) {
                const p = el('div', 'sk-j-page');
                if (i < 0) insideCover(p);
                else if (i >= N) p.classList.add('blank');
                else { p.dataset.page = String(i); pages[i](p); p.append(el('span', 'sk-j-num', String(i + 1))); }
                // a page that scrolls says so: a fade and an arrow at its foot until the end is reached
                // (on a phone on its side most pages are taller than the window, and the hint button was out of sight)
                const cue = () => p.parentElement?.classList.toggle('more', p.scrollHeight - p.scrollTop - p.clientHeight > 6);
                p.addEventListener('scroll', cue, { passive: true });
                requestAnimationFrame(cue); setTimeout(cue, 400);
                return p;
            }
            function marks() {
                const on = shown();
                tabBtns.forEach((b, i) => {
                    b.classList.toggle('on', on.includes(i));
                    b.setAttribute('aria-selected', String(i === page));
                });
                const nums = on.filter((i) => i >= 0 && i < N).map((i) => i + 1);
                dots.textContent = `${nums.join('–')} / ${N}`;
                prev.disabled = on[0] <= 0;
                next.disabled = on[on.length - 1] >= N - 1;
            }
            function layout() {
                settle();
                spread = !!spreadQuery?.matches;
                card.classList.toggle('spread', spread);
                sheet.classList.toggle('spread', spread);
                if (spread) { slotL.replaceChildren(pageEl(shown()[0])); slotR.replaceChildren(pageEl(shown()[1])); }
                else { slotL.replaceChildren(); slotR.replaceChildren(pageEl(page)); }
                marks();
            }
            // --- turning pages ------------------------------------------------------
            let flip = null;
            settle = () => {
                if (!flip) return;
                const f = flip; flip = null;
                for (const a of f.anims) { a.onfinish = null; a.cancel(); }
                f.after?.();
                f.leaf.remove();
            };
            function turn(dir, onShown) {
                const leaf = el('div', `sk-j-flip sk-j-leaf ${spread && dir < 0 ? 'l' : 'r'} ${dir > 0 ? 'fwd' : 'back'}`);
                leaf.setAttribute('aria-hidden', 'true');
                const front = el('div', 'sk-j-face front'), back = el('div', 'sk-j-face back');
                const shades = [el('div', 'sk-j-shade'), el('div', 'sk-j-shade')];
                leaf.append(front, back);
                let after = null, frames;
                if (spread) {
                    const [li, ri] = shown();
                    const newL = pageEl(li), newR = pageEl(ri);
                    if (dir > 0) {
                        // the right page lifts and falls over to the left; its back is the new left page
                        front.append(slotR.firstElementChild || pageEl(N)); back.append(newL);
                        slotR.replaceChildren(newR);
                        after = () => slotL.replaceChildren(newL);
                        frames = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }];
                    } else {
                        front.append(slotL.firstElementChild || pageEl(N)); back.append(newR);
                        slotL.replaceChildren(newL);
                        after = () => slotR.replaceChildren(newR);
                        frames = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }];
                    }
                } else if (dir > 0) {
                    // one page: the old page lifts off to the left and shows the new one underneath
                    const neu = pageEl(page);
                    front.append(slotR.firstElementChild || pageEl(N));
                    slotR.replaceChildren(neu);
                    frames = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-92deg)' }];
                } else {
                    // the page before comes back from the left and settles over this one
                    const neu = pageEl(page);
                    front.append(neu);
                    after = () => slotR.replaceChildren(neu);
                    frames = [{ transform: 'rotateY(-92deg)' }, { transform: 'rotateY(0deg)' }];
                }
                front.append(shades[0]); back.append(shades[1]);
                leaves.append(leaf);
                // the turning page darkens as it leaves the light, and brightens as it lands
                const opts = { duration: spread ? 620 : 460, easing: 'cubic-bezier(.45,.05,.3,1)' };
                const dark = spread ? [{ opacity: 0 }, { opacity: 0.32, offset: 0.5 }, { opacity: 0 }]
                    : dir > 0 ? [{ opacity: 0 }, { opacity: 0.5 }] : [{ opacity: 0.5 }, { opacity: 0 }];
                const anims = [leaf.animate(frames, opts), ...shades.map((s) => s.animate(dark, opts))];
                // A link into a long page can focus its destination once the leaf is out of the way.
                const target = page;
                flip = { leaf, anims, after: () => { after?.(); if (page === target) onShown?.(); } };
                anims[0].onfinish = () => settle();
            }
            function go(target, onShown) {
                target = Math.max(0, Math.min(N - 1, target));
                const was = shown();
                page = target;
                const now = shown();
                if (now[0] === was[0] && now[now.length - 1] === was[was.length - 1]) { marks(); onShown?.(); return; }
                handlers.onMenuSound?.('page');
                settle();
                if (lessMotion()) { layout(); onShown?.(); return; }
                turn(now[0] > was[0] ? 1 : -1, onShown);
                marks();
            }
            function step(d) {
                if (!spread) { go(page + d); return; }
                const s = spreadOf(page) + d;
                go(s <= 0 ? 0 : 2 * s - 1);
            }
            bind?.(go);
            layout();
            // turning the phone (or resizing the window) switches between one page and a spread
            const onMode = () => { if (card.isConnected) layout(); else unlisten(); };
            spreadQuery?.addEventListener?.('change', onMode);
            unlisten = () => spreadQuery?.removeEventListener?.('change', onMode);
            card.addEventListener('keydown', (e) => {
                const tag = e.target?.tagName;
                if (tag === 'TEXTAREA' || tag === 'INPUT') return;
                if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); step(1); }
                else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); step(-1); }
            });
        }, { onClose: () => { settle(); unlisten(); onClose?.(); }, kind: 'journal' });
    }

    /** The word code on a yellow sticky note (the text stays "Kod: KELP MÅS SKAL"). */
    function codeNote(n) {
        const note = el('div', 'sk-sticky sk-code-note');
        const code = el('p', 'sk-j-code');
        code.append(el('span', 'sk-code-label', `${UI.code}:`), ' ', el('span', 'sk-code-words', WORD_CODES[n]));
        note.append(tape('sk-tape-sticky'), code);
        return note;
    }

    // --- pause ----------------------------------------------------------------------
    // A browser can run out of space long after the title's storage probe.
    // Speak once on a change, and keep the warning on the pause sheet.
    let lastSaveOK = true;
    function updatePauseGoal(head) {
        head.querySelector('.sk-pause-goal')?.remove();
        const mission = root.querySelector('.sk-goal:not(.empty) .sk-goal-label')?.textContent;
        if (!lastSaveOK) head.append(el('span', 'sk-pause-goal sk-save-warning', UI.unsaved));
        else if (mission && mission !== UI.goalLabel) head.append(el('span', 'sk-pause-goal', mission));
    }
    function saveResult(saved) {
        if (typeof saved !== 'boolean' || lastSaveOK === saved) return;
        lastSaveOK = saved;
        // A visibility change can trigger a save while the pause sheet is already open.
        const head = panel.querySelector('.sk-pause-head');
        if (head) updatePauseGoal(head);
        else if (!panel.querySelector('.sk-save-check')) toast(saved ? UI.savedAgain : UI.saveFailed, saved ? 2800 : 5500);
    }

    function pauseMenu() {
        openPanel((c, sheet) => {
            c.classList.add('sk-pause');
            sheet.append(tape('sk-tape-top'), art('npcs', 'klo-peek', 'sk-peek'));
            const head = el('div', 'sk-pause-head');
            const title = el('h2', '', UI.pause);
            title.prepend(icon(root.classList.contains('a3') ? 'star' : root.classList.contains('a2') ? 'kelp' : 'shell'));
            head.append(title);
            head.setAttribute('aria-live', 'polite');
            updatePauseGoal(head);
            c.append(head);
            const option = (image, label, action, cls) => {
                const b = btn(label, action, cls);
                b.prepend(glyph(image));
                c.append(b);
            };
            option('arrow', UI.resume, closePanel, 'primary');
            option('bulb', UI.stuck, () => {
                c.innerHTML = '';
                c.classList.add('sk-ask');
                panel.setAttribute('aria-label', UI.stuck);
                c.append(el('h2', '', UI.stuck));
                c.append(el('p', 'sk-ask-q', UI.stuckQ));
                c.append(btn(UI.stuckYes, () => { closePanel(); handlers.stuck(); }, 'primary'), btn(UI.stuckNo, closePanel));
                c.querySelector('button')?.focus({ preventScroll: true });
            }, 'sk-pause-help');
            // straight on to the settings: the game stays paused until they close (they resume it)
            option('adjust', UI.settings, () => { panelClose = null; settings(); }, 'sk-pause-settings');
            if (handlers.chooseAdventure) option('note', ADVENTURE_UI.choose, () => {
                panelClose = null; closePanel(); handlers.chooseAdventure();
            }, 'sk-choose-adventure');
            const quit = () => { closePanel(); handlers.quit(); };
            option('ticket', UI.back, () => {
                if (handlers.saveProgress?.() !== false) { quit(); return; }
                c.classList.add('sk-ask', 'sk-save-check');
                panel.setAttribute('aria-label', UI.unsaved);
                const note = el('p', 'sk-ask-q', UI.leaveUnsaved);
                note.setAttribute('role', 'status');
                const stay = btn(UI.resume, closePanel, 'primary');
                const retry = btn(UI.retrySave, () => {
                    if (handlers.saveProgress() === true) { quit(); return; }
                    note.textContent = UI.saveFailed;
                });
                c.replaceChildren(el('h2', 'sk-save-warning', UI.unsaved), note, stay, retry, btn(UI.leaveAnyway, quit, 'quiet'));
                c.scrollTop = 0;
                stay.focus({ preventScroll: true });
            }, 'quiet');
        }, { onClose: handlers.resume, kind: 'pause' });
    }

    function settings() {
        const s = handlers.getSettings();
        openPanel((c, sheet) => {
            c.classList.add('sk-settings');
            sheet.append(tape('sk-tape-top'));
            const title = el('h2', '', UI.settings);
            title.prepend(glyph('adjust'));
            c.append(title);
            const colA = el('div', 'sk-set-col'), colB = el('div', 'sk-set-col');
            const row = (label, input, col, cls = '') => {
                const r = el('label', 'sk-row' + (cls ? ' ' + cls : ''));
                r.append(el('span', 'sk-row-label', label), input);
                col.append(r);
                return r;
            };
            // how much help: three drawn circles to choose between
            const help = el('div', 'sk-row sk-help');
            help.setAttribute('role', 'radiogroup');
            help.setAttribute('aria-label', UI.help);
            const opts = el('div', 'sk-help-opts');
            for (const [v, l] of [['ask', UI.helpAsk], ['remind', UI.helpRemind], ['guided', UI.helpGuided]]) {
                const lab = el('label', 'sk-radio');
                const r = el('input'); r.type = 'radio'; r.name = 'sk-help'; r.value = v; r.checked = s.help === v;
                r.addEventListener('change', () => { if (r.checked) handlers.setSetting('help', v); });
                lab.append(r, el('span', 'sk-mark'), el('span', 'sk-radio-label', l));
                opts.append(lab);
            }
            help.append(el('span', 'sk-row-label', UI.help), opts);
            colA.append(help);
            const tog = (key, label, hint) => {
                const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!s[key];
                cb.addEventListener('change', () => handlers.setSetting(key, cb.checked));
                const r = row(label, cb, colB, 'sk-toggle');
                r.append(el('span', 'sk-mark'));
                if (hint) r.title = hint;
            };
            tog('holdGallop', UI.holdGallop, UI.holdGallopHelp);
            tog('followFinger', UI.followFinger);
            tog('holdToHide', UI.holdToHide);
            tog('bigText', UI.bigText);
            tog('lessMotion', UI.lessMotion);
            const vol = (key, label) => {
                const r = el('input'); r.type = 'range'; r.min = '0'; r.max = '1'; r.step = '0.05'; r.value = String(s[key]);
                const value = el('span', 'sk-volume');
                value.setAttribute('aria-hidden', 'true');
                const fill = () => {
                    r.style.setProperty('--v', r.value);
                    value.textContent = Math.round(r.value * 100) + '%';
                    r.setAttribute('aria-valuetext', value.textContent);
                };
                fill();
                r.addEventListener('input', () => { fill(); handlers.setSetting(key, Number(r.value)); });
                row(label, r, colA, 'sk-slider').append(value);
            };
            vol('music', UI.music); vol('sfx', UI.sound); vol('voice', UI.voices);
            const cols = el('div', 'sk-set-cols');
            cols.append(colA, colB);
            const keys = el('details', 'sk-key-reference');
            keys.append(el('summary', '', UI.keybindings), el('p', 'sk-key-list', UI.keyboardHelp), el('p', 'sk-pad-list', UI.padHelp),
                el('p', 'sk-key-note', UI.jumpHelp), el('p', 'sk-key-note', `${UI.holdToHide}: ${UI.hideHoldHelp}`));
            c.append(cols, keys, btn(UI.close, closePanel, 'primary'));
        }, { onClose: handlers.resume, kind: 'settings' });
    }

    // --- chapter report ----------------------------------------------------------------
    function ending({ nextAdventure } = {}) {
        return new Promise(resolve => {
            let action = { type: 'explore' };
            openPanel((c, sheet) => {
                c.classList.add('sk-ending');
                sheet.append(tape('sk-tape-top'));
                c.append(art('table', 'hoofprint-wet', 'sk-ending-print'));
                c.append(el('h2', '', UI.endingTitle));
                c.append(el('p', '', UI.endingBody));
                if (nextAdventure?.playable) {
                    c.append(el('p', 'sk-ending-next', ADVENTURE_UI.nextReady(nextAdventure.number)));
                    c.append(btn(ADVENTURE_UI.next, () => {
                        action = { type: 'next', adventureId: nextAdventure.id }; closePanel();
                    }, 'primary sk-next-adventure'));
                } else if (nextAdventure?.unlocked && !nextAdventure.released) {
                    c.append(el('p', 'sk-ending-next', ADVENTURE_UI.nextEarned(nextAdventure.number)));
                }
                c.append(btn(UI.endingExplore, closePanel, nextAdventure?.playable ? '' : 'primary'));
                c.append(btn(ADVENTURE_UI.choose, () => { action = { type: 'adventures' }; closePanel(); }, 'sk-choose-adventure'));
            }, { onClose: () => resolve(action), kind: 'ending' });
        });
    }

    function report(n) {
        return new Promise((resolve) => {
            openPanel((c, sheet) => {
                c.classList.add('sk-report');
                sheet.append(tape('sk-tape-top'), art('npcs', 'klo-happy', 'sk-rep-klo'));
                c.append(el('h2', '', `${UI.report} nr ${n}`));
                c.append(list(JOURNAL.reports[n], 'sk-j-list sk-j-checks'));
                const stamp = el('div', 'sk-stamp');
                stamp.setAttribute('aria-hidden', 'true');
                stamp.append(el('span', 'sk-stamp-word', MENU.stamp), el('span', 'sk-stamp-by', NAMES.klo));
                const foot = el('div', 'sk-rep-foot');
                const note = codeNote(n);
                const tip = el('p', 'sk-j-small sk-photo-tip', UI.photoTip);
                tip.prepend(icon('camera'));
                note.append(tip);
                foot.append(note, stamp);
                c.append(foot);
                const next = handlers.nextChapterOpen?.(n) ? '' : UI.nextPage;
                if (next) c.append(el('p', 'sk-j-next', next));
                c.append(btn(UI.cont, closePanel, 'primary'));
            }, { onClose: resolve, kind: 'report' });
        });
    }

    // --- title: the Forskningsdagbok lies open on Alva's desk ---------------------------------
    function title({ hasSave, slots, onBegin, onContinue, onSwitch, onCode, onAdventures, adventureNumber = 1 }) {
        const t = el('div', 'sk-title');
        const cover = el('div', 'sk-cover');
        const paper = el('div', 'sk-cover-paper');
        const head = el('div', 'sk-title-head');
        const logo = el('img', 'sk-title-logo');
        logo.alt = UI.title + ' ' + UI.subtitle;
        logo.src = img('ui-title');
        const sub = el('p', 'sk-title-sub', UI.subtitle);
        sub.hidden = true; // the traced lettering already says it
        logo.onerror = () => { logo.replaceWith(el('h1', 'sk-title-text', UI.title)); sub.hidden = false; };
        head.append(logo, sub, doodle('gull', 'd-g1'), doodle('gull2', 'd-g2'));
        head.append(el('p', 'sk-title-adventure', ADVENTURE_UI.number(adventureNumber)));
        const bb = el('div', 'sk-title-btns');
        if (hasSave) bb.append(btn(UI.cont, () => { t.remove(); onContinue(); }, 'primary big'));
        bb.append(btn(hasSave ? UI.startOver : UI.begin, () => {
            if (!hasSave) { t.remove(); onBegin(); return; }
            openPanel((c, sheet) => {
                c.classList.add('sk-confirm');
                sheet.append(art('table', 'eraser', 'sk-eraser'));
                c.append(el('p', 'sk-ask-q', UI.confirmRestart));
                const row = el('div', 'sk-btn-row');
                row.append(btn(UI.yes, () => { closePanel(); t.remove(); onBegin(); }, 'primary'), btn(UI.no, closePanel));
                c.append(row);
            }, { kind: 'confirm' });
        }, hasSave ? '' : 'primary big'));
        bb.querySelector('.primary')?.append(icon('arrow', 'sk-go'));
        if (onAdventures) bb.append(btn(ADVENTURE_UI.choose, onAdventures, 'sk-choose-adventure'));
        if (hasSave || slots.length > 0) bb.append(btn(UI.switchResearcher, () => onSwitch((close) => { t.remove(); close?.(); })));
        bb.append(btn(UI.haveCode, event => {
            const trigger = event.currentTarget;
            const onClose = () => trigger.focus({ preventScroll: true });
            openPanel((c, sheet) => {
                c.classList.add('sk-code');
                sheet.append(tape('sk-tape-top'), art('npcs', 'klo-whisper', 'sk-code-klo'));
                c.append(el('p', 'sk-ask-q', UI.codePrompt));
                const inp = el('input', 'sk-code-input'); inp.type = 'text'; inp.autocomplete = 'off';
                inp.spellcheck = false; inp.setAttribute('autocapitalize', 'characters');
                inp.setAttribute('aria-label', UI.codePrompt);
                inp.dataset.focus = ''; // the keyboard opens on the code at once
                const msg = el('p', 'sk-j-small sk-code-msg');
                msg.setAttribute('aria-live', 'polite');
                c.append(inp, msg);
                const row = el('div', 'sk-btn-row');
                const ok = btn(UI.cont, () => {
                    const chapter = codeToChapter(inp.value);
                    if (!chapter) {
                        msg.textContent = UI.codeBad;
                        msg.classList.remove('shake'); void msg.offsetWidth; msg.classList.add('shake');
                        return;
                    }
                    const apply = () => { closePanel(); t.remove(); onCode(chapter); };
                    if (!hasSave) return apply();
                    openPanel(card => {
                        card.classList.add('sk-confirm');
                        card.append(el('p', 'sk-ask-q', UI.replaceCode(chapter + 1)));
                        const actions = el('div', 'sk-btn-row');
                        actions.append(btn(UI.cancel, closePanel), btn(UI.useCode, apply, 'primary'));
                        card.append(actions);
                    }, { kind: 'confirm', onClose });
                }, 'primary');
                inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } });
                row.append(ok, btn(UI.close, closePanel));
                c.append(row);
            }, { kind: 'code', onClose });
        }, 'quiet'));
        bb.append(btn(UI.back, () => handlers.quit(), 'quiet'));
        const credit = el('p', 'sk-title-credit', UI.credit);
        credit.append(art('table', 'hoofprint-wet', 'sk-title-print')); // signed with a wet hoofprint
        // on the open book the menu page carries the notebook's name, like the first page of a new notebook
        const label = el('p', 'sk-title-label', UI.journal);
        label.setAttribute('aria-hidden', 'true');
        paper.append(head, bb, credit, label, doodle('sun', 'd-sun'));
        if (FAMILY.dedication) paper.append(el('p', 'sk-title-dedication', FAMILY.dedication));
        cover.append(paper, el('span', 'sk-cover-gutter'), art('npcs', 'klo-peek', 'sk-title-klo'));
        t.append(art('table', 'pencils-lying', 'sk-title-pencils'), cover);
        root.appendChild(t);
        t.querySelector('button')?.focus({ preventScroll: true });
        return () => t.remove();
    }

    // A story keeps its own bookmark. Finishing one earns the next, while an
    // unfinished story stays on the desk until it has been built and released.
    function adventurePicker({ adventures, playerLabel, onPick, onClose }) {
        const returnFocus = document.activeElement;
        openPanel((c, sheet) => {
            c.classList.add('sk-adventures');
            sheet.append(tape('sk-tape-top'));
            c.append(el('h2', '', ADVENTURE_UI.heading));
            c.append(el('p', 'sk-adventures-intro', ADVENTURE_UI.intro));
            if (playerLabel) c.append(el('p', 'sk-adventures-player', ADVENTURE_UI.player(playerLabel)));
            const stories = el('div', 'sk-adventure-list');
            for (const adventure of adventures) {
                const card = el('article', 'sk-adventure-card');
                card.dataset.adventureId = adventure.id;
                card.classList.toggle('is-playable', !!adventure.playable);
                card.classList.toggle('is-locked', !adventure.playable);
                card.classList.toggle('is-complete', !!adventure.completed);
                card.classList.toggle('is-active', !!adventure.active);
                const name = adventure.title || ADVENTURE_UI.titles[adventure.id];
                card.setAttribute('aria-label', `${ADVENTURE_UI.number(adventure.number)}: ${name}`);
                const cover = el('div', 'sk-adventure-cover');
                cover.setAttribute('aria-hidden', 'true');
                cover.append(icon(adventure.released ? ({ 'adventure-2': 'cloud', 'adventure-3': 'star' }[adventure.id] || 'wave') : 'pencil')); // each its own: the sea, Mira's cloud, Alva's stars
                if (adventure.completed) cover.append(icon('check', 'sk-adventure-check'));
                card.append(cover, el('p', 'sk-adventure-number', ADVENTURE_UI.number(adventure.number)), el('h3', 'sk-adventure-name', name));
                const status = adventure.completed ? ADVENTURE_UI.completed
                    : !adventure.released ? ADVENTURE_UI.developing
                    : !adventure.unlocked ? ADVENTURE_UI.locked
                    : adventure.hasSave ? ADVENTURE_UI.playing : ADVENTURE_UI.ready;
                card.append(el('p', 'sk-adventure-status', status));
                if (!adventure.released) card.append(el('p', 'sk-adventure-note', ADVENTURE_UI.developingNote));
                if (!adventure.unlocked && adventure.requiresNumber) {
                    card.append(el('p', 'sk-adventure-note', ADVENTURE_UI.requires(adventure.requiresNumber)));
                } else if (adventure.unlocked && !adventure.released) {
                    card.append(el('p', 'sk-adventure-note', ADVENTURE_UI.earned));
                }
                if (adventure.playable) {
                    const label = adventure.ended ? ADVENTURE_UI.explore : adventure.hasSave ? ADVENTURE_UI.continue : ADVENTURE_UI.begin;
                    const play = btn(label, () => {
                        // Selecting a story must not resume the previous one.
                        panelClose = null; closePanel(); onPick(adventure.id);
                    }, 'primary sk-adventure-play');
                    play.setAttribute('aria-label', `${label}: ${ADVENTURE_UI.number(adventure.number)}`);
                    if (adventure.active) play.dataset.focus = '';
                    card.append(play);
                }
                stories.append(card);
            }
            c.append(stories, btn(ADVENTURE_UI.back, closePanel, 'quiet sk-adventures-close'));
        }, { kind: 'adventures', onClose: () => {
            if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
            onClose?.();
        } });
    }

    function slotPicker(slots, onPick, onNew) {
        const trigger = document.activeElement;
        openPanel((c, sheet) => {
            c.classList.add('sk-slots');
            sheet.append(tape('sk-tape-top'), art('npcs', 'klo-notebook', 'sk-peek'));
            c.append(el('h2', '', UI.switchResearcher));
            for (const s of slots) c.append(btn(s.label + (s.note ? ` – ”${s.note}”` : ''), () => { closePanel(); onPick(s.id); }, 'sk-slot'));
            c.append(btn(UI.newResearcher, () => {
                c.innerHTML = '';
                c.append(el('h2', '', UI.newResearcher));
                panel.setAttribute('aria-label', UI.newResearcher);
                const inp = el('input', 'sk-code-input sk-name-input'); inp.type = 'text'; inp.maxLength = 16; inp.placeholder = UI.newResearcher;
                inp.setAttribute('aria-label', UI.newResearcher);
                const msg = el('p', 'sk-j-small sk-code-msg');
                msg.setAttribute('aria-live', 'polite');
                const key = name => name.trim().normalize('NFC').toLocaleLowerCase('sv');
                const ok = btn(UI.cont, () => {
                    const name = inp.value.trim();
                    if (!name) { inp.focus(); return; }
                    if (slots.some(s => key(s.label) === key(name))) {
                        msg.textContent = UI.researcherTaken;
                        inp.focus();
                        inp.select();
                        return;
                    }
                    closePanel();
                    onNew(name);
                }, 'primary');
                inp.addEventListener('input', () => { msg.textContent = ''; });
                inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } });
                const row = el('div', 'sk-btn-row');
                row.append(ok, btn(UI.cancel, closePanel));
                c.append(inp, msg, row);
                inp.focus();
            }, 'quiet'));
            c.append(btn(UI.close, closePanel));
        }, { kind: 'slots', onClose: () => trigger?.focus({ preventScroll: true }) });
    }

    // ---------------------------------------------------------------------------
    // Drawing overlay: Alva's pencil (prologue strokes, the final stroke)
    // ---------------------------------------------------------------------------
    const drawing = createDrawing(root, { host, words: DRAWING, onPencil: handlers.onPencil, onUiSound: handlers.onMenuSound });
    const draw = opts => drawing.draw(opts);

    // ---------------------------------------------------------------------------
    return {
        root, hud, controls, stickZone, stickBase, stickKnob, hopBtn, actBtn, hideBtn, portrait, speakerName, updateSpeaker,
        say, choice, toast, saveResult, caption: captionShow, pulse, report, ending, journal, book, pauseMenu, settings, title, adventurePicker, slotPicker, draw,
        closePanel, voice,
        // the notebook's own pieces, for another adventure's panels
        openPanel, button: btn, art, tape, icon,
        panelOpen: () => panel.classList.contains('on'),
        dialogueOpen: () => !!dlgResolve,
        speaker: () => speaker,
        advance,
        setPencils(n, total, region = '') {
            pencilCount.textContent = total ? UI.pencilBadge(n, total) : '';
            pencilCount.title = UI.pencilRegion(region || UI.pencils, n, total);
            pencilCount.setAttribute('aria-label', pencilCount.title);
        },
        setContext(label, hidden, holdToHide = false, repeatPush = false) {
            controlFace(actBtn, controlArt.get(label) || 'star', label || UI.interact);
            const showHold = !!(repeatPush && label && !hidden);
            if (showHold !== actBtn.hasAttribute('data-hold')) {
                if (showHold) actBtn.dataset.hold = UI.pushHold;
                else delete actBtn.dataset.hold;
                actBtn.title = showHold ? UI.pushHelp : UI.interactHelp;
            }
            const disabled = !label || !!hidden;
            if (actBtn.disabled !== disabled) actBtn.disabled = disabled;
            controlFace(hopBtn, hidden ? 'sun' : 'leap', hidden ? UI.show : UI.hop);
            controlFace(hideBtn, 'shell', hidden ? UI.hidden : UI.hide);
            const help = holdToHide ? UI.hideHoldHelp : UI.hideHelp;
            if (hideBtn.title !== help || hideBtn.getAttribute('aria-pressed') !== String(!!hidden)) {
                hideBtn.title = help;
                hideBtn.setAttribute('aria-pressed', String(!!hidden));
                if (hidden) hideBtn.setAttribute('aria-label', UI.hidden + '. ' + (holdToHide ? UI.release : UI.show));
                else hideBtn.removeAttribute('aria-label');
            }
        },
        /** { key, label, at: { x, y } } shows the note above that screen point; null hides it. */
        keyPrompt(prompt) {
            if (!prompt?.at || !prompt.label) { keyNote.classList.remove('on'); return; }
            if (keyCap.textContent !== prompt.key) keyCap.textContent = prompt.key;
            const label = prompt.repeatPush ? UI.pushAction : prompt.label;
            if (keyLabel.textContent !== label) keyLabel.textContent = label;
            const who = prompt.who || null;
            if (who !== keyWho) {
                keyWho = who;
                const face = who ? portrait(who) : null;
                keyFace.replaceChildren(...[face].filter(Boolean));
                keyNote.classList.toggle('with-face', !!face);
            }
            const w = root.clientWidth || window.innerWidth;
            const x = Math.max(70, Math.min(w - 70, prompt.at.x));
            let y = Math.max(64, prompt.at.y);
            // a thought bubble over the head covered the note (5 November): then the note sits just above the
            // bubble, or under it if there is no room above
            const think = root.querySelector('.sk-think.on');
            // (the page is measured only when something may be in the way, and the top bar at most four times a second:
            // this runs every frame, and reading layout every frame slows a phone)
            const near = y < 64 + 150;
            if (think || near) {
                const o = root.getBoundingClientRect(), nh = keyNote.offsetHeight || 30, nw = keyNote.offsetWidth || 120;
                const hits = (r) => x + nw / 2 > r.left - o.left - 4 && x - nw / 2 < r.right - o.left + 4 && y > r.top - o.top - 4 && y - nh < r.bottom - o.top + 4;
                if (think) {
                    const t = think.getBoundingClientRect(), tt = t.top - o.top, tb = t.bottom - o.top;
                    if (hits(t)) y = tt - 6 - nh >= 56 ? tt - 6 : tb + 6 + nh;
                }
                // nor under the goal note or the round buttons along the top: in landscape the note covered the prompt
                // right over the sköldhäst's head, so a child never saw what E does there (6 November)
                if (near) {
                    const now = performance.now();
                    if (!topBar || now - topBar.t > 250) topBar = { t: now, rects: [...root.querySelectorAll(TOP_BAR)].map(el => el.getBoundingClientRect()).filter(r => r.width && r.top - o.top < 140) };
                    for (const r of topBar.rects) if (hits(r)) y = r.bottom - o.top + 6 + nh;
                }
            }
            keyNote.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
            keyNote.classList.add('on');
        },
        showControls(on) { controls.classList.toggle('off', !on); hud.classList.toggle('off', !on); keyNote.classList.toggle('off', !on); },
        setBigText(on) { root.classList.toggle('big-text', !!on); },
        destroy() { drawing.destroy(); root.remove(); }
    };
}
