/* Dates are Guangzhou / Hong Kong calendar (UTC+8), not the viewer's zone. */
var AnyWhen = (function () {
  function hkISO(now) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Hong_Kong",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now || new Date());
  }

  function daysUntil(targetIso, now) {
    var today = hkISO(now || new Date());
    var a = Date.parse(today + "T00:00:00Z");
    var b = Date.parse(targetIso + "T00:00:00Z");
    return Math.round((b - a) / 86400000);
  }

  function tripPhase(todayIso, startIso, endIso) {
    if (todayIso < startIso) return "before";
    if (todayIso > endIso) return "after";
    return "during";
  }

  function formatMD(iso) {
    var parts = iso.split("-").map(Number);
    return parts[1] + "/" + parts[2];
  }

  function formatRange(startIso, endIso) {
    var s = startIso.split("-").map(Number);
    var e = endIso.split("-").map(Number);
    var right = s[0] === e[0] ? e[1] + "/" + e[2] : e[0] + "/" + e[1] + "/" + e[2];
    return s[1] + "/" + s[2] + " – " + right;
  }

  function phaseText(trip, now) {
    var clock = now || new Date();
    var today = hkISO(clock);
    var phase = tripPhase(today, trip.start, trip.end);
    if (phase === "after") return "這趟已結束";
    if (phase === "before") {
      var n = daysUntil(trip.start, clock);
      if (n === 1) return "聽日出發";
      if (n <= 0) return "今日出發";
      return "還有 " + n + " 日";
    }
    var day = (trip.days || []).find(function (d) { return d.date === today; });
    return day ? "今日 · Day " + day.id : "行程進行中";
  }

  function timeRangeOn(dateIso, timeLabel) {
    var m = String(timeLabel).match(/(\d{1,2}):(\d{2})\s*[–—-]\s*(\d{1,2}):(\d{2})/);
    if (!m) return null;
    function at(hh, mm) {
      return Date.parse(dateIso + "T" + String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0") + ":00+08:00");
    }
    var start = at(m[1], m[2]);
    var end = at(m[3], m[4]);
    if (end < start) end += 86400000;
    return { start: start, end: end };
  }

  function agenda(days, stops, now) {
    var clock = now || new Date();
    var today = hkISO(clock);
    var t = clock.getTime();
    var current = [];
    var later = [];
    days.forEach(function (day) {
      if (day.date < today) return;
      stops.filter(function (s) { return s.day === day.id; }).forEach(function (stop) {
        var range = timeRangeOn(day.date, stop.time);
        if (!range) {
          later.push(stop);
          return;
        }
        if (t >= range.start && t <= range.end) current.push(stop);
        else if (t < range.start) later.push(stop);
      });
    });
    return {
      kind: current.length ? "now" : later.length ? "next" : "done",
      current: current,
      next: later[0] || null,
    };
  }

  function agendaLine(days, stops, now) {
    var state = agenda(days, stops, now);
    if (state.kind === "now") {
      return {
        kind: "now",
        kicker: "而家",
        text: state.current.map(function (s) { return s.name; }).join("、"),
        id: state.current[0].id,
      };
    }
    if (state.kind === "next" && state.next) {
      var day = days.find(function (d) { return d.id === state.next.day; });
      var start = String(state.next.time).split(/[–—-]/)[0].trim();
      var when = day ? formatMD(day.date) + " " + start : start;
      return { kind: "next", kicker: "下一站", text: when + " · " + state.next.name, id: state.next.id };
    }
    return { kind: "done", kicker: "行程", text: "這趟已結束", id: null };
  }

  return {
    hkISO: hkISO,
    daysUntil: daysUntil,
    tripPhase: tripPhase,
    formatMD: formatMD,
    formatRange: formatRange,
    phaseText: phaseText,
    timeRangeOn: timeRangeOn,
    agenda: agenda,
    agendaLine: agendaLine,
  };
})();
