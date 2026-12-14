# Editing trips

This repo plans many trips. The list of trips is the root `index.html`. Shared date and map helpers live in `shared/`. Each trip is a folder under `trips/`.

Guangzhou (25–27 Dec 2026) is `trips/guangzhou-2026-12/`. When the plan or a 景點 idea changes, edit `trip.js` only.

- `stops` — on the schedule. `role: "backup"` is not part of the route line.
- `ideas` — suggested spots not scheduled yet.
- `inbound` — return train. Guangzhou is G6559, 15:40. Do not put traveler names or seat numbers in the page.

Then run `node trips/guangzhou-2026-12/check.js` and open `trips/guangzhou-2026-12/index.html`.

See `README.md`.
