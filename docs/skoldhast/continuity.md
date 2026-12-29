# Sköldhästen • From the first drawing to the last star

This review contains spoilers. The three screenshots in each sheet show Skatan after the exchange, Mira looking for the eraser and Nova explaining which stars disappeared. Each came from a save made before the conversation finished.

[Portrait](shots/continuity/390x844.webp) · [Landscape](shots/continuity/844x390.webp) · [Desktop](shots/continuity/1440x900.webp)

## Story and puzzle review

| Point in the story | What the player should understand | Decision |
| --- | --- | --- |
| Havet mellan sidorna, chapter 1 | Alva’s marks have physical consequences. Galloping draws a line and hiding lets the current carry the shell. | Keep the early cave discovery possible. The player can see the fold before solving the land puzzles. |
| Chapter 2 | The two fragments explain where the map tore. Both discoveries matter, whichever one comes first. | Keep the land-first and sea-first routes. Check that the journal asks for the remaining piece and that a second visit gives new information. |
| Chapter 3 | Kartväktaren is protecting the drawing. The player gets to demonstrate that a wave can touch the paper safely. | Keep the wave test and the return to the opening beach. Klo’s “Då är det kartan som är fel. Inte du.” sets up the last book. |
| Den magiska skogen | The shell protects the eggs, Tukankrabban needs moonlight and the cloud needs help. | Restore the first egg, cocoa and coin conversations after an interruption. Let Skatan explain what she heard before Tukankrabban reacts. If the cloud has already been helped, use the existing late response. |
| The return to the nest | Getting ten eggs and bringing them home are separate actions. | Keep the player on the correct riverbank. Explain the vine first if the ravine still blocks the return. Stage a hatching already under way at the nest. |
| Åsktoppen | The player shelters from one gust and needs another to carry them. | Keep the wind hint until the crossing succeeds. Give the summit directions afterwards. A descent through the spring restores the cave guidance and the lower bookmark. |
| De försvunna stjärnorna | The sisters’ missing eraser, the smell of rubber, Pip’s photograph and the comet’s account form a chain of evidence. | Restore the missing conversation on either planet order. Resume the next hypothesis without redoing the photograph or the eyewitness account. Avoid revealing Suddet’s motive in the journal early. |
| The last drawing | The player draws Sköldhästen back. Suddet discovers that erasing can make stars. The final constellation answers Klo’s running question. | Keep the player’s part in the solution and the quiet last line “Jag är inte glömd längre.” Check that an interrupted drawing resumes at the right star and the completed sky survives a reload. |

The Swedish voice recordings and text are unchanged. Comparing the lines spoken during the main sea and forest routes and both planet orders showed the same dialogue in the same order before and after the fixes. A conversation that was interrupted mid-sentence can restart at the beginning of that exchange.

## Regression checks

The 390 × 844 Chromium run went from Alva’s opening notes through all three ending cards on one profile. It earned all ten eggs and all ten lights, preserved the earlier adventures and reopened in free play after the credits. A second check continued from the first book’s earned profile with reduced motion and muted voices. The speaker, text and scene matched across all 185 dialogue turns in the forest and 329 in space. The automated test advances text before most recordings finish.

All 589 automated tests passed. Browser checks also covered the ticket launcher, cancelling a load, the last drawing, Orion’s sequence, pushing ice by touch and keyboard, the speaker markers and the journal.

The game simulation completed each book in two orders. The additional interrupted routes put the book down repeatedly, create a fresh game from the stored profile and continue with movement and actions through the ending.

| Adventure | Two orders | Distinct saved states | Reload checks | Reloads in a single completed run |
| --- | --- | ---: | ---: | ---: |
| Havet mellan sidorna | Sea or land fragment first | 132 | 396 | 2 |
| Den magiska skogen | Forest discoveries or mountain first | 201 | 603 | 6 |
| De försvunna stjärnorna | Constellations or ring first | 183 | 549 | 6 |
| **Total** | **6 routes** | **516** | **1,548** | **14** |

Each state is restored with its original bookmark, a retired name and a missing bookmark. These checks cover control, position, objective, collected items, clues and the one-way trip home. The 1,548 cases check the resulting state. The separate repeated-reload runs test continued play to the credits.

- A missing bookmark now reaches the book’s recovery logic. An explicit start bookmark stays valid. Unfinished handovers identify the correct page even after both planets have been visited.
- All six forest exits record the destination when crossed. On the way home from the white page, an obsolete location on an earlier planet no longer strands a player without the rocket.
- An out-of-bounds earth ball, glitter ball, cereal box or ice block returns to a reachable position. A valid partial push is preserved. Impossible bridge counts and comet distances are discarded.

## Repeat the review

From the repository root with Playwright Chromium available, run the following checks separately.

```sh
npm test
node tests/skoldhast-resume-audit.mjs
node tests/browser/skoldhast-journey.mjs --series --viewport 390x844 --input touch --out /tmp/skoldhast-series
node tests/browser/skoldhast-stars.mjs --out /tmp/skoldhast-stars
node tests/browser/skoldhast-puzzles.mjs
node tests/browser/skoldhast-story.mjs
node tests/browser/skoldhast-dialogue.mjs --out /tmp/skoldhast-dialogue
node tests/browser/skoldhast-launch.mjs
```

The series route uses the regular game entry point, saves, adventure menu, dialogue and ending cards. It accelerates time between screenshots, advances speech and supplies inputs at fixed steps. The first book uses browser controls. Later books use the game’s stick and button states and the drawing assist. Separate touch checks cover tracing, releasing a push, rotating the phone and resuming the last drawing. The text layout check tries all 1,512 lines at two sizes on five screens, including some lines normally heard as asides.

For a first-time playtest, watch where the player looks just after Blixtbron and whether they deliberately stay out of the shell in the tailwind. At the end, ask what changed Suddet’s mind. These observations need a person who has never seen the solution. A timed browser run cannot establish reading pace or thumb comfort on a physical phone.
