# MergeSafe
Entity resolution that finds duplicates without merging different entities.

## Run
`npm install && npm run dev`, then open http://localhost:3000 (Node 20+).

## How it works
1. Blocking on name prefix, email and phone.
2. Logistic regression (written from scratch) over five field comparisons.
3. Clustering with a cannot-link rule on conflicting tax IDs.
4. Per-field score explanations, manual split and undo.

API: `POST /api/resolve` with `{ "rows": [...], "threshold": 0.8 }`.

## Limitations
- Trained and evaluated on synthetic data only, so the metrics do not predict real-world accuracy.
- No database, login or rate limiting. Splits last until the page reloads.
- Records missing a tax ID get no cannot-link protection.

## Deploy
Push to GitHub, then import the repository at vercel.com. GitHub Pages cannot run the API.
