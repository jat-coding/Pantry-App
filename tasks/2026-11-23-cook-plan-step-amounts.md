# Cook plan: ingredient amounts under steps, each once (v1.41.3)

## His words
(dispatched 2026-11-23) "the combined multi-recipe Cook plan must show ingredient amounts under
its steps, each ingredient once, under the first step that uses it, in every cook view (single
and combined). Display-only; saved recipes untouched. Keep PWA and iOS aligned. No emoji in UI."

## Goal
Each Cook plan step shows the amounts it needs, like single-recipe Cook Mode; every ingredient
of every picked recipe shows at most once, under its first step on the clock.

## Done when
1. Real-model 2-recipe plan (cookies + sheet-pan chicken, 17 steps) at 390px: amounts under steps,
   0 repeated lines, every ingredient of both recipes placed (14/14).
2. Same ingredient in two recipes = two rows (keyed recipe + row); a shared step lists each dish's row
   with the dish name.
3. Survives reload with ticks; 0 new API calls from the change.
4. Single-recipe Cook Mode unchanged (Brussels 21 steps: same placement as v1.41.2, 0 repeats).
5. Saved recipes and cached plan untouched (pure helper, test asserts inputs unchanged).
6. npm test, build, jsx-import check pass; 0 page errors; no emoji.

## Not doing
Changing the single-recipe matcher (loose matching is opt-in for the plan only).

## Results (try 2 of 5)
1. PASS: 14 lines, 0 repeated, 14/14 placed (01-plan-amounts-full.png, 02-plan-amounts-viewport.png).
2. PASS (unit tests).
3. PASS: after reload 14 lines, 1 of 17 done, 1 API call total (the stubbed first fetch).
4. PASS: step 2 sprouts, 6 bacon, 10 salt/pepper/garlic powder, 14 balsamic, 16 maple/brown sugar/cayenne.
5. PASS. 6. PASS: 102/102 tests.
Try 1 found: the strict matcher placed only 11/14 on the model's reworded steps ("Rub chicken"
missed bone-in chicken thighs, "both sugars" got one sugar, "vanilla" missed vanilla extract).
Added an opt-in loose mode; over his 152 saved recipes' own steps it raises ingredient coverage
from 1247 to 1354 of 1466, loses none, and the skip-word list was tuned after reading a sample
("Brown the butter" was pulling brown sugar, "your" in "protein of your choice").
