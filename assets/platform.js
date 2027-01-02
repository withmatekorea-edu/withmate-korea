/* WITHMATE KOREA — platform v3.4 (2027-01-02)
   header lang menu + mobile nav · live strip (Seoul weather + today's rate CNY/TWD/USD)
   · feed tabs + integrated search · D-day badges · KRW/TWD/CNY/USD currency & live ≈ notes
   · compare calculators · news.json renderer · email alert (Google Form) · Q&A (Google Form + qna.json)
   · /concierge/ request form (Google Form) + service-card pre-select */
(function () {
  'use strict';

  /* ---------- forms (real storage: Google Forms owned by withmate.korea@gmail.com) ---------- */
  var ALERT_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSeemPpHYFKIB81MN3bhPBZH8FfsLtYEDSnt1PPQHfC4PzlPvw/formResponse';
  var ALERT_ENTRY = { email: 'entry.1724324704', lang: 'entry.37850047' };
  var QNA_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScktMrD2saywr_K2ElShBg94ySpNyuf4RTPYgLdSKDGONSuPg/formResponse';
  var QNA_ENTRY = { nick: 'entry.1510190212', cat: 'entry.1299735374', q: 'entry.2120588656', email: 'entry.298655127', lang: 'entry.2048009641' };
  var LANG_VAL = { 'zh-tw': '繁體中文', 'zh-cn': '简体中文', 'en': 'English', 'ko': '한국어' };

  var I18N = {};
  try { I18N = JSON.parse(document.getElementById('wm-i18n').textContent); } catch (e) {}
  var pageLang = document.documentElement.getAttribute('lang') || 'en';
  var langCode = document.body.getAttribute('data-lang') || 'en';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function fmtInt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function trim(s, n) { s = String(s == null ? '' : s).trim(); return s.length > n ? s.slice(0, n) : s; }

  /* ---------- language cookie ---------- */
  function setLangCookie(code) {
    try { document.cookie = 'wm_lang=' + encodeURIComponent(code) + '; path=/; max-age=31536000; SameSite=Lax'; } catch (e) {}
  }
  var lang = document.querySelector('.lang');
  if (lang) {
    var lbtn = lang.querySelector('.lang-btn');
    if (lbtn) {
      lbtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = lang.classList.toggle('open');
        lbtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    document.addEventListener('click', function (e) {
      if (!lang.contains(e.target)) { lang.classList.remove('open'); if (lbtn) lbtn.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { lang.classList.remove('open'); if (lbtn) lbtn.setAttribute('aria-expanded', 'false'); }
    });
    Array.prototype.forEach.call(lang.querySelectorAll('.lang-menu a[data-lang]'), function (a) {
      a.addEventListener('click', function () { setLangCookie(a.getAttribute('data-lang')); });
    });
  }

  /* ---------- mobile nav ---------- */
  var menuBtn = document.getElementById('menuBtn');
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#nav a'), function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('nav-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- FX (live only, no fake fallback) ---------- */
  var FX = null;
  var cur = 'KRW';
  try { cur = localStorage.getItem('wm_cur') || 'KRW'; } catch (e) {}
  if (['KRW', 'TWD', 'CNY', 'USD'].indexOf(cur) < 0) cur = 'KRW';

  /* USD: whole dollars from $1, cents below $1 so small fares never round down to $0 */
  function fmtUsd(v) {
    if (!(v > 0)) return '0';
    if (v < 1) {
      var c = Math.round(v * 100);
      if (c < 1) c = 1;
      if (c >= 100) return '0.99';
      if (c % 10 === 0) return '0.' + (c / 10);
      return c < 10 ? '0.0' + c : '0.' + c;
    }
    return fmtInt(v);
  }
  function usdRange(lo, hi) {
    var a = fmtUsd(lo * FX.USD), b = fmtUsd(hi * FX.USD);
    return a === b ? '$' + a : '$' + a + '–' + b;
  }

  function priceText(krw) {
    if (cur === 'TWD' && FX) return 'NT$' + fmtInt(krw * FX.TWD);
    if (cur === 'CNY' && FX) return '¥' + fmtInt(krw * FX.CNY);
    if (cur === 'USD' && FX) return '$' + fmtUsd(krw * FX.USD);
    return '₩' + fmtInt(krw);
  }
  function rangeText(lo, hi) {
    if (cur === 'TWD' && FX) {
      var a = fmtInt(lo * FX.TWD), b = fmtInt(hi * FX.TWD);
      return a === b ? 'NT$' + a : 'NT$' + a + '–' + b;
    }
    if (cur === 'CNY' && FX) {
      var c = fmtInt(lo * FX.CNY), d = fmtInt(hi * FX.CNY);
      return c === d ? '¥' + c : '¥' + c + '–' + d;
    }
    if (cur === 'USD' && FX) return usdRange(lo, hi);
    return null;
  }
  function applyCurrency() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-krw]'), function (n) {
      var v = Number(n.getAttribute('data-krw'));
      if (!isNaN(v)) n.textContent = priceText(v);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-krw-min]'), function (n) {
      var lo = Number(n.getAttribute('data-krw-min'));
      var hi = Number(n.getAttribute('data-krw-max'));
      if (isNaN(lo) || isNaN(hi)) return;
      var t = rangeText(lo, hi);
      if (t) n.textContent = t;
      else n.textContent = n.getAttribute('data-krw-raw') || ('₩' + fmtInt(lo) + '–' + fmtInt(hi));
    });
    Array.prototype.forEach.call(document.querySelectorAll('.cur-toggle [data-cur]'), function (b) {
      var on = b.getAttribute('data-cur') === cur;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    paintFxNotes();
    Array.prototype.forEach.call(document.querySelectorAll('.calc'), updateCalc);
  }
  function paintFxNotes() {
    var show = !!(FX && cur === 'KRW');
    Array.prototype.forEach.call(document.querySelectorAll('[data-fxnote]'), function (n) {
      var v = Number(n.getAttribute('data-fxnote'));
      if (!show || isNaN(v)) { n.textContent = ''; n.hidden = true; return; }
      n.hidden = false;
      n.textContent = '≈ NT$' + fmtInt(v * FX.TWD) + ' · ≈ ¥' + fmtInt(v * FX.CNY) + ' · ≈ $' + fmtUsd(v * FX.USD);
    });
  }
  var fxPromise = null;
  var fxAsOf = '';
  function kstStamp(d) {
    /* yyyy-mm-dd hh:mm in KST regardless of the visitor's timezone */
    var t = new Date(d.getTime() + (9 * 60 + d.getTimezoneOffset()) * 60000);
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return t.getFullYear() + '-' + p2(t.getMonth() + 1) + '-' + p2(t.getDate()) + ' ' + p2(t.getHours()) + ':' + p2(t.getMinutes());
  }
  function loadFx() {
    if (fxPromise) return fxPromise;
    fxPromise = fetch('https://open.er-api.com/v6/latest/KRW').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var r = d && d.rates;
      if (r && r.TWD && r.CNY && r.USD) {
        FX = { TWD: r.TWD, CNY: r.CNY, USD: r.USD };
        fxAsOf = kstStamp(new Date());
        document.documentElement.setAttribute('data-fx', '1');
        return FX;
      }
      throw new Error('fx');
    }).catch(function () {
      FX = null;
      document.documentElement.setAttribute('data-fx', '0');
      return null;
    });
    return fxPromise;
  }

  Array.prototype.forEach.call(document.querySelectorAll('.cur-toggle [data-cur]'), function (b) {
    b.addEventListener('click', function () {
      cur = b.getAttribute('data-cur');
      try { localStorage.setItem('wm_cur', cur); } catch (e) {}
      applyCurrency();
    });
  });

  /* ---------- live strip: Seoul weather + today's rate (CNY · TWD · USD) ---------- */
  var lb = document.getElementById('livebar');
  if (lb && (location.protocol === 'http:' || location.protocol === 'https:')) {
    var lbLang = lb.getAttribute('data-lang') || 'en';
    var fxLabel = lb.getAttribute('data-fx-label') || "Today's Rate";
    var W = {
      'zh-tw': { city: '首爾', clear: '晴', mclear: '大致晴朗', pcloud: '局部多雲', cloud: '陰', fog: '霧', drizzle: '毛毛雨', rain: '雨', snow: '雪', shower: '陣雨', snowshower: '陣雪', storm: '雷雨' },
      'zh-cn': { city: '首尔', clear: '晴', mclear: '大致晴朗', pcloud: '局部多云', cloud: '阴', fog: '雾', drizzle: '毛毛雨', rain: '雨', snow: '雪', shower: '阵雨', snowshower: '阵雪', storm: '雷雨' },
      'en': { city: 'Seoul', clear: 'Clear', mclear: 'Mostly clear', pcloud: 'Partly cloudy', cloud: 'Overcast', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain', snow: 'Snow', shower: 'Showers', snowshower: 'Snow showers', storm: 'Thunderstorm' },
      'ko': { city: '서울', clear: '맑음', mclear: '대체로 맑음', pcloud: '구름 조금', cloud: '흐림', fog: '안개', drizzle: '이슬비', rain: '비', snow: '눈', shower: '소나기', snowshower: '눈 소나기', storm: '뇌우' }
    }[lbLang] || null;
    if (W) {
      var wText = null, fxParts = null;
      function weatherKey(c) {
        c = Number(c);
        if (c === 0) return 'clear';
        if (c === 1) return 'mclear';
        if (c === 2) return 'pcloud';
        if (c === 3) return 'cloud';
        if (c === 45 || c === 48) return 'fog';
        if (c >= 51 && c <= 57) return 'drizzle';
        if (c >= 61 && c <= 67) return 'rain';
        if (c >= 71 && c <= 77) return 'snow';
        if (c >= 80 && c <= 82) return 'shower';
        if (c === 85 || c === 86) return 'snowshower';
        if (c >= 95) return 'storm';
        return 'cloud';
      }
      function rateText(code, v) {
        var num = v >= 100 ? fmtInt(v) : (Math.round(v * 10) / 10).toFixed(1);
        return '1 ' + code + ' ≈ ' + num + ' KRW';
      }
      function paintLive() {
        if (!wText && !fxParts) { lb.hidden = true; return; }
        var inner = lb.querySelector('.livebar-inner');
        if (!inner) return;
        inner.innerHTML = '';
        if (wText) inner.appendChild(el('span', 'live-group live-wx', wText));
        if (wText && fxParts) inner.appendChild(el('span', 'livebar-sep', '|'));
        if (fxParts) {
          var g = el('span', 'live-group live-fx');
          g.appendChild(el('span', 'live-fx-label', fxLabel));
          fxParts.forEach(function (p, i) {
            if (i > 0) g.appendChild(el('span', 'live-sep', '·'));
            g.appendChild(el('span', 'live-fx-item', p));
          });
          g.appendChild(el('span', 'live-fx-asof', (I18N.fxAsOf || 'Rate as of') + ' ' + fxAsOf));
          inner.appendChild(g);
        }
        lb.hidden = false;
      }
      var weatherUrl = 'https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m,weather_code&timezone=Asia%2FSeoul';
      fetch(weatherUrl).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var c = d && d.current;
        if (!c || typeof c.temperature_2m !== 'number') return;
        var t = Math.round(c.temperature_2m);
        wText = W.city + ' ' + (t < 0 ? '−' : '') + Math.abs(t) + '°C ' + (W[weatherKey(c.weather_code)] || '');
        paintLive();
      }).catch(function () {});
      loadFx().then(function (fx) {
        if (!fx) return;
        fxParts = [
          rateText('CNY', 1 / fx.CNY),
          rateText('TWD', 1 / fx.TWD),
          rateText('USD', 1 / fx.USD)
        ];
        paintLive();
        applyCurrency();
      });
    }
  } else if (lb) {
    /* local file preview: no network */
    document.documentElement.setAttribute('data-fx', '0');
  }

  /* ---------- calculators (compare page) ---------- */
  function updateCalc(c) {
    var sel = c.querySelector('[data-base]');
    if (!sel) return;
    var opt = sel.options[sel.selectedIndex];
    if (!opt) return;
    var lo = Number(opt.getAttribute('data-min')) || 0;
    var hi = Number(opt.getAttribute('data-max')) || 0;
    Array.prototype.forEach.call(c.querySelectorAll('input[type="checkbox"][data-add-min]'), function (cb) {
      if (cb.checked) {
        lo += Number(cb.getAttribute('data-add-min')) || 0;
        hi += Number(cb.getAttribute('data-add-max')) || 0;
      }
    });
    if (hi < lo) { var t = lo; lo = hi; hi = t; }
    var outEl = c.querySelector('.calc-out');
    var fxEl = c.querySelector('.calc-fx');
    function money(a, b, code) {
      if (code === 'USD') return FX ? usdRange(a, b) : null;
      var p = code === 'TWD' ? 'NT$' : (code === 'CNY' ? '¥' : '₩');
      var rate = code === 'KRW' ? 1 : (FX ? FX[code] : null);
      if (!rate) return null;
      var s1 = fmtInt(a * rate), s2 = fmtInt(b * rate);
      return s1 === s2 ? p + s1 : p + s1 + ' – ' + p + s2;
    }
    if (outEl) {
      var code = (FX && (cur === 'TWD' || cur === 'CNY' || cur === 'USD')) ? cur : 'KRW';
      outEl.textContent = money(lo, hi, code) || money(lo, hi, 'KRW');
    }
    if (fxEl) {
      if (FX && cur === 'KRW') {
        fxEl.hidden = false;
        fxEl.textContent = '≈ ' + money(lo, hi, 'TWD') + ' · ≈ ' + money(lo, hi, 'CNY') + ' · ≈ ' + money(lo, hi, 'USD');
      } else if (FX) {
        fxEl.hidden = false;
        fxEl.textContent = '≈ ' + money(lo, hi, 'KRW');
      } else {
        fxEl.hidden = true;
        fxEl.textContent = '';
      }
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('.calc'), function (c) {
    c.addEventListener('change', function () { updateCalc(c); });
  });

  /* ---------- D-day badges ---------- */
  function updateDdl() {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    Array.prototype.forEach.call(document.querySelectorAll('.ddl[data-end]'), function (n) {
      var p = String(n.getAttribute('data-end')).split('-');
      if (p.length !== 3) return;
      var end = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
      var days = Math.round((end - today) / 86400000);
      if (days > 0) {
        n.textContent = '~' + n.getAttribute('data-end') + ' · ' + (I18N.dday || 'D-{n}').replace('{n}', days);
        n.classList.remove('is-over');
      } else if (days === 0) {
        n.textContent = '~' + n.getAttribute('data-end') + ' · D-DAY';
        n.classList.remove('is-over');
      } else {
        n.textContent = '~' + n.getAttribute('data-end') + ' · ' + (I18N.ended || 'Ended');
        n.classList.add('is-over');
      }
    });
  }

  /* ---------- feed: tabs + search + Q&A category filter ---------- */
  var grid = document.getElementById('feedGrid');
  var searchInput = document.getElementById('siteSearch');
  var searchForm = document.getElementById('searchForm');
  var searchInfo = document.getElementById('searchInfo');
  var feedTabs = Array.prototype.slice.call(document.querySelectorAll('#feedTabs .tab'));
  var qnaTabs = Array.prototype.slice.call(document.querySelectorAll('#qnaTabs .tab'));
  var state = { tab: 'all', q: '', qcat: 'all' };

  function applyFeed() {
    var q = state.q;
    var shown = 0;
    if (grid) {
      Array.prototype.forEach.call(grid.querySelectorAll('.fcard'), function (c) {
        var cat = c.getAttribute('data-cat');
        var okTab = q ? true : (state.tab === 'all' || cat === state.tab);
        var okQ = !q || (c.getAttribute('data-search') || '').indexOf(q) >= 0;
        var show = okTab && okQ;
        c.hidden = !show;
        if (show) shown++;
      });
    }
    /* Q&A: official FAQ + published questions share category filter + search */
    var faqShown = 0;
    Array.prototype.forEach.call(document.querySelectorAll('.faq-item, .qna-item'), function (f) {
      var okCat = state.qcat === 'all' || f.getAttribute('data-qcat') === state.qcat;
      var okQ = !q || (f.getAttribute('data-search') || '').indexOf(q) >= 0;
      var show = okCat && okQ;
      f.hidden = !show;
      if (show && f.classList.contains('faq-item')) faqShown++;
    });
    var faqNote = document.getElementById('faqCatNote');
    if (faqNote) faqNote.hidden = (faqShown > 0) || (state.qcat === 'all' && !q);
    var qnaEmpty = document.getElementById('qnaEmpty');
    if (qnaEmpty) {
      var list = document.getElementById('qnaList');
      var hasItems = !!(list && list.querySelector('.qna-item:not([hidden])'));
      qnaEmpty.hidden = hasItems;
      if (!hasItems) {
        var t = qnaEmpty.querySelector('[data-empty-text]');
        if (t) {
          if (state.qcat !== 'all') t.textContent = I18N.qnaEmptyCat || t.textContent;
          else t.textContent = I18N.qnaEmpty || t.textContent;
        }
      }
    }
    if (searchInfo) {
      if (q && grid) {
        var tpl = shown > 0 ? (I18N.searchCount || '{n} results') : (I18N.noResult || 'No results');
        searchInfo.textContent = tpl.replace('{n}', shown).replace('{q}', state.q);
        searchInfo.hidden = false;
      } else {
        searchInfo.textContent = '';
        searchInfo.hidden = true;
      }
    }
  }
  function setTab(t) {
    state.tab = t;
    feedTabs.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === t ? 'true' : 'false'); });
    applyFeed();
  }
  feedTabs.forEach(function (b) {
    b.addEventListener('click', function () {
      if (searchInput && searchInput.value.trim()) { searchInput.value = ''; state.q = ''; }
      setTab(b.getAttribute('data-tab'));
    });
  });
  qnaTabs.forEach(function (b) {
    b.addEventListener('click', function () {
      state.qcat = b.getAttribute('data-qcat') || 'all';
      qnaTabs.forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-qcat') === state.qcat ? 'true' : 'false'); });
      applyFeed();
    });
  });
  function onSearchInput() {
    if (!searchInput) return;
    state.q = searchInput.value.trim().toLowerCase();
    if (state.q) {
      feedTabs.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === 'all' ? 'true' : 'false'); });
    }
    applyFeed();
  }
  if (searchInput) {
    var sTimer = null;
    searchInput.addEventListener('input', function () {
      clearTimeout(sTimer);
      sTimer = setTimeout(onSearchInput, 120);
    });
  }
  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      onSearchInput();
      var feed = document.getElementById('feed');
      if (feed) try { feed.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { feed.scrollIntoView(); }
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-jump]'), function (a) {
    a.addEventListener('click', function (e) {
      var j = a.getAttribute('data-jump');
      if (!grid) return; /* compare page: just follow the link */
      e.preventDefault();
      var feed = document.getElementById('feed');
      if (j === 'qna') {
        var qs = document.getElementById('qna');
        if (qs) try { qs.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err2) { qs.scrollIntoView(); }
        return;
      }
      if (j === 'search') {
        var kw = a.getAttribute('data-q') || '';
        if (searchInput) { searchInput.value = kw; state.q = kw.toLowerCase(); }
        state.tab = 'all';
        feedTabs.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === 'all' ? 'true' : 'false'); });
      } else {
        if (searchInput) { searchInput.value = ''; state.q = ''; }
        state.tab = j;
        feedTabs.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === j ? 'true' : 'false'); });
      }
      applyFeed();
      if (feed) try { feed.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err3) { feed.scrollIntoView(); }
    });
  });

  /* ---------- news.json → feed cards (keeps server-rendered fallback) ---------- */
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* wrap ₩ amounts (single or a full range) in convertible spans, same markup the builder writes */
  var KRW_AMT_RE = /₩([0-9][0-9,]*)(?:(\s*[–~]\s*)(₩?)([0-9][0-9,]*))?/g;
  function krwifyHtml(escaped) {
    return String(escaped).replace(KRW_AMT_RE, function (m, a, sep, won2, b) {
      var lo = Number(a.replace(/,/g, ''));
      if (sep != null) {
        var hi = Number(b.replace(/,/g, ''));
        if (hi >= lo) {
          var inner = '₩' + a + sep + (won2 || '') + b;
          return '<span class="krw krw-rng" data-krw-min="' + lo + '" data-krw-max="' + hi + '" data-krw-raw="' + inner + '">' + inner + '</span>';
        }
        return '<span class="krw" data-krw="' + lo + '">₩' + a + '</span>' + sep + (won2 || '') + b;
      }
      return '<span class="krw" data-krw="' + lo + '">₩' + a + '</span>';
    });
  }
  function shortTs(ts) {
    var m = String(ts || '').match(/^\d{4}-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    return m ? (m[1] + '-' + m[2] + ' ' + m[3] + ':' + m[4]) : String(ts || '');
  }
  function pick(v, lg) {
    if (!v) return '';
    if (typeof v === 'string') return v;
    return v[lg] || v.en || '';
  }
  function newsCardHtml(it) {
    var lg = langCode === 'zh-tw' ? 'zh-tw' : (langCode === 'zh-cn' ? 'zh-cn' : (langCode === 'ko' ? 'ko' : 'en'));
    var title = pick(it.title, lg), concl = pick(it.conclusion, lg), tag = pick(it.tag, lg), src = pick(it.source, lg);
    var sums = it.bullets ? (it.bullets[lg] || it.bullets.en || []) : [];
    var search = (title + ' ' + concl + ' ' + sums.join(' ') + ' ' + tag + ' ' + (it.keywords || '')).toLowerCase();
    var h = '';
    h += '<article class="fcard" data-cat="news" data-news="1" data-news-id="' + escHtml(it.id) + '" data-search="' + escHtml(search) + '">';
    h += '<div class="fcard-top"><span class="badge badge-news">' + escHtml(tag) + '</span><span class="fdate">' + escHtml(it.date || '') + '</span>';
    if (it.endDate) h += '<span class="ddl" data-end="' + escHtml(it.endDate) + '">~' + escHtml(it.endDate) + '</span>';
    if (it.updatedAt) h += '<span class="fupd">' + escHtml((I18N.updLabel || 'Updated') + ' ' + shortTs(it.updatedAt)) + '</span>';
    h += '</div>';
    h += '<h3 class="fcard-title">' + krwifyHtml(escHtml(title)) + '</h3>';
    h += '<p class="concl">' + krwifyHtml(escHtml(concl)) + '</p>';
    if (sums.length) {
      h += '<ul class="fbullets">';
      sums.forEach(function (b) { h += '<li>' + krwifyHtml(escHtml(b)) + '</li>'; });
      h += '</ul>';
    }
    h += '<details class="fdetails"><summary>' + escHtml(I18N.details || 'Details') + '</summary>';
    h += '<p>' + krwifyHtml(escHtml(pick(it.summary, lg))) + '</p>';
    h += '<p class="fsrc"><span>' + krwifyHtml(escHtml((I18N.source || 'Source') + ': ' + src)) + '</span>';
    if (it.url) h += '<a href="' + escHtml(it.url) + '" target="_blank" rel="noopener">' + escHtml(I18N.more || 'Official notice') + ' ↗</a>';
    h += '<span class="fmeta-dates">' + escHtml((I18N.srcDate || 'Original notice') + ' ' + (it.sourceDate || it.date || '') + ' · ' + (I18N.checked || 'Page checked') + ' ' + (I18N.updated || '2027-01-02')) + '</span>';
    h += '</p></details></article>';
    return h;
  }
  function renderNews(data) {
    if (!grid || !data || !Array.isArray(data.items) || !data.items.length) return;
    var items = data.items.slice().sort(function (a, b) {
      /* newest verification time first; pin only breaks ties */
      var ta = String(a.updatedAt || a.date || ''), tb = String(b.updatedAt || b.date || '');
      var t = tb.localeCompare(ta);
      if (t !== 0) return t;
      return (a.pin || 99) - (b.pin || 99);
    });
    var firstNews = grid.querySelector('[data-news="1"]');
    var anchor = firstNews ? firstNews.parentNode : null;
    var beforeNode = firstNews || null;
    /* remove old news nodes, then insert rendered ones before the first shop card (or at end) */
    Array.prototype.forEach.call(grid.querySelectorAll('[data-news="1"]'), function (n) { n.parentNode.removeChild(n); });
    var shopNode = grid.querySelector('[data-cat="shop"]');
    var tmp = document.createElement('div');
    tmp.innerHTML = items.map(newsCardHtml).join('');
    while (tmp.firstChild) {
      grid.insertBefore(tmp.firstChild, shopNode || null);
    }
    void anchor; void beforeNode;
    updateDdl();
    applyFeed();
    applyCurrency();
  }

  function restoreCurated(groups) {
    /* news.json renderer keeps the curated order: compare cards → news → shop → trend */
    if (!grid) return;
    var order = ['compare', 'news', 'shop', 'trend'];
    order.forEach(function (cat) {
      Array.prototype.forEach.call(grid.querySelectorAll('[data-cat="' + cat + '"]'), function (n) { grid.appendChild(n); });
    });
  }

  if (grid && (location.protocol === 'http:' || location.protocol === 'https:')) {
    fetch('/news.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.items) && d.items.length) {
          renderNews(d);
          restoreCurated();
          var up = document.getElementById('feedUpdated');
          if (up && d.updated) up.textContent = d.updated;
        }
      }).catch(function () {});
  }

  /* ---------- Q&A published list (qna.json; empty = honest empty state) ---------- */
  function qnaItemHtml(it) {
    var lg = langCode === 'zh-tw' ? 'zh-tw' : (langCode === 'zh-cn' ? 'zh-cn' : (langCode === 'ko' ? 'ko' : 'en'));
    var q = pick(it.question, lg), a = pick(it.answer, lg), nick = it.nickname || 'Guest';
    var catLabel = (I18N.cats && I18N.cats[it.category]) || it.category || '';
    var h = '<article class="qna-item" data-qcat="' + escHtml(it.category || 'living') + '" data-search="' + escHtml((q + ' ' + a + ' ' + nick + ' ' + catLabel).toLowerCase()) + '">';
    h += '<div class="fcard-top"><span class="badge badge-news">' + escHtml(catLabel) + '</span><span class="fdate">' + escHtml(it.date || '') + '</span></div>';
    h += '<p class="q">' + krwifyHtml(escHtml(q)) + '</p><p class="fdate">— ' + escHtml(nick) + '</p>';
    if (a) h += '<p class="a">' + krwifyHtml(escHtml(a)) + '</p>';
    h += '</article>';
    return h;
  }
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    fetch('/qna.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var list = document.getElementById('qnaList');
        if (!list || !d || !Array.isArray(d.items) || !d.items.length) return;
        list.innerHTML = d.items.map(qnaItemHtml).join('');
        var qe = document.getElementById('qnaEmpty');
        if (qe) qe.hidden = true;
        applyFeed();
        applyCurrency();
      }).catch(function () {});
  }

  /* ---------- Google Forms POST (real storage) ---------- */
  function postForm(url, data) {
    var body = new URLSearchParams();
    Object.keys(data).forEach(function (k) {
      if (data[k] != null && String(data[k]).trim() !== '') body.append(k, String(data[k]).trim());
    });
    return fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: body
    });
  }

  /* ---------- Email alert signup ---------- */
  var alertForm = document.getElementById('alertForm');
  if (alertForm) {
    var alertInput = document.getElementById('alertEmail');
    var alertMsg = document.getElementById('alertMsg');
    var alertBtn = alertForm.querySelector('button[type="submit"]');
    alertForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = (alertInput.value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
        alertMsg.className = 'sub-msg is-err';
        alertMsg.textContent = I18N.alertEmailErr || 'Please enter a valid email.';
        alertInput.focus();
        return;
      }
      alertMsg.className = 'sub-msg';
      alertMsg.textContent = I18N.sending || 'Sending…';
      if (alertBtn) alertBtn.disabled = true;
      var payload = {};
      payload[ALERT_ENTRY.email] = v;
      payload[ALERT_ENTRY.lang] = LANG_VAL[langCode] || 'English';
      postForm(ALERT_URL, payload).then(function () {
        alertMsg.className = 'sub-msg';
        alertMsg.textContent = I18N.alertOk || 'Subscribed.';
        alertForm.reset();
      }).catch(function () {
        alertMsg.className = 'sub-msg is-err';
        alertMsg.textContent = I18N.alertErr || 'Could not send. Please try again.';
      }).then(function () {
        if (alertBtn) alertBtn.disabled = false;
      });
    });
  }

  /* ---------- Q&A ask form ---------- */
  var askForm = document.getElementById('askForm');
  if (askForm) {
    var askMsg = document.getElementById('askMsg');
    var askBtn = askForm.querySelector('button[type="submit"]');
    function setErr(id, msg) {
      var p = document.getElementById('err-' + id);
      var wrap = askForm.querySelector('[data-field="' + id + '"]');
      if (p) p.textContent = msg || '';
      if (wrap) wrap.classList.toggle('is-invalid', !!msg);
      return !msg;
    }
    askForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var nick = askForm.elements.nickname.value.trim();
      var cat = askForm.elements.category.value;
      var q = askForm.elements.question.value.trim();
      var email = askForm.elements.email.value.trim();
      var ok = true;
      ok = setErr('nickname', nick.length < 2 ? (I18N.askErrNick || 'Please enter a nickname (2+).') : '') && ok;
      ok = setErr('category', !cat ? (I18N.askErrCat || 'Please choose a category.') : '') && ok;
      ok = setErr('question', q.length < 10 ? (I18N.askErrQ || 'Please write at least 10 characters.') : (q.length > 1000 ? (I18N.askErrQ || 'Please shorten.') : '')) && ok;
      ok = setErr('email', email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? (I18N.alertEmailErr || 'Please check the email.') : '') && ok;
      if (!ok) {
        askMsg.className = 'ask-msg is-err';
        askMsg.textContent = I18N.askErrForm || 'Please check the highlighted fields.';
        return;
      }
      askMsg.className = 'ask-msg';
      askMsg.textContent = I18N.sending || 'Sending…';
      if (askBtn) askBtn.disabled = true;
      var payload = {};
      payload[QNA_ENTRY.nick] = nick;
      payload[QNA_ENTRY.cat] = cat;
      payload[QNA_ENTRY.q] = q;
      if (email) payload[QNA_ENTRY.email] = email;
      payload[QNA_ENTRY.lang] = LANG_VAL[langCode] || 'English';
      postForm(QNA_URL, payload).then(function () {
        askMsg.className = 'ask-msg';
        askMsg.textContent = I18N.qnaOk || 'Received.';
        askForm.reset();
      }).catch(function () {
        askMsg.className = 'ask-msg is-err';
        askMsg.textContent = I18N.qnaErr || 'Could not send. Please try again.';
      }).then(function () {
        if (askBtn) askBtn.disabled = false;
      });
    });
  }

  /* ---------- v3.4: Local Help (/concierge/) request form — Google Form backend ---------- */
  var CNC_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfBT4LJQlxeB7wmO4k6MF_IHqrv38rrTfkVIm_aB2OXAIuODQ/formResponse';
  var CNC_ENTRY = { service: 'entry.52852324', date: 'entry.1822143', message: 'entry.1888474732', email: 'entry.224972671', messenger: 'entry.57991531' };
  var cncForm = document.getElementById('cncForm');
  if (cncForm) {
    var cncMsg = document.getElementById('cncMsg');
    var cncBtn = cncForm.querySelector('button[type="submit"]');
    function cncErr(id, msg) {
      var p = document.getElementById('cnc-err-' + id);
      var wrap = cncForm.querySelector('[data-field="' + id + '"]');
      if (p) p.textContent = msg || '';
      if (wrap) wrap.classList.toggle('is-invalid', !!msg);
      return !msg;
    }
    cncForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var svc = cncForm.elements.service ? cncForm.elements.service.value : '';
      var date = cncForm.elements.date ? cncForm.elements.date.value.trim() : '';
      var message = cncForm.elements.message.value.trim();
      var email = cncForm.elements.email.value.trim();
      var messenger = cncForm.elements.messenger ? cncForm.elements.messenger.value.trim() : '';
      var ok = true;
      ok = cncErr('message', message.length < 5 ? (I18N.cncErrMsg || 'Please describe your request (5+ characters).') : (message.length > 1000 ? (I18N.cncErrMsg || 'Please shorten.') : '')) && ok;
      ok = cncErr('email', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? (I18N.cncErrEmail || 'Please check the email address.') : '') && ok;
      if (!ok) {
        cncMsg.className = 'cnc-form-msg is-err';
        cncMsg.textContent = I18N.cncErrForm || 'Please check the highlighted fields.';
        return;
      }
      cncMsg.className = 'cnc-form-msg';
      cncMsg.textContent = I18N.sending || 'Sending…';
      if (cncBtn) cncBtn.disabled = true;
      var payload = {};
      if (svc) payload[CNC_ENTRY.service] = svc;
      if (date) payload[CNC_ENTRY.date] = date;
      payload[CNC_ENTRY.message] = message;
      payload[CNC_ENTRY.email] = email;
      if (messenger) payload[CNC_ENTRY.messenger] = messenger;
      postForm(CNC_URL, payload).then(function () {
        cncMsg.className = 'cnc-form-msg';
        cncMsg.textContent = I18N.cncOk || 'Received. We will reply to your email within 24 hours (business hours).';
        cncForm.reset();
        Array.prototype.forEach.call(document.querySelectorAll('[data-svc-pick].is-picked'), function (x) { x.classList.remove('is-picked'); });
      }).catch(function () {
        cncMsg.className = 'cnc-form-msg is-err';
        cncMsg.textContent = I18N.cncErr || 'Could not send. Please try again.';
      }).then(function () {
        if (cncBtn) cncBtn.disabled = false;
      });
    });
    /* service card button → pre-select the option, scroll to the form and focus the message box */
    Array.prototype.forEach.call(document.querySelectorAll('[data-svc-pick]'), function (b) {
      b.addEventListener('click', function (e) {
        var sel = cncForm.elements.service;
        if (!sel) return;
        e.preventDefault();
        sel.value = b.getAttribute('data-svc-pick');
        Array.prototype.forEach.call(document.querySelectorAll('[data-svc-pick].is-picked'), function (x) { x.classList.remove('is-picked'); });
        b.classList.add('is-picked');
        var wrapEl = document.getElementById('request');
        if (wrapEl && wrapEl.scrollIntoView) wrapEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        try { history.replaceState(null, '', '#request'); } catch (err) {}
        setTimeout(function () { var t = cncForm.elements.message; if (t) t.focus({ preventScroll: true }); }, 600);
      });
    });
  }

  /* ---------- init ---------- */
  updateDdl();
  applyFeed();
  loadFx().then(function () {
    applyCurrency();
    Array.prototype.forEach.call(document.querySelectorAll('.calc'), updateCalc);
  });
})();
