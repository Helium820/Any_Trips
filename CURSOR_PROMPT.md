# Guangzhou 3-Day 2-Night Trip Web App — Cursor Handoff Prompt

You can paste the prompt below directly into Cursor Chat / Composer (or reference `@CURSOR_PROMPT.md` and `@index.html`).

---

## Project Context
This is a lightweight, zero-dependency, 100% free interactive travel web app for a **Guangzhou 3-Day 2-Night trip (Dec 25–27, 2026)** for 2 travelers departing from Hong Kong West Kowloon via High-Speed Rail (**G6558**, 13:38 → 15:16, Guangzhou East Station).

### Tech Stack & Constraints
- **Single-file HTML/CSS/JS** (`index.html`) using **Leaflet.js** via CDN.
- **No API keys required**: Uses free tile layers (`OpenStreetMap`, `Esri World Street Map`, and `Amap / 高德地圖` Chinese street tiles).
- **Coordinate System**: All stop coordinates in `STOPS` are stored in **WGS-84**. When the user switches to the Amap (`amap`) tile layer, `wgs84ToGcj02()` automatically converts coordinates to **GCJ-02** so pins align accurately with Guangzhou streets.
- **Persistence**: Visited checkboxes are stored in `localStorage` (`gz_trip_visited_v1`).

### Included Files
- `index.html` — Complete interactive trip planner + map visualizer.
- `Guangzhou_Trip_25-27Dec_GoogleMyMaps.csv` — All 17 stops formatted for Google My Maps bulk import.
- `CURSOR_PROMPT.md` — This handoff guide.

### Itinerary Summary
- **Hotel**: 廣州北京路步行街東山口地鐵站亞朵酒店（越秀區東華南路 163 號）
- **Day 1 (12/25 Fri — 越秀區)**: 高鐵 G6558 抵廣州東站 → 亞朵酒店 Check-in → 達楊原味燉品（文明路店）→ .jpg coffee（中山四路店）→ 潮發潮汕牛肉店（北京路店）→ 北京路步行街 & 大佛寺夜景
- **Day 2 (12/26 Sat — 荔灣區 & 海珠區)**: 煒明腸粉 → 麗的面家（多寶路總店）& 生記腸粉（多寶路店）→ 永慶坊 → 沙面島 & .jpg coffee（沙面店）→ 得記潮州海鮮砂鍋粥
- **Day 3 (12/27 Sun — 東山口 & 天河區)**: 興悅酒家（環市東路店）→ 東山口古宅區（逵園、柏園、春園）→ 御寶軒（天匯廣場 igc 店）→ pointage bakery → 潮發潮汕牛肉店（東方寶泰店・備案）

### Suggested Next Features to Ask Cursor For
1. Add a **return train card** on Day 3 once the Dec 27 departure time is booked.
2. Add **custom stop editing / adding** (save new spots to `localStorage` or export/import JSON).
3. Add **estimated Didi / metro travel time badges** between consecutive stops.
4. Add a **budget tracker** tab (per stop RMB input + HKD auto-conversion).
5. Deploy for free to **GitHub Pages**, **Cloudflare Pages**, or **Vercel** so both travelers can open it on their phones.
