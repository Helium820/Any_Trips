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

  function allowedWriteUrl(writeUrl) {
    return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(writeUrl || "");
  }

  function save(writeUrl, payload) {
    if (!allowedWriteUrl(writeUrl)) return Promise.reject(new Error("未設定儲存網址"));
    return fetch(writeUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    }).then(function (res) {
      return res.text().then(function (body) {
        var data;
        try { data = JSON.parse(body); } catch (err) { throw new Error("儲存回應無法讀取"); }
        return readSaveResult(data);
      });
    });
  }

  function sheetUrl(sheetId) {
    return "https://docs.google.com/spreadsheets/d/" + encodeURIComponent(sheetId) + "/edit";
  }

  var STOP_HEADERS = ["id", "day", "time", "name", "q", "addr", "note", "lat", "lng", "role"];
  var IDEA_HEADERS = ["id", "name", "q", "area", "addr", "note", "lat", "lng", "status"];

  function rowValues(kind, row) {
    var headers = kind === "stop" ? STOP_HEADERS : IDEA_HEADERS;
    return headers.map(function (header) {
      return row[header] == null ? "" : row[header];
    });
  }

  function sheetsApi(sheetId, token, path, options) {
    options = options || {};
    options.headers = Object.assign({
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    }, options.headers || {});
    return fetch("https://sheets.googleapis.com/v4/spreadsheets/" + encodeURIComponent(sheetId) + path, options).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          var message = data && data.error && data.error.message ? data.error.message : "試算表寫入失敗";
          if (/not supported for this document|Office|xlsx/i.test(message)) {
            throw new Error("這份檔案仍是 Excel，要先在 Google 試算表用「另存為 Google 試算表」。");
          }
          if (res.status === 401) throw new Error("登入已過期，請重新用 Google 登入。");
          if (res.status === 403) throw new Error("這個 Google 帳戶沒有編輯權限。");
          throw new Error(message);
        }
        return data;
      });
    });
  }

  function findRowIndex(values, id) {
    for (var i = 1; i < values.length; i++) {
      if (String(values[i][0] || "") === id) return i;
    }
    return -1;
  }

  function sheetGids(sheetId, token) {
    return sheetsApi(sheetId, token, "?fields=sheets.properties").then(function (data) {
      var gids = {};
      (data.sheets || []).forEach(function (item) {
        if (item.properties && item.properties.title) gids[item.properties.title] = item.properties.sheetId;
      });
      return gids;
    });
  }

  function deleteSheetRow(sheetId, token, gid, rowIndex) {
    return sheetsApi(sheetId, token, ":batchUpdate", {
      method: "POST",
      body: JSON.stringify({
        requests: [{
          deleteDimension: {
            range: { sheetId: gid, dimension: "ROWS", startIndex: rowIndex, endIndex: rowIndex + 1 },
          },
        }],
      }),
    });
  }

  function saveWithGoogle(sheetId, token, payload) {
    if (!sheetId || !token) return Promise.reject(new Error("請先用 Google 登入"));
    var stopsRange = "'行程站'!A:J";
    var ideasRange = "'想去'!A:I";
    return Promise.all([
      sheetsApi(sheetId, token, "/values/" + encodeURIComponent(stopsRange)),
      sheetsApi(sheetId, token, "/values/" + encodeURIComponent(ideasRange)),
      sheetGids(sheetId, token),
    ]).then(function (pair) {
      var stops = pair[0].values || [];
      var ideas = pair[1].values || [];
      var gids = pair[2];
      if (payload.action === "drop" || payload.action === "restore") {
        var ideaAt = findRowIndex(ideas, payload.id);
        if (ideaAt < 0) throw new Error("找不到這個想法");
        return sheetsApi(sheetId, token, "/values/" + encodeURIComponent("'想去'!I" + (ideaAt + 1)) + "?valueInputOption=USER_ENTERED", {
          method: "PUT",
          body: JSON.stringify({ values: [[payload.action === "drop" ? "dropped" : "idea"]] }),
        }).then(function () { return { ok: true }; });
      }
      if (payload.action !== "upsert") throw new Error("未知動作");
      var kind = payload.kind === "stop" ? "stop" : "idea";
      var row = payload.row || {};
      if (!row.id || !row.name) throw new Error("需要編號和名稱");
      var values = [rowValues(kind, row)];
      var target = kind === "stop" ? stops : ideas;
      var at = findRowIndex(target, row.id);
      var sheetName = kind === "stop" ? "行程站" : "想去";
      var endCol = kind === "stop" ? "J" : "I";
      var otherName = kind === "stop" ? "想去" : "行程站";
      var otherAt = findRowIndex(kind === "stop" ? ideas : stops, row.id);
      var write = at >= 0
        ? sheetsApi(sheetId, token, "/values/" + encodeURIComponent("'" + sheetName + "'!A" + (at + 1) + ":" + endCol + (at + 1)) + "?valueInputOption=USER_ENTERED", {
          method: "PUT",
          body: JSON.stringify({ values: values }),
        })
        : sheetsApi(sheetId, token, "/values/" + encodeURIComponent("'" + sheetName + "'!A:" + endCol) + ":append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS", {
          method: "POST",
          body: JSON.stringify({ values: values }),
        });
      return write.then(function () {
        if (otherAt < 0) return { ok: true };
        if (gids[otherName] == null) throw new Error("找不到「" + otherName + "」分頁");
        return deleteSheetRow(sheetId, token, gids[otherName], otherAt).then(function () { return { ok: true }; });
      });
    });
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
    saveWithGoogle: saveWithGoogle,
    rowValues: rowValues,
    allowedWriteUrl: allowedWriteUrl,
    sheetUrl: sheetUrl,
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = AnySheet;
