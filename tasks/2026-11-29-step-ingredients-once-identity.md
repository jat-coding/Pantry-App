# Cook views: each ingredient once, by identity (v1.41.4, 3rd round)

## His words
(11/29) ingredients still show under more than one step; maple syrup in Maple Sea Salt Banana
Bread shows under the buttermilk step and again under the pour-syrup-over-the-top step.

## Goal
No code path can render an ingredient under two steps: one shared dedupe at the final render
point for every view, keyed by normalized ingredient identity. Display-only.

## Done when
1. Banana bread (his real data) in Cook Mode: maple syrup only under step 7; 0 repeats by identity.
2. Brussels sprouts in Cook Mode: balsamic under 14 only; 0 repeats.
3. Combined Cook plan with a real model plan for both: 0 repeats per dish.
4. Test with maple syrup + balsamic cases; npm test, build, jsx check pass; 0 page errors.
5. Saved recipes untouched; PWA and iOS aligned (no native project, iPhone uses the PWA).

## Results (try 1 of 5)
1. PASS: step 7 "1/4 cup Grade A maple syrup", nowhere else; 13 lines, 13 distinct.
2. PASS: 9 lines, 9 distinct, balsamic step 14 only.
3. PASS: 42 steps, 20 lines, 20 distinct; bread maple step 8 only, sprouts maple step 38 only.
4. PASS: 105/105, build, jsx check, 0 page errors.
5. PASS: read-only exports only. Across 154 saved recipes, 16 change display (row-split
   ingredients now one line with both amounts); identity repeats old 1, new 0.
Found, not fixed (separate matcher issue, plan only): plan step "Cream butter with brown and
white sugar" places white sugar but not brown sugar; sprouts plan step "Add salt, pepper..."
places cayenne pepper there instead of black pepper.
Repro: on main/prod (v1.40.1) the same recipe shows maple syrup under steps 7 AND 9 and flaky
sea salt under 5 AND 10, because the 11/22 fix was never pushed.
