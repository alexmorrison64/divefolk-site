// DiveFolk menu: dropdowns, the phone menu button, and instant results in the header search box.
(function () {
  var head = document.querySelector('.site-head'); if (!head) return;
  var btns = head.querySelectorAll('.dd-btn'), menu = head.querySelector('.menubtn'), nav = document.getElementById('mainnav');
  function closeAll(except) { btns.forEach(function (b) { if (b !== except) b.setAttribute('aria-expanded', 'false'); }); }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') === 'true';
      closeAll(b); closeLang(); b.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
  });
  if (menu) menu.addEventListener('click', function () {
    var open = menu.getAttribute('aria-expanded') === 'true';
    menu.setAttribute('aria-expanded', open ? 'false' : 'true'); nav.classList.toggle('open', !open);
    if (!open) { var cur = head.querySelector('.dd.on .dd-btn'); if (cur) cur.setAttribute('aria-expanded', 'true'); }
  });
  document.addEventListener('click', function (e) { if (!head.contains(e.target)) { if (!nav.classList.contains('open')) closeAll(); hideList(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); hideList(); } });

  // Language menu. Every choice is a plain link to this page in Google Translate.
  var TR = /\.translate\.goog$/.test(location.hostname), lang = head.querySelector('.lang'), lbtn = lang && lang.querySelector('.lang-btn');
  function closeLang(refocus) {
    if (!lbtn || lbtn.getAttribute('aria-expanded') !== 'true') return;
    lbtn.setAttribute('aria-expanded', 'false'); if (refocus) lbtn.focus();
  }
  if (lbtn) {
    lbtn.addEventListener('click', function () {
      var open = lbtn.getAttribute('aria-expanded') === 'true';
      closeAll(); hideList(); lbtn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
    document.addEventListener('click', function (e) { if (!lang.contains(e.target)) closeLang(); });
    lang.addEventListener('focusout', function (e) { if (e.relatedTarget && !lang.contains(e.relatedTarget)) closeLang(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLang(lang.contains(document.activeElement)); });
  }
  if (TR) {
    // Already translated: Google's own bar has the language picker. Links that DiveFolk's scripts add after
    // the page loads would drop back to English, so send those to the translated page too.
    if (lang) lang.hidden = true;
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      var u; try { u = new URL(a.href); } catch (err) { return; }
      if (u.hostname !== 'divefolk.com' || !/(\/|\.html)$/.test(u.pathname) || a.getAttribute('href').charAt(0) === '#') return;
      u.hostname = location.hostname;
      new URLSearchParams(location.search).forEach(function (v, k) { if (/^_x_tr_(sl|tl|hl)$/.test(k)) u.searchParams.set(k, v); });
      a.href = u.href;
    }, true);
  } else if (lang) offerLanguage();

  // If the browser's preferred language is one in the menu, offer it once, in that language. Never switches by itself.
  function offerLanguage() {
    var SAY = {
      pt: ['Prefere ler em português?', 'Abrir em português', 'Tradução automática do Google', 'Agora não'],
      es: ['¿Prefieres leer en español?', 'Abrir en español', 'Traducción automática de Google', 'Ahora no'],
      fr: ['Vous préférez lire en français ?', 'Ouvrir en français', 'Traduction automatique de Google', 'Pas maintenant'],
      de: ['Lieber auf Deutsch lesen?', 'Auf Deutsch öffnen', 'Automatische Übersetzung von Google', 'Jetzt nicht']
    };
    var KEY = 'dfLangOffer', code = null, full = '';
    try { if (localStorage.getItem(KEY) === 'no') return; } catch (e) {}
    (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']).some(function (l) {
      var c = String(l).toLowerCase().split('-')[0];
      if (c === 'en') return true;                    // they read English before any language we offer
      if (SAY[c]) { code = c; full = l; return true; }
      return false;
    });
    var link = code && lang.querySelector('a[hreflang="' + code + '"]');
    if (!link) return;
    var t = SAY[code], bar = document.createElement('aside');
    bar.className = 'langoffer notranslate'; bar.lang = code; bar.setAttribute('translate', 'no'); bar.setAttribute('aria-label', t[0]);
    bar.innerHTML = '<div class="wrap"><p><b></b> <small></small></p><a class="btn"></a><button type="button" class="btn ghost"></button></div>';
    bar.querySelector('b').textContent = t[0]; bar.querySelector('small').textContent = t[2];
    var go = bar.querySelector('a'), no = bar.querySelector('button');
    go.textContent = t[1]; go.rel = 'nofollow'; no.textContent = t[3];
    // Portugal's Portuguese is its own choice at Google; plain "pt" is Brazil's
    go.href = /^pt-pt$/i.test(full) ? link.href.replace('&tl=pt&hl=pt&', '&tl=pt-PT&hl=pt-PT&') : link.href;
    no.addEventListener('click', function () { bar.remove(); try { localStorage.setItem(KEY, 'no'); } catch (e) {} });
    head.parentNode.insertBefore(bar, head);
  }

  // header search: same scoring as search.html, top 6 pages
  var q = document.getElementById('hs-q'), list = document.getElementById('hs-list'), index = null, sel = -1;
  if (!q) return;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // Words match from their start, so "old" finds "older" but not "cold"
  var norm = function (s) { return ' ' + String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' '; };
  var has = function (s, w) { return s.indexOf(' ' + w) >= 0; };
  var loading = null;
  function load() {
    if (!loading) loading = fetch('search-index.json').then(function (r) { return r.json(); }).then(function (d) {
      d.forEach(function (e) { e._t = norm(e.t); e._x = norm(e.x); e._p = norm(e.p); e._k = norm(e.k || ''); }); index = d; return d;
    }).catch(function () { loading = null; return null; });
    return loading;
  }
  q.form.addEventListener('submit', function (e) { if (!q.value.trim()) { e.preventDefault(); q.value = ''; q.focus(); } });
  function hideList() { if (list) { list.hidden = true; sel = -1; } }
  async function run() {
    var term = q.value.trim();
    if (term.length < 2) return hideList();
    if (!index && !(await load())) return hideList();
    if (q.value.trim() !== term) return;
    var words = norm(term).trim().split(' ').filter(function (w) { return w.length > 1; });
    if (!words.length) return hideList();
    var best = {};
    index.forEach(function (e) {
      var t = e._t, x = e._x, p = e._p, k = e._k, score = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], inT = has(t, w), inX = has(x, w), inP = has(p, w), inK = has(k, w);
        if (!inT && !inX && !inP && !inK) return;
        score += (inT ? 10 : 0) + (inK ? 15 : 0) + (inP ? 3 : 0) + (inX ? 1 : 0);
      }
      if (e.h === 1) score += 2;
      var page = e.u.split('#')[0];
      if (!best[page] || best[page].score < score) best[page] = { score: score, e: e };
    });
    var top = Object.values(best).sort(function (a, b) { return b.score - a.score; }).slice(0, 6);
    var all = '<li class="hs-all"><a href="search.html?q=' + encodeURIComponent(term) + '">See all results for &ldquo;' + esc(term) + '&rdquo;</a></li>';
    list.innerHTML = top.length
      ? top.map(function (r) { return '<li role="option"><a href="' + esc(r.e.u) + '"><b>' + esc(r.e.t) + '</b><small>' + esc(r.e.p.split(':')[0]) + '</small></a></li>'; }).join('') + all
      : '<li class="hs-none">No quick match.</li>' + all;
    list.hidden = false; sel = -1;
  }
  var timer; q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 120); });
  q.addEventListener('focus', function () { if (q.value.trim().length > 1) run(); });
  q.addEventListener('keydown', function (e) {
    var links = list.querySelectorAll('a'); if (list.hidden || !links.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links.forEach(function (a, i) { a.classList.toggle('sel', i === sel); });
    } else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); location.href = links[sel].getAttribute('href'); }
  });
})();
