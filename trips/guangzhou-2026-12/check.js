const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const dir = __dirname;

function load(file) {
  const context = {};
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(file, "utf8"), context);
  return context;
}

const when = load(path.join(dir, "../../shared/when.js")).AnyWhen;
const map = load(path.join(dir, "../../shared/map.js")).AnyMap;
assert(when && map, "shared helpers must load");

assert.equal(when.hkISO(new Date("2026-12-15T00:00:00Z")), "2026-12-15");
assert.equal(when.hkISO(new Date("2026-12-15T16:00:00Z")), "2026-12-16");
assert.equal(when.daysUntil("2026-12-25", new Date("2026-12-15T00:00:00Z")), 10);
assert.equal(when.daysUntil("2026-12-25", new Date("2026-12-15T16:00:00Z")), 9);
assert.equal(when.tripPhase("2026-12-15", "2026-12-25", "2026-12-27"), "before");
assert.equal(when.tripPhase("2026-12-25", "2026-12-25", "2026-12-27"), "during");
assert.equal(when.tripPhase("2026-12-27", "2026-12-25", "2026-12-27"), "during");
assert.equal(when.tripPhase("2026-12-28", "2026-12-25", "2026-12-27"), "after");
assert.equal(when.formatRange("2026-12-25", "2026-12-27"), "12/25 – 12/27");

const range = when.timeRangeOn("2026-12-25", "13:38 – 15:16");
assert(Date.parse("2026-12-25T06:00:00Z") >= range.start);
assert(Date.parse("2026-12-25T06:00:00Z") <= range.end);
assert(Date.parse("2026-12-25T05:00:00Z") < range.start);

const fixtureDays = [
  { id: 1, date: "2026-12-25" },
  { id: 2, date: "2026-12-26" },
];
const fixtureStops = [
  { id: "a", day: 1, time: "13:00 – 14:00", name: "A" },
  { id: "b", day: 1, time: "13:30 – 14:30", name: "B" },
  { id: "c", day: 1, time: "20:00 – 21:00", name: "C" },
  { id: "d", day: 2, time: "09:00 – 10:00", name: "D" },
];
let state = when.agenda(fixtureDays, fixtureStops, new Date("2026-12-25T05:30:00Z"));
assert.equal(state.kind, "now");
assert.deepEqual(state.current.map((s) => s.id), ["a", "b"]);
state = when.agenda(fixtureDays, fixtureStops, new Date("2026-12-25T14:00:00Z"));
assert.equal(state.kind, "next");
assert.equal(state.next.id, "d");
assert.equal(when.agendaLine(fixtureDays, fixtureStops, new Date("2026-12-25T14:00:00Z")).kicker, "下一站");

const [glat, glng] = map.wgs84ToGcj02(23.1505, 113.3249);
assert(Math.abs(glat - 23.1505) > 0.001 && Math.abs(glat - 23.1505) < 0.02);
assert(Math.abs(glng - 113.3249) > 0.001 && Math.abs(glng - 113.3249) < 0.02);
const [llat, llng] = map.wgs84ToGcj02(51.5074, -0.1278);
assert.equal(llat, 51.5074);
assert.equal(llng, -0.1278);
const [wlat, wlng] = map.gcj02ToWgs84(glat, glng);
assert(Math.abs(wlat - 23.1505) < 1e-5);
assert(Math.abs(wlng - 113.3249) < 1e-5);

const sheetContext = { fetch: (...args) => fetch(...args) };
vm.createContext(sheetContext);
vm.runInContext(fs.readFileSync(path.join(dir, "../../shared/sheet.js"), "utf8"), sheetContext);
const sheet = sheetContext.AnySheet;
assert(sheet, "sheet helper must load");
const quoted = sheet.parseCsv('name,note\n"同泰, 光孝路","他說 ""早點來"""\n');
assert.equal(quoted[1][0], "同泰, 光孝路");
assert.equal(quoted[1][1], '他說 "早點來"');
const unnamed = sheet.draftFromClick(23.126, 113.256, null);
assert.equal(unnamed.lat, 23.126);
assert.equal(unnamed.lng, 113.256);
assert.equal(unnamed.unnamed, true);
assert(unnamed.reminder.includes("沒有名稱"));
assert(unnamed.name.includes("23.12600"));
const named = sheet.draftFromClick(23.126, 113.256, { name: "普宁里", display_name: "普宁里, 越秀区" });
assert.equal(named.unnamed, false);
assert(named.reminder.includes("普宁里"));
const odd = sheet.draftFromClick(10, 10, { name: "海上" });
assert.equal(odd.odd, true);
assert.equal(odd.lat, 10);
assert.equal(odd.lng, 10);
assert(odd.reminder.includes("海上"));
assert.equal(sheet.allowedWriteUrl("https://script.google.com/macros/s/abc_DEF-123/exec"), true);
assert.equal(sheet.allowedWriteUrl("https://example.com/collect"), false);
assert.deepEqual(sheet.rowValues("idea", { id: "idea-click", name: "未命名", lat: 23.1, lng: 113.2, status: "idea" }), ["idea-click", "未命名", "", "", "", "", 23.1, 113.2, "idea"]);
const ignoredWrite = sheet.tripFromSheets({
  "行程": '"欄位","內容"\n"id","guangzhou-2026-12"\n"writeUrl","https://example.com/collect"\n',
  "日子": '"id","date","weekday","short","tab","title","blurb","color"\n"1","2026-12-25","五","光孝路","Day 1","抵達","下午","#2b4c59"\n',
  "行程站": '"id","day","time","name","q","addr","note","lat","lng","role"\n"D1-1","1","13:38 – 15:16","站","廣州東站","地址","備註","23.15","113.32","plan"\n',
  "想去": '"id","name","q","area","addr","note","lat","lng","status"\n',
  "提示": '"次序","提示"\n"1","提示"\n',
}, { sheetWriteUrl: "", days: [], stops: [], ideas: [], tips: [] });
assert.equal(ignoredWrite.sheetWriteUrl, "");

const tripContext = { window: {} };
vm.createContext(tripContext);
vm.runInContext(fs.readFileSync(path.join(dir, "trip.js"), "utf8"), tripContext);
const trip = tripContext.window.TRIPS.find((t) => t.id === path.basename(dir));
assert(trip, "trip.js id must match the folder name");

assert.equal(when.phaseText(trip, new Date("2026-12-15T02:00:00Z")), "還有 10 日");
const before = when.agenda(trip.days, trip.stops, new Date("2026-12-15T02:00:00Z"));
assert.equal(before.kind, "next");
assert.equal(before.next.id, trip.stops[0].id);

assert.equal(trip.outbound.code, "G6558");
assert.equal(trip.outbound.depart, "13:38");
assert.equal(trip.outbound.arrive, "15:16");
assert.equal(trip.inbound && trip.inbound.code, "G6559");
assert.equal(trip.inbound.depart, "15:40");
assert.equal(trip.inbound.arrive, "17:24");
assert.equal(trip.travelers, "5 人");
assert(trip.hotel.addr.includes("東華南路"));
assert(trip.stops.some((s) => s.name.includes("同泰") && s.day === 1));
assert(trip.stops.some((s) => s.name.includes("信行豐") && s.day === 1));
assert(trip.stops.some((s) => s.name.includes("盈豐") && s.day === 1));
assert(trip.stops.some((s) => s.name.includes("興悅") && s.day === 2));
assert(trip.stops.some((s) => s.name.includes("春園") && s.day === 2));
assert(trip.stops.some((s) => s.name.includes("潮發") && s.day === 2));
const yubaoxuan = trip.stops.find((s) => s.name.includes("御寶軒"));
assert(yubaoxuan && yubaoxuan.time.startsWith("11:00") && yubaoxuan.day === 3);
assert(!trip.stops.some((s) => s.name.includes("東方寶泰")));
assert(trip.ideas.some((s) => s.name.includes("明仔記")));
assert(trip.ideas.some((s) => s.name.includes("潮福")));
assert(trip.ideas.some((s) => s.name.includes("長興路")));
assert(!trip.stops.some((s) => s.name.includes("長興路")));
assert(trip.ideas.some((s) => s.name.includes("達楊")));
assert(trip.ideas.some((s) => s.name.includes("西華路")));
assert(!trip.stops.some((s) => s.name.includes("西華路")));
assert.equal(trip.sheetId, "1QJJkasNr0aORY4z5p7CLb6S5ATCC1BFnGuLwqTkRIiw");
assert.match(trip.googleClientId, /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/);

const dayIds = new Set();
trip.days.forEach((day) => {
  assert(!dayIds.has(day.id), "duplicate day " + day.id);
  dayIds.add(day.id);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(day.date));
  assert(day.date >= trip.start && day.date <= trip.end);
  assert(/^#[0-9a-fA-F]{6}$/.test(day.color));
  const wd = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Hong_Kong",
    weekday: "short",
  }).format(new Date(day.date + "T04:00:00Z"));
  const mapWD = { Mon: "一", Tue: "二", Wed: "三", Thu: "四", Fri: "五", Sat: "六", Sun: "日" };
  assert.equal(day.weekday, mapWD[wd], day.date + " weekday");
  assert(trip.stops.some((s) => s.day === day.id && s.role === "plan"), "day " + day.id + " needs a planned stop");
});

const ids = new Set();
trip.stops.forEach((stop) => {
  assert(!ids.has(stop.id), "duplicate stop " + stop.id);
  ids.add(stop.id);
  assert(dayIds.has(stop.day), stop.id + " day");
  assert(stop.role === "plan" || stop.role === "backup");
  assert(when.timeRangeOn(trip.start, stop.time), stop.id + " time");
  assert(stop.name && stop.addr && stop.note);
  assert(Number.isFinite(stop.lat) && stop.lat > 22.8 && stop.lat < 23.5, stop.id + " lat");
  assert(Number.isFinite(stop.lng) && stop.lng > 112.9 && stop.lng < 113.7, stop.id + " lng");
  if (stop.q) assert(typeof stop.q === "string" && stop.q.length > 1);
});

(trip.ideas || []).forEach((idea) => {
  assert(!ids.has(idea.id), "idea id clashes " + idea.id);
  ids.add(idea.id);
  assert(idea.status === "idea" || idea.status === "dropped");
  assert(idea.name);
  const hasLat = idea.lat != null;
  const hasLng = idea.lng != null;
  assert(hasLat === hasLng, idea.id + " needs both coordinates or neither");
  if (hasLat) {
    assert(idea.lat > 22.8 && idea.lat < 23.5);
    assert(idea.lng > 112.9 && idea.lng < 113.7);
  }
});

assert(Array.isArray(trip.tips) && trip.tips.length > 0);

const page = fs.readFileSync(path.join(dir, "index.html"), "utf8");
assert(page.includes('src="trip.js"'));
assert(page.includes('src="../../shared/sheet.js"'));
assert(page.includes('var layerKey = "amap"'), "map opens on 高德");
assert(page.includes('id="addPlace"'), "adding a place starts from the button");
assert(page.includes("data-login"), "editing asks for Google login");
assert(page.includes("saveWithGoogle"), "signed-in edits save on the page");
assert(!page.includes("client_secret"), "the page does not ship a Google client secret");
assert(!fs.readFileSync(path.join(dir, "trip.js"), "utf8").includes("client_secret"), "trip.js does not ship a Google client secret");
assert(page.includes("if (!addingPlace) return;"), "a plain map click does not open the form");
assert(page.includes("draftFromClick"), "unnamed clicks keep coordinates");
assert(!page.includes("達楊原味燉品"), "stop names stay in trip.js");

const home = fs.readFileSync(path.join(dir, "../../index.html"), "utf8");
assert(home.includes("trips/" + trip.id + "/trip.js"), "home page must load this trip");

["../../shared/when.js", "../../shared/map.js", "../../shared/sheet.js", "../../shared/base.css", "../../shared/vendor/leaflet/leaflet.js", "../../shared/vendor/leaflet/leaflet.css", "apps-script/Code.gs"].forEach((rel) => {
  assert(fs.existsSync(path.join(dir, rel)), "missing " + rel);
});

async function checkLiveSheet() {
  const names = ["行程", "日子", "行程站", "想去", "提示"];
  const sheets = {};
  for (const name of names) {
    const url = "https://docs.google.com/spreadsheets/d/" + trip.sheetId + "/gviz/tq?tqx=out:csv&sheet=" + encodeURIComponent(name);
    const res = await fetch(url);
    assert(res.ok, name + " sheet download");
    sheets[name] = await res.text();
  }
  const live = sheet.tripFromSheets(sheets, trip);
  assert.equal(live.outbound.code, "G6558");
  assert.equal(live.inbound.code, "G6559");
  assert.equal(live.travelers, "5 人");
  assert(live.stops.some((s) => s.name.includes("同泰") && s.day === 1));
  assert(live.stops.some((s) => s.name.includes("御寶軒") && String(s.time).startsWith("11:00")));
  assert(live.ideas.some((s) => s.name.includes("西華路")));
  assert(!live.stops.some((s) => s.name.includes("西華路")));
  live.stops.forEach((stop) => {
    assert(stop.name);
    assert(Number.isFinite(stop.lat) && Number.isFinite(stop.lng), stop.id + " live coords");
  });
  const rebuilt = sheet.tripFromSheets({
    "行程": sheets["行程"],
    "日子": sheets["日子"],
    "行程站": sheets["行程站"],
    "想去": sheets["想去"] + '\n"idea-click","未命名地點 23.10000, 113.20000","","待確認","","地圖上沒有名稱。已記下座標。","23.1","113.2","idea"\n',
    "提示": sheets["提示"],
  }, trip);
  const clicked = rebuilt.ideas.find((idea) => idea.id === "idea-click");
  assert(clicked && clicked.lat === 23.1 && clicked.lng === 113.2, "unnamed sheet row keeps lat lon");
  console.log("ok " + trip.id + " (" + trip.stops.length + " stops, " + (trip.ideas || []).length + " ideas, sheet " + live.stops.length + "/" + live.ideas.length + ")");
}

async function checkGoogleSave() {
  const calls = [];
  const original = sheetContext.fetch;
  sheetContext.fetch = async (url, options) => {
    const href = decodeURIComponent(String(url));
    calls.push({ href, method: (options && options.method) || "GET", body: options && options.body ? String(options.body) : "" });
    if (href.includes("fields=sheets.properties")) {
      return { ok: true, json: async () => ({ sheets: [
        { properties: { title: "行程站", sheetId: 11 } },
        { properties: { title: "想去", sheetId: 22 } },
      ] }) };
    }
    if (href.includes("'行程站'!A:J")) return { ok: true, json: async () => ({ values: [["id"], ["D1-1"]] }) };
    if (href.includes("'想去'!A:I")) return { ok: true, json: async () => ({ values: [["id"], ["idea-xihua"]] }) };
    return { ok: true, json: async () => ({}) };
  };
  try {
    await sheet.saveWithGoogle("sheet", "token", {
      action: "upsert",
      kind: "stop",
      row: { id: "idea-xihua", day: 2, time: "14:00 – 15:00", name: "西華路", q: "西華路", addr: "", note: "", lat: 23.1, lng: 113.2, role: "plan" },
    });
  } finally {
    sheetContext.fetch = original;
  }
  assert(calls.some((call) => call.method === "POST" && call.href.includes(":append")), "moving an idea onto a day appends a stop");
  const removed = calls.find((call) => call.href.includes(":batchUpdate"));
  assert(removed && removed.body.includes('"sheetId":22'), "moving an idea onto a day removes the old idea row");
}

checkGoogleSave().then(checkLiveSheet).catch((err) => {
  console.error(err);
  process.exit(1);
});
