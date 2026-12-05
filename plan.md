# Project Context & Deployment Plan (`plan.md`) — Nainital Winter Trip Planner

**Target IDE / Agent:** Antigravity  
**Current Date:** December 6, 2026  
**Trip Window:** Monday, Jan 4 – Thursday, Jan 7, 2027 (4 Cousins · Dehradun → Nainital → Bhimtal → Dehradun)  
**Primary Deliverable:** `index.html` + `styles.css` + `app.js` (Zero-build, CSP-hardened static web app live on GitHub Pages)

---

## 1. Current State & What Is Already Built

The entire application has been engineered, data-verified across 7 research batches (70/70 raw entries distilled into **63 verified Wiki places + 3 logistics stops = 66 total entries**), and hardened into a zero-build static bundle (**`index.html`**, **`styles.css`**, **`app.js`**):

1. **CSP-Hardened Static Architecture (`index.html` + `styles.css` + `app.js`):**
   - Zero third-party JS CDNs (`styles.css` precompiled locally), zero inline scripts/event handlers (`script-src 'self'`, `style-src 'self' https://fonts.googleapis.com`, `connect-src https://script.google.com https://script.googleusercontent.com`), `referrer: no-referrer`, and frame-busting clickjacking guard.
   - Strict `sanitizeState()` schema validation + prototype-pollution stripping on `#state=`, `localStorage`, and remote Google Sheet payloads; `#state=` links cannot hijack `sheetUrl`.
   - Zero build tools (`npm`/`vite` not required)—deploys directly from `main` / root on GitHub Pages (`https://mohitmb0211.github.io/nainital-winter-trip-planner/`).
2. **Zero-Broken-Image Hybrid Media Engine:**
   - Every place card, swap drawer row, and detail modal cover renders an instant **12-scene inline SVG editorial illustration** (`buildEditorialSvg`) with unique gradient IDs.
   - A 3-at-a-time queued `new Image()` preloader (`hydrateAllVisiblePhotos` / `pumpPhotoQueue`) fetches exact-case **Wikimedia Commons** photographs (`PHOTO_MAP`) with `referrerpolicy="no-referrer"` and fades them in smoothly on `onload`.
   - Uses zero inline `onerror=` attributes; global `window.handleImgFallback` + capture-phase error listener cleanly falls back to the SVG cover offline.
   - Detail modals include an honest **Photo Context Badge** (`Location Photo · ...` vs `Representative ... Photo`).
3. **5-Tab Mobile-First Responsive UI:**
   - **Plan (`#tab-plan`):** Day 1–4 selector pills, Day 3 **Clear Sky ↔ Snow/Fog Backup** 1-tap toggle (`3_clear` vs `3_snow`), live weekday closure validator, per-person & 4-person cost rollup, 👍/👎 cousin voting, expandable timeline cards (reorder/remove), and a **Smart Swap / Add Stop** modal with cost deltas and closure warnings.
   - **Wiki (`#tab-wiki`):** Searchable, category-filterable directory of all 63 verified places (including a `Closed/Alert` filter chip), Full Intel detail modal, Google Maps search links, 1-tap `tel:` links, and 1-tap `Add Day X`.
   - **Notes (`#tab-notes`):** Shared Cousin Trip Room with tag filters (`Deadline`, `Alert`, `Question`, `Idea`), likes, and resolved toggles.
   - **Budget (`#tab-budget`):** Editable 4-way expense splitter (default ₹51,000 group / ₹12,750 per cousin) with automatic `Gets ₹X` / `Owes ₹Y` settlement balances + 10-item January packing & booking deadline checklist.
   - **Sync (`#tab-sync`):** Google Apps Script Web App live sync (`App_State!B2`), 1-click Copy Apps Script button, WhatsApp `#state=` URL hash generator, offline JSON export, and reset to defaults.
4. **Header Utilities:**
   - Live Sync status pill (`Offline Ready` / `Saving...` / `Live Sheet` / `Sync Retry`).
   - Active Cousin Switcher (`Mohit`, `Cousin 2`, `Cousin 3`, `Cousin 4`) with inline profile renaming.
   - **1-Tap Quick Calls Modal** (`QUICK_CALLS`) grouped into *Emergency & Essentials*, *Pre-Bookings & Must-Call Cafes*, and *Stay Zone Benchmarks*.
   - Light Alpine (`#F8FAFC` / `#0F766E`) & Dark Mode (`#0B1120`) toggle persisted in `localStorage`.

---

## 2. Critical Domain Rules & Verified Constraints (Do Not Regress)

Any future edits in Antigravity **must preserve** these verified January 2027 operational rules:

| Rule / Constraint | Details | Enforcement in Code |
|---|---|---|
| **ARIES Observatory Deadline** | **Book online by Dec 27, 2026** (≥1 week prior) at `aries.res.in/outreach/visitrequest` for FREE 14-inch telescope stargazing (`6:00–7:30 PM`, entry closes `6:45 PM`). | Pinned banner on `Plan` tab, `status: "Book by Dec 27"` in `WIKI_PLACES`, top item in `packing` & `notes`. |
| **Weekly Closure Guards** | • **G.B. Pant Zoo (`zoo`):** Closed **Thu** (scheduled on Day 2 · Tue Jan 5).<br>• **Sariyatal / Botanical Garden (`sariyatal`):** Closed **Thu** (scheduled on Day 3 Snow Backup · Wed Jan 6).<br>• **iHeart Cafe Bhimtal (`iheart_cafe`):** Closed **Wed** (scheduled on Day 4 · Thu Jan 7).<br>• **Bara Bazar (`bara_bazar`), Beracah Kitchen (`beracah_kitchen`), Butterfly Research Centre (`butterfly_bhimtal`):** Closed **Sun**. | `getClosureConflict(place, dayNum)` flags conflicts in red across timeline cards, Swap modal, and Wiki cards. |
| **Permanently Closed Venues** | • **`tib_eat` (Tib Eat)** and **`bakers_hut` (Baker's Hut)** are confirmed **Permanently Closed**. | Retained in `WIKI_PLACES` with `closedDay: "Closed"` and `status: "Closed Alert"` so cousins do not add them by mistake. |
| **Traffic & Highway Cutoffs** | • **Mall Road Vehicle Ban:** 6:00 PM – 9:00 PM daily (arrive before 6 PM on Day 1).<br>• **Day 4 Departure:** Exit Bhimtal by **12:00 PM sharp** to reach Dehradun (~7.5 hrs) before dense winter highway fog. | Hardcoded in Day 1 (`14:00` check-in) and Day 4 (`12:00–19:30` `dehradun_return`). |

---

## 3. Data & State Architecture

### Local & Remote Persistence
- **Primary Offline Store:** `localStorage` under key `"nainital_2027_master_v1"` (theme stored under `"nainital_2027_theme"`).
- **Live Multi-Cousin Sync (`DEFAULT_SHEET_WEBAPP_URL`):**
  - Uses CORS-safe `POST` (`Content-Type: text/plain;charset=utf-8`) to avoid preflight blocks on GitHub Pages.
  - Auto-pushes 1.5s after any state mutation (`saveState()`), and polls `GET` every 20s (`pullFromGoogleSheet(true)`), merging only if `remote.updatedAt > state.updatedAt` while preserving each user's local `activeCousinIdx`.
  - Master Google Sheet reference created in Drive: **`Nainital Winter Trip Planner — Master DB (Jan 4-7, 2027)`** (tabs: `App_State`, `Itinerary`, `Places_Wiki`, `Cousin_Notes`, `Budget_Split`, `Packing_And_Deadlines`, `Live_Sync_Setup`).

---

## 4. Remaining Deployment & Polish Checklist (Next Steps in Antigravity)

1. **Wire Live Google Sheet URL (2 Minutes):**
   - Open your Google Sheet → **Extensions → Apps Script** → paste `APPS_SCRIPT_CODE` (available in the app's **Sync** tab via *Copy Script*).
   - Click **Deploy → New deployment → Web app** (*Execute as:* **Me**, *Who has access:* **Anyone**).
   - Paste the resulting `https://script.google.com/macros/s/.../exec` URL into `const DEFAULT_SHEET_WEBAPP_URL = "..."` near line 28 of `app.js`.
2. **Deploy to GitHub Pages (LIVE):**
   - Repository: `https://github.com/mohitmb0211/nainital-winter-trip-planner`
   - Live Site: `https://mohitmb0211.github.io/nainital-winter-trip-planner/`
3. **Optional Post-Deploy Enhancements (If Needed Later):**
   - Add a `manifest.json` + service worker (`sw.js`) if you want full "Add to Home Screen" PWA installability on iOS/Android.
   - Update `stay_classic` / `stay_shervani` in `WIKI_PLACES` and `hotel_base` in `LOGISTICS_STOPS` once your cousin confirms the exact booked hotel name and phone number.
