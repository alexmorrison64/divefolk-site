// Group dive trips: filters for the list, plus a month calendar built from the same data.
(function () {
  var dataEl = document.getElementById("tcdata");
  if (!dataEl) return;
  var DATA = JSON.parse(dataEl.textContent);
  var $ = function (id) { return document.getElementById(id); };
  var MN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAY = 864e5;
  var trips = DATA.trips.map(function (t) {
    t.S = Date.parse(t.start + "T00:00:00Z"); t.E = Date.parse(t.end + "T00:00:00Z"); return t;
  });
  var cards = Array.prototype.slice.call(document.querySelectorAll(".tc-trip"));
  var view = window.matchMedia("(min-width: 700px)").matches ? "cal" : "list";
  try { var saved = localStorage.getItem("dfTripView"); if (saved === "cal" || saved === "list") view = saved; } catch (e) {}
  var first = trips.length ? new Date(trips[0].S) : new Date();
  var cur = { y: first.getUTCFullYear(), m: first.getUTCMonth() };
  var lastTrip = trips.reduce(function (a, t) { return Math.max(a, t.S); }, first.getTime());

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function opts() {
    var f = $("tcfrom").value || "1900-01", to = $("tcto").value || "2999-12";
    return {
      q: $("tcq").value.trim().toLowerCase(), region: $("tcregion").value, kind: $("tckind").value, op: $("tcop").value,
      from: Date.parse(f + "-01T00:00:00Z"), to: Date.UTC(+to.slice(0, 4), +to.slice(5, 7), 0),
      sold: $("tcsold").checked, open: $("tcopen").checked
    };
  }
  function match(o, op, region, kind, S, sold, open, text) {
    return (!o.op || (o.op.indexOf("area:") === 0 ? DATA.ops[op].area === o.op.slice(5) : op === o.op)) && (!o.region || region === o.region) && (!o.kind || kind === o.kind) &&
      S >= o.from && S <= o.to && !(o.sold && sold) && !(o.open && open !== "said") && (!o.q || text.indexOf(o.q) >= 0);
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
    $("tcweeks").innerHTML = h + (any ? "" : '<p class="tc-none muted">No trips this month with these filters. Pick a month above with a number on it.</p>');
  }

  function render() {
    var o = opts(), shown = 0;
    cards.forEach(function (c) {
      var ok = match(o, c.dataset.op, c.dataset.region, c.dataset.kind, Date.parse(c.dataset.start + "T00:00:00Z"), c.dataset.sold === "1", c.dataset.open, c.dataset.text);
      c.hidden = !ok; if (ok) shown++;
    });
    document.querySelectorAll(".tc-month").forEach(function (g) { g.hidden = !g.querySelector(".tc-trip:not([hidden])"); });
    var list = trips.filter(function (t) {
      return match(o, t.op, t.region, t.kind, t.S, t.sold, t.open, (t.name + " " + t.place + " " + t.stay + " " + DATA.ops[t.op].name).toLowerCase());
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
      return match(o, t.op, t.region, t.kind, t.S, t.sold, t.open, (t.name + " " + t.place + " " + t.stay + " " + DATA.ops[t.op].name).toLowerCase());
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
