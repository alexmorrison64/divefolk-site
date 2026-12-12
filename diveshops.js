// Dive shop finder: distance, sorting and filters, all in the visitor's browser. Nothing is sent anywhere.
(function () {
  var form = document.getElementById("dsform"), list = document.getElementById("ds-list");
  if (!form || !list) return;
  var towns = JSON.parse(document.getElementById("ds-towns").textContent);
  var cards = Array.prototype.slice.call(list.querySelectorAll(".ds-shop")).map(function (el) {
    return { el: el, d: JSON.parse(el.getAttribute("data-shop")), dist: 0 };
  });
  var st = { at: [towns[0][1], towns[0][2]], label: towns[0][0], dist: 30, need: {}, ag: "", strict: false };
  var W = { gear: "gear sales", repair: "repair", trips: "group trips", courses: "courses" };
  function $(id) { return document.getElementById(id); }
  function miles(a, b, c, d) {
    var r = Math.PI / 180, x = Math.pow(Math.sin((c - a) * r / 2), 2) + Math.cos(a * r) * Math.cos(c * r) * Math.pow(Math.sin((d - b) * r / 2), 2);
    return 7918 * Math.asin(Math.sqrt(x));
  }
  function ok(d, k) { return d[k] === "y" || (!st.strict && d[k] === "p"); }
  function render() {
    var shown = 0, needs = Object.keys(st.need).filter(function (k) { return st.need[k]; });
    cards.forEach(function (c) { c.dist = miles(st.at[0], st.at[1], c.d.lat, c.d.lon); });
    cards.sort(function (a, b) { return a.dist - b.dist; });
    cards.forEach(function (c) {
      var show = c.dist <= st.dist && (!st.ag || c.d.ag.indexOf(st.ag) > -1) && needs.every(function (k) { return ok(c.d, k); });
      c.el.hidden = !show;
      var dl = c.el.querySelector(".ds-dist");
      dl.textContent = "About " + Math.max(1, Math.round(c.dist)).toLocaleString("en-US") + " mi · ";
      dl.hidden = false;
      list.appendChild(c.el);
      if (show) shown++;
    });
    var within = st.dist > 5000 ? "" : " within " + st.dist + " miles";
    $("ds-count").textContent = shown + (shown === 1 ? " shop" : " shops") + (within ? within + " of " : " nearest to ") + st.label +
      (needs.length ? " with " + needs.map(function (k) { return W[k]; }).join(", ") : "") + (st.ag ? " (" + st.ag + ")" : "");
    $("ds-empty").hidden = shown > 0;
    if (!shown) {
      var fit = cards.filter(function (c) { return (!st.ag || c.d.ag.indexOf(st.ag) > -1) && needs.every(function (k) { return ok(c.d, k); }); });
      var d0 = fit.length ? fit[0].dist : 0, near = d0 > 30 ? Math.round(d0 / 5) * 5 : Math.max(1, Math.round(d0));
      $("ds-emptymsg").textContent = fit.length
        ? "No shops" + within + ". The nearest " + (needs.length || st.ag ? "match" : "shop") + " is about " + near.toLocaleString("en-US") + " miles away" + (near > 100 ? ". DiveFolk lists shops in DC, Maryland and Virginia so far." : ".")
        : "No shops match all of that yet. Try turning off a filter.";
      $("ds-widen").hidden = !fit.length;
    }
    save();
  }
  // Keep the choices in the address, so Back from a shop's site returns to the same list.
  // A location from "Use my location" is never put in the address.
  function save() {
    var p = new URLSearchParams();
    if (st.label !== "you" && $("ds-from").selectedIndex > 0) p.set("near", $("ds-from").value);
    if (st.dist !== 30) p.set("within", st.dist);
    var needs = Object.keys(st.need).filter(function (k) { return st.need[k]; });
    if (needs.length) p.set("has", needs.join(","));
    if (st.ag) p.set("agency", st.ag);
    if (st.strict) p.set("strict", "1");
    var q = p.toString();
    try { history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash); } catch (e) {}
  }
  function restore() {
    var p = new URLSearchParams(location.search), n = p.get("near");
    if (n !== null && towns[+n]) { $("ds-from").value = n; st.at = [towns[+n][1], towns[+n][2]]; st.label = towns[+n][0]; }
    var w = +p.get("within"); if (w && $("ds-dist").querySelector('option[value="' + w + '"]')) { st.dist = w; $("ds-dist").value = String(w); }
    (p.get("has") || "").split(",").forEach(function (k) { var b = $("ds-needs").querySelector('[data-need="' + k + '"]'); if (b) { st.need[k] = true; b.setAttribute("aria-pressed", "true"); } });
    var a = p.get("agency"), ab = a && $("ds-ag").querySelector('[data-ag="' + a.replace(/"/g, "") + '"]');
    if (ab) { st.ag = a; $("ds-ag").querySelectorAll("[data-ag]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === ab)); }); }
    if (p.get("strict") === "1") { st.strict = true; $("ds-strict").checked = true; }
  }
  $("ds-widen").onclick = function () { st.dist = 9999; $("ds-dist").value = "9999"; render(); };
  form.hidden = false;
  $("ds-from").onchange = function (e) { var t = towns[+e.target.value]; st.at = [t[1], t[2]]; st.label = t[0]; $("ds-locnote").hidden = true; render(); };
  $("ds-dist").onchange = function (e) { st.dist = +e.target.value; render(); };
  $("ds-strict").onchange = function (e) { st.strict = e.target.checked; render(); };
  $("ds-needs").onclick = function (e) {
    var b = e.target.closest("[data-need]"); if (!b) return;
    var k = b.getAttribute("data-need"); st.need[k] = !st.need[k]; b.setAttribute("aria-pressed", String(st.need[k])); render();
  };
  $("ds-ag").onclick = function (e) {
    var b = e.target.closest("[data-ag]"); if (!b) return;
    st.ag = b.getAttribute("data-ag");
    $("ds-ag").querySelectorAll("[data-ag]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    render();
  };
  var me = $("ds-me"), note = $("ds-locnote");
  if (!navigator.geolocation) me.hidden = true;
  me.onclick = function () {
    note.hidden = false; note.textContent = "Finding you. Your location stays on this device.";
    navigator.geolocation.getCurrentPosition(function (p) {
      st.at = [p.coords.latitude, p.coords.longitude]; st.label = "you";
      note.textContent = "Using your location. It stays on this device and isn't saved.";
      render();
    }, function () {
      note.textContent = "We couldn't get your location. Pick the nearest town instead.";
    }, { maximumAge: 600000, timeout: 10000 });
  };
  restore();
  render();
})();
