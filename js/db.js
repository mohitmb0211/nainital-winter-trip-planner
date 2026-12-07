/* ==========================================================================
   js/db.js — Multi-DB Engine, Private Vault Security, Dynamic Dates & Sync
   ========================================================================== */
(() => {
  "use strict";

  const C = window.TripApp.cfg;
  const D0 = window.TripApp.data;

  // Complete Relational Multi-DB Apps Script (Supports arbitrary cities, dates, 1..N days & Script Properties AI)
  const APPS_SCRIPT_CODE = `function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getCityId_(e, parsed) {
  var raw = (parsed && (parsed.city_id || parsed.city)) || (e && e.parameter && (e.parameter.city_id || e.parameter.city)) || "nainital";
  var clean = String(raw).toLowerCase().replace(/[^a-z0-9_-]/g, "").trim();
  return clean || "nainital";
}

function checkPin_(e, parsed) {
  var reqPin = PropertiesService.getScriptProperties().getProperty("ACCESS_PIN");
  if (!reqPin) return true;
  var got = (parsed && parsed.pin) || (e && e.parameter && e.parameter.pin) || "";
  return String(got) === String(reqPin);
}

function safeParseJson_(val, fallback) {
  if (val === null || val === undefined || val === "") return fallback;
  if (typeof val === "object") return val;
  var s = String(val).trim();
  if (!s || (s.charAt(0) !== "{" && s.charAt(0) !== "[")) return fallback;
  try { return JSON.parse(s); } catch (err) { return fallback; }
}

function readTableObjects_(ss, sheetName, cityId) {
  var sh = ss.getSheetByName(sheetName);
  if (!sh || sh.getLastRow() < 1) return { headers: [], rows: [] };
  var vals = sh.getDataRange().getValues();
  if (!vals.length) return { headers: [], rows: [] };
  var headers = vals[0].map(function (h) { return String(h || "").trim(); });
  var cityCol = headers.indexOf("city_id");
  var targetCity = cityId ? String(cityId).toLowerCase() : "";
  var out = [];
  for (var r = 1; r < vals.length; r++) {
    var row = vals[r];
    if (row.join("") === "") continue;
    if (targetCity && cityCol !== -1 && String(row[cityCol]).toLowerCase().trim() !== targetCity) continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var h = headers[c];
      if (!h) continue;
      var cell = row[c];
      if (h.slice(-5) === "_json") {
        obj[h] = safeParseJson_(cell, h.indexOf("meta") !== -1 || h.indexOf("extra") !== -1 ? {} : []);
      } else {
        obj[h] = cell;
      }
    }
    out.push(obj);
  }
  return { headers: headers, rows: out };
}

function ensureSheetHeaders_(ss, sheetName, defaultHeaders) {
  var sh = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);
  if (sh.getLastRow() < 1) {
    sh.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders]);
  }
  return sh;
}

function writePartitionedTable_(ss, sheetName, defaultHeaders, cityId, newObjs) {
  var sh = ensureSheetHeaders_(ss, sheetName, defaultHeaders);
  var vals = sh.getDataRange().getValues();
  var headers = vals[0].map(function (h) { return String(h || "").trim(); });
  if (!headers.length || !headers[0]) {
    headers = defaultHeaders.slice();
  } else {
    for (var hi = 0; hi < defaultHeaders.length; hi++) {
      if (headers.indexOf(defaultHeaders[hi]) === -1) headers.push(defaultHeaders[hi]);
    }
  }
  var cityCol = headers.indexOf("city_id");
  var kept = [];
  for (var r = 1; r < vals.length; r++) {
    if (vals[r].join("") === "") continue;
    if (cityCol === -1 || String(vals[r][cityCol]).toLowerCase().trim() !== cityId) {
      kept.push(vals[r]);
    }
  }
  var appended = (newObjs || []).map(function (obj) {
    return headers.map(function (h) {
      if (h === "city_id") return cityId;
      var v = obj[h];
      if (v === undefined || v === null) return "";
      if (h.slice(-5) === "_json") return typeof v === "string" ? v : JSON.stringify(v);
      return v;
    });
  });
  var all = [headers].concat(kept).concat(appended);
  sh.clearContents();
  if (all.length > 0) sh.getRange(1, 1, all.length, headers.length).setValues(all);
}

function upsertRowById_(ss, sheetName, defaultHeaders, cityId, obj) {
  var sh = ensureSheetHeaders_(ss, sheetName, defaultHeaders);
  var vals = sh.getDataRange().getValues();
  var headers = vals[0].map(function (h) { return String(h || "").trim(); });
  for (var hi = 0; hi < defaultHeaders.length; hi++) {
    if (headers.indexOf(defaultHeaders[hi]) === -1) {
      headers.push(defaultHeaders[hi]);
      sh.getRange(1, headers.length).setValue(defaultHeaders[hi]);
    }
  }
  var cityCol = headers.indexOf("city_id");
  var idKey = headers.indexOf("id") !== -1 ? "id" : (headers.indexOf("uid") !== -1 ? "uid" : headers[0]);
  var idCol = headers.indexOf(idKey);
  var matchId = String(obj[idKey] || "");
  var serialized = headers.map(function (h) {
    if (h === "city_id") return cityId;
    var v = obj[h];
    if (v === undefined || v === null) return "";
    if (h.slice(-5) === "_json") return typeof v === "string" ? v : JSON.stringify(v);
    return v;
  });
  if (matchId && idCol !== -1) {
    for (var r = 1; r < vals.length; r++) {
      var sameCity = cityCol === -1 || String(vals[r][cityCol]).toLowerCase().trim() === cityId;
      if (sameCity && String(vals[r][idCol]) === matchId) {
        sh.getRange(r + 1, 1, 1, headers.length).setValues([serialized]);
        return;
      }
    }
  }
  sh.appendRow(serialized);
}

function readCities_(ss) {
  var q = readTableObjects_(ss, "_Cities", "");
  return q.rows.map(function (r) {
    var cid = String(r.city_id || "").toLowerCase();
    var cname = String(r.city_name || cid);
    return {
      city_id: cid, id: cid, city_name: cname, name: cname, module: cname,
      dates: String(r.dates || "Flexible"),
      startDate: String(r.start_date || ""),
      endDate: String(r.end_date || ""),
      subtitle: String(r.subtitle || "4 Travelers"),
      cousins: Array.isArray(r.cousins_json) ? r.cousins_json : null,
      activity: Array.isArray(r.activity_json) ? r.activity_json : [],
      dayMeta: r.day_meta_json && typeof r.day_meta_json === "object" ? r.day_meta_json : {},
      quickCalls: Array.isArray(r.quick_calls_json) ? r.quick_calls_json : [],
      day3_mode: String(r.day3_mode || "clear"),
      updated_at: r.updated_at || 0
    };
  }).filter(function (c) { return !!c.id; });
}

function upsertCityRegistry_(ss, cityId, cm, st, nowVal) {
  var headers = ["city_id", "city_name", "dates", "start_date", "end_date", "subtitle", "cousins_json", "day_meta_json", "quick_calls_json", "day3_mode", "active", "updated_at", "activity_json"];
  upsertRowById_(ss, "_Cities", headers, cityId, {
    city_id: cityId,
    city_name: (cm && (cm.city_name || cm.name)) || cityId.charAt(0).toUpperCase() + cityId.slice(1),
    dates: (cm && cm.dates) || "Flexible",
    start_date: (cm && cm.startDate) || "",
    end_date: (cm && cm.endDate) || "",
    subtitle: (cm && cm.subtitle) || "4 Travelers",
    cousins_json: (st && st.cousins) || ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"],
    day_meta_json: (cm && cm.dayMeta) || {},
    quick_calls_json: (st && st.quickCalls) || (cm && cm.quickCalls) || [],
    day3_mode: (st && st.day3Mode) || "clear",
    active: true,
    updated_at: nowVal,
    activity_json: (st && Array.isArray(st.activity) ? st.activity.slice(0, 60) : [])
  });
}

function readTheme_(ss) {
  var sh = ss.getSheetByName("_Theme");
  var theme = {};
  if (!sh || sh.getLastRow() < 2) return theme;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][0]) theme[String(rows[i][0])] = String(rows[i][1] || "");
  }
  return theme;
}

function readSchemaMap_(ss) {
  var q = readTableObjects_(ss, "_Schema", "");
  var schema = {};
  for (var i = 0; i < q.rows.length; i++) {
    var r = q.rows[i];
    var t = String(r.table_name || "_Places");
    if (!schema[t]) schema[t] = [];
    schema[t].push({ field: r.field, type: r.type, required: r.required, allowed: r.allowed_or_bounds });
  }
  return schema;
}

function buildStateFromDB_(ss, cityId, citiesList) {
  var cityRow = null;
  for (var i = 0; i < citiesList.length; i++) {
    if (citiesList[i].id === cityId) { cityRow = citiesList[i]; break; }
  }
  var profilesQ = readTableObjects_(ss, "_Profiles", cityId);
  var activityQ = readTableObjects_(ss, "_Activity", cityId);
  var placesQ = readTableObjects_(ss, "_Places", cityId);
  var itinQ = readTableObjects_(ss, "_Itinerary", cityId);
  var notesQ = readTableObjects_(ss, "_Notes", cityId);
  var budgetQ = readTableObjects_(ss, "_Budget", cityId);
  var packQ = readTableObjects_(ss, "_Packing", cityId);

  var counts = {
    places: placesQ.rows.length, stops: itinQ.rows.length, notes: notesQ.rows.length,
    budget: budgetQ.rows.length, packing: packQ.rows.length,
    profiles: profilesQ.rows.length, activity: activityQ.rows.length
  };
  if (counts.stops + counts.notes + counts.budget + counts.packing + counts.places + counts.profiles + counts.activity === 0) {
    return { state: null, counts: counts };
  }

  profilesQ.rows.sort(function (a, b) { return (Number(a.slot_order) || 0) - (Number(b.slot_order) || 0); });
  var parsedProfiles = profilesQ.rows.filter(function (pr) { return pr.profile_id && pr.name; }).slice(0, 4).map(function (pr, idx) {
    return {
      id: String(pr.profile_id || ("p" + (idx + 1))),
      slot: idx,
      name: String(pr.name),
      aliases: Array.isArray(pr.aliases_json) ? pr.aliases_json : []
    };
  });
  var parsedActivity = activityQ.rows.filter(function (a) { return a.who && a.action; }).map(function (a) {
    return {
      id: String(a.id || ""),
      profileId: String(a.profile_id || ""),
      who: String(a.who || ""),
      action: String(a.action || ""),
      dayKey: String(a.day_key || ""),
      fromName: String(a.from_name || ""),
      toName: String(a.to_name || ""),
      detail: String(a.detail || ""),
      clock: String(a.clock || ""),
      ts: Number(a.ts) || 0
    };
  }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, 60);

  var days = {};
  var votes = {};
  itinQ.rows.sort(function (a, b) { return (Number(a.slot_order) || 0) - (Number(b.slot_order) || 0); });
  for (var j = 0; j < itinQ.rows.length; j++) {
    var s = itinQ.rows[j];
    var dk = String(s.day_key || "1");
    if (!days[dk]) days[dk] = [];
    var uid = String(s.uid || ("s_" + j));
    var sm = s.meta_json && typeof s.meta_json === "object" ? s.meta_json : {};
    var stopObj = {
      uid: uid,
      placeId: String(s.place_id || ""),
      time: String(s.time || "Flexible"),
      dur: Number(s.dur) || 60,
      cost: Number(s.cost) || 0,
      tip: String(s.tip || "")
    };
    if (sm.by) stopObj.by = String(sm.by);
    if (sm.byId) stopObj.byId = String(sm.byId);
    if (sm.fromName) stopObj.fromName = String(sm.fromName);
    if (sm.changedAt) stopObj.changedAt = String(sm.changedAt);
    if (sm.mergedCount && Number(sm.mergedCount) > 1) stopObj.mergedCount = Number(sm.mergedCount);
    days[dk].push(stopObj);
    var up = Array.isArray(s.votes_up_json) ? s.votes_up_json : [];
    var down = Array.isArray(s.votes_down_json) ? s.votes_down_json : [];
    if (up.length || down.length) votes[uid] = { up: up, down: down };
  }

  var places = placesQ.rows.filter(function (pr) { return pr.id && pr.name; }).map(function (pr) {
    return {
      id: String(pr.id), name: String(pr.name), cat: String(pr.cat || "Cafe"),
      zone: String(pr.zone || ""), rating: pr.rating !== "" && pr.rating !== null ? Number(pr.rating) : null,
      closedDay: String(pr.closedDay || "None"), hours: String(pr.hours || ""), cost: Number(pr.cost) || 0,
      phone: String(pr.phone || ""), address: String(pr.address || ""), status: String(pr.status || "Verified"),
      famous: String(pr.famous || ""), notes: String(pr.notes || ""), sourceUrl: String(pr.sourceUrl || ""),
      photo_url: String(pr.photo_url || ""), extra: pr.extra_json && typeof pr.extra_json === "object" ? pr.extra_json : {}
    };
  });

  return {
    counts: counts,
    state: {
      updatedAt: (cityRow && cityRow.updated_at) || Date.now(),
      cousins: parsedProfiles.length === 4 ? parsedProfiles.map(function (p) { return p.name; }) : ((cityRow && cityRow.cousins) || ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"]),
      profiles: parsedProfiles.length === 4 ? parsedProfiles : null,
      day3Mode: (cityRow && cityRow.day3_mode) || "clear",
      quickCalls: (cityRow && cityRow.quickCalls) || [],
      customPlaces: places,
      days: days,
      votes: votes,
      activity: parsedActivity.length ? parsedActivity : ((cityRow && Array.isArray(cityRow.activity)) ? cityRow.activity : []),
      notes: notesQ.rows.map(function (n) {
        return {
          id: String(n.id || ""), author: String(n.author || "Traveler"), tag: String(n.tag || "Idea"),
          scope: String(n.scope || "All Days"), text: String(n.text || ""),
          resolved: String(n.resolved).toUpperCase() === "TRUE" || n.resolved === true,
          likes: Array.isArray(n.likes_json) ? n.likes_json : [], ts: String(n.ts || "Now")
        };
      }),
      budget: budgetQ.rows.map(function (b) {
        return {
          id: String(b.id || ""), category: String(b.category || ""), total: Number(b.total) || 0,
          paidBy: String(b.paidBy || ""), settled: String(b.settled).toUpperCase() === "TRUE" || b.settled === true, note: String(b.note || "")
        };
      }),
      packing: packQ.rows.map(function (pk) {
        return {
          id: String(pk.id || ""), cat: String(pk.cat || "Gear"), text: String(pk.text || ""),
          done: String(pk.done).toUpperCase() === "TRUE" || pk.done === true
        };
      })
    }
  };
}

function enrichSpotWithGemini_(query, city) {
  var apiKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
  if (!apiKey) return { ok: false, error: "Set GEMINI_API_KEY in Apps Script Project Settings -> Script Properties." };
  var payload = {
    model: "gemini-4-hydrogen",
    input: "Research and return verified travel details for this spot or cafe in " + city + ": " + query + ". Fill hours, est. cost per person in INR (integer), phone if available, exact address, famous dishes or activities, practical notes, closedDay (None, Mon, Tue, Wed, Thu, Fri, Sat, Sun, or Closed), suggested_mins (integer stay minutes e.g. 60), best_time (e.g. Morning, Sunset), and approximate lat/lng numbers for route timing.",
    tools: [{ type: "google_search" }, { type: "url_context" }],
    response_format: {
      type: "text", mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          name: { type: "string" }, cat: { type: "string" }, zone: { type: "string" },
          rating: { type: "number" }, closedDay: { type: "string" }, hours: { type: "string" },
          cost: { type: "integer" }, phone: { type: "string" }, address: { type: "string" },
          status: { type: "string" }, famous: { type: "string" }, notes: { type: "string" },
          suggested_mins: { type: "integer" }, best_time: { type: "string" },
          lat: { type: "number" }, lng: { type: "number" }
        },
        required: ["name", "cat", "zone", "hours", "cost", "address", "famous", "notes"]
      }
    }
  };
  var resp = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "post", contentType: "application/json",
    headers: { "x-goog-api-key": apiKey, "Api-Revision": "2026-05-20" },
    payload: JSON.stringify(payload), muteHttpExceptions: true
  });
  if (resp.getResponseCode() >= 400) return { ok: false, error: "Gemini API HTTP " + resp.getResponseCode() };
  var data = JSON.parse(resp.getContentText());
  var rawText = "";
  var outputs = data && data.outputs ? data.outputs : [];
  for (var i = outputs.length - 1; i >= 0; i--) {
    var stp = outputs[i];
    if (stp.type === "model_output" || stp.role === "model" || !stp.type) {
      if (typeof stp.text === "string" && stp.text) { rawText = stp.text; break; }
      if (Array.isArray(stp.content)) {
        for (var j = 0; j < stp.content.length; j++) {
          if (stp.content[j].type === "text" && stp.content[j].text) { rawText = stp.content[j].text; break; }
        }
      }
      if (rawText) break;
    }
  }
  if (!rawText) return { ok: false, error: "Gemini returned no text output" };
  return { ok: true, spot: JSON.parse(rawText) };
}

function doGet(e) {
  if (!checkPin_(e, null)) return jsonOut_({ ok: false, error: "Access PIN required or invalid" });
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var cityId = getCityId_(e, null);
  var action = (e && e.parameter && e.parameter.action) || "pull";
  var table = e && e.parameter && e.parameter.table ? String(e.parameter.table) : "";
  if (action === "query" && table) {
    var q = readTableObjects_(ss, table, table === "_Schema" || table === "_Cities" || table === "_Theme" ? "" : cityId);
    return jsonOut_({ ok: true, db_mode: "relational", table: table, city_id: cityId, count: q.rows.length, schema: readSchemaMap_(ss)[table] || [], rows: q.rows });
  }
  var citiesList = readCities_(ss);
  var assembled = buildStateFromDB_(ss, cityId, citiesList);
  return jsonOut_({ ok: true, db_mode: "relational", city_id: cityId, cities: citiesList, theme: readTheme_(ss), schema: readSchemaMap_(ss), counts: assembled.counts, state: assembled.state });
}

function doPost(e) {
  var raw = e && e.postData && e.postData.contents ? String(e.postData.contents) : "";
  if (!raw || raw.length > 250000) return jsonOut_({ ok: false, error: "Invalid payload size" });
  var parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") return jsonOut_({ ok: false, error: "Invalid JSON body" });
  if (!checkPin_(e, parsed)) return jsonOut_({ ok: false, error: "Invalid Access PIN" });
  var cityId = getCityId_(e, parsed);
  if (parsed.action === "enrichSpot") return jsonOut_(enrichSpotWithGemini_(String(parsed.query || ""), cityId));

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    var nowMs = Date.now();
    if (parsed.action === "upsertRow" && parsed.table && parsed.row) {
      var tbl = String(parsed.table);
      var defHeaders = tbl === "_Notes" ? ["city_id", "id", "author", "tag", "scope", "text", "resolved", "likes_json", "ts"]
        : tbl === "_Budget" ? ["city_id", "id", "category", "total", "paidBy", "settled", "note"]
        : tbl === "_Packing" ? ["city_id", "id", "cat", "text", "done"]
        : ["city_id", "id", "name", "cat", "zone", "rating", "closedDay", "hours", "cost", "phone", "address", "status", "famous", "notes", "sourceUrl", "photo_url", "extra_json"];
      upsertRowById_(ss, tbl, defHeaders, cityId, parsed.row);
      return jsonOut_({ ok: true, city_id: cityId, table: tbl });
    }
    if (parsed.themePreset) {
      var ts = ss.getSheetByName("_Theme");
      if (ts && ts.getLastRow() >= 2) {
        var tRows = ts.getRange(2, 1, ts.getLastRow() - 1, 1).getValues();
        for (var k = 0; k < tRows.length; k++) {
          if (String(tRows[k][0]) === "brand_preset") { ts.getRange(k + 2, 2).setValue(String(parsed.themePreset)); break; }
        }
      }
    }
    var st = parsed.state || parsed.payload;
    if (parsed.cityMeta || st) upsertCityRegistry_(ss, cityId, parsed.cityMeta, st, nowMs);
    if (st) {
      if (Array.isArray(st.customPlaces) && st.customPlaces.length) {
        var pHeaders = ["city_id", "id", "name", "cat", "zone", "rating", "closedDay", "hours", "cost", "phone", "address", "status", "famous", "notes", "sourceUrl", "photo_url", "extra_json"];
        for (var pi = 0; pi < st.customPlaces.length; pi++) {
          var cp = Object.assign({}, st.customPlaces[pi], { extra_json: st.customPlaces[pi].extra || {} });
          upsertRowById_(ss, "_Places", pHeaders, cityId, cp);
        }
      }
      var itinObjs = [];
      var dayKeys = Object.keys(st.days || {});
      for (var d = 0; d < dayKeys.length; d++) {
        var dk = dayKeys[d];
        var stops = st.days[dk] || [];
        for (var idx = 0; idx < stops.length; idx++) {
          var s = stops[idx];
          var v = (st.votes && st.votes[s.uid]) || {};
          var stopMeta = {};
          if (s.by) stopMeta.by = s.by;
          if (s.byId) stopMeta.byId = s.byId;
          if (s.fromName) stopMeta.fromName = s.fromName;
          if (s.changedAt) stopMeta.changedAt = s.changedAt;
          if (s.mergedCount > 1) stopMeta.mergedCount = s.mergedCount;
          itinObjs.push({ day_key: dk, slot_order: idx + 1, uid: s.uid, place_id: s.placeId, time: s.time, dur: s.dur, cost: s.cost, tip: s.tip, votes_up_json: v.up || [], votes_down_json: v.down || [], meta_json: stopMeta });
        }
      }
      writePartitionedTable_(ss, "_Itinerary", ["city_id", "day_key", "slot_order", "uid", "place_id", "time", "dur", "cost", "tip", "votes_up_json", "votes_down_json", "meta_json"], cityId, itinObjs);
      writePartitionedTable_(ss, "_Notes", ["city_id", "id", "author", "tag", "scope", "text", "resolved", "likes_json", "ts"], cityId, (st.notes || []).map(function (n) {
        return { id: n.id, author: n.author, tag: n.tag, scope: n.scope, text: n.text, resolved: !!n.resolved, likes_json: n.likes || [], ts: n.ts || "Now" };
      }));
      writePartitionedTable_(ss, "_Budget", ["city_id", "id", "category", "total", "paidBy", "settled", "note"], cityId, st.budget || []);
      writePartitionedTable_(ss, "_Packing", ["city_id", "id", "cat", "text", "done"], cityId, st.packing || []);
      var profList = Array.isArray(st.profiles) && st.profiles.length === 4 ? st.profiles : (st.cousins || ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"]).map(function (nm, pi2) { return { id: "p" + (pi2 + 1), slot: pi2, name: nm, aliases: [] }; });
      writePartitionedTable_(ss, "_Profiles", ["city_id", "profile_id", "slot_order", "name", "aliases_json", "updated_at"], cityId, profList.map(function (pr, idx2) {
        return { profile_id: pr.id || ("p" + (idx2 + 1)), slot_order: idx2 + 1, name: pr.name || ("Cousin " + (idx2 + 1)), aliases_json: pr.aliases || [], updated_at: nowMs };
      }));
      writePartitionedTable_(ss, "_Activity", ["city_id", "id", "profile_id", "who", "action", "day_key", "from_name", "to_name", "detail", "clock", "ts"], cityId, (st.activity || []).slice(0, 60).map(function (a) {
        return { id: a.id || "", profile_id: a.profileId || "", who: a.who || "", action: a.action || "", day_key: a.dayKey || "", from_name: a.fromName || "", to_name: a.toName || "", detail: a.detail || "", clock: a.clock || "", ts: a.ts || nowMs };
      }));
    }
    var updated = buildStateFromDB_(ss, cityId, readCities_(ss));
    return jsonOut_({ ok: true, db_mode: "relational", city_id: cityId, updatedAt: nowMs, cities: readCities_(ss), counts: updated.counts });
  } finally {
    lock.releaseLock();
  }
}`;

  const runtime = {
    localBridge: false,
    geminiReady: false,
    lastDbCounts: null,
    lastDbQueryResult: null,
    lastRemoteSig: "",
    lastSyncAt: 0,
    lastPushAt: 0,
    hasUnsentLocal: false,
    isPulling: false,
    pendingPush: false,
    syncPushTimer: null
  };

  function computeStateSig(s) {
    if (!s || typeof s !== "object") return "";
    try {
      return JSON.stringify({
        c: s.cousins, d3: s.day3Mode, days: s.days, v: s.votes,
        n: s.notes, b: s.budget, p: s.packing, act: s.activity, cp: (s.customPlaces || []).map((x) => x.id)
      });
    } catch (e) { return ""; }
  }

  function getDeviceIdxKey(cityId) {
    return `trip_planner_device_idx_v1_${String(cityId || "nainital").replace(/[^a-z0-9_-]/g, "")}`;
  }

  function hasPickedDeviceCousin(cityId = getActiveCity().id) {
    try { return localStorage.getItem(getDeviceIdxKey(cityId)) !== null; } catch (e) { return false; }
  }

  function getDeviceCousinIdx(cityId = getActiveCity().id, fallback = 0) {
    try {
      const raw = localStorage.getItem(getDeviceIdxKey(cityId));
      if (raw !== null) return C.cleanInt(raw, 0, 3, fallback);
    } catch (e) {}
    return fallback;
  }

  function setDeviceCousinIdx(idx, cityId = getActiveCity().id) {
    const cleanIdx = C.cleanInt(idx, 0, 3, 0);
    if (state) state.activeCousinIdx = cleanIdx;
    try { localStorage.setItem(getDeviceIdxKey(cityId), String(cleanIdx)); } catch (e) {}
    return cleanIdx;
  }

  function getCityStorageKey(cityId) {
    return cityId === "nainital" ? C.LEGACY_NAINITAL_KEY : `trip_planner_city_${cityId}`;
  }

  function buildDayMetaRange(cityName, startDateStr, endDateStr, fallbackCount = 4) {
    const out = {};
    const sMs = startDateStr ? Date.parse(startDateStr + "T00:00:00Z") : NaN;
    const eMs = endDateStr ? Date.parse(endDateStr + "T00:00:00Z") : NaN;
    let count = fallbackCount;
    if (Number.isFinite(sMs) && Number.isFinite(eMs) && eMs >= sMs) {
      count = Math.min(30, Math.max(1, Math.round((eMs - sMs) / 86400000) + 1));
    }
    for (let d = 1; d <= count; d++) {
      let dateStr = `Day ${d}`;
      let dow = `D${d}`;
      if (Number.isFinite(sMs)) {
        const dt = new Date(sMs + (d - 1) * 86400000);
        const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        dow = days[dt.getUTCDay()];
        dateStr = `${dow}, ${months[dt.getUTCMonth()]} ${dt.getUTCDate()}`;
      }
      out[String(d)] = {
        label: `Day ${d}`,
        date: dateStr,
        dow,
        title: `${cityName} · Day ${d}`,
        subtitle: "Tap + Add Spot (AI) or browse DB spots"
      };
    }
    if (Array.isArray(raw.activity)) {
      for (const a of raw.activity.slice(0, 60)) {
        if (!C.isPlainObject(a)) continue;
        const who = C.cleanStr(a.who, 24, "");
        const action = C.cleanStr(a.action, 24, "");
        if (!who || !action) continue;
        out.activity.push({
          id: C.cleanStr(a.id, 48, `act_${out.activity.length}`),
          profileId: C.cleanStr(a.profileId, 16, ""),
          who,
          action,
          dayKey: C.cleanStr(a.dayKey, 16, "1"),
          fromName: C.cleanStr(a.fromName, 64, ""),
          toName: C.cleanStr(a.toName, 64, ""),
          detail: C.cleanStr(a.detail, 120, ""),
          clock: C.cleanStr(a.clock, 16, ""),
          ts: C.parseTs(a.ts)
        });
      }
    }

    reconcileProfilesAndAliases(out);
    return out;
  }

  function formatDatesBadge(startDateStr, endDateStr, rawDates) {
    if (rawDates && rawDates !== "Flexible") return rawDates;
    if (startDateStr && endDateStr) {
      const s = new Date(startDateStr + "T00:00:00Z");
      const e = new Date(endDateStr + "T00:00:00Z");
      if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime())) {
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        if (s.getUTCMonth() === e.getUTCMonth()) {
          return `${months[s.getUTCMonth()]} ${s.getUTCDate()}–${e.getUTCDate()}`;
        }
        return `${months[s.getUTCMonth()]} ${s.getUTCDate()}–${months[e.getUTCMonth()]} ${e.getUTCDate()}`;
      }
    }
    return "Flexible";
  }

  function sanitizeDayMeta(raw) {
    const out = {};
    if (!C.isPlainObject(raw)) return out;
    for (const [k, v] of Object.entries(raw).slice(0, 35)) {
      if (!/^\d{1,2}$/.test(k) || !C.isPlainObject(v)) continue;
      out[k] = {
        label: C.cleanStr(v.label, 24, `Day ${k}`) || `Day ${k}`,
        date: C.cleanStr(v.date, 32, `Day ${k}`) || `Day ${k}`,
        dow: C.cleanStr(v.dow, 12, `D${k}`) || `D${k}`,
        title: C.cleanStr(v.title, 80, `Day ${k}`) || `Day ${k}`,
        subtitle: C.cleanStr(v.subtitle, 140, "")
      };
    }
    if (Array.isArray(raw.activity)) {
      for (const a of raw.activity.slice(0, 60)) {
        if (!C.isPlainObject(a)) continue;
        const who = C.cleanStr(a.who, 24, "");
        const action = C.cleanStr(a.action, 24, "");
        if (!who || !action) continue;
        out.activity.push({
          id: C.cleanStr(a.id, 48, `act_${out.activity.length}`),
          profileId: C.cleanStr(a.profileId, 16, ""),
          who,
          action,
          dayKey: C.cleanStr(a.dayKey, 16, "1"),
          fromName: C.cleanStr(a.fromName, 64, ""),
          toName: C.cleanStr(a.toName, 64, ""),
          detail: C.cleanStr(a.detail, 120, ""),
          clock: C.cleanStr(a.clock, 16, ""),
          ts: C.parseTs(a.ts)
        });
      }
    }

    reconcileProfilesAndAliases(out);
    return out;
  }

  function sanitizeQuickCalls(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const sec of raw.slice(0, 12)) {
      if (!C.isPlainObject(sec) || !Array.isArray(sec.items)) continue;
      const items = [];
      for (const it of sec.items.slice(0, 25)) {
        if (!C.isPlainObject(it)) continue;
        const name = C.cleanStr(it.name, 70, "");
        const phone = C.cleanStr(it.phone, 24, "");
        if (!name || !phone) continue;
        items.push({ name, phone, note: C.cleanStr(it.note, 90, "") });
      }
      if (items.length) out.push({ group: C.cleanStr(sec.group, 50, "Contacts") || "Contacts", items });
    }
    if (Array.isArray(raw.activity)) {
      for (const a of raw.activity.slice(0, 60)) {
        if (!C.isPlainObject(a)) continue;
        const who = C.cleanStr(a.who, 24, "");
        const action = C.cleanStr(a.action, 24, "");
        if (!who || !action) continue;
        out.activity.push({
          id: C.cleanStr(a.id, 48, `act_${out.activity.length}`),
          profileId: C.cleanStr(a.profileId, 16, ""),
          who,
          action,
          dayKey: C.cleanStr(a.dayKey, 16, "1"),
          fromName: C.cleanStr(a.fromName, 64, ""),
          toName: C.cleanStr(a.toName, 64, ""),
          detail: C.cleanStr(a.detail, 120, ""),
          clock: C.cleanStr(a.clock, 16, ""),
          ts: C.parseTs(a.ts)
        });
      }
    }

    reconcileProfilesAndAliases(out);
    return out;
  }

  function loadPortalMeta() {
    const baseNaini = D0 ? D0.BUILTIN_CITY_NAINITAL : {
      id: "nainital", name: "Nainital", module: "Nainital", dates: "Jan 4–7",
      startDate: "2027-01-04", endDate: "2027-01-07", subtitle: "4 Cousins · Dehradun Loop", dayMeta: {}
    };
    const def = {
      activeCityId: "nainital",
      cities: [{ ...baseNaini }],
      brandPreset: "alpine",
      portalTitle: "Trip Planner",
      accessPin: "",
      sheetUrl: ""
    };
    try {
      // Preserve existing sheetUrl from legacy nainital_2027_master_v2 or trip_planner_meta_v1
      let legacySheetUrl = "";
      try {
        const legStateRaw = localStorage.getItem(C.LEGACY_NAINITAL_KEY);
        if (legStateRaw) {
          const legParsed = C.safeJsonParse(legStateRaw);
          if (C.isPlainObject(legParsed) && C.isValidAppsScriptUrl(legParsed.sheetUrl)) {
            legacySheetUrl = C.cleanStr(legParsed.sheetUrl, 300, "");
          }
        }
      } catch (e) {}

      const raw = localStorage.getItem(C.META_STORAGE_KEY) || localStorage.getItem("trip_planner_meta_v1");
      if (!raw || raw.length > 100000) {
        if (legacySheetUrl) def.sheetUrl = legacySheetUrl;
        return def;
      }
      const p = C.safeJsonParse(raw);
      if (!C.isPlainObject(p)) return def;
      const cities = [];
      if (Array.isArray(p.cities)) {
        for (const c of p.cities.slice(0, 25)) {
          if (!C.isPlainObject(c)) continue;
          const cid = C.cleanStr(c.id || c.city_id, 32, "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
          const name = C.cleanStr(c.name || c.city_name, 36, "");
          if (!cid || !name || cid === "showcase") continue;
          const dm = sanitizeDayMeta(c.dayMeta);
          cities.push({
            id: cid, name, module: name,
            dates: C.cleanStr(c.dates, 28, cid === "nainital" ? "Jan 4–7" : "Flexible") || "Flexible",
            startDate: C.cleanStr(c.startDate || c.start_date, 16, cid === "nainital" ? "2027-01-04" : ""),
            endDate: C.cleanStr(c.endDate || c.end_date, 16, cid === "nainital" ? "2027-01-07" : ""),
            subtitle: C.cleanStr(c.subtitle, 48, cid === "nainital" ? "4 Cousins · Dehradun Loop" : "4 Cousins") || "4 Cousins",
            dayMeta: Object.keys(dm).length ? dm : (cid === "nainital" ? baseNaini.dayMeta : {})
          });
        }
      }
      if (!cities.some((c) => c.id === "nainital")) cities.unshift({ ...baseNaini });
      const activeId = C.cleanStr(p.activeCityId, 32, "nainital").toLowerCase();
      return {
        activeCityId: cities.some((c) => c.id === activeId) ? activeId : "nainital",
        cities,
        brandPreset: C.THEME_PRESETS.includes(p.brandPreset) ? p.brandPreset : "alpine",
        portalTitle: C.cleanStr(p.portalTitle, 32, "Trip Planner") || "Trip Planner",
        accessPin: C.cleanStr(p.accessPin, 32, ""),
        sheetUrl: C.isValidAppsScriptUrl(p.sheetUrl) ? C.cleanStr(p.sheetUrl, 300, "") : legacySheetUrl
      };
    } catch (e) {
      return def;
    }
  }

  let portalMeta = loadPortalMeta();

  function savePortalMeta() {
    try { localStorage.setItem(C.META_STORAGE_KEY, JSON.stringify(portalMeta)); } catch (e) {}
  }

  function hasRemoteBackend() {
    return runtime.localBridge || C.isValidAppsScriptUrl(portalMeta.sheetUrl);
  }

  function getActiveCity() {
    return portalMeta.cities.find((c) => c.id === portalMeta.activeCityId) || portalMeta.cities[0] || (D0 && D0.BUILTIN_CITY_NAINITAL);
  }

  function isShowcaseMode() {
    return false;
  }

  function createDefaultState(cityObj = getActiveCity()) {
    const isNaini = !cityObj || cityObj.id === "nainital";
    if (isNaini && D0 && D0.NAINITAL_DEFAULTS) {
      const cloned = JSON.parse(JSON.stringify(D0.NAINITAL_DEFAULTS));
      return {
        updatedAt: 0,
        cousins: cloned.cousins.slice(),
        profiles: defaultProfilesFromCousins(cloned.cousins),
        activeCousinIdx: 0,
        day3Mode: cloned.day3Mode || "clear",
        quickCalls: JSON.parse(JSON.stringify(D0.QUICK_CALLS || [])),
        customPlaces: [],
        days: cloned.days,
        votes: {},
        notes: cloned.notes,
        budget: cloned.budget,
        packing: cloned.packing
      };
    }
    const dayKeys = Object.keys((cityObj && cityObj.dayMeta) || {});
    const days = {};
    (dayKeys.length ? dayKeys : ["1", "2", "3", "4"]).forEach((dk) => { days[dk] = []; });
    return {
      updatedAt: 0,
      cousins: ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"],
      profiles: defaultProfilesFromCousins(["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"]),
      activeCousinIdx: 0,
      day3Mode: "clear",
      quickCalls: [],
      customPlaces: [],
      days,
      votes: {},
      notes: [
        { id: "n_init_1", author: "Trip Guide", tag: "Idea", scope: "All Days", text: `Ready to plan ${cityObj.name}! Tap + Add Spot to auto-fill places & cafes with AI.`, resolved: false, likes: [], ts: "Now" }
      ],
      budget: [
        { id: "b1", category: "Stays & Check-Ins", total: 0, paidBy: "", settled: false, note: "Group accommodation" },
        { id: "b2", category: "Transport & Transfers", total: 0, paidBy: "", settled: false, note: "Flights, trains or cabs" },
        { id: "b3", category: "Food, Cafes & Entry", total: 0, paidBy: "", settled: false, note: "Daily spend" }
      ],
      packing: [
        { id: "p1", text: "Confirm bookings & check-in timings", cat: "Deadline", done: false },
        { id: "p2", text: "Carry valid ID & offline backups", cat: "Essentials", done: false }
      ]
    };
  }

  function sanitizePlace(raw, idx = 0, cityFallback = getActiveCity().name) {
    if (!C.isPlainObject(raw)) return null;
    const name = C.cleanStr(raw.name, 90, "");
    if (!name) return null;
    const rawId = C.cleanStr(raw.id, 48, "");
    const rawRating = raw.rating !== null && raw.rating !== undefined && raw.rating !== "" ? Number(raw.rating) : null;
    const rating = rawRating !== null && Number.isFinite(rawRating)
      ? Math.min(5, Math.max(1, Math.round(rawRating * 10) / 10))
      : null;

    return {
      id: C.SAFE_ID_RE.test(rawId) && !C.DANGEROUS_KEYS.has(rawId) ? rawId : `spot_${idx}_${Date.now()}`,
      name,
      cat: C.VALID_PLACE_CATS.has(raw.cat) ? raw.cat : "Cafe",
      zone: C.cleanStr(raw.zone, 48, cityFallback) || cityFallback,
      rating,
      closedDay: C.VALID_CLOSED_DAYS.has(raw.closedDay) ? raw.closedDay : "None",
      hours: C.cleanStr(raw.hours, 80, "9:00 AM–8:00 PM") || "9:00 AM–8:00 PM",
      cost: C.cleanInt(raw.cost, 0, 100000, 0),
      phone: C.cleanStr(raw.phone, 24, ""),
      address: C.cleanStr(raw.address, 140, raw.zone || cityFallback) || cityFallback,
      status: C.cleanStr(raw.status, 32, "Verified") || "Verified",
      famous: C.cleanStr(raw.famous, 300, ""),
      notes: C.cleanStr(raw.notes, 360, ""),
      sourceUrl: C.sanitizeMapsUrl(raw.sourceUrl),
      photo_url: C.sanitizePhotoUrl(raw.photo_url || raw.photoUrl),
      extra: C.isPlainObject(raw.extra) ? raw.extra : {}
    };
  }

  function defaultProfilesFromCousins(cousins) {
    const src = Array.isArray(cousins) && cousins.length === 4 ? cousins : ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"];
    return src.map((name, i) => ({
      id: `p${i + 1}`,
      slot: i,
      name: C.cleanStr(name, 24, `Cousin ${i + 1}`) || `Cousin ${i + 1}`,
      aliases: []
    }));
  }

  function reconcileProfilesAndAliases(st) {
    if (!st || !Array.isArray(st.profiles) || st.profiles.length !== 4) {
      st.profiles = defaultProfilesFromCousins(st && st.cousins);
    }
    st.cousins = st.profiles.map((p) => p.name);
    const idMap = Object.create(null);
    const aliasMap = Object.create(null);
    for (const p of st.profiles) {
      idMap[p.id] = p.name;
      aliasMap[p.name.toLowerCase()] = p.name;
      for (const al of (p.aliases || [])) {
        if (al) aliasMap[String(al).toLowerCase()] = p.name;
      }
    }
    const resolveName = (nm, pid) => {
      if (pid && idMap[pid]) return idMap[pid];
      if (!nm) return "";
      return aliasMap[String(nm).toLowerCase()] || nm;
    };
    Object.values(st.days || {}).forEach((stops) => {
      (stops || []).forEach((s) => {
        if (s.by || s.byId) s.by = resolveName(s.by, s.byId);
      });
    });
    Object.values(st.votes || {}).forEach((v) => {
      if (Array.isArray(v.up)) v.up = [...new Set(v.up.map((x) => resolveName(x)).filter(Boolean))];
      if (Array.isArray(v.down)) v.down = [...new Set(v.down.map((x) => resolveName(x)).filter(Boolean))];
    });
    (st.notes || []).forEach((n) => {
      if (n.author) n.author = resolveName(n.author);
      if (Array.isArray(n.likes)) n.likes = [...new Set(n.likes.map((x) => resolveName(x)).filter(Boolean))];
    });
    (st.budget || []).forEach((b) => {
      if (b.paidBy) b.paidBy = resolveName(b.paidBy);
    });
    (st.activity || []).forEach((a) => {
      a.who = resolveName(a.who, a.profileId);
    });
  }

  function sanitizeState(raw, fallback) {
    const cityObj = getActiveCity();
    const def = fallback || createDefaultState(cityObj);
    if (!C.isPlainObject(raw)) return def;

    const out = {
      updatedAt: C.parseTs(raw.updatedAt),
      cousins: def.cousins.slice(),
      profiles: defaultProfilesFromCousins(def.cousins),
      activeCousinIdx: C.cleanInt(raw.activeCousinIdx, 0, 3, def.activeCousinIdx),
      day3Mode: raw.day3Mode === "snow" ? "snow" : "clear",
      quickCalls: sanitizeQuickCalls(raw.quickCalls || def.quickCalls),
      customPlaces: [],
      days: {},
      votes: {},
      notes: [],
      budget: [],
      packing: [],
      activity: []
    };

    if (Array.isArray(raw.profiles) && raw.profiles.length === 4) {
      out.profiles = raw.profiles.map((pr, i) => {
        let pname = C.cleanStr(pr && pr.name, 24, def.cousins[i]) || def.cousins[i];
        if (Array.isArray(raw.cousins) && raw.cousins[i] && /^Cousin \d+$/.test(pname) && raw.cousins[i] !== pname) {
          pname = C.cleanStr(raw.cousins[i], 24, pname) || pname;
        }
        const pid = C.cleanStr(pr && pr.id, 16, `p${i + 1}`) || `p${i + 1}`;
        const aliases = Array.isArray(pr && pr.aliases) ? [...new Set(pr.aliases.slice(0, 12).map((a) => C.cleanStr(a, 24, "")).filter((a) => a && a !== pname))] : [];
        return { id: pid, slot: i, name: pname, aliases };
      });
      out.cousins = out.profiles.map((p) => p.name);
    } else if (Array.isArray(raw.cousins) && raw.cousins.length === 4) {
      out.cousins = raw.cousins.map((c, i) => C.cleanStr(c, 24, def.cousins[i]) || def.cousins[i]);
      out.profiles = defaultProfilesFromCousins(out.cousins);
    }

    const placeMap = Object.create(null);
    const placeSrc = Array.isArray(raw.customPlaces) ? raw.customPlaces : (def.customPlaces || []);
    for (const cp of placeSrc.slice(0, 250)) {
      const cleanCp = sanitizePlace(cp, out.customPlaces.length, cityObj.name);
      if (!cleanCp || Object.prototype.hasOwnProperty.call(placeMap, cleanCp.id)) continue;
      placeMap[cleanCp.id] = cleanCp;
      out.customPlaces.push(cleanCp);
    }

    // Flexible dynamic day_key sanitizer (supports 1..30, N_clear, N_snow)
    const rawDays = C.isPlainObject(raw.days) ? raw.days : {};
    const allKeys = new Set([...Object.keys(def.days || {}), ...Object.keys(rawDays)]);
    if (!allKeys.size) allKeys.add("1");
    for (const dk of allKeys) {
      if (!/^(\d{1,2})(_clear|_snow)?$/.test(dk)) continue;
      const src = Array.isArray(rawDays[dk]) ? rawDays[dk] : (Array.isArray(def.days[dk]) ? def.days[dk] : []);
      const cleanStops = [];
      for (const s of src.slice(0, 60)) {
        if (!C.isPlainObject(s)) continue;
        const pid = C.cleanStr(s.placeId, 48, "");
        if (!pid) continue;
        const pObj = placeMap[pid] || { id: pid, cost: 0, notes: "" };
        const uid = C.cleanStr(s.uid, 48, "");
        const cleanStop = {
          uid: C.SAFE_ID_RE.test(uid) && !C.DANGEROUS_KEYS.has(uid) ? uid : `s_${cleanStops.length}_${Date.now()}`,
          placeId: pid,
          time: C.cleanStr(s.time, 40, "Flexible") || "Flexible",
          dur: C.cleanInt(s.dur, 0, 1440, 60),
          cost: C.cleanInt(s.cost, 0, 100000, pObj.cost || 0),
          tip: C.cleanStr(s.tip, 400, pObj.notes || "")
        };
        const mc = C.cleanInt(s.mergedCount, 1, 20, 1);
        if (mc > 1) cleanStop.mergedCount = mc;
        const sBy = C.cleanStr(s.by, 24, "");
        const sById = C.cleanStr(s.byId, 16, "");
        const sFrom = C.cleanStr(s.fromName, 64, "");
        const sAt = C.cleanStr(s.changedAt, 24, "");
        if (sBy) cleanStop.by = sBy;
        if (sById) cleanStop.byId = sById;
        if (sFrom) cleanStop.fromName = sFrom;
        if (sAt) cleanStop.changedAt = sAt;
        cleanStops.push(cleanStop);
      }
      out.days[dk] = cleanStops;
    }

    if (C.isPlainObject(raw.votes)) {
      let count = 0;
      for (const [uid, v] of Object.entries(raw.votes)) {
        if (count++ >= 300) break;
        if (!C.SAFE_ID_RE.test(uid) || !C.isPlainObject(v)) continue;
        const up = Array.isArray(v.up) ? v.up.slice(0, 8).map((x) => C.cleanStr(x, 24, "")).filter(Boolean) : [];
        const down = Array.isArray(v.down) ? v.down.slice(0, 8).map((x) => C.cleanStr(x, 24, "")).filter(Boolean) : [];
        out.votes[uid] = { up, down };
      }
    }

    const validTags = new Set(["Deadline", "Alert", "Question", "Idea"]);
    if (Array.isArray(raw.notes)) {
      for (const n of raw.notes.slice(0, 150)) {
        if (!C.isPlainObject(n)) continue;
        const nid = C.cleanStr(n.id, 48, "");
        const text = C.cleanStr(n.text, 500, "");
        if (!text) continue;
        out.notes.push({
          id: C.SAFE_ID_RE.test(nid) ? nid : `note_${out.notes.length}_${Date.now()}`,
          author: C.cleanStr(n.author, 24, "Traveler") || "Traveler",
          tag: validTags.has(n.tag) ? n.tag : "Idea",
          scope: C.cleanStr(n.scope, 40, "All Days") || "All Days",
          text,
          resolved: Boolean(n.resolved),
          likes: Array.isArray(n.likes) ? n.likes.slice(0, 8).map((x) => C.cleanStr(x, 24, "")).filter(Boolean) : [],
          ts: C.cleanStr(n.ts, 24, "Now") || "Now"
        });
      }
    } else {
      out.notes = def.notes;
    }

    if (Array.isArray(raw.budget)) {
      for (const b of raw.budget.slice(0, 100)) {
        if (!C.isPlainObject(b)) continue;
        const bid = C.cleanStr(b.id, 48, "");
        const category = C.cleanStr(b.category, 80, "");
        if (!category) continue;
        out.budget.push({
          id: C.SAFE_ID_RE.test(bid) ? bid : `b_${out.budget.length}_${Date.now()}`,
          category,
          total: C.cleanInt(b.total, 0, 10000000, 0),
          paidBy: C.cleanStr(b.paidBy, 24, ""),
          settled: Boolean(b.settled),
          note: C.cleanStr(b.note, 160, "")
        });
      }
    } else {
      out.budget = def.budget;
    }

    const validPackCats = new Set(["Deadline", "Clothing", "Gear", "Essentials", "Health"]);
    if (Array.isArray(raw.packing)) {
      for (const p of raw.packing.slice(0, 150)) {
        if (!C.isPlainObject(p)) continue;
        const pid = C.cleanStr(p.id, 48, "");
        const text = C.cleanStr(p.text, 160, "");
        if (!text) continue;
        out.packing.push({
          id: C.SAFE_ID_RE.test(pid) ? pid : `p_${out.packing.length}_${Date.now()}`,
          text,
          cat: validPackCats.has(p.cat) ? p.cat : "Gear",
          done: Boolean(p.done)
        });
      }
    } else {
      out.packing = def.packing;
    }

    if (Array.isArray(raw.activity)) {
      for (const a of raw.activity.slice(0, 60)) {
        if (!C.isPlainObject(a)) continue;
        const who = C.cleanStr(a.who, 24, "");
        const action = C.cleanStr(a.action, 24, "");
        if (!who || !action) continue;
        out.activity.push({
          id: C.cleanStr(a.id, 48, `act_${out.activity.length}`),
          profileId: C.cleanStr(a.profileId, 16, ""),
          who,
          action,
          dayKey: C.cleanStr(a.dayKey, 16, "1"),
          fromName: C.cleanStr(a.fromName, 64, ""),
          toName: C.cleanStr(a.toName, 64, ""),
          detail: C.cleanStr(a.detail, 120, ""),
          clock: C.cleanStr(a.clock, 16, ""),
          ts: C.parseTs(a.ts)
        });
      }
    }

    reconcileProfilesAndAliases(out);
    return out;
  }

  function loadCityState(cityObj) {
    const def = createDefaultState(cityObj);
    try {
      const keys = cityObj.id === "nainital"
        ? [getCityStorageKey(cityObj.id), "nainital_2027_master_v1"]
        : [getCityStorageKey(cityObj.id)];
      for (const k of keys) {
        const raw = localStorage.getItem(k);
        if (raw && raw.length <= C.MAX_STATE_HASH_LEN * 3) {
          const parsed = C.safeJsonParse(raw);
          if (C.isPlainObject(parsed) && parsed.days) {
            const cleaned = sanitizeState(parsed, def);
            cleaned.activeCousinIdx = getDeviceCousinIdx(cityObj.id, cleaned.activeCousinIdx);
            return cleaned;
          }
        }
      }
    } catch (e) {}
    def.activeCousinIdx = getDeviceCousinIdx(cityObj.id, def.activeCousinIdx);
    return def;
  }

  let state = loadCityState(getActiveCity());

  function getPlaceById(id) {
    if (!id) return null;
    if (state && Array.isArray(state.customPlaces)) {
      const hit = state.customPlaces.find((p) => p.id === id);
      if (hit) return hit;
    }
    if (getActiveCity().id === "nainital" && D0 && D0.PLACE_MAP && Object.prototype.hasOwnProperty.call(D0.PLACE_MAP, id)) {
      return D0.PLACE_MAP[id];
    }
    return null;
  }

  function getAllWikiPlaces() {
    const custom = Array.isArray(state.customPlaces) ? state.customPlaces : [];
    if (getActiveCity().id !== "nainital" || !D0 || !Array.isArray(D0.WIKI_PLACES)) {
      return custom;
    }
    const seen = new Set(custom.map((p) => p.id));
    const logIds = new Set((D0.LOGISTICS_STOPS || []).map((l) => l.id));
    const rest = D0.WIKI_PLACES.filter((p) => !seen.has(p.id));
    const filteredCustom = custom.filter((p) => !logIds.has(p.id));
    return [...filteredCustom, ...rest];
  }

  function getCityDayNumbers(cityObj = getActiveCity(), stateObj = state) {
    const nums = new Set();
    Object.keys((cityObj && cityObj.dayMeta) || {}).forEach((k) => { if (/^\d{1,2}$/.test(k)) nums.add(Number(k)); });
    Object.keys((stateObj && stateObj.days) || {}).forEach((k) => {
      const m = k.match(/^(\d{1,2})/);
      if (m) nums.add(Number(m[1]));
    });
    if (!nums.size) nums.add(1);
    return [...nums].sort((a, b) => a - b);
  }

  function getDayMeta(dayNum, cityObj = getActiveCity()) {
    const d = C.cleanInt(dayNum, 1, 30, 1);
    const metaMap = (cityObj && cityObj.dayMeta) || {};
    if (metaMap[String(d)]) return metaMap[String(d)];
    return {
      label: `Day ${d}`,
      date: cityObj.dates && cityObj.dates !== "Flexible" ? `${cityObj.dates} · D${d}` : `Day ${d}`,
      dow: `D${d}`,
      title: `${cityObj.name} · Day ${d}`,
      subtitle: "Tap + Add Spot (AI) to customize this day"
    };
  }

  function getActiveDayKey(dayNum = window.TripApp.uiState.activeDay) {
    if (dayNum === 3 && (state.days["3_clear"] || state.days["3_snow"])) {
      return state.day3Mode === "snow" ? "3_snow" : "3_clear";
    }
    return String(dayNum);
  }

  function saveState(skipRemotePush = false) {
    if (!skipRemotePush) state.updatedAt = Date.now();
    const city = getActiveCity();
    if (city.id !== "showcase") {
      try { localStorage.setItem(getCityStorageKey(city.id), JSON.stringify(state)); } catch (e) {}
    }
    if (!skipRemotePush && hasRemoteBackend() && city.id !== "showcase") {
      runtime.hasUnsentLocal = true;
      runtime.pendingPush = true;
      window.TripApp.ui.setSyncBadge("syncing", "Saving DB...");
      clearTimeout(runtime.syncPushTimer);
      runtime.syncPushTimer = setTimeout(() => pushToRemoteDB(true), 250);
    }
  }

  function applyRemoteRegistry(data) {
    let metaChanged = false;
    if (C.isPlainObject(data) && C.isPlainObject(data.theme)) {
      const preset = C.cleanStr(data.theme.brand_preset, 24, "").toLowerCase();
      const title = C.cleanStr(data.theme.portal_title, 32, "");
      if (C.THEME_PRESETS.includes(preset) && preset !== portalMeta.brandPreset) { portalMeta.brandPreset = preset; metaChanged = true; }
      if (title && title !== portalMeta.portalTitle) { portalMeta.portalTitle = title; metaChanged = true; }
    }
    if (C.isPlainObject(data) && Array.isArray(data.cities) && data.cities.length > 0) {
      const remoteCities = [];
      for (const rc of data.cities.slice(0, 25)) {
        if (!C.isPlainObject(rc)) continue;
        const cid = C.cleanStr(rc.city_id || rc.id, 32, "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
        const cname = C.cleanStr(rc.city_name || rc.name, 36, "");
        if (!cid || !cname) continue;
        const remoteCousins = Array.isArray(rc.cousins) && rc.cousins.length === 4
          ? rc.cousins.map((x, idx) => C.cleanStr(x, 24, `Cousin ${idx + 1}`) || `Cousin ${idx + 1}`)
          : null;
        remoteCities.push({
          id: cid, name: cname, module: cname,
          dates: C.cleanStr(rc.dates, 28, "Flexible") || "Flexible",
          startDate: C.cleanStr(rc.startDate || rc.start_date, 16, ""),
          endDate: C.cleanStr(rc.endDate || rc.end_date, 16, ""),
          subtitle: C.cleanStr(rc.subtitle, 48, "4 Travelers") || "4 Travelers",
          cousins: remoteCousins,
          dayMeta: sanitizeDayMeta(rc.dayMeta || rc.day_meta_json)
        });
      }
      if (remoteCities.length > 0) {
        portalMeta.cities = remoteCities;
        if (!remoteCities.some((c) => c.id === portalMeta.activeCityId)) {
          portalMeta.activeCityId = remoteCities[0].id;
          state = loadCityState(getActiveCity());
        } else {
          const matchCity = remoteCities.find((c) => c.id === portalMeta.activeCityId);
          if (matchCity && matchCity.cousins && C.parseTs(state.updatedAt) === 0) {
            state.cousins = matchCity.cousins.slice();
          }
        }
        metaChanged = true;
      }
    }
    if (metaChanged) {
      savePortalMeta();
      window.TripApp.ui.applyThemeMeta();
    }
  }

  async function pullFromRemoteDB(silent = false) {
    if (runtime.isPulling || (silent && runtime.pendingPush)) return;
    const useLocal = runtime.localBridge;
    const url = C.cleanStr(portalMeta.sheetUrl, 300, "");
    if (!useLocal && !C.isValidAppsScriptUrl(url)) {
      if (!silent) window.TripApp.ui.showToast("Enter your Private Apps Script /exec URL or start server.mjs");
      return;
    }
    runtime.isPulling = true;
    const city = getActiveCity();
    const targetCityId = city.id === "showcase" ? "" : city.id;
    if (!silent) window.TripApp.ui.setSyncBadge("syncing", "Fetching Live...");
    try {
      const endpoint = useLocal
        ? `/api/db?action=pull&city_id=${encodeURIComponent(targetCityId || "nainital")}&t=${Date.now()}`
        : `${url}?action=pull&city_id=${encodeURIComponent(targetCityId || "nainital")}${portalMeta.accessPin ? `&pin=${encodeURIComponent(portalMeta.accessPin)}` : ""}&t=${Date.now()}`;

      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const txt = await res.text();
      const data = C.safeJsonParse(txt);
      if (C.isPlainObject(data) && data.ok === false) {
        window.TripApp.ui.setSyncBadge("error", "PIN Locked");
        if (!silent) window.TripApp.ui.showToast(C.cleanStr(data.error, 120, "Access PIN required"));
        return;
      }
      if (C.isPlainObject(data) && C.isPlainObject(data.counts)) runtime.lastDbCounts = data.counts;
      applyRemoteRegistry(data);
      const activeCity = getActiveCity();
      const remote = C.isPlainObject(data) ? (data.state || data.payload) : null;
      const sanitizedRemote = C.isPlainObject(remote) && remote.days ? sanitizeState(remote, state) : null;
      const remoteTs = C.parseTs(sanitizedRemote && sanitizedRemote.updatedAt);
      const localTs = C.parseTs(state.updatedAt);
      const remoteSig = computeStateSig(sanitizedRemote);
      const localSig = computeStateSig(state);
      const hasPendingOrJustPushed = runtime.pendingPush || runtime.hasUnsentLocal || (runtime.lastPushAt && Date.now() - runtime.lastPushAt < 1800);
      const serverChanged = Boolean(remoteSig && runtime.lastRemoteSig && remoteSig !== runtime.lastRemoteSig);
      const differsFromLocal = Boolean(remoteSig && remoteSig !== localSig);
      const shouldAdopt = Boolean(sanitizedRemote) && !hasPendingOrJustPushed && (
        localTs === 0 || remoteTs > localTs || serverChanged || (differsFromLocal && Date.now() - localTs > 4000) || !silent
      );
      if (shouldAdopt && differsFromLocal) {
        const keepIdx = getDeviceCousinIdx(activeCity.id, state.activeCousinIdx);
        state = sanitizedRemote;
        state.activeCousinIdx = keepIdx;
        if (activeCity.id !== "showcase") {
          try { localStorage.setItem(getCityStorageKey(activeCity.id), JSON.stringify(state)); } catch (e) {}
        }
        window.TripApp.ui.renderAll();
        if (window.TripApp.ui.refreshLiveModals) window.TripApp.ui.refreshLiveModals();
        const latestAct = Array.isArray(state.activity) && state.activity[0] ? state.activity[0] : null;
        if (silent && latestAct) {
          window.TripApp.ui.showToast(`Live update: ${latestAct.who} ${latestAct.action}${latestAct.toName ? ` ${latestAct.toName}` : ""}`);
        } else if (!silent) {
          window.TripApp.ui.showToast(`Live feed updated for ${activeCity.name}!`);
        }
      } else if (!silent) {
        window.TripApp.ui.renderAll();
        window.TripApp.ui.showToast("Live feed up to date");
      }
      if (remoteSig) runtime.lastRemoteSig = remoteSig;
      runtime.lastSyncAt = Date.now();
      window.TripApp.ui.setSyncBadge("live", useLocal ? "Live · Local DB" : "Live · Sheet DB");
    } catch (err) {
      window.TripApp.ui.setSyncBadge("error", hasRemoteBackend() ? "Sync Retry" : "Offline");
      if (!silent) window.TripApp.ui.showToast("Could not reach Sheet DB — staying connected locally");
    } finally {
      runtime.isPulling = false;
    }
  }

  async function pushToRemoteDB(silent = false) {
    const city = getActiveCity();
    if (city.id === "showcase") {
      if (!silent) window.TripApp.ui.showToast("Connect Private DB first before saving");
      return;
    }
    const useLocal = runtime.localBridge;
    const url = C.cleanStr(portalMeta.sheetUrl, 300, "");
    if (!useLocal && !C.isValidAppsScriptUrl(url)) {
      if (!silent) window.TripApp.ui.showToast("Connect Private Apps Script URL or run server.mjs");
      return;
    }
    window.TripApp.ui.setSyncBadge("syncing", "Saving DB...");
    try {
      const payload = {
        action: "save",
        city_id: city.id,
        cityMeta: city,
        pin: portalMeta.accessPin || "",
        themePreset: portalMeta.brandPreset,
        state: { ...state }
      };
      const res = await fetch(useLocal ? "/api/db" : url, {
        method: "POST",
        headers: { "Content-Type": useLocal ? "application/json" : "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = C.safeJsonParse(await res.text());
      if (C.isPlainObject(data) && data.ok === false) {
        window.TripApp.ui.setSyncBadge("error", "PIN Locked");
        if (!silent) window.TripApp.ui.showToast(C.cleanStr(data.error, 120, "Access PIN rejected"));
        return;
      }
      if (C.isPlainObject(data) && C.isPlainObject(data.counts)) runtime.lastDbCounts = data.counts;
      if (data && data.updatedAt) {
        state.updatedAt = C.parseTs(data.updatedAt) || state.updatedAt;
        if (city.id !== "showcase") {
          try { localStorage.setItem(getCityStorageKey(city.id), JSON.stringify(state)); } catch (e) {}
        }
      }
      runtime.hasUnsentLocal = false;
      runtime.lastPushAt = Date.now();
      runtime.lastRemoteSig = computeStateSig(state);
      runtime.lastSyncAt = Date.now();
      window.TripApp.ui.setSyncBadge("live", useLocal ? "Live · Local DB" : "Live · Sheet DB");
      if (!silent) window.TripApp.ui.showToast(`Saved ${city.name} rows to Private Sheet DB!`);
      if (window.TripApp.uiState.activeTab === "sync") window.TripApp.ui.renderSyncTab();
    } catch (err) {
      window.TripApp.ui.setSyncBadge("error", "Sync Retry");
      if (!silent) window.TripApp.ui.showToast("Save failed — kept in local storage");
    } finally {
      runtime.pendingPush = false;
    }
  }

  async function enrichSpotViaBackend(query) {
    const city = getActiveCity();
    const useLocal = runtime.localBridge;
    const url = C.cleanStr(portalMeta.sheetUrl, 300, "");
    if (!useLocal && !C.isValidAppsScriptUrl(url)) {
      return { ok: false, error: "Run `node server.mjs` (reads body-routine-engine env) or connect Private Sheet URL in Vault." };
    }
    const endpoint = useLocal ? "/api/ai/enrich" : url;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": useLocal ? "application/json" : "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "enrichSpot",
        pin: portalMeta.accessPin || "",
        city_id: city.id,
        city: city.name,
        query
      })
    });
    if (!res.ok) return { ok: false, error: "HTTP " + res.status };
    return C.safeJsonParse(await res.text());
  }

  async function runDbQuery(table) {
    const city = getActiveCity();
    const useLocal = runtime.localBridge;
    const url = C.cleanStr(portalMeta.sheetUrl, 300, "");
    if (!useLocal && !C.isValidAppsScriptUrl(url)) {
      const localRows = table === "_Notes" ? state.notes
        : table === "_Profiles" ? (state.profiles || [])
        : table === "_Activity" ? (state.activity || [])
        : table === "_Places" ? getAllWikiPlaces().slice(0, 10)
        : table === "_Budget" ? state.budget
        : table === "_Packing" ? state.packing
        : table === "_Cities" ? portalMeta.cities
        : table === "_Itinerary" ? state.days : [];
      runtime.lastDbQueryResult = JSON.stringify({ mode: "local_cache_preview", table, city_id: city.id, rows: localRows }, null, 2);
      window.TripApp.ui.renderSyncTab();
      return;
    }
    const endpoint = useLocal
      ? `/api/db?action=query&table=${encodeURIComponent(table)}&city_id=${encodeURIComponent(city.id)}&t=${Date.now()}`
      : `${url}?action=query&table=${encodeURIComponent(table)}&city_id=${encodeURIComponent(city.id)}${portalMeta.accessPin ? `&pin=${encodeURIComponent(portalMeta.accessPin)}` : ""}&t=${Date.now()}`;
    const res = await fetch(endpoint);
    const parsed = C.safeJsonParse(await res.text());
    runtime.lastDbQueryResult = JSON.stringify(parsed, null, 2);
    window.TripApp.ui.renderSyncTab();
  }

  function switchCity(cityId) {
    const target = portalMeta.cities.find((c) => c.id === cityId);
    if (!target || target.id === portalMeta.activeCityId) return;
    saveState(true);
    portalMeta.activeCityId = target.id;
    savePortalMeta();
    state = loadCityState(target);
    window.TripApp.uiState.activeDay = 1;
    window.TripApp.uiState.expandedUid = null;
    window.TripApp.uiState.wikiCat = "All";
    window.TripApp.uiState.wikiQuery = "";
    window.TripApp.ui.applyThemeMeta();
    window.TripApp.ui.renderAll();
    if (hasRemoteBackend() && target.id !== "showcase") pullFromRemoteDB(true);
    window.TripApp.ui.showToast(`Switched to ${target.name}`);
  }

  async function createCity(name, startDate, endDate, customDatesLabel) {
    const cleanName = C.cleanStr(name, 32, "");
    if (!cleanName) return;
    const baseId = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || ("city_" + Date.now());
    let cid = baseId;
    let n = 2;
    while (portalMeta.cities.some((c) => c.id === cid) || cid === "showcase") cid = `${baseId}_${n++}`;

    const dayMeta = buildDayMetaRange(cleanName, startDate, endDate, 4);
    const datesLabel = formatDatesBadge(startDate, endDate, C.cleanStr(customDatesLabel, 28, ""));
    const newCity = { id: cid, name: cleanName, module: cleanName, dates: datesLabel, startDate: C.cleanStr(startDate, 16, ""), endDate: C.cleanStr(endDate, 16, ""), subtitle: "4 Travelers", dayMeta };

    saveState(true);
    portalMeta.cities = portalMeta.cities.filter((c) => c.id !== "showcase");
    portalMeta.cities.push(newCity);
    portalMeta.activeCityId = cid;
    savePortalMeta();

    state = createDefaultState(newCity);
    state.updatedAt = Date.now();
    try { localStorage.setItem(getCityStorageKey(cid), JSON.stringify(state)); } catch (e) {}

    window.TripApp.uiState.activeDay = 1;
    window.TripApp.uiState.expandedUid = null;
    window.TripApp.ui.applyThemeMeta();
    window.TripApp.ui.renderAll();
    if (hasRemoteBackend()) await pushToRemoteDB(false);
    else window.TripApp.ui.showToast(`Created ${cleanName} (${Object.keys(dayMeta).length} days)!`);
  }

  function addDayToCity() {
    const city = getActiveCity();
    if (city.id === "showcase") {
      window.TripApp.ui.showToast("Create a custom city or unlock Private DB first");
      return;
    }
    const nums = getCityDayNumbers(city, state);
    const nextNum = (nums[nums.length - 1] || 0) + 1;
    if (nextNum > 30) {
      window.TripApp.ui.showToast("Max 30 days per trip");
      return;
    }
    city.dayMeta = city.dayMeta || {};
    const built = buildDayMetaRange(city.name, city.startDate, "", nextNum);
    city.dayMeta[String(nextNum)] = built[String(nextNum)] || {
      label: `Day ${nextNum}`, date: `Day ${nextNum}`, dow: `D${nextNum}`, title: `${city.name} · Day ${nextNum}`, subtitle: "Tap + Add Spot to plan"
    };
    state.days[String(nextNum)] = [];
    savePortalMeta();
    saveState();
    window.TripApp.uiState.activeDay = nextNum;
    window.TripApp.ui.renderPlanTab();
    window.TripApp.ui.showToast(`Added Day ${nextNum}`);
  }

  function updateDayMeta(dayNum, dateLabel, title, subtitle) {
    const city = getActiveCity();
    const key = String(C.cleanInt(dayNum, 1, 30, 1));
    city.dayMeta = city.dayMeta || {};
    const cur = getDayMeta(dayNum, city);
    city.dayMeta[key] = {
      label: cur.label,
      date: C.cleanStr(dateLabel, 32, cur.date) || cur.date,
      dow: cur.dow,
      title: C.cleanStr(title, 80, cur.title) || cur.title,
      subtitle: C.cleanStr(subtitle, 140, cur.subtitle)
    };
    savePortalMeta();
    saveState();
    window.TripApp.ui.renderPlanTab();
  }

  function lockPrivateVault() {
    if (!confirm("Clear saved Sheet URL, Access PIN & reset local cache to clean Nainital defaults?")) return;
    const keysToWipe = [C.META_STORAGE_KEY, "trip_planner_meta_v1", C.LEGACY_NAINITAL_KEY];
    portalMeta.cities.forEach((c) => keysToWipe.push(getCityStorageKey(c.id)));
    keysToWipe.forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} });
    portalMeta = loadPortalMeta();
    state = createDefaultState(portalMeta.cities[0]);
    runtime.lastDbCounts = null;
    runtime.lastDbQueryResult = null;
    window.TripApp.uiState.activeDay = 1;
    window.TripApp.ui.applyThemeMeta();
    window.TripApp.ui.renderAll();
    window.TripApp.ui.setSyncBadge("offline", "Offline Ready");
    window.TripApp.ui.showToast("Cleared private cache — clean defaults loaded");
  }

  async function detectLocalBridge() {
    try {
      if (location.protocol !== "http:") return false;
      const res = await fetch("/api/health");
      if (!res.ok) return false;
      const data = C.safeJsonParse(await res.text());
      if (C.isPlainObject(data) && data.ok) {
        runtime.localBridge = true;
        runtime.geminiReady = Boolean(data.geminiConfigured);
        if (!portalMeta.sheetUrl && data.appsScriptUrl && C.isValidAppsScriptUrl(data.appsScriptUrl)) {
          portalMeta.sheetUrl = C.cleanStr(data.appsScriptUrl, 300, "");
          savePortalMeta();
        }
        return Boolean(data.sheetConfigured);
      }
    } catch (e) {}
    return false;
  }

  function syncDayTimings(dayKey) {
    const T = window.TripApp.travel;
    if (!T || !state.days[dayKey]) return;
    T.rebalanceDayTimings(state.days[dayKey], getPlaceById);
    saveState();
    window.TripApp.ui.renderPlanTab();
    window.TripApp.ui.showToast("Updated stop times using travel durations");
  }

  function nowShortClock() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function getActiveProfileId() {
    const profs = Array.isArray(state.profiles) ? state.profiles : defaultProfilesFromCousins(state.cousins);
    const p = profs[state.activeCousinIdx] || profs[0];
    return p ? p.id : `p${(state.activeCousinIdx || 0) + 1}`;
  }

  function recordActivity(entry) {
    if (!entry || !entry.action) return null;
    if (!Array.isArray(state.activity)) state.activity = [];
    const who = C.cleanStr(entry.who, 24, "") || state.cousins[state.activeCousinIdx] || state.cousins[0] || "Traveler";
    const profileId = C.cleanStr(entry.profileId, 16, "") || getActiveProfileId();
    const item = {
      id: `act_${Date.now()}_${state.activity.length}`,
      profileId,
      who,
      action: C.cleanStr(entry.action, 24, "updated"),
      dayKey: C.cleanStr(entry.dayKey, 16, ""),
      fromName: C.cleanStr(entry.fromName, 64, ""),
      toName: C.cleanStr(entry.toName, 64, ""),
      detail: C.cleanStr(entry.detail, 120, ""),
      clock: C.cleanStr(entry.clock, 16, "") || nowShortClock(),
      ts: Date.now()
    };
    state.activity.unshift(item);
    if (state.activity.length > 60) state.activity.length = 60;
    return item;
  }

  function updateCousins(nextNames) {
    if (!Array.isArray(nextNames) || nextNames.length !== 4) return false;
    if (!Array.isArray(state.profiles) || state.profiles.length !== 4) {
      state.profiles = defaultProfilesFromCousins(state.cousins);
    }
    const oldList = state.profiles.map((p) => p.name);
    const cleaned = nextNames.map((n, i) => C.cleanStr(n, 20, oldList[i] || `Cousin ${i + 1}`) || oldList[i] || `Cousin ${i + 1}`);
    let changed = false;
    state.profiles = state.profiles.map((p, i) => {
      const prevName = p.name;
      const nextName = cleaned[i];
      if (prevName !== nextName) changed = true;
      const aliases = Array.isArray(p.aliases) ? p.aliases.slice() : [];
      if (prevName && prevName !== nextName && !aliases.includes(prevName)) aliases.push(prevName);
      return { id: p.id || `p${i + 1}`, slot: i, name: nextName, aliases };
    });
    state.cousins = cleaned;
    reconcileProfilesAndAliases(state);
    if (changed) {
      recordActivity({ action: "renamed team", detail: cleaned.join(", ") });
    }
    saveState(false);
    if (hasRemoteBackend() && getActiveCity().id !== "showcase") {
      clearTimeout(runtime.syncPushTimer);
      pushToRemoteDB(true);
    }
    return true;
  }

  function importSharedPayload(hashStr) {
    if (!hashStr || hashStr.length > C.MAX_STATE_HASH_LEN) return null;
    const isJoin = hashStr.startsWith("#join=");
    const isState = hashStr.startsWith("#state=");
    if (!isJoin && !isState) return null;
    const rawToken = hashStr.slice(isJoin ? 6 : 7);
    const decoded = C.decodeB64Url(rawToken);
    if (!C.isPlainObject(decoded)) return null;

    if (isJoin) {
      if (C.isValidAppsScriptUrl(decoded.sheetUrl)) portalMeta.sheetUrl = C.cleanStr(decoded.sheetUrl, 300, "");
      if (typeof decoded.pin === "string" && decoded.pin) portalMeta.accessPin = C.cleanStr(decoded.pin, 32, "");
      if (C.THEME_PRESETS.includes(decoded.brandPreset)) portalMeta.brandPreset = decoded.brandPreset;
      if (C.isPlainObject(decoded.cityMeta)) {
        const cm = decoded.cityMeta;
        const cid = C.cleanStr(cm.id, 32, "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
        const cname = C.cleanStr(cm.name, 36, "");
        if (cid && cname) {
          const nextCity = {
            id: cid, name: cname, module: cname,
            dates: C.cleanStr(cm.dates, 28, "Flexible") || "Flexible",
            startDate: C.cleanStr(cm.startDate, 16, ""),
            endDate: C.cleanStr(cm.endDate, 16, ""),
            subtitle: C.cleanStr(cm.subtitle, 48, "4 Travelers") || "4 Travelers",
            dayMeta: sanitizeDayMeta(cm.dayMeta)
          };
          const idx = portalMeta.cities.findIndex((c) => c.id === cid);
          if (idx === -1) portalMeta.cities.push(nextCity);
          else portalMeta.cities[idx] = { ...portalMeta.cities[idx], ...nextCity };
          portalMeta.activeCityId = cid;
        }
      } else if (typeof decoded.cityId === "string" && decoded.cityId) {
        const cid = C.cleanStr(decoded.cityId, 32, "nainital").toLowerCase();
        if (portalMeta.cities.some((c) => c.id === cid)) portalMeta.activeCityId = cid;
      }
      savePortalMeta();
      const targetCity = getActiveCity();
      state = loadCityState(targetCity);
      const snap = C.isPlainObject(decoded.snapshot) ? decoded.snapshot : (Array.isArray(decoded.cousins) ? { ...state, cousins: decoded.cousins, updatedAt: decoded.updatedAt || Date.now() } : null);
      if (snap) {
        const merged = sanitizeState(snap, state);
        if (!snap.days && Array.isArray(decoded.cousins) && decoded.cousins.length === 4) {
          merged.cousins = decoded.cousins.map((c, i) => C.cleanStr(c, 24, state.cousins[i]) || state.cousins[i]);
        }
        merged.activeCousinIdx = getDeviceCousinIdx(targetCity.id, 0);
        state = merged;
        saveState(true);
      }
      return { ok: true, mode: "join", hasRemote: hasRemoteBackend() };
    }

    // Legacy / Offline Snapshot (#state=)
    const snapObj = C.isPlainObject(decoded.state) ? decoded.state : decoded;
    if (!C.isPlainObject(snapObj) || (!snapObj.days && !snapObj.cousins)) return null;
    if (C.isPlainObject(decoded.cityMeta)) {
      const cm = decoded.cityMeta;
      const cid = C.cleanStr(cm.id, 32, "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
      if (cid && cm.name) {
        const nextCity = {
          id: cid, name: C.cleanStr(cm.name, 36, cid), module: C.cleanStr(cm.name, 36, cid),
          dates: C.cleanStr(cm.dates, 28, "Flexible") || "Flexible",
          startDate: C.cleanStr(cm.startDate, 16, ""),
          endDate: C.cleanStr(cm.endDate, 16, ""),
          subtitle: C.cleanStr(cm.subtitle, 48, "4 Travelers") || "4 Travelers",
          dayMeta: sanitizeDayMeta(cm.dayMeta)
        };
        const idx = portalMeta.cities.findIndex((c) => c.id === cid);
        if (idx === -1) portalMeta.cities.push(nextCity);
        else portalMeta.cities[idx] = { ...portalMeta.cities[idx], ...nextCity };
        portalMeta.activeCityId = cid;
        savePortalMeta();
      }
    }
    const targetCity = getActiveCity();
    const cleaned = sanitizeState(snapObj, createDefaultState(targetCity));
    cleaned.activeCousinIdx = getDeviceCousinIdx(targetCity.id, 0);
    state = cleaned;
    saveState(true);
    return { ok: true, mode: "state", hasRemote: hasRemoteBackend() };
  }

  function mergeDayDuplicates(dayKey, placeId) {
    const T = window.TripApp.travel;
    if (!T || !state.days[dayKey]) return 0;
    const res = T.mergeAllSamePlaceStops(state.days[dayKey], state.votes, placeId || null);
    if (!res.mergedPairs) return 0;
    T.rebalanceDayTimings(state.days[dayKey], getPlaceById);
    const label = placeId ? ((getPlaceById(placeId) || {}).name || "same spot") : `${res.mergedPlaceIds.length} duplicate spot${res.mergedPlaceIds.length > 1 ? "s" : ""}`;
    recordActivity({ action: "merged", dayKey, toName: label, detail: "Combined duplicate cards on timeline" });
    saveState();
    window.TripApp.ui.renderPlanTab();
    window.TripApp.ui.showToast(`Merged ${label} timeline & synced clocks`);
    return res.mergedPairs;
  }

  window.TripApp.db = {
    APPS_SCRIPT_CODE,
    runtime,
    getMeta: () => portalMeta,
    getState: () => state,
    setState: (next) => { state = next; },
    savePortalMeta,
    hasRemoteBackend,
    isShowcaseMode,
    getActiveCity,
    getCityStorageKey,
    createDefaultState,
    sanitizePlace,
    sanitizeState,
    loadCityState,
    getPlaceById,
    getAllWikiPlaces,
    getCityDayNumbers,
    getDayMeta,
    getActiveDayKey,
    saveState,
    pullFromRemoteDB,
    pushToRemoteDB,
    enrichSpotViaBackend,
    runDbQuery,
    switchCity,
    createCity,
    addDayToCity,
    updateDayMeta,
    syncDayTimings,
    mergeDayDuplicates,
    recordActivity,
    getActiveProfileId,
    reconcileProfilesAndAliases,
    updateCousins,
    hasPickedDeviceCousin,
    getDeviceCousinIdx,
    setDeviceCousinIdx,
    importSharedPayload,
    lockPrivateVault,
    detectLocalBridge
  };
})();
