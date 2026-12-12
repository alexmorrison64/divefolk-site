// Group dive trips: filters for the list, plus a month calendar built from the same data.
(function () {
  var dataEl = document.getElementById("tcdata");
  if (!dataEl) return;
  var DATA = JSON.parse(dataEl.textContent);
  var $ = function (id) { return document.getElementById(id); };
  var MN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAY = 864e5;
  var prep = function (raw) { var w = words(raw); return { s: w.join(" "), t: w }; };
  // Trips that have already left can't be joined, so they are hidden by today's date.
  var td = new Date(), NOW = Date.UTC(td.getFullYear(), td.getMonth(), td.getDate());
  var trips = DATA.trips.map(function (t) {
    t.S = Date.parse(t.start + "T00:00:00Z"); t.E = Date.parse(t.end + "T00:00:00Z");
    t.text = prep(t.name + " " + (t.only || "") + " " + t.place + " " + (t.country || "") + " " + t.stay + " " + DATA.ops[t.op].name + " " + t.region + " " + t.kind);
    return t;
  }).filter(function (t) { return t.S >= NOW; });
  var cards = Array.prototype.slice.call(document.querySelectorAll(".tc-trip"));
  cards.forEach(function (c) { if (Date.parse(c.dataset.start + "T00:00:00Z") < NOW) { c.hidden = true; c.dataset.past = "1"; } });
  cards = cards.filter(function (c) { return !c.dataset.past; });
  cards.forEach(function (c) { c._text = prep(c.dataset.text); });
  var view = window.matchMedia("(min-width: 700px)").matches ? "cal" : "list";
  try { var saved = localStorage.getItem("dfTripView"); if (saved === "cal" || saved === "list") view = saved; } catch (e) {}
  var first = trips.length ? new Date(trips[0].S) : new Date();
  var cur = { y: first.getUTCFullYear(), m: first.getUTCMonth() };
  var lastTrip = trips.reduce(function (a, t) { return Math.max(a, t.S); }, first.getTime());

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // Search words: lowercase, accents and emoji removed, so "Cozumél 🐢" finds "cozumel".
  function words(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  }
  // Edit distance, stopping early once it passes max.
  function near(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return false;
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var row = [i], best = i;
      for (j = 1; j <= b.length; j++) {
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (row[j] < best) best = row[j];
      }
      if (best > max) return false;
      prev = row;
    }
    return prev[b.length] <= max;
  }
  // How many search words appear, allowing one typo in words of 5+ letters (two in 9+).
  // Words match the start of a word in the trip, so "boat" doesn't find "Roatan".
  // Everyday words for the kinds of trip the calendar names differently
  var SYN = { boat: ["liveaboard"], liveaboards: ["liveaboard"], cruise: ["liveaboard"], ship: ["liveaboard"], hotel: ["resort"], lodge: ["resort"], beginner: ["certification"], course: ["certification"], class: ["certification"] };
  function wordHit(w, text, tokens) {
    if ((" " + text).indexOf(" " + w) >= 0) return true;
    if (SYN[w] && SYN[w].some(function (a) { return (" " + text).indexOf(" " + a) >= 0; })) return true;
    var max = w.length >= 9 ? 2 : (w.length >= 5 ? 1 : 0);
    return max > 0 && tokens.some(function (t) { return near(w, t, max) || (t.length > w.length && near(w, t.slice(0, w.length), max)); });
  }
  function hits(qWords, text, tokens) { return qWords.filter(function (w) { return wordHit(w, text, tokens); }).length; }
  // Month names and years typed in the search box ("maldives jan 2027") filter by date instead.
  var MSHORT = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  function monthWord(w) { if (w.length < 3) return -1; for (var i = 0; i < 12; i++) if (MN[i].toLowerCase().indexOf(w) === 0 || (w === "sept" && i === 8)) return i; return -1; }
  // Month boxes show as plain text in some browsers: read "jan 2027", "01/2027", "2027-01", "2027".
  function monthValue(v, isEnd) {
    v = String(v || "").trim().toLowerCase();
    if (!v) return "";
    var m, y, mo;
    if ((m = /^(\d{4})[-\/.](\d{1,2})$/.exec(v))) { y = +m[1]; mo = +m[2]; }
    else if ((m = /^(\d{1,2})[-\/.](\d{4})$/.exec(v))) { y = +m[2]; mo = +m[1]; }
    else if ((m = /^([a-z]+)\.?,?\s*(\d{4})$/.exec(v)) && monthWord(m[1]) >= 0) { y = +m[2]; mo = monthWord(m[1]) + 1; }
    else if ((m = /^(\d{4})$/.exec(v))) { y = +m[1]; mo = isEnd ? 12 : 1; }
    else return null;
    if (mo < 1 || mo > 12 || y < 2000 || y > 2100) return null;
    return y + "-" + (mo < 10 ? "0" : "") + mo;
  }
  function opts() {
    var fv = monthValue($("tcfrom").value, false), tv = monthValue($("tcto").value, true);
    var bad = fv === null || tv === null;
    var f = fv || "1900-01", to = tv || "2999-12";
    var swapped = f > to;
    if (swapped) { var x = f; f = to; to = x; }
    $("tcdatemsg").hidden = !swapped && !bad;
    $("tcdatemsg").textContent = bad ? "DiveFolk couldn't read one of the dates. Type a month like Jan 2027 or 2027-01." : 'Your "Leaving from" month is after your "Leaving by" month, so DiveFolk swapped them.';
    var q = words($("tcq").value), months = [], years = [], rest = [];
    q.forEach(function (w) {
      var mw = monthWord(w);
      if (/^20\d\d$/.test(w)) years.push(+w);
      else if (mw >= 0) months.push(mw);
      else rest.push(w);
    });
    return {
      q: rest, months: months, years: years, phrase: rest.length > 1 ? rest.join(" ") : "",
      region: $("tcregion").value, kind: $("tckind").value, op: $("tcop").value,
      from: Date.parse(f + "-01T00:00:00Z"), to: Date.UTC(+to.slice(0, 4), +to.slice(5, 7), 0),
      sold: $("tcsold").checked, open: $("tcopen").checked, need: rest.length
    };
  }
  // Filters other than the search words.
  function base(o, op, region, kind, S, sold, open) {
    var d = new Date(S);
    return (!o.op || (o.op.indexOf("area:") === 0 ? DATA.ops[op].area === o.op.slice(5) : op === o.op)) && (!o.region || region === o.region) && (!o.kind || kind === o.kind) &&
      S >= o.from && S <= o.to && !(o.sold && sold) && !(o.open && open !== "said") &&
      (!o.months.length || o.months.indexOf(d.getUTCMonth()) >= 0) && (!o.years.length || o.years.indexOf(d.getUTCFullYear()) >= 0);
  }
  // Every word must match; if no trip has them all, show the trips that match the most words.
  // When the words appear together as a phrase ("virgin islands"), only those trips count.
  function plan(o, items) {
    var scored = items.filter(function (it) { return base(o, it.op, it.region, it.kind, it.S, it.sold, it.open); })
      .map(function (it) { return { it: it, n: o.need ? hits(o.q, it.text.s, it.text.t) : 0, ph: o.phrase && (" " + it.text.s + " ").indexOf(" " + o.phrase) >= 0 }; });
    if (!o.need) return { list: scored.map(function (x) { return x.it; }), partial: false };
    var phrase = scored.filter(function (x) { return x.ph; });
    if (phrase.length) return { list: phrase.map(function (x) { return x.it; }), partial: false };
    var best = scored.reduce(function (a, x) { return Math.max(a, x.n); }, 0);
    if (!best) return { list: [], partial: false };
    return { list: scored.filter(function (x) { return x.n === best; }).map(function (x) { return x.it; }), partial: best < o.need };
  }

  function drawStrip(list) {
    var h = "", y = first.getUTCFullYear(), m = first.getUTCMonth(), end = new Date(lastTrip);
    var ey = end.getUTCFullYear(), em = end.getUTCMonth();
    while (y < ey || (y === ey && m <= em)) {
      var a = Date.UTC(y, m, 1), b = Date.UTC(y, m + 1, 0);
      var n = list.filter(function (t) { return t.S <= b && t.E >= a; }).length;
      h += '<button type="button" data-y="' + y + '" data-m="' + m + '" class="' + (n ? "" : "zero") + '" aria-current="' + (y === cur.y && m === cur.m) + '">' + MN[m].slice(0, 3) + " " + String(y).slice(2) + "<b>" + n + "</b></button>";
      m++; if (m > 11) { m = 0; y++; }
    }
    var s = $("tcstrip"); s.innerHTML = h;
    s.querySelectorAll("button").forEach(function (b) { b.onclick = function () { cur = { y: +b.dataset.y, m: +b.dataset.m }; render(); }; });
    var c = s.querySelector('[aria-current="true"]');
    if (c) s.scrollLeft = c.offsetLeft - s.offsetLeft - s.clientWidth / 2 + c.offsetWidth / 2;
  }

  function drawCal(list) {
    $("tcmonth").textContent = MN[cur.m] + " " + cur.y;
    var firstDay = Date.UTC(cur.y, cur.m, 1), last = Date.UTC(cur.y, cur.m + 1, 0);
    var d = firstDay - new Date(firstDay).getUTCDay() * DAY, h = "";
    while (d <= last) {
      var ws = d, we = d + 6 * DAY, cells = "", lanes = [];
      for (var i = 0; i < 7; i++) {
        var x = new Date(ws + i * DAY);
        cells += '<div class="tc-day' + (x.getUTCMonth() !== cur.m ? " out" : "") + '" style="grid-column:' + (i + 1) + '">' + x.getUTCDate() + "</div>";
      }
      for (i = 1; i < 7; i++) cells += '<span class="tc-dline" style="left:' + (i / 7 * 100) + '%"></span>';
      list.filter(function (t) { return t.S <= we && t.E >= ws; }).sort(function (a, b) { return a.S - b.S; }).forEach(function (t) {
        var s = Math.max(0, Math.round((t.S - ws) / DAY)), e = Math.min(6, Math.round((t.E - ws) / DAY));
        var l = lanes.findIndex(function (v) { return v < s; });
        if (l < 0) { l = lanes.length; lanes.push(e); } else lanes[l] = e;
        var op = DATA.ops[t.op];
        cells += '<a class="tc-bar tc-tag ' + op.cls + (t.S < ws ? " cont" : "") + (t.E > we ? " more" : "") + (t.sold ? " sold" : "") +
          '" style="grid-column:' + (s + 1) + "/" + (e + 2) + ";grid-row:" + (l + 2) + '" href="' + esc(t.url) + '" rel="noopener" title="' +
          esc((t.only ? t.only + ": " : "") + t.name + ", " + t.place + ", " + op.name + (t.sold ? ", sold out" : "")) + '">' + (t.only ? '<b class="tc-baronly">' + esc(t.only) + ":</b> " : "") + esc(t.name) +
          (t.country && t.name.toLowerCase().indexOf(t.country.toLowerCase()) < 0 ? ", " + esc(t.country) : "") + '<span class="tc-barop"> &middot; ' + esc(op.name) + "</span></a>";
      });
      h += '<div class="tc-week">' + cells + "</div>";
      d += 7 * DAY;
    }
    var any = list.some(function (t) { return t.S <= last && t.E >= firstDay; });
    var none = !list.length ? "No trips match these filters. Try fewer search words, a wider date range or another region, or press Reset."
      : "No trips this month with these filters. Pick a month above with a number on it.";
    $("tcweeks").innerHTML = h + (any ? "" : '<p class="tc-none muted">' + none + "</p>");
  }

  var cardItems = cards.map(function (c) {
    return { el: c, op: c.dataset.op, region: c.dataset.region, kind: c.dataset.kind, S: Date.parse(c.dataset.start + "T00:00:00Z"), sold: c.dataset.sold === "1", open: c.dataset.open, text: c._text };
  });
  function saveState() {
    try {
      var u = new URLSearchParams();
      ["tcq", "tcfrom", "tcto", "tcregion", "tckind", "tcop"].forEach(function (id) { if ($(id).value && $(id).value !== $(id).defaultValue) u.set(id.slice(2), $(id).value); });
      if ($("tcsold").checked) u.set("sold", "1"); if ($("tcopen").checked) u.set("open", "1");
      var qs = u.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    } catch (e) {}
  }
  function render() {
    var o = opts(), shown = 0;
    var pc = plan(o, cardItems), keep = new Set(pc.list);
    cardItems.forEach(function (it) { it.el.hidden = !keep.has(it); if (keep.has(it)) shown++; });
    document.querySelectorAll(".tc-month").forEach(function (g) { g.hidden = !g.querySelector(".tc-trip:not([hidden])"); });
    var list = plan(o, trips).list;
    $("tccount").textContent = shown + (shown === 1 ? " trip" : " trips") + " of " + cards.length +
      (pc.partial && shown ? ". No trip matched every search word, so these match the most" : "");
    saveState();
    $("tcempty").hidden = shown > 0 || view === "cal";
    $("tccal").hidden = view !== "cal"; $("tclist").hidden = view !== "list";
    $("tcvcal").setAttribute("aria-pressed", view === "cal"); $("tcvlist").setAttribute("aria-pressed", view === "list");
    if (view === "cal") { drawStrip(list); drawCal(list); }
    try { localStorage.setItem("dfTripView", view); } catch (e) {}
  }
  function jumpFirst() {
    var o = opts(), l = plan(o, trips).list;
    if (l.length) { var f = new Date(l[0].S); cur = { y: f.getUTCFullYear(), m: f.getUTCMonth() }; }
  }

  // Restore filters from the address (so the back button and shared links keep them).
  try {
    var u0 = new URLSearchParams(location.search);
    ["q", "from", "to", "region", "kind", "op"].forEach(function (k) { if (u0.has(k)) $("tc" + k).value = u0.get(k); });
    if (u0.get("sold") === "1") $("tcsold").checked = true; if (u0.get("open") === "1") $("tcopen").checked = true;
    if (u0.toString()) jumpFirst();
  } catch (e) {}
  $("tcviews").hidden = false;
  $("tcvcal").onclick = function () { view = "cal"; render(); };
  $("tcvlist").onclick = function () { view = "list"; render(); };
  $("tcprev").onclick = function () { cur.m--; if (cur.m < 0) { cur.m = 11; cur.y--; } render(); };
  $("tcnext").onclick = function () { cur.m++; if (cur.m > 11) { cur.m = 0; cur.y++; } render(); };
  $("tcform").addEventListener("input", function (ev) { if (ev.target.id !== "tcq" || ev.target.value) jumpFirst(); render(); });
  $("tcreset").onclick = function () { $("tcform").reset(); cur = { y: first.getUTCFullYear(), m: first.getUTCMonth() }; render(); };
  window.addEventListener("pageshow", function (e) { if (e.persisted) render(); });
  render();
})();
