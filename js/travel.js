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

  function normalizeClock12to24(hourStr, minStr, ampm) {
    let h = Number(hourStr);
    const m = Number(minStr || 0);
    const suf = String(ampm || "").toLowerCase();
    if (suf === "pm" && h < 12) h += 12;
    if (suf === "am" && h === 12) h = 0;
    return h * 60 + m;
  }

  function parseOpeningHours(hoursStr) {
    const raw = String(hoursStr || "").trim();
    const low = raw.toLowerCase();
    if (!raw || low.includes("daylight") || low.includes("dawn") || low.includes("sunrise")) {
      return { openMins: 6 * 60 + 30, closeMins: 17 * 60 + 45, is24h: false, isDaylightOnly: true, raw: raw || "Daylight" };
    }
    if (low.includes("24") || low.includes("always") || low.includes("open daily")) {
      return { openMins: 0, closeMins: 24 * 60, is24h: true, isDaylightOnly: false, raw };
    }
    const matches = [...raw.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/gi)];
    if (matches.length >= 2) {
      let o = normalizeClock12to24(matches[0][1], matches[0][2], matches[0][3]);
      let c = normalizeClock12to24(matches[1][1], matches[1][2], matches[1][3]);
      // Infer PM if closing is written like "9 AM - 5" or "10:00 - 17:00"
      if (!matches[1][3] && Number(matches[1][1]) <= 11 && c < o) c += 12 * 60;
      if (c <= o) c += 12 * 60;
      return { openMins: o, closeMins: c, is24h: false, isDaylightOnly: false, raw };
    }
    return { openMins: null, closeMins: null, is24h: false, isDaylightOnly: false, raw };
  }

  function getTrafficProfile(departMins, placeA, placeB) {
    const fallbackMins = Number.isFinite(departMins) ? ((departMins % 1440) + 1440) % 1440 : null;
    const zones = `${(placeA && placeA.zone) || ""} ${(placeA && placeA.id) || ""} ${(placeB && placeB.zone) || ""} ${(placeB && placeB.id) || ""}`.toLowerCase();
    const isMallBelt = /mallital|mall road|mall_road|tallital/.test(zones);
    const isHighwayBottleneck = /kainchi|bhowali|bhimtal|hanuman/.test(zones);

    if (fallbackMins === null) {
      return { factor: 1.15, level: "Moderate", shortLabel: "Typ flow", note: "Estimate before live clock set" };
    }
    if (fallbackMins >= 21 * 60 || fallbackMins < 6 * 60) {
      return { factor: 1.15, level: "Night", shortLabel: "Night", note: "Low traffic · few hill cabs late" };
    }
    if (isMallBelt && fallbackMins >= 18 * 60 && fallbackMins < 21 * 60) {
      return { factor: 1.6, level: "Heavy", shortLabel: "Peak ban", note: "Mall Rd evening rush / vehicle restriction" };
    }
    if (isHighwayBottleneck && fallbackMins >= 10 * 60 && fallbackMins < 13 * 60 + 30) {
      return { factor: 1.5, level: "Heavy", shortLabel: "Chokepoint", note: "Bhowali–Kainchi temple highway queue" };
    }
    if ((fallbackMins >= 11 * 60 + 30 && fallbackMins < 14 * 60) || (fallbackMins >= 17 * 60 && fallbackMins < 20 * 60)) {
      return { factor: 1.4, level: "Heavy", shortLabel: "Peak rush", note: "Peak tourist & town rush window" };
    }
    if ((fallbackMins >= 9 * 60 && fallbackMins < 11 * 60 + 30) || (fallbackMins >= 16 * 60 && fallbackMins < 17 * 60)) {
      return { factor: 1.2, level: "Moderate", shortLabel: "Mod flow", note: "Steady daytime hill movement" };
    }
    return { factor: 1.0, level: "Low", shortLabel: "Smooth", note: "Clear off-peak mountain road" };
  }

  function estimateTravel(placeA, placeB, departMins = null) {
    if (!placeA || !placeB) {
      return { mins: 0, baseMins: 0, trafficMins: 0, trafficLevel: "Low", trafficNote: "", km: 0, mode: "local", label: "—", isLong: false };
    }
    if (placeA.id === placeB.id) {
      return { mins: 0, baseMins: 0, trafficMins: 0, trafficLevel: "Low", trafficNote: "Already here", km: 0, mode: "same", label: "Same spot (0m)", isLong: false };
    }

    const tp = getTrafficProfile(departMins, placeA, placeB);
    const k1 = `${placeA.id}|${placeB.id}`;
    const k2 = `${placeB.id}|${placeA.id}`;
    const ov = PAIR_OVERRIDES[k1] || PAIR_OVERRIDES[k2];
    if (ov) {
      const hasRoadTraffic = ov.mode === "cab" && departMins !== null;
      const adjMins = hasRoadTraffic ? Math.max(ov.mins, Math.round((ov.mins * tp.factor) / 5) * 5) : ov.mins;
      const tAdd = Math.max(0, adjMins - ov.mins);
      return {
        ...ov,
        baseMins: ov.mins,
        mins: adjMins,
        trafficMins: tAdd,
        trafficLevel: ov.mode === "cab" ? tp.level : "Low",
        trafficNote: ov.mode === "cab" ? tp.note : `${ov.mode === "ropeway" ? "Cable car bypasses road traffic" : "Pedestrian path · traffic-free"}`,
        isLong: adjMins >= 40
      };
    }

    const c1 = resolveCoords(placeA);
    const c2 = resolveCoords(placeB);
    if (c1 && c2) {
      const straightKm = haversineKm(c1, c2);
      const winding = straightKm > 5 ? 1.95 : (straightKm > 1.2 ? 1.65 : 1.25);
      const roadKm = Math.round(straightKm * winding * 10) / 10;
      if (roadKm <= 0.8) {
        const mins = Math.max(3, Math.round((roadKm / 4.2) * 60));
        return {
          mins, baseMins: mins, trafficMins: 0, trafficLevel: "Low",
          trafficNote: "Short walk · zero road delay", km: roadKm, mode: "walk",
          label: `${mins}m walk · ${roadKm} km`, isLong: false
        };
      }
      const speedKmh = roadKm > 12 ? 23 : 19;
      const baseMins = Math.max(8, Math.round(((roadKm / speedKmh) * 60 + 4) / 5) * 5);
      const adjMins = departMins !== null ? Math.max(baseMins, Math.round((baseMins * tp.factor) / 5) * 5) : baseMins;
      const tAdd = Math.max(0, adjMins - baseMins);
      const flowTag = departMins !== null && tp.level === "Heavy" ? " (Peak)" : departMins !== null && tp.level === "Moderate" ? " (Mod)" : "";
      return {
        mins: adjMins, baseMins, trafficMins: tAdd, trafficLevel: tp.level, trafficNote: tp.note,
        km: roadKm, mode: "cab", label: `${formatDuration(adjMins)} cab${flowTag} · ${roadKm} km`, isLong: adjMins >= 40
      };
    }

    const z1 = String(placeA.zone || "").toLowerCase().trim();
    const z2 = String(placeB.zone || "").toLowerCase().trim();
    if (z1 && z2 && z1 === z2) {
      return { mins: 8, baseMins: 8, trafficMins: 0, trafficLevel: "Low", trafficNote: "Same zone walk", km: 0.6, mode: "walk", label: "~8m local · same area", isLong: false };
    }
    const baseCab = 25;
    const adjCab = departMins !== null ? Math.round((baseCab * tp.factor) / 5) * 5 : baseCab;
    return {
      mins: adjCab, baseMins: baseCab, trafficMins: Math.max(0, adjCab - baseCab),
      trafficLevel: tp.level, trafficNote: tp.note, km: 6.5, mode: "cab",
      label: `~${adjCab}m cab · cross-zone`, isLong: adjCab >= 40
    };
  }

  function computeDayTransit(stops, getPlaceFn) {
    const legs = [];
    let totalTransitMins = 0;
    let totalKm = 0;
    let runningClock = stops && stops.length ? (parseStartMins(stops[0].time) || 9 * 60) : 9 * 60;
    for (let i = 0; i < (stops || []).length - 1; i++) {
      const sA = stops[i];
      const wA = parseTimeWindow(sA.time);
      const durA = Math.max(15, Number(sA.dur) || 60);
      const departMins = wA ? (wA.end !== null ? wA.end : wA.start + durA) : (runningClock + durA);
      const pA = getPlaceFn(sA.placeId);
      const pB = getPlaceFn(stops[i + 1].placeId);
      const leg = estimateTravel(pA, pB, departMins);
      const arriveMins = departMins + leg.mins;
      legs.push({ ...leg, departMins, arriveMins, departClock: fmtClock(departMins), arriveClock: fmtClock(arriveMins) });
      totalTransitMins += leg.mins;
      totalKm += leg.km || 0;
      const wNext = parseTimeWindow(stops[i + 1].time);
      runningClock = wNext ? wNext.start : arriveMins;
    }
    return { totalTransitMins, totalKm: Math.round(totalKm * 10) / 10, legs };
  }

  function evaluateSwapFeasibility(candPlace, opts) {
    const { prevPlace, nextPlace, curPlace, departMins, nextStopStartMins, conflictText, stayMins } = opts || {};
    const stay = Number.isFinite(stayMins) ? stayMins : estimateSuggestedDuration(candPlace);
    const dep = Number.isFinite(departMins) ? departMins : 9 * 60;
    const legIn = prevPlace ? estimateTravel(prevPlace, candPlace, dep) : null;
    const arriveMins = dep + (legIn ? legIn.mins : 0);
    const leaveMins = arriveMins + stay;
    const legOut = nextPlace ? estimateTravel(candPlace, nextPlace, leaveMins) : null;
    const reachNextMins = leaveMins + (legOut ? legOut.mins : 0);
    const newMins = (legIn ? legIn.mins : 0) + (legOut ? legOut.mins : 0);

    let baselineMins = 0;
    if (curPlace) {
      const bIn = prevPlace ? estimateTravel(prevPlace, curPlace, dep) : null;
      const bLeave = dep + (bIn ? bIn.mins : 0) + estimateSuggestedDuration(curPlace);
      const bOut = nextPlace ? estimateTravel(curPlace, nextPlace, bLeave) : null;
      baselineMins = (bIn ? bIn.mins : 0) + (bOut ? bOut.mins : 0);
    }
    const deltaMins = curPlace ? (newMins - baselineMins) : newMins;
    const pushMins = Number.isFinite(nextStopStartMins) ? Math.max(0, reachNextMins - nextStopStartMins) : 0;

    const hoursInfo = parseOpeningHours(candPlace && candPlace.hours);
    const isScenicOutdoor = /Trek|Nature|Sightseeing/.test((candPlace && candPlace.cat) || "") || /naina_peak|snow_view|tiffin_top|himalaya_darshan|eco_caves|paragliding|zoo/.test((candPlace && candPlace.id) || "");

    const blockers = [];
    const cautions = [];
    const positives = [];

    if (conflictText) blockers.push(conflictText);
    if (!hoursInfo.is24h && hoursInfo.closeMins !== null) {
      if (arriveMins >= hoursInfo.closeMins - 15) {
        blockers.push(`Arrives ${fmtClock(arriveMins)} — closes ${fmtClock(hoursInfo.closeMins)}`);
      } else if (leaveMins > hoursInfo.closeMins) {
        cautions.push(`Cut short — closes ${fmtClock(hoursInfo.closeMins)} (before ${fmtClock(leaveMins)})`);
      } else if (hoursInfo.closeMins - leaveMins <= 25) {
        cautions.push(`Tight buffer before ${fmtClock(hoursInfo.closeMins)} close`);
      }
    }
    if (!hoursInfo.is24h && hoursInfo.openMins !== null && arriveMins < hoursInfo.openMins) {
      const waitM = hoursInfo.openMins - arriveMins;
      if (waitM > 45 && leaveMins <= hoursInfo.openMins + 15) {
        blockers.push(`Not open until ${fmtClock(hoursInfo.openMins)} (${formatDuration(waitM)} wait)`);
      } else if (waitM > 15) {
        cautions.push(`Opens at ${fmtClock(hoursInfo.openMins)} (${waitM}m wait on arrival)`);
      }
    }
    if (isScenicOutdoor && arriveMins >= 18 * 60 + 15) {
      blockers.push(`After dark (${fmtClock(arriveMins)}) for scenic spot`);
    } else if (isScenicOutdoor && arriveMins >= 17 * 60 + 15) {
      cautions.push(`Arriving near/after winter sunset (${fmtClock(arriveMins)})`);
    }

    if (legIn && legIn.trafficLevel === "Heavy") {
      cautions.push(`${legIn.trafficNote}${legIn.trafficMins ? ` (+${legIn.trafficMins}m delay)` : ""}`);
    } else if (legOut && legOut.trafficLevel === "Heavy") {
      cautions.push(`Exit leg hits peak rush (${legOut.trafficNote})`);
    } else if (legIn && legIn.trafficLevel === "Night") {
      cautions.push("Night travel window — arrange return cab");
    }

    if (pushMins >= 25) {
      cautions.push(`Pushes ${nextPlace ? nextPlace.name : "next stop"} by +${formatDuration(pushMins)}`);
    } else if (curPlace && deltaMins <= -10) {
      positives.push(`Saves ${Math.abs(deltaMins)}m road time`);
    }
    if (!cautions.length && !blockers.length) {
      if (legIn && legIn.mode === "walk") positives.push("Walkable route · 0 traffic risk");
      else if (legIn && legIn.trafficLevel === "Low") positives.push("Smooth traffic & comfortable open hours");
      else positives.push("Open & fits timeline cleanly");
    }

    const verdict = blockers.length ? "avoid" : cautions.length ? "tight" : "go";
    const verdictLabel = verdict === "avoid" ? "Cannot Swap" : verdict === "tight" ? "Tight Fit" : "Can Swap";
    return {
      verdict,
      verdictLabel,
      reasons: [...blockers, ...cautions, ...positives],
      hoursInfo,
      legIn,
      legOut,
      departMins: dep,
      arriveMins,
      leaveMins,
      reachNextMins,
      pushMins,
      newMins,
      deltaMins,
      stayMins: stay
    };
  }

  function evaluateSwapCandidate(candPlace, prevPlace, nextPlace, curPlace, opts) {
    return evaluateSwapFeasibility(candPlace, { prevPlace, nextPlace, curPlace, ...(opts || {}) });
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
        const leg = estimateTravel(pA, pB, end);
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
    const out = {
      uid: stopA.uid,
      placeId: stopA.placeId,
      time,
      dur,
      cost,
      tip,
      mergedCount: (Number(stopA.mergedCount) || 1) + (Number(stopB.mergedCount) || 1)
    };
    const by = stopB.by || stopA.by;
    const byId = stopB.byId || stopA.byId;
    const fromName = stopB.fromName || stopA.fromName;
    const changedAt = stopB.changedAt || stopA.changedAt;
    if (by) out.by = by;
    if (byId) out.byId = byId;
    if (fromName) out.fromName = fromName;
    if (changedAt) out.changedAt = changedAt;
    return out;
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
    getTrafficProfile,
    parseOpeningHours,
    formatDuration,
    formatClock: fmtClock,
    computeDayTransit,
    evaluateSwapCandidate,
    evaluateSwapFeasibility,
    rebalanceDayTimings,
    parseStartMins,
    parseTimeWindow,
    mergePairStops,
    mergeConsecutiveStops,
    mergeAllSamePlaceStops
  };
})();
