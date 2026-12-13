(function () {
  "use strict";

  var THEME_KEY = "rw_theme";
  var SESSION_KEY = "rw_access";
  var CACHE_KEY = "rw_articles";
  var SESSION_MS = 12 * 60 * 60 * 1000;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function loadJSON(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }

  function hashId(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) >>> 0; }
    return h.toString(36);
  }

  function catLabel(c) {
    return { crypto: "Crypto", saham: "Saham", trading: "Trading", forex: "Forex", indonesia: "Indonesia" }[c] || c;
  }

  function timeAgo(date) {
    if (!date || isNaN(date.getTime())) return "";
    var diff = Math.max(0, Date.now() - date.getTime());
    var mins = Math.floor(diff / 60000);
    if (mins < 1) return "baru saja";
    if (mins < 60) return mins + " menit lalu";
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + " jam lalu";
    var days = Math.floor(hrs / 24);
    if (days < 7) return days + " hari lalu";
    return date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }

  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t === "light" ? "light" : "dark");
  }

  function initTheme() {
    var btn = $("theme");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
      var next = cur === "light" ? "dark" : "light";
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next);
    });
  }

  function render() {
    var session = loadJSON(SESSION_KEY);
    if (!session || !session.t || Date.now() - session.t > SESSION_MS) {
      location.replace("index.html");
      return;
    }

    var id = new URLSearchParams(location.search).get("id");
    var cache = loadJSON(CACHE_KEY);
    var items = cache && Array.isArray(cache.items) ? cache.items : [];
    var a = items.filter(function (x) { return hashId(x.link) === id; })[0];
    var content = $("content");

    if (!a) {
      content.innerHTML =
        '<p class="article-lead">Berita tidak ditemukan atau sudah kedaluwarsa.</p>' +
        '<p class="article-note">Kembali ke beranda lalu buka berita terbaru.</p>' +
        '<div class="article-actions"><a class="btn primary" href="index.html">Ke beranda</a></div>';
      return;
    }

    document.title = a.title + " — RiideV Wire";
    var d = a.date ? new Date(a.date) : null;
    var desc = a.desc || "Ringkasan singkat belum tersedia.";

    content.innerHTML =
      '<div class="top"><span class="cat ' + esc(a.cat) + '">' + esc(catLabel(a.cat)) + '</span><span class="trend-tag">Tren 2026</span></div>' +
      "<h1>" + esc(a.title) + "</h1>" +
      '<div class="article-meta"><span>' + esc(a.source) + '</span><span>&bull;</span><span>' + esc(timeAgo(d)) + '</span></div>' +
      (a.thumb ? '<img class="article-hero" src="' + esc(a.thumb) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : "") +
      '<p class="article-lead">' + esc(desc) + "</p>" +
      '<p class="article-note">Ringkasan singkat. Baca berita lengkap langsung di sumber aslinya.</p>' +
      '<div class="article-actions">' +
        '<a class="btn primary" href="' + esc(a.link) + '" target="_blank" rel="noopener">Baca di ' + esc(a.source) + "</a>" +
        '<a class="btn ghost" href="index.html">Beranda</a>' +
      "</div>";
  }

  function init() {
    var y = $("year");
    if (y) y.textContent = new Date().getFullYear();
    initTheme();
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
