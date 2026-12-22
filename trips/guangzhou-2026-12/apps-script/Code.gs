/* Bound to the Guangzhou trip sheet. Deploy as a web app: execute as me, anyone can open.
   Set script property EDIT_CODE before the first save. The website asks editors for that code. */
var SHEET_ID = "1QJJkasNr0aORY4z5p7CLb6S5ATCC1BFnGuLwqTkRIiw";
var STOP_HEADERS = ["id", "day", "time", "name", "q", "addr", "note", "lat", "lng", "role"];
var IDEA_HEADERS = ["id", "name", "q", "area", "addr", "note", "lat", "lng", "status"];
var LOCKED = { "D1-1": true, "D1-2": true, "D3-1": true, "D3-2": true, "D3-3": true };

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function reply_(result, callback) {
  var body = JSON.stringify(result);
  if (callback && /^[A-Za-z_][A-Za-z0-9_]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + "(" + body + ")").setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return json_(result);
}

function handle_(body) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var cache = CacheService.getScriptCache();
    var misses = Number(cache.get("edit-miss") || "0");
    if (misses >= 8) return { ok: false, error: "編輯碼試太多次，請稍後再試" };
    var expected = PropertiesService.getScriptProperties().getProperty("EDIT_CODE");
    if (!expected || String(expected).length < 8 || body.code !== expected) {
      cache.put("edit-miss", String(misses + 1), 600);
      Utilities.sleep(400);
      return { ok: false, error: "編輯碼不對" };
    }
    cache.remove("edit-miss");
    if (body.action === "upsert") return upsert_(body);
    if (body.action === "drop") return drop_(body);
    if (body.action === "restore") return restore_(body);
    return { ok: false, error: "未知動作" };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  var params = (e && e.parameter) || {};
  if (params.payload || params.code) return reply_({ ok: false, error: "請用頁面儲存" }, params.callback);
  return reply_({ ok: true, service: "any-trips" }, params.callback);
}

function doPost(e) {
  var body;
  try { body = JSON.parse((e && e.postData && e.postData.contents) || "{}"); }
  catch (err) { return json_({ ok: false, error: "內容無法讀取" }); }
  return json_(handle_(body));
}

function book_() {
  return SpreadsheetApp.openById(SHEET_ID);
}

function sheet_(name) {
  var sheet = book_().getSheetByName(name);
  if (!sheet) throw new Error("找不到工作表 " + name);
  return sheet;
}

function text_(value) {
  return value == null ? "" : String(value).trim();
}

function coord_(value, min, max) {
  if (value === "" || value == null) return "";
  var n = Number(value);
  if (!isFinite(n) || n < min || n > max) throw new Error("座標超出範圍");
  return n;
}

function cleanRow_(kind, row) {
  row = row || {};
  var id = text_(row.id);
  var name = text_(row.name);
  if (!id || !name) throw new Error("需要編號和名稱");
  if (id.length > 80 || name.length > 120) throw new Error("名稱太長");
  var lat = coord_(row.lat, -90, 90);
  var lng = coord_(row.lng, -180, 180);
  if ((lat === "") !== (lng === "")) throw new Error("緯度和經度要一起填");
  if (kind === "stop") {
    var day = Number(row.day);
    if (day !== 1 && day !== 2 && day !== 3) throw new Error("日子只能是 1、2 或 3");
    return {
      id: id,
      day: day,
      time: text_(row.time) || "待定",
      name: name,
      q: text_(row.q),
      addr: text_(row.addr),
      note: text_(row.note),
      lat: lat,
      lng: lng,
      role: row.role === "backup" ? "backup" : "plan",
    };
  }
  return {
    id: id,
    name: name,
    q: text_(row.q),
    area: text_(row.area),
    addr: text_(row.addr),
    note: text_(row.note),
    lat: lat,
    lng: lng,
    status: row.status === "dropped" ? "dropped" : "idea",
  };
}

function values_(row, headers) {
  return headers.map(function (header) { return row[header] == null ? "" : row[header]; });
}

function findRow_(sheet, id) {
  var last = sheet.getLastRow();
  if (last < 2) return 0;
  var ids = sheet.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === id) return i + 2;
  }
  return 0;
}

function writeRow_(sheet, headers, row) {
  var at = findRow_(sheet, row.id);
  var values = values_(row, headers);
  if (at) sheet.getRange(at, 1, 1, headers.length).setValues([values]);
  else sheet.appendRow(values);
}

function deleteId_(sheet, id) {
  var at = findRow_(sheet, id);
  if (at) sheet.deleteRow(at);
}

function touchUpdated_() {
  var sheet = sheet_("行程");
  var last = sheet.getLastRow();
  var rows = sheet.getRange(1, 1, last, 2).getValues();
  var today = Utilities.formatDate(new Date(), "Asia/Hong_Kong", "yyyy-MM-dd");
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === "updated") {
      sheet.getRange(i + 1, 2).setValue(today);
      return;
    }
  }
}

function upsert_(body) {
  var kind = body.kind === "stop" ? "stop" : "idea";
  var row = cleanRow_(kind, body.row);
  if (LOCKED[row.id] && body.confirmLocked !== true) throw new Error("這是已訂項目，要確認後才能改");
  var stops = sheet_("行程站");
  var ideas = sheet_("想去");
  if (kind === "stop") {
    writeRow_(stops, STOP_HEADERS, row);
    deleteId_(ideas, row.id);
  } else {
    writeRow_(ideas, IDEA_HEADERS, row);
    if (!LOCKED[row.id]) deleteId_(stops, row.id);
  }
  touchUpdated_();
  return { ok: true, id: row.id };
}

function drop_(body) {
  var id = text_(body.id);
  if (!id) throw new Error("缺少編號");
  if (LOCKED[id]) throw new Error("已訂項目不能擱置");
  var ideas = sheet_("想去");
  var at = findRow_(ideas, id);
  if (!at) throw new Error("找不到這個想法");
  ideas.getRange(at, 9).setValue("dropped");
  touchUpdated_();
  return { ok: true, id: id };
}

function restore_(body) {
  var id = text_(body.id);
  if (!id) throw new Error("缺少編號");
  var ideas = sheet_("想去");
  var at = findRow_(ideas, id);
  if (!at) throw new Error("找不到這個想法");
  ideas.getRange(at, 9).setValue("idea");
  touchUpdated_();
  return { ok: true, id: id };
}

function formatWorkbook() {
  var book = book_();
  var specs = {
    "行程": [140, 520],
    "日子": [60, 120, 70, 90, 140, 280, 420, 90],
    "行程站": [90, 60, 130, 280, 180, 320, 420, 90, 90, 80],
    "想去": [160, 280, 180, 80, 320, 420, 90, 90, 80],
    "提示": [60, 640],
  };
  Object.keys(specs).forEach(function (name) {
    var sheet = book.getSheetByName(name);
    if (!sheet) return;
    var widths = specs[name];
    var lastCol = Math.max(sheet.getLastColumn(), widths.length);
    var lastRow = Math.max(sheet.getLastRow(), 1);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, lastCol).setFontWeight("bold").setBackground("#1c1915").setFontColor("#f6f1e8");
    sheet.getRange(1, 1, lastRow, lastCol).setWrap(true).setVerticalAlignment("top");
    widths.forEach(function (width, index) { sheet.setColumnWidth(index + 1, width); });
    if (lastRow > 1) sheet.getRange(2, 1, lastRow - 1, lastCol).setBackground("#fffcf8");
    sheet.autoResizeRows(1, lastRow);
  });
  var stops = book.getSheetByName("行程站");
  var ideas = book.getSheetByName("想去");
  if (stops && stops.getLastRow() > 1) stops.getRange(2, 8, stops.getLastRow() - 1, 2).setNumberFormat("0.00000");
  if (ideas && ideas.getLastRow() > 1) ideas.getRange(2, 7, ideas.getLastRow() - 1, 2).setNumberFormat("0.00000");
}
