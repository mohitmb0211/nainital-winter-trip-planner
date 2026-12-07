/* ==========================================================================
   server.mjs — Zero-Secret Local Secure Bridge (Google Sheet DB + Gemini Env)
   Reads GEMINI_API_KEY / GEMINI_MODEL from ../body-routine-engine/server/.env
   and TRIP_SHEET_ID from ./.env.local (both gitignored & never exposed in git).
   ========================================================================== */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseEnvFile(filePath) {
  const out = {};
  try {
    if (!fs.existsSync(filePath)) return out;
    const raw = fs.readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) {
        if (/^AKfycb[A-Za-z0-9_-]{10,160}$/.test(trimmed) && !out.APPS_SCRIPT_URL) {
          out.APPS_SCRIPT_URL = `https://script.google.com/macros/s/${trimmed}/exec`;
        }
        continue;
      }
      const k = trimmed.slice(0, eq).trim();
      let v = trimmed.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (k) out[k] = v;
    }
  } catch {}
  return out;
}

const breEnv = parseEnvFile(path.resolve(__dirname, "../body-routine-engine/server/.env"));
const localEnv = parseEnvFile(path.resolve(__dirname, ".env.local"));

const PORT = Number(process.env.PORT || localEnv.PORT || 8787);
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || breEnv.GEMINI_API_KEY || "";
const rawModel = process.env.GEMINI_MODEL || breEnv.GEMINI_MODEL || "";
// Use Gemini 4 model cleanly; fall back to gemini-4-hydrogen if older/empty
const GEMINI_MODEL = rawModel && /^gemini-4/.test(rawModel) ? rawModel : "gemini-4-hydrogen";
const rawScriptCfg = process.env.APPS_SCRIPT_URL || localEnv.APPS_SCRIPT_URL || "";
const APPS_SCRIPT_URL = /^AKfycb[A-Za-z0-9_-]{10,160}$/.test(rawScriptCfg.trim())
  ? `https://script.google.com/macros/s/${rawScriptCfg.trim()}/exec`
  : (/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{10,160}\/exec$/.test(rawScriptCfg.trim()) ? rawScriptCfg.trim() : "");
const TRIP_SHEET_ID = process.env.TRIP_SHEET_ID || localEnv.TRIP_SHEET_ID || "";

const MIME_MAP = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function sendJson(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}

async function readReqBody(req) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 300000) throw new Error("Payload too large");
  }
  return body ? JSON.parse(body) : {};
}

async function readSheetTable(sheetName, cityId = "") {
  if (!TRIP_SHEET_ID) throw new Error("TRIP_SHEET_ID missing in .env.local");
  const { stdout } = await execFileAsync("gsheets", ["readonly", "read", TRIP_SHEET_ID, `${sheetName}!A1:Z500`, "--json"], { maxBuffer: 5 * 1024 * 1024 });
  const parsed = JSON.parse(stdout);
  const vals = Array.isArray(parsed) ? parsed : Object.values(parsed);
  if (!vals.length) return [];
  const headers = vals[0].map((h) => String(h || "").trim());
  const cityCol = headers.indexOf("city_id");
  const target = cityId ? String(cityId).toLowerCase().trim() : "";
  const rows = [];
  for (let r = 1; r < vals.length; r++) {
    const row = vals[r];
    if (!row || row.every((c) => c === "")) continue;
    if (target && cityCol !== -1 && String(row[cityCol] || "").toLowerCase().trim() !== target) continue;
    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      const h = headers[c];
      if (!h) continue;
      let cell = row[c] ?? "";
      if (h.endsWith("_json")) {
        const fallback = h.includes("meta") || h.includes("extra") ? {} : [];
        if (typeof cell === "string" && (cell.trim().startsWith("{") || cell.trim().startsWith("["))) {
          try { cell = JSON.parse(cell); } catch { cell = fallback; }
        } else if (typeof cell !== "object") {
          cell = fallback;
        }
      }
      obj[h] = cell;
    }
    rows.push(obj);
  }
  return rows;
}

async function runBatchWrite(ops) {
  if (!TRIP_SHEET_ID) throw new Error("TRIP_SHEET_ID missing in .env.local");
  const tmpFile = path.join(os.tmpdir(), `trip_db_${Date.now()}.json`);
  fs.writeFileSync(tmpFile, JSON.stringify(ops));
  try {
    await execFileAsync("gsheets", ["mutate", "batch", TRIP_SHEET_ID, "--value-input", "RAW", "-f", tmpFile], { maxBuffer: 5 * 1024 * 1024 });
  } finally {
    try { fs.unlinkSync(tmpFile); } catch {}
  }
}

async function handlePull(cityId) {
  const [citiesRaw, themeRows, schemaRows, profilesRows, activityRows, placesRows, itinRows, notesRows, budgetRows, packRows] = await Promise.all([
    readSheetTable("_Cities"),
    readSheetTable("_Theme"),
    readSheetTable("_Schema"),
    readSheetTable("_Profiles", cityId),
    readSheetTable("_Activity", cityId),
    readSheetTable("_Places", cityId),
    readSheetTable("_Itinerary", cityId),
    readSheetTable("_Notes", cityId),
    readSheetTable("_Budget", cityId),
    readSheetTable("_Packing", cityId)
  ]);

  const cities = citiesRaw.filter((r) => r.city_id).map((r) => ({
    id: String(r.city_id).toLowerCase(),
    city_id: String(r.city_id).toLowerCase(),
    name: String(r.city_name || r.city_id),
    city_name: String(r.city_name || r.city_id),
    dates: String(r.dates || "Flexible"),
    startDate: String(r.start_date || ""),
    endDate: String(r.end_date || ""),
    subtitle: String(r.subtitle || "4 Travelers"),
    cousins: Array.isArray(r.cousins_json) ? r.cousins_json : null,
    activity: Array.isArray(r.activity_json) ? r.activity_json : [],
    dayMeta: r.day_meta_json && typeof r.day_meta_json === "object" ? r.day_meta_json : {},
    quickCalls: Array.isArray(r.quick_calls_json) ? r.quick_calls_json : [],
    day3Mode: String(r.day3_mode || "clear"),
    updatedAt: r.updated_at || 0
  }));

  const theme = {};
  themeRows.forEach((r) => { if (r.token) theme[String(r.token)] = String(r.light_value || ""); });

  const cityRow = cities.find((c) => c.id === cityId);
  const days = {};
  const votes = {};
  itinRows.sort((a, b) => (Number(a.slot_order) || 0) - (Number(b.slot_order) || 0));
  for (const s of itinRows) {
    const dk = String(s.day_key || "1");
    if (!days[dk]) days[dk] = [];
    const uid = String(s.uid || `s_${days[dk].length}`);
    const sm = s.meta_json && typeof s.meta_json === "object" ? s.meta_json : {};
    const stopObj = {
      uid, placeId: String(s.place_id || ""), time: String(s.time || "Flexible"),
      dur: Number(s.dur) || 60, cost: Number(s.cost) || 0, tip: String(s.tip || "")
    };
    if (sm.by) stopObj.by = String(sm.by);
    if (sm.byId) stopObj.byId = String(sm.byId);
    if (sm.fromName) stopObj.fromName = String(sm.fromName);
    if (sm.changedAt) stopObj.changedAt = String(sm.changedAt);
    if (sm.mergedCount && Number(sm.mergedCount) > 1) stopObj.mergedCount = Number(sm.mergedCount);
    days[dk].push(stopObj);
    const up = Array.isArray(s.votes_up_json) ? s.votes_up_json : [];
    const down = Array.isArray(s.votes_down_json) ? s.votes_down_json : [];
    if (up.length || down.length) votes[uid] = { up, down };
  }

  const customPlaces = placesRows.filter((p) => p.id && p.name).map((p) => ({
    id: String(p.id), name: String(p.name), cat: String(p.cat || "Cafe"), zone: String(p.zone || ""),
    rating: p.rating !== "" && p.rating !== null ? Number(p.rating) : null,
    closedDay: String(p.closedDay || "None"), hours: String(p.hours || ""), cost: Number(p.cost) || 0,
    phone: String(p.phone || ""), address: String(p.address || ""), status: String(p.status || "Verified"),
    famous: String(p.famous || ""), notes: String(p.notes || ""), sourceUrl: String(p.sourceUrl || ""),
    photo_url: String(p.photo_url || ""), extra: p.extra_json && typeof p.extra_json === "object" ? p.extra_json : {}
  }));

  profilesRows.sort((a, b) => (Number(a.slot_order) || 0) - (Number(b.slot_order) || 0));
  const profiles = profilesRows.filter((r) => r.profile_id && r.name).slice(0, 4).map((r, idx) => ({
    id: String(r.profile_id || `p${idx + 1}`),
    slot: idx,
    name: String(r.name),
    aliases: Array.isArray(r.aliases_json) ? r.aliases_json.map(String) : [],
    updatedAt: Number(r.updated_at) || 0
  }));
  const parsedActivity = activityRows.filter((a) => a.who && a.action).map((a) => ({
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
  })).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 60);

  const counts = {
    places: customPlaces.length, stops: itinRows.length, notes: notesRows.length,
    budget: budgetRows.length, packing: packRows.length,
    profiles: profiles.length, activity: parsedActivity.length
  };
  const hasAny = Object.values(counts).some((n) => n > 0);
  const resolvedCousins = profiles.length === 4 ? profiles.map((p) => p.name) : ((cityRow && cityRow.cousins) || ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"]);
  const resolvedActivity = parsedActivity.length ? parsedActivity : ((cityRow && Array.isArray(cityRow.activity)) ? cityRow.activity : []);

  return {
    ok: true,
    db_mode: "local-gsheets-cli",
    city_id: cityId,
    cities,
    theme,
    schema: schemaRows,
    counts,
    state: hasAny ? {
      updatedAt: cityRow ? cityRow.updatedAt : Date.now(),
      cousins: resolvedCousins,
      profiles: profiles.length === 4 ? profiles : undefined,
      day3Mode: (cityRow && cityRow.day3Mode) || "clear",
      quickCalls: (cityRow && cityRow.quickCalls) || [],
      customPlaces,
      days,
      votes,
      activity: resolvedActivity,
      notes: notesRows.map((n) => ({
        id: String(n.id || ""), author: String(n.author || "Traveler"), tag: String(n.tag || "Idea"),
        scope: String(n.scope || "All Days"), text: String(n.text || ""),
        resolved: String(n.resolved).toUpperCase() === "TRUE" || n.resolved === true,
        likes: Array.isArray(n.likes_json) ? n.likes_json : [], ts: String(n.ts || "Now")
      })),
      budget: budgetRows.map((b) => ({
        id: String(b.id || ""), category: String(b.category || ""), total: Number(b.total) || 0,
        paidBy: String(b.paidBy || ""), settled: String(b.settled).toUpperCase() === "TRUE" || b.settled === true, note: String(b.note || "")
      })),
      packing: packRows.map((pk) => ({
        id: String(pk.id || ""), cat: String(pk.cat || "Gear"), text: String(pk.text || ""),
        done: String(pk.done).toUpperCase() === "TRUE" || pk.done === true
      }))
    } : null
  };
}

async function handleSave(body) {
  const cityId = String(body.city_id || "nainital").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const cm = body.cityMeta || {};
  const st = body.state || {};
  const ops = [];

  // Read existing tables to preserve other cities' partitions cleanly
  const [citiesAll, profilesAll, activityAll, placesAll, itinAll, notesAll, budgetAll, packAll, themeAll] = await Promise.all([
    readSheetTable("_Cities"),
    readSheetTable("_Profiles"),
    readSheetTable("_Activity"),
    readSheetTable("_Places"),
    readSheetTable("_Itinerary"),
    readSheetTable("_Notes"),
    readSheetTable("_Budget"),
    readSheetTable("_Packing"),
    readSheetTable("_Theme")
  ]);

  if (body.themePreset) {
    const tRows = [["token", "light_value", "dark_value", "description"]];
    themeAll.forEach((r) => {
      const val = r.token === "brand_preset" ? String(body.themePreset) : (r.light_value || "");
      tRows.push([r.token || "", val, val, r.description || ""]);
    });
    ops.push({ op: "clear", range: "_Theme!A1:D30" }, { op: "write", range: `_Theme!A1:D${tRows.length}`, data: tRows });
  }

  // Upsert _Cities
  const serverNow = Date.now();
  const cHeaders = ["city_id", "city_name", "dates", "start_date", "end_date", "subtitle", "cousins_json", "day_meta_json", "quick_calls_json", "day3_mode", "active", "updated_at", "activity_json"];
  const otherCities = citiesAll.filter((r) => String(r.city_id).toLowerCase() !== cityId);
  const nextCityRow = {
    city_id: cityId, city_name: cm.name || cityId, dates: cm.dates || "Flexible",
    start_date: cm.startDate || "", end_date: cm.endDate || "", subtitle: cm.subtitle || "4 Travelers",
    cousins_json: st.cousins || ["Traveler 1", "Traveler 2", "Traveler 3", "Traveler 4"],
    day_meta_json: cm.dayMeta || {}, quick_calls_json: st.quickCalls || [], day3_mode: st.day3Mode || "clear",
    active: true, updated_at: serverNow,
    activity_json: Array.isArray(st.activity) ? st.activity.slice(0, 60) : []
  };
  const cData = [cHeaders, ...[...otherCities, nextCityRow].map((r) => cHeaders.map((h) => h.endsWith("_json") ? JSON.stringify(r[h] ?? (h.includes("meta") ? {} : [])) : (r[h] ?? "")))];
  ops.push({ op: "clear", range: "_Cities!A1:M100" }, { op: "write", range: `_Cities!A1:M${cData.length}`, data: cData });

  // Merge _Places for cityId cleanly
  const pHeaders = ["city_id", "id", "name", "cat", "zone", "rating", "closedDay", "hours", "cost", "phone", "address", "status", "famous", "notes", "sourceUrl", "photo_url", "extra_json"];
  const otherPlaces = placesAll.filter((r) => String(r.city_id).toLowerCase() !== cityId);
  const curCityPlacesMap = new Map(placesAll.filter((r) => String(r.city_id).toLowerCase() === cityId).map((r) => [String(r.id), r]));
  for (const cp of (st.customPlaces || [])) {
    curCityPlacesMap.set(cp.id, { ...cp, city_id: cityId, extra_json: cp.extra || {} });
  }
  const pData = [pHeaders, ...[...otherPlaces, ...curCityPlacesMap.values()].map((r) => pHeaders.map((h) => h === "extra_json" ? JSON.stringify(r.extra_json || {}) : (r[h] ?? "")))];
  ops.push({ op: "clear", range: "_Places!A1:Q500" }, { op: "write", range: `_Places!A1:Q${pData.length}`, data: pData });

  // Partitioned _Itinerary, _Notes, _Budget, _Packing
  const iHeaders = ["city_id", "day_key", "slot_order", "uid", "place_id", "time", "dur", "cost", "tip", "votes_up_json", "votes_down_json", "meta_json"];
  const newItin = [];
  for (const [dk, stops] of Object.entries(st.days || {})) {
    (stops || []).forEach((s, idx) => {
      const v = (st.votes && st.votes[s.uid]) || {};
      const meta = {};
      if (s.by) meta.by = s.by;
      if (s.byId) meta.byId = s.byId;
      if (s.fromName) meta.fromName = s.fromName;
      if (s.changedAt) meta.changedAt = s.changedAt;
      if (s.mergedCount > 1) meta.mergedCount = s.mergedCount;
      newItin.push({
        city_id: cityId, day_key: dk, slot_order: idx + 1, uid: s.uid, place_id: s.placeId,
        time: s.time, dur: s.dur, cost: s.cost, tip: s.tip,
        votes_up_json: v.up || [], votes_down_json: v.down || [], meta_json: meta
      });
    });
  }
  const iData = [iHeaders, ...[...itinAll.filter((r) => String(r.city_id).toLowerCase() !== cityId), ...newItin].map((r) => iHeaders.map((h) => h.endsWith("_json") ? JSON.stringify(r[h] ?? (h.includes("meta") ? {} : [])) : (r[h] ?? "")))];
  ops.push({ op: "clear", range: "_Itinerary!A1:L500" }, { op: "write", range: `_Itinerary!A1:L${iData.length}`, data: iData });

  const nHeaders = ["city_id", "id", "author", "tag", "scope", "text", "resolved", "likes_json", "ts"];
  const newNotes = (st.notes || []).map((n) => ({ city_id: cityId, id: n.id, author: n.author, tag: n.tag, scope: n.scope, text: n.text, resolved: !!n.resolved, likes_json: n.likes || [], ts: n.ts || "Now" }));
  const nData = [nHeaders, ...[...notesAll.filter((r) => String(r.city_id).toLowerCase() !== cityId), ...newNotes].map((r) => nHeaders.map((h) => h === "likes_json" ? JSON.stringify(r.likes_json || []) : (r[h] ?? "")))];
  ops.push({ op: "clear", range: "_Notes!A1:I500" }, { op: "write", range: `_Notes!A1:I${nData.length}`, data: nData });

  const bHeaders = ["city_id", "id", "category", "total", "paidBy", "settled", "note"];
  const newBud = (st.budget || []).map((b) => ({ city_id: cityId, ...b }));
  const bData = [bHeaders, ...[...budgetAll.filter((r) => String(r.city_id).toLowerCase() !== cityId), ...newBud].map((r) => bHeaders.map((h) => r[h] ?? ""))];
  ops.push({ op: "clear", range: "_Budget!A1:G500" }, { op: "write", range: `_Budget!A1:G${bData.length}`, data: bData });

  const kHeaders = ["city_id", "id", "cat", "text", "done"];
  const newPack = (st.packing || []).map((p) => ({ city_id: cityId, ...p }));
  const kData = [kHeaders, ...[...packAll.filter((r) => String(r.city_id).toLowerCase() !== cityId), ...newPack].map((r) => kHeaders.map((h) => r[h] ?? ""))];
  ops.push({ op: "clear", range: "_Packing!A1:E500" }, { op: "write", range: `_Packing!A1:E${kData.length}`, data: kData });

  // Normalized _Profiles & _Activity tables
  const prHeaders = ["city_id", "profile_id", "slot_order", "name", "aliases_json", "updated_at"];
  const srcProfiles = Array.isArray(st.profiles) && st.profiles.length === 4
    ? st.profiles
    : (st.cousins || ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"]).map((nm, i) => ({ id: `p${i + 1}`, slot: i, name: nm, aliases: [] }));
  const newProfiles = srcProfiles.map((p, i) => ({
    city_id: cityId,
    profile_id: p.id || `p${i + 1}`,
    slot_order: i + 1,
    name: p.name || `Cousin ${i + 1}`,
    aliases_json: Array.isArray(p.aliases) ? p.aliases : [],
    updated_at: serverNow
  }));
  const prData = [prHeaders, ...[...profilesAll.filter((r) => String(r.city_id).toLowerCase() !== cityId), ...newProfiles].map((r) => prHeaders.map((h) => h.endsWith("_json") ? JSON.stringify(r[h] || []) : (r[h] ?? "")))];
  ops.push({ op: "clear", range: "_Profiles!A1:F100" }, { op: "write", range: `_Profiles!A1:F${prData.length}`, data: prData });

  const actHeaders = ["city_id", "id", "profile_id", "who", "action", "day_key", "from_name", "to_name", "detail", "clock", "ts"];
  const newActivity = (st.activity || []).slice(0, 60).map((a) => ({
    city_id: cityId, id: a.id || "", profile_id: a.profileId || "", who: a.who || "", action: a.action || "",
    day_key: a.dayKey || "", from_name: a.fromName || "", to_name: a.toName || "", detail: a.detail || "", clock: a.clock || "", ts: a.ts || 0
  }));
  const actData = [actHeaders, ...[...activityAll.filter((r) => String(r.city_id).toLowerCase() !== cityId), ...newActivity].map((r) => actHeaders.map((h) => r[h] ?? ""))];
  ops.push({ op: "clear", range: "_Activity!A1:K500" }, { op: "write", range: `_Activity!A1:K${actData.length}`, data: actData });

  await runBatchWrite(ops);
  return {
    ok: true,
    city_id: cityId,
    updatedAt: serverNow,
    counts: { places: curCityPlacesMap.size, stops: newItin.length, notes: newNotes.length, budget: newBud.length, packing: newPack.length, profiles: newProfiles.length, activity: newActivity.length }
  };
}

async function handleEnrichSpot(query, city) {
  if (!GEMINI_API_KEY) {
    return { ok: false, error: "GEMINI_API_KEY not found in ../body-routine-engine/server/.env or process.env" };
  }
  const resp = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": GEMINI_API_KEY,
      "Api-Revision": "2026-05-20"
    },
    body: JSON.stringify({
      model: GEMINI_MODEL,
      input: `Research and return accurate verified travel details for this spot or cafe in ${city}: ${query}. Fill opening hours, estimated cost per person in INR (integer), phone if publicly listed, short address, famous menu dishes or experiences, practical tips, weekly closedDay (None, Mon, Tue, Wed, Thu, Fri, Sat, Sun, or Closed), suggested_mins (integer stay minutes e.g. 60), best_time (e.g. Morning, Sunset), and approximate lat/lng coordinates for route travel calculation.`,
      tools: [{ type: "google_search" }, { type: "url_context" }],
      response_format: {
        type: "text",
        mime_type: "application/json",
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
    })
  });
  if (!resp.ok) return { ok: false, error: `Gemini API HTTP ${resp.status}` };
  const data = await resp.json();
  let rawText = "";
  const outputs = data.outputs || [];
  for (let i = outputs.length - 1; i >= 0; i--) {
    const stp = outputs[i];
    if (stp.type === "model_output" || stp.role === "model" || !stp.type) {
      if (typeof stp.text === "string" && stp.text) { rawText = stp.text; break; }
      const blk = (stp.content || []).find((b) => b.type === "text" && b.text);
      if (blk) { rawText = blk.text; break; }
    }
  }
  if (!rawText) return { ok: false, error: "Gemini returned no text output" };
  return { ok: true, spot: JSON.parse(rawText) };
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (req.method === "GET" && u.pathname === "/api/health") {
      return sendJson(res, 200, {
        ok: true,
        mode: "local-bridge",
        geminiConfigured: Boolean(GEMINI_API_KEY),
        model: GEMINI_MODEL,
        sheetConfigured: Boolean(TRIP_SHEET_ID),
        appsScriptUrl: APPS_SCRIPT_URL || ""
      });
    }

    if (req.method === "GET" && u.pathname === "/api/db") {
      const action = u.searchParams.get("action") || "pull";
      const cityId = (u.searchParams.get("city_id") || "nainital").toLowerCase().replace(/[^a-z0-9_-]/g, "");
      const table = u.searchParams.get("table") || "";
      if (action === "query" && table) {
        const filterCity = ["_Cities", "_Theme", "_Schema"].includes(table) ? "" : cityId;
        const rows = await readSheetTable(table, filterCity);
        return sendJson(res, 200, { ok: true, db_mode: "local-gsheets-cli", table, city_id: cityId, count: rows.length, rows });
      }
      return sendJson(res, 200, await handlePull(cityId));
    }

    if (req.method === "POST" && u.pathname === "/api/db") {
      const body = await readReqBody(req);
      return sendJson(res, 200, await handleSave(body));
    }

    if (req.method === "POST" && u.pathname === "/api/ai/enrich") {
      const body = await readReqBody(req);
      return sendJson(res, 200, await handleEnrichSpot(String(body.query || ""), String(body.city || "Nainital")));
    }

    // Serve static files strictly within workspace directory
    let reqPath = u.pathname === "/" ? "/index.html" : u.pathname;
    const safeRel = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]+/, "");
    const absPath = path.resolve(__dirname, safeRel);
    if (!absPath.startsWith(__dirname) || safeRel.startsWith(".env") || safeRel === "server.mjs") {
      res.writeHead(404); return res.end("Not found");
    }
    if (!fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
      res.writeHead(404); return res.end("Not found");
    }
    const ext = path.extname(absPath);
    res.writeHead(200, { "Content-Type": MIME_MAP[ext] || "application/octet-stream" });
    fs.createReadStream(absPath).pipe(res);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err && err.message ? err.message : "Server error" });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Trip Vault Local Bridge running at http://127.0.0.1:${PORT} (Gemini: ${Boolean(GEMINI_API_KEY)}, Sheet DB: ${Boolean(TRIP_SHEET_ID)})`);
});
