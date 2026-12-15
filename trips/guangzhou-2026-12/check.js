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
assert(trip.stops.some((s) => s.name.includes("達楊原味燉品")));
const yubaoxuan = trip.stops.find((s) => s.name.includes("御寶軒"));
assert(yubaoxuan && yubaoxuan.time.startsWith("11:00") && yubaoxuan.day === 3);
assert(!trip.stops.some((s) => s.name.includes("東方寶泰")));
assert(trip.ideas.some((s) => s.name.includes("明仔記")));
assert(trip.ideas.some((s) => s.name.includes("信行豐")));
assert(trip.ideas.some((s) => s.name.includes("盈豐")));
assert(trip.ideas.some((s) => s.name.includes("潮福")));
assert(trip.ideas.some((s) => s.name.includes("興悅")));
assert(trip.stops.some((s) => s.name === "陳家祠" && s.day === 2));
assert(trip.stops.some((s) => s.name === "進園" && s.day === 3));
assert(trip.ideas.some((s) => s.name.includes("長興路")));
assert(!trip.stops.some((s) => s.name.includes("長興路")));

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
const tripSrc = fs.readFileSync(path.join(dir, "trip.js"), "utf8");
const csvSrc = fs.readFileSync(path.join(dir, "Guangzhou_Trip_25-27Dec_GoogleMyMaps.csv"), "utf8");
assert(page.includes('src="trip.js"'));
assert(page.includes('var layerKey = "amap"'), "map opens on 高德");
assert(!page.includes("達楊原味燉品"), "stop names stay in trip.js");
for (const secret of ["伍灿", "伍燦", "赖楚", "賴楚", "9HE5LZ", "13A", "13B", "09C"]) {
  assert(!tripSrc.includes(secret) && !page.includes(secret) && !csvSrc.includes(secret), "privacy: " + secret);
}

const home = fs.readFileSync(path.join(dir, "../../index.html"), "utf8");
assert(home.includes("trips/" + trip.id + "/trip.js"), "home page must load this trip");

["../../shared/when.js", "../../shared/map.js", "../../shared/base.css", "../../shared/vendor/leaflet/leaflet.js", "../../shared/vendor/leaflet/leaflet.css"].forEach((rel) => {
  assert(fs.existsSync(path.join(dir, rel)), "missing " + rel);
});

console.log("ok " + trip.id + " (" + trip.stops.length + " stops, " + (trip.ideas || []).length + " ideas)");
