# Working on Dancing Star

## Current level design and open issues

For Cocos level work, start with the [world rework plan](design/gameplay/world-rework/README.md) and [issue tracker](design/gameplay/world-rework/issues.json). Keep scenes distinct and avoid extended runs of empty traversal or repetitive jumping. Read the [WR-03 spatial review](design/gameplay/world-rework/review.md) and [latest route report](design/gameplay/world-rework/replay.md). C1-01 has a playable prototype. Other proposed mechanics, timing targets and version remain planning items. Check the live campaign before implementation. Update the relevant WR issue with evidence and append the stage to HANDOFF.md. Older phase-1 preview notes below provide historical context.

## Cocos native client

Use main for development and handoffs. Append each stage to HANDOFF.md on main and keep its own commit. Do not create a separate handoff branch. Run npm run check and npm run check:art in the full checkout. Use npm run build -- <platform> for native exports. For each release, update the README downloads and verification notes together with the versioned builds and record outstanding checks in HANDOFF.md. Keep packaged clients off main.

For the native migration, open the repository root with Creator 3.8.7 and follow
NATIVE.md and HANDOFF.md. See docs/assets.md for the Creator resource layout. Use assets/resources/data/campaign.json for geometry. Run npm test and npm run map after edits. Keep the Windows EXE, Android and iOS clients on the shared scene and
use the 60 Hz campaign simulation in assets/scripts. Run node tests/native.cjs
after changes. The older profiles and shell builds below are historical baselines.
Keep every old save namespace separate. Preserve the original narrative and art
guidance when working on the native client.

The following notes describe the historical 2.0 development process. In case of conflict, follow the native handoff. Do not restore the removed web builds.

## Narrative authoring baseline — 2026-12-28

Before writing dialogue, lore, ending text or story-led level extensions, read
`design/narrative/README.md`, `WORLD.md`, `CHARACTERS.md`, `COPY.md`, `DIALOGUE.md`
and `story.json` in that directory. Existing story facts and new draft additions
are separated in WORLD. Narrative v0.1 is an authoring draft, not an integrated
dialogue system or a claim that current previews already show the new text.

Use campaign semantic stage IDs and the allowed fact-reveal order. The old
lantern-bearer is deceased; the moth is a new traveler, not an assumed reincarnation.
The Moon Keeper and the old Forest Keeper are the same character. Mainline facts
must remain available without optional memories. Preserve the two-ending direction
and do not turn incomplete collecting into punishment or resurrect the traveler.

Keep v1.5, phase1 and relay progress separate. Existing preview implementations and
PREVIEW-CHECKS evidence must not be reverted by this writing work. The four expansion
hooks are unregistered pitches, not four added stages; the campaign remains 3×4
main stages plus three memory stages. Draft trigger names and fact IDs need explicit
runtime adapters before use. Do not silently replace legacy text or rebuild releases.

## Campaign architecture — revised 2026-12-27

Read `design/gameplay/CAMPAIGN.md` and `design/gameplay/campaign.json` for the
redesigned campaign: 3 chapters, 4 main stages each (12 total), 3 optional memory
stages, and 4 boss encounters included in the main stages. Rooms, checkpoints,
boss arenas and G1–G5 development phases do not add to the stage/chapter count.
Legacy chapter II/III are each one continuous scene, not already-designed groups
of small stages; their geometry is source material for re-authoring.

This is an architecture plan, not an implemented runtime change. Preserve v1.5
routes/builds/saves. New semantic IDs must not be converted to legacy z/idx/cp by
arithmetic; use explicit mappings. Ashwing stays at C1-03 and the final Moon Keeper
moves to C3-04 in the redesigned campaign. G1 remains the same isolated C1-01/02/03
preview; finish its existing tasks before expanding to the remaining nine stages.

## Current gameplay priority — G1 plan, 2026-12-27

For the next gameplay/level implementation, read these before changing runtime code:

1. `design/gameplay/phase-1/PLAN.md` — phase-one scope, movement rules and room-by-room designs for stages 01–03.
2. `design/gameplay/phase-1/tasks.json` — G1-01 through G1-11, dependencies, outputs and current evidence/status.
3. `design/gameplay/phase-1/ACCEPTANCE.md` — compatibility, route checks, local diagnostics and first-time playtesting.
4. `design/gameplay/phase-1/ROADMAP.md` — later phases and specifically missing deliverables.

The phase1 and relay builds now exist. Read design/gameplay/PREVIEW-CHECKS.md before resuming. G1 first-time human validation is still pending.
Prioritize an isolated three-stage preview over expanding the campaign or adding
mechanics. Preserve the v1.5 default build, routes and `lumentide1` save. The preview
uses its own build profile and `lumentide-phase1-preview1` save, ends after Ashwing,
and must not silently change the rest of the campaign. Candidate attack timings
are provisional and scoped to that preview.

Start implementation at G1-01 and follow task dependencies. Do not mark a task
validated without actual evidence; first-time player and real-device checks cannot
be replaced by an author's scripted clear. Full art integration remains tracked
separately below and must not expand the G1 acceptance scope.

## Art and scrolling handoff — 2026-12-27

Before changing background selection, camera/background scrolling, boss presentation,
asset loading or packaging, read:

1. `design/art/v3/IMPLEMENTATION.md` — source findings, approved direction, ordered tasks and acceptance criteria.
2. `design/art/v3/manifest.json` — 18 exact source assets, dimensions, checksums, roles and region/boss mappings.
3. Run `node design/art/v3/verify.cjs` to verify original assets and native sprite frames.

The user requested varied compositions, all four boss encounters, and scenery that
moves gently as the protagonist progresses. Preserve the painterly fairy-tale style
and the existing hero/boss identities. Do not revert to putting every landmark on
the right. Ashwing is the existing spiky bat creature, not a new phoenix.

The relay preview integrates the four panoramas and a four-page guardian gallery. Full campaign integration and device testing remain pending. For art integration work, follow ART-01 through ART-05 in `IMPLEMENTATION.md`, preserve
existing saves, physics and the `dawn` chapter exception, and record which acceptance
checks actually passed. Existing background/canopy/foreground scrolling already
exists; extend it rather than adding a second competing scroll transform.

Keep original PNGs in `design/art/v3/`. The current `build.cjs` reads every immediate
entry of `art/` as a WebP file, so do not put subdirectories or source PNGs there.
Use an explicit allowlist for future runtime exports. Boss battle illustrations are
key art with baked characters, not animated sprites or gameplay collision layers.
