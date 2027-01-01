/* Counts page visits with GoatCounter: no cookies, no ads. goatcounter.js is GoatCounter's own script
   (release 2.7, ISC license), unchanged and served from DiveFolk. This file trims what it sends first:
   words typed into DiveFolk's search never leave the browser; only utm_ campaign labels are kept. */
(function () {
  const gc = window.goatcounter;
  if (!gc || !gc.get_data) return;
  const original = gc.get_data;
  const campaign = s => {
    const kept = [...new URLSearchParams(s)].filter(([k]) => k.toLowerCase().startsWith('utm_'));
    return kept.length ? '?' + new URLSearchParams(kept) : '';
  };
  const cleanReferrer = r => {
    try { const u = new URL(r); return u.host === location.host ? '' : u.origin + u.pathname; } catch (e) { return ''; }
  };
  // A page opened through Google Translate runs on a Google address. Count it as the same DiveFolk page,
  // under its English title, and note the language in place of the site they came from.
  const translated = /\.translate\.goog$/.test(location.hostname);
  gc.get_data = vars => {
    const d = original(vars);
    d.q = campaign(location.search);
    d.r = cleanReferrer(d.r);
    if (translated) {
      const og = document.querySelector('meta[property="og:title"]');
      d.p = location.pathname === '/index.html' ? '/' : location.pathname;
      if (og) d.t = og.content;
      d.r = 'Google Translate: ' + (new URLSearchParams(location.search).get('_x_tr_tl') || 'unknown').slice(0, 8);
    }
    return d;
  };
  const count = () => {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', count);
    gc.count();
  };
  document.addEventListener('visibilitychange', count);
  count();
})();
