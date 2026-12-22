/* Read the trip Google Sheet, and turn a map click into a place that always keeps coordinates. */
var AnySheet = (function () {
  var SHEET_NAMES = ["行程", "日子", "行程站", "想去", "提示"];

  function text(value) {
    return value == null ? "" : String(value).trim();
  }

  function num(value) {
    var raw = text(value);
    if (!raw) return null;
    var n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }

  function parseCsv(source) {
    var input = String(source || "").replace(/^\uFEFF/, "");
    var rows = [];
    var row = [];
    var cell = "";
    var i = 0;
    var quoted = false;
    while (i < input.length) {
      var ch = input.charAt(i);
      if (quoted) {
        if (ch === '"') {
          if (input.charAt(i + 1) === '"') {
            cell += '"';
            i += 2;
            continue;
          }
          quoted = false;
          i += 1;
          continue;
        }
        cell += ch;
        i += 1;
        continue;
      }
      if (ch === '"') {
        quoted = true;
        i += 1;
        continue;
      }
      if (ch === ",") {
        row.push(cell);
        cell = "";
        i += 1;
        continue;
      }
      if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && input.charAt(i + 1) === "\n") i += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
        i += 1;
        continue;
      }
      cell += ch;
      i += 1;
    }
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  }

  function rowsFromCsv(csv) {
    var rows = parseCsv(csv);
    if (!rows.length) return [];
    var headers = rows[0].map(text);
    return rows.slice(1).filter(function (cells) {
      return cells.some(function (cell) { return text(cell); });
    }).map(function (cells) {
      var obj = {};
      headers.forEach(function (header, index) {
        if (header) obj[header] = text(cells[index]);
      });
      return obj;
    });
  }

  function validCoord(lat, lng) {
    return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  }

  function inGuangzhou(lat, lng) {
    return lat > 22.8 && lat < 23.5 && lng > 112.9 && lng < 113.7;
  }

  function mapNameFromGeo(geo) {
    if (!geo) return "";
    var named = text(geo.name);
    if (named) return named;
    var addr = geo.address || {};
    return text(addr.amenity || addr.shop || addr.tourism || addr.building || addr.road || addr.pedestrian || addr.neighbourhood || addr.suburb || addr.locality || "");
  }

  function draftFromClick(lat, lng, geo) {
    lat = Number(lat);
    lng = Number(lng);
    var mapName = mapNameFromGeo(geo);
    var unnamed = !mapName;
    var odd = !validCoord(lat, lng) || !inGuangzhou(lat, lng);
    var coordText = (Number.isFinite(lat) ? lat.toFixed(5) : "?") + ", " + (Number.isFinite(lng) ? lng.toFixed(5) : "?");
    var reminder;
    if (unnamed && odd) reminder = "地圖上沒有名稱，而且這個位置看起來不在廣州。已記下座標 " + coordText + "。請對照地圖補一個名稱。";
    else if (unnamed) reminder = "地圖上沒有名稱。已記下座標 " + coordText + "。請補一個名稱。";
    else if (odd) reminder = "地圖上的名稱是「" + mapName + "」，但這個位置看起來不在廣州。已記下座標，請確認。";
    else reminder = "地圖上的名稱是「" + mapName + "」。可以改名後再儲存。";
    return {
      name: unnamed ? ("未命名地點 " + coordText) : mapName,
      mapName: mapName,
      unnamed: unnamed,
      odd: odd,
      lat: lat,
      lng: lng,
      addr: geo && geo.display_name ? text(geo.display_name) : "",
      reminder: reminder,
    };
  }

  function setPath(target, path, value) {
    var parts = path.split(".");
    var cursor = target;
    for (var i = 0; i < parts.length - 1; i++) {
      cursor[parts[i]] = cursor[parts[i]] || {};
      cursor = cursor[parts[i]];
    }
    cursor[parts[parts.length - 1]] = value;
  }

  function applyMeta(trip, rows) {
    var fields = {};
    rows.forEach(function (row) {
      if (row["欄位"]) fields[row["欄位"]] = row["內容"] || "";
    });
    [
      "id", "place", "tagline", "summary", "start", "end", "updated", "travelers", "departFrom",
      "hotel.name", "hotel.addr", "hotel.nights",
      "outbound.code", "outbound.from", "outbound.to", "outbound.depart", "outbound.arrive", "outbound.note",
      "inbound.code", "inbound.from", "inbound.to", "inbound.depart", "inbound.arrive", "inbound.note",
    ].forEach(function (key) {
      if (fields[key]) setPath(trip, key, fields[key]);
    });
    if (fields.writeUrl) trip.sheetWriteUrl = fields.writeUrl;
  }

  function tripFromSheets(sheets, fallback) {
    var trip = JSON.parse(JSON.stringify(fallback));
    var stopRows = rowsFromCsv(sheets["行程站"] || "");
    if (!stopRows.length) throw new Error("行程站是空的");
    applyMeta(trip, rowsFromCsv(sheets["行程"] || ""));
    var dayRows = rowsFromCsv(sheets["日子"] || "");
    if (dayRows.length) {
      trip.days = dayRows.map(function (row) {
        return {
          id: Number(row.id),
          date: row.date,
          weekday: row.weekday,
          short: row.short,
          tab: row.tab,
          title: row.title,
          blurb: row.blurb,
          color: row.color,
        };
      }).filter(function (day) { return day.id && day.date; });
    }
    trip.stops = stopRows.map(function (row) {
      var stop = {
        id: row.id,
        day: Number(row.day),
        time: row.time,
        name: row.name,
        addr: row.addr,
        note: row.note,
        role: row.role === "backup" ? "backup" : "plan",
      };
      if (row.q) stop.q = row.q;
      var lat = num(row.lat);
      var lng = num(row.lng);
      if (lat != null && lng != null && validCoord(lat, lng)) {
        stop.lat = lat;
        stop.lng = lng;
      }
      return stop;
    }).filter(function (stop) { return stop.id && stop.name; });
    trip.ideas = rowsFromCsv(sheets["想去"] || "").map(function (row) {
      var idea = {
        id: row.id,
        name: row.name,
        status: row.status === "dropped" ? "dropped" : "idea",
      };
      ["q", "area", "addr", "note", "by"].forEach(function (key) {
        if (row[key]) idea[key] = row[key];
      });
      var lat = num(row.lat);
      var lng = num(row.lng);
      if (lat != null && lng != null && validCoord(lat, lng)) {
        idea.lat = lat;
        idea.lng = lng;
      }
      return idea;
    }).filter(function (idea) { return idea.id && idea.name; });
    var tips = rowsFromCsv(sheets["提示"] || "").map(function (row) { return row["提示"]; }).filter(Boolean);
    if (tips.length) trip.tips = tips;
    if (!trip.stops.length || !trip.days.length) throw new Error("試算表缺少日子或行程站");
    return trip;
  }

  function csvUrl(sheetId, name) {
    return "https://docs.google.com/spreadsheets/d/" + encodeURIComponent(sheetId) +
      "/gviz/tq?tqx=out:csv&sheet=" + encodeURIComponent(name) + "&_=" + Date.now();
  }

  function load(sheetId) {
    return Promise.all(SHEET_NAMES.map(function (name) {
      return fetch(csvUrl(sheetId, name), { cache: "no-store" }).then(function (res) {
        if (!res.ok) throw new Error(name + " " + res.status);
        return res.text().then(function (body) {
          if (body.indexOf("<html") >= 0 || body.indexOf("<HTML") >= 0) throw new Error(name + " 不是表格");
          return [name, body];
        });
      });
    })).then(function (pairs) {
      var sheets = {};
      pairs.forEach(function (pair) { sheets[pair[0]] = pair[1]; });
      return sheets;
    });
  }

  function readSaveResult(data) {
    if (!data || data.ok !== true) throw new Error((data && data.error) || "儲存失敗");
    return data;
  }

  function saveByJsonp(writeUrl, payload) {
    return new Promise(function (resolve, reject) {
      var callback = "anyTripsSave" + Date.now();
      var script = document.createElement("script");
      var timer = setTimeout(function () {
        cleanup();
        reject(new Error("儲存逾時"));
      }, 20000);
      function cleanup() {
        clearTimeout(timer);
        delete window[callback];
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      window[callback] = function (data) {
        cleanup();
        try { resolve(readSaveResult(data)); } catch (err) { reject(err); }
      };
      script.onerror = function () {
        cleanup();
        reject(new Error("儲存失敗"));
      };
      script.src = writeUrl + (writeUrl.indexOf("?") >= 0 ? "&" : "?") +
        "callback=" + encodeURIComponent(callback) +
        "&payload=" + encodeURIComponent(JSON.stringify(payload));
      document.body.appendChild(script);
    });
  }

  function save(writeUrl, payload) {
    if (!writeUrl) return Promise.reject(new Error("未設定儲存網址"));
    var answered = false;
    return fetch(writeUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    }).then(function (res) {
      return res.text().then(function (body) {
        var data = JSON.parse(body);
        answered = true;
        return readSaveResult(data);
      });
    }).catch(function (err) {
      if (answered) throw err;
      return saveByJsonp(writeUrl, payload);
    });
  }

  function sheetUrl(sheetId) {
    return "https://docs.google.com/spreadsheets/d/" + encodeURIComponent(sheetId) + "/edit";
  }

  return {
    parseCsv: parseCsv,
    rowsFromCsv: rowsFromCsv,
    tripFromSheets: tripFromSheets,
    draftFromClick: draftFromClick,
    mapNameFromGeo: mapNameFromGeo,
    validCoord: validCoord,
    inGuangzhou: inGuangzhou,
    load: load,
    save: save,
    sheetUrl: sheetUrl,
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = AnySheet;
