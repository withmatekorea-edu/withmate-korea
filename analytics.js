/* WITHMATE private analytics v1 (2026-12-31) — cookieless, no PII, no visible badge.
   Sends one pageview + link-click events to the private Supabase table `site_events`.
   Visitor side: nothing is stored on the device except a per-tab sessionStorage random id. */
(function () {
  try {
    var h = location.hostname.replace(/^www\./i, '');
    var site = h === 'withmatekorean.com' ? 'korean' : (h === 'withmatekorea.com' ? 'korea' : '');
    if (!site) return;
    var p = location.pathname || '/';
    if (/^\/(admin|portal)(\/|$)/.test(p)) return;        // private areas: never tracked

    var API = 'https://fzgidwqczzsookivmjef.supabase.co/rest/v1/site_events';
    var KEY = 'sb_publishable_Y1pXg4hAzWoVJrpBR-5JaA_YyDlDgV0';

    var sid = '';
    try { sid = sessionStorage.getItem('_wm_s') || ''; } catch (e) {}
    if (!/^[a-f0-9]{8,32}$/.test(sid)) {
      sid = '';
      var a = new Uint8Array(8), i;
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a);
      else for (i = 0; i < 8; i++) a[i] = Math.floor(Math.random() * 256);
      for (i = 0; i < 8; i++) sid += (a[i] + 256).toString(16).slice(1);
      try { sessionStorage.setItem('_wm_s', sid); } catch (e) {}
    }

    function trim(s, n) { s = String(s == null ? '' : s).trim(); return s ? s.slice(0, n) : null; }

    var q = new URLSearchParams(location.search);
    var ref = '';
    try {
      if (document.referrer) {
        var rh = new URL(document.referrer).hostname.replace(/^www\./i, '');
        if (rh && rh !== h) ref = rh;
      }
    } catch (e) {}

    var base = {
      site: site,
      lang: trim((document.documentElement.getAttribute('lang') || '').toLowerCase(), 12),
      referrer: trim(ref, 80),
      utm_source: trim(q.get('utm_source'), 80),
      utm_medium: trim(q.get('utm_medium'), 80),
      utm_campaign: trim(q.get('utm_campaign'), 80),
      session_id: sid
    };

    function send(ev) {
      try {
        fetch(API, {
          method: 'POST', keepalive: true, mode: 'cors',
          headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
          body: JSON.stringify(ev)
        }).catch(function () {});
      } catch (e) {}
    }
    function pathOf(x) { return trim(x, 200) || '/'; }

    // pageview
    send(Object.assign({ event: 'pageview', path: pathOf(p) }, base));

    // link click classification
    function classify(a) {
      var href = a.getAttribute('href') || '';
      if (!href || /^javascript:/i.test(href)) return null;
      if (href.charAt(0) === '#') {
        if (site === 'korea' && p === '/partner/' && href === '#partner-form') return ['korea_inquiry_click', 'partner_cta'];
        return null;
      }
      var u; try { u = new URL(a.href, location.href); } catch (e) { return null; }
      var hn = u.hostname.replace(/^www\./i, ''), pn = u.pathname || '/';
      if (site === 'korean' && hn === 'withmatekorea.com') return ['korean_to_korea', pn];
      if (site === 'korea' && hn === 'withmatekorean.com') return ['korea_to_korean', pn];
      if (/(^|\.)payhip\.com$/.test(hn)) return ['payhip_click', pn];
      if (/(^|\.)paypal\.com$/.test(hn)) return ['paypal_click', pn.split('/').filter(Boolean).pop() || pn];
      if (/(^|\.)line\.me$/.test(hn) || /(^|\.)lin\.ee$/.test(hn)) return ['line_click', pn.split('/').filter(Boolean).pop() || pn];
      if (hn === 'withmatekorean.com' && /^\/book(\/|$)/.test(pn)) return ['book_click', pn];
      if (site === 'korea' && (hn === 'ig.me' || u.protocol === 'mailto:' || u.protocol === 'tel:')) {
        return ['korea_inquiry_click', u.protocol === 'mailto:' ? 'email' : (u.protocol === 'tel:' ? 'tel' : pn)];
      }
      return null;
    }

    document.addEventListener('click', function (e) {
      var t = e.target;
      var a = t && t.closest ? t.closest('a[href]') : null;
      if (!a) return;
      var c = classify(a);
      if (!c) return;
      send(Object.assign({ event: 'click', path: pathOf(p), label: c[0], detail: trim(c[1], 120) }, base));
    }, true);

    // WITHMATE KOREA request form → inquiry intent (summary prepared)
    document.addEventListener('submit', function (e) {
      var f = e.target;
      if (site === 'korea' && f && (f.id === 'requestForm' || f.id === 'partnerForm')) {
        send(Object.assign({ event: 'click', path: pathOf(p), label: 'korea_inquiry_click', detail: f.id === 'partnerForm' ? 'partner_form' : 'form' }, base));
      }
    }, true);
  } catch (e) {}
})();
