# List-view heart toggles favorite (v1.40.2)

## Ask (2026-11-27)
In the My Pantry list view, the heart on each row becomes a tap target that toggles favorite
(same `users/{uid}.pantryIds` field the detail page uses). Favorites sort to the top; unfavoriting
returns the recipe to its normal spot. Heart keeps its slot above the time, always shows (filled /
outline), tapping it never opens the recipe. Good phone tap target, icons only. PWA + iOS aligned.
Local branch off main, separate from Cook Mode; no push.

## Done when
1. Tap heart in list view: recipe stays closed, row jumps to top of its category at once, Firestore
   pantryIds has it (server read). PASS
2. Tap again: back to its original position exactly, pantryIds no longer has it. PASS
3. Heart filled when favorite, outline otherwise; heart sits 16px from row edge, 8px above the time,
   on every row before and after. PASS
4. Row heights unchanged (only 1px difference is the divider border of whichever row is first). PASS
5. Tapping the title still opens the recipe; detail heart shows the same state. PASS
6. Tap target 44x40 px while taking the same 16px layout slot (negative margins). PASS
7. npm test (77), build, check-jsx-imports pass; 0 page errors. PASS
8. No native iOS project in the repo (iPhone uses the PWA), so one change covers both. PASS

## Verification
artifacts/pantry-list-heart-toggle/check.mjs: real signup of a throwaway account in the real app at
390px with touch, real firestore.js writes, Firestore read back via scripts/broker/firebase-api.
All throwaway accounts, recipes and user docs deleted afterwards and confirmed gone.

## Not changed
Friend pantry list keeps its plus (Copy to Pantry) button. Grid view heart already toggled.
