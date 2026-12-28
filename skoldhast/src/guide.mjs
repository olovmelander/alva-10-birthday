/*
 * Sköldhästen – guidance: what to do next, and why something did not work.
 *
 *   const guide = createGuide(uiRoot, { img, heroScreen, onGoalTap });
 *   guide.goal(text)            // the current goal as a small note at the top ('' hides it)
 *   guide.hint(text, who)       // a non-blocking speech bubble (Klo's hint when you are stuck)
 *   guide.think(text)           // a thought bubble beside the sköldhäst's head (why it refused)
 *   guide.tip(text, { at })     // a one-off tip card; at = 'stick' | 'act' | 'hide' | 'journal' | 'klo' points at that control
 *   guide.context(cue)         // current task instruction and progress, from guidance-state.mjs
 *   guide.update()              // each frame: keeps the bubbles in place
 *   guide.show(on)              // hide everything during cutscenes and the table
 *
 * Nothing here blocks play or changes the game; the words come from content/sv.mjs.
 * heroScreen() returns { x, y, scale, facing } in page pixels (y at the middle of the body).
 * The goal note and the hint share a column at the top, so they never overlap; the ui's
 * toasts read --sk-guide-free (set here) to start below that column.
 */
import { NAMES, UI, KLO_COMPANION } from './content/sv.mjs';

const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HL_PX = 200; // world units per horse length

// A pencil tally lives on the existing goal note. Rebuild only when the
// kind of mark changes. A half-filled crystal means one of its two beats.
const stamps = {
    hoof: 'M6 17 C0 11 2 3 10 2 C18 2 20 12 14 17 L11 15 C16 9 13 6 10 6 C6 6 5 11 9 15 Z',
    gem: 'M3 7 L7 3 L14 3 L18 7 L10 18 Z M3 7 L18 7 M7 7 L10 18 L13 7',
    star: 'M10 1 L13 7 L19 7 L14 12 L15 18 L10 15 L4 18 L5 12 L1 7 L8 6 Z'
};

function createFeedback(goal) {
    const row = el('span', 'sk-tally'), label = el('span', 'sk-tally-label');
    const ink = el('span', 'sk-tally-ink'), count = el('span', 'sk-tally-count');
    ink.setAttribute('aria-hidden', 'true');
    row.append(label, ink, count);
    row.hidden = true;
    goal.appendChild(row);
    let kind = '', last = -1;
    return function feedback(task) {
        if (!task || !task.total) { if (!row.hidden) row.hidden = true; return; }
        const { stamp, total, value, phase } = task;
        if (row.hidden) row.hidden = false;
        if (label.textContent !== task.label) label.textContent = task.label;
        const key = stamp ? stamp + total : phase || 'line';
        if (kind !== key) {
            kind = key; last = -1;
            // Phase clocks always drain. Untimed actions fill as the player makes progress.
            if (phase) row.dataset.phase = phase;
            else delete row.dataset.phase;
            ink.classList.toggle('marks', !!stamp);
            ink.replaceChildren();
            if (stamp) {
                for (let i = 0; i < total; i++) {
                    const mark = el('span', 'sk-tally-mark');
                    const path = stamps[stamp];
                    mark.innerHTML = `<svg viewBox="0 0 20 20" fill="none" stroke="#525043" stroke-linejoin="round" stroke-width="1.45"><path d="${path}"/><path class="fill" d="${path}" fill="currentColor"/></svg>`;
                    ink.appendChild(mark);
                }
            } else ink.appendChild(el('span', 'sk-tally-stroke'));
            count.classList.toggle('sr-only', !stamp && !phase);
        }
        const v = clamp(value, 0, total), level = stamp ? v : Math.round(100 * v / total);
        if (phase) {
            const seconds = Math.ceil(v) + ' s';
            if (count.textContent !== seconds) count.textContent = seconds;
        }
        if (level === last) return;
        last = level;
        if (stamp) {
            for (let i = 0; i < total; i++) {
                ink.children[i].style.setProperty('--blank', (1 - clamp(v - i, 0, 1)) * 100 + '%');
            }
            count.textContent = Math.floor(v) + '/' + total;
        } else {
            ink.firstChild.style.transform = 'scaleX(' + level / 100 + ')';
            if (!phase) count.textContent = level + '%';
        }
    };
}

export function createGuide(root, { img, portrait, speakerName = (who) => NAMES[who] || '', heroScreen, onGoalTap, onDismissHelp, voice = null } = {}) {
    // a recorded line keeps its bubble up until it has been said
    const heardFor = (who, text, ms) => Math.max(ms, (voice?.seconds(who, text) || 0) * 1000 + 800);
    const layer = el('div', 'sk-guide');
    root.appendChild(layer);
    const top = el('div', 'sk-guide-top');
    layer.appendChild(top);

    // --- the goal note ---------------------------------------------------------------
    const goalEl = el('button', 'sk-goal empty');
    goalEl.type = 'button';
    const goalLabel = el('span', 'sk-goal-label', UI.goalLabel);
    const goalText = el('span', 'sk-goal-text');
    goalEl.append(goalLabel, goalText);
    const feedback = createFeedback(goalEl);
    goalEl.addEventListener('click', () => onGoalTap?.());
    top.appendChild(goalEl);
    let goalNow = '';

    // --- Klo's hint bubble --------------------------------------------------------------
    const hintEl = el('div', 'sk-hintbubble');
    hintEl.setAttribute('role', 'status');
    hintEl.setAttribute('aria-live', 'polite');
    const hintFace = el('span', 'sk-hint-face');
    if (img && !portrait) hintFace.style.backgroundImage = `url("${img('ui-claw')}")`;
    let hintSpeaker = null;
    const hintBody = el('span', 'sk-hint-body');
    const hintWho = el('span', 'sk-hint-who');
    const hintText = el('span', 'sk-hint-text');
    hintBody.append(hintWho, hintText);
    hintEl.append(hintFace, hintBody);
    hintEl.addEventListener('click', () => hide(hintEl));
    top.appendChild(hintEl);

    // --- the thought bubble -------------------------------------------------------------
    const thinkEl = el('div', 'sk-think');
    thinkEl.setAttribute('aria-live', 'polite');
    const thinkText = el('span', 'sk-think-text');
    const dotA = el('i', 'sk-think-dot a'), dotB = el('i', 'sk-think-dot b');
    thinkEl.append(thinkText, dotA, dotB);
    layer.appendChild(thinkEl);

    // --- the tip card -----------------------------------------------------------------------
    const tipEl = el('div', 'sk-tip');
    tipEl.setAttribute('role', 'status');
    const tipText = el('span', 'sk-tip-text');
    tipEl.append(el('span', 'sk-tip-icon', '✎'), tipText);
    layer.appendChild(tipEl);
    let tipAt = null;

    // Persistent contextual help sits beside the controls. Its visibility is
    // derived each frame, never a saved tip flag or a timer. Updating text and
    // progress does not measure layout or announce every progress increment.
    const contextEl = el('div', 'sk-context-guide');
    contextEl.hidden = true;
    const contextText = el('span', 'sk-context-text');
    contextText.setAttribute('role', 'status');
    contextText.setAttribute('aria-live', 'polite');
    const contextControl = el('span', 'sk-context-control');
    const contextProgress = el('div', 'sk-context-progress');
    const contextLabel = el('span', 'sk-context-progress-label');
    const contextMeter = el('progress', 'sk-context-meter');
    contextProgress.append(contextLabel, contextMeter);
    contextEl.append(contextText, contextControl, contextProgress);
    let dismissHelp = null;
    if (onDismissHelp) {
        dismissHelp = el('button', 'sk-help-dismiss', KLO_COMPANION.ui.hideHelp);
        dismissHelp.type = 'button'; dismissHelp.addEventListener('click', () => onDismissHelp());
        contextEl.appendChild(dismissHelp);
    }
    layer.appendChild(contextEl);
    let contextNow = '', progressNow = '', contextSide = 'right';
    function placeContext() {
        if (contextEl.hidden || window.innerWidth <= window.innerHeight) return;
        const x = heroScreen?.()?.x, width = window.innerWidth;
        if (!Number.isFinite(x)) return;
        // Keep the note on the spare side of the camera. Hysteresis prevents
        // side flicker during small turn-arounds; no DOM measurements per frame.
        const next = contextSide === 'right' && x > width * .55 ? 'left'
            : contextSide === 'left' && x < width * .45 ? 'right' : contextSide;
        if (next !== contextSide) { contextSide = next; contextEl.dataset.side = next; }
    }
    function context(cue) {
        if (dismissHelp) dismissHelp.hidden = !cue?.requested;
        const mission = cue?.thread?.mission;
        if (mission && goalLabel.textContent !== mission) { goalLabel.textContent = mission; freeTop(); }
        const show = !!cue?.instruction && (!!cue.action || !!cue.progress);
        contextEl.hidden = !show;
        if (!show) { contextNow = ''; progressNow = ''; contextText.textContent = ''; return; }
        const key = [cue.key, cue.instruction, cue.controlText].join('|');
        if (key !== contextNow) {
            contextNow = key;
            contextEl.dataset.action = cue.action || '';
            contextEl.dataset.state = cue.state;
            if (contextText.textContent !== cue.instruction) contextText.textContent = cue.instruction;
            contextControl.textContent = cue.controlText;
            contextControl.hidden = !cue.controlText;
        }
        const pr = cue.progress;
        contextProgress.hidden = !pr;
        if (pr) {
            const value = Math.round(clamp(pr.value / pr.total, 0, 1) * 100);
            const key = [value, pr.label].join('|');
            if (key !== progressNow) {
                progressNow = key;
                contextLabel.textContent = pr.label;
                contextMeter.max = 100; contextMeter.value = value;
                contextMeter.setAttribute('aria-label', pr.label);
            }
        } else progressNow = '';
    }

    const timers = new Map();
    function showFor(node, ms, after) {
        clearTimeout(timers.get(node));
        node.classList.remove('on');
        void node.offsetWidth; // restart the entry animation
        node.classList.add('on');
        if (ms) timers.set(node, setTimeout(() => { node.classList.remove('on'); after?.(); }, ms));
    }
    function hide(node) { clearTimeout(timers.get(node)); node.classList.remove('on'); if (node === hintEl) hintDone(); }
    function hintDone() { top.classList.remove('hinting'); freeTop(); }

    let shown = true, thinking = false;
    const box = () => layer.getBoundingClientRect();
    /** how far down the goal note and the hint reach (px from the top of the layer; layout boxes, so
     *  the note's drop-in animation can't make it look shorter than it is) */
    function stackBottom() {
        if (!shown) return 0;
        let b = 0;
        for (const n of [goalEl, hintEl]) {
            if (n === hintEl && !n.classList.contains('on')) continue;
            if (n.offsetHeight) b = Math.max(b, top.offsetTop + n.offsetTop + n.offsetHeight);
        }
        return b;
    }
    // let the ui's toasts start below the note and the hint
    function freeTop() {
        const b = stackBottom();
        if (b > 0) root.style.setProperty('--sk-guide-free', Math.round(b + 10) + 'px');
        else root.style.removeProperty('--sk-guide-free');
    }
    // Resizing, font loading and moving Klo's hint to the free side can wrap
    // another line. Keep the toast clearance in sync without a layout read
    // on every simulation frame.
    const topSize = typeof ResizeObserver === 'function' ? new ResizeObserver(freeTop) : null;
    topSize?.observe(top);

    // --- placing the tip next to the control it is about ------------------------------------
    const anchors = {
        stick: () => root.querySelector('.sk-stick-base'),
        act: () => root.querySelector('.sk-act'),
        hide: () => root.querySelector('.sk-hide'),
        journal: () => root.querySelector('.sk-journal-btn'),
        klo: () => root.querySelector('.sk-klo-call')
    };
    function placeTip() {
        const r = box();
        const W = r.width, H = r.height;
        const tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
        const a = tipAt && anchors[tipAt]?.();
        const q = a?.getBoundingClientRect();
        let x, y, pt = '', ax = 0;
        if (q && q.width && tipAt === 'stick' && W > H) {
            // a short landscape screen: beside the stick, low over the ground
            x = q.right - r.left + 10; y = q.top - r.top + q.height / 2 - th / 2; pt = 'pt-left';
        } else if (q && q.width && tipAt === 'stick') {
            x = q.left - r.left + q.width / 2 - 34; y = q.top - r.top - th - 6; pt = 'pt-down'; ax = 34;
        } else if (q && q.width && (tipAt === 'act' || tipAt === 'hide')) {
            x = q.left - r.left - tw - 14; y = q.top - r.top + q.height / 2 - th / 2; pt = 'pt-right';
            if (x < 10) {
                // a narrow screen: above the buttons, pointing down at this one
                const btns = root.querySelector('.sk-btns')?.getBoundingClientRect();
                x = q.left - r.left + q.width / 2 - tw + 40; ax = tw - 40;
                y = Math.min(q.top, btns?.top ?? q.top) - r.top - th - 12; pt = 'pt-down';
            }
        } else if (q && q.width && (tipAt === 'journal' || tipAt === 'klo')) {
            x = q.left - r.left; y = Math.max(q.bottom - r.top, stackBottom()) + 12; pt = 'pt-up'; ax = q.width / 2;
        } else {
            // no control to point at: low in the middle, clear of the buttons
            const land = W > H;
            x = W / 2 - tw / 2;
            y = land ? H - th - Math.max(14, H * 0.05) : Math.min(H * 0.8, H - 200) - th;
        }
        const cx = clamp(x, 10, W - tw - 10), cy = clamp(y, 10, H - th - 10);
        tipEl.style.transform = `translate(${Math.round(cx)}px, ${Math.round(cy)}px)`;
        tipEl.classList.remove('pt-down', 'pt-right', 'pt-up', 'pt-left');
        if (pt) {
            tipEl.classList.add(pt);
            if (pt === 'pt-right' || pt === 'pt-left') tipEl.style.setProperty('--a', Math.round(th / 2 - 8) + 'px');
            else tipEl.style.setProperty('--a', Math.round(clamp(x - cx + ax - 8, 12, tw - 28)) + 'px');
        }
    }

    // --- Klo's hint on a short landscape screen: in the top band, on the side away from the sköldhäst -----------
    let hintKey = '';
    function placeHint() {
        const r = box();
        const short = r.width > r.height && r.height <= 520;
        let side = '', width = 0;
        if (short) {
            const s = heroScreen?.();
            if (s) {
                const sc = (s.scale || 0.8) * HL_PX;
                const headX = s.x - r.left + (s.facing || 1) * 0.3 * sc, headTop = s.y - r.top - 0.6 * sc;
                // only when the head is up in the band the hint uses: then beside it, in the wider free side
                if (headTop < 140) {
                    const left = headX - 0.55 * sc - 62 - 10, right = r.width - 62 - (headX + 0.55 * sc) - 10;
                    const room = Math.max(left, right);
                    if (room >= 250) { side = right >= left ? 'right' : 'left'; width = Math.min(520, room); }
                }
            }
        }
        const key = side + Math.round(width / 20);
        if (key === hintKey) return;
        hintKey = key;
        hintEl.style.alignSelf = side === 'left' ? 'flex-start' : side === 'right' ? 'flex-end' : '';
        hintEl.style.width = side ? Math.round(width) + 'px' : '';
        hintEl.style.marginLeft = side === 'left' ? '62px' : '';
        hintEl.style.marginRight = side === 'right' ? '62px' : '';
    }

    // --- the thought bubble: above the head, or beside it when the sky is taken ----------------
    function placeThink() {
        const s = heroScreen?.();
        if (!s) return;
        const r = box();
        const W = r.width, H = r.height;
        const sc = (s.scale || 0.8) * HL_PX, f = s.facing || 1;
        const headX = s.x - r.left + f * 0.32 * sc, headY = s.y - r.top - 0.42 * sc;
        const bw = thinkEl.offsetWidth, bh = thinkEl.offsetHeight;
        const minTop = stackBottom() + 8;
        // the dots aim just above the head (0.34 lengths): the bubble keeps clear of that point at every zoom (at
        // 1440×900 a fixed 34 px put the aim inside the bubble, and the dots sat on its words)
        const aimUp = 0.34 * sc;
        let x = headX - f * 0.2 * sc - bw / 2, y = headY - Math.max(34, aimUp + 26) - bh;
        if (y < minTop) {
            // no room above: behind the head (so the thing it refused stays in view), or in front if the edge is near
            y = Math.max(minTop, headY - bh * 0.7);
            x = f > 0 ? headX - 0.62 * sc - bw : headX + 0.62 * sc;
            if (x < 8 || x + bw > W - 8) x = f > 0 ? headX + 0.3 * sc : headX - 0.3 * sc - bw;
        }
        // the touch buttons (Använd, Hoppa, Göm dig) hold the lower right: never over them (with Större text the
        // goal note is taller, the bubble moves beside the head, and it landed on "Prata")
        const btns = root.querySelector('.sk-btns')?.getBoundingClientRect();
        if (btns?.width && x + bw > btns.left - r.left - 6 && x < btns.right - r.left && y + bh > btns.top - r.top - 6) {
            const left = headX - 0.62 * sc - bw; // beside the head on the far side from the buttons, so the sköldhäst stays in view
            x = left >= 8 ? left : btns.left - r.left - bw - 10;
        }
        x = clamp(x, 8, W - bw - 8); y = clamp(y, Math.min(minTop, H - bh - 8), H - bh - 8);
        // A spoken thought must stay readable above the horse. If the action
        // card crosses it, borrow the goal's space on a tall screen. Otherwise
        // let the instruction wait. Offsets ignore the shift, so it cannot flicker.
        if (!contextEl.hidden) {
            const left = contextEl.offsetLeft, start = contextEl.offsetTop, height = contextEl.offsetHeight;
            const crosses = x + bw + 6 > left && x < left + contextEl.offsetWidth + 6 &&
                y + bh + 6 > start && y < start + height + 6;
            const slot = Math.max(76, top.offsetTop);
            const fits = crosses && H > W && slot + height + 6 <= y;
            layer.classList.toggle('sk-borrow-goal', fits);
            layer.classList.toggle('sk-defer-help', crosses && !fits);
            if (fits) contextEl.style.setProperty('--sk-help-shift', (slot - start) + 'px');
        }
        thinkEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        // two little dots from the bubble towards the head, the last one just above it (aimed at the head itself, the
        // small dot sat on the sköldhäst's forehead, 6 November)
        const aimX = headX, aimY = headY - aimUp;
        // (squeezed against the top bar, the bubble can still cover the aim: then no dots rather than dots on the words)
        const covered = aimX > x - 4 && aimX < x + bw + 4 && aimY > y - 4 && aimY < y + bh + 4;
        dotA.style.visibility = dotB.style.visibility = covered ? 'hidden' : '';
        const cx = x + bw / 2, cy = y + bh / 2, dx = aimX - cx, dy = aimY - cy;
        const k = Math.min(dx ? Math.abs(bw / 2 / dx) : Infinity, dy ? Math.abs(bh / 2 / dy) : Infinity, 1);
        const ex = cx + dx * k, ey = cy + dy * k;
        const put = (n, t, size) => { n.style.transform = `translate(${Math.round(ex + (aimX - ex) * t - x - size / 2)}px, ${Math.round(ey + (aimY - ey) * t - y - size / 2)}px)`; };
        put(dotA, 0.3, 14); put(dotB, 0.66, 8);
    }

    return {
        context, feedback,
        /** `label` replaces the small "Mål" heading (the mission above the story's next purpose). */
        goal(text, label = null) {
            const t = text || '', head = label || UI.goalLabel;
            if (t === goalNow && goalLabel.textContent === head) return;
            goalNow = t;
            goalLabel.textContent = head;
            goalText.textContent = t;
            goalEl.classList.toggle('empty', !t);
            if (t) { goalEl.classList.remove('new'); void goalEl.offsetWidth; goalEl.classList.add('new'); }
            freeTop();
        },
        hint(text, who = 'klo', ms = 7000) {
            if (!text) return;
            if (hintSpeaker !== who && portrait) hintFace.replaceChildren(...[portrait(who)].filter(Boolean));
            hintSpeaker = who;
            hintWho.textContent = speakerName(who, text);
            hintText.textContent = text;
            hintEl.className = 'sk-hintbubble who-' + who;
            top.classList.add('hinting');
            voice?.play(who, text, 'aside');
            showFor(hintEl, heardFor(who, text, ms), hintDone);
            placeHint();
            freeTop();
        },
        speaker: () => shown && hintEl.classList.contains('on') ? hintSpeaker : null,
        think(text, ms = 2600) {
            if (!text) return;
            thinkText.textContent = text;
            thinking = true;
            voice?.play('horse', text, 'aside');
            showFor(thinkEl, heardFor('horse', text, ms), () => { thinking = false; });
            placeThink();
        },
        tip(text, { at = null, ms = 6500 } = {}) {
            if (!text) return;
            tipText.textContent = text;
            tipAt = at;
            // the stick is invisible at rest: show it faintly while a tip points at it ("Dra spaken …")
            const stick = at === 'stick' ? anchors.stick() : null;
            stick?.classList.add('idle');
            showFor(tipEl, ms, () => { tipAt = null; stick?.classList.remove('idle'); });
            placeTip();
        },
        /** each frame while playing */
        update() {
            if (!shown) return;
            placeContext();
            if (thinking) placeThink();
            if (tipEl.classList.contains('on')) placeTip();
            if (hintEl.classList.contains('on')) placeHint();
        },
        show(on) {
            on = !!on;
            if (on === shown) return;
            shown = on;
            layer.classList.toggle('off', !on);
            freeTop();
        },
        clear() { feedback(null); hide(hintEl); hide(thinkEl); hide(tipEl); anchors.stick()?.classList.remove('idle'); thinking = false; context(null); },
        destroy() { topSize?.disconnect(); for (const t of timers.values()) clearTimeout(t); root.style.removeProperty('--sk-guide-free'); layer.remove(); }
    };
}
