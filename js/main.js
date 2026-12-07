/* ==========================================================================
   js/main.js — Application Boot, Delegated CSP-Safe Event Listeners & Hash Sync
   ========================================================================== */
(() => {
  "use strict";

  const C = window.TripApp.cfg;
  const D = window.TripApp.db;
  const U = window.TripApp.ui;
  const S = window.TripApp.uiState;

  // Accept #join= (live group DB invite) or #state= (offline snapshot) safely without exposing secrets to servers
  let sharedImportInfo = null;
  try {
    if (location.hash && (location.hash.startsWith("#join=") || location.hash.startsWith("#state="))) {
      const rawHash = location.hash;
      history.replaceState(null, "", location.pathname + location.search);
      sharedImportInfo = D.importSharedPayload(rawHash);
    }
  } catch (e) {}

  document.addEventListener("click", (e) => {
    const menu = document.getElementById("cousinMenu");
    const btn = document.getElementById("cousinSwitcherBtn");
    if (menu && btn && !menu.classList.contains("hidden") && !menu.contains(e.target) && !btn.contains(e.target)) {
      menu.classList.add("hidden");
    }

    if (e.target && e.target.dataset && e.target.dataset.closeOverlay) {
      U.closeModal(e.target.dataset.closeOverlay);
      return;
    }

    const target = e.target.closest("[data-action]");
    if (!target) return;

    switch (target.dataset.action) {
      case "switch-tab": U.switchTab(target.dataset.tab); break;
      case "toggle-cousin-menu": U.toggleCousinMenu(); break;
      case "select-cousin": U.selectCousin(Number(target.dataset.idx)); break;
      case "open-roster-modal": U.openRosterModal(false); break;
      case "close-open-roster": U.closeModal("shareModal"); U.openRosterModal(false); break;
      case "close-open-vault": U.closeModal("shareModal"); U.switchTab("sync"); break;
      case "rename-cousin": U.openRosterModal(false); break;
      case "open-share-modal": U.openShareModal(); break;
      case "sync-now-or-vault":
        if (D.hasRemoteBackend()) D.pullFromRemoteDB(false);
        else U.switchTab("sync");
        break;
      case "open-quick-calls": U.openQuickCallsModal(); break;
      case "toggle-dark-mode": U.toggleDarkMode(); break;
      case "close-modal": U.closeModal(target.dataset.modal); break;
      case "open-detail": U.openDetailModal(target.dataset.id, target.dataset.idx !== undefined && target.dataset.idx !== "" ? Number(target.dataset.idx) : null, target.dataset.day || null); break;
      case "select-day": U.selectDay(Number(target.dataset.day)); break;
      case "add-day": D.addDayToCity(); break;
      case "open-edit-day": U.openEditDayModal(Number(target.dataset.day)); break;
      case "set-day3-mode": U.setDay3Mode(target.dataset.mode); break;
      case "toggle-expand": U.toggleStopExpand(target.dataset.id); break;
      case "vote-stop": U.voteStop(target.dataset.id, target.dataset.dir); break;
      case "set-current-stop": U.setCurrentStop(target.dataset.id); break;
      case "open-swap": U.openSwapModal(target.dataset.day, target.dataset.idx === "" ? null : Number(target.dataset.idx)); break;
      case "open-swap-from-detail": U.closeModal("detailModal"); U.openSwapModal(target.dataset.day, target.dataset.idx === "" ? null : Number(target.dataset.idx)); break;
      case "move-stop": U.moveStop(target.dataset.day, Number(target.dataset.idx), Number(target.dataset.dir)); break;
      case "remove-stop": U.removeStop(target.dataset.day, Number(target.dataset.idx)); break;
      case "set-swap-cat": U.setSwapCat(target.dataset.cat); break;
      case "set-swap-sort": S.swapSort = target.dataset.sort; U.renderSwapList(); break;
      case "toggle-swap-viable": S.swapOnlyViable = !S.swapOnlyViable; U.renderSwapList(); break;
      case "reset-swap-time": U.resetSwapDepartTime(); break;
      case "set-profile-filter": S.profileFilter = target.dataset.profile || "All"; U.renderPlanTab(); break;
      case "set-segment-filter": S.segmentFilter = target.dataset.seg || "All"; U.renderPlanTab(); break;
      case "reset-feed-filters": S.profileFilter = "All"; S.segmentFilter = "All"; U.renderPlanTab(); break;
      case "toggle-activity-feed": S.showActivityFeed = !S.showActivityFeed; U.renderPlanTab(); break;
      case "sync-day-times": D.syncDayTimings(target.dataset.day); break;
      case "merge-day-stops": D.mergeDayDuplicates(target.dataset.day); break;
      case "merge-place-day": D.mergeDayDuplicates(target.dataset.day, target.dataset.id); break;
      case "apply-swap": U.applySwap(target.dataset.id); break;
      case "set-wiki-cat": S.wikiCat = target.dataset.cat; U.renderWikiTab(); break;
      case "quick-add": U.quickAddToActiveDay(target.dataset.id); break;
      case "quick-add-close-detail": U.quickAddToActiveDay(target.dataset.id); U.closeModal("detailModal"); break;
      case "set-note-filter": S.noteFilter = target.dataset.filter; U.renderNotesTab(); break;
      case "toggle-note-like": U.toggleNoteLike(target.dataset.id); break;
      case "toggle-note-resolved": U.toggleNoteResolved(target.dataset.id); break;
      case "toggle-budget-settled": U.toggleBudgetSettled(Number(target.dataset.idx)); break;
      case "switch-city": D.switchCity(target.dataset.city); break;
      case "open-add-city": document.getElementById("addCityModal").classList.remove("hidden"); break;
      case "open-add-spot": U.openAddSpotModal(); break;
      case "ai-enrich-spot": U.enrichSpotWithAI(); break;
      case "save-pin": U.saveAccessPin(); break;
      case "lock-vault": D.lockPrivateVault(); break;
      case "run-db-query": D.runDbQuery(document.getElementById("dbQueryTable").value); break;
      case "save-sheet-url": U.saveSheetUrl(); break;
      case "pull-sheet": D.pullFromRemoteDB(false); break;
      case "push-sheet": D.pushToRemoteDB(false); break;
      case "copy-script": U.copyText(D.APPS_SCRIPT_CODE, "Apps Script copied!"); break;
      case "copy-join-url": U.copyJoinUrl(); break;
      case "copy-share-url": U.copyShareUrl(); break;
      case "export-json": U.exportJson(); break;
    }
  });

  document.addEventListener("input", (e) => {
    const act = e.target && e.target.dataset ? e.target.dataset.inputAction : "";
    if (act === "swap-search") U.renderSwapList();
    else if (act === "swap-depart-time") U.setSwapDepartTime(e.target.value);
    else if (act === "wiki-search") {
      S.wikiQuery = e.target.value;
      U.renderWikiCardsOnly();
    }
  });

  document.addEventListener("change", (e) => {
    const act = e.target && e.target.dataset ? e.target.dataset.changeAction : "";
    if (act === "budget-amount") U.updateBudgetAmount(Number(e.target.dataset.idx), e.target.value);
    else if (act === "budget-payer") U.updateBudgetPayer(Number(e.target.dataset.idx), e.target.value);
    else if (act === "toggle-packing") U.togglePacking(Number(e.target.dataset.idx));
    else if (act === "theme-preset") U.changeThemePreset(e.target.value);
  });

  document.addEventListener("submit", (e) => {
    const act = e.target && e.target.dataset ? e.target.dataset.submitAction : "";
    if (act === "add-note") U.addNote(e);
    else if (act === "add-expense") U.addExpense(e);
    else if (act === "add-packing") U.addPackingItem(e);
    else if (act === "add-spot") U.saveCustomSpot(e);
    else if (act === "save-roster") U.saveRosterModal(e);
    else if (act === "create-city") {
      e.preventDefault();
      D.createCity(
        document.getElementById("newCityName").value,
        document.getElementById("newCityStartDate").value,
        document.getElementById("newCityEndDate").value,
        document.getElementById("newCityDates").value
      );
      U.closeModal("addCityModal");
    } else if (act === "edit-day") {
      e.preventDefault();
      D.updateDayMeta(
        Number(document.getElementById("editDayNumInput").value),
        document.getElementById("editDayDateInput").value,
        document.getElementById("editDayTitleInput").value,
        document.getElementById("editDaySubInput").value
      );
      U.closeModal("editDayModal");
      U.showToast("Day schedule updated");
    }
  });

  // Boot UI immediately, show Connecting if already paired, and stay synced live
  U.initTheme();
  U.renderAll();
  if (D.hasRemoteBackend()) {
    U.setSyncBadge("syncing", "Connecting Live...");
  }

  if (sharedImportInfo && sharedImportInfo.ok) {
    U.showToast(sharedImportInfo.mode === "join" ? "Joined Group Trip! Staying synced live..." : "Loaded shared trip & 4 traveler names!");
    if (!D.hasPickedDeviceCousin()) U.openRosterModal(true);
  }

  function setupLiveSyncLoop() {
    setInterval(() => {
      if (document.visibilityState === "visible" && D.hasRemoteBackend()) {
        D.pullFromRemoteDB(true);
      }
    }, 10000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && D.hasRemoteBackend()) D.pullFromRemoteDB(true);
    });
    window.addEventListener("focus", () => {
      if (D.hasRemoteBackend()) D.pullFromRemoteDB(true);
    });
  }

  setupLiveSyncLoop();
  D.detectLocalBridge().then((localSheetOk) => {
    if (localSheetOk || D.hasRemoteBackend()) {
      D.pullFromRemoteDB(true);
    }
  });
})();
