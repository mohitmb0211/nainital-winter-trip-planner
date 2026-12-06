# Trip Vault · Multi-City IG Travel Planner

Modular, zero-build, Instagram-inspired multi-city travel planner powered by a **Private Google Sheet Multi-DB** (`_Cities`, `_Places`, `_Itinerary`, `_Notes`, `_Budget`, `_Packing`, `_Theme`, `_Schema`).

**Live GitHub Pages URL:** https://mohitmb0211.github.io/nainital-winter-trip-planner/

## Architecture & Security Model ("Only Visualised Data Publicly")
- **Modular Static Frontend (`js/`):**
  - `js/config.js` — Strict CSP sanitizers, SVG artwork engine, Wikimedia loader, and public Visual Showcase preview data.
  - `js/db.js` — Multi-DB client engine (`city_id` partitioned queries, flexible arbitrary trip dates & `1..30` day schedules, Private Vault unlock/lock, and relational Apps Script code).
  - `js/ui.js` — Instagram Stories destination switcher, edge-to-edge `.ig-card` feed posts, Explore grid, Group Notes, Split ledger, and Multi-DB Query Inspector.
  - `js/main.js` — Boot & CSP-safe delegated event router (`script-src 'self'`, zero inline scripts/styles/handlers).
- **Private Data Isolation:** Zero private itineraries, personal notes, budgets, phone numbers, API keys, or Google Sheet IDs exist in git or public GitHub Pages source. Unauthenticated visitors see **Visual Showcase Mode** until unlocking with your Private Apps Script `/exec` + Group PIN (`ACCESS_PIN`) or running `server.mjs` locally.

## Run Locally With Auto `.env` Gemini + Sheet Bridge
1. Ensure `../body-routine-engine/server/.env` contains `GEMINI_API_KEY` (read dynamically at runtime, never copied into repo files) and `.env.local` (gitignored) sets `TRIP_SHEET_ID=<your-sheet-id>`.
2. Start the zero-dependency bridge:
   ```bash
   node server.mjs
   ```
3. Open `http://127.0.0.1:8787` — automatically unlocks full Google Sheet DB hydration (`_Cities`, `_Places`, `_Itinerary`, `_Notes`, `_Budget`, `_Packing`) and Gemini AI Spot Auto-Fill.

## Google Sheets + Mobile Cousin Sync Setup (Apps Script)
1. Open **Vault** tab on the site → click **Copy Script**.
2. Open your private **Trip Planner** Google Sheet → **Extensions → Apps Script** → paste into `Code.gs` and **Save**.
3. Under **Project Settings → Script Properties**, set:
   - `GEMINI_API_KEY`: Gemini API key for AI spot enrichment.
   - `ACCESS_PIN`: Group passphrase protecting `doGet` and `doPost`.
4. Deploy as **Web app** (*Execute as:* **Me**, *Who has access:* **Anyone**) and paste the `/exec` URL + `ACCESS_PIN` inside the app's **Vault** tab.
