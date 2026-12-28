# Sköldhästen • Can I come back and finish?

All three adventures reached their endings in the game simulation. The main release risk I found was losing a player's place, particularly on the way home in *De försvunna stjärnorna*. The repairs below keep the puzzles, Swedish dialogue, acting and story order intact.

[The stone before and after](shots/recovery/stone.webp) · [Portrait screens](shots/recovery/390x844.webp) · [Landscape screens](shots/recovery/844x390.webp) · [Desktop screens](shots/recovery/1440x900.webp)

## What changed

| Priority | What went wrong | How to check the repair |
| --- | --- | --- |
| High | The first save on the comet happened just before the gallop was enabled. Losing the page during the fade could strand the player. | Resume an old arrival save after the tenth star. Gallop left, miss the catch once, loop back and try again. The new checkpoint also records the gallop immediately. |
| High | Two names such as Sol Måne and Sol-Måne could share a save. The later books also dropped a new researcher's name. | Create both names from different books. Each starts in the first adventure with an empty notebook. Switching to a returning researcher opens their last eligible adventure. A duplicate display name gets a Swedish explanation. |
| High | A valid chapter code immediately replaced the first adventure's progress and drawings. | Enter a valid code on a saved journey. The prompt names the destination chapter and puts focus on Avbryt. Cancelling leaves the save intact. Confirming preserves the other books and earned unlocks. A fresh game still takes the code directly. |
| High | Unknown checkpoint names could crash loading or take a late player back to the opening. A damaged point in the drawn gull could also stop the book opening. | Restore with an obsolete name. The game chooses an earned milestone. A missing bookmark at the final line or after the rocket disappears also has a way back. Ordinary backtracking still works. The gull keeps its valid points and uses the same limits as the cloud and rocket flame. |
| Medium | In Guida mig the instruction at the pinned grass path covered Sköldhästen's explanation of the stone. | In portrait the push instruction can take the goal's space. On a shorter screen it waits for the thought to finish. The push button remains usable. Both text sizes passed at four screen sizes. |
| Medium | An HTTP error fetching the art list counted as a successful download. | Return HTTP 503 for the manifest. The existing retry card appears and a second attempt loads the artwork. |
| Medium | A new name could lose the phone's reduced motion preference. The researcher button also disappeared in a newly unlocked book with one existing player. | Set reduced motion on the device. Open a profile without a saved preference and switch books. Byt forskare is available before starting the new book. A saved preference takes precedence. |

If browser storage becomes unreadable during play, saving continues in memory. Those changes last only for the session. A chapter code restores a chapter in the first book. It cannot transfer a personal drawing or a whole profile to another device.

## Journey review

The following rows contain puzzle and ending spoilers. Each row gives the next question worth testing with a first-time player.

| Where | What held up in the audit | What to watch in a playtest |
| --- | --- | --- |
| *Havet mellan sidorna* • Stranden och Stäppen | Klo's first investigation leads into Spegelpölen. The plank and stone can be matched in either order. The cave can come before the hills. | Does the player try hiding to still the reflection before asking for a clue? |
| Udden och djupet | The lanternfish and kelp lead to the sea fragment. The three grass ramps, pin and downhill leap lead to the land fragment. Both orders converge and a return visit remembers the first find. | After a short run-up fails, does the player back up far enough without being told? |
| Pappersfyren and the beach | The pier, plate and rope work independently. Kartväktaren sees the proof before unfolding the coast. Completion survives the ending card, and exploration and Signe's race remain available. | Ask what changed Kartväktaren's mind before explaining the wave. |
| *Den magiska skogen* • Flodstranden and Djupa skogen | Digging, drumming, the drawn bridge, mushroom, lantern, vine and trades lead to the eggs. The cave still works after a dark first visit. | Can a player distinguish the stillness needed for flowers from the speed needed for the log? |
| Kristallgrottan and Åsktoppen | The crystal cue follows the next plate even with reduced motion. The wind, lightning bridge, peak, cloud and ride back lead to the nest. | Can a player find the next plate with sound off and read the bridge's safe window in portrait? |
| The nest | The ten eggs, Mira's moon, Alva's stars and the hatching lead into the final page. The next adventure unlocks and stays open on replay. | Does the player connect the storm with the cloud's fear of the dark? |
| *De försvunna stjärnorna* • The Moon and Stjärnbildsfältet | Breakfast, the crater, the rocket, Orion, the bear and Pip lead to the lights. Nova can repeat Orion after a wrong step. | Watch for a player finding Visa igen without an adult pointing it out. |
| Ringplaneten and Det vita hålet | Hiding, the slingshot, pushing ice, the comet, the fog and the last bridge all have working recovery paths. Suddet explains the erasure before the notebook reveals the answer. | Does the player change tactics at the bridge and try galloping when the outline disappears? |
| Vintergatan and the return | The comet now resumes reliably. A missed catch loops back. The last constellation keeps its lit stars through rotation. The ending, exploration and Tukankrabban's reply remain available. | After the credits, see whether the player finds the letter without a prompt. |

## Evidence and limits

- All 576 automated tests passed. The full routes use the real movement, puzzle and story logic with simulated input and fast dialogue. A separate check round-trips all 50 authored checkpoint names.
- A repeatable interruption check loaded 204 distinct snapshots, with 29, 81 and 94 from the three adventures. Each ran three times with the original bookmark, a retired name and a missing bookmark. All 612 runs returned control with a valid position and a goal or ending. The check also verified collectibles, puzzle flags and the two late-game transitions. It does not play all 612 positions through to the ending.
- Chromium checks covered ticket launch, retry, storage failures, older saves, switching researchers, cancellation, the prologue, the first ending and unlocks. The portrait cave route ran 23,174 simulation steps. Focused checks covered the crystal plates, Orion, the ice and the last drawing. These checks use emulated screens and software WebGL.
- All 1,512 dialogue entries fit at both text sizes in five layouts. Chromium decoded all 1,512 local recordings. All 66 WebP files in the art directory decoded and all 77 files listed in the asset bundles were present. The opening list weighed about 2.4 MB using the project's gzip estimate.
- **Next priority** is a first-time playtest on a real iPhone and Android phone. Try the three moments above involving the downhill leap, Blixtbron and the comet. Rotate, background and reload with the browser bars visible. Record the first attempt and the first hint used before changing puzzle difficulty or rewriting dialogue.

## Repeat the audit

Run from the repository root with Chromium and Playwright installed. The browser scripts run best one at a time on software WebGL.

```sh
npm test
node tests/skoldhast-resume-audit.mjs
node tests/browser/skoldhast-thought.mjs --out /tmp/skoldhast-thought
node tests/browser/skoldhast-researchers.mjs --out /tmp/skoldhast-menus
node tests/browser/skoldhast-release.mjs --out /tmp/skoldhast-release
node tests/browser/skoldhast-launch.mjs
node tests/browser/skoldhast-save.mjs
node tests/browser/skoldhast-adventures.mjs --out /tmp/skoldhast-books
node tests/browser/skoldhast-exploration-order.mjs --viewport 390x844 --order cave-first --out /tmp/skoldhast-route
node tests/browser/skoldhast-a2.mjs --only "crystal sparks"
node tests/browser/skoldhast-puzzles.mjs
node tests/browser/skoldhast-a3.mjs --only "the last drawing"
node tests/browser/skoldhast-story.mjs
```

[Swedish story notes](dialogue-audit.md) · [Puzzle details](gameplay-audit.md) · [Device checklist](release-check.md)
