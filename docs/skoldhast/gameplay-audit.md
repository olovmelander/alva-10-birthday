# Sköldhästen • Can I see what worked?

Gameplay review of all three adventures. This contains puzzle solutions and ending spoilers. See the [earlier visual and story review](whole-game-audit.md) for the ending, the ten stars and the drawing tools.

Three questions guided this pass. Can a player see which action to try? Can they tell that it worked before the puzzle is over? After a mistake or a break, can they find the next step? The most revealing test was holding the action button with Klo nearby. The game used to offer a conversation for one simulation step between pushes. That was enough to cancel a hold in a real browser, even though a test without a companion passed.

## What to try first

1. **Look for a second try.** Swim away from the lanternfish. The marker should follow the waiting school. Return to the current and hide again.
2. **Listen with the volume down.** Follow the rays on one crystal plate, then look for the next plate. Each lit diamond underfoot represents one fast hoofbeat.
3. **Keep the choice, cut the repetition.** Approach the ice from both sides. A tap on the correct side moves it once. Hold Knuffa, E, Enter or controller X for the long push. Release halfway and walk away. The next conversation should require a fresh press.
4. **Watch the lesson twice.** Ask Nova to repeat the order on a narrow phone. Her lamps and the stones should agree even when she turns around.
5. **Leave room for a run-up.** Back away from the gap to the comet’s resting place. Check the weather strip, run in a clear spell, then try the same trick of backing up in the fog.

## Havet mellan sidorna

| Scene | What the player learns | What was checked or changed |
| --- | --- | --- |
| First meeting and mirror pool | Hide to quiet the water. Come out to move the stone and restore the plank. | The prompt checks whether the horse can really push. The notches count four steps, and a hold stops at the end of the rail. |
| First bridge | Fast hooves draw a dashed line. | The guide reads the live stroke while crossing from the right. It previously read a counter that stayed empty. |
| Seeds, ramps and the long leap | Carry seeds to the missing slopes, adjust the pin and build speed downhill. | The guide follows the next tuft and committed jump. At the middle strip, stand on the left and face right. One press moves the stone. The guide waits for it to clear. The return plank avoids repeating the leap. Both fragment orders remain playable. |
| Lanternfish | Hide upstream and let the current carry the shell. Swimming scatters the fish. | A waiting school stays where it stopped. The guide tracks that position and the 0.8 second reunion. Starting a reunion just before the timeout keeps it alive. |
| Vault and sea fragment | Follow the newly lit passage, settle, emerge and free the fragment. | The entrance opens along with the light. The next cues distinguish reaching, applying pressure and retrieving the loose piece. |
| Three shutters | Gallop on the hollow pier, sink onto the plate and ride the pipe to the rope. | Each latch works independently. The nearby action remains available if another shutter is unfinished. The gallery can still be revisited. |
| Kartväktaren and the last line | Explain the torn map, draw three sections on land, leap and drift across the sea. | The last line fills during each stroke. The sea movement and the final drawing still lead to PLASK. The ending and the return to the beach remain playable. |

## Den magiska skogen

| Scene | What the player learns | What was checked or changed |
| --- | --- | --- |
| Sand and cocoa tree | Dig at the glint. Shake the tree by galloping on the hollow log. | Eight hoofprints count the strong beats. A save after seven needs one more. A gentle crossing still gives feedback. |
| Forest bridge and mushroom | Draw the bridge at speed and use the mushroom as a spring. | The bridge and the high branch have separate hints. The branch egg is reachable without an exact jump from the floor. |
| Rapids, cave and flowers | The shell sinks below the rapids. Stillness opens the flowers that light the cave. | The strip follows the actual 2.5 second wait and fades when movement disturbs the flowers. The lantern and the freed egg are distinct rewards. |
| Beetle and magpie | Wash the ball in the river, dive for the coin and bring it up the branches. | The ball rolls after three pushes. The wrong side gives one reminder. The coin and the trade have different hint sequences. |
| Fallen trunk, vine and crown | Use the long slope, open the return route and find the storm. | The vine remains available after the leap. Visiting the mountain before the crown still reveals the source. |
| Crystal bridge | Land two fast hoofbeats on the indicated plate. Watch for the new target behind you. | A gold spark carries the light to the next plate. With reduced motion, steady rays mark the target. All three plates sparkle together only when complete. Two sockets record the strikes. The goal note shows half a crystal and a saved first strike survives reopening. |
| Lake, gate and spring | Follow the white clue, give the ball one plate and use the shell for the other. Ride the spring. | The gate hint now reaches the submerged plate. The second plate shows its hold time. An open gate prompts collection until the egg is actually picked up. |
| Mountain and nest | Shelter from gusts, draw in the lightning, then use a tailwind to cross. | The note distinguishes waiting for a flash from time left to cross. With ten eggs and the cloud met, the nest takes priority. The moon, hatching and return were checked together. |

## De försvunna stjärnorna

| Scene | What the player learns | What was checked or changed |
| --- | --- | --- |
| Breakfast and the Moon | Push the cereal box, ride Nova’s beam, light the night and drop onto the ledge in the shell. | The single box push stays a single action. The steps to the lookout and return for the rocket fin keep their own clues. |
| Wagon and Orion | Draw the wagon, then remember the middle, left and right stones. | Visa igen asks Nova for a replay after a mistake. Each gold star carries its number only while lit. All three stones fit in portrait during the lesson. Nova’s visible lamps match each signal. A wrong landing still resets the attempt. A broken saved order retains only its correct beginning. |
| Bear and Pip | Finish the bear’s nose and ride the orbit as a shell. | A loose light at Orion no longer hides the bear’s next hint. Both orders of visiting the constellations and the ring reach the same story. |
| Gravel and slingshot | Hide behind ice and follow the pink crumbs into the long orbit. | The first shelter and the choice of orbit have separate hints. The shower timer belongs to the later crossing. |
| Ice and sunlight | Find the frozen star. Push from the shaded side toward the sun. | Facets, a star and a sun mark the object and destination. One hold covers all 19 pushes. The progress strip changes to melting at the boundary. |
| Comet and broken ring | Wait at the resting place, then use a break in the showers to draw the crossing. | The comet’s approach gives way to the weather strip. Backing up onto the resting ledge keeps the relevant hint and timer. |
| Fog and the last bridge | Stay still for Klo’s lantern, gallop over the visible marks and switch to the shell when the bridge is erased. | Hints follow each reveal and drawing. The 2.2 second lantern wait gives feedback. The bridge changes advice after the second refusal. No suggestion to fly the missing rocket. |
| Suddet and the final ride | Approach the crumbs, gallop to redraw the horse, carry Suddet and trust Nova to catch the shell. | Twelve outline sections show progress. The comet, catch, Moon repair and homecoming each keep their own next step. The final drawing and ten stars still complete the story. |

## Evidence

- **544 automated tests passed** with `npm test`. They include simulated full runs, alternate routes, interruptions, the recorded voice inventory and every local hint sequence in the last two adventures. The new checks exercise 21 forest and 25 space sequences, each through three increasing levels.
- **Chromium checks passed** with `node tests/browser/skoldhast-controls.mjs`, `node tests/browser/skoldhast-launch.mjs` and `node tests/browser/skoldhast-puzzles.mjs`. They cover the launcher, keyboard controls, Nova’s visible signal order in portrait and a touch release followed by a keyboard finish in landscape.
- **Staged views** at [390 × 844](shots/gameplay/390x844.webp), [844 × 390](shots/gameplay/844x390.webp) and [1440 × 900](shots/gameplay/1440x900.webp) show the fish, log, crystals, lightning, Orion and ice. These are inspection views of the game with prepared progress.
- **Scope.** The complete runs use fixed-step simulation. The browser checks target specific interactions. Controller tests use simulated input. No physical device or child playtest has been run in this pass.

## Next playtest

1. **Discovery.** Give a new player the crystal cave without an explanation. Watch whether they look back after the first plate lights. Compare the moving trail with the steady cue in reduced motion.
2. **Memory.** Turn down the volume for Orion. Watch whether the player can request a replay on their own and distinguish the three signals. Test in portrait first.
3. **Recovery.** Let the player miss a crossing. Watch what they change on the next try. If they wait correctly but repeatedly run out of room, mark a safe starting spot for the gallop.
4. **Payoff.** After the last bridge, ask what the shell can do that the hooves cannot. After the credits, ask why Suddet now helps. Those answers will say more about the ending than a completion time.
