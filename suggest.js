/* DiveFolk "Did you mean" helper. Runs only in the visitor's browser; no outside requests.
   dfSuggest(term, counts) returns a corrected search, or null when nothing close is found.
   counts is { word: how often it appears on the site }. */
(function () {
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let rowMin = i;
      for (let j = 1; j <= b.length; j++) {
        let d = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
        cur.push(d); rowMin = Math.min(rowMin, d);
      }
      if (rowMin > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }
  window.dfNorm = norm;
  window.dfSuggest = function (term, counts) {
    const typed = String(term).trim().split(/\s+/).filter(Boolean);
    const words = typed.map(norm);
    let changed = false;
    const keepCase = (i, w) => /^[A-Z]/.test(typed[i]) ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    const fixed = words.map((w, i) => {
      if (w.length < 3 || counts[w] || /\d/.test(w)) return typed[i];
      const max = w.length <= 4 ? 1 : 2;
      let best = null, bestD = max + 1, bestN = 0;
      for (const c in counts) {
        if (Math.abs(c.length - w.length) > max) continue;
        const d = dist(w, c, max);
        if (d < bestD || (d === bestD && counts[c] > bestN)) { best = c; bestD = d; bestN = counts[c]; }
      }
      if (best && bestD <= max) { changed = true; return keepCase(i, best); }
      return typed[i];
    });
    return changed ? fixed.join(' ') : null;
  };
})();
