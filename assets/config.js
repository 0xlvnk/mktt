/**
 * Konfigurasi Sinkronisasi Google Sheets — SiPeTa-X
 * Tempel Web App URL Google Apps Script (berakhiran /exec) pada APPS_SCRIPT_URL
 * setelah melakukan Deploy -> New deployment -> Web app di Google Sheets.
 * Biarkan kosong ('') jika ingin langsung berjalan dalam mode lokal (offline).
 */
window.SIPETAX_CONFIG = {
  // URL Google Apps Script Web App (contoh: "https://script.google.com/macros/s/AKfycb.../exec")
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycby-Ojl0SipV9YM_CqNA4TdgOr3NZKzeG2l5R94cZx-1vplxuaV_mcco96Xk6p_hDzfuww/exec",

  // Opsional: samakan dengan API_TOKEN di SiPeTaX_AppsScript.gs bila diaktifkan
  API_TOKEN: "",

  // Tautan langsung ke Google Spreadsheet database & dashboard SiPeTa-X
  SPREADSHEET_URL: "https://docs.google.com/spreadsheets/d/1IBFPJFwC39cY6B21jNXsEl7viFobN-kzD15W0xt3VHg/edit",

  getActiveApiUrl: function () {
    try {
      var saved = localStorage.getItem("sipetax_api_url");
      if (saved && saved.trim()) return saved.trim();
    } catch (e) {}
    return (this.APPS_SCRIPT_URL || "").trim();
  },
  setActiveApiUrl: function (url) {
    try {
      if (url && url.trim()) localStorage.setItem("sipetax_api_url", url.trim());
      else localStorage.removeItem("sipetax_api_url");
    } catch (e) {}
  }
};
