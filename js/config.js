/* ==========================================================================
   js/config.js — Constants, Strict Sanitizers, Icons, Visual Engine & Demo
   (Zero secrets, zero private phone numbers, zero hardcoded Sheet IDs)
   ========================================================================== */
(() => {
  "use strict";

  window.TripApp = window.TripApp || {};

  const META_STORAGE_KEY = "trip_planner_meta_v2";
  const LEGACY_NAINITAL_KEY = "nainital_2027_master_v2";
  const THEME_KEY = "trip_planner_theme_v1";
  const THEME_PRESETS = ["alpine", "ocean", "sunset", "plum"];
  const MAX_STATE_HASH_LEN = 120000;
  const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,48}$/;
  const APPS_SCRIPT_URL_RE = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{10,160}\/exec$/;
  const WIKIMEDIA_URL_RE = /^https:\/\/(commons|upload|thumb)\.wikimedia\.org\//i;
  const MAPS_URL_RE = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|www\.google\.com\/maps|maps\.google\.com)\//i;
  const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

  const VALID_PLACE_CATS = new Set([
    "Sightseeing", "Trek", "Hiking", "Temple", "Cafe", "Food", "Nature",
    "Heritage", "Walk", "Market", "Experience", "Stay", "Essential", "Closed/Alert"
  ]);
  const VALID_CLOSED_DAYS = new Set(["None", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Closed"]);
  const NOTE_TAGS = ["All", "Deadline", "Alert", "Question", "Idea"];
  const PLAN_SEGMENTS = ["All", "Hiking / Trek", "Cafes & Food", "Nature", "Sightseeing", "Temples", "Walk / Market", "Stay / Info"];
  const SWAP_CATS = ["All", "Hiking / Trek", "Cafes", "Food", "Nature", "Sightseeing", "Temple", "Walk", "Heritage", "Experience", "Market"];
  const WIKI_CATS = ["All", "Hiking / Trek", "Cafe", "Food", "Nature", "Sightseeing", "Trek", "Temple", "Heritage", "Walk", "Market", "Experience", "Stay", "Essential", "Closed/Alert"];

  function matchesSegment(p, seg) {
    if (!p || !seg || seg === "All") return true;
    if (seg === "Closed/Alert") {
      const s = String(p.status || "");
      return s.includes("Closed") || s.includes("Conflict") || s.includes("Verify") || s.includes("Book");
    }
    if (seg === "Hiking / Trek" || seg === "Hiking") {
      return p.cat === "Trek" || p.cat === "Hiking" || p.cat === "Walk" || /peak|top|trek|hike|trail|ridge|darshan|waterfall/i.test(`${p.name || ""} ${p.notes || ""}`);
    }
    if (seg === "Cafes" || seg === "Cafe") return p.cat === "Cafe";
    if (seg === "Cafes & Food") return p.cat === "Cafe" || p.cat === "Food";
    if (seg === "Temples" || seg === "Temple") return p.cat === "Temple";
    if (seg === "Walk / Market") return p.cat === "Walk" || p.cat === "Market";
    if (seg === "Stay / Info") return p.cat === "Stay" || p.cat === "Essential";
    return p.cat === seg;
  }

  function isPlainObject(v) {
    return Boolean(v) && typeof v === "object" && !Array.isArray(v);
  }

  function cleanStr(v, maxLen = 200, fallback = "") {
    if (typeof v !== "string") return fallback;
    return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLen);
  }

  function cleanInt(v, min = 0, max = 10000000, fallback = 0) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function parseTs(v) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) return n;
    const d = Date.parse(String(v || ""));
    return Number.isFinite(d) ? d : 0;
  }

  function encodeB64Url(obj) {
    const json = JSON.stringify(obj);
    let bytes;
    if (typeof TextEncoder !== "undefined") {
      bytes = new TextEncoder().encode(json);
    } else {
      const bin = unescape(encodeURIComponent(json));
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    }
    let binStr = "";
    for (let i = 0; i < bytes.length; i++) binStr += String.fromCharCode(bytes[i]);
    return btoa(binStr).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeB64Url(str) {
    if (typeof str !== "string" || !str) return null;
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
    const binStr = atob(b64);
    let json = "";
    if (typeof TextDecoder !== "undefined") {
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      json = new TextDecoder().decode(bytes);
    } else {
      json = decodeURIComponent(escape(binStr));
    }
    return safeJsonParse(json);
  }

  function normalizeAppsScriptUrl(raw) {
    let s = cleanStr(raw, 400, "");
    if (!s) return "";
    if (/^AKfycb[A-Za-z0-9_-]{10,160}$/.test(s)) {
      s = `https://script.google.com/macros/s/${s}/exec`;
    } else {
      s = s.split("?")[0].split("#")[0];
    }
    return isValidAppsScriptUrl(s) ? s : "";
  }

  function isValidAppsScriptUrl(raw) {
    const s = cleanStr(raw, 300, "");
    if (!s || !APPS_SCRIPT_URL_RE.test(s)) return false;
    try {
      const u = new URL(s);
      return u.protocol === "https:" && u.hostname === "script.google.com" && APPS_SCRIPT_URL_RE.test(u.href);
    } catch (e) {
      return false;
    }
  }

  function sanitizePhotoUrl(raw) {
    const s = cleanStr(raw, 400, "");
    return WIKIMEDIA_URL_RE.test(s) ? s : "";
  }

  function sanitizeMapsUrl(raw) {
    const s = cleanStr(raw, 350, "");
    return MAPS_URL_RE.test(s) ? s : "";
  }

  function sanitizeTel(phone) {
    const cleaned = String(phone || "").replace(/[^+\d]/g, "").slice(0, 20);
    return cleaned ? `tel:${cleaned}` : "#";
  }

  function safeJsonParse(str) {
    return JSON.parse(str, (key, value) => (DANGEROUS_KEYS.has(key) ? undefined : value));
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Inline SVG Icons (strict CSP compliant, zero external icon fonts)
  const ICONS = {
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    snow: '<line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    swap: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    thumbUp: '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"/>',
    thumbDown: '<path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22h0a3.13 3.13 0 0 1-3-3.88Z"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    sparkles: '<path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.7L12 3z"/><path d="M5 19l.9-2.1L8 16l-2.1-.9L5 13l-.9 2.1L2 16l2.1.9L5 19z"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    unlock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'
  };

  function icon(name, size = 16, cls = "") {
    const path = ICONS[name] || ICONS.compass;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="inline-block shrink-0 ${cls}">${path}</svg>`;
  }

  // Editorial SVG artwork fallback engine (zero broken images)
  let svgUid = 0;

  function getSceneType(place) {
    if (!place) return "peaks";
    const id = (place.id || "").toLowerCase();
    const cat = (place.cat || "").toLowerCase();
    if (id.includes("aries")) return "stargazing";
    if (id.includes("paragliding") || cat === "experience") return "adventure";
    if (id.includes("zoo") || id.includes("wildlife") || id.includes("pangot")) return "wildlife";
    if (cat === "temple" || id.includes("temple")) return "temple";
    if (cat === "nature" || id.includes("lake") || id.includes("beach") || id.includes("waterfall")) return "lake";
    if (cat === "cafe" || id.includes("cafe") || id.includes("coffee")) return "cafe";
    if (cat === "food" || id.includes("food") || id.includes("dinner")) return "food";
    if (cat === "trek" || id.includes("peak") || id.includes("trail") || id.includes("ridge")) return "trek";
    if (cat === "walk" || cat === "market") return "walk";
    if (cat === "heritage" || cat === "stay") return "heritage";
    if (cat === "essential") return "essential";
    return "peaks";
  }

  function buildEditorialSvg(scene) {
    const id = ++svgUid;
    const themes = {
      lake: { c1: "#0F766E", c2: "#0369A1", c3: "#0B1120", art: `<circle cx="155" cy="36" r="14" fill="#FDE68A" opacity="0.85"/><path d="M0 78 L45 42 L95 72 L145 35 L200 76 L200 120 L0 120 Z" fill="#0F172A" opacity="0.55"/><rect x="0" y="76" width="200" height="44" fill="#0284C7" opacity="0.45"/><path d="M55 86 Q80 92 105 86 L98 94 L62 94 Z" fill="#F8FAFC"/>` },
      temple: { c1: "#B45309", c2: "#7C2D12", c3: "#1E1B4B", art: `<circle cx="100" cy="44" r="24" fill="#FBBF24" opacity="0.28"/><path d="M72 95 L72 64 L100 36 L128 64 L128 95 Z" fill="#F59E0B"/><path d="M84 95 L84 72 L100 54 L116 72 L116 95 Z" fill="#FEF3C7"/>` },
      peaks: { c1: "#0284C7", c2: "#1E3A8A", c3: "#0F172A", art: `<circle cx="162" cy="30" r="11" fill="#FEF08A" opacity="0.9"/><path d="M0 95 L48 34 L88 76 L132 24 L200 95 L200 120 L0 120 Z" fill="#334155"/><path d="M132 24 L116 45 L131 40 L146 47 Z" fill="#F8FAFC"/>` },
      trek: { c1: "#047857", c2: "#065F46", c3: "#0F172A", art: `<path d="M0 95 L65 30 L125 82 L170 42 L200 75 L200 120 L0 120 Z" fill="#064E3B"/><path d="M65 30 L53 46 L66 42 L76 48 Z" fill="#ECFDF5"/>` },
      wildlife: { c1: "#15803D", c2: "#14532D", c3: "#0F172A", art: `<polygon points="56,105 74,46 92,105" fill="#16A34A"/><polygon points="142,104 158,52 174,104" fill="#22C55E" opacity="0.8"/>` },
      cafe: { c1: "#9A3412", c2: "#78350F", c3: "#1C1917", art: `<rect x="66" y="58" width="56" height="36" rx="10" fill="#FEF3C7"/><path d="M122 65 Q136 65 136 76 Q136 87 122 87" stroke="#FEF3C7" stroke-width="4" fill="none"/><ellipse cx="94" cy="58" rx="28" ry="6" fill="#92400E"/>` },
      food: { c1: "#C2410C", c2: "#991B1B", c3: "#1F2937", art: `<ellipse cx="100" cy="84" rx="54" ry="16" fill="#F8FAFC"/><ellipse cx="100" cy="81" rx="44" ry="11" fill="#F59E0B"/>` },
      walk: { c1: "#0F766E", c2: "#115E59", c3: "#1E293B", art: `<circle cx="48" cy="34" r="6" fill="#FEF08A"/><circle cx="152" cy="34" r="6" fill="#FEF08A"/><path d="M15 104 L185 104" stroke="#94A3B8" stroke-width="3"/>` },
      heritage: { c1: "#4338CA", c2: "#312E81", c3: "#0F172A", art: `<rect x="46" y="54" width="108" height="48" rx="4" fill="#E0E7FF"/><polygon points="40,54 100,26 160,54" fill="#6366F1"/>` },
      stargazing: { c1: "#1E1B4B", c2: "#312E81", c3: "#020617", art: `<circle cx="78" cy="20" r="2.2" fill="#FDE047"/><path d="M82 66 A18 18 0 0 1 118 66 Z" fill="#E0E7FF"/>` },
      adventure: { c1: "#0369A1", c2: "#0F766E", c3: "#0F172A", art: `<path d="M58 42 Q100 14 142 42 Q100 34 58 42 Z" fill="#F97316"/><circle cx="100" cy="68" r="4" fill="#F8FAFC"/>` },
      essential: { c1: "#334155", c2: "#0F766E", c3: "#0F172A", art: `<rect x="74" y="34" width="52" height="52" rx="14" fill="#F8FAFC"/><rect x="95" y="46" width="10" height="28" rx="3" fill="#0F766E"/>` }
    };
    const t = themes[scene] || themes.peaks;
    return `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" class="w-full h-full block">
      <defs><linearGradient id="g_${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${t.c1}"/><stop offset="55%" stop-color="${t.c2}"/><stop offset="100%" stop-color="${t.c3}"/></linearGradient></defs>
      <rect width="200" height="120" fill="url(#g_${id})"/>${t.art}
    </svg>`;
  }

  const photoStatusCache = Object.create(null);
  const photoQueue = [];
  let activePhotoLoads = 0;

  function applyPhotoStateToMatchingImgs(url, loaded) {
    document.querySelectorAll("img[data-src]").forEach((el) => {
      if (el.dataset.src !== url) return;
      if (loaded) {
        el.src = url;
        el.classList.remove("opacity-0");
        el.classList.add("opacity-100");
      } else {
        el.remove();
      }
    });
  }

  function queuePhotoHydration(imgEl) {
    const url = imgEl.dataset.src;
    if (!url) return;
    if (photoStatusCache[url] === "loaded") {
      imgEl.src = url;
      imgEl.classList.remove("opacity-0");
      imgEl.classList.add("opacity-100");
      return;
    }
    if (photoStatusCache[url] === "failed") {
      imgEl.remove();
      return;
    }
    photoQueue.push(imgEl);
    pumpPhotoQueue();
  }

  function pumpPhotoQueue() {
    while (activePhotoLoads < 3 && photoQueue.length > 0) {
      const imgEl = photoQueue.shift();
      if (!imgEl || !imgEl.isConnected) continue;
      const url = imgEl.dataset.src;
      if (photoStatusCache[url] === "loaded") {
        imgEl.src = url;
        imgEl.classList.remove("opacity-0");
        imgEl.classList.add("opacity-100");
        continue;
      }
      if (photoStatusCache[url] === "failed") {
        imgEl.remove();
        continue;
      }
      if (photoStatusCache[url] === "loading") continue;
      photoStatusCache[url] = "loading";
      activePhotoLoads++;
      const loader = new Image();
      loader.referrerPolicy = "no-referrer";
      loader.onload = () => {
        activePhotoLoads--;
        photoStatusCache[url] = "loaded";
        applyPhotoStateToMatchingImgs(url, true);
        pumpPhotoQueue();
      };
      loader.onerror = () => {
        activePhotoLoads--;
        photoStatusCache[url] = "failed";
        applyPhotoStateToMatchingImgs(url, false);
        pumpPhotoQueue();
      };
      loader.src = url;
    }
  }

  function hydrateAllVisiblePhotos() {
    document.querySelectorAll("img[data-src]").forEach((imgEl) => {
      if (!imgEl.getAttribute("src")) queuePhotoHydration(imgEl);
    });
  }

  function renderArtwork(place, cls = "w-full aspect-[16/10]", badgeOverlay = false, showCredit = false) {
    const scene = getSceneType(place);
    const svg = buildEditorialSvg(scene);
    const D0 = window.TripApp.data;
    const rawPhoto = (place && (place.photo_url || place.photoUrl)) || (place && D0 ? D0.getWikimediaUrl(place.id) : "");
    const photoUrl = sanitizePhotoUrl(rawPhoto);
    const fallbackCtx = place && D0 ? D0.getPhotoCtx(place.id) : "";
    const ctxText = cleanStr((place && place.extra && place.extra.photo_ctx) || fallbackCtx || (place && place.zone) || "", 60, "");

    const overlay = badgeOverlay && place ? `
      <div class="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
        <span class="px-2.5 py-0.5 rounded-full bg-slate-950/60 backdrop-blur-sm text-white text-[10px] font-bold truncate">${esc(place.zone)} · ${esc(place.cat)}</span>
        ${place.rating ? `<span class="px-2 py-0.5 rounded-full bg-slate-950/60 backdrop-blur-sm text-amber-300 text-[10px] font-bold">★ ${esc(place.rating)}</span>` : ""}
      </div>` : "";

    const credit = showCredit && ctxText ? `<div class="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/60 backdrop-blur-sm text-white text-[10px] font-semibold">${esc(ctxText)}</div>` : "";
    const photoTag = photoUrl ? `<img data-src="${esc(photoUrl)}" alt="${esc(place ? place.name : "Trip Spot")}" referrerpolicy="no-referrer" loading="lazy" class="w-full h-full object-cover absolute inset-0 opacity-0 transition-opacity duration-300" />` : "";

    return `<div class="${cls} overflow-hidden relative shrink-0 select-none bg-slate-900">
      ${svg}
      ${photoTag}
      ${credit}
      ${overlay}
    </div>`;
  }

  // Visual-Only Public Showcase Template (NO private phones, budgets, notes, or sheet IDs)
  const SHOWCASE_CITY = {
    id: "showcase",
    name: "Showcase",
    dates: "Any Dates · Flexible",
    startDate: "",
    endDate: "",
    subtitle: "Visual Preview · Connect Private DB",
    dayMeta: {
      1: { label: "Day 1", date: "Day 1", dow: "D1", title: "Arrival & Lakefront Vibe", subtitle: "Sample IG feed · Unlock your Private Sheet DB to load real trips" },
      2: { label: "Day 2", date: "Day 2", dow: "D2", title: "Ridge Views & Cafes", subtitle: "Supports any number of days (+ Day) and custom dates" }
    }
  };

  const SHOWCASE_PLACES = [
    {
      id: "demo_lakefront", name: "Alpine Lakefront Promenade", cat: "Nature", zone: "Lakeside",
      rating: 4.8, closedDay: "None", hours: "Sunrise–Sunset", cost: 0, phone: "",
      address: "Lakefront Walkway", status: "Verified",
      famous: "Morning rowboats, lakeside reflection shots & golden-hour strolls.",
      notes: "Visual sample card — unlock Private Sheet DB or run Local Engine to view full private itinerary.",
      photo_url: "https://commons.wikimedia.org/wiki/Special:FilePath/Boating_scene_nainital.jpg?width=800"
    },
    {
      id: "demo_roastery", name: "Hilltop Artisan Roastery", cat: "Cafe", zone: "Old Bazaar",
      rating: 4.7, closedDay: "None", hours: "8:30 AM–9:30 PM", cost: 400, phone: "",
      address: "Heritage Lane", status: "Verified",
      famous: "Pour-over coffee, toasted sourdough & warm spiced cider.",
      notes: "Tap + Add Spot to auto-fill real cafes in any city using Gemini Search.",
      photo_url: "https://commons.wikimedia.org/wiki/Special:FilePath/Latte_art.jpg?width=800"
    },
    {
      id: "demo_ridge", name: "Snow Peak Horizon Trail", cat: "Trek", zone: "Upper Ridge",
      rating: 4.9, closedDay: "None", hours: "6:00 AM–4:00 PM", cost: 50, phone: "",
      address: "Forest Ridge Gate", status: "Verified",
      famous: "Panoramic alpine views at sunrise with pine canopy trails.",
      notes: "Add arbitrary days (+ Day) cleanly for weekend or 10-day trips.",
      photo_url: "https://commons.wikimedia.org/wiki/Special:FilePath/Himalayan_range_as_viewed_from_Himalaya_darshan_point%2C_Nainital.jpg?width=800"
    }
  ];

  const SHOWCASE_DEFAULT_STATE = {
    updatedAt: 0,
    cousins: ["Traveler 1", "Traveler 2", "Traveler 3", "Traveler 4"],
    activeCousinIdx: 0,
    day3Mode: "clear",
    customPlaces: SHOWCASE_PLACES,
    quickCalls: [],
    days: {
      1: [
        { uid: "demo_1", placeId: "demo_lakefront", time: "Morning", dur: 90, cost: 0, tip: "Golden-hour waterfront walk." },
        { uid: "demo_2", placeId: "demo_roastery", time: "Brunch", dur: 60, cost: 400, tip: "Craft coffee & warm bakehouse stop." }
      ],
      2: [
        { uid: "demo_3", placeId: "demo_ridge", time: "Sunrise", dur: 180, cost: 50, tip: "Clear-sky panoramic ridge hike." }
      ]
    },
    votes: {},
    notes: [
      { id: "dn1", author: "Visualizer", tag: "Idea", scope: "Day 1", text: "Public preview mode active — zero private notes, phones, or Sheet IDs are exposed here. Connect your Private Sheet PIN or run the local server to load real trips.", resolved: false, likes: [], ts: "Preview" }
    ],
    budget: [],
    packing: []
  };

  window.TripApp.cfg = {
    META_STORAGE_KEY, LEGACY_NAINITAL_KEY, THEME_KEY, THEME_PRESETS, MAX_STATE_HASH_LEN,
    SAFE_ID_RE, APPS_SCRIPT_URL_RE, DANGEROUS_KEYS, VALID_PLACE_CATS, VALID_CLOSED_DAYS,
    NOTE_TAGS, PLAN_SEGMENTS, SWAP_CATS, WIKI_CATS,
    SHOWCASE_CITY, SHOWCASE_PLACES, SHOWCASE_DEFAULT_STATE,
    isPlainObject, cleanStr, cleanInt, parseTs, encodeB64Url, decodeB64Url,
    matchesSegment, normalizeAppsScriptUrl, isValidAppsScriptUrl,
    sanitizePhotoUrl, sanitizeMapsUrl, sanitizeTel, safeJsonParse, esc,
    icon, renderArtwork, hydrateAllVisiblePhotos
  };
})();
