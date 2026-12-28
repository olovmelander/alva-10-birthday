/* Series entry point. Each adventure owns its runtime; only profiles and
 * settings cross the boundary. Unreleased adventures never load their module. */
import { ADVENTURES, FIRST_ADVENTURE, adventureStatus, previewIds, withPreview } from './adventures.mjs';
import { createSave } from './save.mjs';

export function createGame({ catalogue: shipped = ADVENTURES, saver = createSave(),
    loadRuntime = adventure => import(adventure.module), onClose, onTransition,
    preview = typeof location !== 'undefined' ? previewIds(location.search + location.hash) : [], ...options } = {}) {
    // a previewed adventure (?adventure=2) opens directly, released or not
    const catalogue = withPreview(shipped, preview);
    let current = null, activeAdventure = null, selectedSlot = null;
    let state = 'closed', generation = 0, pending = null, closing = null;

    function eligible(id, slotId) {
        return adventureStatus(id, saver.loadProfile(slotId)?.data, catalogue).playable;
    }

    async function launch(id, slotId) {
        const adventure = catalogue.find(a => a.id === id);
        if (!adventure || !eligible(id, slotId)) return false;
        const token = ++generation;
        state = 'opening';
        const previous = current;
        current = null;
        activeAdventure = null;
        // Close cancels the old story and waits for pending texture loads.
        // Its onClose is ignored because it is no longer the current runtime.
        await previous?.close();
        if (token !== generation) return false;
        const module = await loadRuntime(adventure);
        if (token !== generation) return false;
        const runtime = module.createGame({ ...options, saver, adventureId: id, slotId, preview: preview.includes(id),
            onSlotChange: selected => { selectedSlot = selected; },
            // Retrying a failed runtime must stay on the selected page of the book.
            // A host may navigate away on close, and the previous save may name a different adventure.
            onRestart: () => {
                if (current !== runtime || pending || closing) return;
                return track(launch(id, selectedSlot));
            },
            onChooseAdventure: (next, selected) => {
                switchAdventure(next, selected).catch(err => {
                    console.error('Sköldhästen: adventure', err);
                    close();
                });
            },
            onClose: () => {
                // A failed open can tear down its own renderer. Let the catch below
                // report the error instead of treating cleanup as a request to leave.
                if (current !== runtime || state === 'opening') return;
                current = null; activeAdventure = null; state = 'closed';
                generation++;
                onClose?.({ fromGame: true });
            }
        });
        current = runtime;
        activeAdventure = id;
        selectedSlot = slotId;
        expose();
        try {
            await runtime.open();
        } catch (err) {
            if (current === runtime) current = null;
            await runtime.close();
            if (token === generation) { activeAdventure = null; state = 'closed'; }
            throw err;
        }
        if (token !== generation) { await runtime.close(); return false; }
        state = runtime.state === 'failed' ? 'failed' : 'open';
        if (state === 'open') saver.selectAdventure(slotId, id);
        return true;
    }

    function track(work) {
        pending = work;
        onTransition?.('loading');
        const settle = (result) => {
            if (pending !== work) return;
            pending = null;
            if (closing || state === 'closing') return;
            if (!current) state = 'closed';
            // A runtime with its own WebGL/asset retry card is ready to show.
            onTransition?.(result);
        };
        work.then(() => settle('ready'), () => settle('error'));
        return work;
    }

    async function open() {
        if (closing) await closing;
        if (pending) return pending;
        if (current) return;
        const slotId = selectedSlot || saver.last() || 'alva';
        const profile = saver.loadProfile(slotId)?.data;
        const id = preview[0] && eligible(preview[0], slotId) ? preview[0]
            : eligible(profile?.activeAdventure, slotId) ? profile.activeAdventure : FIRST_ADVENTURE;
        return track(launch(id, slotId));
    }

    async function switchAdventure(id, slotId = selectedSlot || saver.last() || 'alva') {
        // Guard here as well as in the chooser, including direct API calls.
        if (!eligible(id, slotId)) return false;
        if (closing) return false;
        const token = generation;
        if (pending) await pending;
        if (token !== generation || closing) return false;
        if (!eligible(id, slotId)) return false;
        if (current && activeAdventure === id && selectedSlot === slotId) return true;
        return track(launch(id, slotId));
    }

    function close() {
        if (closing) return closing;
        if (state === 'closed' && !pending) return Promise.resolve();
        generation++;
        state = 'closing';
        const runtime = current, work = pending;
        current = null; activeAdventure = null;
        closing = (async () => {
            await runtime?.close();
            try { await work; } catch { /* the caller of open owns its error */ }
            state = 'closed';
            onClose?.();
        })();
        const done = closing;
        done.then(() => { if (closing === done) closing = null; });
        return done;
    }

    function expose() { if (typeof window !== 'undefined') window.__skoldhast = api; }
    const api = { open, close, dispose: close, switchAdventure,
        pause: () => current?.pause(), resume: () => current?.resume(),
        get state() { return state; }, get activeAdventure() { return activeAdventure; },
        get debug() { return current?.debug || {}; }
    };
    expose();
    return api;
}
