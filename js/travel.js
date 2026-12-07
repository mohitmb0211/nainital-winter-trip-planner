/* ==========================================================================
   js/travel.js — Point-to-Point Route Time, Distance & Swap Detour Engine
   Works with Nainital/Kumaon road coordinates + generic extra.lat/lng or zone
   ========================================================================== */
(() => {
  "use strict";

  window.TripApp = window.TripApp || {};

  // Approximate WGS84 coordinates for Nainital & Kumaon belts
  const ZONE_COORDS = {
    "mallital": [29.3924, 79.4542],
    "mall road": [29.3860, 79.4578],
    "bara bazar": [29.3948, 79.4535],
    "thandi sadak": [29.3868, 79.4532],
    "tallital": [29.3802, 79.4628],
    "ayarpatta": [29.3845, 79.4465],
    "prasada bhawan": [29.3840, 79.4480],
    "bara pathar": [29.3842, 79.4395],
    "kilbury rd": [29.4085, 79.4455],
    "pangot": [29.4235, 79.4220],
    "manora peak": [29.3600, 79.4570],
    "hanuman garhi": [29.3652, 79.4596],
    "sariyatal": [29.3660, 79.4250],
    "khurpatal": [29.3540, 79.4280],
    "kainchi": [29.4226, 79.5125],
    "bhowali": [29.3878, 79.5150],
    "ghorakhal": [29.3765, 79.5280],
    "bhimtal": [29.3461, 79.5519],
    "sattal": [29.3490, 79.5320],
    "naukuchiatal": [29.3185, 79.5785],
    "mukteshwar": [29.4720, 79.6480],
    "mangoli": [29.3420, 79.4050]
  };

  // Specific spot coordinate overrides for sharper local precision
  const SPOT_COORDS = {
    naini_lake: [29.3892, 79.4562],
    naina_devi: [29.3928, 79.4545],
    mall_road: [29.3862, 79.4576],
    luckies_cafe: [29.3915, 79.4552],
    snow_view: [29.3982, 79.4624],
    zoo: [29.3865, 79.4648],
    eco_caves: [29.3965, 79.4485],
    aries_observatory: [29.3594, 79.4567],
    naina_peak: [29.4125, 79.4418],
    tiffin_top: [29.3838, 79.4435],
    cafe_chica: [29.3842, 79.4478],
    st_john: [29.3935, 79.4430],
    hanuman_garhi: [29.3652, 79.4596],
    himalaya_darshan: [29.4075, 79.4495],
    raj_bhawan: [29.3792, 79.4518],
    woodland_waterfall: [29.3658, 79.4235],
    thf_lakehouse: [29.3908, 79.4556],
    zoobys: [29.3858, 79.4580],
    cafe_lakeside: [29.3875, 79.4568],
    sakleys: [29.3902, 79.4558],
    anupam: [29.3945, 79.4535],
    iheart_cafe: [29.3548, 79.5465],
    kainchi_dham: [29.4226, 79.5125],
    bhimtal: [29.3461, 79.5519],
    ghorakhal_temple: [29.3765, 79.5280]
  };

  // Explicit pair transit rules where cable car / footway differs from road distance
  const PAIR_OVERRIDES = {
    "luckies_cafe|snow_view": { mins: 10, km: 0.9, mode: "ropeway", label: "10m Ropeway + walk" },
    "naini_lake|naina_devi": { mins: 4, km: 0.3, mode: "walk", label: "4m lakeside walk · 0.3 km" },
    "naina_devi|mall_road": { mins: 5, km: 0.4, mode: "walk", label: "5m walk · 0.4 km" },
    "mall_road|thf_lakehouse": { mins: 6, km: 0.5, mode: "walk", label: "6m Mall walk · 0.5 km" },
    "dehradun_drive|hotel_base": { mins: 10, km: 2.0, mode: "cab", label: "Arrival check-in · Mallital" },
    "hotel_base|naini_lake": { mins: 8, km: 0.6, mode: "walk", label: "8m walk to Boat Stand" },
    "bhimtal|dehradun_return": { mins: 5, km: 1.0, mode: "cab", label: "12 PM Sharp Highway Exit" },
    "naina_peak|cafe_chica": { mins: 25, km: 5.5, mode: "cab", label: "25m hill descent · 5.5 km" }
  };

  function resolveCoords(place) {
    if (!place) return null;
    if (place.extra && Number.isFinite(Number(place.extra.lat)) && Number.isFinite(Number(place.extra.lng))) {
      return [Number(place.extra.lat), Number(place.extra.lng)];
    }
    if (place.id && SPOT_COORDS[place.id]) return SPOT_COORDS[place.id];
    const z = String(place.zone || "").toLowerCase();
    for (const [k, coords] of Object.entries(ZONE_COORDS)) {
      if (z.includes(k)) return coords;
    }
    return null;
  }

  function haversineKm(c1, c2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(c2[0] - c1[0]);
    const dLon = toRad(c2[1] - c1[1]);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(c1[0])) * Math.cos(toRad(c2[0])) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDuration(mins) {
    const m = Math.max(0, Math.round(Number(mins) || 0));
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem === 0 ? `${h}h` : `${h}h ${rem}m`;
  }

  function estimateSuggestedDuration(place) {
    if (!place) return 60;
    if (place.extra && Number.isFinite(Number(place.extra.suggested_mins))) {
      return Math.min(600, Math.max(15, Math.round(Number(place.extra.suggested_mins))));
    }
    const id = place.id || "";
    if (id === "dehradun_drive" || id === "dehradun_return") return 450;
    if (id === "naina_peak") return 300;
    if (id === "mukteshwar" || id === "pangot") return 150;
    if (id === "zoo" || id === "paragliding_bhimtal") return 105;
    if (id === "aries_observatory" || id === "kainchi_dham") return 90;
    switch (place.cat) {
      case "Trek": return 180;
      case "Experience": return 90;
      case "Nature": case "Heritage": return 75;
      case "Cafe": case "Food": case "Stay": return 60;
      case "Temple": case "Walk": case "Market": return 50;
      default: return 60;
    }
  }

  function estimateTravel(placeA, placeB) {
    if (!placeA || !placeB) return { mins: 0, km: 0, mode: "local", label: "—", isLong: false };
    if (placeA.id === placeB.id) return { mins: 0, km: 0, mode: "same", label: "Same spot (0m)", isLong: false };

    const k1 = `${placeA.id}|${placeB.id}`;
    const k2 = `${placeB.id}|${placeA.id}`;
    const ov = PAIR_OVERRIDES[k1] || PAIR_OVERRIDES[k2];
    if (ov) {
      return { ...ov, isLong: ov.mins >= 40 };
    }

    const c1 = resolveCoords(placeA);
    const c2 = resolveCoords(placeB);
    if (c1 && c2) {
      const straightKm = haversineKm(c1, c2);
      const winding = straightKm > 5 ? 1.95 : (straightKm > 1.2 ? 1.65 : 1.25);
      const roadKm = Math.round(straightKm * winding * 10) / 10;
      if (roadKm <= 0.8) {
        const mins = Math.max(3, Math.round((roadKm / 4.2) * 60));
        return { mins, km: roadKm, mode: "walk", label: `${mins}m walk · ${roadKm} km`, isLong: false };
      }
      const speedKmh = roadKm > 12 ? 23 : 19;
      const mins = Math.max(8, Math.round(((roadKm / speedKmh) * 60 + 4) / 5) * 5);
      return { mins, km: roadKm, mode: "cab", label: `${formatDuration(mins)} cab · ${roadKm} km`, isLong: mins >= 40 };
    }

    const z1 = String(placeA.zone || "").toLowerCase().trim();
    const z2 = String(placeB.zone || "").toLowerCase().trim();
    if (z1 && z2 && z1 === z2) {
      return { mins: 8, km: 0.6, mode: "walk", label: "~8m local · same area", isLong: false };
    }
    return { mins: 25, km: 6.5, mode: "cab", label: "~25m cab · cross-zone", isLong: false };
  }

  function computeDayTransit(stops, getPlaceFn) {
    const legs = [];
    let totalTransitMins = 0;
    let totalKm = 0;
    for (let i = 0; i < (stops || []).length - 1; i++) {
      const pA = getPlaceFn(stops[i].placeId);
      const pB = getPlaceFn(stops[i + 1].placeId);
      const leg = estimateTravel(pA, pB);
      legs.push(leg);
      totalTransitMins += leg.mins;
      totalKm += leg.km || 0;
    }
    return { totalTransitMins, totalKm: Math.round(totalKm * 10) / 10, legs };
  }

  function evaluateSwapCandidate(candPlace, prevPlace, nextPlace, curPlace) {
    const legIn = prevPlace ? estimateTravel(prevPlace, candPlace) : null;
    const legOut = nextPlace ? estimateTravel(candPlace, nextPlace) : null;
    const newMins = (legIn ? legIn.mins : 0) + (legOut ? legOut.mins : 0);

    let baselineMins = 0;
    if (curPlace) {
      baselineMins = (prevPlace ? estimateTravel(prevPlace, curPlace).mins : 0) + (nextPlace ? estimateTravel(curPlace, nextPlace).mins : 0);
    }
    const deltaMins = curPlace ? (newMins - baselineMins) : newMins;
    const stayMins = estimateSuggestedDuration(candPlace);
    return { legIn, legOut, newMins, deltaMins, stayMins };
  }

  function parseStartMins(timeStr) {
    const m = String(timeStr || "").match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  }

  function fmtClock(totalMins) {
    const clamped = ((totalMins % 1440) + 1440) % 1440;
    const h = String(Math.floor(clamped / 60)).padStart(2, "0");
    const m = String(clamped % 60).padStart(2, "0");
    return `${h}:${m}`;
  }

  function rebalanceDayTimings(stops, getPlaceFn) {
    if (!Array.isArray(stops) || stops.length === 0) return;
    let curStart = parseStartMins(stops[0].time);
    if (curStart === null) curStart = 9 * 60; // 09:00 default
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i];
      const dur = Math.max(15, Number(s.dur) || 60);
      const end = curStart + dur;
      s.time = `${fmtClock(curStart)}–${fmtClock(end)}`;
      if (i < stops.length - 1) {
        const pA = getPlaceFn(s.placeId);
        const pB = getPlaceFn(stops[i + 1].placeId);
        const leg = estimateTravel(pA, pB);
        const rawNext = end + leg.mins;
        curStart = Math.ceil(rawNext / 5) * 5;
      }
    }
  }

  function parseTimeWindow(timeStr) {
    const matches = String(timeStr || "").match(/(\d{1,2}):(\d{2})/g);
    if (!matches || !matches.length) return null;
    const toMins = (token) => {
      const [h, m] = token.split(":").map(Number);
      return h * 60 + m;
    };
    const start = toMins(matches[0]);
    const end = matches.length > 1 ? toMins(matches[1]) : null;
    return { start, end };
  }

  function mergeVotesForUids(votesMap, keepUid, dropUid) {
    if (!votesMap || typeof votesMap !== "object" || keepUid === dropUid) return;
    const a = votesMap[keepUid];
    const b = votesMap[dropUid];
    if (!a && !b) return;
    const upSet = new Set([...(a && Array.isArray(a.up) ? a.up : []), ...(b && Array.isArray(b.up) ? b.up : [])]);
    const downSet = new Set([...(a && Array.isArray(a.down) ? a.down : []), ...(b && Array.isArray(b.down) ? b.down : [])]);
    for (const u of upSet) downSet.delete(u);
    votesMap[keepUid] = { up: [...upSet], down: [...downSet] };
    delete votesMap[dropUid];
  }

  function mergePairStops(stopA, stopB, votesMap) {
    const durA = Math.max(15, Number(stopA.dur) || 60);
    const durB = Math.max(15, Number(stopB.dur) || 60);
    const dur = Math.min(1440, durA + durB);
    const cost = Math.max(Number(stopA.cost) || 0, Number(stopB.cost) || 0);

    const wA = parseTimeWindow(stopA.time);
    const wB = parseTimeWindow(stopB.time);
    let time = "Flexible";
    if (wA && wB) {
      const start = Math.min(wA.start, wB.start);
      time = `${fmtClock(start)}–${fmtClock(start + dur)}`;
    } else if (wA || wB) {
      const start = (wA || wB).start;
      time = `${fmtClock(start)}–${fmtClock(start + dur)}`;
    }

    const tipA = String(stopA.tip || "").trim();
    const tipB = String(stopB.tip || "").trim();
    let tip = tipA || tipB;
    if (tipA && tipB && tipA !== tipB) {
      if (tipA.includes(tipB)) tip = tipA;
      else if (tipB.includes(tipA)) tip = tipB;
      else tip = `${tipA} · ${tipB}`.slice(0, 400);
    }

    mergeVotesForUids(votesMap, stopA.uid, stopB.uid);
    return {
      uid: stopA.uid,
      placeId: stopA.placeId,
      time,
      dur,
      cost,
      tip,
      mergedCount: (Number(stopA.mergedCount) || 1) + (Number(stopB.mergedCount) || 1)
    };
  }

  function mergeConsecutiveStops(stops, votesMap) {
    if (!Array.isArray(stops) || stops.length < 2) return { mergedPairs: 0, mergedPlaceIds: [] };
    const out = [];
    let mergedPairs = 0;
    const mergedIds = new Set();
    for (const s of stops) {
      if (out.length && out[out.length - 1].placeId === s.placeId) {
        out[out.length - 1] = mergePairStops(out[out.length - 1], s, votesMap);
        mergedPairs++;
        mergedIds.add(s.placeId);
      } else {
        out.push({ ...s });
      }
    }
    if (mergedPairs > 0) stops.splice(0, stops.length, ...out);
    return { mergedPairs, mergedPlaceIds: [...mergedIds] };
  }

  function mergeAllSamePlaceStops(stops, votesMap, targetPlaceId) {
    if (!Array.isArray(stops) || stops.length < 2) return { mergedPairs: 0, mergedPlaceIds: [] };
    const out = [];
    const seenIndex = Object.create(null);
    let mergedPairs = 0;
    const mergedIds = new Set();
    for (const s of stops) {
      const shouldCheck = !targetPlaceId || s.placeId === targetPlaceId;
      if (shouldCheck && Object.prototype.hasOwnProperty.call(seenIndex, s.placeId)) {
        const idx = seenIndex[s.placeId];
        out[idx] = mergePairStops(out[idx], s, votesMap);
        mergedPairs++;
        mergedIds.add(s.placeId);
      } else {
        if (shouldCheck) seenIndex[s.placeId] = out.length;
        out.push({ ...s });
      }
    }
    if (mergedPairs > 0) stops.splice(0, stops.length, ...out);
    return { mergedPairs, mergedPlaceIds: [...mergedIds] };
  }

  window.TripApp.travel = {
    estimateSuggestedDuration,
    estimateTravel,
    formatDuration,
    computeDayTransit,
    evaluateSwapCandidate,
    rebalanceDayTimings,
    parseTimeWindow,
    mergePairStops,
    mergeConsecutiveStops,
    mergeAllSamePlaceStops
  };
})();
