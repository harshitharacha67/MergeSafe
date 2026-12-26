# MergeSafe

MergeSafe finds duplicate customer, supplier and product records without merging records that belong to different people or businesses. It explains every match score, so users can see why two records were matched.

**Live site:** https://merge-safe.vercel.app

## Features

- Finds likely duplicates in up to 500 records at a time
- Explains how each field affected the match score
- Refuses to merge records with conflicting tax IDs
- Lets users change the match threshold, split a group and undo changes
- Does not store uploaded records

## How It Works

1. **Blocking:** only compares records that share a name prefix, email or phone number, which avoids checking every pair.
2. **Scoring:** a logistic regression model, written from scratch in TypeScript, compares name, email, phone, city and tax ID.
3. **Clustering:** groups matching records, but never puts two different tax IDs in the same group.
4. **Review:** shows the reasons for each score and allows manual splits.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| 3D and animation | Three.js, React Three Fiber, GSAP, Framer Motion |
| Backend | Next.js API route |
| CI | GitHub Actions |

## API

`POST /api/resolve`

```json
{
  "rows": [
    { "name": "Asha Rao", "email": "asha@mail.com", "phone": "9000000001", "city": "Hyderabad", "tax_id": "T1" },
    { "name": "Asha Ro", "email": "asha@mail.com", "phone": "9000000001", "city": "Hyderabad", "tax_id": "" }
  ],
  "threshold": 0.8
}
```

## Known Limitations

- The model is trained and tested on synthetic data only, so its metrics do not predict real-world accuracy.
- There is no database, login or rate limiting. Splits last until the page reloads.
- Records without a tax ID do not get the conflicting tax ID protection.

## Author

**Harshitha Racha**
GitHub: [@harshitharacha67](https://github.com/harshitharacha67)
