# Working on Dancing Star

## Art and scrolling handoff — 2026-12-27

Before changing background selection, camera/background scrolling, boss presentation,
asset loading or packaging, read:

1. `design/art/v3/IMPLEMENTATION.md` — source findings, approved direction, ordered tasks and acceptance criteria.
2. `design/art/v3/manifest.json` — 18 exact source assets, dimensions, checksums, roles and region/boss mappings.
3. `design/art/v3/index.html` — visual review and draggable panorama crop preview.

The user requested varied compositions, all four boss encounters, and scenery that
moves gently as the protagonist progresses. Preserve the painterly fairy-tale style
and the existing hero/boss identities. Do not revert to putting every landmark on
the right. Ashwing is the existing spiky bat creature, not a new phoenix.

This delivery contains source art and a work plan. Game runtime integration is still
pending. Start with tasks ART-01 through ART-05 in `IMPLEMENTATION.md`, preserve
existing saves, physics and the `dawn` chapter exception, and record which acceptance
checks actually passed. Existing background/canopy/foreground scrolling already
exists; extend it rather than adding a second competing scroll transform.

Keep original PNGs in `design/art/v3/`. The current `build.cjs` reads every immediate
entry of `art/` as a WebP file, so do not put subdirectories or source PNGs there.
Use an explicit allowlist for future runtime exports. Boss battle illustrations are
key art with baked characters, not animated sprites or gameplay collision layers.
