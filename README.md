# Any Trips

A place to plan any trip, not a single destination. Each trip is a folder with its own page. Shared pages and helpers stay at the repo root. Friends open the trip page to see the days, the map, and which spots are still only ideas.

## Tech stack

- Static HTML, CSS, and JavaScript. No build step and no API key.
- [Leaflet](https://leafletjs.com/) 1.9.4, stored in `shared/vendor/leaflet` (BSD-2-Clause).
- Map tiles: the page opens on Amap (高德). OpenStreetMap and Esri streets stay as switches. Pins are stored as WGS-84. The Amap layer converts them to GCJ-02 so they sit on Guangzhou streets.
- Dates use the Hong Kong / Guangzhou calendar (UTC+8), whatever timezone the phone is set to.

## Project logic

```
index.html                      all trips
shared/base.css                 type and colours
shared/when.js                  dates, countdown, "now / next stop"
shared/map.js                   tiles and the coordinate shift
shared/sheet.js                 Google Sheet reader and map-click names
shared/vendor/leaflet/          map library
trips/<id>/
  trip.js                       fallback schedule
  index.html                    the page friends open
  check.js                      data check
  *.csv                         optional export (Google My Maps)
```

Guangzhou reads the shared Google Sheet when the page opens. `trip.js` is the fallback if the sheet cannot be read. Press 加入地點, then click the map. The click keeps the latitude and longitude even when the map has no name, and the page shows the name the map returned. Anyone with the sheet link can view it. Editing needs a Google account that has edit access. Saving from the trip page needs the file saved as a Google Sheet, then `trips/guangzhou-2026-12/apps-script/Code.gs` deployed as a web app, with the `/exec` URL set as `sheetWriteUrl` in `trip.js`.

`trip.js` is the fallback schedule.

- `stops` are on a day. `role: "backup"` is shown, and is not drawn as part of that day's route.
- `ideas` are suggestions that are not scheduled yet. `status` is `"idea"` or `"dropped"`. Give `lat` and `lng` together, or leave both off.
- `inbound` is the return train. Guangzhou's return is G6559 on 27 Dec, 15:40 from Guangzhou East.
- The folder name and `id` must match. Register the trip by adding one script tag in the root `index.html`.

"已到訪" is stored in that phone's `localStorage`. It does not sync.

## How to run

From the repo root:

```bash
python3 -m http.server 8000
```

Open `http://127.0.0.1:8000` for the list, or `http://127.0.0.1:8000/trips/guangzhou-2026-12/` for Guangzhou (25–27 Dec 2026). Opening `index.html` directly also works.

Check the Guangzhou data:

```bash
node trips/guangzhou-2026-12/check.js
```

## Add a trip

1. Copy `trips/guangzhou-2026-12/` to `trips/<id>/`.
2. Change `id` inside that folder's `trip.js` so it matches `<id>`, then replace the schedule.
3. Add `<script src="trips/<id>/trip.js"></script>` to the root `index.html` before the inline script.
4. Run `node trips/<id>/check.js` after you point the check at the new folder (the Guangzhou check's city bounds are Guangzhou-only).

## Update a spot

For Guangzhou, edit the Google Sheet, or use 修改 on the trip page after the sheet write address is set. Press 加入地點, then click the map to add a place. `trip.js` is only the fallback if the sheet cannot be read. Other trips still edit `trip.js`. A new restaurant or sight that is not on a day yet goes in `ideas`. Once it is part of a day, move it into `stops` and refresh the page.
