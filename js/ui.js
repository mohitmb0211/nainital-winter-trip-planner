/* ==========================================================================
   js/ui.js — Instagram / Gen-Z Feed UI, Modals, Vault View & Multi-DB Explorer
   ========================================================================== */
(() => {
  "use strict";

  const C = window.TripApp.cfg;
  const D = window.TripApp.db;
  const T = window.TripApp.travel;

  const uiState = {
    activeTab: "plan",
    activeDay: 1,
    expandedUid: null,
    currentStopUid: null,
    profileFilter: "All",
    segmentFilter: "All",
    showActivityFeed: false,
    wikiCat: "All",
    wikiQuery: "",
    noteFilter: "All",
    swapContext: null,
    swapDepartMins: null,
    swapOnlyViable: false,
    swapCat: "All",
    swapSort: "fit"
  };
  window.TripApp.uiState = uiState;

  let toastTimer = null;

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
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

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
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

  function initTheme() {
    const saved = localStorage.getItem(C.THEME_KEY) || localStorage.getItem("nainital_2027_theme");
    if (saved === "dark") document.documentElement.classList.add("dark");
    applyThemeMeta();
  }

  function toggleDarkMode() {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem(C.THEME_KEY, isDark ? "dark" : "light");
  }

  function applyThemeMeta() {
    const meta = D.getMeta();
    const st = D.getState();
    const preset = C.THEME_PRESETS.includes(meta.brandPreset) ? meta.brandPreset : "alpine";
    document.documentElement.dataset.brand = preset;
    const city = D.getActiveCity();
    const titleEl = document.getElementById("portalHeaderTitle");
    const dateEl = document.getElementById("cityDateBadge");
    const subEl = document.getElementById("citySubtitleText");
    if (titleEl) titleEl.textContent = meta.portalTitle || "Trip Vault";
    if (dateEl) dateEl.textContent = city.dates || "Flexible";
    if (subEl) subEl.textContent = `${city.name} · ${st.cousins.length} Travelers`;
    renderCityStoriesBar();
  }

  function renderCityStoriesBar() {
    const bar = document.getElementById("cityStoriesBar");
    if (!bar) return;
    const meta = D.getMeta();
    bar.innerHTML = meta.cities.map((c) => {
      const act = c.id === meta.activeCityId;
      return `
        <button type="button" data-action="switch-city" data-city="${C.esc(c.id)}" class="shrink-0 flex flex-col items-center gap-1 group min-w-[60px]">
          <span class="${act ? "story-ring" : "p-0.5 rounded-full bg-slate-200 dark:bg-slate-800 group-hover:bg-teal-400/60"} transition">
            <span class="w-11 h-11 rounded-full border-2 border-white dark:border-[#0B1120] brand-gradient text-white text-sm font-extrabold flex items-center justify-center shadow-xs">
              ${C.esc(c.name.charAt(0).toUpperCase())}
            </span>
          </span>
          <span class="text-[11px] font-bold truncate max-w-[68px] ${act ? "brand-text" : "text-slate-600 dark:text-slate-300"}">${C.esc(c.name)}</span>
        </button>
      `;
    }).join("") + `
      <button type="button" data-action="open-add-city" class="shrink-0 flex flex-col items-center gap-1 min-w-[60px] group">
        <span class="p-0.5 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 group-hover:border-teal-500 transition">
          <span class="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 flex items-center justify-center">
            ${C.icon("plus", 18)}
          </span>
        </span>
        <span class="text-[11px] font-bold text-slate-500 dark:text-slate-400">New Trip</span>
      </button>
    `;
  }

  function getActiveCousin() {
    const st = D.getState();
    return st.cousins[st.activeCousinIdx] || st.cousins[0] || "Traveler 1";
  }

  function renderCousinSwitcher() {
    const st = D.getState();
    const active = getActiveCousin();
    const nameEl = document.getElementById("activeCousinName");
    const avEl = document.getElementById("activeCousinAvatar");
    const list = document.getElementById("cousinMenuList");
    if (nameEl) nameEl.textContent = active;
    if (avEl) avEl.textContent = active.charAt(0).toUpperCase();
    if (!list) return;
    list.innerHTML = st.cousins.map((name, idx) => `
      <button type="button" data-action="select-cousin" data-idx="${idx}" class="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold ${idx === st.activeCousinIdx ? "brand-soft brand-text" : "hover:bg-slate-100 dark:hover:bg-slate-800"}">
        <span class="flex items-center gap-2">
          <span class="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-mono flex items-center justify-center">${C.esc(name.charAt(0).toUpperCase())}</span>
          <span>${C.esc(name)}</span>
        </span>
        ${idx === st.activeCousinIdx ? C.icon("check", 14, "brand-text") : ""}
      </button>
    `).join("");
  }

  function toggleCousinMenu() {
    const menu = document.getElementById("cousinMenu");
    if (menu) menu.classList.toggle("hidden");
  }

  function selectCousin(idx) {
    D.setDeviceCousinIdx(idx);
    closeModal("cousinMenu");
    closeModal("rosterModal");
    renderAll();
    showToast(`Signed in on this phone as ${getActiveCousin()}`);
  }

  function openRosterModal(isOnboarding = false) {
    const body = document.getElementById("rosterModalBody");
    if (!body) return;
    closeModal("cousinMenu");
    const st = D.getState();
    const picked = D.hasPickedDeviceCousin();
    body.innerHTML = `
      <div class="p-3 rounded-2xl brand-soft border text-xs leading-snug">
        <span class="font-extrabold brand-text">${isOnboarding || !picked ? "Welcome! Tap your name below:" : "Tap who is using this phone:"}</span>
        <span class="text-slate-600 dark:text-slate-300"> Your votes, notes & likes post under your name. Renaming syncs across all 4 phones cleanly.</span>
      </div>
      <div class="grid grid-cols-2 gap-2">
        ${st.cousins.map((name, idx) => {
          const isMe = idx === st.activeCousinIdx;
          return `
            <button type="button" data-action="select-cousin" data-idx="${idx}" class="p-2.5 rounded-2xl border text-left transition flex items-center gap-2 ${isMe ? "brand-bg text-white border-transparent shadow-sm" : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-teal-500"}">
              <span class="w-7 h-7 rounded-full ${isMe ? "bg-white/20 text-white" : "brand-gradient text-white"} text-xs font-extrabold flex items-center justify-center shrink-0">${C.esc(name.charAt(0).toUpperCase())}</span>
              <div class="min-w-0">
                <div class="text-xs font-extrabold truncate">${C.esc(name)}</div>
                <div class="text-[10px] ${isMe ? "text-teal-100" : "text-slate-400"}">${isMe ? "Active on phone" : "Tap to select"}</div>
              </div>
            </button>
          `;
        }).join("")}
        ${stops.length > 0 && !stops.some((s) => {
          const sp = D.getPlaceById(s.placeId) || { cat: "Sightseeing", name: s.placeId, notes: "" };
          return matchesProfileFilter(s, (st.votes && st.votes[s.uid]) || { up: [], down: [] }, uiState.profileFilter) && C.matchesSegment(sp, uiState.segmentFilter);
        }) ? `
          <div class="p-6 text-center rounded-2xl bg-white dark:bg-[#111827] border border-dashed border-slate-300 dark:border-slate-700 ig-card space-y-2">
            <p class="text-xs font-bold text-slate-500">No stops match these filters (${C.esc(uiState.segmentFilter)}${uiState.profileFilter !== "All" ? ` · ${C.esc(uiState.profileFilter)}` : ""}) on ${C.esc(meta.label)}.</p>
            <button type="button" data-action="reset-feed-filters" class="h-8 px-3 rounded-full brand-soft brand-text text-xs font-bold">Reset Filters</button>
          </div>
        ` : ""}
      </div>
      <form data-submit-action="save-roster" class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
        <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Rename All 4 Travelers (${D.hasRemoteBackend() ? "Syncs Live to Sheet DB" : "Saves Locally + in Share Link"})</div>
        <div class="grid grid-cols-2 gap-2">
          ${st.cousins.map((name, idx) => `
            <div>
              <label class="text-[10px] font-bold text-slate-400">Traveler ${idx + 1}</label>
              <input id="rosterName${idx}" type="text" maxlength="20" required value="${C.esc(name)}" class="mt-0.5 w-full h-9 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold" />
            </div>
          `).join("")}
        </div>
        <button type="submit" class="w-full h-10 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-extrabold">Save Names & Sync Group</button>
      </form>
    `;
    document.getElementById("rosterModal").classList.remove("hidden");
  }

  function saveRosterModal(e) {
    e.preventDefault();
    const names = [0, 1, 2, 3].map((i) => {
      const el = document.getElementById(`rosterName${i}`);
      return el ? el.value : `Cousin ${i + 1}`;
    });
    D.updateCousins(names);
    applyThemeMeta();
    renderAll();
    closeModal("rosterModal");
    showToast("Saved all 4 traveler names!");
  }

  function renameActiveCousin() {
    openRosterModal(false);
  }

  function getNavItems() {
    const count = D.getAllWikiPlaces().length;
    return [
      { id: "plan", label: "Feed", ic: "calendar" },
      { id: "wiki", label: `Explore (${count})`, ic: "compass" },
      { id: "notes", label: "Notes", ic: "message" },
      { id: "budget", label: "Split", ic: "wallet" },
      { id: "sync", label: "Vault", ic: "lock" }
    ];
  }

  function renderNavs() {
    const st = D.getState();
    const items = getNavItems();
    const unresolved = (st.notes || []).filter((n) => !n.resolved).length;
    const desk = document.getElementById("desktopNav");
    const mob = document.getElementById("mobileNav");
    if (desk) {
      desk.innerHTML = items.map((item) => {
        const active = uiState.activeTab === item.id;
        const badge = item.id === "notes" && unresolved > 0 ? `<span class="ml-1 px-1.5 rounded-full text-[10px] font-mono bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">${unresolved}</span>` : "";
        return `<button type="button" data-action="switch-tab" data-tab="${item.id}" class="px-3.5 h-8 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${active ? "brand-bg text-white shadow-sm" : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"}">
          ${C.icon(item.ic, 14)}<span>${item.label}</span>${badge}
        </button>`;
      }).join("");
    }
    if (mob) {
      mob.innerHTML = items.map((item) => {
        const active = uiState.activeTab === item.id;
        return `<button type="button" data-action="switch-tab" data-tab="${item.id}" class="flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${active ? "brand-text" : "text-slate-500 dark:text-slate-400"}">
          <div class="w-10 h-7 rounded-full flex items-center justify-center ${active ? "brand-soft" : ""}">
            ${C.icon(item.ic, 18)}
          </div>
          <span>${item.id === "wiki" ? "Explore" : item.label}</span>
        </button>`;
      }).join("");
    }
  }

  function switchTab(tabId) {
    const items = getNavItems();
    if (!items.some((n) => n.id === tabId)) return;
    uiState.activeTab = tabId;
    items.forEach((n) => {
      const sec = document.getElementById("tab-" + n.id);
      if (sec) sec.classList.toggle("hidden", n.id !== tabId);
    });
    renderNavs();
    renderActiveTab();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function shortNowClock() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function matchesProfileFilter(stop, v, filterVal) {
    if (!filterVal || filterVal === "All") return true;
    if (filterVal === "__changed__") return Boolean(stop.fromName);
    return stop.by === filterVal || (v && Array.isArray(v.up) && v.up.includes(filterVal));
  }

  function trafficBadgeHtml(level, note) {
    const t = C.esc(note || "");
    if (level === "Heavy") return `<span title="${t}" class="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-bold">Peak traffic</span>`;
    if (level === "Moderate") return `<span title="${t}" class="px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold">Mod traffic</span>`;
    if (level === "Night") return `<span title="${t}" class="px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">Night cabs</span>`;
    return `<span title="${t}" class="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold">Smooth</span>`;
  }

  function verdictBadgeHtml(verdict, label) {
    if (verdict === "avoid") return `<span class="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-[#E11D48] dark:text-rose-300 font-extrabold">✕ ${C.esc(label || "Cannot Swap")}</span>`;
    if (verdict === "tight") return `<span class="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-extrabold">⚠ ${C.esc(label || "Tight Fit")}</span>`;
    return `<span class="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-extrabold">✓ ${C.esc(label || "Can Swap")}</span>`;
  }

  function resolveHereAnchor(stops) {
    if (!Array.isArray(stops) || stops.length === 0) return null;
    if (uiState.currentStopUid) {
      const idx = stops.findIndex((s) => s.uid === uiState.currentStopUid);
      if (idx !== -1) return { stop: stops[idx], idx, place: D.getPlaceById(stops[idx].placeId), pinned: true };
    }
    const now = new Date();
    const nowM = now.getHours() * 60 + now.getMinutes();
    for (let i = 0; i < stops.length; i++) {
      const w = T.parseTimeWindow(stops[i].time);
      if (w && nowM >= w.start && (w.end === null || nowM <= w.end)) {
        return { stop: stops[i], idx: i, place: D.getPlaceById(stops[i].placeId), pinned: false };
      }
    }
    return { stop: stops[0], idx: 0, place: D.getPlaceById(stops[0].placeId), pinned: false };
  }

  function getDefaultSlotDepartMins(stops, index) {
    if (!Array.isArray(stops) || stops.length === 0) return 9 * 60;
    const transit = T.computeDayTransit(stops, D.getPlaceById);
    if (index === null || index === undefined) {
      const last = stops[stops.length - 1];
      const w = T.parseTimeWindow(last.time);
      if (w) return w.end !== null ? w.end : w.start + (Number(last.dur) || 60);
      if (transit.legs.length) {
        const lastLeg = transit.legs[transit.legs.length - 1];
        return lastLeg.arriveMins + (Number(last.dur) || 60);
      }
      return 9 * 60;
    }
    if (index > 0 && stops[index - 1]) {
      const prev = stops[index - 1];
      const wPrev = T.parseTimeWindow(prev.time);
      if (wPrev) return wPrev.end !== null ? wPrev.end : wPrev.start + (Number(prev.dur) || 60);
      if (transit.legs[index - 1]) return transit.legs[index - 1].departMins;
    }
    const cur = stops[index];
    const wCur = cur ? T.parseTimeWindow(cur.time) : null;
    return wCur ? wCur.start : 9 * 60;
  }

  function setCurrentStop(uid) {
    uiState.currentStopUid = uiState.currentStopUid === uid ? null : uid;
    renderPlanTab();
    if (uiState.currentStopUid) {
      const st = D.getState();
      const stops = st.days[D.getActiveDayKey(uiState.activeDay)] || [];
      const hit = stops.find((s) => s.uid === uid);
      const p = hit ? D.getPlaceById(hit.placeId) : null;
      showToast(`Pinned position at ${p ? p.name : "stop"} — Swap & Details route from here`);
    } else {
      showToast("Cleared current position pin");
    }
  }

  function formatStatusLabel(status) {
    switch (status) {
      case "Verified": return "Open";
      case "Conflict Flagged": return "Rule Note";
      case "Closed Alert": return "Closed (Skip)";
      case "Verify by Phone": return "Call Ahead";
      case "Book by Dec 27": return "Advance Book";
      default: return status || "Open";
    }
  }

  function getClosureConflict(place, dayNum) {
    if (!place) return null;
    if (place.closedDay === "Closed") return "Permanently Closed";
    const meta = D.getDayMeta(dayNum);
    if (place.closedDay && place.closedDay !== "None" && place.closedDay === meta.dow) {
      return `Closed ${meta.dow}`;
    }
    return null;
  }

  function renderVaultBanner() {
    if (D.getActiveCity().id !== "nainital") return "";
    return `
      <div class="p-3 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-between gap-2.5">
        <div class="flex items-start gap-2.5 min-w-0">
          <span class="mt-0.5 text-[#D97706] dark:text-amber-400 shrink-0">${C.icon("alert", 16)}</span>
          <div class="text-xs leading-snug">
            <span class="font-bold text-amber-900 dark:text-amber-200">Action Needed by Dec 27 (Free Stargazing):</span>
            <span class="text-amber-800 dark:text-amber-300">ARIES Observatory requires online registration at <span class="font-mono underline">aries.res.in</span> ≥7 days before Tue Jan 5.</span>
          </div>
        </div>
        <button type="button" data-action="open-detail" data-id="aries_observatory" class="px-2.5 py-1.5 rounded-xl bg-amber-600 text-white text-[11px] font-bold shrink-0">Details</button>
      </div>
    `;
  }

  // Instagram-Feed Plan Tab
  function renderPlanTab() {
    const el = document.getElementById("tab-plan");
    if (!el) return;
    const st = D.getState();
    const city = D.getActiveCity();
    const dayNums = D.getCityDayNumbers(city, st);
    if (!dayNums.includes(uiState.activeDay)) uiState.activeDay = dayNums[0] || 1;
    const dayKey = D.getActiveDayKey(uiState.activeDay);
    const stops = st.days[dayKey] || [];
    const meta = D.getDayMeta(uiState.activeDay, city);
    const cousin = getActiveCousin();
    const hasAltMode = uiState.activeDay === 3 && (st.days["3_clear"] || st.days["3_snow"]);

    const totalMins = stops.reduce((acc, s) => acc + (Number(s.dur) || 0), 0);
    const totalCost = stops.reduce((acc, s) => acc + (Number(s.cost) || 0), 0);
    const transit = T.computeDayTransit(stops, D.getPlaceById);
    const conflicts = stops.map((s) => getClosureConflict(D.getPlaceById(s.placeId), uiState.activeDay)).filter(Boolean);
    const placeCounts = Object.create(null);
    for (const s of stops) placeCounts[s.placeId] = (placeCounts[s.placeId] || 0) + 1;
    const duplicateSpotsCount = Object.values(placeCounts).filter((n) => n > 1).length;
    const hereAnchor = resolveHereAnchor(stops);
    const anchorTransitTraffic = hereAnchor && hereAnchor.place
      ? T.getTrafficProfile(getDefaultSlotDepartMins(stops, hereAnchor.idx + 1), hereAnchor.place, stops[hereAnchor.idx + 1] ? D.getPlaceById(stops[hereAnchor.idx + 1].placeId) : hereAnchor.place)
      : null;

    el.innerHTML = `
      ${renderVaultBanner()}

      <!-- Scrollable Arbitrary Day Selector (+ Add Day) -->
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        ${dayNums.map((d) => {
          const m = D.getDayMeta(d, city);
          const isAct = uiState.activeDay === d;
          return `<button type="button" data-action="select-day" data-day="${d}" class="shrink-0 px-3.5 py-2 rounded-2xl border text-left transition ${isAct ? "brand-gradient text-white border-transparent shadow-md" : "bg-white dark:bg-[#111827] border-slate-200/90 dark:border-slate-800 hover:border-teal-400"}">
            <div class="text-[10px] font-mono uppercase ${isAct ? "text-teal-100" : "text-slate-400"}">${C.esc(m.label)}</div>
            <div class="text-xs font-extrabold whitespace-nowrap">${C.esc(m.date)}</div>
          </button>`;
        }).join("")}
        ${!D.isShowcaseMode() ? `
          <button type="button" data-action="add-day" class="shrink-0 px-3.5 py-2 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-500 dark:text-slate-300 hover:border-teal-500 flex items-center gap-1 transition">
            ${C.icon("plus", 14)}<span>Day</span>
          </button>
        ` : ""}
      </div>

      <!-- Day Summary Header Card -->
      <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 ig-card space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <h2 class="text-base sm:text-lg font-extrabold tracking-tight truncate">${C.esc(meta.title)}</h2>
              ${!D.isShowcaseMode() ? `<button type="button" data-action="open-edit-day" data-day="${uiState.activeDay}" title="Edit Day Date & Title" class="text-slate-400 hover:text-teal-500">${C.icon("edit", 14)}</button>` : ""}
            </div>
            <p class="text-xs text-slate-500 dark:text-slate-400">${C.esc(meta.subtitle)}</p>
          </div>
          ${hasAltMode ? `
            <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
              <button type="button" data-action="set-day3-mode" data-mode="clear" class="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${st.day3Mode === "clear" ? "bg-white dark:bg-slate-900 brand-text shadow-xs" : "text-slate-500"}">
                ${C.icon("sun", 13)}<span>Clear</span>
              </button>
              <button type="button" data-action="set-day3-mode" data-mode="snow" class="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${st.day3Mode === "snow" ? "bg-white dark:bg-slate-900 text-sky-500 shadow-xs" : "text-slate-500"}">
                ${C.icon("snow", 13)}<span>Backup</span>
              </button>
            </div>
          ` : ""}
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 font-mono font-semibold text-slate-700 dark:text-slate-200">
              ${stops.length} stops · ${T.formatDuration(totalMins)} stay
            </span>
            <span class="px-2.5 py-1 rounded-full bg-sky-50 dark:bg-sky-950/60 font-mono font-semibold text-sky-700 dark:text-sky-300">
              +${T.formatDuration(transit.totalTransitMins)} travel (${transit.totalKm} km)
            </span>
            <span class="px-2.5 py-1 rounded-full brand-soft font-mono font-semibold brand-text">
              ~₹${totalCost}/pp · ₹${totalCost * st.cousins.length} group
            </span>
            ${conflicts.length === 0
              ? `<span class="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1">${C.icon("check", 12)} 0 Closures</span>`
              : `<span class="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/70 text-[#E11D48] dark:text-rose-300 font-bold flex items-center gap-1">${C.icon("alert", 12)} ${conflicts.length} Alert</span>`
            }
          </div>
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            ${duplicateSpotsCount > 0 ? `<button type="button" data-action="merge-day-stops" data-day="${C.esc(dayKey)}" title="Combine duplicate cards of the same spot on this day" class="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1 hover:border-amber-500">${C.icon("sparkles", 12)}<span>Merge ${duplicateSpotsCount} Same Spot${duplicateSpotsCount > 1 ? "s" : ""}</span></button>` : ""}
            ${stops.length > 1 ? `<button type="button" data-action="sync-day-times" data-day="${C.esc(dayKey)}" title="Recalculate chronological stop times using transit durations" class="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 hover:border-teal-500">${C.icon("clock", 12)}<span>Fit Times</span></button>` : ""}
          </div>
        </div>
      </div>

      <!-- Live Position & Traffic Strip -->
      ${hereAnchor && hereAnchor.place ? `
        <div class="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs ig-card">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0 animate-pulse"></span>
            <div class="min-w-0 truncate">
              <span class="font-bold text-slate-500 dark:text-slate-400 mr-1">${hereAnchor.pinned ? "Here Now:" : "Active Point:"}</span>
              <span class="font-extrabold">${C.esc(hereAnchor.place.name)}</span>
              <span class="font-mono text-[11px] text-slate-500 ml-1">(${C.esc(hereAnchor.stop.time)})</span>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${anchorTransitTraffic ? trafficBadgeHtml(anchorTransitTraffic.level, anchorTransitTraffic.note) : ""}
            ${hereAnchor.idx + 1 < stops.length ? `<button type="button" data-action="open-swap" data-day="${C.esc(dayKey)}" data-idx="${hereAnchor.idx + 1}" class="px-2.5 py-1 rounded-full brand-soft brand-text text-[11px] font-bold flex items-center gap-1">${C.icon("swap", 11)}<span>Swap Next</span></button>` : ""}
          </div>
        </div>
      ` : ""}

      <!-- Profile Picks & Segment Filters + Live Change Log -->
      ${(() => {
        const pickCounts = Object.create(null);
        const segCounts = Object.create(null);
        let changedCount = 0;
        for (const s of stops) {
          if (s.fromName) changedCount++;
          const sv = (st.votes && st.votes[s.uid]) || { up: [], down: [] };
          const sp = D.getPlaceById(s.placeId) || { cat: "Sightseeing", name: s.placeId, notes: "" };
          for (const seg of C.PLAN_SEGMENTS) {
            if (seg !== "All" && C.matchesSegment(sp, seg)) segCounts[seg] = (segCounts[seg] || 0) + 1;
          }
          for (const c of st.cousins) {
            if (s.by === c || sv.up.includes(c)) pickCounts[c] = (pickCounts[c] || 0) + 1;
          }
        }
        const allLog = Array.isArray(st.activity) ? st.activity : [];
        const visibleLog = uiState.profileFilter !== "All" && uiState.profileFilter !== "__changed__"
          ? allLog.filter((a) => a.who === uiState.profileFilter)
          : allLog;
        return `
          <div class="space-y-1.5">
            <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-[11px]">
              ${C.PLAN_SEGMENTS.map((seg) => {
                const act = uiState.segmentFilter === seg;
                const cnt = seg === "All" ? stops.length : (segCounts[seg] || 0);
                return `<button type="button" data-action="set-segment-filter" data-seg="${C.esc(seg)}" class="px-2.5 py-1 rounded-full font-bold shrink-0 transition ${act ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900" : "bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"}">${seg === "All" ? "All Vibes" : C.esc(seg)} <span class="font-mono text-[10px] opacity-75">(${cnt})</span></button>`;
              }).join("")}
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-[11px]">
                <button type="button" data-action="set-profile-filter" data-profile="All" class="px-2.5 py-1 rounded-full font-bold shrink-0 ${uiState.profileFilter === "All" ? "brand-bg text-white" : "bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"}">Everyone</button>
                ${st.cousins.map((c) => {
                  const isMe = c === cousin;
                  const cnt = pickCounts[c] || 0;
                  const act = uiState.profileFilter === c;
                  return `<button type="button" data-action="set-profile-filter" data-profile="${C.esc(c)}" class="px-2.5 py-1 rounded-full font-bold shrink-0 flex items-center gap-1 ${act ? "brand-bg text-white" : "bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"}"><span>${isMe ? "★ " : ""}${C.esc(c)}</span><span class="font-mono text-[10px] opacity-80">(${cnt})</span></button>`;
                }).join("")}
                <button type="button" data-action="set-profile-filter" data-profile="__changed__" class="px-2.5 py-1 rounded-full font-bold shrink-0 ${uiState.profileFilter === "__changed__" ? "bg-amber-600 text-white" : "bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-amber-700 dark:text-amber-300"}">Swaps (${changedCount})</button>
              </div>
              <button type="button" data-action="toggle-activity-feed" class="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 shrink-0 hover:border-teal-500 border border-slate-200 dark:border-slate-700">
                ${uiState.showActivityFeed ? "Hide Changes" : `Changes (${allLog.length})`}
              </button>
            </div>
          </div>
          ${uiState.showActivityFeed ? `
            <div class="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Live Change Log ${uiState.profileFilter !== "All" && uiState.profileFilter !== "__changed__" ? `· ${C.esc(uiState.profileFilter)}` : "(4 Travelers)"}</span>
                <span class="text-[10px] text-slate-400">Who changed what → when</span>
              </div>
              ${visibleLog.length === 0 ? `<p class="text-[11px] text-slate-400">No changes logged for this filter yet — swap, add, vote, or reorder spots to see live profile history.</p>` : visibleLog.slice(0, 12).map((a) => `
                <div class="py-1.5 border-b border-slate-100 dark:border-slate-800/80 last:border-0 flex items-start justify-between gap-2">
                  <div class="leading-snug">
                    <span class="font-extrabold ${a.who === cousin ? "brand-text" : ""}">${C.esc(a.who)}</span>
                    <span class="text-slate-500 dark:text-slate-400"> ${C.esc(a.action)} </span>
                    ${a.fromName && a.toName ? `<span class="line-through opacity-60">${C.esc(a.fromName)}</span> → <strong class="font-bold">${C.esc(a.toName)}</strong>` : a.toName ? `<strong class="font-bold">${C.esc(a.toName)}</strong>` : a.fromName ? `<span class="line-through">${C.esc(a.fromName)}</span>` : ""}
                    ${a.detail ? `<span class="text-slate-500 dark:text-slate-400"> · ${C.esc(a.detail)}</span>` : ""}
                    ${a.dayKey ? `<span class="font-mono text-[10px] text-slate-400 ml-1">[D${C.esc(String(a.dayKey).replace("_clear", "").replace("_snow", "B"))}]</span>` : ""}
                  </div>
                  <span class="font-mono text-[10px] text-slate-400 shrink-0">${C.esc(a.clock || "")}</span>
                </div>
              `).join("")}
            </div>
          ` : ""}
        `;
      })()}

      <!-- Instagram Feed Cards + Point-to-Point Route Connectors -->
      <div class="space-y-3">
        ${stops.length === 0 ? `
          <div class="p-6 text-center rounded-2xl bg-white dark:bg-[#111827] border border-dashed border-slate-300 dark:border-slate-700 ig-card space-y-2.5">
            <p class="text-sm font-extrabold">No stops in ${C.esc(meta.label)} yet</p>
            <p class="text-xs text-slate-500 dark:text-slate-400">Add an Instagram-worthy cafe, scenic spot, or experience — AI auto-fills hours, travel coords & menu.</p>
            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button type="button" data-action="open-add-spot" class="h-10 px-4 rounded-xl brand-gradient text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
                ${C.icon("sparkles", 14)}<span>Add Spot with AI</span>
              </button>
              <button type="button" data-action="open-swap" data-day="${C.esc(dayKey)}" data-idx="" class="h-10 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5">
                ${C.icon("compass", 14)}<span>Pick from Explore</span>
              </button>
            </div>
          </div>
        ` : ""}
        ${stops.map((stop, idx) => {
          const p = D.getPlaceById(stop.placeId) || { id: stop.placeId, name: stop.placeId, cat: "Sightseeing", zone: city.name, notes: "" };
          const conflict = getClosureConflict(p, uiState.activeDay);
          const isExp = uiState.expandedUid === stop.uid;
          const v = (st.votes && st.votes[stop.uid]) || { up: [], down: [] };
          if (!matchesProfileFilter(stop, v, uiState.profileFilter)) return "";
          if (!C.matchesSegment(p, uiState.segmentFilter)) return "";
          const upActive = v.up.includes(cousin);
          const downActive = v.down.includes(cousin);
          const mapsUrl = p.sourceUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + " " + (p.address || city.name))}`;
          const nextLeg = idx < stops.length - 1 ? transit.legs[idx] : null;
          const nextP = idx < stops.length - 1 ? D.getPlaceById(stops[idx + 1].placeId) : null;
          const showTipSeparate = stop.tip && p.famous && stop.tip !== p.famous;
          const isDuplicateOnDay = (placeCounts[stop.placeId] || 0) > 1;
          const isHereNow = hereAnchor && hereAnchor.stop.uid === stop.uid && hereAnchor.pinned;

          return `
            <article class="ig-card rounded-2xl bg-white dark:bg-[#111827] border ${conflict ? "border-rose-300 dark:border-rose-800" : isHereNow ? "border-emerald-500 dark:border-emerald-600" : "border-slate-200/90 dark:border-slate-800"} overflow-hidden">
              <!-- IG Post Header -->
              <div class="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0 cursor-pointer" data-action="open-detail" data-id="${C.esc(p.id)}" data-day="${C.esc(dayKey)}" data-idx="${idx}">
                  <span class="story-ring shrink-0">
                    <span class="w-8 h-8 rounded-full border-2 border-white dark:border-[#111827] brand-gradient text-white text-xs font-extrabold flex items-center justify-center">
                      ${C.esc((p.zone || p.cat || "S").charAt(0).toUpperCase())}
                    </span>
                  </span>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <h3 class="text-xs sm:text-sm font-extrabold truncate leading-tight">${C.esc(p.name)}</h3>
                      ${stop.by ? `<span class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold shrink-0 ${stop.by === cousin ? "brand-text" : "text-slate-600 dark:text-slate-300"}">${stop.by === cousin ? "Mine" : `by ${C.esc(stop.by)}`}</span>` : ""}
                    </div>
                    <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${C.esc(p.zone)} · ${C.esc(p.cat)} ${p.rating ? `· ★ ${C.esc(p.rating)}` : ""} · ~${T.formatDuration(stop.dur)}</p>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  ${isDuplicateOnDay ? `
                    <button type="button" data-action="merge-place-day" data-day="${C.esc(dayKey)}" data-id="${C.esc(p.id)}" title="Merge duplicate cards of this spot" class="h-8 px-2.5 rounded-full bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-1 shrink-0">
                      ${C.icon("sparkles", 12)}<span>Merge</span>
                    </button>
                  ` : ""}
                  <button type="button" data-action="open-swap" data-day="${C.esc(dayKey)}" data-idx="${idx}" class="h-8 px-2.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 shrink-0 hover:border-teal-500">
                    ${C.icon("swap", 13)}<span>Swap</span>
                  </button>
                </div>
              </div>

              <!-- Edge-to-Edge IG Photo Canvas + Glassmorphic Overlays -->
              <div class="relative cursor-pointer" data-action="open-detail" data-id="${C.esc(p.id)}" data-day="${C.esc(dayKey)}" data-idx="${idx}">
                ${C.renderArtwork(p, "w-full aspect-[16/10]", false, false)}
                <div class="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                  <span class="px-2.5 py-1 rounded-full bg-slate-950/60 backdrop-blur-sm text-white font-mono text-[11px] font-bold">${C.esc(stop.time)}</span>
                  <span class="px-2 py-1 rounded-full bg-slate-950/60 backdrop-blur-sm text-teal-200 font-mono text-[10px] font-bold">${T.formatDuration(stop.dur)}</span>
                  ${stop.mergedCount > 1 ? `<span class="px-2 py-1 rounded-full bg-teal-600/90 backdrop-blur-sm text-white font-mono text-[10px] font-bold">Merged · ${stop.mergedCount}×</span>` : ""}
                  ${conflict ? `<span class="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold">${C.esc(conflict)}</span>` : ""}
                </div>
                <div class="pointer-events-none absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-slate-950/60 backdrop-blur-sm text-white font-mono text-[11px] font-bold">
                  ${stop.cost > 0 ? "₹" + stop.cost + "/pp" : "Free"}
                </div>
              </div>

              <!-- IG Engagement Action Bar -->
              <div class="px-3.5 py-2 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80">
                <div class="flex items-center gap-2">
                  <button type="button" data-action="vote-stop" data-id="${C.esc(stop.uid)}" data-dir="up" class="h-8 px-2.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition ${upActive ? "bg-rose-500 text-white border-rose-500" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"}">
                    ${C.icon("heart", 14)}<span>${v.up.length}</span>
                  </button>
                  <button type="button" data-action="vote-stop" data-id="${C.esc(stop.uid)}" data-dir="down" class="h-8 px-2.5 rounded-full border text-xs font-bold flex items-center gap-1 transition ${downActive ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"}">
                    ${C.icon("thumbDown", 13)}<span>${v.down.length}</span>
                  </button>
                  <a href="${C.esc(mapsUrl)}" target="_blank" rel="noopener noreferrer" title="Open Maps" class="h-8 px-2.5 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center gap-1 text-xs font-bold">
                    ${C.icon("pin", 13)}<span>Map</span>
                  </a>
                  <button type="button" data-action="set-current-stop" data-id="${C.esc(stop.uid)}" title="Mark as your live current location for swap & traffic estimates" class="h-8 px-2.5 rounded-full border text-[11px] font-bold flex items-center gap-1 transition ${isHereNow ? "bg-emerald-600 text-white border-emerald-600" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"}">
                    <span>${isHereNow ? "● Here" : "Pin Here"}</span>
                  </button>
                </div>
                <button type="button" data-action="toggle-expand" data-id="${C.esc(stop.uid)}" class="text-xs font-bold brand-text">
                  ${isExp ? "less" : "edit · order"}
                </button>
              </div>

              <!-- To-the-Point Spec Strip + Famous & Tip Details -->
              <div class="px-3.5 py-2.5 space-y-1.5 text-xs">
                ${stop.fromName ? `
                  <div class="px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] flex items-center justify-between gap-2">
                    <span><strong class="font-extrabold">${C.esc(stop.by || "Traveler")}</strong> changed <span class="line-through opacity-65">${C.esc(stop.fromName)}</span> → <strong class="font-bold">${C.esc(p.name)}</strong></span>
                    ${stop.changedAt ? `<span class="font-mono text-[10px] text-amber-700 dark:text-amber-300 shrink-0">${C.esc(stop.changedAt)}</span>` : ""}
                  </div>
                ` : ""}
                <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">${C.icon("clock", 11)} ${C.esc(p.hours || "Daylight")}</span>
                  <span class="px-2 py-0.5 rounded-md ${p.closedDay && p.closedDay !== "None" ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300" : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"} font-semibold">${p.closedDay && p.closedDay !== "None" ? `Closed: ${C.esc(p.closedDay)}` : "Open Daily"}</span>
                  ${p.phone ? `<a href="${C.esc(C.sanitizeTel(p.phone))}" class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-slate-600 dark:text-slate-300">${C.esc(p.phone)}</a>` : ""}
                </div>
                ${(v.up.length || v.down.length) ? `
                  <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
                    ${v.up.length ? `<span class="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 font-bold">♥ Picked: ${C.esc(v.up.join(", "))}</span>` : ""}
                    ${v.down.length ? `<span class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold">Pass: ${C.esc(v.down.join(", "))}</span>` : ""}
                  </div>
                ` : ""}
                <p class="leading-relaxed text-slate-800 dark:text-slate-100">
                  <span class="font-extrabold brand-text mr-1">${p.famous ? "Must Try:" : "Highlight:"}</span>${C.esc(p.famous || stop.tip || p.notes || "Verified stop")}
                </p>
                ${showTipSeparate ? `<p class="text-[11px] leading-snug text-slate-500 dark:text-slate-400"><span class="font-bold text-slate-600 dark:text-slate-300">Note:</span> ${C.esc(stop.tip)}</p>` : ""}
                ${isExp ? `
                  <div class="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div class="text-[11px] text-slate-600 dark:text-slate-300">
                      <span class="font-bold text-slate-400 uppercase">Address:</span> ${C.esc(p.address || p.zone)}
                    </div>
                    ${v.up.length ? `<div class="text-[11px] text-rose-500 font-semibold">♥ Liked by ${C.esc(v.up.join(", "))}</div>` : ""}
                    <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div class="flex items-center gap-1.5">
                        <button type="button" data-action="move-stop" data-day="${C.esc(dayKey)}" data-idx="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""} class="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-40 font-semibold">Up</button>
                        <button type="button" data-action="move-stop" data-day="${C.esc(dayKey)}" data-idx="${idx}" data-dir="1" ${idx === stops.length - 1 ? "disabled" : ""} class="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-40 font-semibold">Down</button>
                      </div>
                      <button type="button" data-action="remove-stop" data-day="${C.esc(dayKey)}" data-idx="${idx}" class="h-8 px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 font-bold flex items-center gap-1">
                        ${C.icon("trash", 13)}<span>Remove</span>
                      </button>
                    </div>
                  </div>
                ` : ""}
              </div>
            </article>
            ${nextLeg && nextP ? `
              <div class="flex flex-col items-center gap-1">
                <div class="px-3 py-1 rounded-full border text-[11px] font-mono font-bold flex flex-wrap items-center justify-center gap-1.5 ${nextLeg.isLong || nextLeg.trafficLevel === "Heavy" ? "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300" : "bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"}">
                  <span>↓ ${C.esc(nextLeg.departClock || "")} · ${C.esc(nextLeg.label)}</span>
                  ${nextLeg.arriveClock ? `<span class="opacity-65">→ ${C.esc(nextLeg.arriveClock)}</span>` : ""}
                  ${trafficBadgeHtml(nextLeg.trafficLevel, nextLeg.trafficNote)}
                </div>
                ${nextLeg.trafficNote && nextLeg.mode === "cab" ? `<div class="text-[10px] text-slate-500 dark:text-slate-400 text-center">${C.esc(p.zone)} → ${C.esc(nextP.zone)} · ${C.esc(nextLeg.trafficNote)}</div>` : ""}
              </div>
            ` : ""}
          `;
        }).join("")}
        ${stops.length > 0 && !stops.some((s) => {
          const sp = D.getPlaceById(s.placeId) || { cat: "Sightseeing", name: s.placeId, notes: "" };
          return matchesProfileFilter(s, (st.votes && st.votes[s.uid]) || { up: [], down: [] }, uiState.profileFilter) && C.matchesSegment(sp, uiState.segmentFilter);
        }) ? `
          <div class="p-6 text-center rounded-2xl bg-white dark:bg-[#111827] border border-dashed border-slate-300 dark:border-slate-700 ig-card space-y-2">
            <p class="text-xs font-bold text-slate-500">No stops match these filters (${C.esc(uiState.segmentFilter)}${uiState.profileFilter !== "All" ? ` · ${C.esc(uiState.profileFilter)}` : ""}) on ${C.esc(meta.label)}.</p>
            <button type="button" data-action="reset-feed-filters" class="h-8 px-3 rounded-full brand-soft brand-text text-xs font-bold">Reset Filters</button>
          </div>
        ` : ""}
      </div>

      <button type="button" data-action="open-swap" data-day="${C.esc(dayKey)}" data-idx="" class="w-full h-12 rounded-2xl border-2 border-dashed border-teal-600/40 dark:border-teal-500/40 brand-text font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-teal-50/60 dark:hover:bg-teal-950/40 transition">
        ${C.icon("plus", 17)}<span>Add Stop to ${C.esc(meta.label)} (${C.esc(meta.date)})</span>
      </button>
    `;
    C.hydrateAllVisiblePhotos();
  }

  function selectDay(d) {
    uiState.activeDay = C.cleanInt(d, 1, 30, 1);
    uiState.expandedUid = null;
    renderPlanTab();
  }

  function setDay3Mode(mode) {
    const st = D.getState();
    st.day3Mode = mode === "snow" ? "snow" : "clear";
    D.saveState();
    renderPlanTab();
    showToast(st.day3Mode === "snow" ? "Switched Day 3 to Backup Plan" : "Switched Day 3 to Primary Plan");
  }

  function toggleStopExpand(uid) {
    uiState.expandedUid = uiState.expandedUid === uid ? null : uid;
    renderPlanTab();
  }

  function voteStop(uid, dir) {
    if (dir !== "up" && dir !== "down") return;
    const st = D.getState();
    const cousin = getActiveCousin();
    if (!st.votes[uid]) st.votes[uid] = { up: [], down: [] };
    const v = st.votes[uid];
    const had = v[dir].includes(cousin);
    v.up = v.up.filter((x) => x !== cousin);
    v.down = v.down.filter((x) => x !== cousin);
    if (!had) {
      v[dir].push(cousin);
      const dk = D.getActiveDayKey(uiState.activeDay);
      const stopHit = (st.days[dk] || []).find((s) => s.uid === uid);
      const pl = stopHit ? D.getPlaceById(stopHit.placeId) : null;
      if (pl) D.recordActivity({ who: cousin, action: dir === "up" ? "picked ♥" : "passed on", dayKey: dk, toName: pl.name });
    }
    D.saveState();
    renderPlanTab();
  }

  function applyConsecutiveMerge(dayKey, placeName) {
    const st = D.getState();
    const stops = st.days[dayKey];
    if (!stops || !T.mergeConsecutiveStops) return 0;
    const res = T.mergeConsecutiveStops(stops, st.votes);
    if (res.mergedPairs > 0) {
      T.rebalanceDayTimings(stops, D.getPlaceById);
      const mergedName = placeName || ((D.getPlaceById(res.mergedPlaceIds[0]) || {}).name) || "same spot";
      showToast(`Merged consecutive ${mergedName} timeline slots`);
    }
    return res.mergedPairs;
  }

  function moveStop(dayKey, idx, delta) {
    const arr = D.getState().days[dayKey];
    const target = idx + delta;
    if (!arr || target < 0 || target >= arr.length) return;
    const movedPlace = D.getPlaceById(arr[idx].placeId);
    const cousin = getActiveCousin();
    arr[idx].by = cousin;
    arr[idx].byId = D.getActiveProfileId();
    arr[idx].changedAt = shortNowClock();
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    D.recordActivity({ who: cousin, action: "reordered", dayKey, toName: movedPlace ? movedPlace.name : "stop", detail: delta < 0 ? "moved earlier" : "moved later" });
    applyConsecutiveMerge(dayKey);
    D.saveState();
    renderPlanTab();
  }

  function removeStop(dayKey, idx) {
    const st = D.getState();
    if (!st.days[dayKey] || idx < 0 || idx >= st.days[dayKey].length) return;
    const oldPlace = D.getPlaceById(st.days[dayKey][idx].placeId);
    const cousin = getActiveCousin();
    st.days[dayKey].splice(idx, 1);
    D.recordActivity({ who: cousin, action: "removed", dayKey, fromName: oldPlace ? oldPlace.name : "stop" });
    D.saveState();
    renderPlanTab();
    showToast("Stop removed");
  }

  function updateSwapTrafficHeader(prevPlace, nextPlace) {
    const pillEl = document.getElementById("swapLiveTrafficPill");
    if (!pillEl) return;
    const dep = Number.isFinite(uiState.swapDepartMins) ? uiState.swapDepartMins : 9 * 60;
    const tp = T.getTrafficProfile(dep, prevPlace, nextPlace || prevPlace);
    pillEl.innerHTML = `${trafficBadgeHtml(tp.level, tp.note)} <span class="text-[10px] text-slate-500 dark:text-slate-400 truncate">${C.esc(tp.note)}</span>`;
  }

  function setSwapDepartTime(hhmm) {
    const mins = T.parseStartMins(hhmm);
    if (mins === null) return;
    uiState.swapDepartMins = mins;
    if (uiState.swapContext) {
      const stops = D.getState().days[uiState.swapContext.dayKey] || [];
      const { index } = uiState.swapContext;
      const prevPlace = index !== null ? (index > 0 ? D.getPlaceById(stops[index - 1].placeId) : null) : (stops.length ? D.getPlaceById(stops[stops.length - 1].placeId) : null);
      const nextPlace = (index !== null && index < stops.length - 1) ? D.getPlaceById(stops[index + 1].placeId) : null;
      updateSwapTrafficHeader(prevPlace, nextPlace);
    }
    renderSwapList();
  }

  function resetSwapDepartTime() {
    if (!uiState.swapContext) return;
    const stops = D.getState().days[uiState.swapContext.dayKey] || [];
    uiState.swapDepartMins = getDefaultSlotDepartMins(stops, uiState.swapContext.index);
    const inp = document.getElementById("swapDepartInput");
    if (inp) inp.value = T.formatClock(uiState.swapDepartMins);
    setSwapDepartTime(T.formatClock(uiState.swapDepartMins));
  }

  // Route-Aware Swap & Feasibility Drawer
  function openSwapModal(dayKey, index) {
    const st = D.getState();
    if (!st.days[dayKey]) return;
    uiState.swapContext = { dayKey, index };
    uiState.swapCat = "All";
    uiState.swapSort = "fit";
    uiState.swapOnlyViable = false;
    const dayNum = Number((dayKey.match(/^(\d{1,2})/) || [1, 1])[1]);
    const meta = D.getDayMeta(dayNum);
    const stops = st.days[dayKey] || [];
    const curStop = index !== null ? stops[index] : null;
    const curPlace = curStop ? D.getPlaceById(curStop.placeId) : null;
    const prevPlace = index !== null
      ? (index > 0 ? D.getPlaceById(stops[index - 1].placeId) : null)
      : (stops.length ? D.getPlaceById(stops[stops.length - 1].placeId) : null);
    const nextStop = (index !== null && index < stops.length - 1) ? stops[index + 1] : null;
    const nextPlace = nextStop ? D.getPlaceById(nextStop.placeId) : null;
    const hereAnchor = resolveHereAnchor(stops);
    uiState.swapDepartMins = getDefaultSlotDepartMins(stops, index);

    document.getElementById("swapModalTitle").textContent = index !== null ? `Swap "${curPlace ? curPlace.name : "Stop"}"` : `Add Stop to ${meta.label} (${meta.date})`;
    const routeCtx = prevPlace && nextPlace
      ? `From ${prevPlace.name} → [?] → Before ${nextPlace.name}`
      : prevPlace ? `Coming from ${prevPlace.name}`
      : nextPlace ? `Before ${nextPlace.name}`
      : `Planning ${meta.label} (${meta.date})`;
    document.getElementById("swapModalSub").textContent = routeCtx;

    const ctxBar = document.getElementById("swapContextBar");
    if (ctxBar) {
      const nextStartStr = nextStop ? nextStop.time : "";
      ctxBar.innerHTML = `
        <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5 text-[11px]">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="font-bold text-slate-400 uppercase text-[10px]">Depart At</span>
              <input id="swapDepartInput" data-input-action="swap-depart-time" type="time" value="${C.esc(T.formatClock(uiState.swapDepartMins))}" class="h-7 px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-xs" />
              <button type="button" data-action="reset-swap-time" class="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-200">Slot</button>
            </div>
            ${hereAnchor && hereAnchor.place ? `<span class="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 truncate">${hereAnchor.pinned ? "Pinned:" : "Pos:"} ${C.esc(hereAnchor.place.name)}</span>` : ""}
          </div>
          <div id="swapLiveTrafficPill" class="flex flex-wrap items-center gap-1.5"></div>
          ${nextPlace ? `<div class="text-[10px] text-slate-500 dark:text-slate-400">Must reach <span class="font-bold text-slate-700 dark:text-slate-200">${C.esc(nextPlace.name)}</span> (${C.esc(nextStartStr || "flexible")})</div>` : ""}
        </div>
      `;
      updateSwapTrafficHeader(prevPlace, nextPlace);
    }

    document.getElementById("swapSearchInput").value = "";
    document.getElementById("swapCatChips").innerHTML = C.SWAP_CATS.map((c) => `
      <button type="button" data-action="set-swap-cat" data-cat="${c}" data-swapcat="${c}" class="px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition ${c === "All" ? "brand-bg text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"}">${c}</button>
    `).join("");
    document.getElementById("swapModal").classList.remove("hidden");
    renderSwapList();
  }

  function setSwapCat(cat) {
    if (!C.SWAP_CATS.includes(cat)) return;
    uiState.swapCat = cat;
    document.querySelectorAll("[data-swapcat]").forEach((btn) => {
      const act = btn.dataset.swapcat === cat;
      btn.className = `px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition ${act ? "brand-bg text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"}`;
    });
    renderSwapList();
  }

  function renderSwapList() {
    if (!uiState.swapContext) return;
    const st = D.getState();
    const { dayKey, index } = uiState.swapContext;
    const stops = st.days[dayKey] || [];
    const q = (document.getElementById("swapSearchInput").value || "").toLowerCase().trim();
    const dayNum = Number((String(dayKey).match(/^(\d{1,2})/) || [1, 1])[1]);
    const curStop = index !== null ? stops[index] : null;
    const curPlace = curStop ? D.getPlaceById(curStop.placeId) : null;
    const curCost = curStop ? (Number(curStop.cost) || 0) : 0;
    const prevPlace = index !== null
      ? (index > 0 ? D.getPlaceById(stops[index - 1].placeId) : null)
      : (stops.length ? D.getPlaceById(stops[stops.length - 1].placeId) : null);
    const nextStop = (index !== null && index < stops.length - 1) ? stops[index + 1] : null;
    const nextPlace = nextStop ? D.getPlaceById(nextStop.placeId) : null;
    const nextStopStartMins = nextStop ? T.parseStartMins(nextStop.time) : null;
    const depMins = Number.isFinite(uiState.swapDepartMins) ? uiState.swapDepartMins : getDefaultSlotDepartMins(stops, index);

    const verdictWeight = { go: 0, tight: 1, avoid: 2 };
    let rawMatches = D.getAllWikiPlaces().filter((p) => {
      if (!C.matchesSegment(p, uiState.swapCat)) return false;
      if (q && !`${p.name} ${p.zone} ${p.cat} ${p.famous || ""} ${p.notes}`.toLowerCase().includes(q)) return false;
      return true;
    }).map((p) => {
      const conflict = getClosureConflict(p, dayNum);
      const routeEval = T.evaluateSwapFeasibility(p, {
        prevPlace, nextPlace, curPlace, departMins: depMins, nextStopStartMins, conflictText: conflict
      });
      return { place: p, conflict, routeEval };
    });

    if (uiState.swapOnlyViable) {
      rawMatches = rawMatches.filter((m) => m.routeEval.verdict !== "avoid");
    }

    if (uiState.swapSort === "fit") {
      rawMatches.sort((a, b) => (verdictWeight[a.routeEval.verdict] - verdictWeight[b.routeEval.verdict]) || (a.routeEval.newMins - b.routeEval.newMins));
    } else if (uiState.swapSort === "route") {
      rawMatches.sort((a, b) => (Boolean(a.conflict) - Boolean(b.conflict)) || (a.routeEval.newMins - b.routeEval.newMins));
    } else if (uiState.swapSort === "rating") {
      rawMatches.sort((a, b) => (b.place.rating || 0) - (a.place.rating || 0));
    } else if (uiState.swapSort === "cost") {
      rawMatches.sort((a, b) => (a.place.cost || 0) - (b.place.cost || 0));
    }

    const sortBar = `
      <div class="flex items-center justify-between gap-2 pb-1 text-[11px]">
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          ${[
            { id: "fit", label: "Best Swap Fit" },
            { id: "route", label: "Fastest Route" },
            { id: "rating", label: "Top Rated" },
            { id: "cost", label: "Lowest Cost" }
          ].map((sb) => `<button type="button" data-action="set-swap-sort" data-sort="${sb.id}" class="px-2.5 py-1 rounded-full font-bold shrink-0 ${uiState.swapSort === sb.id ? "brand-soft brand-text" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}">${sb.label}</button>`).join("")}
        </div>
        <button type="button" data-action="toggle-swap-viable" class="px-2.5 py-1 rounded-full font-bold shrink-0 border ${uiState.swapOnlyViable ? "bg-emerald-600 text-white border-emerald-600" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"}">
          Viable Only
        </button>
      </div>
    `;

    document.getElementById("swapModalList").innerHTML = sortBar + (rawMatches.length === 0
      ? `<div class="p-6 text-center text-xs text-slate-400">No spots match filters — uncheck Viable Only or tap + Add Spot to AI-fill a spot.</div>`
      : rawMatches.map(({ place: p, conflict, routeEval }) => {
        const delta = p.cost - curCost;
        const deltaLabel = curStop ? (delta === 0 ? "Same ₹" : delta > 0 ? `+₹${delta}/pp` : `-₹${Math.abs(delta)}/pp`) : (p.cost > 0 ? `₹${p.cost}/pp` : "Free");
        const dMin = routeEval.deltaMins;
        const isAdjacentMatch = (prevPlace && prevPlace.id === p.id) || (nextPlace && nextPlace.id === p.id);
        const isSameDayDup = !isAdjacentMatch && stops.some((s, i) => s.placeId === p.id && i !== index);
        const timeDeltaBadge = prevPlace || nextPlace
          ? (curPlace
              ? (dMin < -5 ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-mono font-bold">${dMin}m faster</span>`
                : dMin > 15 ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-mono font-bold">+${dMin}m detour</span>`
                : `<span class="px-2 py-0.5 rounded-full brand-soft brand-text font-mono font-bold">${dMin >= 0 ? "+" + dMin : dMin}m leg</span>`)
              : `<span class="px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-mono font-bold">+${T.formatDuration(routeEval.newMins)} drive</span>`)
          : "";

        const timelineSteps = [];
        if (prevPlace && routeEval.legIn) {
          timelineSteps.push(`Leave ${T.formatClock(routeEval.departMins)} → ${routeEval.legIn.label}`);
        }
        timelineSteps.push(`At ${p.name.split(" ")[0]}: ${T.formatClock(routeEval.arriveMins)}–${T.formatClock(routeEval.leaveMins)}`);
        if (nextPlace && routeEval.legOut) {
          timelineSteps.push(`${routeEval.legOut.label} → ${nextPlace.name.split(" ")[0]} ${T.formatClock(routeEval.reachNextMins)}`);
        }

        const cardTone = routeEval.verdict === "avoid"
          ? "border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20"
          : routeEval.verdict === "tight"
          ? "border-amber-200 dark:border-amber-800/70 bg-amber-50/30 dark:bg-amber-950/10"
          : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50";

        return `
          <div class="p-3 rounded-2xl border ${cardTone} space-y-2">
            <div class="flex items-start gap-3">
              ${C.renderArtwork(p, "w-16 h-16 rounded-xl")}
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-1.5">
                  <h4 class="text-xs sm:text-sm font-extrabold truncate">${C.esc(p.name)}</h4>
                  ${p.rating ? `<span class="text-[11px] font-mono font-bold text-amber-500 shrink-0">★${C.esc(p.rating)}</span>` : ""}
                </div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${C.esc(p.zone)} · ${C.esc(p.cat)} · ~${T.formatDuration(routeEval.stayMins)} · <span class="font-mono font-semibold">${deltaLabel}</span></div>
                <div class="flex flex-wrap items-center gap-1.5 mt-1 text-[10px]">
                  ${verdictBadgeHtml(routeEval.verdict, routeEval.verdictLabel)}
                  ${timeDeltaBadge}
                  ${routeEval.legIn ? trafficBadgeHtml(routeEval.legIn.trafficLevel, routeEval.legIn.trafficNote) : ""}
                  ${isAdjacentMatch ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-bold">Auto-merges</span>` : ""}
                  ${isSameDayDup ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-bold">Already in Day ${dayNum}</span>` : ""}
                  <span class="px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">${C.esc(p.hours || "Daylight")}</span>
                </div>
              </div>
              <div class="flex flex-col gap-1 shrink-0">
                <button type="button" data-action="apply-swap" data-id="${C.esc(p.id)}" class="h-8 px-3 rounded-xl ${routeEval.verdict === "avoid" ? "bg-rose-600 text-white" : routeEval.verdict === "tight" ? "bg-amber-600 text-white" : "brand-bg text-white"} text-xs font-bold">
                  ${uiState.swapContext.index !== null ? "Use" : "Add"}
                </button>
                <button type="button" data-action="open-detail" data-id="${C.esc(p.id)}" data-day="${C.esc(dayKey)}" data-idx="${index !== null ? index : ""}" class="h-7 px-2.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                  Details
                </button>
              </div>
            </div>
            <div class="text-[11px] font-mono text-sky-700 dark:text-sky-300 bg-sky-50/70 dark:bg-sky-950/30 px-2.5 py-1.5 rounded-lg leading-snug">
              ${C.esc(timelineSteps.join("  ·  "))}
            </div>
            <div class="text-[11px] leading-snug ${routeEval.verdict === "avoid" ? "text-rose-700 dark:text-rose-300 font-semibold" : "text-slate-600 dark:text-slate-300"}">
              ${C.esc(routeEval.reasons.slice(0, 2).join(" · "))}
            </div>
          </div>
        `;
      }).join(""));
    C.hydrateAllVisiblePhotos();
  }

  function applySwap(placeId) {
    if (!uiState.swapContext) return;
    const p = D.getPlaceById(placeId);
    if (!p) return;
    const st = D.getState();
    const { dayKey, index } = uiState.swapContext;
    const suggestedDur = T.estimateSuggestedDuration(p);
    const cousin = getActiveCousin();
    const cousinId = D.getActiveProfileId();
    const nowClk = shortNowClock();
    let defaultToast = "";
    if (index !== null && st.days[dayKey][index]) {
      const old = st.days[dayKey][index];
      const oldPlace = D.getPlaceById(old.placeId);
      const prevName = oldPlace ? oldPlace.name : old.placeId;
      st.days[dayKey][index] = {
        uid: old.uid, placeId: p.id, time: old.time, dur: suggestedDur, cost: p.cost,
        tip: p.notes || p.famous, by: cousin, byId: cousinId, fromName: prevName !== p.name ? prevName : (old.fromName || ""), changedAt: nowClk
      };
      D.recordActivity({ who: cousin, profileId: cousinId, action: "swapped", dayKey, fromName: prevName, toName: p.name });
      defaultToast = `${cousin} swapped ${prevName} → ${p.name} (~${T.formatDuration(suggestedDur)})`;
    } else {
      st.days[dayKey].push({
        uid: "stop_" + Date.now(), placeId: p.id, time: "Flexible", dur: suggestedDur,
        cost: p.cost, tip: p.notes || p.famous, by: cousin, byId: cousinId, changedAt: nowClk
      });
      D.recordActivity({ who: cousin, profileId: cousinId, action: "added", dayKey, toName: p.name });
      defaultToast = `${cousin} added ${p.name} (~${T.formatDuration(suggestedDur)})`;
    }
    const mergedCount = applyConsecutiveMerge(dayKey, p.name);
    if (!mergedCount) showToast(defaultToast);
    D.saveState();
    closeModal("swapModal");
    renderPlanTab();
  }

  // Instagram Explore Wiki Tab
  function renderWikiTab() {
    const el = document.getElementById("tab-wiki");
    if (!el) return;
    const places = D.getAllWikiPlaces();
    const city = D.getActiveCity();
    el.innerHTML = `
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold">${C.esc(city.name)} Explore</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">${places.length} spots from Sheet DB (_Places)</p>
          </div>
          <button type="button" data-action="open-add-spot" class="h-9 px-3.5 rounded-full brand-gradient text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0 shadow-xs">
            ${C.icon("sparkles", 13)}<span>Add Spot</span>
          </button>
        </div>

        <input id="wikiSearchInput" data-input-action="wiki-search" type="text" value="${C.esc(uiState.wikiQuery)}" placeholder="Search cafes, lakes, views, dishes..." class="w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-[#0F766E]" />

        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          ${C.WIKI_CATS.map((c) => `
            <button type="button" data-action="set-wiki-cat" data-cat="${c}" class="px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition ${uiState.wikiCat === c ? "brand-bg text-white shadow-xs" : "bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"}">${c}</button>
          `).join("")}
        </div>

        <div id="wikiCardsGrid" class="grid grid-cols-1 sm:grid-cols-2 gap-3.5"></div>
      </div>
    `;
    renderWikiCardsOnly();
  }

  function renderWikiCardsOnly() {
    const grid = document.getElementById("wikiCardsGrid");
    if (!grid) return;
    const q = uiState.wikiQuery.toLowerCase().trim();
    const filtered = D.getAllWikiPlaces().filter((p) => {
      if (!C.matchesSegment(p, uiState.wikiCat)) return false;
      if (q && !`${p.name} ${p.zone} ${p.cat} ${p.address} ${p.famous || ""} ${p.notes} ${p.phone}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="col-span-full p-8 text-center text-sm text-slate-400 space-y-3"><p>No places match yet in ${C.esc(D.getActiveCity().name)}.</p><button type="button" data-action="open-add-spot" class="h-9 px-4 rounded-full brand-gradient text-white text-xs font-bold inline-flex items-center gap-1.5">${C.icon("sparkles", 13)}<span>Add Spot with AI</span></button></div>`;
      return;
    }

    grid.innerHTML = filtered.map((p) => {
      const isAlert = p.status.includes("Closed") || p.status.includes("Conflict") || p.status.includes("Book");
      return `
        <article class="ig-card rounded-2xl bg-white dark:bg-[#111827] border ${p.status === "Closed Alert" ? "border-rose-300 dark:border-rose-800" : "border-slate-200/90 dark:border-slate-800"} overflow-hidden flex flex-col justify-between">
          <div data-action="open-detail" data-id="${C.esc(p.id)}" class="cursor-pointer">
            ${C.renderArtwork(p, "w-full h-44", true, false)}
            <div class="p-3.5 space-y-1.5">
              <div class="flex items-start justify-between gap-2">
                <h3 class="text-sm font-extrabold leading-snug">${C.esc(p.name)}</h3>
                <span class="font-mono text-xs font-bold shrink-0 brand-text">${p.cost > 0 ? "₹" + p.cost : "Free"}</span>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === "Closed Alert" ? "bg-rose-100 text-[#E11D48] dark:bg-rose-950 dark:text-rose-300" : isAlert ? "bg-amber-100 text-[#D97706] dark:bg-amber-950 dark:text-amber-300" : "brand-soft brand-text"}">${C.esc(formatStatusLabel(p.status))}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">~${T.formatDuration(T.estimateSuggestedDuration(p))} stay</span>
                ${p.closedDay && p.closedDay !== "None" && p.closedDay !== "Closed" ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">Closed ${C.esc(p.closedDay)}</span>` : ""}
              </div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${C.icon("clock", 11)} ${C.esc(p.hours || "Daylight")}</div>
              <p class="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">${C.esc(p.famous || p.notes)}</p>
            </div>
          </div>
          <div class="px-3.5 py-2.5 bg-slate-50/70 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <button type="button" data-action="open-detail" data-id="${C.esc(p.id)}" class="text-xs font-bold text-slate-600 dark:text-slate-300">Details →</button>
            <button type="button" data-action="quick-add" data-id="${C.esc(p.id)}" class="h-8 px-3 rounded-full brand-bg text-white text-xs font-bold flex items-center gap-1">
              ${C.icon("bookmark", 12)}<span>Day ${uiState.activeDay}</span>
            </button>
          </div>
        </article>
      `;
    }).join("");
    C.hydrateAllVisiblePhotos();
  }

  function quickAddToActiveDay(placeId) {
    const p = D.getPlaceById(placeId);
    if (!p) return;
    const st = D.getState();
    const conflict = getClosureConflict(p, uiState.activeDay);
    const dk = D.getActiveDayKey(uiState.activeDay);
    if (!st.days[dk]) st.days[dk] = [];
    const lastPlace = st.days[dk].length ? D.getPlaceById(st.days[dk][st.days[dk].length - 1].placeId) : null;
    const leg = lastPlace ? T.estimateTravel(lastPlace, p) : null;
    const cousin = getActiveCousin();
    const cousinId = D.getActiveProfileId();
    st.days[dk].push({ uid: "wiki_" + Date.now(), placeId: p.id, time: "Flexible", dur: T.estimateSuggestedDuration(p), cost: p.cost, tip: p.notes || p.famous, by: cousin, byId: cousinId, changedAt: shortNowClock() });
    D.recordActivity({ who: cousin, profileId: cousinId, action: "added", dayKey: dk, toName: p.name });
    const mergedCount = applyConsecutiveMerge(dk, p.name);
    D.saveState();
    if (!mergedCount) {
      const travelNote = leg && leg.mins ? ` · ${leg.label} from ${lastPlace.zone}` : "";
      showToast(conflict ? `Added to Day ${uiState.activeDay} (${conflict})` : `Saved ${p.name}${travelNote}`);
    }
  }

  function openDetailModal(placeId, slotIdx = null, dayKeyOverride = null) {
    const p = D.getPlaceById(placeId);
    if (!p) return;
    const st = D.getState();
    const city = D.getActiveCity();
    const activeKey = dayKeyOverride || D.getActiveDayKey(uiState.activeDay);
    const dayNum = Number((String(activeKey).match(/^(\d{1,2})/) || [1, uiState.activeDay])[1]);
    const meta = D.getDayMeta(dayNum, city);
    const activeStops = st.days[activeKey] || [];
    const slotStop = (slotIdx !== null && slotIdx !== undefined && activeStops[slotIdx]) ? activeStops[slotIdx] : null;

    let fromPlace = null;
    let nextPlace = null;
    let nextStopStartMins = null;
    let departMins = 9 * 60;
    if (slotStop) {
      fromPlace = slotIdx > 0 ? D.getPlaceById(activeStops[slotIdx - 1].placeId) : null;
      const nxt = slotIdx < activeStops.length - 1 ? activeStops[slotIdx + 1] : null;
      nextPlace = nxt ? D.getPlaceById(nxt.placeId) : null;
      nextStopStartMins = nxt ? T.parseStartMins(nxt.time) : null;
      departMins = getDefaultSlotDepartMins(activeStops, slotIdx);
    } else if (uiState.swapContext && uiState.swapContext.dayKey === activeKey) {
      const idx = uiState.swapContext.index;
      fromPlace = idx !== null ? (idx > 0 ? D.getPlaceById(activeStops[idx - 1].placeId) : null) : (activeStops.length ? D.getPlaceById(activeStops[activeStops.length - 1].placeId) : null);
      const nxt = (idx !== null && idx < activeStops.length - 1) ? activeStops[idx + 1] : null;
      nextPlace = nxt ? D.getPlaceById(nxt.placeId) : null;
      nextStopStartMins = nxt ? T.parseStartMins(nxt.time) : null;
      departMins = Number.isFinite(uiState.swapDepartMins) ? uiState.swapDepartMins : getDefaultSlotDepartMins(activeStops, idx);
    } else {
      const anchor = resolveHereAnchor(activeStops);
      if (anchor && anchor.place && anchor.place.id !== p.id) {
        fromPlace = anchor.place;
        departMins = getDefaultSlotDepartMins(activeStops, anchor.idx + 1);
      } else {
        const lastStop = activeStops.length ? activeStops[activeStops.length - 1] : null;
        fromPlace = lastStop && lastStop.placeId !== p.id ? D.getPlaceById(lastStop.placeId) : null;
        departMins = getDefaultSlotDepartMins(activeStops, null);
      }
    }

    const dayConflict = getClosureConflict(p, dayNum);
    const stayMins = slotStop ? (Number(slotStop.dur) || T.estimateSuggestedDuration(p)) : T.estimateSuggestedDuration(p);
    const feas = T.evaluateSwapFeasibility(p, {
      prevPlace: fromPlace,
      nextPlace,
      curPlace: slotStop ? p : null,
      departMins,
      nextStopStartMins,
      conflictText: dayConflict,
      stayMins
    });
    const stayEst = T.formatDuration(stayMins);
    const mapsUrl = p.sourceUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + " " + (p.address || city.name))}`;

    document.getElementById("detailModalBody").innerHTML = `
      ${C.renderArtwork(p, "w-full aspect-[16/9] rounded-2xl", true, true)}
      <div class="space-y-1.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold brand-soft brand-text">${C.esc(formatStatusLabel(p.status))}</span>
          ${verdictBadgeHtml(feas.verdict, slotStop ? (feas.verdict === "go" ? "Schedule On Track" : feas.verdictLabel) : feas.verdictLabel)}
          ${p.extra && p.extra.best_time ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">Best: ${C.esc(p.extra.best_time)}</span>` : ""}
          ${p.closedDay && p.closedDay !== "None" ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-[#E11D48] dark:bg-rose-950 dark:text-rose-300">Closed: ${C.esc(p.closedDay)}</span>` : ""}
        </div>
        <h2 class="text-lg font-extrabold leading-tight">${C.esc(p.name)}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">${C.esc(p.address || p.zone)}</p>
      </div>

      <!-- Live Timeline, Traffic & Swap Check Card -->
      <div class="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/50 space-y-2 text-xs">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300">${fromPlace ? `Route from ${C.esc(fromPlace.name)}` : `${C.esc(meta.label)} Timing Check`}</span>
          ${feas.legIn ? trafficBadgeHtml(feas.legIn.trafficLevel, feas.legIn.trafficNote) : trafficBadgeHtml(T.getTrafficProfile(departMins, p, p).level, T.getTrafficProfile(departMins, p, p).note)}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
          <div class="p-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
            <div class="text-[10px] font-sans font-bold uppercase text-slate-400">Travel & Traffic</div>
            <div class="font-bold mt-0.5">${feas.legIn ? C.esc(feas.legIn.label) : "Starting stop"}</div>
            ${feas.legIn && feas.legIn.trafficNote ? `<div class="text-[10px] font-sans text-slate-500 dark:text-slate-400 mt-0.5">${C.esc(feas.legIn.trafficNote)}</div>` : ""}
          </div>
          <div class="p-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800">
            <div class="text-[10px] font-sans font-bold uppercase text-slate-400">Projected Window (${C.esc(meta.label)})</div>
            <div class="font-bold mt-0.5">${slotStop ? C.esc(slotStop.time) : `${T.formatClock(feas.arriveMins)}–${T.formatClock(feas.leaveMins)}`} (~${stayEst})</div>
            <div class="text-[10px] font-sans text-slate-500 dark:text-slate-400 mt-0.5">Open: ${C.esc(p.hours || "Daylight")}</div>
          </div>
        </div>
        <div class="text-[11px] leading-snug ${feas.verdict === "avoid" ? "text-rose-700 dark:text-rose-300 font-bold" : "text-slate-700 dark:text-slate-200"}">
          ${C.esc(feas.reasons.join(" · "))}${nextPlace && feas.legOut ? ` · Next (${nextPlace.name}): ${feas.legOut.label}` : ""}
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2.5 text-xs">
        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <div class="text-[10px] font-bold uppercase text-slate-400">Hours</div>
          <div class="font-bold mt-0.5">${C.esc(p.hours || "Daylight")}</div>
        </div>
        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <div class="text-[10px] font-bold uppercase text-slate-400">Est. Cost / Person</div>
          <div class="font-mono font-extrabold text-sm brand-text mt-0.5">${p.cost > 0 ? "₹" + p.cost + " / pp" : "Free Entry"}</div>
        </div>
        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <div class="text-[10px] font-bold uppercase text-slate-400">Suggested Stay</div>
          <div class="font-mono font-extrabold mt-0.5">~${stayEst}</div>
        </div>
        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <div class="text-[10px] font-bold uppercase text-slate-400">${fromPlace ? `From ${C.esc(fromPlace.zone)}` : "Zone Belt"}</div>
          <div class="font-mono font-bold text-sky-700 dark:text-sky-300 mt-0.5">${feas.legIn ? C.esc(feas.legIn.label) : C.esc(p.zone)}</div>
        </div>
      </div>
      ${p.famous ? `
        <div class="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 space-y-1">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#D97706] dark:text-amber-300">Famous Menu & Vibes</div>
          <p class="text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100">${C.esc(p.famous)}</p>
        </div>
      ` : ""}
      <div class="p-3.5 rounded-2xl brand-soft border space-y-1">
        <div class="text-[11px] font-extrabold uppercase tracking-wider brand-text">Field Notes</div>
        <p class="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">${C.esc(p.notes || "Curated spot.")}</p>
      </div>
      <div class="flex flex-wrap gap-2 pt-1">
        <a href="${C.esc(mapsUrl)}" target="_blank" rel="noopener noreferrer" class="flex-1 h-11 px-4 rounded-xl brand-bg text-white text-xs font-bold flex items-center justify-center gap-1.5">
          ${C.icon("pin", 15)}<span>Open in Maps</span>${C.icon("external", 13)}
        </a>
        ${p.phone ? `<a href="${C.esc(C.sanitizeTel(p.phone))}" class="h-11 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5">${C.icon("phone", 15)}<span>${C.esc(p.phone)}</span></a>` : ""}
        ${slotStop ? `
          <button type="button" data-action="open-swap-from-detail" data-day="${C.esc(activeKey)}" data-idx="${slotIdx}" class="w-full h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5">
            ${C.icon("swap", 15)}<span>Compare Alternatives & Swap This Slot</span>
          </button>
        ` : `
          <button type="button" data-action="quick-add-close-detail" data-id="${C.esc(p.id)}" class="w-full h-11 rounded-xl border border-teal-600 brand-text text-xs font-extrabold flex items-center justify-center gap-1.5">
            ${C.icon("plus", 15)}<span>Save to ${C.esc(meta.label)} (${C.esc(meta.date)})</span>
          </button>
        `}
      </div>
    `;
    document.getElementById("detailModal").classList.remove("hidden");
    C.hydrateAllVisiblePhotos();
  }

  // AI + Manual Spot Modal
  function openAddSpotModal() {
    const body = document.getElementById("addSpotModalBody");
    if (!body) return;
    const city = D.getActiveCity();
    const catOptions = ["Cafe", "Food", "Sightseeing", "Hiking", "Trek", "Temple", "Nature", "Heritage", "Walk", "Market", "Experience", "Stay", "Essential"];
    const closedOptions = ["None", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Closed"];

    body.innerHTML = `
      <div class="p-3.5 rounded-2xl brand-soft border space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold brand-text flex items-center gap-1.5">${C.icon("sparkles", 14)}<span>AI Spot Auto-Fill (${C.esc(city.name)})</span></span>
          <span class="text-[10px] font-mono text-slate-500">${D.runtime.localBridge ? "Local Env Key" : "Apps Script"}</span>
        </div>
        <div class="flex gap-2">
          <input id="aiSpotQuery" type="text" maxlength="280" placeholder="Google Maps link or place name..." class="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs" />
          <button id="aiEnrichBtn" type="button" data-action="ai-enrich-spot" class="h-10 px-3.5 rounded-xl brand-gradient text-white text-xs font-extrabold shrink-0">Auto-Fill</button>
        </div>
        <p id="aiEnrichStatus" class="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">Paste a Google Maps URL or place name — Gemini formats hours, cost, menu & alerts cleanly.</p>
      </div>
      <form data-submit-action="add-spot" class="space-y-3 text-xs">
        <input id="spotSourceUrl" type="hidden" value="" />
        <input id="spotExtraJson" type="hidden" value="{}" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div><label class="text-[10px] font-bold uppercase text-slate-400">Name *</label><input id="spotName" type="text" maxlength="90" required placeholder="e.g. Revolver Espresso" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" /></div>
          <div><label class="text-[10px] font-bold uppercase text-slate-400">Category</label><select id="spotCat" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">${catOptions.map((c) => `<option value="${c}">${c}</option>`).join("")}</select></div>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="text-[10px] font-bold uppercase text-slate-400">Zone / Neighborhood</label><input id="spotZone" type="text" maxlength="48" placeholder="${C.esc(city.name)}" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" /></div>
          <div><label class="text-[10px] font-bold uppercase text-slate-400">Cost / Person (₹)</label><input id="spotCost" type="number" min="0" max="100000" value="0" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono" /></div>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="text-[10px] font-bold uppercase text-slate-400">Hours</label><input id="spotHours" type="text" maxlength="80" placeholder="9:00 AM–10:00 PM" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" /></div>
          <div><label class="text-[10px] font-bold uppercase text-slate-400">Closed Day</label><select id="spotClosedDay" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">${closedOptions.map((d) => `<option value="${d}">${d === "None" ? "Open Daily" : d}</option>`).join("")}</select></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div><label class="text-[10px] font-bold uppercase text-slate-400">Phone</label><input id="spotPhone" type="text" maxlength="24" placeholder="Optional" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono" /></div>
          <div><label class="text-[10px] font-bold uppercase text-slate-400">Address</label><input id="spotAddress" type="text" maxlength="140" placeholder="Landmark" class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" /></div>
        </div>
        <div><label class="text-[10px] font-bold uppercase text-slate-400">Famous Dishes / Vibe</label><input id="spotFamous" type="text" maxlength="300" placeholder="Must-try coffee, sunset rooftop..." class="mt-1 w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" /></div>
        <div><label class="text-[10px] font-bold uppercase text-slate-400">Notes / Tips</label><textarea id="spotNotes" rows="2" maxlength="360" placeholder="Booking tips, parking, vibe..." class="mt-1 w-full p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"></textarea></div>
        <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <input id="spotAddToDay" type="checkbox" checked class="w-4 h-4 accent-[#0F766E] rounded" />
          <span>Also add directly to Day ${uiState.activeDay} feed</span>
        </label>
        <button type="submit" class="w-full h-11 rounded-xl brand-bg text-white text-xs font-extrabold">Save Spot to ${C.esc(city.name)} & Sheet DB</button>
      </form>
    `;
    document.getElementById("addSpotModal").classList.remove("hidden");
  }

  async function enrichSpotWithAI() {
    const qEl = document.getElementById("aiSpotQuery");
    const stEl = document.getElementById("aiEnrichStatus");
    const btn = document.getElementById("aiEnrichBtn");
    const q = C.cleanStr(qEl ? qEl.value : "", 280, "");
    if (!q) { if (stEl) stEl.textContent = "Enter a Google Maps URL or place name first."; return; }
    if (btn) { btn.disabled = true; btn.textContent = "Thinking..."; }
    if (stEl) stEl.textContent = "Fetching live verified details via Gemini...";
    try {
      const data = await D.enrichSpotViaBackend(q);
      if (!C.isPlainObject(data) || data.ok === false || !C.isPlainObject(data.spot)) {
        const msg = (C.isPlainObject(data) && C.cleanStr(data.error, 140, "")) || "AI enrichment unavailable.";
        if (stEl) stEl.textContent = msg;
        showToast(msg);
        return;
      }
      const sp = D.sanitizePlace({ ...data.spot, sourceUrl: /^https:\/\//i.test(q) ? q : (data.spot.sourceUrl || "") });
      if (!sp) throw new Error("Empty spot");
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
      const extraMeta = {};
      if (Number.isFinite(Number(data.spot.suggested_mins))) extraMeta.suggested_mins = C.cleanInt(data.spot.suggested_mins, 15, 600, 60);
      if (Number.isFinite(Number(data.spot.lat)) && Number.isFinite(Number(data.spot.lng))) {
        extraMeta.lat = Number(data.spot.lat);
        extraMeta.lng = Number(data.spot.lng);
      }
      if (data.spot.best_time) extraMeta.best_time = C.cleanStr(data.spot.best_time, 32, "");
      document.getElementById("spotExtraJson").value = JSON.stringify(extraMeta);
      if (stEl) stEl.textContent = "Auto-filled with route coords & timing! Review and tap Save Spot.";
      showToast("AI Auto-Filled!");
    } catch (err) {
      if (stEl) stEl.textContent = "Could not reach AI bridge — fill manually below.";
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Auto-Fill"; }
    }
  }

  function saveCustomSpot(e) {
    e.preventDefault();
    const city = D.getActiveCity();
    const st = D.getState();
    let parsedExtra = {};
    try { parsedExtra = C.safeJsonParse(document.getElementById("spotExtraJson").value || "{}") || {}; } catch (err) {}
    const spot = D.sanitizePlace({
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
      extra: parsedExtra,
      status: "Verified"
    });
    if (!spot) { showToast("Enter a spot name"); return; }
    st.customPlaces = Array.isArray(st.customPlaces) ? st.customPlaces : [];
    st.customPlaces.unshift(spot);
    const addDay = document.getElementById("spotAddToDay");
    if (addDay && addDay.checked) {
      const dk = D.getActiveDayKey(uiState.activeDay);
      const cousin = getActiveCousin();
      const cousinId = D.getActiveProfileId();
      if (!st.days[dk]) st.days[dk] = [];
      st.days[dk].push({ uid: "cust_" + Date.now(), placeId: spot.id, time: "Flexible", dur: T.estimateSuggestedDuration(spot), cost: spot.cost, tip: spot.notes || spot.famous, by: cousin, byId: cousinId, changedAt: shortNowClock() });
      D.recordActivity({ who: cousin, profileId: cousinId, action: "added", dayKey: dk, toName: spot.name });
      applyConsecutiveMerge(dk, spot.name);
    }
    D.saveState();
    closeModal("addSpotModal");
    renderAll();
    showToast(`Saved ${spot.name}!`);
  }

  // Edit Any Day Modal
  function openEditDayModal(dayNum) {
    const city = D.getActiveCity();
    const meta = D.getDayMeta(dayNum, city);
    document.getElementById("editDayNumInput").value = String(dayNum);
    document.getElementById("editDayDateInput").value = meta.date;
    document.getElementById("editDayTitleInput").value = meta.title;
    document.getElementById("editDaySubInput").value = meta.subtitle || "";
    document.getElementById("editDayModal").classList.remove("hidden");
  }

  // Notes Tab
  function renderNotesTab() {
    const el = document.getElementById("tab-notes");
    if (!el) return;
    const st = D.getState();
    const city = D.getActiveCity();
    const cousin = getActiveCousin();
    const dayNums = D.getCityDayNumbers(city, st);
    const filtered = (st.notes || []).filter((n) => uiState.noteFilter === "All" || n.tag === uiState.noteFilter);

    el.innerHTML = `
      <div class="space-y-4">
        <div>
          <h2 class="text-base sm:text-lg font-extrabold">${C.esc(city.name)} · Group Room</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Posting as <span class="font-bold brand-text">${C.esc(cousin)}</span> · Partitioned in <span class="font-mono">_Notes (${C.esc(city.id)})</span></p>
        </div>
        <form data-submit-action="add-note" class="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-2.5">
          <div class="grid grid-cols-2 gap-2">
            <select id="newNoteTag" class="h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold border border-slate-200 dark:border-slate-700">
              <option value="Idea">Idea</option><option value="Question">Question</option><option value="Alert">Alert</option><option value="Deadline">Deadline</option>
            </select>
            <select id="newNoteScope" class="h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold border border-slate-200 dark:border-slate-700">
              <option value="All Days">All Days</option>
              ${dayNums.map((d) => { const m = D.getDayMeta(d, city); return `<option value="${C.esc(m.label + " · " + m.date)}">${C.esc(m.label + " · " + m.date)}</option>`; }).join("")}
            </select>
          </div>
          <div class="flex gap-2">
            <input id="newNoteText" type="text" maxlength="500" required placeholder="Drop a note for the crew..." class="flex-1 h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:border-[#0F766E]" />
            <button type="submit" class="h-11 px-4 rounded-xl brand-bg text-white text-xs font-extrabold shrink-0">Post</button>
          </div>
        </form>
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          ${C.NOTE_TAGS.map((t) => `<button type="button" data-action="set-note-filter" data-filter="${t}" class="px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${uiState.noteFilter === t ? "brand-bg text-white" : "bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"}">${t}</button>`).join("")}
        </div>
        <div class="space-y-2.5">
          ${filtered.map((n) => {
            const liked = (n.likes || []).includes(cousin);
            const tagStyle = n.tag === "Deadline" ? "bg-rose-100 text-[#E11D48] dark:bg-rose-950 dark:text-rose-300" : n.tag === "Alert" ? "bg-amber-100 text-[#D97706] dark:bg-amber-950 dark:text-amber-300" : "brand-soft brand-text";
            return `
              <div class="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card ${n.resolved ? "opacity-60" : ""} space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 flex-wrap"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${tagStyle}">${C.esc(n.tag)}</span><span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${C.esc(n.scope)}</span></div>
                  <span class="text-[11px] font-bold text-slate-400">by ${C.esc(n.author)}</span>
                </div>
                <p class="text-xs sm:text-sm leading-relaxed ${n.resolved ? "line-through" : ""}">${C.esc(n.text)}</p>
                <div class="flex items-center justify-between pt-1">
                  <button type="button" data-action="toggle-note-like" data-id="${C.esc(n.id)}" class="h-8 px-2.5 rounded-full border text-xs font-bold flex items-center gap-1 ${liked ? "bg-rose-500 text-white border-rose-500" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"}">${C.icon("heart", 12)}<span>${(n.likes || []).length}</span></button>
                  <button type="button" data-action="toggle-note-resolved" data-id="${C.esc(n.id)}" class="h-8 px-2.5 rounded-full text-xs font-bold ${n.resolved ? "brand-text" : "text-slate-500"}">${n.resolved ? "Reopen" : "Mark Done"}</button>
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
    const st = D.getState();
    const input = document.getElementById("newNoteText");
    const text = C.cleanStr(input ? input.value : "", 500, "");
    if (!text) return;
    st.notes.unshift({
      id: "note_" + Date.now(), author: getActiveCousin(),
      tag: C.NOTE_TAGS.includes(document.getElementById("newNoteTag").value) ? document.getElementById("newNoteTag").value : "Idea",
      scope: C.cleanStr(document.getElementById("newNoteScope").value, 40, "All Days"),
      text, resolved: false, likes: [], ts: "Now"
    });
    D.saveState();
    renderNavs();
    renderNotesTab();
    showToast("Note posted");
  }

  function toggleNoteLike(id) {
    const n = D.getState().notes.find((x) => x.id === id);
    if (!n) return;
    const c = getActiveCousin();
    n.likes = n.likes || [];
    n.likes = n.likes.includes(c) ? n.likes.filter((x) => x !== c) : [...n.likes, c];
    D.saveState();
    renderNotesTab();
  }

  function toggleNoteResolved(id) {
    const n = D.getState().notes.find((x) => x.id === id);
    if (!n) return;
    n.resolved = !n.resolved;
    D.saveState();
    renderNavs();
    renderNotesTab();
  }

  // Budget & Packing Tab
  function renderBudgetTab() {
    const el = document.getElementById("tab-budget");
    if (!el) return;
    const st = D.getState();
    const city = D.getActiveCity();
    const total = (st.budget || []).reduce((a, b) => a + (Number(b.total) || 0), 0);
    const perHead = Math.round(total / Math.max(1, st.cousins.length));
    const paidByMap = Object.create(null);
    st.cousins.forEach((c) => { paidByMap[c] = 0; });
    (st.budget || []).forEach((b) => { if (b.paidBy && Object.prototype.hasOwnProperty.call(paidByMap, b.paidBy)) paidByMap[b.paidBy] += (Number(b.total) || 0); });
    const doneCount = (st.packing || []).filter((p) => p.done).length;

    el.innerHTML = `
      <div class="space-y-4">
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div class="p-3.5 rounded-2xl brand-gradient text-white shadow-sm col-span-2 sm:col-span-1">
            <div class="text-[10px] font-mono uppercase text-teal-100">${C.esc(city.name)} Total</div>
            <div class="text-xl font-extrabold font-mono mt-0.5">₹${total.toLocaleString("en-IN")}</div>
          </div>
          <div class="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card"><div class="text-[10px] font-mono uppercase text-slate-400">Per Person</div><div class="text-lg font-extrabold font-mono brand-text mt-0.5">₹${perHead.toLocaleString("en-IN")}</div></div>
          <div class="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card"><div class="text-[10px] font-mono uppercase text-slate-400">Tasks Done</div><div class="text-lg font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-0.5">${doneCount}/${(st.packing || []).length}</div></div>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-2.5">
          <h3 class="text-sm font-extrabold">Split Ledger (_Budget)</h3>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${st.cousins.map((c) => {
              const net = (paidByMap[c] || 0) - perHead;
              return `<div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                <div class="text-xs font-extrabold truncate">${C.esc(c)}</div>
                <div class="text-[10px] text-slate-400 font-mono mt-0.5">Paid ₹${(paidByMap[c] || 0).toLocaleString("en-IN")}</div>
                <div class="text-xs font-mono font-bold mt-1 ${net >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}">${net >= 0 ? `+₹${net}` : `-₹${Math.abs(net)}`}</div>
              </div>`;
            }).join("")}
          </div>
        </div>

        <div class="space-y-2.5">
          ${(st.budget || []).map((b, idx) => `
            <div class="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div><div class="text-xs sm:text-sm font-extrabold">${C.esc(b.category)}</div><div class="text-[11px] text-slate-500 dark:text-slate-400">${C.esc(b.note)}</div></div>
                <button type="button" data-action="toggle-budget-settled" data-idx="${idx}" class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${b.settled ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}">${b.settled ? "Settled" : "Pending"}</button>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <input type="number" min="0" max="10000000" value="${b.total}" data-change-action="budget-amount" data-idx="${idx}" class="h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold" />
                <select data-change-action="budget-payer" data-idx="${idx}" class="h-9 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                  <option value="" ${!b.paidBy ? "selected" : ""}>Unassigned</option>
                  ${st.cousins.map((c) => `<option value="${C.esc(c)}" ${b.paidBy === c ? "selected" : ""}>Paid: ${C.esc(c)}</option>`).join("")}
                </select>
              </div>
            </div>
          `).join("")}
          <form data-submit-action="add-expense" class="p-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 flex gap-2">
            <input id="newExpCat" type="text" maxlength="80" required placeholder="Add expense item..." class="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs" />
            <input id="newExpAmt" type="number" min="0" max="10000000" required placeholder="₹" class="w-24 h-10 px-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 font-mono text-xs" />
            <button type="submit" class="h-10 px-3.5 rounded-xl brand-bg text-white text-xs font-bold shrink-0">Add</button>
          </form>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-2.5">
          <h3 class="text-sm font-extrabold">Checklist & Deadlines (_Packing)</h3>
          <div class="space-y-1.5">
            ${(st.packing || []).map((item, idx) => `
              <label class="flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer">
                <input type="checkbox" ${item.done ? "checked" : ""} data-change-action="toggle-packing" data-idx="${idx}" class="mt-0.5 w-4 h-4 rounded accent-[#0F766E]" />
                <div class="text-xs leading-snug ${item.done ? "line-through text-slate-400" : ""}">
                  <span class="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase mr-1 ${item.cat === "Deadline" ? "bg-rose-100 text-[#E11D48] dark:bg-rose-950 dark:text-rose-300" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}">${C.esc(item.cat)}</span>${C.esc(item.text)}
                </div>
              </label>
            `).join("")}
          </div>
          <form data-submit-action="add-packing" class="flex gap-2 pt-1">
            <input id="newPackText" type="text" maxlength="160" required placeholder="Add checklist item..." class="flex-1 h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs" />
            <button type="submit" class="h-9 px-3 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold">Add</button>
          </form>
        </div>
      </div>
    `;
  }

  function updateBudgetAmount(idx, val) {
    const b = D.getState().budget[idx];
    if (!b) return;
    b.total = C.cleanInt(val, 0, 10000000, 0);
    D.saveState();
    renderBudgetTab();
  }

  function updateBudgetPayer(idx, val) {
    const st = D.getState();
    if (!st.budget[idx]) return;
    st.budget[idx].paidBy = st.cousins.includes(val) ? val : "";
    D.saveState();
    renderBudgetTab();
  }

  function toggleBudgetSettled(idx) {
    const b = D.getState().budget[idx];
    if (!b) return;
    b.settled = !b.settled;
    D.saveState();
    renderBudgetTab();
  }

  function addExpense(e) {
    e.preventDefault();
    const st = D.getState();
    const cat = C.cleanStr(document.getElementById("newExpCat").value, 80, "");
    const amt = C.cleanInt(document.getElementById("newExpAmt").value, 0, 10000000, 0);
    if (!cat) return;
    st.budget.push({ id: "b_" + Date.now(), category: cat, total: amt, paidBy: getActiveCousin(), settled: false, note: "Added by " + getActiveCousin() });
    D.saveState();
    renderBudgetTab();
  }

  function togglePacking(idx) {
    const p = D.getState().packing[idx];
    if (!p) return;
    p.done = !p.done;
    D.saveState();
    renderBudgetTab();
  }

  function addPackingItem(e) {
    e.preventDefault();
    const text = C.cleanStr(document.getElementById("newPackText").value, 160, "");
    if (!text) return;
    D.getState().packing.push({ id: "p_" + Date.now(), text, cat: "Gear", done: false });
    D.saveState();
    renderBudgetTab();
  }

  // Vault, Sync & Multi-DB Explorer Tab
  function renderSyncTab() {
    const el = document.getElementById("tab-sync");
    if (!el) return;
    const meta = D.getMeta();
    const st = D.getState();
    const city = D.getActiveCity();
    const counts = D.runtime.lastDbCounts;
    const countsLine = counts
      ? `${counts.places || 0} places · ${counts.stops || 0} stops · ${counts.profiles || 4} profiles · ${counts.activity || 0} logs · ${counts.notes || 0} notes`
      : `${D.getAllWikiPlaces().length} places · ${(st.profiles || []).length || 4} profiles · ${(st.activity || []).length} logs`;

    const presets = [
      { id: "alpine", label: "Alpine Teal" },
      { id: "ocean", label: "Ocean Blue" },
      { id: "sunset", label: "Sunset" },
      { id: "plum", label: "Plum Violet" }
    ];

    el.innerHTML = `
      <div class="space-y-4">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold">Private Vault & Multi-DB Sync</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">Active DB Query: <span class="font-mono font-bold brand-text">WHERE city_id = "${C.esc(city.id)}"</span></p>
          </div>
          ${D.hasRemoteBackend() ? `<button type="button" data-action="lock-vault" class="h-8 px-3 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 text-[11px] font-bold flex items-center gap-1 shrink-0">${C.icon("lock", 12)}<span>Lock Vault</span></button>` : ""}
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-extrabold">1. Connect Private DB Engine</span>
            <span class="px-2 py-0.5 rounded-full brand-soft brand-text text-[10px] font-bold">${D.runtime.localBridge ? "Local Server Active" : (C.isValidAppsScriptUrl(meta.sheetUrl) ? "Apps Script Connected" : "Offline Ready")}</span>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Zero private Sheet URLs, API keys, or personal trip details live in public code. Connect via your private Apps Script <span class="font-mono">/exec</span> + Group PIN below (stored only in your browser), OR run <span class="font-mono">node server.mjs</span> locally to auto-load your Sheet DB + <span class="font-mono">body-routine-engine</span> Gemini key.
          </p>
          <input id="sheetUrlInput" type="text" value="${C.esc(meta.sheetUrl || "")}" placeholder="https://script.google.com/macros/s/.../exec or AKfycb..." class="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs" />
          <div class="grid grid-cols-3 gap-2">
            <button type="button" data-action="save-sheet-url" class="h-10 rounded-xl brand-bg text-white text-xs font-bold">Connect URL</button>
            <button type="button" data-action="pull-sheet" class="h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1">${C.icon("refresh", 13)}<span>Pull DB</span></button>
            <button type="button" data-action="push-sheet" class="h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1">${C.icon("cloud", 13)}<span>Save DB</span></button>
          </div>

          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">${C.icon("lock", 11)}<span>Private Group PIN</span></label>
              <div class="mt-1 flex gap-1.5">
                <input id="accessPinInput" type="password" maxlength="32" value="${C.esc(meta.accessPin || "")}" placeholder="ACCESS_PIN" class="flex-1 h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs" />
                <button type="button" data-action="save-pin" class="h-9 px-3 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold">Unlock</button>
              </div>
            </div>
            <div>
              <label class="text-[10px] font-bold uppercase text-slate-400">Theme Preset (_Theme)</label>
              <select id="themePresetSelect" data-change-action="theme-preset" class="mt-1 w-full h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                ${presets.map((pr) => `<option value="${pr.id}" ${meta.brandPreset === pr.id ? "selected" : ""}>${C.esc(pr.label)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <span class="text-[11px] text-slate-500">Multi-DB Apps Script (paste into Extensions → Apps Script)</span>
            <button type="button" data-action="copy-script" class="h-8 px-3 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 shrink-0">${C.icon("copy", 12)}<span>Copy Script</span></button>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold">2. Multi-DB Query Inspector</h3>
            <span class="text-[10px] font-mono text-slate-500">${C.esc(countsLine)}</span>
          </div>
          <div class="flex gap-2">
            <select id="dbQueryTable" class="flex-1 h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold">
              <option value="_Profiles">_Profiles (WHERE city_id = "${C.esc(city.id)}")</option>
              <option value="_Activity">_Activity (WHERE city_id = "${C.esc(city.id)}")</option>
              <option value="_Notes">_Notes (WHERE city_id = "${C.esc(city.id)}")</option>
              <option value="_Places">_Places (WHERE city_id = "${C.esc(city.id)}")</option>
              <option value="_Itinerary">_Itinerary (WHERE city_id = "${C.esc(city.id)}")</option>
              <option value="_Budget">_Budget (WHERE city_id = "${C.esc(city.id)}")</option>
              <option value="_Packing">_Packing (WHERE city_id = "${C.esc(city.id)}")</option>
              <option value="_Cities">_Cities (All Cities Registry)</option>
              <option value="_Schema">_Schema (Column Contracts)</option>
            </select>
            <button type="button" data-action="run-db-query" class="h-9 px-3.5 rounded-xl brand-bg text-white text-xs font-bold shrink-0">Query</button>
          </div>
          ${D.runtime.lastDbQueryResult ? `<pre class="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-mono overflow-x-auto max-h-48">${C.esc(D.runtime.lastDbQueryResult)}</pre>` : ""}
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 ig-card space-y-2.5">
          <h3 class="text-sm font-extrabold">3. 4-Person Group Sync & Backup Links</h3>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button type="button" data-action="copy-join-url" class="h-10 rounded-xl brand-bg text-white text-xs font-extrabold flex items-center justify-center gap-1.5">${C.icon("share", 14)}<span>Live Group Link</span></button>
            <button type="button" data-action="copy-share-url" class="h-10 rounded-xl brand-soft border brand-text text-xs font-bold flex items-center justify-center gap-1.5">${C.icon("copy", 14)}<span>Snapshot Link</span></button>
            <button type="button" data-action="export-json" class="h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">Export JSON</button>
          </div>
        </div>
      </div>
    `;
  }

  function saveSheetUrl() {
    const meta = D.getMeta();
    const raw = (document.getElementById("sheetUrlInput").value || "").trim();
    if (!raw) {
      meta.sheetUrl = "";
      D.savePortalMeta();
      setSyncBadge("offline", "Offline Ready");
      showToast("Cleared Sheet URL");
      return;
    }
    const normalized = C.normalizeAppsScriptUrl(raw);
    if (!normalized) {
      showToast("Enter https://script.google.com/macros/s/.../exec or AKfycb... ID");
      return;
    }
    meta.sheetUrl = normalized;
    const inp = document.getElementById("sheetUrlInput");
    if (inp) inp.value = normalized;
    D.savePortalMeta();
    setSyncBadge("syncing", "Connecting...");
    D.pullFromRemoteDB(false);
  }

  function saveAccessPin() {
    const meta = D.getMeta();
    const el = document.getElementById("accessPinInput");
    meta.accessPin = C.cleanStr(el ? el.value : "", 32, "");
    D.savePortalMeta();
    showToast(meta.accessPin ? "Unlocked with Group PIN" : "Cleared PIN");
    if (D.hasRemoteBackend()) D.pullFromRemoteDB(false);
  }

  function changeThemePreset(preset) {
    if (!C.THEME_PRESETS.includes(preset)) return;
    D.getMeta().brandPreset = preset;
    D.savePortalMeta();
    applyThemeMeta();
    renderNavs();
    renderActiveTab();
    if (D.hasRemoteBackend() && D.getActiveCity().id !== "showcase") D.pushToRemoteDB(true);
    showToast(`Theme: ${preset}`);
  }

  function openShareModal() {
    const body = document.getElementById("shareModalBody");
    if (!body) return;
    const meta = D.getMeta();
    const st = D.getState();
    const city = D.getActiveCity();
    const hasScript = C.isValidAppsScriptUrl(meta.sheetUrl);
    const lastSyncStr = D.runtime.lastSyncAt
      ? `Synced ${Math.max(0, Math.round((Date.now() - D.runtime.lastSyncAt) / 1000))}s ago`
      : (hasScript ? "Connected · Ready to sync" : D.runtime.localBridge ? "Local Server Active (needs /exec URL for phones)" : "Offline / Snapshot Mode");

    body.innerHTML = `
      <div class="p-3.5 rounded-2xl ${hasScript ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60" : "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60"} border space-y-1.5 text-xs">
        <div class="flex items-center justify-between gap-2">
          <span class="font-extrabold ${hasScript ? "text-emerald-800 dark:text-emerald-200" : "text-amber-900 dark:text-amber-200"}">${hasScript ? "Live Single-App Group Sync Active" : "Snapshot Mode (Connect Sheet /exec for Live Group Sync)"}</span>
          <span class="text-[10px] font-mono text-slate-500">${C.esc(lastSyncStr)}</span>
        </div>
        <p class="text-[11px] leading-snug text-slate-600 dark:text-slate-300">
          ${hasScript
            ? "Anyone opening your Live Group Link automatically connects to your Google Sheet, loads all 4 traveler names, picks their profile, and sees updates every ~10 seconds."
            : "Sharing without an Apps Script /exec URL sends a snapshot copy only (friends see all 4 cousin names & plans, but edits won't auto-sync back to your Google Sheet unless you connect /exec in Vault)."}
        </p>
      </div>

      <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">4 Travelers on ${C.esc(city.name)}</span>
          <button type="button" data-action="close-open-roster" class="text-[11px] font-bold brand-text">Edit 4 Names</button>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${st.cousins.map((c, idx) => `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${idx === st.activeCousinIdx ? "brand-bg text-white" : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"}">${C.esc(c)}</span>`).join("")}
        </div>
      </div>

      ${hasScript ? `
        <label class="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 px-1 cursor-pointer">
          <input id="shareIncludePin" type="checkbox" checked class="w-4 h-4 rounded accent-[#0F766E]" />
          <span>Include Group PIN in invite link (1-tap join for your 3 cousins — kept client-side in URL #hash)</span>
        </label>
        <button type="button" data-action="copy-join-url" class="w-full h-11 rounded-xl brand-gradient text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm">
          ${C.icon("share", 15)}<span>Copy Live Group App Link (Recommended)</span>
        </button>
      ` : `
        <button type="button" data-action="close-open-vault" class="w-full h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center gap-2">
          ${C.icon("lock", 14)}<span>Connect Apps Script /exec in Vault for Live Multi-Phone Sync</span>
        </button>
      `}

      <div class="grid grid-cols-2 gap-2">
        <button type="button" data-action="copy-share-url" class="h-10 rounded-xl brand-soft border brand-text text-xs font-bold flex items-center justify-center gap-1.5">
          ${C.icon("copy", 14)}<span>Copy Offline Snapshot</span>
        </button>
        <button type="button" data-action="pull-sheet" class="h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1.5">
          ${C.icon("refresh", 14)}<span>Fetch Live Now</span>
        </button>
      </div>
    `;
    document.getElementById("shareModal").classList.remove("hidden");
  }

  function getPublicShareBaseUrl() {
    const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    return isLocalHost ? "https://mohitmb0211.github.io/nainital-winter-trip-planner/" : (location.origin + location.pathname);
  }

  function copyJoinUrl() {
    try {
      const meta = D.getMeta();
      if (!C.isValidAppsScriptUrl(meta.sheetUrl)) {
        copyShareUrl();
        return;
      }
      const incPinEl = document.getElementById("shareIncludePin");
      const includePin = incPinEl ? incPinEl.checked : true;
      const city = D.getActiveCity();
      const st = D.getState();
      const payload = {
        v: 2,
        sheetUrl: meta.sheetUrl,
        pin: includePin && meta.accessPin ? meta.accessPin : "",
        brandPreset: meta.brandPreset,
        cityId: city.id,
        cityMeta: city,
        cousins: st.cousins,
        updatedAt: st.updatedAt || Date.now()
      };
      const tok = C.encodeB64Url(payload);
      if (tok.length > C.MAX_STATE_HASH_LEN) {
        showToast("Link too long to encode");
        return;
      }
      copyText(getPublicShareBaseUrl() + "#join=" + tok, "Live Group Link copied! Send to all 4 travelers.");
    } catch (e) { showToast("Could not build live link"); }
  }

  function copyShareUrl() {
    try {
      const city = D.getActiveCity();
      const shareable = { v: 2, cityMeta: city, state: { ...D.getState() } };
      const b64 = C.encodeB64Url(shareable);
      if (b64.length > C.MAX_STATE_HASH_LEN) {
        showToast("Trip too large for URL — use Live Group Link");
        return;
      }
      copyText(getPublicShareBaseUrl() + "#state=" + b64, "Full snapshot + 4 names link copied!");
    } catch (e) { showToast("Could not encode link"); }
  }

  function exportJson() {
    const safeExport = { city: D.getActiveCity(), state: D.getState() };
    const blob = new Blob([JSON.stringify(safeExport, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${D.getActiveCity().id}_trip_backup.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openQuickCallsModal() {
    const city = D.getActiveCity();
    const D0 = window.TripApp.data;
    const raw = D.getState().quickCalls || [];
    const secs = raw.length ? raw : (city.id === "nainital" && D0 ? D0.QUICK_CALLS : []);
    document.getElementById("callsModalBody").innerHTML = secs.length === 0
      ? `<div class="p-6 text-center text-xs text-slate-400">No contacts saved for ${C.esc(city.name)} yet.</div>`
      : secs.map((sec) => `
        <div class="space-y-2">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">${C.esc(sec.group)}</div>
          ${sec.items.map((item) => `
            <a href="${C.esc(C.sanitizeTel(item.phone))}" class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-teal-500 transition">
              <div class="min-w-0"><div class="text-xs sm:text-sm font-extrabold truncate">${C.esc(item.name)}</div><div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${C.esc(item.note)}</div></div>
              <span class="px-3 py-2 rounded-xl brand-bg text-white font-mono text-xs font-bold shrink-0 flex items-center gap-1.5">${C.icon("phone", 13)}<span>${C.esc(item.phone)}</span></span>
            </a>
          `).join("")}
        </div>
      `).join("");
    document.getElementById("callsModal").classList.remove("hidden");
  }

  function renderActiveTab() {
    if (uiState.activeTab === "plan") renderPlanTab();
    else if (uiState.activeTab === "wiki") renderWikiTab();
    else if (uiState.activeTab === "notes") renderNotesTab();
    else if (uiState.activeTab === "budget") renderBudgetTab();
    else if (uiState.activeTab === "sync") renderSyncTab();
  }

  function renderAll() {
    renderCousinSwitcher();
    renderNavs();
    renderActiveTab();
  }

  function refreshLiveModals() {
    const activeTag = document.activeElement ? document.activeElement.tagName : "";
    const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT";
    if (isTyping) return;
    const swapM = document.getElementById("swapModal");
    if (swapM && !swapM.classList.contains("hidden")) renderSwapList();
    const shareM = document.getElementById("shareModal");
    if (shareM && !shareM.classList.contains("hidden")) openShareModal();
    const rosterM = document.getElementById("rosterModal");
    if (rosterM && !rosterM.classList.contains("hidden")) openRosterModal(false);
  }

  window.TripApp.ui = {
    showToast, copyText, closeModal, setSyncBadge, initTheme, toggleDarkMode,
    applyThemeMeta, renderCityStoriesBar, renderCousinSwitcher, toggleCousinMenu,
    selectCousin, openRosterModal, saveRosterModal, renameActiveCousin, renderNavs, switchTab,
    renderPlanTab, selectDay, setDay3Mode, toggleStopExpand, voteStop, moveStop,
    removeStop, setCurrentStop, openSwapModal, setSwapCat, setSwapDepartTime,
    resetSwapDepartTime, renderSwapList, applySwap, renderWikiTab, renderWikiCardsOnly,
    quickAddToActiveDay, openDetailModal, openAddSpotModal, enrichSpotWithAI, saveCustomSpot,
    openEditDayModal, renderNotesTab, addNote, toggleNoteLike, toggleNoteResolved,
    renderBudgetTab, updateBudgetAmount, updateBudgetPayer, toggleBudgetSettled,
    addExpense, togglePacking, addPackingItem, renderSyncTab, saveSheetUrl, saveAccessPin,
    changeThemePreset, openShareModal, copyJoinUrl, copyShareUrl, exportJson,
    openQuickCallsModal, renderActiveTab, renderAll, refreshLiveModals
  };
})();
