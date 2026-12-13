(function () {
  "use strict";

  var ACCESS_KEY = atob("UklJREVWLVdJUkUtMjAyNg==");
  var SESSION_KEY = "rw_access";
  var CACHE_KEY = "rw_articles";
  var SESSION_MS = 12 * 60 * 60 * 1000;
  var CACHE_MS = 4 * 60 * 1000;
  var MAX_ITEMS = 24;
  var THEME_KEY = "rw_theme";

  var FEEDS = [
    { cat: "crypto", source: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/" },
    { cat: "crypto", source: "Cointelegraph", url: "https://cointelegraph.com/rss" },
    { cat: "saham", source: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EGSPC,%5EDJI,%5EIXIC&region=US&lang=en-US" },
    { cat: "saham", source: "Investing.com", url: "https://www.investing.com/rss/news_25.rss" },
    { cat: "trading", source: "MarketWatch", url: "https://feeds.content.dowjones.io/public/rss/mw_topstories" },
    { cat: "trading", source: "CNBC", url: "https://www.cnbc.com/id/100003114/device/rss/rss.html" },
    { cat: "forex", source: "FXStreet", url: "https://www.fxstreet.com/rss/news" },
    { cat: "indonesia", source: "CNBC Indonesia", url: "https://www.cnbcindonesia.com/rss" },
    { cat: "indonesia", source: "CNBC Indonesia Market", url: "https://www.cnbcindonesia.com/market/rss" },
    { cat: "indonesia", source: "ANTARA", url: "https://www.antaranews.com/rss/ekonomi" },
    { cat: "indonesia", source: "Katadata", url: "https://katadata.co.id/rss" },
    { cat: "indonesia", source: "Tempo Bisnis", url: "https://rss.tempo.co/bisnis" }
  ];

  var RSS = "https://api.rss2json.com/v1/api.json?count=6&rss_url=";
  var cryptoIds = ["bitcoin", "ethereum", "solana", "binancecoin", "ripple"];
  var cryptoSym = { bitcoin: "BTC", ethereum: "ETH", solana: "SOL", binancecoin: "BNB", ripple: "XRP" };

  var state = { articles: [], cat: "all", query: "" };
  var els = {};

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function stripHtml(html) {
    if (!html) return "";
    var d = document.createElement("div");
    d.innerHTML = html;
    return (d.textContent || "").replace(/\s+/g, " ").trim();
  }

  function firstImage(html) {
    if (!html) return "";
    var m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    return m ? m[1] : "";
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
    return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }

  function parseDate(s) {
    if (!s) return null;
    var d = new Date(s);
    if (!isNaN(d.getTime())) return d;
    d = new Date(String(s).replace(" ", "T"));
    return isNaN(d.getTime()) ? null : d;
  }

  function fmtMoney(v, digits) {
    if (v == null || isNaN(v)) return "—";
    return Number(v).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function loadJSON(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }

  /* ---------- Lock ---------- */
  function initLock() {
    var lock = $("lock");
    var site = $("site");
    var form = $("lock-form");
    var input = $("key");
    var err = $("lock-error");
    var card = lock.querySelector(".lock-card");

    var session = loadJSON(SESSION_KEY);
    if (session && Date.now() - session.t < SESSION_MS) {
      unlock();
      return;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (input.value.trim() === ACCESS_KEY) {
        saveJSON(SESSION_KEY, { t: Date.now() });
        err.textContent = "";
        unlock();
      } else {
        err.textContent = "Kunci salah. Coba lagi ya.";
        card.classList.remove("shake");
        void card.offsetWidth;
        card.classList.add("shake");
        input.select();
      }
    });

    function unlock() {
      lock.classList.add("hide");
      site.hidden = false;
      setTimeout(function () { lock.style.display = "none"; }, 500);
      start();
    }
  }

  /* ---------- Clock ---------- */
  function startClock() {
    var el = $("clock");
    function tick() {
      el.textContent = new Date().toLocaleTimeString("id-ID", { hour12: false });
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Ticker ---------- */
  function tickerItem(sym, price, chg, digits) {
    var cls = chg == null ? "" : (chg >= 0 ? "up" : "down");
    var chgTxt = chg == null ? "" : (chg >= 0 ? "+" : "") + chg.toFixed(2) + "%";
    return '<span class="ticker-item">' +
      '<span class="sym">' + esc(sym) + "</span>" +
      '<span class="price">' + esc(fmtMoney(price, digits)) + "</span>" +
      (chgTxt ? '<span class="chg ' + cls + '">' + esc(chgTxt) + "</span>" : "") +
      "</span>";
  }

  async function loadTicker() {
    var track = $("ticker");
    var items = [];

    var cryptoReq = fetch("https://api.coingecko.com/api/v3/simple/price?ids=" +
      cryptoIds.join(",") + "&vs_currencies=usd&include_24hr_change=true")
      .then(function (r) { return r.json(); }).catch(function () { return null; });

    var fxReq = fetch("https://open.er-api.com/v6/latest/USD")
      .then(function (r) { return r.json(); }).catch(function () { return null; });

    var res = await Promise.all([cryptoReq, fxReq]);
    var cg = res[0];
    var fx = res[1];

    if (cg) {
      cryptoIds.forEach(function (id) {
        if (cg[id]) {
          var p = cg[id].usd;
          var d = p >= 1000 ? 2 : (p >= 1 ? 2 : 4);
          items.push(tickerItem(cryptoSym[id] + "/USD", p, cg[id].usd_24h_change, d));
        }
      });
    }

    if (fx && fx.rates) {
      var r = fx.rates;
      if (r.IDR) items.push(tickerItem("USD/IDR", r.IDR, null, 2));
      if (r.EUR) items.push(tickerItem("EUR/USD", 1 / r.EUR, null, 4));
      if (r.GBP) items.push(tickerItem("GBP/USD", 1 / r.GBP, null, 4));
      if (r.JPY) items.push(tickerItem("USD/JPY", r.JPY, null, 3));
      if (r.CNY) items.push(tickerItem("USD/CNY", r.CNY, null, 4));
    }

    if (!items.length) {
      track.innerHTML = '<span class="ticker-item">Harga pasar tidak tersedia saat ini.</span>';
      return;
    }
    track.innerHTML = items.join("") + items.join("");
  }

  /* ---------- News ---------- */
  async function fetchFeed(feed) {
    var url = RSS + encodeURIComponent(feed.url);
    var r = await fetch(url);
    if (!r.ok) throw new Error("HTTP " + r.status);
    var data = await r.json();
    if (!data || data.status !== "ok" || !Array.isArray(data.items)) return [];
    return data.items.map(function (it) {
      var desc = it.description || it.content || "";
      var thumb = it.thumbnail || (it.enclosure && it.enclosure.link) || firstImage(desc) || "";
      return {
        title: stripHtml(it.title || ""),
        link: it.link || "",
        desc: stripHtml(desc).slice(0, 140),
        thumb: thumb,
        date: parseDate(it.pubDate),
        source: feed.source,
        cat: feed.cat
      };
    });
  }

  function dedupe(list) {
    var seen = new Set();
    return list.filter(function (a) {
      var k = a.title.toLowerCase().replace(/\s+/g, " ").trim();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  async function loadNews(force) {
    var cached = loadJSON(CACHE_KEY);
    if (!force && cached && cached.t && Date.now() - cached.t < CACHE_MS && cached.items && cached.items.length) {
      state.articles = cached.items.map(function (a) { a.date = a.date ? new Date(a.date) : null; return a; });
      render();
      setStatus("Diperbarui " + new Date(cached.t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " • " + state.articles.length + " berita");
      return;
    }

    setStatus("Memuat berita terbaru…");
    var results = await Promise.allSettled(FEEDS.map(fetchFeed));
    var all = [];
    results.forEach(function (r) {
      if (r.status === "fulfilled") all = all.concat(r.value);
    });

    all = dedupe(all).filter(function (a) { return a.title && a.link; });
    all.sort(function (a, b) { return (b.date ? b.date.getTime() : 0) - (a.date ? a.date.getTime() : 0); });
    all = all.slice(0, MAX_ITEMS);

    if (all.length) {
      state.articles = all;
      saveJSON(CACHE_KEY, { t: Date.now(), items: all.map(function (a) {
        return { title: a.title, link: a.link, desc: a.desc, thumb: a.thumb, date: a.date ? a.date.toISOString() : null, source: a.source, cat: a.cat };
      }) });
      render();
      setStatus("Live • " + all.length + " berita dari " + FEEDS.length + " sumber global");
    } else if (state.articles.length === 0) {
      $("grid").innerHTML = "";
      $("status").textContent = "Berita tidak bisa dimuat. Periksa koneksi lalu tekan Muat ulang.";
    } else {
      setStatus("Gagal memperbarui. Menampilkan berita tersimpan.");
    }
  }

  function catLabel(c) {
    return { crypto: "Crypto", saham: "Saham", trading: "Trading", forex: "Forex", indonesia: "Indonesia" }[c] || c;
  }

  function hashId(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) >>> 0; }
    return h.toString(36);
  }

  function detailUrl(a) { return "detail.html?id=" + hashId(a.link); }

  function thumbHTML(a) {
    if (a.thumb) {
      return '<div class="thumb"><img src="' + esc(a.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.innerHTML=\'<div class=&quot;ph&quot;>' + esc(catLabel(a.cat).toUpperCase()) + '</div>\'"><span class="ph">' + esc(catLabel(a.cat).toUpperCase()) + "</span></div>";
    }
    return '<div class="thumb"><div class="ph">' + esc(catLabel(a.cat).toUpperCase()) + "</div></div>";
  }

  function renderHero(a) {
    var main = $("hero-main");
    if (!a) { main.innerHTML = ""; return; }
    main.innerHTML =
      '<div class="media">' + (a.thumb ? '<img src="' + esc(a.thumb) + '" alt="" referrerpolicy="no-referrer">' : "") + "</div>" +
      '<div class="hero-body">' +
        '<div class="hero-tags"><span class="cat ' + esc(a.cat) + '">' + esc(catLabel(a.cat)) + '</span><span class="trend-tag">Tren 2026</span></div>' +
        "<h2><a href=\"" + esc(detailUrl(a)) + '">' + esc(a.title) + "</a></h2>" +
        (a.desc ? "<p>" + esc(a.desc) + "</p>" : "") +
        '<div class="meta"><span>' + esc(a.source) + "</span><span>&bull;</span><span>" + esc(timeAgo(a.date)) + "</span></div>" +
      "</div>";
  }

  function renderTrending(list) {
    var ol = $("trending");
    if (!list.length) { ol.innerHTML = '<li>Belum ada berita.</li>'; return; }
    ol.innerHTML = list.map(function (a) {
      return "<li><a href=\"" + esc(detailUrl(a)) + '">' + esc(a.title) +
        '<span class="src">' + esc(a.source) + " &bull; " + esc(catLabel(a.cat)) + "</span></a></li>";
    }).join("");
  }

  function filtered() {
    var q = state.query.toLowerCase();
    return state.articles.filter(function (a) {
      var okCat = state.cat === "all" || a.cat === state.cat;
      var okQ = !q || a.title.toLowerCase().indexOf(q) !== -1 || a.source.toLowerCase().indexOf(q) !== -1 || a.desc.toLowerCase().indexOf(q) !== -1;
      return okCat && okQ;
    });
  }

  function renderGrid(list) {
    var grid = $("grid");
    if (!list.length) {
      grid.innerHTML = "";
      setStatus("Tidak ada berita yang cocok.");
      return;
    }
    grid.innerHTML = list.map(function (a) {
      return '<article class="news">' + thumbHTML(a) +
        '<div class="body">' +
          '<div class="top"><span class="cat ' + esc(a.cat) + '">' + esc(catLabel(a.cat)) + "</span>" +
            '<span class="src">' + esc(a.source) + "</span></div>" +
          "<h3><a href=\"" + esc(detailUrl(a)) + '">' + esc(a.title) + "</a></h3>" +
          (a.desc ? "<p>" + esc(a.desc) + "</p>" : "") +
          '<span class="time">' + esc(timeAgo(a.date)) + "</span>" +
        "</div></article>";
    }).join("");
  }

  function setStatus(msg) { $("status").textContent = msg; }

  function render() {
    var top = state.articles;
    renderHero(top[0]);
    renderTrending(top.slice(1, 6));
    renderGrid(filtered());
  }

  /* ---------- Events ---------- */
  function initEvents() {
    $("tabs").addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-cat]");
      if (!btn) return;
      Array.prototype.forEach.call(this.querySelectorAll("button"), function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      state.cat = btn.dataset.cat;
      renderGrid(filtered());
      renderStatusCount();
    });

    $("search").addEventListener("input", function () {
      state.query = this.value.trim();
      renderGrid(filtered());
      renderStatusCount();
    });

    $("refresh").addEventListener("click", function () {
      var b = this;
      b.classList.add("loading");
      b.textContent = "Memuat…";
      Promise.all([loadTicker(), loadNews(true)]).finally(function () {
        b.classList.remove("loading");
        b.textContent = "Muat ulang";
      });
    });
  }

  function renderStatusCount() {
    var n = filtered().length;
    setStatus(n + " berita ditampilkan" + (state.cat !== "all" ? " • " + catLabel(state.cat) : "") + (state.query ? ' • "' + state.query + '"' : ""));
  }

  /* ---------- Theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t === "light" ? "light" : "dark");
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    applyTheme(saved || "dark");
    var btn = $("theme");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
      var next = cur === "light" ? "dark" : "light";
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next);
    });
  }

  /* ---------- Boot ---------- */
  function start() {
    startClock();
    initEvents();
    loadTicker();
    loadNews(false);
    setInterval(loadTicker, 90000);
  }

  function init() {
    $("year").textContent = new Date().getFullYear();
    initTheme();
    initLock();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
