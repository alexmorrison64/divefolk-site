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
  // Small common words are never a useful correction ("teen" is not "then")
  const STOP = new Set('the then than that this these those been with from have were when what they them there their your into also just only some more most very here where which while will would could should about after before over under each other such them then'.split(' '));
  window.dfNorm = norm;
  window.dfSuggest = function (term, counts) {
    const typed = String(term).trim().split(/\s+/).filter(Boolean);
    const words = typed.map(norm);
    let changed = false;
    const keepCase = (i, w) => /^[A-Z]/.test(typed[i]) ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    const fixed = words.map((w, i) => {
      if (w.length < 3 || counts[w] || /\d/.test(w)) return typed[i];
      // Typos rarely change the first letter or the length by more than one, so "teen" never becomes "been"
      const max = w.length >= 8 ? 2 : 1;
      const pre = c => { let k = 0; while (k < c.length && k < w.length && c[k] === w[k]) k++; return k; };
      let best = null, bestD = max + 1, bestP = -1, bestN = 0;
      for (const c in counts) {
        if (STOP.has(c) || c[0] !== w[0] || Math.abs(c.length - w.length) > 1 || (w.length <= 4 && c.length < w.length)) continue;
        const d = dist(w, c, max);
        if (d > max) continue;
        const p = pre(c);
        if (d < bestD || (d === bestD && (p > bestP || (p === bestP && counts[c] > bestN)))) { best = c; bestD = d; bestP = p; bestN = counts[c]; }
      }
      if (best && bestD <= max) { changed = true; return keepCase(i, best); }
      return typed[i];
    });
    return changed ? fixed.join(' ') : null;
  };
})();
