(() => {
  "use strict";

  // Anti-clickjacking defense-in-depth (GitHub Pages does not support custom X-Frame-Options headers)
  if (window.top !== window.self) {
    try {
      window.top.location.replace(window.location.href);
    } catch (e) {
      document.documentElement.innerHTML = "";
      return;
    }
  }

  // Global capture-phase image fallback (no inline onerror attributes)
  function handleImgFallback(el) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }
  window.addEventListener("error", (e) => {
    if (e && e.target && e.target.tagName === "IMG") {
      handleImgFallback(e.target);
    }
  }, true);

  // =========================================================================
  // 1. CONFIGURATION, STORAGE KEYS & STRICT VALIDATORS
  // =========================================================================
  const STORAGE_KEY = "nainital_2027_master_v2";
  const META_STORAGE_KEY = "trip_planner_meta_v1";
  const THEME_KEY = "nainital_2027_theme";
  const THEME_PRESETS = ["alpine", "ocean", "sunset", "plum"];
  const BUILTIN_CITY_NAINITAL = { id: "nainital", name: "Nainital", module: "Nainital", dates: "Jan 4–7", subtitle: "4 Cousins · Dehradun Loop" };
  const TRIP_SHEET_URL = "https://docs.google.com/spreadsheets/d/1emOWQCvcOgSfUIwE6P7lQLEwC-tyJyQ_6fDX_St2Cj8/edit";
  // Paste your deployed Google Apps Script Web App URL below before pushing if desired:
  const DEFAULT_SHEET_WEBAPP_URL = "";
  const MAX_STATE_HASH_LEN = 120000;
  const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,48}$/;
  const APPS_SCRIPT_URL_RE = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{10,160}\/exec$/;
  const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
  const VALID_PLACE_CATS = new Set(["Sightseeing", "Trek", "Temple", "Cafe", "Food", "Nature", "Heritage", "Walk", "Market", "Experience", "Stay", "Essential", "Closed/Alert"]);
  const VALID_CLOSED_DAYS = new Set(["None", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Closed"]);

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

  function isValidAppsScriptUrl(raw) {
    const s = cleanStr(raw, 300, "");
    if (!s) return false;
    if (!APPS_SCRIPT_URL_RE.test(s)) return false;
    try {
      const u = new URL(s);
      return u.protocol === "https:" && u.hostname === "script.google.com" && APPS_SCRIPT_URL_RE.test(u.href);
    } catch (e) {
      return false;
    }
  }

  function sanitizeTel(phone) {
    const cleaned = String(phone || "").replace(/[^+\d]/g, "").slice(0, 20);
    return cleaned ? `tel:${cleaned}` : "#";
  }

  function safeJsonParse(str) {
    return JSON.parse(str, (key, value) => (DANGEROUS_KEYS.has(key) ? undefined : value));
  }

  // =========================================================================
  // 2. INLINE SVG ICON LIBRARY (ZERO EXTERNAL ICON FONT DEPENDENCIES)
  // =========================================================================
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
    thumbUp: '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"/>',
    thumbDown: '<path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22h0a3.13 3.13 0 0 1-3-3.88Z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    up: '<polyline points="18 15 12 9 6 15"/>',
    down: '<polyline points="6 9 12 15 18 9"/>',
    sparkles: '<path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.7L12 3z"/><path d="M5 19l.9-2.1L8 16l-2.1-.9L5 13l-.9 2.1L2 16l2.1.9L5 19z"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
  };

  function icon(name, size = 16, cls = "") {
    const path = ICONS[name] || ICONS.compass;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="inline-block shrink-0 ${cls}">${path}</svg>`;
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // =========================================================================
  // 3. ZERO-BROKEN-IMAGE ENGINE: 12-SCENE EDITORIAL SVGS + QUEUED WIKIMEDIA PHOTOS
  // =========================================================================
  let svgUid = 0;

  function getSceneType(place) {
    if (!place) return "peaks";
    const id = place.id || "";
    const cat = (place.cat || "").toLowerCase();
    if (id.includes("aries")) return "stargazing";
    if (id.includes("paragliding")) return "adventure";
    if (id.includes("zoo") || id.includes("butterfly") || id.includes("kilbury") || id.includes("pangot")) return "wildlife";
    if (cat === "temple" || id.includes("temple") || id.includes("kainchi") || id.includes("hanuman") || id.includes("monastery") || id.includes("st_john")) return "temple";
    if (cat === "nature" || id.includes("lake") || id.includes("bhimtal") || id.includes("sattal") || id.includes("naukuchia") || id.includes("khurpatal") || id.includes("sariyatal") || id.includes("waterfall")) return "lake";
    if (cat === "cafe" || id.includes("cafe") || id.includes("sakleys") || id.includes("chocolate") || id.includes("bakers") || id.includes("thf")) return "cafe";
    if (cat === "food" || id.includes("momo") || id.includes("anupam") || id.includes("zooby") || id.includes("machan") || id.includes("embassy") || id.includes("shiva") || id.includes("zen") || id.includes("beracah") || id.includes("sweets") || id.includes("tib_eat")) return "food";
    if (cat === "trek" || id.includes("peak") || id.includes("tiffin") || id.includes("lands_end") || id.includes("lovers") || id.includes("camels")) return "trek";
    if (cat === "walk" || cat === "market" || id.includes("mall") || id.includes("thandi") || id.includes("bazar") || id.includes("store")) return "walk";
    if (cat === "heritage" || cat === "stay" || id.includes("raj_bhawan") || id.includes("boathouse") || id.includes("stay") || id.includes("hotel")) return "heritage";
    if (cat === "essential" || id.includes("hospital") || id.includes("medical") || id.includes("fuel") || id.includes("atm") || id.includes("taxi") || id.includes("drive") || id.includes("return")) return "essential";
    return "peaks";
  }

  function buildEditorialSvg(scene) {
    const id = ++svgUid;
    const themes = {
      lake: {
        c1: "#0F766E", c2: "#0369A1", c3: "#0B1120",
        art: `<circle cx="155" cy="36" r="14" fill="#FDE68A" opacity="0.85"/>
              <path d="M0 78 L45 42 L95 72 L145 35 L200 76 L200 120 L0 120 Z" fill="#0F172A" opacity="0.55"/>
              <rect x="0" y="76" width="200" height="44" fill="#0284C7" opacity="0.45"/>
              <path d="M55 86 Q80 92 105 86 L98 94 L62 94 Z" fill="#F8FAFC"/>
              <line x1="80" y1="70" x2="80" y2="86" stroke="#F8FAFC" stroke-width="2"/>
              <path d="M18 102 Q60 98 102 102 T185 102" stroke="#BAE6FD" stroke-width="1.6" fill="none" opacity="0.7"/>`
      },
      temple: {
        c1: "#B45309", c2: "#7C2D12", c3: "#1E1B4B",
        art: `<circle cx="100" cy="44" r="24" fill="#FBBF24" opacity="0.28"/>
              <path d="M0 95 L55 58 L145 58 L200 95 L200 120 L0 120 Z" fill="#0F172A" opacity="0.5"/>
              <path d="M72 95 L72 64 L100 36 L128 64 L128 95 Z" fill="#F59E0B"/>
              <path d="M84 95 L84 72 L100 54 L116 72 L116 95 Z" fill="#FEF3C7"/>
              <line x1="100" y1="24" x2="100" y2="36" stroke="#FDE68A" stroke-width="2.2"/>
              <circle cx="100" cy="23" r="3" fill="#FDE68A"/>`
      },
      peaks: {
        c1: "#0284C7", c2: "#1E3A8A", c3: "#0F172A",
        art: `<circle cx="162" cy="30" r="11" fill="#FEF08A" opacity="0.9"/>
              <path d="M0 95 L48 34 L88 76 L132 24 L200 95 L200 120 L0 120 Z" fill="#334155"/>
              <path d="M48 34 L36 50 L48 46 L59 52 Z" fill="#F8FAFC"/>
              <path d="M132 24 L116 45 L131 40 L146 47 Z" fill="#F8FAFC"/>
              <path d="M0 102 Q55 86 115 98 T200 92 L200 120 L0 120 Z" fill="#0F766E" opacity="0.85"/>`
      },
      trek: {
        c1: "#047857", c2: "#065F46", c3: "#0F172A",
        art: `<path d="M0 95 L65 30 L125 82 L170 42 L200 75 L200 120 L0 120 Z" fill="#064E3B"/>
              <path d="M65 30 L53 46 L66 42 L76 48 Z" fill="#ECFDF5"/>
              <path d="M40 120 Q85 98 78 82 T112 60" stroke="#FDE68A" stroke-width="2.5" stroke-dasharray="5 4" fill="none"/>
              <polygon points="28,96 36,74 44,96" fill="#10B981"/><polygon points="154,98 164,72 174,98" fill="#10B981"/>`
      },
      wildlife: {
        c1: "#15803D", c2: "#14532D", c3: "#0F172A",
        art: `<polygon points="32,102 46,56 60,102" fill="#22C55E" opacity="0.75"/>
              <polygon points="56,105 74,46 92,105" fill="#16A34A"/>
              <polygon points="142,104 158,52 174,104" fill="#22C55E" opacity="0.8"/>
              <path d="M96 42 Q112 30 128 40 Q114 42 108 48 Z" fill="#FDE047"/>
              <rect x="0" y="98" width="200" height="22" fill="#052E16"/>`
      },
      cafe: {
        c1: "#9A3412", c2: "#78350F", c3: "#1C1917",
        art: `<rect x="66" y="58" width="56" height="36" rx="10" fill="#FEF3C7"/>
              <path d="M122 65 Q136 65 136 76 Q136 87 122 87" stroke="#FEF3C7" stroke-width="4" fill="none"/>
              <ellipse cx="94" cy="58" rx="28" ry="6" fill="#92400E"/>
              <path d="M84 44 Q80 35 86 28 M96 42 Q92 33 98 26 M108 44 Q104 35 110 28" stroke="#FDE68A" stroke-width="2.2" stroke-linecap="round" fill="none"/>
              <rect x="44" y="96" width="112" height="6" rx="3" fill="#D97706"/>`
      },
      food: {
        c1: "#C2410C", c2: "#991B1B", c3: "#1F2937",
        art: `<ellipse cx="100" cy="84" rx="54" ry="16" fill="#F8FAFC"/>
              <ellipse cx="100" cy="81" rx="44" ry="11" fill="#F59E0B"/>
              <circle cx="84" cy="78" r="8" fill="#FEF3C7"/><circle cx="100" cy="76" r="9" fill="#FEF3C7"/><circle cx="116" cy="78" r="8" fill="#FEF3C7"/>
              <path d="M88 54 Q85 45 90 38 M104 52 Q101 43 106 36" stroke="#FED7AA" stroke-width="2.2" stroke-linecap="round" fill="none"/>`
      },
      walk: {
        c1: "#0F766E", c2: "#115E59", c3: "#1E293B",
        art: `<line x1="48" y1="36" x2="48" y2="104" stroke="#FDE68A" stroke-width="2.5"/>
              <circle cx="48" cy="34" r="6" fill="#FEF08A"/>
              <line x1="152" y1="36" x2="152" y2="104" stroke="#FDE68A" stroke-width="2.5"/>
              <circle cx="152" cy="34" r="6" fill="#FEF08A"/>
              <path d="M15 104 L185 104" stroke="#94A3B8" stroke-width="3"/>
              <path d="M68 88 L86 64 L104 82 L124 58 L142 88 Z" fill="#14B8A6" opacity="0.5"/>`
      },
      heritage: {
        c1: "#4338CA", c2: "#312E81", c3: "#0F172A",
        art: `<rect x="46" y="54" width="108" height="48" rx="4" fill="#E0E7FF"/>
              <polygon points="40,54 100,26 160,54" fill="#6366F1"/>
              <rect x="64" y="66" width="16" height="22" rx="8" fill="#312E81"/>
              <rect x="92" y="66" width="16" height="36" rx="8" fill="#312E81"/>
              <rect x="120" y="66" width="16" height="22" rx="8" fill="#312E81"/>`
      },
      stargazing: {
        c1: "#1E1B4B", c2: "#312E81", c3: "#020617",
        art: `<circle cx="42" cy="28" r="1.8" fill="#FFF"/><circle cx="78" cy="20" r="2.2" fill="#FDE047"/><circle cx="148" cy="26" r="1.8" fill="#FFF"/><circle cx="170" cy="44" r="2" fill="#BAE6FD"/>
              <path d="M126 24 A12 12 0 1 0 138 38 A9 9 0 1 1 126 24 Z" fill="#FEF08A"/>
              <path d="M68 96 L100 66 L132 96 Z" fill="#6366F1"/>
              <path d="M82 66 A18 18 0 0 1 118 66 Z" fill="#E0E7FF"/>
              <line x1="112" y1="54" x2="132" y2="38" stroke="#F8FAFC" stroke-width="3"/>`
      },
      adventure: {
        c1: "#0369A1", c2: "#0F766E", c3: "#0F172A",
        art: `<path d="M58 42 Q100 14 142 42 Q100 34 58 42 Z" fill="#F97316"/>
              <line x1="66" y1="41" x2="96" y2="66" stroke="#E2E8F0" stroke-width="1.4"/>
              <line x1="134" y1="41" x2="104" y2="66" stroke="#E2E8F0" stroke-width="1.4"/>
              <circle cx="100" cy="68" r="4" fill="#F8FAFC"/>
              <path d="M0 102 L65 72 L125 94 L200 68 L200 120 L0 120 Z" fill="#0F172A" opacity="0.65"/>`
      },
      essential: {
        c1: "#334155", c2: "#0F766E", c3: "#0F172A",
        art: `<rect x="74" y="34" width="52" height="52" rx="14" fill="#F8FAFC"/>
              <rect x="95" y="46" width="10" height="28" rx="3" fill="#0F766E"/>
              <rect x="86" y="55" width="28" height="10" rx="3" fill="#0F766E"/>
              <path d="M24 98 L176 98" stroke="#5EEAD4" stroke-width="2" stroke-dasharray="6 4"/>`
      }
    };
    const t = themes[scene] || themes.peaks;
    return `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" class="w-full h-full block">
      <defs>
        <linearGradient id="g_${id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${t.c1}"/>
          <stop offset="55%" stop-color="${t.c2}"/>
          <stop offset="100%" stop-color="${t.c3}"/>
        </linearGradient>
      </defs>
      <rect width="200" height="120" fill="url(#g_${id})"/>
      ${t.art}
    </svg>`;
  }

  const PHOTO_MAP = {
    naini_lake:          { file: "Boating_scene_nainital.jpg", ctx: "Location Photo · Rowboats on Naini Lake" },
    naina_devi:          { file: "Naina_devi_temple_at_Nainital.jpg", ctx: "Location Photo · Maa Naina Devi Temple" },
    mall_road:           { file: "Nainital,_Mall_Road.jpg", ctx: "Location Photo · Mall Road Promenade" },
    snow_view:           { file: "Nainital_Snow_View_Point_2024.jpg", ctx: "Location Photo · Snow View Point" },
    zoo:                 { file: "Red_Panda_in_Nainital_Zoo_India.jpg", ctx: "Location Photo · Red Panda at Nainital Zoo" },
    tiffin_top:          { file: "Tiffin-top_Nainital.jpg", ctx: "Location Photo · Dorothy's Seat, Tiffin Top" },
    naina_peak:          { file: "Naina_peak_Nainital.JPG", ctx: "Location Photo · Naina Peak (Cheena Peak)" },
    eco_caves:           { file: "Nainital_Lake_view_(95280).jpg", ctx: "Representative Hilltop & Lake View" },
    pangot:              { file: "Pangot.jpg", ctx: "Location Photo · Pangot Oak & Pine Hamlet" },
    kainchi_dham:        { file: "Early_morning_Glimpse_of_Kainchi_Dham_Nainital_2023.jpg", ctx: "Location Photo · Shree Kainchi Dham Ashram" },
    bhimtal:             { file: "Bhimtal_lake_-_Uttarakhand.jpg", ctx: "Location Photo · Bhimtal Lake & Island" },
    himalaya_darshan:    { file: "Himalayan_range_as_viewed_from_Himalaya_darshan_point,_Nainital.jpg", ctx: "Location Photo · Himalayan Range from Himalaya Darshan" },
    camels_back:         { file: "Way_to_Jageshwar_Temple_Almora.jpg", ctx: "Representative Kumaon Pine & Cedar Ridge" },
    hanuman_garhi:       { file: "Hanuman_Garh_Nainital.jpg", ctx: "Location Photo · Hanuman Garhi Temple" },
    raj_bhawan:          { file: "Governor_House,_Nainital,_Uttarakhand,_India.jpg", ctx: "Location Photo · Lok Bhavan / Raj Bhawan" },
    st_john:             { file: "St_John_in_the_Wilderness_Church,_Sukhatal,_Mallital,_Nainital,_Uttarakhand,_India.jpg", ctx: "Location Photo · 1846 St. John Church" },
    sattal:              { file: "SatTal.jpg", ctx: "Location Photo · Sattal Forest Lakes" },
    naukuchiatal:        { file: "Naukuchiatal,Uttarakhand.jpg", ctx: "Location Photo · Nine-Cornered Naukuchiatal" },
    sariyatal:           { file: "Good_Morning_Palampur!_(3827915471).jpg", ctx: "Representative Himalayan Valley & Garden" },
    ghorakhal_temple:    { file: "Ghorakhal_temple.jpg", ctx: "Location Photo · Golu Devta Temple, Ghorakhal" },
    mukteshwar:          { file: "Chauli_Ki_Jali,_Mukteshwar.jpg", ctx: "Location Photo · Chauli Ki Jali Cliffs" },
    khurpatal:           { file: "Khurpatal,_Nainital.jpg", ctx: "Location Photo · Emerald Khurpatal Lake" },
    thandi_sadak:        { file: "Naini_Lake,_Nainital,_Uttarakhand,_India.jpg", ctx: "Location Photo · Shaded Naini Lake Shore" },
    tibetan_monastery:   { file: "Front_Sani_Kani_Khar_Zanskar_Jun24_A7CR_00792.jpg", ctx: "Representative Himalayan Buddhist Monastery" },
    boathouse_club:      { file: "Naini_Lake,_Nainital,_Uttarakhand,_India.jpg", ctx: "Location View · Mallital Yacht & Lakefront" },
    anupam:              { file: "Indian_Thali.jpg", ctx: "Representative Kumaoni & North Indian Thali" },
    sonam_momos:         { file: "Veg_Boiled_Momos.JPG", ctx: "Representative Steamed Tibetan Momos" },
    tamang_momos:        { file: "Veg_Boiled_Momos.JPG", ctx: "Representative Steamed Tibetan Momos" },
    tib_eat:             { file: "Thukpa.jpg", ctx: "Representative Tibetan Thukpa (Closed Alert)" },
    thf_lakehouse:       { file: "Latte_art.jpg", ctx: "Representative Specialty Coffee & Bakery" },
    luckies_cafe:        { file: "Latte_art.jpg", ctx: "Representative Morning Coffee & Bakehouse" },
    cafe_chica:          { file: "Latte_art.jpg", ctx: "Representative Heritage Garden Cafe" },
    iheart_cafe:         { file: "Latte_art.jpg", ctx: "Representative Bhimtal Brunch Cafe" },
    cafe_lakeside:       { file: "Latte_art.jpg", ctx: "Representative Lakeside Cafe" },
    simz_cafe:           { file: "Latte_art.jpg", ctx: "Representative Thandi Sadak Cafe" },
    firangi_cafe:        { file: "Latte_art.jpg", ctx: "Representative Highway Cafe Stop" },
    rosies_cafe:         { file: "Latte_art.jpg", ctx: "Representative Mangoli Valley Cafe" },
    cafe_de_mall:        { file: "Latte_art.jpg", ctx: "Representative Mall Road Coffee Stop" },
    eeja_pangot:         { file: "Latte_art.jpg", ctx: "Representative Pangot Village Cafe" },
    sakleys:             { file: "Carrot_cake.jpg", ctx: "Representative 1944 Pastry & Carrot Cake" },
    bakers_hut:          { file: "Carrot_cake.jpg", ctx: "Representative Bakery (Closed Alert)" },
    mamus_sweets:        { file: "Carrot_cake.jpg", ctx: "Representative Kumaoni Sweets & Bakery" },
    chocolate_room:      { file: "Hot_chocolate.jpg", ctx: "Representative Hot Chocolate & Fondue" },
    zoobys:              { file: "Chicken_Biryani.jpg", ctx: "Representative Mughlai & Biryani Dining" },
    machan:              { file: "Chicken_Biryani.jpg", ctx: "Representative Mall Road Multi-Cuisine" },
    embassy_mall:        { file: "Chicken_Biryani.jpg", ctx: "Representative 1964 Mall Road Diner" },
    shiva_restaurant:    { file: "Indian_Thali.jpg", ctx: "Representative Pure-Veg Kumaoni Thali" },
    giannis_mall:        { file: "Indian_Thali.jpg", ctx: "Representative Pure-Veg Family Meal" },
    zen_yum_cha:         { file: "Thukpa.jpg", ctx: "Representative Pan-Asian & Dim Sum" },
    beracah_kitchen:     { file: "Thukpa.jpg", ctx: "Representative Himalayan Thukpa & Momos" },
    lake_hill_naukuchia: { file: "Naukuchiatal,Uttarakhand.jpg", ctx: "Naukuchiatal Lakeside Dining View" },
    aries_observatory:   { file: "3.6_m_Devasthal_Optical_telescope,_India.jpg", ctx: "Representative ARIES Observatory Telescope" },
    paragliding_bhimtal: { file: "Paragliding.2.jpg", ctx: "Representative Tandem Paragliding" },
    tibetan_market:      { file: "Nainital,_Mall_Road.jpg", ctx: "Mallital Bazaar Reference" },
    bara_bazar:          { file: "Nainital,_Mall_Road.jpg", ctx: "Historic Bara Bazar Reference" },
    pahari_store_candles:{ file: "Nainital,_Mall_Road.jpg", ctx: "Mallital Souvenir & Candle Reference" },
    bhowali_market:      { file: "Early_morning_Glimpse_of_Kainchi_Dham_Nainital_2023.jpg", ctx: "Bhowali–Kainchi Corridor View" },
    woodland_waterfall:  { file: "Bhalugad_Waterfall_near_Nainital_Uttarakhand.jpg", ctx: "Location View · Kumaon Forest Waterfall" },
    butterfly_bhimtal:   { file: "Bhimtal_lake_-_Uttarakhand.jpg", ctx: "Bhimtal June Estate Corridor View" },
    lands_end:           { file: "Khurpatal,_Nainital.jpg", ctx: "Khurpatal Valley View from Bara Pathar" },
    lovers_point:        { file: "Khurpatal,_Nainital.jpg", ctx: "Bara Pathar Ridge View" },
    kilbury_sanctuary:   { file: "Pangot.jpg", ctx: "Kilbury–Pangot Forest Reserve View" },
    stay_classic:        { file: "Nainital,_Mall_Road.jpg", ctx: "Mall Road Lakefront Stay Zone" },
    stay_shervani:       { file: "Nainital_Lake_view_(95280).jpg", ctx: "Ayarpatta / Mallital Stay Zone" },
    stay_fern_bhimtal:   { file: "Bhimtal_lake_-_Uttarakhand.jpg", ctx: "Bhimtal Hillside Stay Zone" },
    bd_pandey_hospital:  { file: "Nainital,_Mall_Road.jpg", ctx: "Mallital Town Emergency Reference" },
    kumaun_medical:      { file: "Nainital,_Mall_Road.jpg", ctx: "Mallital Pharmacy Reference" },
    fuel_tallital:       { file: "Boating_scene_nainital.jpg", ctx: "Tallital Entry Fuel Reference" },
    atm_sbi_mallital:    { file: "Nainital,_Mall_Road.jpg", ctx: "Mall Road Bank & ATM Reference" },
    taxi_tallital:       { file: "Boating_scene_nainital.jpg", ctx: "Tallital Cab Hub Reference" },
    dehradun_drive:      { file: "Way_to_Jageshwar_Temple_Almora.jpg", ctx: "Dehradun–Nainital Hill Drive" },
    hotel_base:          { file: "Nainital,_Mall_Road.jpg", ctx: "Mallital Base Check-In" },
    dehradun_return:     { file: "Bhimtal_lake_-_Uttarakhand.jpg", ctx: "Bhimtal–Dehradun Return Route" }
  };

  const photoStatusCache = Object.create(null);
  const photoQueue = [];
  let activePhotoLoads = 0;

  function getWikimediaUrl(placeId) {
    const entry = Object.prototype.hasOwnProperty.call(PHOTO_MAP, placeId)
      ? PHOTO_MAP[placeId]
      : { file: "Nainital,_Mall_Road.jpg" };
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(entry.file)}?width=800`;
  }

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
    document.querySelectorAll("img[data-src]").forEach(queuePhotoHydration);
  }

  function renderArtwork(place, cls = "w-20 h-20 rounded-xl", showContextTag = false, showPhotoCtxBadge = false) {
    const scene = getSceneType(place);
    const entry = Object.prototype.hasOwnProperty.call(PHOTO_MAP, place.id)
      ? PHOTO_MAP[place.id]
      : { file: "Nainital,_Mall_Road.jpg", ctx: "Nainital View" };
    const url = getWikimediaUrl(place.id);
    const topCtxBadge = showPhotoCtxBadge
      ? `<div class="absolute top-2.5 left-2.5 z-10 pointer-events-none">
           <span class="px-2.5 py-1 rounded-full bg-slate-950/75 text-white text-[10px] font-semibold backdrop-blur-sm border border-white/15">${esc(entry.ctx)}</span>
         </div>`
      : "";
    const tag = showContextTag
      ? `<div class="absolute bottom-2 left-2 right-2 z-10 flex items-center justify-between gap-1 pointer-events-none">
           <span class="px-2 py-0.5 rounded-md bg-slate-950/75 text-white text-[10px] font-semibold backdrop-blur-sm truncate">${esc(place.zone)} • ${esc(place.cat)}</span>
           ${place.rating ? `<span class="px-1.5 py-0.5 rounded-md bg-slate-950/75 text-amber-300 font-mono text-[10px] font-bold shrink-0">★ ${esc(place.rating)}</span>` : ""}
         </div>`
      : "";
    return `<div class="relative overflow-hidden shrink-0 ${cls} bg-slate-900 select-none">
      <div class="absolute inset-0">${buildEditorialSvg(scene)}</div>
      <img data-src="${esc(url)}" alt="${esc(place.name)}" referrerpolicy="no-referrer" class="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-300" />
      ${topCtxBadge}${tag}
    </div>`;
  }

  // =========================================================================
  // 4. COMPLETE VERIFIED DATASET (ALL 63 WIKI PLACES + 3 LOGISTICS STOPS)
  // =========================================================================
  const WIKI_PLACES = [
    { id: "naini_lake", name: "Naini Lake Boating", cat: "Nature", zone: "Mallital", rating: 4.7, closedDay: "None", hours: "6:00 AM–6:00 PM (Winter boats ~5:00 PM)", cost: 160, phone: "0135-2559898", address: "Mallital / Tallital Boat Stand, Nainital", status: "Verified", famous: "Activities: Full-round wooden rowboat (₹420–₹500), half-round boat, paddle boats (₹210/hr), golden-hour lake reflection photos.", notes: "Full-round rowboat ₹420–₹500/boat (~₹125–₹160/pp split 4 ways); half-round ₹320; paddle boat ₹210/hr." },
    { id: "naina_devi", name: "Maa Naina Devi Temple", cat: "Temple", zone: "Mallital", rating: 4.8, closedDay: "None", hours: "6:00 AM–10:00 PM daily", cost: 0, phone: "05942-235001", address: "North Shore Naini Lake, Mallital", status: "Verified", famous: "Highlights: Shakti Peeth darshan, evening aarti bells by the lakefront, giant Peepal tree courtyard & Tibetan Market right outside.", notes: "Shakti Peeth rebuilt after 1880 landslide; free entry; wear thick socks on freezing stone courtyard." },
    { id: "mall_road", name: "Mall Road (G.B. Pant Marg)", cat: "Walk", zone: "Mallital", rating: 4.6, closedDay: "None", hours: "24h (Vehicles banned 6:00 PM–9:00 PM)", cost: 0, phone: "", address: "Mallital to Tallital Lakefront", status: "Conflict Flagged", famous: "Activities & Snacks: Evening pedestrian lake walk (6–9 PM), roasted bhutta/chestnuts, hot bun-maska chai, woolen & candle shopping.", notes: "Evening vehicle ban 6–9 PM (May–Oct extended 4–10 PM); shops shut ~9:00–9:30 PM in January." },
    { id: "snow_view", name: "Snow View Point & Aerial Ropeway", cat: "Sightseeing", zone: "Mallital", rating: 4.4, closedDay: "None", hours: "Ropeway 10:00 AM–4:00 PM (Winter)", cost: 300, phone: "05942-235772", address: "Poplar Estate, Mallital", status: "Conflict Flagged", famous: "Activities: 3-min steep Aerial Ropeway cable car ride, Nanda Devi & Trishul peak telescopes, hot Maggi/chai stalls & Tibetan prayer flags.", notes: "Official RT ₹300 Adult / ₹200 Child (some visitors report ₹390 w/ taxes); crisp Nanda Devi views before noon." },
    { id: "zoo", name: "G.B. Pant High Altitude Zoo", cat: "Sightseeing", zone: "Tallital", rating: 4.4, closedDay: "Thu", hours: "10:00 AM–4:30 PM (Closed Thursdays)", cost: 150, phone: "05942-237927", address: "Sher Ka Danda Hill, Tallital", status: "Verified", famous: "Wildlife Highlights: Red Panda, Snow Leopard, Himalayan Black Bear, Siberian Tiger, Steppe Eagle & Lady Amherst's Pheasant.", notes: "CLOSED THURSDAYS! Adult ₹150, Child ₹75; ₹188 combo includes Botanical Garden & Waterfall; shuttle from India Hotel." },
    { id: "tiffin_top", name: "Tiffin Top (Dorothy's Seat)", cat: "Trek", zone: "Ayarpatta", rating: 4.4, closedDay: "None", hours: "8:00 AM–5:30 PM daily", cost: 50, phone: "", address: "Ayarpatta Hill (4 km from Mallital)", status: "Verified", famous: "Activities: 1.5 km scenic oak-deodar trek, stone picnic terrace overlooking Nainital bowl & Himalayas, hot Maggi/tea stalls at ridge.", notes: "₹50 Forest Dept fee; ~1.5 km uphill walk via Sherwood College; skip Bara Pathar mule route." },
    { id: "naina_peak", name: "Naina Peak (Cheena Peak)", cat: "Trek", zone: "Kilbury Rd", rating: 4.6, closedDay: "None", hours: "6:00 AM–5:00 PM (Weather permitting)", cost: 50, phone: "", address: "Highest point (2,615m), 6 km from Mallital", status: "Verified", famous: "Activities: Highest summit trek in Nainital (2,615m), 360° snow-line panorama (Nanda Devi to Api/Nampa), dense rhododendron forest trail.", notes: "~7.8 km RT (5–5.5 hrs moderate); ₹50 forest fee; no shops at summit—carry 1L water & snacks; closes if black ice." },
    { id: "eco_caves", name: "Eco Cave Gardens", cat: "Sightseeing", zone: "Sukhatal", rating: 4.0, closedDay: "None", hours: "9:30 AM–5:30 PM daily", cost: 60, phone: "05942-236186", address: "Kaladhungi Rd, Sukhatal", status: "Verified", famous: "Activities: Crawling/squeezing through 6 animal-named natural rock caves (Tiger, Panther, Bat, Squirrel, Ape, Porcupine) & terraced gardens.", notes: "6 interconnected animal-shaped rock caves + hanging gardens; Adult ₹60, Child ₹25, Camera ₹25." },
    { id: "pangot", name: "Pangot & Kilbury Forest Drive", cat: "Nature", zone: "Pangot", rating: 4.5, closedDay: "None", hours: "Daylight hours (Best 7:00 AM–4:00 PM)", cost: 250, phone: "", address: "15 km via Kilbury Rd, Nainital", status: "Verified", famous: "Activities: Winter snow-play spots, Himalayan birdwatching (Khalij pheasant, woodpeckers, thrushes) & village Pahadi chai/Maggi.", notes: "Prime winter snow & Himalayan birding drive (250+ species); verify Kilbury Rd snow clearance with cab driver." },
    { id: "kainchi_dham", name: "Shree Kainchi Dham Ashram", cat: "Temple", zone: "Bhowali Rd", rating: 4.9, closedDay: "None", hours: "6:30 AM–6:00 PM daily", cost: 0, phone: "05942-220056", address: "NH-109, 17 km from Nainital", status: "Verified", famous: "Highlights: Peaceful morning darshan by the Kosi-tributary stream, Hanuman & Neem Karoli Baba mandir, warm prasad & riverside reflection.", notes: "Founded 1964 by Neem Karoli Baba; reach by 7:00 AM to beat massive highway queues; no photography inside." },
    { id: "bhimtal", name: "Bhimtal Lake & Island Aquarium", cat: "Nature", zone: "Bhimtal", rating: 4.5, closedDay: "None", hours: "9:00 AM–6:00 PM daily", cost: 150, phone: "", address: "22 km from Nainital (1,370m)", status: "Verified", famous: "Activities: Boat ride to the central Lake Island Aquarium, kayaking/zorbing, sunny lakeside walk & 17th-century Bhimeshwar Mahadev temple.", notes: "Larger & warmer than Naini Lake; boating ₹200–₹300/boat; easy parking on Day 4 return loop." },
    { id: "himalaya_darshan", name: "Himalaya Darshan Point", cat: "Sightseeing", zone: "Kilbury Rd", rating: 4.5, closedDay: "None", hours: "6:00 AM–5:30 PM daily", cost: 0, phone: "", address: "Kilbury Rd (4 km above Mallital)", status: "Verified", famous: "Activities: High-powered telescope peak spotting (Nanda Devi, Kamet, Trishul), snow-valley photography & roadside masala chai.", notes: "Drive-up viewpoint with telescopes (₹50 optional) overlooking Nanda Devi & Trishul peaks." },
    { id: "camels_back", name: "Camel's Back / Kilbury Ridge Walk", cat: "Trek", zone: "Kilbury Rd", rating: 4.4, closedDay: "None", hours: "Daylight hours", cost: 0, phone: "", address: "Kilbury Forest Stretch, Nainital", status: "Verified", famous: "Activities: Quiet cedar & oak pine-needle trail walk, misty valley viewpoints & winter birding away from Mall Road crowds.", notes: "Quiet cedar & oak ridge walk near Himalaya Darshan; zero entry fee." },
    { id: "hanuman_garhi", name: "Shree Sankat Mochan Hanuman Garhi", cat: "Temple", zone: "Tallital", rating: 4.7, closedDay: "None", hours: "5:00 AM–8:00 PM daily", cost: 0, phone: "", address: "3.5 km south of Tallital on Haldwani Rd", status: "Verified", famous: "Highlights: Famous winter sunset viewpoint over the Tarai plains, peaceful hilltop Hanuman temple & evening prayer chanting.", notes: "Founded 1952 by Neem Karoli Baba; Nainital's #1 sunset viewpoint overlooking Tarai plains." },
    { id: "raj_bhawan", name: "Lok Bhavan (Raj Bhawan) & Golf Course", cat: "Heritage", zone: "Mallital", rating: 4.6, closedDay: "None", hours: "10:00 AM–4:00 PM (Closed state events)", cost: 100, phone: "05942-235147", address: "Ayarpatta / Mallital, Nainital", status: "Verified", famous: "Highlights: Guided heritage tour of 1899 Victorian/Scottish-Gothic Governor's Mansion, 45-acre manicured lawns & historic 18-hole golf course.", notes: "1899 Scottish-Gothic Governor's House + 18-hole golf course; Adult ₹100 (revised Feb 1, 2026); carry Govt ID." },
    { id: "tib_eat", name: "Tib Eat (FLAGGED PERMANENTLY CLOSED)", cat: "Food", zone: "Mallital", rating: 4.2, closedDay: "Closed", hours: "Permanently Closed (Google Maps)", cost: 250, phone: "", address: "Mall Rd, Mallital", status: "Closed Alert", famous: "Formerly: Tibetan thukpa & momos — NOW PERMANENTLY CLOSED (use THF Lakehouse, Zooby's, or Tamang Momos instead).", notes: "DO NOT ROUTE! Confirmed Permanently Closed—replaced by THF Lakehouse / Zooby's Kitchen / Tamang Momos." },
    { id: "luckies_cafe", name: "Luckies Cafe & Bakery", cat: "Cafe", zone: "Mallital", rating: 4.4, closedDay: "None", hours: "8:30 AM–9:30 PM daily", cost: 350, phone: "+91 99178 88999", address: "Near Ropeway Rd, Mallital", status: "Verified", famous: "Famous Menu: Fresh cinnamon rolls, chocolate walnut muffins, cappuccino/hot chocolate, bun omelette & toasted paninis.", notes: "Opens early 8:30 AM right beside Snow View Ropeway; great coffee, muffins & cinnamon rolls." },
    { id: "anupam", name: "Anupam Restaurant (Bara Bazar)", cat: "Food", zone: "Bara Bazar", rating: 4.3, closedDay: "None", hours: "11:00 AM–10:00 PM daily", cost: 350, phone: "05942-235325", address: "Bara Bazar, Mallital", status: "Verified", famous: "Famous Menu: Authentic Kumaoni Pahadi Thali, Bhatt ki Churkani (black soybean curry), Aloo ke Gutke, Rajma Chawal & Butter Chicken.", notes: "Local favorite for Kumaoni Pahadi thali, bhatt ki churkani & butter chicken." },
    { id: "zen_yum_cha", name: "Zen Yum Cha (Bhimtal)", cat: "Food", zone: "Bhimtal", rating: 4.5, closedDay: "None", hours: "12:00 PM–9:30 PM daily", cost: 550, phone: "+91 74550 85588", address: "Mehragaon, Bhimtal Rd", status: "Conflict Flagged", famous: "Famous Menu: Handcrafted crystal dim sum, spicy chicken/veg ramen bowls, bao buns, Thai green curry & jasmine tea.", notes: "Great dim sum & ramen, but opens 12:00 PM—too late if exiting Bhimtal by 12 PM for Dehradun." },
    { id: "iheart_cafe", name: "iHeart Cafe Himalayas (Bhimtal)", cat: "Cafe", zone: "Bhimtal", rating: 4.6, closedDay: "Wed", hours: "Thu–Tue 7:00 AM–8:00 PM (Closed Wednesdays)", cost: 600, phone: "+91 87624 36640", address: "Mehragaon, Bhimtal", status: "Verified", famous: "Famous Menu: Fluffy blueberry/banana buttermilk pancakes, wood-fired thin-crust pizzas, Himalayan pour-over coffee, shakshuka & brownies.", notes: "CLOSED WEDNESDAYS! Safe & open from 7:00 AM on Thu Jan 7; famous pancakes, woodfired pizza & coffee." },
    { id: "naukuchiatal", name: "Naukuchiatal (Nine-Cornered Lake)", cat: "Nature", zone: "Naukuchiatal", rating: 4.5, closedDay: "None", hours: "8:00 AM–6:00 PM daily", cost: 150, phone: "", address: "26 km from Nainital (4 km past Bhimtal)", status: "Verified", famous: "Activities: Quiet kayaking & shikara/rowboating across 9 scenic lake corners, lotus-spot shoreline walk & paragliding landing views.", notes: "Deepest lake in region (175 ft); quiet kayaking & rowing; optional Day 4 swap for Bhimtal." },
    { id: "sattal", name: "Sattal (Seven Interconnected Lakes)", cat: "Nature", zone: "Sattal", rating: 4.6, closedDay: "None", hours: "9:00 AM–5:00 PM daily", cost: 200, phone: "", address: "23 km from Nainital via Mehragaon", status: "Verified", famous: "Activities: Kayaking & rowing across forest-ringed freshwater lakes (Garud Tal, Panna Tal, Ram Tal), birding & riverside Maggi stalls.", notes: "Pristine forest-ringed freshwater lakes; great birding & kayaking; exit narrow forest road before dark." },
    { id: "sariyatal", name: "Sariyatal & Himalayan Botanical Garden", cat: "Nature", zone: "Kaladhungi Rd", rating: 4.3, closedDay: "Thu", hours: "10:00 AM–4:30 PM (Closed Thursdays)", cost: 50, phone: "05942-237927", address: "5 km down Kaladhungi Rd", status: "Verified", famous: "Activities: Himalayan Botanical Garden geodesic dome, fernery & orchidarium, butterfly conservatory & serene artificial lake walk.", notes: "CLOSED THURSDAYS! Safe on Wed Snow Backup; ₹50 entry; butterfly park, orchidarium & geodesic dome." },
    { id: "st_john", name: "St. John in the Wilderness Church", cat: "Heritage", zone: "Sukhatal", rating: 4.6, closedDay: "None", hours: "7:00 AM–6:00 PM daily", cost: 0, phone: "", address: "Sherwani / Sukhatal, Mallital", status: "Verified", famous: "Highlights: 1846 Neo-Gothic stone church, Belgian stained-glass windows, 1880 landslide memorial brass plaque & quiet deodar woods.", notes: "1846 Neo-Gothic stone church inside tall deodar forest; free entry; peaceful 30-min stop." },
    { id: "sonam_momos", name: "Sonam Fast Food (Tibetan Market)", cat: "Food", zone: "Mallital", rating: 3.9, closedDay: "None", hours: "11:00 AM–8:00 PM daily", cost: 150, phone: "", address: "Tibetan Market, Mallital", status: "Verified", famous: "Famous Menu: Steaming mutton momos, veg cabbage-paneer momos, housemade hand-pulled chowmein & fiery red chilli chutney.", notes: "Iconic cash-only window stall for mutton/veg momos & housemade noodles; long queues in evening." },
    { id: "tamang_momos", name: "Tamang Momos Fast Food", cat: "Food", zone: "Mallital", rating: 4.3, closedDay: "None", hours: "12:00 PM–8:30 PM (Call ahead)", cost: 160, phone: "+91 80065 92254", address: "Behind Tibetan Market / Thandi Sadak", status: "Verify by Phone", famous: "Famous Menu: Juicy steamed mutton momos, crispy fried veg/chicken momos, hot clear soup & signature garlic-chilli dip.", notes: "Locals' #1 pick for juicy steamed mutton momos & spicy chutney; call +91 80065 92254 to confirm winter hours." },
    { id: "sakleys", name: "The Sakley's Restaurant & Pastry Shop", cat: "Cafe", zone: "Mallital", rating: 4.2, closedDay: "None", hours: "10:00 AM–10:00 PM daily", cost: 450, phone: "+91 98999 96737", address: "Poplar Estate, Mallital", status: "Verified", famous: "Famous Menu: Est. 1944 classic carrot cake, pineapple cream square, chicken stroganoff, wood-fired pizza & thick hot chocolate.", notes: "Est. 1944 Swiss-confectionery vibe; famous carrot cake, pineapple square & hot chocolate." },
    { id: "thf_lakehouse", name: "The Hazelnut Factory (THF Lakehouse)", cat: "Cafe", zone: "Mallital", rating: 4.7, closedDay: "None", hours: "8:30 AM–11:30 PM daily", cost: 450, phone: "+91 63905 00600", address: "Bank House, Mall Rd, Mallital", status: "Verified", famous: "Famous Menu: Artisanal hazelnut cappuccino, Turkish pistachio baklava, Nutella croissants, Neapolitan pizzas, risotto & warm millet bowls.", notes: "Warm lake-facing indoor seating open late; specialty coffee, baklava, croissants, pizza & bowls." },
    { id: "cafe_chica", name: "Cafe Chica (Abbotsford Heritage)", cat: "Cafe", zone: "Prasada Bhawan", rating: 4.5, closedDay: "None", hours: "11:00 AM–3:00 PM (Mon–Fri) / 3:30 PM (Wknd)", cost: 600, phone: "05942-236188", address: "Prasada Bhawan, Oak Park, Mallital", status: "Verified", famous: "Famous Menu: Grilled lamb/chicken steaks, pesto gnocchi, mushroom quiche, seasonal garden salads, apple pie & ginger honey tea.", notes: "1876 colonial bungalow garden; strict 3:00 PM weekday lunch cutoff; call 05942-236188 to book." },
    { id: "zoobys", name: "Zooby's Kitchen", cat: "Food", zone: "Mallital", rating: 4.4, closedDay: "None", hours: "12:00 PM–11:00 PM daily", cost: 450, phone: "+91 89586 07050", address: "Mall Rd, Mallital", status: "Verified", famous: "Famous Menu: Hyderabadi chicken/mutton biryani, double-egg chicken kathi rolls, butter chicken, mutton rogan josh & tandoori platters.", notes: "Crowd-favorite Mughlai, chicken rolls, biryani & North Indian mains; reliable indoor winter dinner." },
    { id: "machan", name: "Machan Restaurant", cat: "Food", zone: "Mallital", rating: 4.1, closedDay: "None", hours: "10:00 AM–10:00 PM daily", cost: 425, phone: "05942-237672", address: "Mall Rd, Mallital", status: "Verified", famous: "Famous Menu: Tandoori chicken tikka, dal makhani with garlic naan, chilli chicken dry, hakka noodles & lake-view sizzlers.", notes: "Lake-view first-floor dining room; good tandoori & Chinese; also has a Bhimtal branch." },
    { id: "chocolate_room", name: "The Chocolate Room (Mall Rd)", cat: "Cafe", zone: "Mallital", rating: 4.2, closedDay: "None", hours: "10:00 AM–10:00 PM daily", cost: 400, phone: "", address: "Mall Rd, Mallital", status: "Verified", famous: "Famous Menu: Italian thick hot chocolate, Belgian chocolate fondue platter for 4, brownie sundaes, Nutella waffles & choco-shakes.", notes: "Cozy dark-interior chocolate bar; hot chocolate, fondue for 4 & waffles on freezing nights." },
    { id: "bakers_hut", name: "Baker's Hut (FLAGGED PERMANENTLY CLOSED)", cat: "Cafe", zone: "Mallital", rating: 3.9, closedDay: "Closed", hours: "Permanently Closed (Wanderlog)", cost: 300, phone: "", address: "The Pavilion, High Court Rd", status: "Closed Alert", famous: "Formerly: Hillside bakery — NOW PERMANENTLY CLOSED (visit THF Lakehouse, Sakley's, or Luckies instead).", notes: "DO NOT WALK UPHILL! Standalone cafe confirmed Permanently Closed." },
    { id: "simz_cafe", name: "Simz Cafe (Thandi Sadak)", cat: "Cafe", zone: "Tallital", rating: 4.4, closedDay: "None", hours: "9:30 AM–9:00 PM daily", cost: 250, phone: "+91 86506 99000", address: "156 Anand Complex, Thandi Rd, Tallital", status: "Verified", famous: "Famous Menu: Homemade walnut/apple pie, masala Maggi, grilled cheese sandwiches, freshly brewed adrak chai & filter coffee.", notes: "Tiny 4-table lake-facing wooden cafe with books & walnut pastry; call ahead for 4 cousins." },
    { id: "cafe_lakeside", name: "Café LakeSide", cat: "Cafe", zone: "Mallital", rating: 4.5, closedDay: "None", hours: "9:00 AM–10:30 PM daily", cost: 450, phone: "", address: "Mall Rd Waterfront, Mallital", status: "Verified", famous: "Famous Menu: Lake-terrace wood-fired thin-crust pizza, creamy Alfredo/arrabbiata pasta, Oreo/KitKat shakes & cheesy garlic bread.", notes: "Prime lakefront terrace seating (10–20 min wait); thin-crust pizzas, pasta & shakes." },
    { id: "firangi_cafe", name: "The Firangi Cafe (Do Gaon)", cat: "Cafe", zone: "Highway", rating: 4.4, closedDay: "None", hours: "7:00 AM–11:00 PM daily", cost: 350, phone: "+91 84459 14662", address: "Do Gaon, Haldwani–Nainital Rd", status: "Verified", famous: "Famous Menu: Highway bun-maska & kullad chai, aloo/paneer parathas, peri-peri fries, cold coffee & valley-view breakfast platters.", notes: "Spacious valley-view highway stop on Day 1 ascent or Day 4 return." },
    { id: "rosies_cafe", name: "Rosie's Cafe (Mangoli)", cat: "Cafe", zone: "Kaladhungi Rd", rating: 4.6, closedDay: "None", hours: "9:00 AM–9:00 PM daily", cost: 400, phone: "05942-297199", address: "Mangoli, Kaladhungi–Nainital Rd", status: "Verified", famous: "Famous Menu: Hand-tossed Neapolitan margherita/pepperoni pizza, hot chocolate, freshly baked scones & mushroom toast.", notes: "Cozy hillside cafe ~12 km below town on Kaladhungi approach; Neapolitan pizza & hot chocolate." },
    { id: "thandi_sadak", name: "Thandi Sadak Lakeside Walk", cat: "Walk", zone: "Tallital", rating: 4.7, closedDay: "None", hours: "24h Pedestrian Only", cost: 0, phone: "", address: "Ayarpatta–Tallital Lake Shore", status: "Verified", famous: "Activities: Vehicle-free pine-shaded lakeside walk across from Mall Road, Pashan Devi lakeside cave temple & quiet sunset benches.", notes: "Vehicle-free shaded pine walkway past Pashan Devi Mandir; wear gloves in winter afternoon shade." },
    { id: "tibetan_market", name: "Tibetan (Bhotia) Market", cat: "Market", zone: "Mallital", rating: 4.2, closedDay: "None", hours: "9:00 AM–9:00 PM daily", cost: 250, phone: "", address: "Beside Naina Devi Temple, Mallital", status: "Verified", famous: "Shopping & Street Food: Woollen shawls, winter puffer jackets, Tibetan prayer flags, handmade scarves, hot momos & thukpa stalls.", notes: "Winter jackets, woolens, shawls, Tibetan prayer flags & street momos; bargain politely." },
    { id: "bara_bazar", name: "Bara Bazar (Old Nainital Market)", cat: "Market", zone: "Mallital", rating: 4.3, closedDay: "Sun", hours: "10:00 AM–8:00 PM (Closed Sundays)", cost: 250, phone: "", address: "Mallital, Nainital", status: "Verified", famous: "Famous Buys & Food: Handmade decorative Nainital wax candles, Kumaoni Bal Mithai & Singori sweets, pahadi spices & local dhabas.", notes: "Oldest shopping lane; buy handmade Nainital candles & fresh Bal Mithai; safe on Mon–Thu." },
    { id: "giannis_mall", name: "Gianni's Pure Veg", cat: "Food", zone: "Mallital", rating: 4.3, closedDay: "None", hours: "9:00 AM–4:30 PM & 6:30 PM–10:00 PM", cost: 325, phone: "+91 94120 85857", address: "Mall Rd, Mallital", status: "Verified", famous: "Famous Menu: 100% pure-veg North Indian thali, paneer butter masala, kadai paneer, South Indian dosas & Jain (no onion/garlic) meals.", notes: "100% pure-veg; Jain/no-onion-garlic available; note 4:30–6:30 PM afternoon break." },
    { id: "embassy_mall", name: "Embassy Restaurant", cat: "Food", zone: "Mallital", rating: 3.9, closedDay: "None", hours: "9:00 AM–11:00 PM daily", cost: 375, phone: "05942-235597", address: "Mall Rd, Mallital", status: "Verified", famous: "Famous Menu: Est. 1964 classic masala dosa, butter chicken, veg/chicken sizzlers, hot tomato soup & late-night Indian/Chinese combos.", notes: "Est. 1964 casual multi-cuisine diner; reliable late-night backup open till 11 PM." },
    { id: "lake_hill_naukuchia", name: "The Lake Hill Restaurant Cafe", cat: "Food", zone: "Naukuchiatal", rating: 4.4, closedDay: "None", hours: "10:00 AM–10:00 PM daily", cost: 525, phone: "+91 97199 17144", address: "Siloti Pant, Naukuchiatal", status: "Verified", famous: "Famous Menu: Farm-fresh wood-fired pizzas, club sandwiches, honey-chilli potato, North Indian curries & lakeside masala tea.", notes: "Lakeside cafe with parking near Naukuchiatal boat stand; pizza, sandwiches & Indian mains." },
    { id: "beracah_kitchen", name: "BERACAH KITCHEN (Bhimtal)", cat: "Food", zone: "Bhimtal", rating: 4.7, closedDay: "Sun", hours: "11:00 AM–8:00 PM (Closed Sundays)", cost: 300, phone: "+91 95687 98098", address: "Gorakhpur Chauraha, Bhimtal", status: "Verified", famous: "Famous Menu: Juicy steamed chicken/veg momos, Tibetan thukpa noodle soup, crispy double-egg rolls & chilli garlic chowmein.", notes: "4.7★ owner-run kitchen; standout chicken momos, egg rolls & thukpa; great Day 4 budget lunch." },
    { id: "lands_end", name: "Land's End Cliff Overlook", cat: "Sightseeing", zone: "Ayarpatta", rating: 4.3, closedDay: "None", hours: "6:00 AM–5:15 PM daily", cost: 0, phone: "", address: "1 km walk uphill from Bara Pathar", status: "Verified", famous: "Activities: Dramatic sheer 2,118m cliff edge photos overlooking emerald Khurpatal Lake, terraced farms & pine-ridge sunset.", notes: "Sheer 2,118m cliff overlooking Khurpatal Lake & terraced valleys; free entry." },
    { id: "ghorakhal_temple", name: "Golu Devta Temple (Bell Temple)", cat: "Temple", zone: "Bhowali Rd", rating: 4.8, closedDay: "None", hours: "7:00 AM–9:00 PM daily", cost: 0, phone: "+91 81267 26834", address: "Ghorakhal (4 km from Bhowali)", status: "Verified", famous: "Highlights: Kumaoni God of Justice shrine—write wish petitions on stamp paper & tie brass bells alongside thousands hanging overhead.", notes: "Kumaoni God of Justice temple draped in thousands of brass bells; 15 min off Day 4 route." },
    { id: "butterfly_bhimtal", name: "Butterfly Research Centre", cat: "Sightseeing", zone: "Bhimtal", rating: 4.6, closedDay: "Sun", hours: "10:00 AM–5:00 PM (Call ahead)", cost: 150, phone: "+91 89388 96403", address: "June Estate, Bhimtal", status: "Verified", famous: "Highlights: Private heritage Smetacek museum housing 3,500+ Himalayan butterflies & giant moths, guided nature stories & garden.", notes: "3,500+ preserved Himalayan butterfly & moth specimens in Smetacek bungalow; call before visiting." },
    { id: "mukteshwar", name: "Mukteshwar & Chauli Ki Jali (Day Swap)", cat: "Sightseeing", zone: "Mukteshwar", rating: 4.6, closedDay: "None", hours: "Sunrise–Sunset (50 km / 2h each way)", cost: 0, phone: "", address: "Mukteshwar Dham, 50 km from Nainital", status: "Verified", famous: "Activities: Chauli Ki Jali overhanging cliff walk, rock-climbing/rappelling, 350-year-old Mukteshwar Mahadev Temple & orchard jam tasting.", notes: "Overhanging 2,286m cliff overlook; full-day swap only if skies are clear; avoid if icy/foggy." },
    { id: "tibetan_monastery", name: "Nyingmapa Buddhist Monastery", cat: "Temple", zone: "Mallital", rating: 4.4, closedDay: "None", hours: "7:00 AM–6:30 PM daily", cost: 0, phone: "05942-238718", address: "Sukh Niwas, Mallital", status: "Verified", famous: "Highlights: Spinning brass Tibetan prayer wheels, vibrant thangka murals, butter lamps & quiet meditation hall steps from Mall Road.", notes: "Hidden peaceful Tibetan monastery with prayer wheels steps away from Mall Road." },
    { id: "lovers_point", name: "Lover's Point & Suicide Point", cat: "Sightseeing", zone: "Ayarpatta", rating: 4.0, closedDay: "None", hours: "6:00 AM–5:00 PM daily", cost: 0, phone: "", address: "Bara Pathar, Nainital", status: "Verified", famous: "Activities: Quick rocky gorge photo stop on the Bara Pathar cab loop overlooking deep valleys & horse-trail ridges.", notes: "Quick 15-min roadside valley photo stop on Day 2 Eco Cave / Himalaya Darshan cab loop." },
    { id: "woodland_waterfall", name: "Woodland Waterfall", cat: "Nature", zone: "Kaladhungi Rd", rating: 4.0, closedDay: "None", hours: "10:00 AM–4:30 PM (Last entry 4 PM)", cost: 50, phone: "05942-237927", address: "SH-41, 1 km past Sariyatal", status: "Verified", famous: "Activities: Short forest stone-step trail to cascading winter waterfall, suspension footbridge photos & hot roadside corn/tea.", notes: "₹50 entry (included in ₹188 Zoo+Botanical+Waterfall combo); pair with Sariyatal on Day 3 Snow Backup." },
    { id: "bd_pandey_hospital", name: "B.D. Pandey District Hospital (24h)", cat: "Essential", zone: "Mallital", rating: 3.5, closedDay: "None", hours: "Open 24 Hours", cost: 0, phone: "05942-235012", address: "Pichari Bazar, Mallital", status: "Verified", famous: "Services: 24/7 emergency casualty ward, doctor on duty & national ambulance dispatch (dial 108).", notes: "Primary 24/7 govt emergency hospital in town; national ambulance 108 / police 112." },
    { id: "kumaun_medical", name: "Kumaun Medical Store (Mallital)", cat: "Essential", zone: "Mallital", rating: 4.9, closedDay: "None", hours: "9:00 AM–10:30 PM daily", cost: 0, phone: "+91 79069 74617", address: "Near Indian Bank, Mallital", status: "Verified", famous: "Essentials: Motion-sickness tablets (Avomine), cold/fever meds, thermal heat patches, lip balm & first-aid supplies.", notes: "Top-rated Mallital chemist for cold/flu meds, Avomine & bandages before 10 PM." },
    { id: "fuel_tallital", name: "IndianOil Tallital & HPCL Bhowali", cat: "Essential", zone: "Tallital", rating: 4.0, closedDay: "None", hours: "Tallital 6 AM–10 PM | Bhowali 5 AM–11 PM", cost: 0, phone: "+91 87556 45587", address: "Thandi Sarak, Tallital / Almora Rd, Bhowali", status: "Verified", famous: "Services: Petrol/diesel top-up & tire pressure check before climbing Kilbury Rd or leaving for Dehradun.", notes: "Refuel evening prior or at 5 AM-open HPCL Bhowali on Day 4 Kainchi Dham exit." },
    { id: "atm_sbi_mallital", name: "SBI & Nainital Bank ATMs (Mall Rd)", cat: "Essential", zone: "Mallital", rating: 4.4, closedDay: "None", hours: "ATMs 24h | Bank 10 AM–4 PM", cost: 0, phone: "05942-235087", address: "Hanning The Mall, Mallital", status: "Verified", famous: "Tip: Keep ₹100/₹500 cash notes handy for rowboats, Ropeway tickets, forest gates & Tibetan Market momo stalls.", notes: "Withdraw ₹2,000/pp small cash notes for rowboats, Ropeway, forest gates & momo stalls." },
    { id: "taxi_tallital", name: "Tallital Taxi Stand & Cab Union (24h)", cat: "Essential", zone: "Tallital", rating: 4.9, closedDay: "None", hours: "Open 24 Hours", cost: 0, phone: "+91 70881 56706", address: "Near Bus Stand, Tallital", status: "Verified", famous: "Services: Fixed-rate local sightseeing loops (₹1,800–₹2,500), Bhimtal-Sattal Lake Tour (₹3,000–₹3,800) & snow-chain SUVs.", notes: "Day 2 local loop ₹1,800–₹2,500; Lake Tour ₹3,000–₹3,800; Dehradun SUV ₹9,000–₹11,000." },
    { id: "stay_classic", name: "Stay Zone: Flat Mall Rd (Classic The Mall)", cat: "Stay", zone: "Mallital", rating: 4.1, closedDay: "None", hours: "24h Front Desk (Check-in 2 PM)", cost: 0, phone: "05942-235173", address: "Lakefront Mall Rd, Nainital", status: "Verified", famous: "Stay Perks: Zero steep walking climb, steps from Naini Lake, THF & Zooby's; confirm room heater & parking pass.", notes: "Zero uphill climb; inspect window seals & test room heater immediately on check-in." },
    { id: "stay_shervani", name: "Stay Zone: Mallital Hills (Shervani / Naini Retreat)", cat: "Stay", zone: "Ayarpatta", rating: 4.3, closedDay: "None", hours: "24h Front Desk (Check-in 2 PM)", cost: 0, phone: "+91 95550 88000", address: "Ayarpatta Slopes, Mallital", status: "Verified", famous: "Stay Perks: Quiet colonial-style hilltop gardens, fireplace/bonfire evenings & private parking above Mall Road.", notes: "Walkable to Naina Devi & Tibetan Market; confirm private parking & 6 PM Mall Rd gate access." },
    { id: "stay_fern_bhimtal", name: "Stay Zone: Bhimtal Belt (The Fern Hillside)", cat: "Stay", zone: "Bhimtal", rating: 4.3, closedDay: "None", hours: "24h Front Desk (Check-in 2 PM)", cost: 0, phone: "+91 94103 47008", address: "June Estate, Bhimtal", status: "Verified", famous: "Stay Perks: Slightly warmer winter microclimate, spacious rooms, easy SUV parking & zero Mall Road vehicle bans.", notes: "Warmer & easier parking; smart backup if snow blocks high-altitude Nainital roads." },
    { id: "paragliding_bhimtal", name: "Bhimtal / Naukuchiatal Tandem Paragliding", cat: "Experience", zone: "Naukuchiatal", rating: 4.7, closedDay: "None", hours: "9:00 AM–6:00 PM (Wind permitting)", cost: 2000, phone: "+91 97191 52717", address: "Jungaliya Gaon Rd, Bhimtal", status: "Verified", famous: "Activities: Certified pilot tandem flight gliding over Naukuchiatal & Bhimtal lakes (Medium Fly 4–10 min, GoPro option extra).", notes: "Medium Fly (4–10 min) from ₹2,000/pp; closed-toe sports shoes & helmet mandatory." },
    { id: "aries_observatory", name: "ARIES Observatory Stargazing (Manora Peak)", cat: "Experience", zone: "Manora Peak", rating: 4.7, closedDay: "None", hours: "Night Stargazing 6:00–7:30 PM (Entry closes 6:45 PM)", cost: 0, phone: "05942-270700", address: "Manora Peak, 9 km from Bus Stand", status: "Book by Dec 27", famous: "Activities: 100% FREE guided live viewing of Jupiter, Saturn, craters of the Moon & nebulae through a 14-inch telescope.", notes: "100% FREE 14-inch telescope public stargazing! MUST apply online at aries.res.in ≥1 week ahead (by Dec 27)." },
    { id: "boathouse_club", name: "Boat House Club (Est. 1890)", cat: "Heritage", zone: "Mallital", rating: 4.3, closedDay: "None", hours: "10:00 AM–9:30 PM daily", cost: 300, phone: "05942-236378", address: "G.B. Pant Marg, Mallital", status: "Verified", famous: "Highlights & Menu: Est. 1890 lakeside wooden verandah, colonial billiard room, yachting view, hot tomato soup & club sandwiches.", notes: "1890 lakeside yacht club; non-members pay ~₹300 guest entry for lake-deck dining; call ahead." },
    { id: "khurpatal", name: "Khurpatal Lake Viewpoint", cat: "Nature", zone: "Kaladhungi Rd", rating: 4.3, closedDay: "None", hours: "24h Roadside Overlook", cost: 0, phone: "", address: "10 km down Kaladhungi Rd", status: "Verified", famous: "Activities: Panoramic roadside photo stop of the deep emerald lake surrounded by stepped green farm terraces.", notes: "Emerald trowel-shaped lake framed by stepped vegetable farms; pair with Sariyatal." },
    { id: "bhowali_market", name: "Bhowali Fruit & Preserves Market", cat: "Market", zone: "Bhowali Rd", rating: 4.1, closedDay: "None", hours: "8:00 AM–8:00 PM daily", cost: 200, phone: "", address: "NH-109, Bhowali (11 km from Nainital)", status: "Verified", famous: "Famous Buys: Buransh (rhododendron) floral squash, homemade apricot/plum jams, mountain forest honey, kafal & walnuts.", notes: "In January buy Buransh (rhododendron) squash, apricot jam, honey & walnuts on Day 4 pass." },
    { id: "eeja_pangot", name: "Eeja Cafe (Pangot Market)", cat: "Cafe", zone: "Pangot", rating: 4.6, closedDay: "None", hours: "8:00 AM–9:00 PM daily", cost: 200, phone: "+91 76182 32400", address: "Main Market, Pangot", status: "Verified", famous: "Famous Menu: Piping hot Pahadi rajma-chawal, steamed momos, masala Maggi, bun omelette & fresh ginger-lemon-honey tea.", notes: "#1-rated sibling-run Pangot cafe; hot Pahadi meals, momos & ginger tea; call to check road snow." },
    { id: "kilbury_sanctuary", name: "Kilbury & Pangot Bird Sanctuary", cat: "Trek", zone: "Kilbury Rd", rating: 4.2, closedDay: "None", hours: "6:00 AM–5:00 PM daily", cost: 50, phone: "", address: "11 km along Kilbury Forest Rd", status: "Verified", famous: "Activities: Forest trail walk through 2,528m oak-rhododendron canopy spotting Himalayan magpies, jays & snow-dusted ridges.", notes: "2,528m oak-rhododendron reserve; winter Himalayan migrants; ₹50/pp forest checkpoint fee." },
    { id: "cafe_de_mall", name: "Cafe de Mall", cat: "Cafe", zone: "Mallital", rating: 3.6, closedDay: "None", hours: "9:00 AM–11:00 PM daily", cost: 200, phone: "05942-235527", address: "Mall Rd, Mallital", status: "Verified", famous: "Famous Menu: Budget lakeside espresso, cold coffee, veg sandwiches, fries & quick Maggi snacks.", notes: "Budget lakeside coffee/snack spot (~₹400 for 2); mixed reviews—prefer THF or Cafe LakeSide." },
    { id: "pahari_store_candles", name: "The Pahari Store & Budhlakoti Candles", cat: "Market", zone: "Mallital", rating: 4.9, closedDay: "None", hours: "10:00 AM–8:30 PM daily", cost: 300, phone: "+91 94113 90036", address: "Capitol Cinema Bldg, The Flats, Mallital", status: "Verified", famous: "Famous Buys: Artisan pine-scented & fruit-shaped Nainital wax candles, Kumaoni hemp bags, organic rhododendron tea & woolens.", notes: "4.9★ Himalayan gift & artisan wax candle store; Budhlakoti Candles on High Ct Rd for wholesale wax." },
    { id: "mamus_sweets", name: "Mamu's Naini Sweet House", cat: "Food", zone: "Bara Bazar", rating: 4.2, closedDay: "None", hours: "9:00 AM–10:00 PM daily", cost: 200, phone: "+91 91492 30257", address: "189 Bara Bazar, Mallital", status: "Verified", famous: "Famous Menu: Roasted khoya Bal Mithai (coated in white sugar balls), leaf-wrapped Singori, Chocolate Barfi & hot jalebi.", notes: "Fresh Kumaoni Bal Mithai, Singori & Chocolate Barfi boxes to pack for Dehradun return." },
    { id: "shiva_restaurant", name: "Shiva Restaurant (Estd. 1978, Pure Veg)", cat: "Food", zone: "Bara Bazar", rating: 4.1, closedDay: "None", hours: "9:00 AM–11:00 PM daily", cost: 400, phone: "", address: "35 Bara Bazar Rd, Mallital", status: "Verified", famous: "Famous Menu: Est. 1978 pure-veg Kumaoni Thali, kadai paneer, dal tadka, fresh tandoori rotis & stuffed parathas.", notes: "Est. 1978 pure-veg institution open continuously 9 AM–11 PM; hearty veg Kumaoni Thali." }
  ];

  const LOGISTICS_STOPS = [
    { id: "dehradun_drive", name: "Dehradun to Nainital Cab Drive", cat: "Essential", zone: "Highway", rating: null, closedDay: "None", hours: "06:30 AM–02:00 PM (~7.5 hrs via Haridwar–Kashipur–Kaladhungi/Haldwani)", cost: 0, phone: "+91 70881 56706", address: "Dehradun → Nainital (~295 km)", status: "Verified", famous: "Route Stops: Breakfast halt near Kashipur/Kaladhungi or The Firangi Cafe (Do Gaon) before the final hill climb.", notes: "Leave 6:30 AM sharp to beat Haldwani traffic & Mall Rd 6 PM entry ban; confirm ₹300 outside-car entry fee." },
    { id: "hotel_base", name: "Hotel Check-In & Heater Check", cat: "Stay", zone: "Mallital", rating: null, closedDay: "None", hours: "02:00 PM Check-In", cost: 0, phone: "+91 95550 88000", address: "Mallital / Ayarpatta Base Hotel", status: "Verified", famous: "Checklist: Test electric room heater, confirm 24h/morning hot-water geyser timing, Wi-Fi & parking slot before 6 PM.", notes: "Confirm room heater, morning geyser timing & breakfast inclusion; park vehicle before 6:00 PM." },
    { id: "dehradun_return", name: "Drive Back to Dehradun", cat: "Essential", zone: "Highway", rating: null, closedDay: "None", hours: "12:00 PM–07:30 PM (~7.5 hrs)", cost: 0, phone: "+91 70881 56706", address: "Bhimtal → Haldwani → Haridwar → Dehradun", status: "Verified", famous: "Departure Rule: Exit Bhimtal by 12:00 PM sharp with Bal Mithai & Buransh squash packed to beat highway fog.", notes: "Depart Bhimtal by 12:00 PM sharp (7–8 hr drive) to reach Dehradun before dense winter highway fog." }
  ];

  const PLACE_MAP = Object.create(null);
  [...WIKI_PLACES, ...LOGISTICS_STOPS].forEach((p) => { PLACE_MAP[p.id] = p; });

  function getCityStorageKey(cityId) {
    return cityId === "nainital" ? STORAGE_KEY : `trip_planner_city_${cityId}`;
  }

  function loadPortalMeta() {
    const def = {
      activeCityId: "nainital",
      cities: [{ ...BUILTIN_CITY_NAINITAL }],
      brandPreset: "alpine",
      portalTitle: "Trip Planner",
      accessPin: "",
      sheetUrl: isValidAppsScriptUrl(DEFAULT_SHEET_WEBAPP_URL) ? DEFAULT_SHEET_WEBAPP_URL : ""
    };
    try {
      const raw = localStorage.getItem(META_STORAGE_KEY);
      if (!raw || raw.length > 60000) return def;
      const p = safeJsonParse(raw);
      if (!isPlainObject(p)) return def;
      const cities = [];
      if (Array.isArray(p.cities)) {
        for (const c of p.cities.slice(0, 20)) {
          if (!isPlainObject(c)) continue;
          const cid = cleanStr(c.id, 32, "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
          const name = cleanStr(c.name, 36, "");
          if (!cid || !name) continue;
          cities.push({
            id: cid,
            name,
            module: cleanStr(c.module, 36, name) || name,
            dates: cleanStr(c.dates, 28, "Flexible") || "Flexible",
            subtitle: cleanStr(c.subtitle, 48, "4 Cousins") || "4 Cousins"
          });
        }
      }
      if (!cities.some((c) => c.id === "nainital")) cities.unshift({ ...BUILTIN_CITY_NAINITAL });
      const activeId = cleanStr(p.activeCityId, 32, "nainital").toLowerCase();
      return {
        activeCityId: cities.some((c) => c.id === activeId) ? activeId : "nainital",
        cities,
        brandPreset: THEME_PRESETS.includes(p.brandPreset) ? p.brandPreset : "alpine",
        portalTitle: cleanStr(p.portalTitle, 32, "Trip Planner") || "Trip Planner",
        accessPin: cleanStr(p.accessPin, 32, ""),
        sheetUrl: isValidAppsScriptUrl(p.sheetUrl) ? cleanStr(p.sheetUrl, 300, "") : def.sheetUrl
      };
    } catch (e) {
      return def;
    }
  }

  let portalMeta = loadPortalMeta();

  function savePortalMeta() {
    try {
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(portalMeta));
    } catch (e) {}
  }

  function getActiveCity() {
    return portalMeta.cities.find((c) => c.id === portalMeta.activeCityId) || portalMeta.cities[0] || BUILTIN_CITY_NAINITAL;
  }

  function isNainital() {
    return getActiveCity().id === "nainital";
  }

  function getPlaceById(id) {
    if (!id) return null;
    if (typeof state !== "undefined" && state && Array.isArray(state.customPlaces)) {
      const custom = state.customPlaces.find((p) => p.id === id);
      if (custom) return custom;
    }
    return Object.prototype.hasOwnProperty.call(PLACE_MAP, id) ? PLACE_MAP[id] : null;
  }

  function getAllWikiPlaces() {
    const custom = (typeof state !== "undefined" && state && Array.isArray(state.customPlaces)) ? state.customPlaces : [];
    return isNainital() ? [...custom, ...WIKI_PLACES] : [...custom];
  }

  const DAY_META = {
    1: { label: "Day 1", date: "Mon, Jan 4", dow: "Mon", title: "Dehradun Arrival & Naini Lake", subtitle: "Beat 6 PM Mall Rd ban · Boating · Naina Devi · THF Dinner" },
    2: { label: "Day 2", date: "Tue, Jan 5", dow: "Tue", title: "Ropeway, Zoo & ARIES Stargazing", subtitle: "Zoo open on Tue · Bara Bazar Thali · Eco Caves · Telescope" },
    3: { label: "Day 3", date: "Wed, Jan 6", dow: "Wed", title: "Peak Trek or Snow/Fog Backup", subtitle: "Toggle Clear Sky (Naina Peak) vs Snow Backup (Pangot/Sariyatal)" },
    4: { label: "Day 4", date: "Thu, Jan 7", dow: "Thu", title: "Kainchi Dham, Brunch & Return", subtitle: "6:30 AM start · iHeart Cafe open Thu · 12 PM Dehradun exit" }
  };

  function getDayMeta(dayNum, cityObj = getActiveCity()) {
    if (cityObj.id === "nainital" && DAY_META[dayNum]) return DAY_META[dayNum];
    const d = cleanInt(dayNum, 1, 4, 1);
    return {
      label: `Day ${d}`,
      date: cityObj.dates ? `${cityObj.dates} · D${d}` : `Day ${d}`,
      dow: `D${d}`,
      title: `${cityObj.name} — Day ${d}`,
      subtitle: d === 3 ? "Primary Plan or Backup Mode · Tap + Add Spot to populate" : "Tap + Add Spot (AI) or Add Stop to build this day"
    };
  }

  const QUICK_CALLS = [
    { group: "Emergency & Essentials (24h / Late)", items: [
      { name: "B.D. Pandey District Hospital (24h)", phone: "05942-235012", note: "Mallital emergency room (Ambulance: 108)" },
      { name: "Kumaun Medical Store (Mallital)", phone: "+91 79069 74617", note: "Open till 10:30 PM · Cold/flu meds & Avomine" },
      { name: "Tallital Taxi Stand & Cab Union (24h)", phone: "+91 70881 56706", note: "Local loops & Dehradun SUV quotes" },
      { name: "IndianOil Petrol Pump (Tallital)", phone: "+91 87556 45587", note: "6 AM–10 PM · Refuel before Day 4 exit" }
    ]},
    { group: "Pre-Bookings & Must-Call Cafes", items: [
      { name: "ARIES Observatory (Manora Peak)", phone: "05942-270700", note: "Book online at aries.res.in by Dec 27, 2026!" },
      { name: "Cafe Chica (Abbotsford Heritage)", phone: "05942-236188", note: "Reserve Day 3 lunch table (strict 3 PM cutoff)" },
      { name: "Tamang Momos (Tibetan Market)", phone: "+91 80065 92254", note: "Confirm winter evening hours" },
      { name: "Luckies Cafe & Bakery (Mallital)", phone: "+91 99178 88999", note: "Day 2 9:00 AM breakfast beside Ropeway" },
      { name: "Zooby's Kitchen (Mall Road)", phone: "+91 89586 07050", note: "Day 2 dinner table for 4" },
      { name: "iHeart Cafe Himalayas (Bhimtal)", phone: "+91 87624 36640", note: "Open Thu Jan 7 from 7 AM (Closed Wed)" },
      { name: "Golu Devta Temple (Ghorakhal)", phone: "+91 81267 26834", note: "Optional Day 4 morning darshan check" }
    ]},
    { group: "Stay Zone Benchmarks", items: [
      { name: "The Naini Retreat (Mallital Hills)", phone: "+91 95550 88000", note: "Ayarpatta / Mallital benchmark" },
      { name: "Classic The Mall (Flat Mall Rd)", phone: "05942-235173", note: "Zero-climb lakefront benchmark" },
      { name: "The Fern Hillside Resort (Bhimtal)", phone: "+91 94103 47008", note: "Warmer Bhimtal backup zone" }
    ]}
  ];

  function createDefaultState(cityObj = BUILTIN_CITY_NAINITAL) {
    const isNaini = !cityObj || cityObj.id === "nainital";
    const defaultSheet = isValidAppsScriptUrl(portalMeta.sheetUrl)
      ? portalMeta.sheetUrl
      : (isValidAppsScriptUrl(DEFAULT_SHEET_WEBAPP_URL) ? DEFAULT_SHEET_WEBAPP_URL : "");

    if (!isNaini) {
      return {
        updatedAt: 0,
        cousins: ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"],
        activeCousinIdx: 0,
        day3Mode: "clear",
        sheetUrl: defaultSheet,
        customPlaces: [],
        days: { 1: [], 2: [], "3_clear": [], "3_snow": [], 4: [] },
        votes: {},
        notes: [
          { id: "n_init_1", author: "Trip Guide", tag: "Idea", scope: "All Days", text: `Welcome to ${cityObj.name}! Tap the floating + Add Spot button to paste a Google Maps link or place name — Gemini AI will format its timings, famous dishes & warnings automatically.`, resolved: false, likes: [], ts: "System" }
        ],
        budget: [
          { id: "b1", category: "Stay & Stays Deposit", total: 0, paidBy: "", settled: false, note: "Add estimated stay budget" },
          { id: "b2", category: "Travel & Local Commute", total: 0, paidBy: "", settled: false, note: "Train, cab, fuel or rentals" },
          { id: "b3", category: "Cafes, Food & Entry Tickets", total: 0, paidBy: "", settled: false, note: "Group meals & attractions" }
        ],
        packing: [
          { id: "p1", text: "Confirm stay check-in & parking with host", cat: "Deadline", done: false },
          { id: "p2", text: "Carry original Govt Photo ID & offline maps", cat: "Essentials", done: false },
          { id: "p3", text: "Power bank, layered jacket & comfortable walking shoes", cat: "Gear", done: false }
        ]
      };
    }

    return {
      updatedAt: 0,
      cousins: ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"],
      activeCousinIdx: 0,
      day3Mode: "clear",
      sheetUrl: defaultSheet,
      customPlaces: [],
      days: {
        1: [
          { uid: "d1_1", placeId: "dehradun_drive", time: "06:30–14:00", dur: 450, cost: 0, tip: "Leave 6:30 AM sharp to beat Haldwani traffic & Mall Rd 6 PM entry ban; confirm ₹300 outside-car entry fee." },
          { uid: "d1_2", placeId: "hotel_base", time: "14:00–15:00", dur: 60, cost: 0, tip: "Confirm room heater, morning geyser timing & breakfast inclusion; park before 6 PM." },
          { uid: "d1_3", placeId: "naini_lake", time: "15:15–16:15", dur: 60, cost: 160, tip: "Full-round rowboat ₹420–₹500/boat (~₹125–₹160/pp for 4); confirm winter last-boat time." },
          { uid: "d1_4", placeId: "naina_devi", time: "16:25–17:15", dur: 50, cost: 0, tip: "Shakti Peeth at north end of lake; wear thick socks on freezing stone floor." },
          { uid: "d1_5", placeId: "mall_road", time: "17:30–18:30", dur: 60, cost: 150, tip: "Hot momos at Tamang/Sonam; woolens & handmade wax candles." },
          { uid: "d1_6", placeId: "thf_lakehouse", time: "19:00–20:30", dur: 90, cost: 450, tip: "Replaces permanently closed Tib Eat; open till 11:30 PM; warm lake-view dinner." }
        ],
        2: [
          { uid: "d2_1", placeId: "luckies_cafe", time: "09:00–10:00", dur: 60, cost: 350, tip: "Right next to Ropeway Rd; breakfast & coffee before cable car queue builds." },
          { uid: "d2_2", placeId: "snow_view", time: "10:05–11:30", dur: 85, cost: 300, tip: "Official RT ₹300 (up to ₹390 reported May 2026); best Himalayan clarity before noon." },
          { uid: "d2_3", placeId: "zoo", time: "12:00–13:45", dur: 105, cost: 150, tip: "CLOSED THURSDAYS (Safe on Tue!); ₹150 adult + shuttle from India Hotel Tallital." },
          { uid: "d2_4", placeId: "anupam", time: "14:15–15:30", dur: 75, cost: 350, tip: "Authentic Kumaoni/Pahadi thali & butter chicken in Bara Bazar." },
          { uid: "d2_5", placeId: "eco_caves", time: "16:00–17:15", dur: 75, cost: 60, tip: "Interconnected rock caves & hanging gardens; compact 1 hr stop." },
          { uid: "d2_6", placeId: "aries_observatory", time: "17:45–19:30", dur: 90, cost: 0, tip: "PRE-BOOK BY DEC 27, 2026; free 14-inch telescope ~6:00–7:30 PM (entry closes 6:45 PM) on aries.res.in." },
          { uid: "d2_7", placeId: "zoobys", time: "20:00–21:15", dur: 75, cost: 450, tip: "Mughlai, chicken rolls & biryani on Mall Rd." }
        ],
        "3_clear": [
          { uid: "d3c_1", placeId: "naina_peak", time: "06:45–12:30", dur: 330, cost: 50, tip: "~7.8 km RT, 5–5.5 hrs moderate; ₹50 forest fee; start early for clear snow peaks." },
          { uid: "d3c_2", placeId: "cafe_chica", time: "13:15–14:45", dur: 90, cost: 600, tip: "Weekday lunch 11 AM–3 PM cutoff; call 05942-236188 to reserve." },
          { uid: "d3c_3", placeId: "st_john", time: "15:15–16:15", dur: 60, cost: 0, tip: "1846 Neo-Gothic stone church in deodar forest." },
          { uid: "d3c_4", placeId: "hanuman_garhi", time: "16:45–17:45", dur: 60, cost: 0, tip: "Founded 1952 by Neem Karoli Baba; panoramic winter sunset." },
          { uid: "d3c_5", placeId: "cafe_lakeside", time: "18:30–20:00", dur: 90, cost: 450, tip: "Relaxed post-trek dinner & hot chocolate by Naini Lake." }
        ],
        "3_snow": [
          { uid: "d3s_1", placeId: "himalaya_darshan", time: "08:30–09:30", dur: 60, cost: 0, tip: "Drive-up snow & Nanda Devi range viewpoint if Naina Peak trail is icy." },
          { uid: "d3s_2", placeId: "pangot", time: "10:00–12:30", dur: 150, cost: 250, tip: "15 km oak/pine drive; hot maggi/chai in snow; verify snow chains with driver." },
          { uid: "d3s_3", placeId: "sariyatal", time: "13:30–14:45", dur: 75, cost: 50, tip: "CLOSED THURSDAYS (Safe on Wed!); ₹50 entry, butterfly park & geodesic dome." },
          { uid: "d3s_4", placeId: "woodland_waterfall", time: "15:00–16:00", dur: 60, cost: 50, tip: "₹50 entry (or ₹188 Zoo+Botanical+Waterfall combo); last entry 4:00–4:30 PM." },
          { uid: "d3s_5", placeId: "raj_bhawan", time: "16:30–17:45", dur: 75, cost: 100, tip: "Adult ₹100 (effective Feb 1, 2026); 1899 Gothic estate + golf course." }
        ],
        4: [
          { uid: "d4_1", placeId: "kainchi_dham", time: "07:00–08:30", dur: 90, cost: 0, tip: "Leave Nainital 6:30 AM sharp to beat queues; quiet Thursday morning window." },
          { uid: "d4_2", placeId: "iheart_cafe", time: "09:00–10:15", dur: 75, cost: 600, tip: "CLOSED WEDNESDAYS (Safe on Thu!); opens 7:00 AM Thu; pancakes & woodfired pizza." },
          { uid: "d4_3", placeId: "bhimtal", time: "10:30–11:45", dur: 75, cost: 150, tip: "Quieter lower-altitude lake stroll before return drive." },
          { uid: "d4_4", placeId: "dehradun_return", time: "12:00–19:30", dur: 450, cost: 0, tip: "Depart Bhimtal by 12:00 PM sharp (7–8 hr drive) to reach Dehradun before dense night fog." }
        ]
      },
      votes: {},
      notes: [
        { id: "n1", author: "Trip Guide", tag: "Deadline", scope: "Day 2 · ARIES Observatory", text: "Apply online at aries.res.in/outreach/visitrequest by Dec 27, 2026 (1 week prior) for free 14-inch telescope slot on Tue Jan 5!", resolved: false, likes: [], ts: "System" },
        { id: "n2", author: "Trip Guide", tag: "Alert", scope: "All Days · Closures", text: "Tib Eat & Baker's Hut are Permanently Closed. Zoo & Sariyatal are closed Thu (safe on Tue/Wed); iHeart Cafe is closed Wed (safe on Thu).", resolved: false, likes: [], ts: "System" }
      ],
      budget: [
        { id: "b1", category: "Stay (3 Nights × 2 Rooms)", total: 18000, paidBy: "", settled: false, note: "Mallital / Mall Rd winter rate (~₹3,000/room/night)" },
        { id: "b2", category: "Dehradun SUV + Local Loops (4 Days)", total: 15000, paidBy: "", settled: false, note: "Includes Dehradun round-trip + Kilbury/Kainchi runs" },
        { id: "b3", category: "Food, Cafes & Hot Drinks", total: 12000, paidBy: "", settled: false, note: "THF, Luckies, Anupam, Zooby's, Cafe Chica, iHeart" },
        { id: "b4", category: "Boating, Ropeway, Zoo & Gates", total: 3600, paidBy: "", settled: false, note: "Naini boat ₹160, Ropeway ₹300, Zoo ₹150, Caves ₹60, Peak ₹50" },
        { id: "b5", category: "Nainital Car Entry, Parking & Buffer", total: 2400, paidBy: "", settled: false, note: "₹300 outside-car entry + municipal parking + tea buffer" }
      ],
      packing: [
        { id: "p1", text: "Submit ARIES Observatory online form (by Dec 27, 2026!)", cat: "Deadline", done: false },
        { id: "p2", text: "Confirm hotel room heaters, morning geyser & onsite parking (by Dec 20)", cat: "Deadline", done: false },
        { id: "p3", text: "Lock Dehradun SUV driver & winter snow-chain backup (by Dec 22)", cat: "Deadline", done: false },
        { id: "p4", text: "Reserve Cafe Chica weekday lunch table for 4 (05942-236188)", cat: "Deadline", done: false },
        { id: "p5", text: "Heavy down/fleece jacket + thermal innerwear (0°C–11°C Jan nights)", cat: "Clothing", done: false },
        { id: "p6", text: "Woolen beanie, gloves, muffler & thick socks (for temple stone floors)", cat: "Clothing", done: false },
        { id: "p7", text: "High-grip trekking/sports shoes (for Naina Peak & Tiffin Top)", cat: "Gear", done: false },
        { id: "p8", text: "₹2,000/person in ₹100/₹500 cash notes (boats, Ropeway, forest gates)", cat: "Essentials", done: false },
        { id: "p9", text: "Original Govt Photo ID (mandatory for Raj Bhawan & ARIES gate)", cat: "Essentials", done: false },
        { id: "p10", text: "Avomine (winding hill roads), paracetamol, lip balm & power bank", cat: "Health", done: false }
      ]
    };
  }

  function sanitizePlace(raw, idx = 0) {
    if (!isPlainObject(raw)) return null;
    const name = cleanStr(raw.name, 90, "");
    if (!name) return null;
    const rawId = cleanStr(raw.id, 48, "");
    const rawRating = raw.rating !== null && raw.rating !== undefined && raw.rating !== "" ? Number(raw.rating) : null;
    const rating = rawRating !== null && Number.isFinite(rawRating)
      ? Math.min(5, Math.max(1, Math.round(rawRating * 10) / 10))
      : null;
    const rawSource = cleanStr(raw.sourceUrl, 300, "");
    const sourceUrl = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|www\.google\.com\/maps|maps\.google\.com)/i.test(rawSource) ? rawSource : "";
    const cityFallback = getActiveCity().name;

    return {
      id: SAFE_ID_RE.test(rawId) && !DANGEROUS_KEYS.has(rawId) ? rawId : `spot_${idx}_${Date.now()}`,
      name,
      cat: VALID_PLACE_CATS.has(raw.cat) ? raw.cat : "Cafe",
      zone: cleanStr(raw.zone, 48, cityFallback) || cityFallback,
      rating,
      closedDay: VALID_CLOSED_DAYS.has(raw.closedDay) ? raw.closedDay : "None",
      hours: cleanStr(raw.hours, 80, "9:00 AM–8:00 PM") || "9:00 AM–8:00 PM",
      cost: cleanInt(raw.cost, 0, 100000, 0),
      phone: cleanStr(raw.phone, 24, ""),
      address: cleanStr(raw.address, 140, raw.zone || cityFallback) || cityFallback,
      status: cleanStr(raw.status, 32, "Verified") || "Verified",
      famous: cleanStr(raw.famous, 300, ""),
      notes: cleanStr(raw.notes, 360, ""),
      sourceUrl,
      isCustom: true
    };
  }

  // Strict schema & prototype-pollution sanitizer for untrusted JSON (#state=, localStorage, Google Sheet)
  function sanitizeState(raw, fallback, allowSheetUrl = false) {
    const def = fallback || createDefaultState(getActiveCity());
    if (!isPlainObject(raw)) return def;

    const out = {
      updatedAt: cleanInt(raw.updatedAt, 0, 9999999999999, Date.now()),
      cousins: def.cousins.slice(),
      activeCousinIdx: cleanInt(raw.activeCousinIdx, 0, 3, def.activeCousinIdx),
      day3Mode: raw.day3Mode === "snow" ? "snow" : "clear",
      sheetUrl: def.sheetUrl,
      customPlaces: [],
      days: {},
      votes: {},
      notes: [],
      budget: [],
      packing: []
    };

    if (allowSheetUrl && isValidAppsScriptUrl(raw.sheetUrl)) {
      out.sheetUrl = cleanStr(raw.sheetUrl, 300, "");
    }

    if (Array.isArray(raw.cousins) && raw.cousins.length === 4) {
      out.cousins = raw.cousins.map((c, i) => cleanStr(c, 24, def.cousins[i]) || def.cousins[i]);
    }

    const customMap = Object.create(null);
    if (Array.isArray(raw.customPlaces)) {
      for (const cp of raw.customPlaces.slice(0, 150)) {
        const cleanCp = sanitizePlace(cp, out.customPlaces.length);
        if (!cleanCp || Object.prototype.hasOwnProperty.call(customMap, cleanCp.id)) continue;
        customMap[cleanCp.id] = cleanCp;
        out.customPlaces.push(cleanCp);
      }
    } else if (Array.isArray(def.customPlaces)) {
      def.customPlaces.forEach((cp) => {
        customMap[cp.id] = cp;
        out.customPlaces.push(cp);
      });
    }

    const dayKeys = ["1", "2", "3_clear", "3_snow", "4"];
    const rawDays = isPlainObject(raw.days) ? raw.days : {};
    dayKeys.forEach((dk) => {
      const src = Array.isArray(rawDays[dk]) ? rawDays[dk] : def.days[dk];
      const cleanStops = [];
      for (const s of src.slice(0, 50)) {
        if (!isPlainObject(s)) continue;
        const pid = cleanStr(s.placeId, 48, "");
        const placeObj = customMap[pid] || (Object.prototype.hasOwnProperty.call(PLACE_MAP, pid) ? PLACE_MAP[pid] : null);
        if (!placeObj) continue;
        const uid = cleanStr(s.uid, 48, "");
        cleanStops.push({
          uid: SAFE_ID_RE.test(uid) ? uid : `s_${cleanStops.length}_${Date.now()}`,
          placeId: pid,
          time: cleanStr(s.time, 40, "Flexible") || "Flexible",
          dur: cleanInt(s.dur, 0, 1440, 60),
          cost: cleanInt(s.cost, 0, 100000, placeObj.cost || 0),
          tip: cleanStr(s.tip, 400, placeObj.notes || "")
        });
      }
      out.days[dk] = cleanStops;
    });

    if (isPlainObject(raw.votes)) {
      let count = 0;
      for (const [uid, v] of Object.entries(raw.votes)) {
        if (count++ >= 200) break;
        if (!SAFE_ID_RE.test(uid) || !isPlainObject(v)) continue;
        const up = Array.isArray(v.up) ? v.up.slice(0, 8).map((x) => cleanStr(x, 24, "")).filter(Boolean) : [];
        const down = Array.isArray(v.down) ? v.down.slice(0, 8).map((x) => cleanStr(x, 24, "")).filter(Boolean) : [];
        out.votes[uid] = { up, down };
      }
    } else {
      out.votes = def.votes;
    }

    const validTags = new Set(["Deadline", "Alert", "Question", "Idea"]);
    if (Array.isArray(raw.notes)) {
      for (const n of raw.notes.slice(0, 100)) {
        if (!isPlainObject(n)) continue;
        const nid = cleanStr(n.id, 48, "");
        const text = cleanStr(n.text, 500, "");
        if (!text) continue;
        out.notes.push({
          id: SAFE_ID_RE.test(nid) ? nid : `note_${out.notes.length}_${Date.now()}`,
          author: cleanStr(n.author, 24, "Cousin") || "Cousin",
          tag: validTags.has(n.tag) ? n.tag : "Idea",
          scope: cleanStr(n.scope, 40, "All Days") || "All Days",
          text,
          resolved: Boolean(n.resolved),
          likes: Array.isArray(n.likes) ? n.likes.slice(0, 8).map((x) => cleanStr(x, 24, "")).filter(Boolean) : [],
          ts: cleanStr(n.ts, 24, "Now") || "Now"
        });
      }
    } else {
      out.notes = def.notes;
    }

    if (Array.isArray(raw.budget)) {
      for (const b of raw.budget.slice(0, 100)) {
        if (!isPlainObject(b)) continue;
        const bid = cleanStr(b.id, 48, "");
        const category = cleanStr(b.category, 80, "");
        if (!category) continue;
        out.budget.push({
          id: SAFE_ID_RE.test(bid) ? bid : `b_${out.budget.length}_${Date.now()}`,
          category,
          total: cleanInt(b.total, 0, 10000000, 0),
          paidBy: cleanStr(b.paidBy, 24, ""),
          settled: Boolean(b.settled),
          note: cleanStr(b.note, 160, "")
        });
      }
    } else {
      out.budget = def.budget;
    }

    const validPackCats = new Set(["Deadline", "Clothing", "Gear", "Essentials", "Health"]);
    if (Array.isArray(raw.packing)) {
      for (const p of raw.packing.slice(0, 150)) {
        if (!isPlainObject(p)) continue;
        const pid = cleanStr(p.id, 48, "");
        const text = cleanStr(p.text, 160, "");
        if (!text) continue;
        out.packing.push({
          id: SAFE_ID_RE.test(pid) ? pid : `p_${out.packing.length}_${Date.now()}`,
          text,
          cat: validPackCats.has(p.cat) ? p.cat : "Gear",
          done: Boolean(p.done)
        });
      }
    } else {
      out.packing = def.packing;
    }

    return out;
  }

  // =========================================================================
  // 5. STATE MANAGEMENT, MULTI-CITY STORAGE & 3-LAYER SYNC
  // =========================================================================
  let state = loadInitialState();
  let activeTab = "plan";
  let activeDay = 1;
  let expandedUid = null;
  let wikiCat = "All";
  let wikiQuery = "";
  let noteFilter = "All";
  let swapContext = null;
  let swapCat = "All";
  let syncPushTimer = null;

  function loadCityState(cityObj) {
    const def = createDefaultState(cityObj);
    const key = getCityStorageKey(cityObj.id);
    try {
      const raw = localStorage.getItem(key);
      if (raw && raw.length <= MAX_STATE_HASH_LEN * 2) {
        const parsed = safeJsonParse(raw);
        if (isPlainObject(parsed) && parsed.days) {
          const clean = sanitizeState(parsed, def, true);
          if (!portalMeta.sheetUrl && isValidAppsScriptUrl(clean.sheetUrl)) {
            portalMeta.sheetUrl = clean.sheetUrl;
            savePortalMeta();
          } else if (isValidAppsScriptUrl(portalMeta.sheetUrl)) {
            clean.sheetUrl = portalMeta.sheetUrl;
          }
          return clean;
        }
      }
    } catch (e) {}
    return def;
  }

  function loadInitialState() {
    const cityObj = getActiveCity();
    const def = createDefaultState(cityObj);
    const localSaved = loadCityState(cityObj);

    try {
      if (location.hash && location.hash.startsWith("#state=") && location.hash.length <= MAX_STATE_HASH_LEN) {
        const b64 = location.hash.slice(7);
        const decoded = safeJsonParse(decodeURIComponent(escape(atob(b64))));
        history.replaceState(null, "", location.pathname + location.search);
        if (isPlainObject(decoded) && decoded.days && decoded.cousins) {
          // Never accept sheetUrl or accessPin from an untrusted URL hash link
          const base = localSaved || def;
          const sanitized = sanitizeState(decoded, base, false);
          localStorage.setItem(getCityStorageKey(cityObj.id), JSON.stringify(sanitized));
          return sanitized;
        }
      }
    } catch (e) {}

    return localSaved;
  }

  function saveState(skipSheetPush = false) {
    state.updatedAt = Date.now();
    const city = getActiveCity();
    try {
      localStorage.setItem(getCityStorageKey(city.id), JSON.stringify(state));
    } catch (e) {}
    const activeUrl = isValidAppsScriptUrl(state.sheetUrl) ? state.sheetUrl : portalMeta.sheetUrl;
    if (!skipSheetPush && isValidAppsScriptUrl(activeUrl)) {
      setSyncBadge("syncing", "Saving...");
      clearTimeout(syncPushTimer);
      syncPushTimer = setTimeout(() => pushToGoogleSheet(true), 1500);
    }
  }

  function setSyncBadge(mode, label) {
    const dot = document.getElementById("syncDot");
    const lbl = document.getElementById("syncLabel");
    if (!dot || !lbl) return;
    lbl.textContent = label;
    dot.className = "w-2 h-2 rounded-full " + (
      mode === "live" ? "bg-emerald-500" :
      mode === "syncing" ? "bg-amber-400 animate-pulse" :
      mode === "error" ? "bg-rose-500" : "bg-teal-500"
    );
  }

  function parseTs(v) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) return n;
    const d = Date.parse(String(v || ""));
    return Number.isFinite(d) ? d : 0;
  }

  let lastDbCounts = null;
  let lastDbQueryResult = null;

  async function pushToGoogleSheet(silent = false) {
    const url = cleanStr(state.sheetUrl || portalMeta.sheetUrl, 300, "");
    if (!isValidAppsScriptUrl(url)) {
      if (!silent) showToast("Enter a valid https://script.google.com/macros/s/.../exec URL first");
      return;
    }
    const city = getActiveCity();
    setSyncBadge("syncing", "Syncing...");
    try {
      const payloadState = { ...state, sheetUrl: "" }; // Never transmit personal sheetUrl remotely
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "save",
          city_id: city.id,
          city: city.id,
          cityMeta: city,
          pin: portalMeta.accessPin || "",
          themePreset: portalMeta.brandPreset,
          state: payloadState,
          payload: payloadState,
          updatedAt: payloadState.updatedAt
        })
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const txt = await res.text();
      const parsed = safeJsonParse(txt);
      if (isPlainObject(parsed) && parsed.ok === false) {
        setSyncBadge("error", "Access Locked");
        if (!silent) showToast(cleanStr(parsed.error, 120, "Sheet rejected save — check Access PIN"));
        return;
      }
      if (isPlainObject(parsed) && isPlainObject(parsed.counts)) {
        lastDbCounts = parsed.counts;
      }
      setSyncBadge("live", "Live Multi-DB");
      if (!silent) showToast(`Synced ${city.name} rows to Multi-DB Sheet!`);
      if (activeTab === "sync") renderSyncTab();
    } catch (err) {
      setSyncBadge("error", "Sync Retry");
      if (!silent) showToast("Could not reach Sheet URL — saved locally");
    }
  }

  function applyRemoteRegistry(data) {
    let metaChanged = false;
    if (isPlainObject(data) && isPlainObject(data.theme)) {
      const preset = cleanStr(data.theme.brand_preset, 24, "").toLowerCase();
      const title = cleanStr(data.theme.portal_title, 32, "");
      if (THEME_PRESETS.includes(preset) && preset !== portalMeta.brandPreset) {
        portalMeta.brandPreset = preset;
        metaChanged = true;
      }
      if (title && title !== portalMeta.portalTitle) {
        portalMeta.portalTitle = title;
        metaChanged = true;
      }
    }
    if (isPlainObject(data) && Array.isArray(data.cities)) {
      for (const rc of data.cities.slice(0, 20)) {
        if (!isPlainObject(rc)) continue;
        const cid = cleanStr(rc.city_id || rc.id, 32, "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
        const cname = cleanStr(rc.city_name || rc.name, 36, "");
        if (!cid || !cname) continue;
        const existing = portalMeta.cities.find((c) => c.id === cid);
        if (!existing) {
          portalMeta.cities.push({
            id: cid,
            name: cname,
            module: cleanStr(rc.module || cname, 36, cname) || cname,
            dates: cleanStr(rc.dates, 28, "Flexible") || "Flexible",
            subtitle: cleanStr(rc.subtitle, 48, "4 Cousins") || "4 Cousins"
          });
          metaChanged = true;
        } else {
          const nextDates = cleanStr(rc.dates, 28, existing.dates);
          const nextSub = cleanStr(rc.subtitle, 48, existing.subtitle);
          if (nextDates && nextDates !== existing.dates) { existing.dates = nextDates; metaChanged = true; }
          if (nextSub && nextSub !== existing.subtitle) { existing.subtitle = nextSub; metaChanged = true; }
        }
      }
    }
    if (metaChanged) {
      savePortalMeta();
      applyThemeMeta();
    }
  }

  async function pullFromGoogleSheet(silent = false) {
    const url = cleanStr(state.sheetUrl || portalMeta.sheetUrl, 300, "");
    if (!isValidAppsScriptUrl(url)) {
      if (!silent) showToast("Enter a valid https://script.google.com/macros/s/.../exec URL first");
      return;
    }
    const city = getActiveCity();
    setSyncBadge("syncing", "Querying DB...");
    try {
      const pinParam = portalMeta.accessPin ? `&pin=${encodeURIComponent(portalMeta.accessPin)}` : "";
      const res = await fetch(`${url}?action=query&city_id=${encodeURIComponent(city.id)}&city=${encodeURIComponent(city.module)}${pinParam}&t=${Date.now()}`);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const txt = await res.text();
      if (txt.length > MAX_STATE_HASH_LEN * 3) throw new Error("Payload too large");
      const data = safeJsonParse(txt);
      if (isPlainObject(data) && data.ok === false) {
        setSyncBadge("error", "PIN Needed");
        if (!silent) showToast(cleanStr(data.error, 120, "Access PIN required in Sync tab"));
        return;
      }
      if (isPlainObject(data) && isPlainObject(data.counts)) {
        lastDbCounts = data.counts;
      }
      applyRemoteRegistry(data);
      let remote = data;
      if (isPlainObject(data)) {
        if (isPlainObject(data.state)) remote = data.state;
        else if (isPlainObject(data.payload)) remote = data.payload;
        else if (typeof data.payload === "string" && data.payload.trim().startsWith("{")) {
          remote = safeJsonParse(data.payload);
        }
      }
      const remoteTs = parseTs(remote && remote.updatedAt);
      const localTs = parseTs(state.updatedAt);
      const shouldApply = isPlainObject(remote) && remote.days && (localTs === 0 || remoteTs > localTs || (!silent && remoteTs >= localTs));
      if (shouldApply) {
        const keepIdx = state.activeCousinIdx;
        const keepUrl = state.sheetUrl || portalMeta.sheetUrl;
        state = sanitizeState(remote, state, false);
        state.activeCousinIdx = keepIdx;
        state.sheetUrl = keepUrl;
        localStorage.setItem(getCityStorageKey(city.id), JSON.stringify(state));
        renderAll();
        if (!silent) showToast(`Queried ${city.name} rows from Multi-DB Sheet!`);
      } else if (!silent) {
        if (activeTab === "sync") renderSyncTab();
        showToast("Already up to date with Multi-DB Sheet");
      }
      setSyncBadge("live", "Live Multi-DB");
    } catch (err) {
      setSyncBadge("error", "Offline");
      if (!silent) showToast("Sheet query failed — using offline copy");
    }
  }

  // =========================================================================
  // 6. THEME, MULTI-CITY STORIES, COUSIN PROFILES & NAVIGATION
  // =========================================================================
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark") document.documentElement.classList.add("dark");
    applyThemeMeta();
  }

  function applyThemeMeta() {
    const preset = THEME_PRESETS.includes(portalMeta.brandPreset) ? portalMeta.brandPreset : "alpine";
    document.documentElement.dataset.brand = preset;
    const city = getActiveCity();
    const titleEl = document.getElementById("portalHeaderTitle");
    const dateEl = document.getElementById("cityDateBadge");
    const subEl = document.getElementById("citySubtitleText");
    if (titleEl) titleEl.textContent = portalMeta.portalTitle || "Trip Planner";
    if (dateEl) dateEl.textContent = city.dates || "Flexible";
    if (subEl) subEl.textContent = `${city.name} · ${state.cousins.length} Cousins`;
    renderCityStoriesBar();
  }

  function renderCityStoriesBar() {
    const bar = document.getElementById("cityStoriesBar");
    if (!bar) return;
    bar.innerHTML = portalMeta.cities.map((c) => {
      const act = c.id === portalMeta.activeCityId;
      return `
        <button type="button" data-action="switch-city" data-city="${esc(c.id)}" class="shrink-0 flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border text-xs font-bold transition ${act ? "brand-soft brand-text border-teal-500/40 shadow-xs" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-400"}">
          <span class="${act ? "story-ring" : "p-0.5 rounded-full bg-slate-200 dark:bg-slate-700"}">
            <span class="w-6 h-6 rounded-full brand-gradient text-white text-[11px] font-extrabold flex items-center justify-center">${esc(c.name.charAt(0).toUpperCase())}</span>
          </span>
          <span class="truncate max-w-[90px]">${esc(c.name)}</span>
          <span class="text-[10px] font-mono opacity-75 hidden sm:inline">${esc(c.dates)}</span>
        </button>
      `;
    }).join("") + `
      <button type="button" data-action="open-add-city" class="shrink-0 h-9 px-3 rounded-full border border-dashed border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-500 dark:text-slate-300 hover:border-teal-500 hover:text-[#0F766E] flex items-center gap-1 transition">
        ${icon("plus", 13)}<span>Add City</span>
      </button>
    `;
  }

  function switchCity(cityId) {
    const target = portalMeta.cities.find((c) => c.id === cityId);
    if (!target || target.id === portalMeta.activeCityId) return;
    saveState(true);
    portalMeta.activeCityId = target.id;
    savePortalMeta();
    state = loadCityState(target);
    activeDay = 1;
    expandedUid = null;
    wikiCat = "All";
    wikiQuery = "";
    applyThemeMeta();
    renderAll();
    if (isValidAppsScriptUrl(state.sheetUrl || portalMeta.sheetUrl)) {
      pullFromGoogleSheet(true);
    }
    showToast(`Switched to ${target.name}`);
  }

  async function createCity(e) {
    e.preventDefault();
    const nameIn = document.getElementById("newCityName");
    const datesIn = document.getElementById("newCityDates");
    const name = cleanStr(nameIn ? nameIn.value : "", 32, "");
    const dates = cleanStr(datesIn ? datesIn.value : "", 28, "Flexible") || "Flexible";
    if (!name) return;

    const baseId = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || ("city_" + Date.now());
    let cid = baseId;
    let n = 2;
    while (portalMeta.cities.some((c) => c.id === cid)) {
      cid = `${baseId}_${n++}`;
    }
    const moduleName = name.replace(/[^a-zA-Z0-9 _-]/g, "").trim() || name;
    const newCity = { id: cid, name, module: moduleName, dates, subtitle: "4 Cousins" };

    saveState(true);
    portalMeta.cities.push(newCity);
    portalMeta.activeCityId = cid;
    savePortalMeta();

    state = createDefaultState(newCity);
    state.updatedAt = Date.now();
    try { localStorage.setItem(getCityStorageKey(cid), JSON.stringify(state)); } catch (err) {}

    if (nameIn) nameIn.value = "";
    if (datesIn) datesIn.value = "";
    closeModal("addCityModal");
    activeDay = 1;
    expandedUid = null;
    applyThemeMeta();
    renderAll();

    const url = cleanStr(state.sheetUrl || portalMeta.sheetUrl, 300, "");
    if (isValidAppsScriptUrl(url)) {
      try {
        const payloadState = { ...state, sheetUrl: "" };
        await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "addCity",
            city_id: newCity.id,
            pin: portalMeta.accessPin || "",
            city: newCity.id,
            cityMeta: newCity,
            state: payloadState
          })
        });
        showToast(`Created ${name} & synced tab to Trip Planner Sheet!`);
      } catch (err) {
        showToast(`Created ${name} locally — push when online`);
      }
    } else {
      showToast(`Created ${name} city module!`);
    }
  }

  function toggleDarkMode() {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  }

  function getActiveCousin() {
    return state.cousins[state.activeCousinIdx] || state.cousins[0] || "Cousin 1";
  }

  function renderCousinSwitcher() {
    const active = getActiveCousin();
    document.getElementById("activeCousinName").textContent = active;
    document.getElementById("activeCousinAvatar").textContent = active.charAt(0).toUpperCase();
    const list = document.getElementById("cousinMenuList");
    list.innerHTML = state.cousins.map((name, idx) => `
      <button type="button" data-action="select-cousin" data-idx="${idx}" class="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold ${idx === state.activeCousinIdx ? "bg-teal-50 dark:bg-teal-950 text-[#0F766E] dark:text-teal-300" : "hover:bg-slate-100 dark:hover:bg-slate-800"}">
        <span class="flex items-center gap-2">
          <span class="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-mono flex items-center justify-center">${esc(name.charAt(0).toUpperCase())}</span>
          <span>${esc(name)}</span>
        </span>
        ${idx === state.activeCousinIdx ? icon("check", 14, "text-[#0F766E]") : ""}
      </button>
    `).join("");
  }

  function toggleCousinMenu() {
    document.getElementById("cousinMenu").classList.toggle("hidden");
  }

  function selectCousin(idx) {
    const clean = cleanInt(idx, 0, 3, 0);
    state.activeCousinIdx = clean;
    saveState(true);
    renderCousinSwitcher();
    document.getElementById("cousinMenu").classList.add("hidden");
    renderAll();
    showToast(`Switched to ${getActiveCousin()}`);
  }

  function renameActiveCousin() {
    const cur = getActiveCousin();
    const next = prompt("Enter your name:", cur);
    const cleaned = cleanStr(next, 18, "");
    if (cleaned && cleaned !== cur) {
      state.cousins[state.activeCousinIdx] = cleaned;
      Object.values(state.votes || {}).forEach((v) => {
        if (Array.isArray(v.up)) v.up = v.up.map((x) => (x === cur ? cleaned : x));
        if (Array.isArray(v.down)) v.down = v.down.map((x) => (x === cur ? cleaned : x));
      });
      (state.notes || []).forEach((n) => {
        if (n.author === cur) n.author = cleaned;
        if (Array.isArray(n.likes)) n.likes = n.likes.map((x) => (x === cur ? cleaned : x));
      });
      (state.budget || []).forEach((b) => {
        if (b.paidBy === cur) b.paidBy = cleaned;
      });
      saveState();
      renderCousinSwitcher();
      applyThemeMeta();
      renderAll();
    }
    document.getElementById("cousinMenu").classList.add("hidden");
  }

  function getNavItems() {
    const placeCount = getAllWikiPlaces().length;
    return [
      { id: "plan", label: "Plan", ic: "calendar" },
      { id: "wiki", label: `Wiki (${placeCount})`, ic: "compass" },
      { id: "notes", label: "Notes", ic: "message" },
      { id: "budget", label: "Budget", ic: "wallet" },
      { id: "sync", label: "Sync", ic: "cloud" }
    ];
  }

  function renderNavs() {
    const items = getNavItems();
    const unresolvedNotes = state.notes.filter((n) => !n.resolved).length;
    document.getElementById("desktopNav").innerHTML = items.map((item) => {
      const active = activeTab === item.id;
      const badge = item.id === "notes" && unresolvedNotes > 0 ? `<span class="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">${unresolvedNotes}</span>` : "";
      return `<button type="button" data-action="switch-tab" data-tab="${item.id}" class="px-3.5 h-8 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${active ? "brand-bg text-white shadow-sm" : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"}">
        ${icon(item.ic, 14)}<span>${item.label}</span>${badge}
      </button>`;
    }).join("");

    document.getElementById("mobileNav").innerHTML = items.map((item) => {
      const active = activeTab === item.id;
      return `<button type="button" data-action="switch-tab" data-tab="${item.id}" class="flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${active ? "brand-text" : "text-slate-500 dark:text-slate-400"}">
        <div class="w-10 h-7 rounded-full flex items-center justify-center ${active ? "brand-soft" : ""}">
          ${icon(item.ic, 18)}
        </div>
        <span>${item.id === "wiki" ? "Wiki" : item.label}</span>
      </button>`;
    }).join("");
  }

  function switchTab(tabId) {
    const items = getNavItems();
    if (!items.some((n) => n.id === tabId)) return;
    activeTab = tabId;
    items.forEach((n) => {
      const sec = document.getElementById("tab-" + n.id);
      if (sec) sec.classList.toggle("hidden", n.id !== tabId);
    });
    renderNavs();
    renderActiveTab();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // =========================================================================
  // 7. CLOSURE GUARD HELPER
  // =========================================================================
  function formatStatusLabel(status) {
    switch (status) {
      case "Verified": return "Verified Open";
      case "Conflict Flagged": return "Timing / Rule Note";
      case "Closed Alert": return "Permanently Closed (Skip)";
      case "Verify by Phone": return "Call Ahead for Hours";
      case "Book by Dec 27": return "Book Online by Dec 27";
      default: return status || "Verified";
    }
  }

  function getClosureConflict(place, dayNum) {
    if (!place) return null;
    if (place.closedDay === "Closed") return "Permanently Closed";
    const meta = getDayMeta(dayNum);
    const dow = meta?.dow;
    if (place.closedDay && place.closedDay !== "None" && place.closedDay === dow) {
      return `Closed on ${dow} (${meta.date})`;
    }
    return null;
  }

  function getActiveDayKey(dayNum = activeDay) {
    if (dayNum === 3) return state.day3Mode === "snow" ? "3_snow" : "3_clear";
    return String(dayNum);
  }

  // =========================================================================
  // 8. TAB 1: PLAN
  // =========================================================================
  function renderPlanTab() {
    const el = document.getElementById("tab-plan");
    const dayKey = getActiveDayKey(activeDay);
    const stops = state.days[dayKey] || [];
    const meta = getDayMeta(activeDay);
    const cousin = getActiveCousin();
    const isNaini = isNainital();

    const totalMins = stops.reduce((acc, s) => acc + (Number(s.dur) || 0), 0);
    const totalCost = stops.reduce((acc, s) => acc + (Number(s.cost) || 0), 0);
    const conflicts = stops.map((s) => getClosureConflict(getPlaceById(s.placeId), activeDay)).filter(Boolean);

    el.innerHTML = `
      ${isNaini ? `
        <div class="p-3 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-between gap-2.5">
          <div class="flex items-start gap-2.5 min-w-0">
            <span class="mt-0.5 text-[#D97706] dark:text-amber-400 shrink-0">${icon("alert", 16)}</span>
            <div class="text-xs leading-snug">
              <span class="font-bold text-amber-900 dark:text-amber-200">Action Needed by Dec 27 (Free Stargazing):</span>
              <span class="text-amber-800 dark:text-amber-300">ARIES Observatory requires online registration at <span class="font-mono underline">aries.res.in</span> at least 7 days before our Tue Jan 5 visit.</span>
            </div>
          </div>
          <button type="button" data-action="open-detail" data-id="aries_observatory" class="px-2.5 py-1.5 rounded-xl bg-amber-600 text-white text-[11px] font-bold shrink-0">Details</button>
        </div>
      ` : ""}

      <div class="grid grid-cols-4 gap-1.5 sm:gap-2">
        ${[1, 2, 3, 4].map((d) => {
          const m = getDayMeta(d);
          const isAct = activeDay === d;
          return `<button type="button" data-action="select-day" data-day="${d}" class="p-2.5 rounded-2xl border text-left transition ${isAct ? "brand-bg text-white border-teal-500/40 shadow-md" : "bg-white dark:bg-[#111827] border-slate-200/90 dark:border-slate-800 hover:border-teal-400"}">
            <div class="text-[10px] font-mono uppercase ${isAct ? "text-teal-100" : "text-slate-400"}">${m.label}</div>
            <div class="text-xs sm:text-sm font-extrabold truncate">${m.date}</div>
          </button>`;
        }).join("")}
      </div>

      <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 ig-card space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold tracking-tight">${esc(meta.title)}</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">${esc(meta.subtitle)}</p>
          </div>
          ${activeDay === 3 ? `
            <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start">
              <button type="button" data-action="set-day3-mode" data-mode="clear" class="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${state.day3Mode === "clear" ? "bg-white dark:bg-slate-900 brand-text shadow-xs" : "text-slate-500"}">
                ${icon("sun", 14)}<span>${isNaini ? "Clear Sky" : "Primary Plan"}</span>
              </button>
              <button type="button" data-action="set-day3-mode" data-mode="snow" class="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${state.day3Mode === "snow" ? "bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-300 shadow-xs" : "text-slate-500"}">
                ${icon("snow", 14)}<span>${isNaini ? "Snow Backup" : "Backup Plan"}</span>
              </button>
            </div>
          ` : ""}
        </div>

        <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono font-semibold text-slate-700 dark:text-slate-200">
            ${stops.length} stops · ${(totalMins / 60).toFixed(1)} hrs
          </span>
          <span class="px-2.5 py-1 rounded-lg brand-soft font-mono font-semibold brand-text">
            ~₹${totalCost}/person (₹${totalCost * 4} for 4)
          </span>
          ${conflicts.length === 0
            ? `<span class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1">${icon("check", 13)} Zero ${meta.dow} Closures</span>`
            : `<span class="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/70 text-[#E11D48] dark:text-rose-300 font-bold flex items-center gap-1">${icon("alert", 13)} ${conflicts.length} Closure Conflict</span>`
          }
        </div>
      </div>

      <div class="space-y-3">
        ${stops.length === 0 ? `
          <div class="p-6 text-center rounded-2xl bg-white dark:bg-[#111827] border border-dashed border-slate-300 dark:border-slate-700 ig-card space-y-2.5">
            <p class="text-sm font-extrabold">No stops planned for ${esc(meta.label)} yet</p>
            <p class="text-xs text-slate-500 dark:text-slate-400">Paste a Google Maps spot or cafe name — Gemini AI formats hours, menus & tips into this board.</p>
            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button type="button" data-action="open-add-spot" class="h-10 px-4 rounded-xl brand-gradient text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
                ${icon("sparkles", 14)}<span>Add New Spot with AI</span>
              </button>
              <button type="button" data-action="open-swap" data-day="${esc(dayKey)}" data-idx="" class="h-10 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5">
                ${icon("compass", 14)}<span>Browse City Wiki</span>
              </button>
            </div>
          </div>
        ` : ""}
        ${stops.map((stop, idx) => {
          const p = getPlaceById(stop.placeId) || { id: stop.placeId, name: stop.placeId, cat: "Sightseeing", zone: getActiveCity().name, notes: "" };
          const conflict = getClosureConflict(p, activeDay);
          const isExp = expandedUid === stop.uid;
          const v = state.votes[stop.uid] || { up: [], down: [] };
          const upActive = v.up.includes(cousin);
          const downActive = v.down.includes(cousin);

          return `
            <div class="ig-card rounded-2xl bg-white dark:bg-[#111827] border ${conflict ? "border-rose-300 dark:border-rose-800" : "border-slate-200/90 dark:border-slate-800"} overflow-hidden transition">
              <div class="p-3 sm:p-4 flex items-start gap-3 cursor-pointer" data-action="toggle-expand" data-id="${esc(stop.uid)}">
                ${renderArtwork(p, "w-20 h-20 sm:w-24 sm:h-24 rounded-xl")}
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-mono text-[11px] font-bold text-[#0F766E] dark:text-teal-400">${esc(stop.time)}</span>
                    <div class="flex items-center gap-1 shrink-0">
                      <span class="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">${stop.cost > 0 ? "₹" + stop.cost + "/pp" : "Free"}</span>
                      ${p.rating ? `<span class="font-mono text-[11px] font-bold text-amber-500">★${esc(p.rating)}</span>` : ""}
                    </div>
                  </div>
                  <h3 class="text-sm sm:text-base font-extrabold leading-snug mt-0.5 truncate">${esc(p.name)}</h3>
                  <div class="flex flex-wrap items-center gap-1.5 mt-1">
                    <span class="text-[11px] text-slate-500 dark:text-slate-400">${esc(p.zone)} · ${esc(p.cat)}</span>
                    ${conflict ? `<span class="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-[#E11D48] dark:text-rose-300 text-[10px] font-bold">${esc(conflict)}</span>` : ""}
                    ${p.status === "Book by Dec 27" ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-[#D97706] dark:text-amber-300 text-[10px] font-bold">Book by Dec 27</span>` : ""}
                  </div>
                  <p class="text-xs text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2">${esc(p.famous || stop.tip || p.notes)}</p>
                </div>
              </div>

              <div class="px-3 sm:px-4 py-2 bg-slate-50/80 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5">
                  <button type="button" data-action="vote-stop" data-id="${esc(stop.uid)}" data-dir="up" class="h-8 px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition ${upActive ? "bg-teal-600 text-white border-teal-600" : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"}">
                    ${icon("thumbUp", 13)}<span>${v.up.length}</span>
                  </button>
                  <button type="button" data-action="vote-stop" data-id="${esc(stop.uid)}" data-dir="down" class="h-8 px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition ${downActive ? "bg-rose-600 text-white border-rose-600" : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"}">
                    ${icon("thumbDown", 13)}<span>${v.down.length}</span>
                  </button>
                </div>
                <div class="flex items-center gap-1.5">
                  <button type="button" data-action="open-detail" data-id="${esc(p.id)}" class="h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500">
                    Info
                  </button>
                  <button type="button" data-action="open-swap" data-day="${esc(dayKey)}" data-idx="${idx}" class="h-8 px-2.5 rounded-lg bg-teal-50 dark:bg-teal-950 border border-teal-200 dark:border-teal-800 text-xs font-bold text-[#0F766E] dark:text-teal-300 flex items-center gap-1">
                    ${icon("swap", 13)}<span>Swap</span>
                  </button>
                </div>
              </div>

              ${isExp ? `
                <div class="px-4 py-3 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200/70 dark:border-slate-800 space-y-2.5 text-xs">
                  ${p.famous ? `<div><span class="font-bold text-[#0F766E] dark:text-teal-400 uppercase text-[10px]">Famous Menu / Activity:</span> <span class="font-medium">${esc(p.famous)}</span></div>` : ""}
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div><span class="font-bold text-slate-400 uppercase text-[10px]">Hours:</span> <span class="font-medium">${esc(p.hours || "Daylight")}</span></div>
                    <div><span class="font-bold text-slate-400 uppercase text-[10px]">Address:</span> <span class="font-medium">${esc(p.address || p.zone)}</span></div>
                  </div>
                  ${v.up.length || v.down.length ? `
                    <div class="text-[11px] text-slate-500">
                      ${v.up.length ? `<span class="text-teal-600 dark:text-teal-400 font-semibold">👍 ${esc(v.up.join(", "))}</span>` : ""}
                      ${v.down.length ? `<span class="ml-2 text-rose-600 font-semibold">👎 ${esc(v.down.join(", "))}</span>` : ""}
                    </div>
                  ` : ""}
                  <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div class="flex items-center gap-1.5">
                      <button type="button" data-action="move-stop" data-day="${esc(dayKey)}" data-idx="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""} class="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 font-semibold">Move Up</button>
                      <button type="button" data-action="move-stop" data-day="${esc(dayKey)}" data-idx="${idx}" data-dir="1" ${idx === stops.length - 1 ? "disabled" : ""} class="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 font-semibold">Move Down</button>
                    </div>
                    <button type="button" data-action="remove-stop" data-day="${esc(dayKey)}" data-idx="${idx}" class="h-8 px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 font-bold flex items-center gap-1">
                      ${icon("trash", 13)}<span>Remove</span>
                    </button>
                  </div>
                </div>
              ` : ""}
            </div>
          `;
        }).join("")}
      </div>

      <button type="button" data-action="open-swap" data-day="${esc(dayKey)}" data-idx="" class="w-full h-12 rounded-2xl border-2 border-dashed border-teal-600/40 dark:border-teal-500/40 text-[#0F766E] dark:text-teal-300 font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-teal-50/60 dark:hover:bg-teal-950/40 transition">
        ${icon("plus", 17)}<span>Add Stop to ${meta.label} (${meta.date})</span>
      </button>
    `;
    hydrateAllVisiblePhotos();
  }

  function selectDay(d) {
    activeDay = cleanInt(d, 1, 4, 1);
    expandedUid = null;
    renderPlanTab();
  }

  function setDay3Mode(mode) {
    state.day3Mode = mode === "snow" ? "snow" : "clear";
    saveState();
    renderPlanTab();
    if (isNainital()) {
      showToast(state.day3Mode === "snow" ? "Switched Day 3 to Snow/Fog Backup" : "Switched Day 3 to Clear Sky Naina Peak Trek");
    } else {
      showToast(state.day3Mode === "snow" ? "Switched Day 3 to Backup Plan" : "Switched Day 3 to Primary Plan");
    }
  }

  function toggleStopExpand(uid) {
    expandedUid = expandedUid === uid ? null : uid;
    renderPlanTab();
  }

  function voteStop(uid, dir) {
    if (dir !== "up" && dir !== "down") return;
    const cousin = getActiveCousin();
    if (!state.votes[uid]) state.votes[uid] = { up: [], down: [] };
    const v = state.votes[uid];
    const had = v[dir].includes(cousin);
    v.up = v.up.filter((x) => x !== cousin);
    v.down = v.down.filter((x) => x !== cousin);
    if (!had) v[dir].push(cousin);
    saveState();
    renderPlanTab();
  }

  function moveStop(dayKey, idx, delta) {
    const arr = state.days[dayKey];
    const target = idx + delta;
    if (!arr || target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    saveState();
    renderPlanTab();
  }

  function removeStop(dayKey, idx) {
    if (!state.days[dayKey] || idx < 0 || idx >= state.days[dayKey].length) return;
    state.days[dayKey].splice(idx, 1);
    saveState();
    renderPlanTab();
    showToast("Stop removed from itinerary");
  }

  // =========================================================================
  // 9. SMART SWAP / ADD STOP DRAWER
  // =========================================================================
  const SWAP_CATS = ["All", "Sightseeing", "Trek", "Temple", "Cafe", "Food", "Nature", "Heritage", "Experience"];

  function openSwapModal(dayKey, index) {
    if (!state.days[dayKey]) return;
    swapContext = { dayKey, index };
    swapCat = "All";
    const dayNum = String(dayKey).startsWith("3") ? 3 : Number(dayKey);
    const meta = getDayMeta(dayNum);
    const currentStop = index !== null ? state.days[dayKey][index] : null;
    const curPlace = currentStop ? getPlaceById(currentStop.placeId) : null;

    document.getElementById("swapModalTitle").textContent = index !== null
      ? `Swap "${curPlace ? curPlace.name : "Stop"}"`
      : `Add Stop to ${meta.label} (${meta.date})`;
    document.getElementById("swapModalSub").textContent = `Showing weekday closure warnings for ${meta.date}`;
    document.getElementById("swapSearchInput").value = "";

    document.getElementById("swapCatChips").innerHTML = SWAP_CATS.map((c) => `
      <button type="button" data-action="set-swap-cat" data-cat="${c}" data-swapcat="${c}" class="px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${c === "All" ? "bg-[#0F766E] text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"}">${c}</button>
    `).join("");

    document.getElementById("swapModal").classList.remove("hidden");
    renderSwapList();
  }

  function setSwapCat(cat) {
    if (!SWAP_CATS.includes(cat)) return;
    swapCat = cat;
    document.querySelectorAll("[data-swapcat]").forEach((btn) => {
      const act = btn.dataset.swapcat === cat;
      btn.className = `px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${act ? "bg-[#0F766E] text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"}`;
    });
    renderSwapList();
  }

  function renderSwapList() {
    if (!swapContext) return;
    const q = (document.getElementById("swapSearchInput").value || "").toLowerCase().trim();
    const dayNum = String(swapContext.dayKey).startsWith("3") ? 3 : Number(swapContext.dayKey);
    const curStop = swapContext.index !== null ? state.days[swapContext.dayKey][swapContext.index] : null;
    const curCost = curStop ? (Number(curStop.cost) || 0) : 0;

    const matches = getAllWikiPlaces().filter((p) => {
      if (swapCat !== "All" && p.cat !== swapCat) return false;
      if (q && !`${p.name} ${p.zone} ${p.cat} ${p.famous || ""} ${p.notes}`.toLowerCase().includes(q)) return false;
      return true;
    });

    document.getElementById("swapModalList").innerHTML = matches.map((p) => {
      const conflict = getClosureConflict(p, dayNum);
      const delta = p.cost - curCost;
      const deltaLabel = curStop
        ? (delta === 0 ? "Same cost" : delta > 0 ? `+₹${delta}/pp` : `-₹${Math.abs(delta)}/pp`)
        : (p.cost > 0 ? `₹${p.cost}/pp` : "Free");

      return `
        <div class="p-3 rounded-2xl border ${conflict ? "border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20" : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50"} flex items-center gap-3">
          ${renderArtwork(p, "w-16 h-16 rounded-xl")}
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-1.5">
              <h4 class="text-xs sm:text-sm font-extrabold truncate">${esc(p.name)}</h4>
            </div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${esc(p.zone)} · ${esc(p.cat)} · <span class="font-mono font-semibold">${deltaLabel}</span></div>
            ${conflict ? `<div class="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 text-[#E11D48] dark:text-rose-300 text-[10px] font-bold">${icon("alert", 11)} ${esc(conflict)}</div>` : ""}
          </div>
          <button type="button" data-action="apply-swap" data-id="${esc(p.id)}" class="h-9 px-3 rounded-xl ${conflict ? "bg-rose-600 text-white" : "bg-[#0F766E] text-white"} text-xs font-bold shrink-0">
            ${swapContext.index !== null ? "Use" : "Add"}
          </button>
        </div>
      `;
    }).join("");
    hydrateAllVisiblePhotos();
  }

  function applySwap(placeId) {
    if (!swapContext) return;
    const p = getPlaceById(placeId);
    if (!p) return;
    const { dayKey, index } = swapContext;
    if (index !== null && state.days[dayKey][index]) {
      const old = state.days[dayKey][index];
      state.days[dayKey][index] = {
        uid: old.uid,
        placeId: p.id,
        time: old.time,
        dur: old.dur,
        cost: p.cost,
        tip: p.notes
      };
      showToast(`Swapped to ${p.name}`);
    } else {
      state.days[dayKey].push({
        uid: "custom_" + Date.now(),
        placeId: p.id,
        time: "Flexible",
        dur: 60,
        cost: p.cost,
        tip: p.notes
      });
      showToast(`Added ${p.name}`);
    }
    saveState();
    closeModal("swapModal");
    renderPlanTab();
  }

  // =========================================================================
  // 10. TAB 2: WIKI
  // =========================================================================
  const WIKI_CATS = ["All", "Sightseeing", "Trek", "Temple", "Cafe", "Food", "Nature", "Heritage", "Walk", "Market", "Experience", "Stay", "Essential", "Closed/Alert"];

  function renderWikiTab() {
    const el = document.getElementById("tab-wiki");
    const places = getAllWikiPlaces();
    const city = getActiveCity();
    el.innerHTML = `
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold">${esc(city.name)} Places & Cafes</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">${places.length} spots${isNainital() ? " · winter closures, menus & guides" : " · curated & AI-added"}</p>
          </div>
          <button type="button" data-action="open-add-spot" class="h-9 px-3 rounded-xl brand-gradient text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0 shadow-xs">
            ${icon("sparkles", 13)}<span>+ Add Spot (AI)</span>
          </button>
        </div>

        <input id="wikiSearchInput" data-input-action="wiki-search" type="text" value="${esc(wikiQuery)}" placeholder="Search places, momos, lakes, closures, phone..." class="w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-[#0F766E]" />

        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          ${WIKI_CATS.map((c) => `
            <button type="button" data-action="set-wiki-cat" data-cat="${c}" class="px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${wikiCat === c ? "bg-[#0F766E] text-white shadow-xs" : "bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"}">${c}</button>
          `).join("")}
        </div>
        ${wikiCat === "Closed/Alert" ? `<div class="p-3 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">Showing spots with special alerts: permanently closed places to skip, strict weekday timing cutoffs, or advance-booking deadlines.</div>` : ""}

        <div id="wikiCardsGrid" class="grid grid-cols-1 sm:grid-cols-2 gap-3"></div>
      </div>
    `;
    renderWikiCardsOnly();
  }

  function renderWikiCardsOnly() {
    const grid = document.getElementById("wikiCardsGrid");
    if (!grid) return;
    const q = wikiQuery.toLowerCase().trim();
    const filtered = getAllWikiPlaces().filter((p) => {
      if (wikiCat === "Closed/Alert") {
        if (!(p.status.includes("Closed") || p.status.includes("Conflict") || p.status.includes("Verify") || p.status.includes("Book"))) return false;
      } else if (wikiCat !== "All" && p.cat !== wikiCat) {
        return false;
      }
      if (q && !`${p.name} ${p.zone} ${p.cat} ${p.address} ${p.famous || ""} ${p.notes} ${p.phone}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="col-span-full p-8 text-center text-sm text-slate-400 space-y-3"><p>No spots yet in ${esc(getActiveCity().name)} matching this filter.</p><button type="button" data-action="open-add-spot" class="h-9 px-4 rounded-xl brand-bg text-white text-xs font-bold inline-flex items-center gap-1.5">${icon("sparkles", 13)}<span>Add Spot with AI</span></button></div>`;
      return;
    }

    grid.innerHTML = filtered.map((p) => {
      const isAlert = p.status.includes("Closed") || p.status.includes("Conflict") || p.status.includes("Book");
      return `
        <div class="ig-card rounded-2xl bg-white dark:bg-[#111827] border ${p.status === "Closed Alert" ? "border-rose-300 dark:border-rose-800" : "border-slate-200/90 dark:border-slate-800"} overflow-hidden flex flex-col justify-between">
          <div data-action="open-detail" data-id="${esc(p.id)}" class="cursor-pointer">
            ${renderArtwork(p, "w-full h-44", true, false)}
            <div class="p-3.5 space-y-1.5">
              <div class="flex items-start justify-between gap-2">
                <h3 class="text-sm font-extrabold leading-snug">${esc(p.name)}</h3>
                <span class="font-mono text-xs font-bold shrink-0 brand-text">${p.cost > 0 ? "₹" + p.cost : "Free"}</span>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${p.status === "Closed Alert" ? "bg-rose-100 text-[#E11D48] dark:bg-rose-950 dark:text-rose-300" : isAlert ? "bg-amber-100 text-[#D97706] dark:bg-amber-950 dark:text-amber-300" : "brand-soft brand-text"}">${esc(formatStatusLabel(p.status))}</span>
                ${p.isCustom ? `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">Added Spot</span>` : ""}
                ${p.closedDay && p.closedDay !== "None" && p.closedDay !== "Closed" ? `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">Closed ${esc(p.closedDay)}</span>` : ""}
              </div>
              <p class="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">${esc(p.famous || p.notes)}</p>
            </div>
          </div>
          <div class="px-3.5 py-2.5 bg-slate-50/70 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <button type="button" data-action="open-detail" data-id="${esc(p.id)}" class="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-[#0F766E]">Full Intel →</button>
            <button type="button" data-action="quick-add" data-id="${esc(p.id)}" class="h-8 px-3 rounded-xl brand-bg text-white text-xs font-bold flex items-center gap-1">
              ${icon("plus", 13)}<span>Add Day ${activeDay}</span>
            </button>
          </div>
        </div>
      `;
    }).join("");
    hydrateAllVisiblePhotos();
  }

  function quickAddToActiveDay(placeId) {
    const p = getPlaceById(placeId);
    if (!p) return;
    const conflict = getClosureConflict(p, activeDay);
    const dayKey = getActiveDayKey(activeDay);
    state.days[dayKey].push({
      uid: "wiki_" + Date.now(),
      placeId: p.id,
      time: "Flexible",
      dur: 60,
      cost: p.cost,
      tip: p.notes
    });
    saveState();
    showToast(conflict ? `Added to Day ${activeDay} (⚠️ ${conflict})` : `Added ${p.name} to Day ${activeDay}`);
  }

  function openDetailModal(placeId) {
    const p = getPlaceById(placeId);
    if (!p) return;
    const city = getActiveCity();
    const meta = getDayMeta(activeDay);
    const mapsUrl = p.sourceUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + " " + (p.address || city.name))}`;

    document.getElementById("detailModalBody").innerHTML = `
      ${renderArtwork(p, "w-full aspect-[16/9] rounded-2xl", true, true)}

      <div class="space-y-1.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-[#0F766E] dark:bg-teal-950 dark:text-teal-300">${esc(formatStatusLabel(p.status))}</span>
          ${p.isCustom ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">Community / AI Spot</span>` : ""}
          ${p.closedDay && p.closedDay !== "None" ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-[#E11D48] dark:bg-rose-950 dark:text-rose-300">Closed: ${esc(p.closedDay)}</span>` : ""}
        </div>
        <h2 class="text-lg font-extrabold leading-tight">${esc(p.name)}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">${esc(p.address || p.zone)}</p>
      </div>

      <div class="grid grid-cols-2 gap-2.5 text-xs">
        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <div class="text-[10px] font-bold uppercase text-slate-400">Hours</div>
          <div class="font-bold mt-0.5">${esc(p.hours || "Daylight")}</div>
        </div>
        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <div class="text-[10px] font-bold uppercase text-slate-400">Est. Cost / Person</div>
          <div class="font-mono font-extrabold text-sm text-[#0F766E] dark:text-teal-400 mt-0.5">${p.cost > 0 ? "₹" + p.cost + " / pp" : "Free Entry"}</div>
        </div>
      </div>

      ${p.famous ? `
        <div class="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 space-y-1">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#D97706] dark:text-amber-300">Famous Menu, Dishes & Activities</div>
          <p class="text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100">${esc(p.famous)}</p>
        </div>
      ` : ""}

      <div class="p-3.5 rounded-2xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-800/50 space-y-1">
        <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E] dark:text-teal-300">${isNainital() ? "January 2027 Field Notes & Alerts" : "Field Notes & Alerts"}</div>
        <p class="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">${esc(p.notes || "Verified by group.")}</p>
      </div>

      <div class="flex flex-wrap gap-2 pt-1">
        <a href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer" class="flex-1 h-11 px-4 rounded-xl brand-bg text-white text-xs font-bold flex items-center justify-center gap-1.5">
          ${icon("pin", 15)}<span>Open in Google Maps</span>${icon("external", 13)}
        </a>
        ${p.phone ? `
          <a href="${esc(sanitizeTel(p.phone))}" class="h-11 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5">
            ${icon("phone", 15)}<span>${esc(p.phone)}</span>
          </a>
        ` : ""}
        <button type="button" data-action="quick-add-close-detail" data-id="${esc(p.id)}" class="w-full h-11 rounded-xl border border-teal-600 text-[#0F766E] dark:text-teal-300 text-xs font-extrabold flex items-center justify-center gap-1.5">
          ${icon("plus", 15)}<span>Add to Day ${activeDay} (${esc(meta.date)})</span>
        </button>
      </div>
    `;
    document.getElementById("detailModal").classList.remove("hidden");
    hydrateAllVisiblePhotos();
  }

  // =========================================================================
  // 10B. AI + MANUAL SPOT / CAFE INGESTION MODAL
  // =========================================================================
  function openAddSpotModal() {
    const body = document.getElementById("addSpotModalBody");
    if (!body) return;
    const city = getActiveCity();
    const catOptions = ["Cafe", "Food", "Sightseeing", "Trek", "Temple", "Nature", "Heritage", "Walk", "Market", "Experience", "Stay", "Essential"];
    const closedOptions = ["None", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Closed"];

    body.innerHTML = `
      <div class="p-3.5 rounded-2xl brand-soft border space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold brand-text flex items-center gap-1.5">${icon("sparkles", 14)}<span>AI Quick-Fill (${esc(city.name)})</span></span>
          <span class="text-[10px] font-mono text-slate-500">Gemini Search</span>
        </div>
        <div class="flex gap-2">
          <input id="aiSpotQuery" type="text" maxlength="280" placeholder="Google Maps link or place name..." class="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs" />
          <button id="aiEnrichBtn" type="button" data-action="ai-enrich-spot" class="h-10 px-3.5 rounded-xl brand-gradient text-white text-xs font-extrabold shrink-0">Auto-Fill</button>
        </div>
        <p id="aiEnrichStatus" class="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">Paste a Google Maps URL, Zomato link, or cafe name and tap Auto-Fill — AI checks live hours, cost & menu via your private Sheet.</p>
      </div>

      <form data-submit-action="add-spot" class="space-y-3 text-xs">
        <input id="spotSourceUrl" type="hidden" value="" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label class="text-[10px] font-bold uppercase text-slate-400">Spot / Cafe Name *</label>
            <input id="spotName" type="text" maxlength="90" required placeholder="e.g. Sakley's Restaurant" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          </div>
          <div>
            <label class="text-[10px] font-bold uppercase text-slate-400">Category</label>
            <select id="spotCat" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
              ${catOptions.map((c) => `<option value="${c}">${c}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="text-[10px] font-bold uppercase text-slate-400">Zone / Area</label>
            <input id="spotZone" type="text" maxlength="48" placeholder="${esc(city.name)}" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          </div>
          <div>
            <label class="text-[10px] font-bold uppercase text-slate-400">Est. Cost / Person (₹)</label>
            <input id="spotCost" type="number" min="0" max="100000" value="0" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="text-[10px] font-bold uppercase text-slate-400">Timings / Hours</label>
            <input id="spotHours" type="text" maxlength="80" placeholder="9:00 AM–10:00 PM" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          </div>
          <div>
            <label class="text-[10px] font-bold uppercase text-slate-400">Closed Day</label>
            <select id="spotClosedDay" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
              ${closedOptions.map((d) => `<option value="${d}">${d === "None" ? "Open All Days" : d}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label class="text-[10px] font-bold uppercase text-slate-400">Phone (Optional)</label>
            <input id="spotPhone" type="text" maxlength="24" placeholder="+91 ..." class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono" />
          </div>
          <div>
            <label class="text-[10px] font-bold uppercase text-slate-400">Address / Landmark</label>
            <input id="spotAddress" type="text" maxlength="140" placeholder="Near Mall Road..." class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
          </div>
        </div>

        <div>
          <label class="text-[10px] font-bold uppercase text-slate-400">Famous Menu / Activities</label>
          <input id="spotFamous" type="text" maxlength="300" placeholder="Hot chocolate, woodfired pizza, sunset view..." class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
        </div>

        <div>
          <label class="text-[10px] font-bold uppercase text-slate-400">Traveler Notes / Warnings</label>
          <textarea id="spotNotes" rows="2" maxlength="360" placeholder="Best time to visit, booking tips, parking..." class="mt-1 w-full p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"></textarea>
        </div>

        <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <input id="spotAddToDay" type="checkbox" checked class="w-4 h-4 accent-[#0F766E] rounded" />
          <span>Also add directly to Day ${activeDay} itinerary</span>
        </label>

        <button type="submit" class="w-full h-11 rounded-xl brand-bg text-white text-xs font-extrabold">Save Spot to ${esc(city.name)} & Sync</button>
      </form>
    `;
    document.getElementById("addSpotModal").classList.remove("hidden");
  }

  async function enrichSpotWithAI() {
    const queryEl = document.getElementById("aiSpotQuery");
    const statusEl = document.getElementById("aiEnrichStatus");
    const btn = document.getElementById("aiEnrichBtn");
    const q = cleanStr(queryEl ? queryEl.value : "", 280, "");
    if (!q) {
      if (statusEl) statusEl.textContent = "Enter a Google Maps URL or place name first.";
      return;
    }
    const url = cleanStr(state.sheetUrl || portalMeta.sheetUrl, 300, "");
    if (!isValidAppsScriptUrl(url)) {
      if (statusEl) statusEl.textContent = "Connect your private Trip Planner Apps Script URL in Sync first (or fill the form manually below).";
      showToast("Connect Google Sheet URL in Sync for AI Auto-Fill");
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = "Searching..."; }
    if (statusEl) statusEl.textContent = "Asking Gemini AI via your private Apps Script + Google Search...";

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "enrichSpot",
          pin: portalMeta.accessPin || "",
          city: getActiveCity().module,
          query: q
        })
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const txt = await res.text();
      const data = safeJsonParse(txt);
      if (!isPlainObject(data) || data.ok === false || !isPlainObject(data.spot)) {
        const errMsg = (isPlainObject(data) && cleanStr(data.error, 140, "")) || "AI could not enrich this query.";
        if (statusEl) statusEl.textContent = errMsg;
        showToast(errMsg);
        return;
      }

      const sp = sanitizePlace({
        ...data.spot,
        sourceUrl: /^https:\/\//i.test(q) ? q : (data.spot.sourceUrl || "")
      });
      if (!sp) throw new Error("Empty spot data");

      document.getElementById("spotName").value = sp.name;
      document.getElementById("spotCat").value = sp.cat;
      document.getElementById("spotZone").value = sp.zone;
      document.getElementById("spotCost").value = String(sp.cost || 0);
      document.getElementById("spotHours").value = sp.hours;
      document.getElementById("spotClosedDay").value = sp.closedDay;
      document.getElementById("spotPhone").value = sp.phone;
      document.getElementById("spotAddress").value = sp.address;
      document.getElementById("spotFamous").value = sp.famous;
      document.getElementById("spotNotes").value = sp.notes;
      document.getElementById("spotSourceUrl").value = sp.sourceUrl || "";
      if (statusEl) statusEl.textContent = "AI formatted spot accurately! Review any field below and tap Save Spot.";
      showToast("AI Auto-Filled spot details!");
    } catch (err) {
      if (statusEl) statusEl.textContent = "Could not reach AI endpoint — check Sync PIN/script or fill manually below.";
      showToast("AI Auto-Fill failed — manual entry ready");
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Auto-Fill"; }
    }
  }

  function saveCustomSpot(e) {
    e.preventDefault();
    const city = getActiveCity();
    const spot = sanitizePlace({
      id: "spot_" + Date.now(),
      name: document.getElementById("spotName").value,
      cat: document.getElementById("spotCat").value,
      zone: document.getElementById("spotZone").value || city.name,
      cost: document.getElementById("spotCost").value,
      hours: document.getElementById("spotHours").value,
      closedDay: document.getElementById("spotClosedDay").value,
      phone: document.getElementById("spotPhone").value,
      address: document.getElementById("spotAddress").value,
      famous: document.getElementById("spotFamous").value,
      notes: document.getElementById("spotNotes").value,
      sourceUrl: document.getElementById("spotSourceUrl").value,
      status: "Verified"
    });
    if (!spot) {
      showToast("Enter a valid spot name");
      return;
    }

    state.customPlaces = Array.isArray(state.customPlaces) ? state.customPlaces : [];
    state.customPlaces.unshift(spot);

    const addDayEl = document.getElementById("spotAddToDay");
    if (addDayEl && addDayEl.checked) {
      const dk = getActiveDayKey(activeDay);
      state.days[dk].push({
        uid: "cust_" + Date.now(),
        placeId: spot.id,
        time: "Flexible",
        dur: 60,
        cost: spot.cost,
        tip: spot.notes || spot.famous
      });
    }

    saveState();
    closeModal("addSpotModal");
    renderAll();
    showToast(`Saved ${spot.name} to ${city.name}!`);
  }

  // =========================================================================
  // 11. TAB 3: COUSIN TRIP ROOM NOTES
  // =========================================================================
  const NOTE_TAGS = ["All", "Deadline", "Alert", "Question", "Idea"];

  function renderNotesTab() {
    const el = document.getElementById("tab-notes");
    const cousin = getActiveCousin();
    const filtered = state.notes.filter((n) => noteFilter === "All" || n.tag === noteFilter);

    el.innerHTML = `
      <div class="space-y-4">
        <div>
          <h2 class="text-base sm:text-lg font-extrabold">${esc(getActiveCity().name)} · Cousin Trip Room</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Posting as <span class="font-bold brand-text">${esc(cousin)}</span> · Queryable rows in <span class="font-mono">_Notes</span> (${esc(getActiveCity().id)})</p>
        </div>

        <form data-submit-action="add-note" class="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-2.5">
          <div class="grid grid-cols-2 gap-2">
            <select id="newNoteTag" class="h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold border border-slate-200 dark:border-slate-700">
              <option value="Idea">💡 Idea</option>
              <option value="Question">❓ Question</option>
              <option value="Alert">⚠️ Alert</option>
              <option value="Deadline">⏰ Deadline</option>
            </select>
            <select id="newNoteScope" class="h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold border border-slate-200 dark:border-slate-700">
              <option value="All Days">All Days</option>
              ${[1, 2, 3, 4].map((d) => {
                const m = getDayMeta(d);
                return `<option value="${esc(m.label + " · " + m.date)}">${esc(m.label + " · " + m.date)}</option>`;
              }).join("")}
            </select>
          </div>
          <div class="flex gap-2">
            <input id="newNoteText" type="text" maxlength="500" required placeholder="Drop a note for the cousins..." class="flex-1 h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:border-[#0F766E]" />
            <button type="submit" class="h-11 px-4 rounded-xl bg-[#0F766E] text-white text-xs font-extrabold shrink-0">Post</button>
          </div>
        </form>

        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          ${NOTE_TAGS.map((t) => `
            <button type="button" data-action="set-note-filter" data-filter="${t}" class="px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${noteFilter === t ? "bg-[#0F766E] text-white" : "bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"}">${t}</button>
          `).join("")}
        </div>

        <div class="space-y-2.5">
          ${filtered.map((n) => {
            const liked = (n.likes || []).includes(cousin);
            const tagStyle = n.tag === "Deadline" ? "bg-rose-100 text-[#E11D48] dark:bg-rose-950 dark:text-rose-300" :
                             n.tag === "Alert" ? "bg-amber-100 text-[#D97706] dark:bg-amber-950 dark:text-amber-300" :
                             "bg-teal-50 text-[#0F766E] dark:bg-teal-950 dark:text-teal-300";
            return `
              <div class="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ${n.resolved ? "opacity-60" : ""} space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${tagStyle}">${esc(n.tag)}</span>
                    <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${esc(n.scope)}</span>
                  </div>
                  <span class="text-[11px] font-bold text-slate-400">by ${esc(n.author)}</span>
                </div>
                <p class="text-xs sm:text-sm leading-relaxed ${n.resolved ? "line-through" : ""}">${esc(n.text)}</p>
                <div class="flex items-center justify-between pt-1">
                  <button type="button" data-action="toggle-note-like" data-id="${esc(n.id)}" class="h-8 px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 ${liked ? "bg-teal-600 text-white border-teal-600" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"}">
                    ${icon("thumbUp", 12)}<span>${(n.likes || []).length}</span>
                  </button>
                  <button type="button" data-action="toggle-note-resolved" data-id="${esc(n.id)}" class="h-8 px-2.5 rounded-lg text-xs font-bold ${n.resolved ? "text-teal-600" : "text-slate-500 hover:text-slate-800"}">
                    ${n.resolved ? "Reopen" : "✓ Mark Done"}
                  </button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function addNote(e) {
    e.preventDefault();
    const input = document.getElementById("newNoteText");
    const text = cleanStr(input.value, 500, "");
    if (!text) return;
    const tagVal = document.getElementById("newNoteTag").value;
    const scopeVal = cleanStr(document.getElementById("newNoteScope").value, 40, "All Days");
    state.notes.unshift({
      id: "note_" + Date.now(),
      author: getActiveCousin(),
      tag: NOTE_TAGS.includes(tagVal) ? tagVal : "Idea",
      scope: scopeVal,
      text,
      resolved: false,
      likes: [],
      ts: "Now"
    });
    saveState();
    renderNavs();
    renderNotesTab();
    showToast("Note posted to Cousin Room");
  }

  function toggleNoteLike(id) {
    const n = state.notes.find((x) => x.id === id);
    if (!n) return;
    const c = getActiveCousin();
    n.likes = n.likes || [];
    if (n.likes.includes(c)) n.likes = n.likes.filter((x) => x !== c);
    else n.likes.push(c);
    saveState();
    renderNotesTab();
  }

  function toggleNoteResolved(id) {
    const n = state.notes.find((x) => x.id === id);
    if (!n) return;
    n.resolved = !n.resolved;
    saveState();
    renderNavs();
    renderNotesTab();
  }

  // =========================================================================
  // 12. TAB 4: BUDGET 4-WAY SPLIT + PACKING CHECKLIST
  // =========================================================================
  function renderBudgetTab() {
    const el = document.getElementById("tab-budget");
    const totalGroup = state.budget.reduce((acc, b) => acc + (Number(b.total) || 0), 0);
    const perPerson = Math.round(totalGroup / 4);
    const donePack = state.packing.filter((p) => p.done).length;

    const paidMap = Object.create(null);
    state.cousins.forEach((c) => { paidMap[c] = 0; });
    let assignedTotal = 0;
    state.budget.forEach((b) => {
      if (!b.paidBy) return;
      const amt = Number(b.total) || 0;
      assignedTotal += amt;
      if (paidMap[b.paidBy] === undefined) paidMap[b.paidBy] = 0;
      paidMap[b.paidBy] += amt;
    });
    const assignedShare = Math.round(assignedTotal / 4);

    el.innerHTML = `
      <div class="space-y-5">
        <div class="p-4 rounded-2xl bg-gradient-to-br from-[#0F766E] to-teal-900 text-white shadow-md space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-teal-100">4-Cousin Trip Budget</span>
            <span class="px-2.5 py-0.5 rounded-full bg-white/15 font-mono text-[11px] font-bold">Split ÷ 4</span>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <div class="text-[11px] text-teal-100">Total Group Est.</div>
              <div class="text-2xl font-mono font-extrabold">₹${totalGroup.toLocaleString("en-IN")}</div>
            </div>
            <div>
              <div class="text-[11px] text-teal-100">Per Cousin Share</div>
              <div class="text-2xl font-mono font-extrabold text-amber-300">₹${perPerson.toLocaleString("en-IN")}</div>
            </div>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-white/15 text-[11px]">
            ${state.cousins.map((c) => {
              const net = (paidMap[c] || 0) - assignedShare;
              const statusTxt = assignedTotal === 0
                ? "Paid ₹0"
                : (net >= 0 ? `Gets ₹${net.toLocaleString("en-IN")}` : `Owes ₹${Math.abs(net).toLocaleString("en-IN")}`);
              const statusCls = assignedTotal === 0 ? "text-teal-100" : (net >= 0 ? "text-emerald-300" : "text-amber-200");
              return `<div class="p-2 rounded-xl bg-black/20">
                <div class="font-bold truncate">${esc(c)}</div>
                <div class="font-mono text-[10px] ${statusCls}">
                  ${statusTxt}
                </div>
              </div>`;
            }).join("")}
          </div>
        </div>

        <div class="space-y-2.5">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-extrabold">Expense Breakdown (Tap Amount to Edit)</h3>
          </div>
          ${state.budget.map((b, idx) => `
            <div class="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs sm:text-sm font-extrabold">${esc(b.category)}</div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400">${esc(b.note || "")}</div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <span class="text-xs font-mono text-slate-400">₹</span>
                  <input type="number" min="0" max="10000000" value="${cleanInt(b.total, 0, 10000000, 0)}" data-change-action="budget-amount" data-idx="${idx}" class="w-24 h-9 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-xs font-bold text-right border border-slate-200 dark:border-slate-700" />
                </div>
              </div>
              <div class="flex items-center justify-between pt-1 text-xs">
                <div class="flex items-center gap-1.5">
                  <span class="text-slate-400 text-[11px]">Paid by:</span>
                  <select data-change-action="budget-payer" data-idx="${idx}" class="h-7 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">
                    <option value="" ${!b.paidBy ? "selected" : ""}>Unassigned</option>
                    ${state.cousins.map((c) => `<option value="${esc(c)}" ${b.paidBy === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
                  </select>
                </div>
                <button type="button" data-action="toggle-budget-settled" data-idx="${idx}" class="h-7 px-2.5 rounded-lg text-[11px] font-bold ${b.settled ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"}">
                  ${b.settled ? "✓ Settled" : "Mark Settled"}
                </button>
              </div>
            </div>
          `).join("")}

          <form data-submit-action="add-expense" class="p-3 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-2">
            <input id="newExpCat" type="text" maxlength="80" required placeholder="New expense (e.g. Bonfire / Paragliding)" class="flex-1 h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs" />
            <div class="flex gap-2">
              <input id="newExpAmt" type="number" required min="1" max="10000000" placeholder="₹ Total" class="w-28 h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono text-xs" />
              <button type="submit" class="h-10 px-4 rounded-xl bg-[#0F766E] text-white text-xs font-bold shrink-0">Add</button>
            </div>
          </form>
        </div>

        <div class="space-y-2.5 pt-2">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-extrabold">January Packing & Deadlines</h3>
            <span class="font-mono text-xs font-bold text-[#0F766E] dark:text-teal-400">${donePack}/${state.packing.length} Ready</span>
          </div>

          <div class="space-y-2">
            ${state.packing.map((item, idx) => `
              <label class="p-3 rounded-2xl bg-white dark:bg-[#111827] border ${item.cat === "Deadline" && !item.done ? "border-amber-300 dark:border-amber-800" : "border-slate-200 dark:border-slate-800"} flex items-center gap-3 cursor-pointer">
                <input type="checkbox" ${item.done ? "checked" : ""} data-change-action="toggle-packing" data-idx="${idx}" class="w-5 h-5 rounded accent-[#0F766E] shrink-0" />
                <div class="flex-1 min-w-0">
                  <div class="text-xs sm:text-sm font-semibold ${item.done ? "line-through text-slate-400" : ""}">${esc(item.text)}</div>
                  <span class="text-[10px] font-bold uppercase ${item.cat === "Deadline" ? "text-[#D97706]" : "text-slate-400"}">${esc(item.cat)}</span>
                </div>
              </label>
            `).join("")}
          </div>

          <form data-submit-action="add-packing" class="flex gap-2">
            <input id="newPackText" type="text" maxlength="160" required placeholder="Add packing or booking item..." class="flex-1 h-11 px-3.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-xs" />
            <button type="submit" class="h-11 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold">Add</button>
          </form>
        </div>
      </div>
    `;
  }

  function updateBudgetAmount(idx, val) {
    if (!state.budget[idx]) return;
    state.budget[idx].total = cleanInt(val, 0, 10000000, 0);
    saveState();
    renderBudgetTab();
  }

  function updateBudgetPayer(idx, payer) {
    if (!state.budget[idx]) return;
    state.budget[idx].paidBy = cleanStr(payer, 24, "");
    saveState();
    renderBudgetTab();
  }

  function toggleBudgetSettled(idx) {
    if (!state.budget[idx]) return;
    state.budget[idx].settled = !state.budget[idx].settled;
    saveState();
    renderBudgetTab();
  }

  function addExpense(e) {
    e.preventDefault();
    const cat = cleanStr(document.getElementById("newExpCat").value, 80, "");
    const amt = cleanInt(document.getElementById("newExpAmt").value, 0, 10000000, 0);
    if (!cat || amt <= 0) return;
    state.budget.push({ id: "b_" + Date.now(), category: cat, total: amt, paidBy: getActiveCousin(), settled: false, note: "Added by " + getActiveCousin() });
    saveState();
    renderBudgetTab();
    showToast("Expense added");
  }

  function togglePacking(idx) {
    if (!state.packing[idx]) return;
    state.packing[idx].done = !state.packing[idx].done;
    saveState();
    renderBudgetTab();
  }

  function addPackingItem(e) {
    e.preventDefault();
    const text = cleanStr(document.getElementById("newPackText").value, 160, "");
    if (!text) return;
    state.packing.push({ id: "p_" + Date.now(), text, cat: "Gear", done: false });
    saveState();
    renderBudgetTab();
  }

  // =========================================================================
  // 13. TAB 5: MULTI-DB RELATIONAL SYNC, QUERY ENGINE & PRIVATE AI APPS SCRIPT
  // =========================================================================
  const APPS_SCRIPT_CODE = `var BUILTIN_NAINITAL_IDS = {
  dehradun_drive: 1, hotel_base: 1, dehradun_return: 1, naini_lake: 1, naina_devi: 1,
  mall_road: 1, thf_lakehouse: 1, luckies_cafe: 1, snow_view: 1, zoo: 1, anupam: 1,
  eco_caves: 1, aries_observatory: 1, zoobys: 1, naina_peak: 1, cafe_chica: 1,
  st_john: 1, hanuman_garhi: 1, cafe_lakeside: 1, himalaya_darshan: 1, pangot: 1,
  sariyatal: 1, woodland_waterfall: 1, raj_bhawan: 1, kainchi_dham: 1, iheart_cafe: 1, bhimtal: 1
};

function jsonOut_(obj) {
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
        obj[h] = safeParseJson_(cell, h.indexOf("meta") !== -1 ? {} : []);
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
    return sh;
  }
  return sh;
}

function writePartitionedTable_(ss, sheetName, defaultHeaders, cityId, newObjs) {
  var sh = ensureSheetHeaders_(ss, sheetName, defaultHeaders);
  var vals = sh.getDataRange().getValues();
  var headers = vals[0].map(function (h) { return String(h || "").trim(); });
  if (!headers.length || !headers[0]) headers = defaultHeaders.slice();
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
  if (all.length > 0) {
    sh.getRange(1, 1, all.length, headers.length).setValues(all);
  }
}

function upsertRowById_(ss, sheetName, defaultHeaders, cityId, obj) {
  var sh = ensureSheetHeaders_(ss, sheetName, defaultHeaders);
  var vals = sh.getDataRange().getValues();
  var headers = vals[0].map(function (h) { return String(h || "").trim(); });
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

function upsertPlacesPartition_(ss, cityId, placesList) {
  var headers = ["city_id", "id", "name", "cat", "zone", "rating", "closedDay", "hours", "cost", "phone", "address", "status", "famous", "notes", "sourceUrl"];
  for (var i = 0; i < (placesList || []).length; i++) {
    upsertRowById_(ss, "_Places", headers, cityId, placesList[i]);
  }
}

function readCities_(ss) {
  var q = readTableObjects_(ss, "_Cities", "");
  return q.rows.map(function (r) {
    var cid = String(r.city_id || r.id || "").toLowerCase();
    var cname = String(r.city_name || r.name || cid);
    return {
      city_id: cid,
      id: cid,
      city_name: cname,
      name: cname,
      module: cname,
      dates: String(r.dates || "Flexible"),
      subtitle: String(r.subtitle || "4 Cousins"),
      cousins: Array.isArray(r.cousins_json) ? r.cousins_json : null,
      dayMeta: r.day_meta_json && typeof r.day_meta_json === "object" ? r.day_meta_json : null,
      day3_mode: String(r.day3_mode || "clear"),
      updated_at: r.updated_at || 0
    };
  }).filter(function (c) { return !!c.id; });
}

function upsertCityRegistry_(ss, cityId, cm, st, nowVal) {
  var headers = ["city_id", "city_name", "dates", "subtitle", "cousins_json", "day_meta_json", "day3_mode", "active", "updated_at"];
  upsertRowById_(ss, "_Cities", headers, cityId, {
    city_id: cityId,
    city_name: (cm && (cm.city_name || cm.name)) || cityId.charAt(0).toUpperCase() + cityId.slice(1),
    dates: (cm && cm.dates) || "Flexible",
    subtitle: (cm && cm.subtitle) || "4 Cousins",
    cousins_json: (st && st.cousins) || ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"],
    day_meta_json: (cm && cm.dayMeta) || {},
    day3_mode: (st && st.day3Mode) || "clear",
    active: true,
    updated_at: nowVal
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
  var placesQ = readTableObjects_(ss, "_Places", cityId);
  var itinQ = readTableObjects_(ss, "_Itinerary", cityId);
  var notesQ = readTableObjects_(ss, "_Notes", cityId);
  var budgetQ = readTableObjects_(ss, "_Budget", cityId);
  var packQ = readTableObjects_(ss, "_Packing", cityId);

  var counts = {
    places: placesQ.rows.length,
    stops: itinQ.rows.length,
    notes: notesQ.rows.length,
    budget: budgetQ.rows.length,
    packing: packQ.rows.length
  };

  if (counts.stops + counts.notes + counts.budget + counts.packing + counts.places === 0) {
    return { state: null, counts: counts };
  }

  var days = { "1": [], "2": [], "3_clear": [], "3_snow": [], "4": [] };
  var votes = {};
  itinQ.rows.sort(function (a, b) { return (Number(a.slot_order) || 0) - (Number(b.slot_order) || 0); });
  for (var j = 0; j < itinQ.rows.length; j++) {
    var s = itinQ.rows[j];
    var dk = String(s.day_key || "1");
    if (!days[dk]) continue;
    var uid = String(s.uid || ("s_" + j));
    days[dk].push({
      uid: uid,
      placeId: String(s.place_id || ""),
      time: String(s.time || "Flexible"),
      dur: Number(s.dur) || 60,
      cost: Number(s.cost) || 0,
      tip: String(s.tip || "")
    });
    var up = Array.isArray(s.votes_up_json) ? s.votes_up_json : [];
    var down = Array.isArray(s.votes_down_json) ? s.votes_down_json : [];
    if (up.length || down.length) votes[uid] = { up: up, down: down };
  }

  var customPlaces = [];
  for (var p = 0; p < placesQ.rows.length; p++) {
    var pr = placesQ.rows[p];
    if (cityId === "nainital" && BUILTIN_NAINITAL_IDS[String(pr.id)]) continue;
    if (pr.id && pr.name) {
      customPlaces.push({
        id: String(pr.id),
        name: String(pr.name),
        cat: String(pr.cat || "Cafe"),
        zone: String(pr.zone || ""),
        rating: pr.rating !== "" && pr.rating !== null ? Number(pr.rating) : null,
        closedDay: String(pr.closedDay || "None"),
        hours: String(pr.hours || ""),
        cost: Number(pr.cost) || 0,
        phone: String(pr.phone || ""),
        address: String(pr.address || ""),
        status: String(pr.status || "Verified"),
        famous: String(pr.famous || ""),
        notes: String(pr.notes || ""),
        sourceUrl: String(pr.sourceUrl || ""),
        isCustom: true
      });
    }
  }

  var stateObj = {
    updatedAt: (cityRow && cityRow.updated_at) || Date.now(),
    cousins: (cityRow && cityRow.cousins) || ["Cousin 1", "Cousin 2", "Cousin 3", "Cousin 4"],
    day3Mode: (cityRow && cityRow.day3_mode) || "clear",
    customPlaces: customPlaces,
    days: days,
    votes: votes,
    notes: notesQ.rows.map(function (n) {
      return {
        id: String(n.id || ""),
        author: String(n.author || "Cousin"),
        tag: String(n.tag || "Idea"),
        scope: String(n.scope || "All Days"),
        text: String(n.text || ""),
        resolved: String(n.resolved).toUpperCase() === "TRUE" || n.resolved === true,
        likes: Array.isArray(n.likes_json) ? n.likes_json : [],
        ts: String(n.ts || "Now")
      };
    }),
    budget: budgetQ.rows.map(function (b) {
      return {
        id: String(b.id || ""),
        category: String(b.category || ""),
        total: Number(b.total) || 0,
        paidBy: String(b.paidBy || ""),
        settled: String(b.settled).toUpperCase() === "TRUE" || b.settled === true,
        note: String(b.note || "")
      };
    }),
    packing: packQ.rows.map(function (pk) {
      return {
        id: String(pk.id || ""),
        cat: String(pk.cat || "Gear"),
        text: String(pk.text || ""),
        done: String(pk.done).toUpperCase() === "TRUE" || pk.done === true
      };
    })
  };
  return { state: stateObj, counts: counts };
}

function enrichSpotWithGemini_(query, city) {
  var apiKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
  if (!apiKey) {
    return { ok: false, error: "Set GEMINI_API_KEY in Apps Script Project Settings -> Script Properties." };
  }
  var payload = {
    model: "gemini-4-hydrogen",
    input: "Research and return accurate verified details for this spot or cafe in " + city + ": " + query + ". Fill hours, est. cost per person in INR (integer), phone if available, exact address, famous dishes or activities, and practical notes or closedDay (None, Mon, Tue, Wed, Thu, Fri, Sat, Sun, or Closed).",
    tools: [{ type: "google_search" }, { type: "url_context" }],
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          name: { type: "string" },
          cat: { type: "string" },
          zone: { type: "string" },
          rating: { type: "number" },
          closedDay: { type: "string" },
          hours: { type: "string" },
          cost: { type: "integer" },
          phone: { type: "string" },
          address: { type: "string" },
          status: { type: "string" },
          famous: { type: "string" },
          notes: { type: "string" }
        },
        required: ["name", "cat", "zone", "hours", "cost", "address", "famous", "notes"]
      }
    }
  };
  var resp = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "post",
    contentType: "application/json",
    headers: { "x-goog-api-key": apiKey, "Api-Revision": "2026-05-20" },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  if (resp.getResponseCode() >= 400) {
    return { ok: false, error: "Gemini API HTTP " + resp.getResponseCode() };
  }
  var data = JSON.parse(resp.getContentText());
  var rawText = "";
  var outputs = data && data.outputs ? data.outputs : [];
  for (var i = outputs.length - 1; i >= 0; i--) {
    var stp = outputs[i];
    if (stp.type === "model_output" || stp.role === "model" || !stp.type) {
      if (typeof stp.text === "string" && stp.text) { rawText = stp.text; break; }
      if (Array.isArray(stp.content)) {
        for (var j = 0; j < stp.content.length; j++) {
          if (stp.content[j].type === "text" && stp.content[j].text) {
            rawText = stp.content[j].text;
            break;
          }
        }
      }
      if (rawText) break;
    }
  }
  if (!rawText) return { ok: false, error: "Gemini returned no text output" };
  return { ok: true, spot: JSON.parse(rawText) };
}

function doGet(e) {
  if (!checkPin_(e, null)) {
    return jsonOut_({ ok: false, error: "Access PIN required or invalid" });
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var cityId = getCityId_(e, null);
  var action = (e && e.parameter && e.parameter.action) || "pull";
  var table = e && e.parameter && e.parameter.table ? String(e.parameter.table) : "";

  if (action === "query" && table) {
    var q = readTableObjects_(ss, table, table === "_Schema" || table === "_Cities" || table === "_Theme" ? "" : cityId);
    return jsonOut_({
      ok: true,
      db_mode: "relational",
      table: table,
      city_id: cityId,
      count: q.rows.length,
      schema: readSchemaMap_(ss)[table] || [],
      rows: q.rows
    });
  }

  var citiesList = readCities_(ss);
  var assembled = buildStateFromDB_(ss, cityId, citiesList);
  return jsonOut_({
    ok: true,
    db_mode: "relational",
    city_id: cityId,
    cities: citiesList,
    theme: readTheme_(ss),
    schema: readSchemaMap_(ss),
    counts: assembled.counts,
    state: assembled.state
  });
}

function doPost(e) {
  var raw = e && e.postData && e.postData.contents ? String(e.postData.contents) : "";
  if (!raw || raw.length > 250000) {
    return jsonOut_({ ok: false, error: "Invalid payload size" });
  }
  var parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") {
    return jsonOut_({ ok: false, error: "Invalid JSON body" });
  }
  if (!checkPin_(e, parsed)) {
    return jsonOut_({ ok: false, error: "Invalid Access PIN" });
  }
  var cityId = getCityId_(e, parsed);
  if (parsed.action === "enrichSpot") {
    return jsonOut_(enrichSpotWithGemini_(String(parsed.query || ""), cityId));
  }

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
        : ["city_id", "id", "name", "cat", "zone", "rating", "closedDay", "hours", "cost", "phone", "address", "status", "famous", "notes", "sourceUrl"];
      upsertRowById_(ss, tbl, defHeaders, cityId, parsed.row);
      return jsonOut_({ ok: true, city_id: cityId, table: tbl });
    }

    if (parsed.themePreset) {
      var ts = ss.getSheetByName("_Theme");
      if (ts && ts.getLastRow() >= 2) {
        var tRows = ts.getRange(2, 1, ts.getLastRow() - 1, 1).getValues();
        for (var k = 0; k < tRows.length; k++) {
          if (String(tRows[k][0]) === "brand_preset") {
            ts.getRange(k + 2, 2).setValue(String(parsed.themePreset));
            break;
          }
        }
      }
    }

    var st = parsed.state || parsed.payload;
    if (parsed.cityMeta || st) {
      upsertCityRegistry_(ss, cityId, parsed.cityMeta, st, st && st.updatedAt ? st.updatedAt : nowMs);
    }

    if (st) {
      if (Array.isArray(st.customPlaces) && st.customPlaces.length) {
        upsertPlacesPartition_(ss, cityId, st.customPlaces);
      }
      var itinObjs = [];
      var dayKeys = ["1", "2", "3_clear", "3_snow", "4"];
      for (var d = 0; d < dayKeys.length; d++) {
        var dk = dayKeys[d];
        var stops = (st.days && st.days[dk]) || [];
        for (var idx = 0; idx < stops.length; idx++) {
          var s = stops[idx];
          var v = (st.votes && st.votes[s.uid]) || {};
          itinObjs.push({
            day_key: dk,
            slot_order: idx + 1,
            uid: s.uid,
            place_id: s.placeId,
            time: s.time,
            dur: s.dur,
            cost: s.cost,
            tip: s.tip,
            votes_up_json: v.up || [],
            votes_down_json: v.down || []
          });
        }
      }
      writePartitionedTable_(ss, "_Itinerary", ["city_id", "day_key", "slot_order", "uid", "place_id", "time", "dur", "cost", "tip", "votes_up_json", "votes_down_json"], cityId, itinObjs);
      writePartitionedTable_(ss, "_Notes", ["city_id", "id", "author", "tag", "scope", "text", "resolved", "likes_json", "ts"], cityId, (st.notes || []).map(function (n) {
        return { id: n.id, author: n.author, tag: n.tag, scope: n.scope, text: n.text, resolved: !!n.resolved, likes_json: n.likes || [], ts: n.ts || "Now" };
      }));
      writePartitionedTable_(ss, "_Budget", ["city_id", "id", "category", "total", "paidBy", "settled", "note"], cityId, st.budget || []);
      writePartitionedTable_(ss, "_Packing", ["city_id", "id", "cat", "text", "done"], cityId, st.packing || []);
    }
    var updated = buildStateFromDB_(ss, cityId, readCities_(ss));
    return jsonOut_({ ok: true, db_mode: "relational", city_id: cityId, cities: readCities_(ss), counts: updated.counts });
  } finally {
    lock.releaseLock();
  }
}`;

  function renderSyncTab() {
    const el = document.getElementById("tab-sync");
    const city = getActiveCity();
    const curUrl = state.sheetUrl || portalMeta.sheetUrl || "";
    const presets = [
      { id: "alpine", label: "Alpine Teal (Default)" },
      { id: "ocean", label: "Ocean Blue" },
      { id: "sunset", label: "Sunset Terracotta" },
      { id: "plum", label: "Plum Violet" }
    ];
    const countsLine = lastDbCounts
      ? `${lastDbCounts.places || 0} places · ${lastDbCounts.stops || 0} stops · ${lastDbCounts.notes || 0} notes · ${lastDbCounts.budget || 0} budget · ${lastDbCounts.packing || 0} tasks`
      : `${getAllWikiPlaces().length} places · ${(state.notes || []).length} notes · ${(state.budget || []).length} budget`;

    el.innerHTML = `
      <div class="space-y-4">
        <div>
          <h2 class="text-base sm:text-lg font-extrabold">Multi-DB Sheet Sync, Access & Remote Theme</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Active DB Query: <span class="font-mono font-bold brand-text">WHERE city_id = "${esc(city.id)}"</span> across 6 relational Sheet tables</p>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-extrabold">1. Private Multi-DB Bridge & Access</span>
            <span class="px-2 py-0.5 rounded-full brand-soft brand-text text-[10px] font-bold">city_id: ${esc(city.id)}</span>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Database sheet: <a href="${TRIP_SHEET_URL}" target="_blank" rel="noopener noreferrer" class="font-bold brand-text underline">Trip Planner (_Cities / _Places / _Itinerary / _Notes / _Budget / _Packing / _Schema)</a>. Store <span class="font-mono">GEMINI_API_KEY</span> & optional <span class="font-mono">ACCESS_PIN</span> in Apps Script <strong>Script Properties</strong>.
          </p>
          <input id="sheetUrlInput" type="url" value="${esc(curUrl)}" placeholder="https://script.google.com/macros/s/.../exec" class="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs" />
          <div class="grid grid-cols-3 gap-2">
            <button type="button" data-action="save-sheet-url" class="h-10 rounded-xl brand-bg text-white text-xs font-bold">Save URL</button>
            <button type="button" data-action="pull-sheet" class="h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1">${icon("refresh", 13)}<span>Query Pull</span></button>
            <button type="button" data-action="push-sheet" class="h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1">${icon("cloud", 13)}<span>Save DB</span></button>
          </div>

          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">${icon("lock", 11)}<span>Private Group PIN (Optional)</span></label>
              <div class="mt-1 flex gap-1.5">
                <input id="accessPinInput" type="password" maxlength="32" value="${esc(portalMeta.accessPin || "")}" placeholder="Enter ACCESS_PIN" class="flex-1 h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs" />
                <button type="button" data-action="save-pin" class="h-9 px-3 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold">Save PIN</button>
              </div>
            </div>
            <div>
              <label class="text-[10px] font-bold uppercase text-slate-400">Theme Schema (_Theme Preset)</label>
              <select id="themePresetSelect" data-change-action="theme-preset" class="mt-1 w-full h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                ${presets.map((pr) => `<option value="${pr.id}" ${portalMeta.brandPreset === pr.id ? "selected" : ""}>${esc(pr.label)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <span class="text-[11px] text-slate-500">Relational Multi-DB + Gemini 4 AI Script (paste into Code.gs)</span>
            <button type="button" data-action="copy-script" class="h-8 px-3 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 shrink-0">
              ${icon("copy", 12)}<span>Copy Script</span>
            </button>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold">2. Multi-DB Query Inspector</h3>
            <span class="text-[10px] font-mono text-slate-500">${esc(countsLine)}</span>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-300">Run a structured table query scoped to the selected city (<span class="font-mono font-bold">${esc(city.id)}</span>) — every table uses <span class="font-mono">city_id</span> + <span class="font-mono">_Schema</span> validation.</p>
          <div class="flex gap-2">
            <select id="dbQueryTable" class="flex-1 h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold">
              <option value="_Notes">_Notes (WHERE city_id = "${esc(city.id)}")</option>
              <option value="_Places">_Places (WHERE city_id = "${esc(city.id)}")</option>
              <option value="_Itinerary">_Itinerary (WHERE city_id = "${esc(city.id)}")</option>
              <option value="_Budget">_Budget (WHERE city_id = "${esc(city.id)}")</option>
              <option value="_Packing">_Packing (WHERE city_id = "${esc(city.id)}")</option>
              <option value="_Cities">_Cities (All Cities Registry)</option>
              <option value="_Schema">_Schema (Column Contracts)</option>
            </select>
            <button type="button" data-action="run-db-query" class="h-9 px-3.5 rounded-xl brand-bg text-white text-xs font-bold shrink-0">Query Table</button>
          </div>
          ${lastDbQueryResult ? `<pre class="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-mono overflow-x-auto max-h-48">${esc(lastDbQueryResult)}</pre>` : ""}
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-3">
          <h3 class="text-sm font-extrabold">3. Instant WhatsApp Snapshot Link</h3>
          <p class="text-xs text-slate-600 dark:text-slate-300">Encodes itinerary, custom spots, votes & budget for ${esc(city.name)} (never leaks your Sheet URL or Access PIN).</p>
          <button type="button" data-action="copy-share-url" class="w-full h-11 rounded-xl brand-soft border brand-text text-xs font-extrabold flex items-center justify-center gap-2">
            ${icon("share", 15)}<span>Copy Shareable ${esc(city.name)} Link</span>
          </button>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-3">
          <h3 class="text-sm font-extrabold">4. Offline JSON Backup & Reset</h3>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" data-action="export-json" class="h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">Export JSON</button>
            <button type="button" data-action="reset-default" class="h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 text-xs font-bold">Reset Default</button>
          </div>
        </div>
      </div>
    `;
  }

  async function runDbQuery() {
    const url = cleanStr(state.sheetUrl || portalMeta.sheetUrl, 300, "");
    const tblEl = document.getElementById("dbQueryTable");
    const tbl = tblEl ? tblEl.value : "_Notes";
    const city = getActiveCity();
    if (!isValidAppsScriptUrl(url)) {
      const localPreview = tbl === "_Notes" ? state.notes
        : tbl === "_Places" ? getAllWikiPlaces().slice(0, 8)
        : tbl === "_Budget" ? state.budget
        : tbl === "_Packing" ? state.packing
        : tbl === "_Cities" ? portalMeta.cities
        : tbl === "_Itinerary" ? state.days : [];
      lastDbQueryResult = JSON.stringify({ mode: "offline_local_preview", table: tbl, city_id: city.id, rows: localPreview }, null, 2);
      renderSyncTab();
      showToast("Connect Apps Script URL to query live Sheet");
      return;
    }
    try {
      const pinParam = portalMeta.accessPin ? `&pin=${encodeURIComponent(portalMeta.accessPin)}` : "";
      const res = await fetch(`${url}?action=query&table=${encodeURIComponent(tbl)}&city_id=${encodeURIComponent(city.id)}${pinParam}&t=${Date.now()}`);
      const txt = await res.text();
      const parsed = safeJsonParse(txt);
      lastDbQueryResult = JSON.stringify(parsed, null, 2);
      renderSyncTab();
      showToast(`Queried ${tbl} for ${city.id}`);
    } catch (err) {
      showToast("Live DB query failed — check URL or PIN");
    }
  }

  function saveSheetUrl() {
    const raw = (document.getElementById("sheetUrlInput").value || "").trim();
    if (!raw) {
      state.sheetUrl = "";
      portalMeta.sheetUrl = "";
      savePortalMeta();
      saveState(true);
      setSyncBadge("offline", "Offline Ready");
      showToast("Cleared Sheet URL");
      return;
    }
    if (!isValidAppsScriptUrl(raw)) {
      showToast("Blocked: Only https://script.google.com/macros/s/.../exec allowed");
      return;
    }
    state.sheetUrl = raw;
    portalMeta.sheetUrl = raw;
    savePortalMeta();
    saveState(true);
    pullFromGoogleSheet(false);
  }

  function saveAccessPin() {
    const el = document.getElementById("accessPinInput");
    portalMeta.accessPin = cleanStr(el ? el.value : "", 32, "");
    savePortalMeta();
    showToast(portalMeta.accessPin ? "Saved private Access PIN locally" : "Cleared Access PIN");
    if (isValidAppsScriptUrl(state.sheetUrl || portalMeta.sheetUrl)) {
      pullFromGoogleSheet(false);
    }
  }

  function changeThemePreset(preset) {
    if (!THEME_PRESETS.includes(preset)) return;
    portalMeta.brandPreset = preset;
    savePortalMeta();
    applyThemeMeta();
    renderNavs();
    renderActiveTab();
    if (isValidAppsScriptUrl(state.sheetUrl || portalMeta.sheetUrl)) {
      pushToGoogleSheet(true);
    }
    showToast(`Theme set to ${preset}`);
  }

  function copyShareUrl() {
    try {
      const shareable = { ...state, sheetUrl: "", accessPin: undefined };
      const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(shareable))));
      const url = location.origin + location.pathname + "#state=" + b64;
      copyText(url, "Shareable trip link copied!");
    } catch (e) {
      showToast("Could not encode link");
    }
  }

  function exportJson() {
    const safeExport = { ...state, sheetUrl: "", accessPin: undefined };
    const blob = new Blob([JSON.stringify(safeExport, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${getActiveCity().id}_trip_backup.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function resetToDefault() {
    const city = getActiveCity();
    if (!confirm(`Reset ${city.name} itinerary, votes & budget back to defaults? (Profiles kept.)`)) return;
    const keepUrl = isValidAppsScriptUrl(state.sheetUrl || portalMeta.sheetUrl) ? (state.sheetUrl || portalMeta.sheetUrl) : "";
    const keepCousins = Array.isArray(state.cousins) && state.cousins.length === 4 ? state.cousins.slice() : null;
    const keepIdx = cleanInt(state.activeCousinIdx, 0, 3, 0);
    state = createDefaultState(city);
    state.sheetUrl = keepUrl;
    if (keepCousins) state.cousins = keepCousins;
    state.activeCousinIdx = keepIdx;
    saveState();
    renderAll();
    showToast(`Reset ${city.name} (profiles kept)`);
  }

  // =========================================================================
  // 14. QUICK CALLS MODAL & HELPERS
  // =========================================================================
  function openQuickCallsModal() {
    document.getElementById("callsModalBody").innerHTML = QUICK_CALLS.map((sec) => `
      <div class="space-y-2">
        <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">${esc(sec.group)}</div>
        ${sec.items.map((item) => `
          <a href="${esc(sanitizeTel(item.phone))}" class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-teal-500 transition">
            <div class="min-w-0">
              <div class="text-xs sm:text-sm font-extrabold truncate">${esc(item.name)}</div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${esc(item.note)}</div>
            </div>
            <span class="px-3 py-2 rounded-xl bg-[#0F766E] text-white font-mono text-xs font-bold shrink-0 flex items-center gap-1.5">
              ${icon("phone", 13)}<span>${esc(item.phone)}</span>
            </span>
          </a>
        `).join("")}
      </div>
    `).join("");
    document.getElementById("callsModal").classList.remove("hidden");
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  }

  function copyText(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(msg)).catch(() => fallbackCopy(text, msg));
    } else {
      fallbackCopy(text, msg);
    }
  }

  function fallbackCopy(text, msg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    showToast(msg);
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  function renderActiveTab() {
    if (activeTab === "plan") renderPlanTab();
    else if (activeTab === "wiki") renderWikiTab();
    else if (activeTab === "notes") renderNotesTab();
    else if (activeTab === "budget") renderBudgetTab();
    else if (activeTab === "sync") renderSyncTab();
  }

  function renderAll() {
    renderCousinSwitcher();
    renderNavs();
    renderActiveTab();
  }

  // =========================================================================
  // 15. DELEGATED CSP-SAFE EVENT LISTENERS (ZERO INLINE HANDLERS)
  // =========================================================================
  document.addEventListener("click", (e) => {
    // Dismiss cousin menu on outside click
    const menu = document.getElementById("cousinMenu");
    const btn = document.getElementById("cousinSwitcherBtn");
    if (menu && btn && !menu.classList.contains("hidden") && !menu.contains(e.target) && !btn.contains(e.target)) {
      menu.classList.add("hidden");
    }

    // Dismiss modal if backdrop clicked directly
    if (e.target && e.target.dataset && e.target.dataset.closeOverlay) {
      closeModal(e.target.dataset.closeOverlay);
      return;
    }

    const target = e.target.closest("[data-action]");
    if (!target) return;

    const action = target.dataset.action;
    switch (action) {
      case "switch-tab": switchTab(target.dataset.tab); break;
      case "toggle-cousin-menu": toggleCousinMenu(); break;
      case "select-cousin": selectCousin(Number(target.dataset.idx)); break;
      case "rename-cousin": renameActiveCousin(); break;
      case "open-quick-calls": openQuickCallsModal(); break;
      case "toggle-dark-mode": toggleDarkMode(); break;
      case "close-modal": closeModal(target.dataset.modal); break;
      case "open-detail": openDetailModal(target.dataset.id); break;
      case "select-day": selectDay(Number(target.dataset.day)); break;
      case "set-day3-mode": setDay3Mode(target.dataset.mode); break;
      case "toggle-expand": toggleStopExpand(target.dataset.id); break;
      case "vote-stop": voteStop(target.dataset.id, target.dataset.dir); break;
      case "open-swap": openSwapModal(target.dataset.day, target.dataset.idx === "" ? null : Number(target.dataset.idx)); break;
      case "move-stop": moveStop(target.dataset.day, Number(target.dataset.idx), Number(target.dataset.dir)); break;
      case "remove-stop": removeStop(target.dataset.day, Number(target.dataset.idx)); break;
      case "set-swap-cat": setSwapCat(target.dataset.cat); break;
      case "apply-swap": applySwap(target.dataset.id); break;
      case "set-wiki-cat": wikiCat = target.dataset.cat; renderWikiTab(); break;
      case "quick-add": quickAddToActiveDay(target.dataset.id); break;
      case "quick-add-close-detail": quickAddToActiveDay(target.dataset.id); closeModal("detailModal"); break;
      case "set-note-filter": noteFilter = target.dataset.filter; renderNotesTab(); break;
      case "toggle-note-like": toggleNoteLike(target.dataset.id); break;
      case "toggle-note-resolved": toggleNoteResolved(target.dataset.id); break;
      case "toggle-budget-settled": toggleBudgetSettled(Number(target.dataset.idx)); break;
      case "switch-city": switchCity(target.dataset.city); break;
      case "open-add-city": document.getElementById("addCityModal").classList.remove("hidden"); break;
      case "open-add-spot": openAddSpotModal(); break;
      case "ai-enrich-spot": enrichSpotWithAI(); break;
      case "save-pin": saveAccessPin(); break;
      case "run-db-query": runDbQuery(); break;
      case "save-sheet-url": saveSheetUrl(); break;
      case "pull-sheet": pullFromGoogleSheet(false); break;
      case "push-sheet": pushToGoogleSheet(false); break;
      case "copy-script": copyText(APPS_SCRIPT_CODE, "Apps Script copied!"); break;
      case "copy-share-url": copyShareUrl(); break;
      case "export-json": exportJson(); break;
      case "reset-default": resetToDefault(); break;
    }
  });

  document.addEventListener("input", (e) => {
    const act = e.target && e.target.dataset ? e.target.dataset.inputAction : "";
    if (act === "swap-search") renderSwapList();
    else if (act === "wiki-search") {
      wikiQuery = e.target.value;
      renderWikiCardsOnly();
    }
  });

  document.addEventListener("change", (e) => {
    const act = e.target && e.target.dataset ? e.target.dataset.changeAction : "";
    if (act === "budget-amount") updateBudgetAmount(Number(e.target.dataset.idx), e.target.value);
    else if (act === "budget-payer") updateBudgetPayer(Number(e.target.dataset.idx), e.target.value);
    else if (act === "toggle-packing") togglePacking(Number(e.target.dataset.idx));
    else if (act === "theme-preset") changeThemePreset(e.target.value);
  });

  document.addEventListener("submit", (e) => {
    const act = e.target && e.target.dataset ? e.target.dataset.submitAction : "";
    if (act === "add-note") addNote(e);
    else if (act === "add-expense") addExpense(e);
    else if (act === "add-packing") addPackingItem(e);
    else if (act === "add-spot") saveCustomSpot(e);
    else if (act === "create-city") createCity(e);
  });

  // Boot
  initTheme();
  renderAll();
  if (isValidAppsScriptUrl(state.sheetUrl || portalMeta.sheetUrl)) {
    pullFromGoogleSheet(true);
    setInterval(() => pullFromGoogleSheet(true), 20000);
  }
})();
