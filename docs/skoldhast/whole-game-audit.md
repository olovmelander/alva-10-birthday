# Sköldhästen • From the first splash to the last star

Audit and improvement plan against `main` at `1439d63`. Includes the ending of Kapitel 3 in *Havet mellan sidorna* and the end of the series in *De försvunna stjärnorna*. Spoilers follow.

## Priorities

| Order | What a player should experience | How to tell it works |
| --- | --- | --- |
| 1. Finish the story | A completed drawing stays completed after closing the game. A returning player can still see the last scene. | Interrupt the tenth star, the return of the lights, the constellation, Klo's gift and the desk. Check which lines, actions and places come back. |
| 2. Make the pictures tell the same story | Count ten stars from the forest to Nova. Follow the constellation the player made from the crater to the notebook, paper and window. See the gift come home. | Count the stars, compare the direction of the head and the join at the neck, and check the view through the window at phone size. |
| 3. Protect player control | A child can see every numbered dot, turn a phone and keep drawing. Help, sound, larger type and reduced motion still work. | Trace with a pointer, turn the screen, try the assisted drawing, and check both the HUD and the rendered sky. |
| 4. Give each world its own light | Keep the rough pencil marks, blank paper, Alva's outline clouds, and the difference between playable and distant scenery. Reserve the strongest change of light for a consequence of play. | Compare the shore before and after the splash, the forest in rain and moonlight, space before and after Suddet's new job. |
| 5. Verify the whole journey | The ticket still loads the game on demand, both route orders work, permanent unlocks survive, and exploration is still playable. | Run the three story robots and the browser checks. Inspect portrait, landscape and desktop pictures. |

## Story threads to protect

- **Havet mellan sidorna.** The frozen wave is a promise. Follow the two map pieces in either order, Kartväktaren's reason for folding the coast, the pencil repair, the small test wave and finally PLASK on the hooves. Keep Klo's folded sign and Alva's words. His optional thought about a forgotten eraser on the Moon sets up the last joke.
- **Den magiska skogen.** Fear of the dark makes the storm understandable. Hatching needs the nest, Mira's moon and the return of light. Klo takes the lantern that shines in still claws. The children, Lilla Klo and the cloud are the reason the next blackout matters.
- **De försvunna stjärnorna.** The crooked rocket fin works. The first attempt in the fog hurts. Klo's lantern works in stillness, the shell gets past the last bridge, and the gallop redraws the hero. Alva takes responsibility for the first star. Suddet makes the Milky Way, Nova catches everyone, and the hooves repair the Moon. The player gets to keep the crooked star. The gift, rewritten notes, answer to Klo's question and the window should each be visible in turn.

## Findings and changes

| Part of the game | Finding | Change or decision |
| --- | --- | --- |
| Ticket, notebook and controls | The existing ticket defers this game's assets. The notebook and pencil art already establish a clear visual identity. | Kept the ticket, first names, Swedish script, recorded performances, hint levels and permanent unlocks. No new asset bundle. |
| Kapitel 1 | Klo's hiding lesson establishes the shell as a way to investigate. The stopped wave must stay stopped while the player learns this. | Kept the opening composition and freeze. Fixed a shared drawing fault where a guide returning to the first dot could lose the entire outline. |
| Kapitel 2 | Both orders of the map search matter. Small pools and the reflected puzzle answers have a mechanical purpose. | Added overlapping bands of underwater light and curved highlights on the sand. Kept them away from the cave entrance and left the mirror and puzzle surfaces alone. |
| Kapitel 3 | The test wave already gives the player proof before the keeper unfolds the coast. The evening could read as a change of paper colour alone. In portrait the end of Alva's handwritten title was cut off. | After the splash, the original sun drops between two headlands and catches on the water. The handwritten title now fits beside the muzzle. The pencil count and the disabled button for calling Klo disappear during the farewell. Daylight and the controls return for Signe's race. |
| Flodstranden and the forest | Six gold stars in the world became five crosses on paper. Some disappeared behind trees. A later scene depends on ten missing lights. | Shared ten five-pointed stars between the clearing and the sheet. The large star lights first and remains the source of the shooting star. The reeds frame the family. Saplings leave sky above them. |
| Kristallgrottan and Åsktoppen | The lantern and the three ringing plates need visibly different results. A player can visit the cloud early. | The taller crystals throw blue, lilac and pink light onto the far wall when the plates have been solved. Kept the unlit cave dark and preserved the cloud-first route. |
| Moon, constellations, ring, white hole and Milky Way | The sky had a visible jump in the scrolling texture. A star handed in by Suddet could appear twice until the next load. | Added layered pencil washes, a denser band of stars with a dark channel, cool crater shadows and a lit lip. Smoothed sky movement and made the extra star follow its saved state. |
| The crater | Everyone celebrated before the lights landed. Nova's dome refilled during their flight. A numbered starting point could hide behind the instructions. | Nova releases the lights, the dome empties, then the horse counts them. Dots use the real toolbar and action bounds. One set of numbers stays aligned with the lights. The card sits below the group on wide screens. |
| The last drawing and gift | A zigzag had to carry the line about hooves and shell. The paper and the window showed different shapes. The telescope was mostly left to the words. | The ten points now reveal a galloping Sköldhästen with a plated green shell. The paper and window repeat its pose and neck join. Klo receives the same brass telescope seen on the hill at home. Tukankrabban and Lilla Klo are there to meet him. Upright phones show the full page under the window. |
| Closing and continuing | A return could ask for a completed drawing or hatching again, or skip the last page entirely. | The forest and space endings now remember completed actions and an unfinished desk scene. Completion still unlocks immediately. Existing completed saves return to free play. The first adventure keeps its established beach return. |

### Why the last chapter works

Klo asks whether the hero is a horse or a turtle. A player has already needed both the gallop and the shell by the time the ten points answer him. That is why the outline waits until the drawing is finished. Alva's crooked star stays crooked. The shell follows her dots, and Mira's even more crooked rocket appears on the paper. The picture carries the answer with the sound off.

Suddet's apology matters twice. First he has taken Klo's notes, then we learn he was trying to put the star right. He makes a path home and gets a place in the pencil case. Klo writes in ink, Nova thanks the group in her own way and the forgotten eraser joke lands on “Jag är inte glömd längre.” The window lets the child see what remains after the pencils stop moving.

The earlier eraser thought is optional. The last exchange explains the joke on its own. Keep the optional line as a reward for curious players. Test whether children who missed it understand the exchange before adding more narration.

## What to improve next

1. **Watch a first play with sound off and a second with voices on.** Observe the first turn toward the pool, the kelp fold, the fog and the final bridge. Record which clue the player looked at before asking for help. Change one cue at a time where several players get stuck. Check whether they can explain the wave, the cloud's fear and what Suddet was trying to do.
2. **Test the emotional timing on real phones.** Start just before the third bite of the Moon. Check whether the player recognizes their own outline, sees Klo receive his gift and notices the new rocket before the window lights up. Measure how long each picture remains readable with larger text and the recorded voice. Retain the player's ability to advance a line.
3. **Profile the busiest scenes on a lower-powered phone.** Record frame times and memory at the cave, ring, full sky, return to the desk and after three consecutive replays. Compare normal and reduced motion. Cull distant decoration first if necessary. Keep all ten drawing targets and the readable character silhouettes.
4. **Run an accessibility and recovery pass on hardware.** Try a left-handed moon, a pencil lift at dot nine, rotating with a finger down, a controller disconnect and an operating-system interruption during the gift. Verify that help, reading order and saved progress survive. Retest the beach race, the hatchlings and the eighth space secret after completing the adventures.

## Visual review

Each sheet uses eight browser captures in reading order. The first four show the kelp, beach, lit crystals and moonlit nest. The last four show the ten dots, the constellation, Klo's telescope and the last page. Scenic captures use staged game states. The finale captures advance real dialogue from a save. Some use reduced motion to hold the composition still.

[Phone upright](shots/whole-game/390x844.webp) · [Phone on its side](shots/whole-game/844x390.webp) · [Desktop](shots/whole-game/1440x900.webp) · [Before and after](shots/whole-game/compare.webp)

## Verification

- **All 528 automated tests passed.** The original 519 passed before the changes. Nine new checks cover interrupted endings, story order, drawing geometry and the evening light. Full runs use the simulation and include both map orders, alternate forest routes, exploration, unlocks, old saves and the voice catalogue.
- **The ticket and the coast.** All five Chromium launch checks passed. The same 131 files load before play. With the project’s gzip estimate the opening grew by 2,445 bytes to 2.39 MB, within its 10 MB budget. A browser run at the coast traced the repair, rotated the screen, reached PLASK and the desk, and returned to free play with reduced motion.
- **The forest.** The moon and star visibility checks passed on upright and sideways phone screens. Both have ten rendered stars. The visibility test requires at least nine to be discernible against the scenery. At 1440×900 a keyboard replay from a save reached the nest, both drawing prompts, the hatchlings, the desk and free play. It checked the speaker markers against each line, the end of the storm and the saved completion.
- **The Moon and the last page.** Chromium reached Suddet’s erasure of the hero. A separate browser run joined all ten stars with a pointer across 667×375, 390×844, 1440×900 and 844×390 without losing progress between strokes. A replay from a crater save used drawing assistance and reached the telescope, desk, window and ending.
- **Limits.** The browser checks use selected scenes and saved games. A reload during an unfinished drawing starts that drawing over. Physical phone performance, screen readers and first-time players’ understanding of the ending still need direct testing.
