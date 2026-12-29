// Rendering can run faster than the fixed simulation. Keep action edges until a
// simulation step can consume them; menu/pause transitions explicitly clear them.
export function createPressQueue() {
    let pending = {};
    return {
        push(edges) {
            for (const key of ['hop', 'act', 'duck', 'hide', 'hideUp', 'tapHero', 'neigh']) if (edges[key]) pending[key] = true;
        },
        consume() { const edges = pending; pending = {}; return edges; },
        clear() { pending = {}; }
    };
}

/** One press always gives one action. Only a successful push can repeat.
 * Allow the small gap while the horse follows the object to its next position.
 * A new player (including after a restore) has no outstanding press. */
export function stepAction(G, input, hiding) {
    const p = G.player, action = G.context, held = p.pushHold;
    if (input.hop || hiding || p.hidden || p.hideQueued || G.busy || G.inputLock > 0) {
        p.pushHold = null;
        return;
    }
    if (!input.act) {
        if (!held) return;
        const following = !action && p.nudge && p.mode === 'ground';
        if (!input.actHeld || input.x * held.facing < 0 || p.facing !== held.facing ||
            (!following && (!action?.repeatPush || action.id !== held.id))) {
            p.pushHold = null;
            return;
        }
        if (following || G.time < held.next) return;
    }
    p.pushHold = null;
    if (!action) return;
    G.emit('context', { id: action.id });
    action.run();
    if (input.actHeld && action.repeatPush && p.nudge) {
        p.pushHold = { id: action.id, facing: p.facing, next: G.time + (input.act ? 0.48 : 0.32) };
    }
}

/** Only restore pushes along the actual track. The final push can pass the
 * edge by less than one step before the roll, fall or melt is committed. */
export function savedPushX(x, { x0, edge, sunX, step }) {
    if (!Number.isFinite(x)) return null;
    const end = edge ?? sunX;
    const distance = (x - x0) * Math.sign(end - x0);
    return distance >= 0 && distance < Math.abs(end - x0) + step ? x : null;
}
