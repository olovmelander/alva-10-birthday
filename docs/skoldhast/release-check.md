# Sköldhästen • Release check

The remaining question is whether a first-time player understands what to try and wants to keep going. The full runs in the test suite exercise the story and puzzle rules. A person playing on a phone can tell us where the clues, controls or pacing get in the way.

## What to try before release

Use a fresh browser profile for the first run. Keep an existing player on a separate device or profile for the upgrade check. On iPhone Safari and Android Chrome, start from the ticket and from the direct game page. Include an older phone if possible. Test once with sound off and larger text. Leave the browser toolbar visible.

| Priority | Moment | What to watch for | If it goes wrong |
| --- | --- | --- | --- |
| 1 | Starting and returning | Tap Play on a slow connection. Let the browser go into the background at the shore. Return, rotate, then reload after a checkpoint. Continue should reopen the same player and chapter. | Treat a blank page, lost progress or unresponsive controls as a release blocker. Record the device, browser, last safe checkpoint and steps. |
| 1 | The bridge and the last drawing | Put the phone to sleep while holding a direction at Blixtbron. At the crater, rotate the phone before lifting a finger from star nine. Close the tab and return on the same device. | Movement should stop when interrupted. The white ring should move to star ten. Finish the picture and check that the telescope and last page each appear once. |
| 1 | Old saves | Open a returning player's book. Switch adventures, replay one in a test profile and return. Check saved clues, chapter, stars, settings and earned unlocks. | Keep an untouched copy of the test profile. Reproduce the first missing item before changing migration code. |
| 2 | Discovery | Let a new player find the fold at the coast, the next crystal plate and the first safe moment to gallop at Blixtbron. Stay quiet for the first attempt. | Ask what they expected. If several players miss the same cue, strengthen only that cue. Test a trail of sparks between plates or a clearer mark at the run-up. |
| 2 | Reading the sky | Mute Orion. Watch for the player to request a replay and try the pattern. Ask them to point to the next star before touching it in the finale. | If they understand the pattern but miss touches, adjust touch targets. If they cannot tell the signals apart, change the shapes or timing. |
| 2 | The ending | After the credits, ask “Why did Suddet help?” and “What did the shell let you do?” Ask which moment they would play again. | If the motive is unclear, revisit the scene where it first becomes visible. If the drawing feels rushed, hold the finished picture a little longer. |

For a useful playtest, write down the first unaided attempt, the first hint used and what happened on the next try. Avoid giving away the solution. Keep names and screen recordings of children out of the public repository.

## What is saved

At the crater the browser saves each new count as the player touches or crosses a numbered star. Rotating the phone or losing focus mid-stroke stops the stroke and keeps the stars already lit. **Rita om** clears the count. The game saves the completed picture separately. Freehand drawings still discard an interrupted gesture.

The wait for Tukankrabban’s reply adds up over visits to free play. After about 50 seconds it arrives at the next quiet moment. An envelope stays on the journal until the player opens the reply or scrolls to it on the measurements page. Older saves with the letter and no reading history will show the envelope once.

Progress is local to this browser and origin. A private tab, cleared storage or a failed write can lose it. The pause warning gives players a chance to retry before leaving.

## Repeating the checks

Run `npm test` from the repository root. The [story and progression review](continuity.md) covers the six routes, interrupted conversations and repeated reloads. See the [earlier audit](full-audit.md) for profile recovery. The first command below replays each saved position with its original bookmark, an obsolete name and a missing bookmark. The browser checks use Playwright and serve their own local copies. Run them one at a time on software WebGL.

```sh
node tests/skoldhast-resume-audit.mjs
node tests/browser/skoldhast-journey.mjs --series --viewport 390x844 --input touch --out /tmp/skoldhast-series
node tests/browser/skoldhast-launch.mjs
node tests/browser/skoldhast-release.mjs --out /tmp/skoldhast-release
node tests/browser/skoldhast-save.mjs
node tests/browser/skoldhast-researchers.mjs --out /tmp/skoldhast-menus
node tests/browser/skoldhast-thought.mjs --out /tmp/skoldhast-thought
node tests/browser/skoldhast-adventures.mjs --out /tmp/skoldhast-adventures
node tests/browser/skoldhast-hud.mjs
node tests/browser/skoldhast-portrait.mjs
node tests/browser/skoldhast-a2.mjs --only "who speaks is seen"
node tests/browser/skoldhast-guidance-context.mjs
node tests/browser/skoldhast-a2.mjs --only "crystal sparks"
node tests/browser/skoldhast-puzzles.mjs
node tests/browser/skoldhast-story.mjs
node tests/browser/skoldhast-drawing.mjs
node tests/browser/skoldhast-stars.mjs --out /tmp/skoldhast-release
node tests/browser/skoldhast-a3.mjs --only "the last drawing"
```

[Portrait](shots/release/390x844.webp) · [Landscape](shots/release/844x390.webp) · [Desktop](shots/release/1440x900.webp)

The sheets show the resumed drawing and failed save on top, then the loading cover and failed download. The tests deliberately interrupt a download and block storage in an isolated browser.

## Phone checks after the story review

[Portrait](shots/finish/390x844.webp) · [Landscape](shots/finish/844x390.webp) · [Desktop](shots/finish/1440x900.webp)

The pictures show the stone hint, crystal signal, Nova’s replay button, all three flashes, an interrupted drawing after reload and the unread envelope. The browser checks use staged scenes and saved profiles. Check thumb placement and legibility again on real hardware.

## Portrait camera

[Previous and current portrait framing](shots/camera/390x844.webp) · [Landscape](shots/camera/844x390.webp) · [Desktop](shots/camera/1440x900.webp)

The left column of the portrait sheet shows the previous camera. The right column shows the same positions with the new camera. From the top, compare the approach to the ditch, the beach, Kristallgrottan and Nova’s crater. The landscape and desktop sheets show the current view.

On a 390 × 844 phone, the first adventure shows about 4.4 horse lengths at rest and 5.9 at a steady gallop. With **Mindre rörelse** it holds one distance at both speeds. The other adventures already have wider views. Check the first crystal plate and the shelf in Nova’s crater, then make sure the camera returns after a conversation.

On a physical phone, try riding both ways across Stäppen with the browser toolbar visible. Check that the ditch comes into view in time, that the action button clears the hooves and that a quick reversal feels comfortable. Repeat with **Mindre rörelse** enabled.

## Publishing

The direct route is `skoldhast/`. Keep the old `skoldhast/dev/play.html` link working for anyone who bookmarked it. After a Pages deployment, allow 15 minutes for cached modules to expire. Reopen the direct route and the ticket from the deployed site. Test Continue with an existing profile and confirm the ticket button returns to the real ticket.
