# GEM companion implementation

Keep existing seasons, controls, female actor and Xue companion. Add a third portrait card with equal-size front/rear previews, turn control and its own lyrics toggle. Only one companion occupies the reserved right seat at once. Only one lyric source produces bubbles at once, selected by the card toggle; default remains off.

1. Generate reference-based pixel atlas with front, back and dedicated seated dress pose; normalize transparently into runtime assets. Save prompt/source in source-assets.
2. Extend LyricCompanion with source selection and the user's four exact fragments, preserving existing random timing and no-repeat selection. Check bank switching and immediate clearing.
3. Add GEM loading/preview caches and static seat rendering, update seat occupancy and graphics restoration. Preserve async cancellation: a completed hidden load must never re-summon.
4. Add the third card. Use horizontal scrolling in narrow portrait layouts and three columns in desktop/landscape. Independent buttons must not summon. Embed all three new images in the offline build.
5. Verify both companions, all lyric banks, switching, cancel/load failures, graphics restoration, phone landscape and scrollable portrait controls. Review, package, publish to the existing public site and refresh offline/source deliverables.
