/* WITHMATE KOREA — platform v2 (2027-01-02)
   - header: language menu, mobile nav
   - news: renders /news.json in the page language (inline fallback stays if the fetch fails)
   - livebar: Seoul weather + KRW exchange rates (free, no-key APIs). Hidden silently on failure. */
(function () {
  'use strict';

  /* ---------- small DOM helper ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- language cookie (lets the root auto-detect respect an explicit choice) ---------- */
  function setLangCookie(code) {
    try { document.cookie = 'wm_lang=' + encodeURIComponent(code) + '; path=/; max-age=31536000; SameSite=Lax'; } catch (e) {}
  }

  /* ---------- header: language dropdown ---------- */
  var lang = document.querySelector('.lang');
  if (lang) {
    var btn = lang.querySelector('.lang-btn');
    if (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = lang.classList.toggle('open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    document.addEventListener('click', function (e) {
      if (!lang.contains(e.target)) { lang.classList.remove('open'); btn && btn.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { lang.classList.remove('open'); btn && btn.setAttribute('aria-expanded', 'false'); }
    });
    Array.prototype.forEach.call(lang.querySelectorAll('.lang-menu a[data-lang]'), function (a) {
      a.addEventListener('click', function () { setLangCookie(a.getAttribute('data-lang')); });
    });
  }

  /* ---------- header: mobile nav ---------- */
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

  /* ---------- news: /news.json ---------- */
  var list = document.getElementById('newsList');
  if (list) {
    var pageLang = list.getAttribute('data-lang') || 'en';
    var L_SOURCE = list.getAttribute('data-source') || 'Source';
    var L_MORE = list.getAttribute('data-more') || 'Official notice';
    function pick(v) {
      if (!v) return '';
      if (typeof v === 'string') return v;
      return v[pageLang] || v.en || '';
    }
    function renderNews(data) {
      if (!data || !Array.isArray(data.items) || !data.items.length) return;
      var items = data.items.slice().sort(function (a, b) {
        var p = (a.pin || 99) - (b.pin || 99);
        if (p !== 0) return p;
        return String(b.date || '').localeCompare(String(a.date || ''));
      });
      var frag = document.createDocumentFragment();
      items.forEach(function (it) {
        var li = el('li', 'news-item');
        var side = el('div', 'news-side');
        side.appendChild(el('span', 'news-date', it.date || ''));
        side.appendChild(el('span', 'news-tag', pick(it.tag)));
        var body = el('div', 'news-body');
        body.appendChild(el('h3', 'news-title', pick(it.title)));
        body.appendChild(el('p', 'news-sum', pick(it.summary)));
        var src = el('p', 'news-src');
        var s = pick(it.source);
        src.appendChild(el('span', '', (s ? L_SOURCE + ': ' + s : '')));
        if (it.url) {
          var a = el('a', '', L_MORE + ' ↗');
          a.href = it.url; a.target = '_blank'; a.rel = 'noopener';
          src.appendChild(a);
        }
        body.appendChild(src);
        li.appendChild(side);
        li.appendChild(body);
        frag.appendChild(li);
      });
      list.innerHTML = '';
      list.appendChild(frag);
      var up = document.getElementById('newsUpdated');
      if (up && data.updated) up.textContent = data.updated;
    }
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      fetch('/news.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { if (d) renderNews(d); })
        .catch(function () {});
    }
  }

  /* ---------- livebar: Seoul weather + KRW rates ---------- */
  var lb = document.getElementById('livebar');
  if (lb && (location.protocol === 'http:' || location.protocol === 'https:')) {
    var lbLang = lb.getAttribute('data-lang') || 'en';
    var W = {
      'zh-tw': { city: '首爾', clear: '晴', mclear: '大致晴朗', pcloud: '局部多雲', cloud: '陰', fog: '霧', drizzle: '毛毛雨', rain: '雨', snow: '雪', shower: '陣雨', snowshower: '陣雪', storm: '雷雨' },
      'zh-cn': { city: '首尔', clear: '晴', mclear: '大致晴朗', pcloud: '局部多云', cloud: '阴', fog: '雾', drizzle: '毛毛雨', rain: '雨', snow: '雪', shower: '阵雨', snowshower: '阵雪', storm: '雷雨' },
      'en': { city: 'Seoul', clear: 'Clear', mclear: 'Mostly clear', pcloud: 'Partly cloudy', cloud: 'Overcast', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain', snow: 'Snow', shower: 'Showers', snowshower: 'Snow showers', storm: 'Thunderstorm' },
      'ko': { city: '서울', clear: '맑음', mclear: '대체로 맑음', pcloud: '구름 조금', cloud: '흐림', fog: '안개', drizzle: '이슬비', rain: '비', snow: '눈', shower: '소나기', snowshower: '눈 소나기', storm: '뇌우' }
    }[lbLang] || null;
    if (W) {
      var wText = null, fxTwd = null, fxUsd = null;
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
      function fmtInt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
      function paint() {
        var parts = [];
        if (wText) parts.push(wText);
        if (fxTwd) parts.push(fxTwd);
        if (fxUsd) parts.push(fxUsd);
        if (!parts.length) { lb.hidden = true; return; }
        var inner = lb.querySelector('.livebar-inner');
        if (!inner) return;
        inner.innerHTML = '';
        parts.forEach(function (p, i) {
          if (i > 0) inner.appendChild(el('span', 'live-sep', '·'));
          inner.appendChild(el('span', 'live-item', p));
        });
        lb.hidden = false;
      }
      var weatherUrl = 'https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m,weather_code&timezone=Asia%2FSeoul';
      var fxUrl = 'https://open.er-api.com/v6/latest/KRW';
      var tW = fetch(weatherUrl).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var cur = d && d.current;
        if (!cur || typeof cur.temperature_2m !== 'number') return;
        var t = Math.round(cur.temperature_2m);
        wText = W.city + ' ' + (t <= 0 ? '−' : '') + Math.abs(t) + '°C ' + W[weatherKey(cur.weather_code)];
        paint();
      }).catch(function () {});
      var tF = fetch(fxUrl).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var r = d && d.rates;
        if (!r || !r.TWD || !r.USD) return;
        fxTwd = '1 TWD ≈ ' + (1 / r.TWD).toFixed(1) + ' KRW';
        fxUsd = '1 USD ≈ ' + fmtInt(1 / r.USD) + ' KRW';
        paint();
      }).catch(function () {});
      void tW; void tF;
    }
  }
})();
