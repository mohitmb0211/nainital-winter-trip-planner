# Nainital Winter Trip Planner · Jan 4–7, 2027

Zero-build, mobile-first static web app for a 4-cousin winter trip (`Dehradun → Nainital → Bhimtal → Dehradun`).

**Live GitHub Pages URL:** https://mohitmb0211.github.io/nainital-winter-trip-planner/

## Security & Hardening
- Strict Content Security Policy (`script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `connect-src` locked to `script.google.com` & `script.googleusercontent.com`)
- Zero third-party JavaScript CDNs (standalone `styles.css` + delegated `app.js` with no inline handlers)
- `<meta name="referrer" content="no-referrer">` + frame-busting clickjacking guard
- Strict `sanitizeState()` schema + prototype-pollution validation on `#state=` links, `localStorage`, and remote Sheet JSON; `#state=` links cannot overwrite `sheetUrl`

## Features
- **Plan:** 4-day itinerary with Day 3 **Clear Sky ↔ Snow Backup** toggle, weekday closure validator, cousin 👍/👎 voting, and Smart Swap drawer.
- **Wiki (63 Verified Places + 3 Logistics Stops):** Searchable directory with closure alerts, Google Maps links, 1-tap `tel:` numbers, and hybrid inline SVG + Wikimedia Commons photos.
- **Notes:** Shared Cousin Trip Room with `Deadline`, `Alert`, `Question`, and `Idea` tags.
- **Budget & Packing:** Live 4-way split calculator (`Gets ₹X` / `Owes ₹Y`) and January packing/booking checklist.
- **Sync & Share:** Offline `localStorage` persistence, WhatsApp `#state=` snapshot URLs, JSON export, and optional Google Sheets live sync (`App_State!B2`).

## GitHub Pages Deployment
1. Push `index.html`, `.nojekyll`, and `README.md` to `main`.
2. In GitHub **Settings → Pages**, set **Deploy from a branch** to **`main`** and **`/ (root)`**.

## Optional Google Sheet Live Sync Setup
1. Open your Google Sheet → **Extensions → Apps Script**.
2. Paste the script from the app's **Sync** tab (**Copy Script**) and deploy as a **Web app** (*Execute as:* **Me**, *Who has access:* **Anyone**).
3. Either paste the `/exec` URL in the **Sync** tab or set `DEFAULT_SHEET_WEBAPP_URL` in `app.js`.
