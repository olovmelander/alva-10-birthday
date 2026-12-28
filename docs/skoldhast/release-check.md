# Sköldhästen • Release check

The remaining question is whether a first-time player understands what to try and wants to keep going. The full runs in the test suite exercise the story and puzzle rules. A person playing on a phone can tell us where the clues, controls or pacing get in the way.

## What to try before release

Use a fresh browser profile for the first run. Keep an existing player on a separate device or profile for the upgrade check. On iPhone Safari and Android Chrome, start from the ticket and from the direct game page. Include an older phone if possible. Test once with sound off and larger text. Leave the browser toolbar visible.

| Priority | Moment | What to watch for | If it goes wrong |
| --- | --- | --- | --- |
| 1 | Starting and returning | Tap Play on a slow connection. Let the browser go into the background at the shore. Return, rotate, then reload after a checkpoint. Continue should reopen the same player and chapter. | Treat a blank page, lost progress or unresponsive controls as a release blocker. Record the device, browser, last safe checkpoint and steps. |
| 1 | The bridge and the last drawing | Put the phone to sleep while holding a direction at Blixtbron. At the crater, lift a finger after star nine, close the tab and return on the same device in the other orientation. | Movement should stop when interrupted. The white ring should move to star ten. Finish the picture and check that the telescope and last page each appear once. |
| 1 | Old saves | Open a returning player's book. Switch adventures, replay one in a test profile and return. Check saved clues, chapter, stars, settings and earned unlocks. | Keep an untouched copy of the test profile. Reproduce the first missing item before changing migration code. |
| 2 | Discovery | Let a new player find the fold at the coast, the next crystal plate and the first safe moment to gallop at Blixtbron. Stay quiet for the first attempt. | Ask what they expected. If several players miss the same cue, strengthen only that cue. Test a trail of sparks between plates or a clearer mark at the run-up. |
| 2 | Reading the sky | Mute Orion. Watch for the player to request a replay and try the pattern. Ask them to point to the next star before touching it in the finale. | If they understand the pattern but miss touches, adjust touch targets. If they cannot tell the signals apart, change the shapes or timing. |
| 2 | The ending | After the credits, ask “Why did Suddet help?” and “What did the shell let you do?” Ask which moment they would play again. | If the motive is unclear, revisit the scene where it first becomes visible. If the drawing feels rushed, hold the finished picture a little longer. |

For a useful playtest, write down the first unaided attempt, the first hint used and what happened on the next try. Avoid giving away the solution. Keep names and screen recordings of children out of the public repository.

## What is saved

The browser stores the number of joined stars when a stroke ends. Reloading after lifting a finger keeps the gold stars. **Rita om** clears the count. An interrupted stroke can roll back to the last lift. The game saves the completed picture separately. Progress is local to this browser and origin. A private tab, cleared storage or a failed write can lose it. The pause warning gives players a chance to retry before leaving.

## Repeating the checks

Run `npm test` from the repository root. The following Chromium checks use Playwright and serve their own local copies. Run them one at a time on software WebGL.

```sh
node tests/browser/skoldhast-launch.mjs
node tests/browser/skoldhast-release.mjs --out /tmp/skoldhast-release
node tests/browser/skoldhast-save.mjs
node tests/browser/skoldhast-adventures.mjs --out /tmp/skoldhast-adventures
node tests/browser/skoldhast-hud.mjs
node tests/browser/skoldhast-drawing.mjs
node tests/browser/skoldhast-stars.mjs --out /tmp/skoldhast-release
node tests/browser/skoldhast-a3.mjs --only "the last drawing"
```

[Portrait](shots/release/390x844.webp) · [Landscape](shots/release/844x390.webp) · [Desktop](shots/release/1440x900.webp)

The sheets show the resumed drawing and failed save on top, then the loading cover and failed download. The tests deliberately interrupt a download and block storage in an isolated browser.

## Publishing

The direct route is `skoldhast/`. Keep the old `skoldhast/dev/play.html` link working for anyone who bookmarked it. After a Pages deployment, allow 15 minutes for cached modules to expire. Reopen the direct route and the ticket from the deployed site. Test Continue with an existing profile and confirm the ticket button returns to the real ticket.
