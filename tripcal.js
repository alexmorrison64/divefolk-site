// Group dive trips: filters for the list, plus a month calendar built from the same data.
(function () {
  var dataEl = document.getElementById("tcdata");
  if (!dataEl) return;
  var DATA = JSON.parse(dataEl.textContent);
  var $ = function (id) { return document.getElementById(id); };
  var MN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAY = 864e5;
  var prep = function (raw) { var w = words(raw); return { s: w.join(" "), t: w }; };
  var trips = DATA.trips.map(function (t) {
    t.S = Date.parse(t.start + "T00:00:00Z"); t.E = Date.parse(t.end + "T00:00:00Z");
    t.text = prep(t.name + " " + t.place + " " + (t.country || "") + " " + t.stay + " " + DATA.ops[t.op].name);
    return t;
  });
  var cards = Array.prototype.slice.call(document.querySelectorAll(".tc-trip"));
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
  // Every search word must appear, allowing one typo in words of 4+ letters (two in 8+).
  function textMatch(qWords, text, tokens) {
    return qWords.every(function (w) {
      if (text.indexOf(w) >= 0) return true;
      var max = w.length >= 8 ? 2 : (w.length >= 4 ? 1 : 0);
      return max > 0 && tokens.some(function (t) { return near(w, t, max) || (t.length > w.length && near(w, t.slice(0, w.length), max)); });
    });
  }
  function opts() {
    var f = $("tcfrom").value || "1900-01", to = $("tcto").value || "2999-12";
    var swapped = f > to;
    if (swapped) { var x = f; f = to; to = x; }
    $("tcdatemsg").hidden = !swapped;
    return {
      q: words($("tcq").value), region: $("tcregion").value, kind: $("tckind").value, op: $("tcop").value,
      from: Date.parse(f + "-01T00:00:00Z"), to: Date.UTC(+to.slice(0, 4), +to.slice(5, 7), 0),
      sold: $("tcsold").checked, open: $("tcopen").checked
    };
  }
  function match(o, op, region, kind, S, sold, open, text) {
    return (!o.op || (o.op.indexOf("area:") === 0 ? DATA.ops[op].area === o.op.slice(5) : op === o.op)) && (!o.region || region === o.region) && (!o.kind || kind === o.kind) &&
      S >= o.from && S <= o.to && !(o.sold && sold) && !(o.open && open !== "said") && (!o.q.length || textMatch(o.q, text.s, text.t));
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
          esc(t.name + ", " + t.place + ", " + op.name + (t.sold ? ", sold out" : "")) + '">' + esc(t.name) +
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

  function render() {
    var o = opts(), shown = 0;
    cards.forEach(function (c) {
      var ok = match(o, c.dataset.op, c.dataset.region, c.dataset.kind, Date.parse(c.dataset.start + "T00:00:00Z"), c.dataset.sold === "1", c.dataset.open, c._text);
      c.hidden = !ok; if (ok) shown++;
    });
    document.querySelectorAll(".tc-month").forEach(function (g) { g.hidden = !g.querySelector(".tc-trip:not([hidden])"); });
    var list = trips.filter(function (t) {
      return match(o, t.op, t.region, t.kind, t.S, t.sold, t.open, t.text);
    });
    $("tccount").textContent = shown + (shown === 1 ? " trip" : " trips") + " of " + cards.length;
    $("tcempty").hidden = shown > 0 || view === "cal";
    $("tccal").hidden = view !== "cal"; $("tclist").hidden = view !== "list";
    $("tcvcal").setAttribute("aria-pressed", view === "cal"); $("tcvlist").setAttribute("aria-pressed", view === "list");
    if (view === "cal") { drawStrip(list); drawCal(list); }
    try { localStorage.setItem("dfTripView", view); } catch (e) {}
  }
  function jumpFirst() {
    var o = opts(), l = trips.filter(function (t) {
      return match(o, t.op, t.region, t.kind, t.S, t.sold, t.open, t.text);
    });
    if (l.length) { var f = new Date(l[0].S); cur = { y: f.getUTCFullYear(), m: f.getUTCMonth() }; }
  }

  $("tcviews").hidden = false;
  $("tcvcal").onclick = function () { view = "cal"; render(); };
  $("tcvlist").onclick = function () { view = "list"; render(); };
  $("tcprev").onclick = function () { cur.m--; if (cur.m < 0) { cur.m = 11; cur.y--; } render(); };
  $("tcnext").onclick = function () { cur.m++; if (cur.m > 11) { cur.m = 0; cur.y++; } render(); };
  $("tcform").addEventListener("input", function (ev) { if (ev.target.id !== "tcq" || ev.target.value) jumpFirst(); render(); });
  $("tcreset").onclick = function () { $("tcform").reset(); cur = { y: first.getUTCFullYear(), m: first.getUTCMonth() }; render(); };
  render();
})();
