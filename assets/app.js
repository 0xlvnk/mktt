/**
 * SiPeTa-X — Shared Application Shell, RBAC, LocalStorage & 2-Way Google Sheets Sync
 * Kompatibel dengan Vercel (HTTPS) maupun buka langsung dari folder lokal (file://).
 */
(function (global) {
  "use strict";

  var E = global.SIPETAX_ENGINE;
  var CFG = global.SIPETAX_CONFIG;
  var STORAGE_KEY = "sipetax_mpa_state_v2";
  var ROLE_KEY = "sipetax_mpa_role_v2";

  var syncState = { status: "local", lastSync: "", error: "" }; // local | syncing | online | err
  var store = loadLocal();
  var activeRole = loadRole();
  var onChangeCallbacks = [];

  function loadRole() {
    try {
      var r = localStorage.getItem(ROLE_KEY);
      if (r && E.ROLES[r]) return r;
    } catch (e) {}
    return "HR";
  }

  function saveRole(r) {
    activeRole = E.ROLES[r] ? r : "HR";
    try { localStorage.setItem(ROLE_KEY, activeRole); } catch (e) {}
  }

  function defaultStore() {
    return {
      candidates: E.getDefaultCandidates(),
      bandings: E.getDefaultBandings(),
      verifiedDrafts: E.getDefaultDrafts(),
      auditLog: E.getDefaultAuditLog()
    };
  }

  function loadLocal() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.candidates) && parsed.candidates.length > 0) {
          return {
            candidates: parsed.candidates,
            bandings: Array.isArray(parsed.bandings) ? parsed.bandings : E.getDefaultBandings(),
            verifiedDrafts: Array.isArray(parsed.verifiedDrafts) ? parsed.verifiedDrafts : E.getDefaultDrafts(),
            auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : E.getDefaultAuditLog()
          };
        }
      }
    } catch (e) {}
    return defaultStore();
  }

  function saveLocal() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch (e) {}
  }

  function notifyChange() {
    renderShellDynamic();
    onChangeCallbacks.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
  }

  function subscribe(fn) { onChangeCallbacks.push(fn); }

  // ===== RBAC HELPERS (6 PERAN — TERSINKRON DENGAN MATRIKS FINAL) =====
  // 1. HR        : Admin override penuh (semua kolom penilai Mgr/Atasan+1/Rekan, KPI/verifikasi/tes, + Baru, AI, Berita Acara, Sahkan, Arsip/Pulihkan/Hapus)
  // 2. MGR_NET   : Scoped NET/Teknis; hanya kolom Manajer (45%), What-If, Mentoring AI unit Teknis, ajukan banding, lihat Audit unit Teknis (read-only)
  // 3. MGR_SALES : Scoped SALES/Sales; hanya kolom Manajer (45%), What-If, Mentoring AI unit Sales, ajukan banding, lihat Audit unit Sales (read-only)
  // 4. UP_NET    : Scoped NET/Teknis; hanya kolom Atasan +1 (35%), What-If, Mentoring AI unit Teknis, ajukan banding, lihat Audit unit Teknis (read-only)
  // 5. EMP       : Hanya ringkasan pribadi KND-001, Rubrik, & formulir banding pribadi (Penilaian, AI, Audit terkunci)
  // 6. AUD       : Read-only seluruh data aktif & arsip, 9-Box, dasbor KPI, Log Audit, serta unduh CSV/Cetak
  var RBAC_MATRIX = {
    HR:        { scope: "Semua unit (Aktif & Arsip)", raterCols: ["mgr", "up", "peer"], adminOverride: true,  canCreateCandidate: true,  canArchiveDelete: true,  canUseAI: true,  canSimulate: true,  canSubmitBanding: true,  canResolveBanding: true,  canApproveDecision: true,  canViewAudit: true  },
    MGR_NET:   { scope: "Unit Teknis / NET",          raterCols: ["mgr"],               adminOverride: false, canCreateCandidate: false, canArchiveDelete: false, canUseAI: true,  canSimulate: true,  canSubmitBanding: true,  canResolveBanding: false, canApproveDecision: false, canViewAudit: true  },
    MGR_SALES: { scope: "Unit Sales / SALES",         raterCols: ["mgr"],               adminOverride: false, canCreateCandidate: false, canArchiveDelete: false, canUseAI: true,  canSimulate: true,  canSubmitBanding: true,  canResolveBanding: false, canApproveDecision: false, canViewAudit: true  },
    UP_NET:    { scope: "Unit Teknis / NET",          raterCols: ["up"],                adminOverride: false, canCreateCandidate: false, canArchiveDelete: false, canUseAI: true,  canSimulate: true,  canSubmitBanding: true,  canResolveBanding: false, canApproveDecision: false, canViewAudit: true  },
    EMP:       { scope: "Pribadi (KND-001)",          raterCols: [],                    adminOverride: false, canCreateCandidate: false, canArchiveDelete: false, canUseAI: false, canSimulate: false, canSubmitBanding: true,  canResolveBanding: false, canApproveDecision: false, canViewAudit: false },
    AUD:       { scope: "Semua unit (Read-Only)",     raterCols: [],                    adminOverride: false, canCreateCandidate: false, canArchiveDelete: false, canUseAI: false, canSimulate: false, canSubmitBanding: false, canResolveBanding: false, canApproveDecision: false, canViewAudit: true  }
  };

  function getRole() { return activeRole; }
  function getRoleObj() { return E.ROLES[activeRole] || E.ROLES.HR; }
  function getRolePerms() { return RBAC_MATRIX[activeRole] || RBAC_MATRIX.HR; }
  function isHR() { return activeRole === "HR"; }
  function isEMP() { return activeRole === "EMP"; }
  function isAUD() { return activeRole === "AUD"; }
  function isManager() { return activeRole === "MGR_NET" || activeRole === "MGR_SALES"; }
  function isUp() { return activeRole === "UP_NET"; }
  function isReadOnly() { return activeRole === "AUD"; }
  function canEditScores() { return getRolePerms().raterCols.length > 0; }
  function canCreateCandidate() { return getRolePerms().canCreateCandidate; }
  function canEditRaterCol(who) { return getRolePerms().raterCols.indexOf(who) >= 0; }
  function canUseAI() { return getRolePerms().canUseAI; }
  function canSimulate() { return getRolePerms().canSimulate; }
  function canResolveBanding() { return getRolePerms().canResolveBanding; }
  function canApproveDecision() { return getRolePerms().canApproveDecision; }

  function visibleCandidates(list, includeArchived) {
    var src = (list || store.candidates).filter(function (c) { return includeArchived ? true : !c.archived; });
    if (isEMP()) return src.filter(function (c) { return c.code === "KND-001"; });
    if (activeRole === "MGR_NET" || activeRole === "UP_NET") {
      return src.filter(function (c) { return c.targetJob === "NET" || c.originTrack === "Teknis"; });
    }
    if (activeRole === "MGR_SALES") {
      return src.filter(function (c) { return c.targetJob === "SALES" || c.originTrack === "Sales"; });
    }
    return src;
  }

  function archivedCandidates() {
    var src = store.candidates.filter(function (c) { return !!c.archived; });
    if (isEMP()) return src.filter(function (c) { return c.code === "KND-001"; });
    if (activeRole === "MGR_NET" || activeRole === "UP_NET") return src.filter(function (c) { return c.targetJob === "NET" || c.originTrack === "Teknis"; });
    if (activeRole === "MGR_SALES") return src.filter(function (c) { return c.targetJob === "SALES" || c.originTrack === "Sales"; });
    return src;
  }

  function visibleBandings() {
    var visCodes = new Set(visibleCandidates().map(function (c) { return c.code; }));
    if (isHR() || isAUD()) return store.bandings;
    return store.bandings.filter(function (b) { return visCodes.has(b.code); });
  }

  function visibleDrafts() {
    var visCodes = new Set(visibleCandidates().map(function (c) { return c.code; }));
    if (isHR() || isAUD()) return store.verifiedDrafts;
    return store.verifiedDrafts.filter(function (d) { return visCodes.has(d.code); });
  }

  function appendLocalAudit(roleLabel, action, code, summary, source) {
    store.auditLog.unshift({
      ts: E.nowStamp(),
      role: roleLabel || getRoleObj().short,
      action: action,
      code: code || "—",
      summary: summary || "",
      source: source || (CFG.getActiveApiUrl() ? "Web App" : "Mode Lokal")
    });
    if (store.auditLog.length > 80) store.auditLog = store.auditLog.slice(0, 80);
  }

  // ===== GOOGLE SHEETS 2-WAY SYNC (HYBRID OFFLINE-FIRST) =====
  function setSyncStatus(st, err) {
    syncState.status = st;
    syncState.error = err || "";
    if (st === "online") syncState.lastSync = E.nowStamp().slice(11, 16);
    var dot = document.getElementById("syncDot");
    var lbl = document.getElementById("syncLabel");
    if (dot && lbl) {
      dot.className = "sync-dot" + (st === "online" ? " online" : (st === "syncing" ? " syncing" : (st === "err" ? " err" : "")));
      lbl.textContent = st === "online" ? "Sheets Aktif" : (st === "syncing" ? "Menyinkronkan..." : (st === "err" ? "Gagal Sync" : "Mode Lokal"));
    }
  }

  function applyRemoteSnapshot(data) {
    if (!data || !data.ok) return false;
    if (Array.isArray(data.candidates) && data.candidates.length > 0) store.candidates = data.candidates;
    if (Array.isArray(data.bandings)) store.bandings = data.bandings;
    if (Array.isArray(data.verifiedDrafts)) store.verifiedDrafts = data.verifiedDrafts;
    if (Array.isArray(data.auditLog)) store.auditLog = data.auditLog;
    saveLocal();
    return true;
  }

  function pullFromSheets(silent) {
    var url = CFG.getActiveApiUrl();
    if (!url) { setSyncStatus("local"); return Promise.resolve(false); }
    setSyncStatus("syncing");
    return fetch(url + (url.indexOf("?") >= 0 ? "&" : "?") + "action=getAll&t=" + Date.now(), { method: "GET" })
      .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
      .then(function (data) {
        if (!data.ok) throw new Error(data.error || "Respons API tidak valid");
        applyRemoteSnapshot(data);
        setSyncStatus("online");
        if (!silent) showToast("Data terbaru ditarik dari Google Sheets");
        notifyChange();
        return true;
      })
      .catch(function (err) {
        setSyncStatus("err", String(err));
        if (!silent) showToast("Offline / gagal terhubung Sheets — memakai data lokal");
        return false;
      });
  }

  function pushToSheets(payload) {
    var url = CFG.getActiveApiUrl();
    if (!url) { setSyncStatus("local"); return Promise.resolve(false); }
    setSyncStatus("syncing");
    var body = Object.assign({ token: CFG.API_TOKEN || "", roleLabel: getRoleObj().short }, payload);
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body)
    })
      .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
      .then(function (data) {
        if (!data.ok) throw new Error(data.error || "Gagal menulis ke Sheets");
        applyRemoteSnapshot(data);
        setSyncStatus("online");
        notifyChange();
        return true;
      })
      .catch(function (err) {
        setSyncStatus("err", String(err));
        showToast("Tersimpan lokal; gagal sync ke Google Sheets");
        return false;
      });
  }

  // ===== MUTATIONS =====
  function nextTicketId() {
    var maxN = 0;
    store.bandings.forEach(function (b) {
      var m = String(b.id || "").match(/(\d+)$/);
      if (m) maxN = Math.max(maxN, Number(m[1]));
    });
    return "KAL-2026-" + String(maxN + 1).padStart(2, "0");
  }

  function nextDraftId() {
    var maxN = 0;
    store.verifiedDrafts.forEach(function (d) {
      var m = String(d.id || "").match(/(\d+)$/);
      if (m) maxN = Math.max(maxN, Number(m[1]));
    });
    return "AI-2026-" + String(maxN + 1).padStart(2, "0");
  }

  function nextCandidateCode() {
    var maxN = 0;
    store.candidates.forEach(function (c) {
      var m = String(c.code || "").match(/(\d+)$/);
      if (m) maxN = Math.max(maxN, Number(m[1]));
    });
    return "KND-" + String(maxN + 1).padStart(3, "0");
  }

  function saveCandidate(cand, auditNote) {
    var copy = JSON.parse(JSON.stringify(cand));
    copy.code = String(copy.code || "").trim().toUpperCase();
    copy.updatedAt = E.nowStamp().slice(0, 16);
    copy.updatedBy = getRoleObj().short;
    var idx = store.candidates.findIndex(function (c) { return c.code === copy.code; });
    var isNew = idx < 0;
    if (isNew) {
      copy.decision = copy.decision || "Belum Disahkan";
      copy.decisionBy = copy.decisionBy || "—";
      store.candidates.push(copy);
    } else {
      copy.decision = copy.decision || store.candidates[idx].decision || "Belum Disahkan";
      copy.decisionBy = copy.decisionBy || store.candidates[idx].decisionBy || "—";
      store.candidates[idx] = copy;
    }

    var ev = E.evaluateCandidate(copy);
    var autoTicket = null;
    if (ev.calAlerts.length > 0 && !store.bandings.some(function (b) { return b.code === copy.code && b.status !== "Selesai Disepakati"; })) {
      var today = E.todayISO();
      var a = ev.calAlerts[0];
      autoTicket = {
        id: nextTicketId(),
        code: copy.code,
        type: "Kalibrasi Otomatis (Selisih >= 2)",
        createdDate: today,
        slaDate: E.addWorkdays(today, 5),
        date: E.addWorkdays(today, 3),
        reason: "Selisih skor " + a.code + " (" + a.short + ") terpaut " + E.fmtInt(a.spread) + " tingkat (Mgr " + E.fmtInt(a.mgr) + ", Atasan+1 " + E.fmtInt(a.up) + ", Rekan " + E.fmtInt(a.peer) + ").",
        pic: ev.job.pic,
        status: "Menunggu Rapat",
        outcome: "—", minutes: "—", approver: "—", resolvedDate: "—"
      };
      store.bandings.unshift(autoTicket);
    }

    appendLocalAudit(getRoleObj().short, isNew ? "CREATE_CANDIDATE" : "UPDATE_SCORE", copy.code,
      auditNote || ("Menyimpan penilaian " + copy.code + " -> " + ev.statusLabel + " (" + ev.readyPct + "%)."));
    saveLocal();
    notifyChange();
    pushToSheets({ action: "saveCandidate", candidate: copy, auditNote: auditNote, autoTicket: autoTicket });
    return { ev: ev, autoTicket: autoTicket };
  }

  function saveDecision(code, decision, approver) {
    var c = store.candidates.find(function (x) { return x.code === code; });
    if (!c) return;
    var who = (approver || "Kepala Unit SDM").trim();
    c.decision = decision;
    c.decisionBy = who + " • " + E.todayISO();
    appendLocalAudit(getRoleObj().short, "APPROVE_DECISION", code, "Keputusan final manusia: " + decision + " (" + c.decisionBy + ").");
    saveLocal();
    notifyChange();
    pushToSheets({ action: "saveDecision", code: code, decision: decision, approver: who });
  }

  function addBanding(code, type, meetDate, reason) {
    var cand = store.candidates.find(function (c) { return c.code === code; });
    var job = cand ? (E.JOBS[cand.targetJob] || E.JOBS.NET) : E.JOBS.NET;
    var today = E.todayISO();
    var ticket = {
      id: nextTicketId(),
      code: code,
      type: type,
      createdDate: today,
      slaDate: E.addWorkdays(today, 5),
      date: meetDate || E.addWorkdays(today, 3),
      reason: reason,
      pic: job.pic,
      status: "Menunggu Rapat",
      outcome: "—", minutes: "—", approver: "—", resolvedDate: "—"
    };
    store.bandings.unshift(ticket);
    appendLocalAudit(getRoleObj().short, "ADD_BANDING", code, "Mengajukan tiket " + ticket.id + " (" + type + ").");
    saveLocal();
    notifyChange();
    pushToSheets({ action: "addBanding", ticket: ticket });
    return ticket;
  }

  function resolveBanding(id, outcome, minutes, approver) {
    var b = store.bandings.find(function (x) { return x.id === id; });
    if (!b) return;
    b.status = "Selesai Disepakati";
    b.outcome = outcome;
    b.minutes = minutes;
    b.approver = approver || "Kepala Unit SDM";
    b.resolvedDate = E.todayISO();
    appendLocalAudit(getRoleObj().short, "RESOLVE_BANDING", b.code, "Tiket " + id + " diselesaikan: " + outcome + ".");
    saveLocal();
    notifyChange();
    pushToSheets({ action: "resolveBanding", id: id, code: b.code, outcome: outcome, minutes: minutes, approver: b.approver });
  }

  function saveAIDraft(code, text) {
    var cand = store.candidates.find(function (c) { return c.code === code; });
    var job = cand ? (E.JOBS[cand.targetJob] || E.JOBS.NET) : E.JOBS.NET;
    var draft = {
      id: nextDraftId(),
      code: code,
      jobTitle: job.title,
      checks: "5/5",
      status: "Terverifikasi Manusia",
      text: text,
      by: getRoleObj().label,
      time: E.nowStamp().slice(0, 16)
    };
    store.verifiedDrafts.unshift(draft);
    appendLocalAudit(getRoleObj().short, "SAVE_AI_DRAFT", code, "Draf AI " + draft.id + " diverifikasi 5/5 ceklis manusia dan diarsipkan.");
    saveLocal();
    notifyChange();
    pushToSheets({ action: "saveAIDraft", draft: draft });
    return draft;
  }

  function setArchived(code, archived) {
    if (!isHR()) return false;
    var key = String(code || "").trim().toUpperCase();
    var c = store.candidates.find(function (x) { return x.code === key; });
    if (!c) return false;
    c.archived = !!archived;
    c.updatedAt = E.nowStamp().slice(0, 16);
    c.updatedBy = getRoleObj().short;
    var act = archived ? "ARCHIVE_CANDIDATE" : "RESTORE_CANDIDATE";
    var msg = archived
      ? "Mengarsipkan " + key + " (dikeluarkan dari 9-Box, data tersimpan untuk audit ISO)."
      : "Memulihkan " + key + " kembali ke 9-Box aktif.";
    appendLocalAudit(getRoleObj().short, act, key, msg);
    saveLocal();
    notifyChange();
    pushToSheets({ action: "setArchived", code: key, archived: !!archived });
    return true;
  }

  function deleteCandidate(code) {
    if (!isHR()) return false;
    var key = String(code || "").trim().toUpperCase();
    var idx = store.candidates.findIndex(function (c) { return c.code === key; });
    if (idx < 0) return false;
    store.candidates.splice(idx, 1);
    appendLocalAudit(getRoleObj().short, "DELETE_CANDIDATE", key, "Menghapus " + key + " dari daftar aktif (tercatat di log audit).");
    saveLocal();
    notifyChange();
    pushToSheets({ action: "deleteCandidate", code: key });
    return true;
  }

  function resetAllData(alsoSyncSheets) {
    store = defaultStore();
    saveLocal();
    notifyChange();
    if (alsoSyncSheets && CFG.getActiveApiUrl()) {
      pushToSheets({ action: "resetSeed", candidates: store.candidates });
    }
    showToast("Data simulasi dikembalikan ke 6 kandidat awal");
  }

  // ===== CSV EXPORTS (COMPLETE AUDIT) =====
  function downloadCSV(filename, rows) {
    var csv = rows.map(function (r) {
      return r.map(function (v) { return "\"" + String(v == null ? "" : v).replace(/"/g, "\"\"") + "\""; }).join(",");
    }).join("\n");
    var blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function exportCandidatesCSV() {
    var rows = [[
      "Kode", "Peran_Asal", "Rumpun_Asal", "Jabatan_Target", "Lintas_Bidang",
      "KPI_S1", "KPI_S2", "Skor_X", "Verifikasi_HR", "Tes_Internal",
      "C1_Agg", "C2_Agg", "C3_Agg", "C4_Agg", "Skor_Y",
      "Selisih_Max", "Anomali", "Gap_Kompetensi", "Kotak_9Box",
      "Status_Kesiapan", "Kesiapan_Pct", "Keputusan_Final_Manusia", "Pengesah", "PIC"
    ]];
    visibleCandidates().map(function (c) { return E.evaluateCandidate(c); }).forEach(function (ev) {
      var gapTxt = ev.gaps.length ? ev.gaps.map(function (g) { return g.code + " (" + E.fmtID(g.gap) + ")"; }).join("; ") : "Tidak ada";
      rows.push([
        ev.c.code, ev.c.originRole, ev.c.originTrack, ev.job.title, ev.isCross ? "Ya" : "Tidak",
        E.fmtID(ev.c.kpi1), E.fmtID(ev.c.kpi2), E.fmtID(ev.x), ev.c.kpiVerified, ev.c.internalTest,
        E.fmtID(ev.comps[0].agg), E.fmtID(ev.comps[1].agg), E.fmtID(ev.comps[2].agg), E.fmtID(ev.comps[3].agg), E.fmtID(ev.y),
        E.fmtInt(ev.maxSpread), ev.calAlerts.length ? "Ya" : "Tidak", gapTxt,
        ev.box ? ev.box.num + " - " + ev.box.name : "Tertunda",
        ev.statusLabel, ev.readyPct + "%", ev.c.decision || "Belum Disahkan", ev.c.decisionBy || "—", ev.job.pic
      ]);
    });
    downloadCSV("SiPeTa-X_Pemetaan_Lengkap.csv", rows);
    showToast("CSV Pemetaan & Gap lengkap diunduh");
  }

  function exportBandingsCSV() {
    var rows = [["ID_Tiket", "Kode", "Jenis", "Tgl_Ajuan", "Batas_SLA_5HK", "Tgl_Rapat", "Status", "Keputusan_Akhir", "Berita_Acara", "Pengesah", "Tgl_Selesai", "Alasan"]];
    visibleBandings().forEach(function (b) {
      rows.push([b.id, b.code, b.type, b.createdDate || "—", b.slaDate || "—", b.date || "—", b.status, b.outcome || "—", b.minutes || "—", b.approver || "—", b.resolvedDate || "—", b.reason]);
    });
    downloadCSV("SiPeTa-X_Log_Kalibrasi_Banding.csv", rows);
    showToast("CSV Log Kalibrasi & Banding diunduh");
  }

  // ===== SHARED UI HELPERS =====
  function avColor(tone) {
    if (tone === "ok") return "#15803D";
    if (tone === "info") return "#1D4ED8";
    if (tone === "warn") return "#D97706";
    if (tone === "err") return "#B91C1C";
    return "#64748B";
  }

  function showToast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(global.__sipetaToast);
    global.__sipetaToast = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  function getQueryParam(name) {
    var params = new URLSearchParams(global.location.search);
    return params.get(name);
  }

  // ===== SHARED SHELL (HEADER, ROLE BANNER, MODALS, FOOTER) =====
  var currentPageId = "index";

  function renderShellDynamic() {
    var openCnt = visibleBandings().filter(function (b) { return b.status !== "Selesai Disepakati"; }).length;
    var badge = document.getElementById("navKalBadge");
    if (badge) {
      badge.textContent = String(openCnt);
      badge.classList.toggle("hidden", openCnt === 0);
    }
    var rb = document.getElementById("roleBanner");
    if (rb) {
      if (isHR()) {
        rb.classList.add("hidden");
      } else {
        var r = getRoleObj();
        rb.classList.remove("hidden", "rb-emp", "rb-aud");
        if (isEMP()) rb.classList.add("rb-emp");
        if (isAUD()) rb.classList.add("rb-aud");
        rb.innerHTML =
          "<span><strong>" + E.esc(r.label) + "</strong> &middot; <span style='font-weight:500;'>" + (isEMP() ? "Hanya data KND-001" : (isAUD() ? "Hanya baca" : "Akses terbatas unit & kolom penilai")) + "</span></span>" +
          "<button class='btn btn-sm' style='height:26px;' onclick=\"SIPETAX.changeRole('HR')\">Kembali ke HR</button>";
      }
    }
    var sel = document.getElementById("roleSelect");
    if (sel) sel.value = activeRole;
  }

  function mountShell(pageId) {
    currentPageId = pageId;
    var navItems = [
      { id: "index",     href: "index.html",        label: "9-Box" },
      { id: "penilaian", href: "penilaian.html",    label: "Penilaian" },
      { id: "rubrik",    href: "rubrik.html",       label: "Rubrik" },
      { id: "ai",        href: "mentoring-ai.html", label: "Mentoring AI" },
      { id: "kalibrasi", href: "kalibrasi.html",    label: "Kalibrasi", badge: true },
      { id: "audit",     href: "audit.html",        label: "Audit & KPI" }
    ];

    var roleOpts = Object.keys(E.ROLES).map(function (k) {
      return "<option value='" + k + "'" + (k === activeRole ? " selected" : "") + ">" + E.esc(E.ROLES[k].label) + "</option>";
    }).join("");

    var headerHost = document.getElementById("siteHeader");
    if (headerHost) {
      headerHost.innerHTML =
        "<header class='card nav-bar'>" +
          "<a class='brand' href='index.html'>" +
            "<svg width='30' height='30' viewBox='0 0 36 36' fill='none' aria-hidden='true'>" +
              "<rect width='36' height='36' rx='9' fill='#0F5C6E'/>" +
              "<path d='M10 11L18 18L10 25' stroke='#FFFFFF' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/>" +
              "<path d='M26 11L18 18L26 25' stroke='#7DD3FC' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/>" +
            "</svg>" +
            "<div>" +
              "<div class='brand-name'>SiPeTa-X</div>" +
              "<div class='brand-sub'><span>PT X (Persero)</span><span class='tag tag-sim'>SIMULASI</span></div>" +
            "</div>" +
          "</a>" +
          "<nav class='nav-links' aria-label='Navigasi utama'>" +
            navItems.map(function (n) {
              return "<a class='nav-link" + (n.id === pageId ? " active" : "") + "' href='" + n.href + "'>" +
                E.esc(n.label) + (n.badge ? " <span id='navKalBadge' class='nav-badge hidden'>0</span>" : "") +
              "</a>";
            }).join("") +
          "</nav>" +
          "<div class='nav-right'>" +
            "<select id='roleSelect' class='select-soft' aria-label='Pilih peran akses' onchange='SIPETAX.changeRole(this.value)'>" + roleOpts + "</select>" +
            "<button class='sync-pill' onclick='SIPETAX.openSyncModal(true)' title='Pengaturan Sinkronisasi Google Sheets'>" +
              "<span id='syncDot' class='sync-dot'></span><span id='syncLabel'>Mode Lokal</span>" +
            "</button>" +
            "<button class='btn btn-sm' onclick='SIPETAX.openGuideModal(true)'>Panduan</button>" +
          "</div>" +
        "</header>" +
        "<div id='roleBanner' class='role-banner hidden'></div>";
    }

    var footerHost = document.getElementById("siteFooter");
    if (footerHost) {
      footerHost.innerHTML =
        "<footer class='site-footer'>" +
          "<span>SiPeTa-X &middot; PT X (Persero)</span>" +
          "<a href='" + E.esc(CFG.SPREADSHEET_URL) + "' target='_blank' rel='noopener' style='color:var(--muted);'>Google Sheet &nearr;</a>" +
        "</footer>";
    }

    // Shared modals + toast
    if (!document.getElementById("sharedModals")) {
      var m = document.createElement("div");
      m.id = "sharedModals";
      m.innerHTML =
        "<div id='guideModal' class='modal-bg hidden' onclick='if(event.target===this) SIPETAX.openGuideModal(false)'>" +
          "<div class='modal-card'>" +
            "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;'>" +
              "<h2 style='font-size:18px;font-weight:800;'>Panduan Singkat SiPeTa-X (2 Menit)</h2>" +
              "<button class='btn btn-sm' onclick='SIPETAX.openGuideModal(false)'>Tutup (Esc)</button>" +
            "</div>" +
            "<div class='layer-box'>" +
              "<div style='font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--teal);'>Arsitektur 3 Lapis (Sesuai Bab II Subbab 2.3)</div>" +
              "<div class='layer-row'><span class='tag tag-teal' style='justify-content:center;'>Lapis 1 &middot; Fondasi</span><span>Pedoman <em>talent mapping</em> 2 jabatan (kompetensi, indikator perilaku 1–4, rubrik, kalibrasi, banding 5 HK) &rarr; <strong>Rubrik</strong> &amp; <strong>Kalibrasi</strong>.</span></div>" +
              "<div class='layer-row'><span class='tag tag-blue' style='justify-content:center;'>Lapis 2 &middot; Non-AI</span><span>Validasi kelengkapan &amp; anomali, <em>Readiness Scorer</em>, peta 9-Box, pohon karier &amp; daftar suksesor &rarr; <strong>Penilaian</strong>, <strong>9-Box</strong>, <strong>Audit &amp; KPI</strong>.</span></div>" +
              "<div class='layer-row'><span class='tag tag-indigo' style='justify-content:center;'>Lapis 3 &middot; AI Terbatas</span><span>Merangkum catatan anonim, cek konsistensi teks vs skor, &amp; draf mentoring; keputusan tetap di manusia [FT-10] &rarr; <strong>Mentoring AI</strong>.</span></div>" +
            "</div>" +
            "<div style='display:flex;flex-direction:column;gap:10px;'>" +
              "<div class='soft-box'><strong>1. Peta 9-Box, Pohon Karier &amp; What-If:</strong> Klik kartu kandidat untuk melihat skor X/Y, rincian hitung 3 penilai, dan geser slider <em>What-If</em> tanpa mengubah skor resmi. Buka tab <em>Pohon Karier</em> untuk melihat jalur satu rumpun vs lintas bidang.</div>" +
              "<div class='soft-box'><strong>2. Penilaian (Input Bulat 1–4):</strong> KPI Semester 1 &amp; 2 dapat berupa desimal (1,00–4,00), sedangkan 3 penilai kompetensi (Manajer 45%, Atasan+1 35%, Rekan 20%) memilih <strong>angka bulat 1–4</strong> lalu sistem otomatis menghitung agregat koma. Gunakan dropdown <em>Muat Skenario Uji</em> untuk menguji S1, S2A, S2B, dan S3.</div>" +
              "<div class='soft-box'><strong>3. Mentoring AI (Non-Keputusan):</strong> AI <em>tidak</em> menentukan promosi [FT-10]. Salin prompt anonim ke ChatGPT/Gemini korporat atau klik <em>Buat Pratinjau Draf</em>, sunting teksnya, centang <strong>5/5 ceklis manusia</strong>, lalu arsipkan.</div>" +
              "<div class='soft-box'><strong>4. Kalibrasi &amp; Banding:</strong> Selisih penilai &ge; 2 tingkat otomatis memicu tiket kalibrasi. Selesaikan tiket dengan mengisi <strong>Berita Acara Keputusan Akhir</strong> (SLA maks. 5 hari kerja).</div>" +
              "<div class='soft-box'><strong>5. Kontrol Peran (RBAC) &amp; Audit ISO:</strong> Ganti peran di kanan atas (HR, Manajer Teknis/Sales, Atasan +1, Karyawan KND-001, atau Auditor ISO <em>read-only</em>). Buka tab <em>Audit &amp; KPI</em> untuk mencatat keputusan final manusia dan mengekspor CSV lengkap.</div>" +
            "</div>" +
            "<div style='display:flex;justify-content:flex-end;gap:8px;margin-top:16px;'>" +
              "<button class='btn btn-sm btn-primary' onclick='SIPETAX.openGuideModal(false)'>Mengerti</button>" +
            "</div>" +
          "</div>" +
        "</div>" +
        "<div id='syncModal' class='modal-bg hidden' onclick='if(event.target===this) SIPETAX.openSyncModal(false)'>" +
          "<div class='modal-card'>" +
            "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;'>" +
              "<h2 style='font-size:18px;font-weight:800;'>Sinkronisasi Google Sheets</h2>" +
              "<button class='btn btn-sm' onclick='SIPETAX.openSyncModal(false)'>Tutup</button>" +
            "</div>" +
            "<div class='callout callout-teal' style='margin-bottom:14px;'>" +
              "Website ini bekerja dalam <strong>Mode Hybrid</strong>: bila URL Web App Google Apps Script diisi dan terhubung internet, seluruh perubahan tersimpan langsung ke Google Sheets. Bila offline atau kosong, data tetap berjalan aman di penyimpanan lokal browser." +
            "</div>" +
            "<div class='field' style='margin-bottom:12px;'>" +
              "<label for='syncUrlInput'>Web App URL Google Apps Script (berakhiran <code>/exec</code>)</label>" +
              "<input id='syncUrlInput' type='url' placeholder='https://script.google.com/macros/s/.../exec' value='" + E.esc(CFG.getActiveApiUrl()) + "'>" +
              "<span class='field-hint'>Lihat langkah 1 menit di <code>backend_sheets/CARA_DEPLOY_SHEETS_DAN_VERCEL.md</code>.</span>" +
            "</div>" +
            "<div id='syncModalMsg' class='soft-box' style='margin-bottom:14px;font-size:12px;'>Status saat ini: <strong>" + (CFG.getActiveApiUrl() ? "URL terpasang" : "Mode Lokal (URL belum diisi)") + "</strong></div>" +
            "<div style='display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;'>" +
              "<a class='btn btn-sm' href='" + E.esc(CFG.SPREADSHEET_URL) + "' target='_blank' rel='noopener'>Buka Google Sheet &nearr;</a>" +
              "<div style='display:flex;flex-wrap:wrap;gap:8px;'>" +
                "<button class='btn btn-sm' onclick='SIPETAX.clearSyncUrl()'>Pakai Mode Lokal</button>" +
                "<button class='btn btn-sm' onclick='SIPETAX.pullNow()'>Tarik Data</button>" +
                "<button class='btn btn-sm btn-primary' onclick='SIPETAX.saveAndTestSyncUrl()'>Simpan &amp; Uji Koneksi</button>" +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
        "<div id='toast' class='toast' role='status' aria-live='polite'></div>";
      document.body.appendChild(m);
    }

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        openGuideModal(false);
        openSyncModal(false);
        if (typeof global.__closeDrawerIfOpen === "function") global.__closeDrawerIfOpen();
      }
    });

    renderShellDynamic();
    if (CFG.getActiveApiUrl()) {
      pullFromSheets(true);
    } else {
      setSyncStatus("local");
    }
  }

  function changeRole(r) {
    saveRole(r);
    showToast("Peran aktif: " + getRoleObj().label);
    notifyChange();
  }

  function openGuideModal(open) {
    var el = document.getElementById("guideModal");
    if (el) el.classList.toggle("hidden", !open);
  }

  function openSyncModal(open) {
    var el = document.getElementById("syncModal");
    if (!el) return;
    if (open) {
      var inp = document.getElementById("syncUrlInput");
      if (inp) inp.value = CFG.getActiveApiUrl();
      var msg = document.getElementById("syncModalMsg");
      if (msg) {
        msg.innerHTML = syncState.status === "online"
          ? "Status: <strong style='color:var(--green);'>Terhubung ke Google Sheets</strong> (sinkron terakhir " + E.esc(syncState.lastSync) + ")."
          : (syncState.status === "err"
            ? "Status: <strong style='color:var(--red);'>Gagal terhubung</strong> — " + E.esc(syncState.error) + "."
            : "Status: <strong>Mode Lokal (Offline)</strong> — data disimpan di browser ini.");
      }
    }
    el.classList.toggle("hidden", !open);
  }

  function saveAndTestSyncUrl() {
    var inp = document.getElementById("syncUrlInput");
    var url = inp ? inp.value.trim() : "";
    if (!url || url.indexOf("http") !== 0) {
      showToast("Masukkan URL Web App yang valid (diawali https://)");
      return;
    }
    CFG.setActiveApiUrl(url);
    var msg = document.getElementById("syncModalMsg");
    if (msg) msg.innerHTML = "Menguji koneksi &amp; menarik data dari Google Sheets...";
    pullFromSheets(false).then(function (ok) {
      if (msg) {
        msg.innerHTML = ok
          ? "<strong style='color:var(--green);'>Berhasil terhubung!</strong> " + store.candidates.length + " kandidat disinkronkan dari Google Sheets."
          : "<strong style='color:var(--red);'>Gagal terhubung:</strong> " + E.esc(syncState.error) + ". Pastikan Web App di-deploy dengan akses <em>Anyone</em>.";
      }
    });
  }

  function clearSyncUrl() {
    CFG.setActiveApiUrl("");
    setSyncStatus("local");
    var inp = document.getElementById("syncUrlInput");
    if (inp) inp.value = "";
    var msg = document.getElementById("syncModalMsg");
    if (msg) msg.innerHTML = "Dialihkan ke <strong>Mode Lokal (Offline)</strong>.";
    showToast("Beralih ke Mode Lokal");
  }

  function pullNow() {
    pullFromSheets(false).then(function () { openSyncModal(true); });
  }

  global.SIPETAX = {
    E: E,
    CFG: CFG,
    getStore: function () { return store; },
    getSyncState: function () { return syncState; },
    subscribe: subscribe,
    RBAC_MATRIX: RBAC_MATRIX,
    getRole: getRole,
    getRoleObj: getRoleObj,
    getRolePerms: getRolePerms,
    changeRole: changeRole,
    isHR: isHR, isEMP: isEMP, isAUD: isAUD, isManager: isManager, isUp: isUp, isReadOnly: isReadOnly,
    canEditScores: canEditScores, canCreateCandidate: canCreateCandidate, canEditRaterCol: canEditRaterCol, canUseAI: canUseAI,
    canSimulate: canSimulate, canResolveBanding: canResolveBanding, canApproveDecision: canApproveDecision,
    visibleCandidates: visibleCandidates,
    archivedCandidates: archivedCandidates,
    visibleBandings: visibleBandings,
    visibleDrafts: visibleDrafts,
    nextCandidateCode: nextCandidateCode,
    saveCandidate: saveCandidate,
    saveDecision: saveDecision,
    addBanding: addBanding,
    resolveBanding: resolveBanding,
    saveAIDraft: saveAIDraft,
    setArchived: setArchived,
    deleteCandidate: deleteCandidate,
    resetAllData: resetAllData,
    pullFromSheets: pullFromSheets,
    exportCandidatesCSV: exportCandidatesCSV,
    exportBandingsCSV: exportBandingsCSV,
    avColor: avColor,
    showToast: showToast,
    getQueryParam: getQueryParam,
    mountShell: mountShell,
    openGuideModal: openGuideModal,
    openSyncModal: openSyncModal,
    saveAndTestSyncUrl: saveAndTestSyncUrl,
    clearSyncUrl: clearSyncUrl,
    pullNow: pullNow
  };
})(window);
