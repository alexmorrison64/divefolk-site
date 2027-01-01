/* Newsletter box: sends first name, email and the emails picked to the DiveFolk Join form.
   "OK to email" holds the picks: "Weekly news", "Monthly updates" or both. Older rows say "Yes" and
   mean DiveFolk updates only, so the weekly list is the rows whose "OK to email" includes "Weekly news". */
(function () {
  const f = document.getElementById('updatesform');
  if (!f) return;
  const ACTION = 'https://docs.google.com/forms/d/e/1FAIpQLSdzsPd7N0jV8Yk09-B-uviQF0XtCkMkgbHBFuoPnGR2dMg-hg/formResponse';
  const msg = f.querySelector('.formmsg'), btn = f.querySelector('button');
  const picks = [...f.querySelectorAll('input[name=upick]')];
  const say = t => { msg.textContent = t; msg.hidden = false; };
  const fix = (el, t) => { if (el.type !== 'checkbox') el.setAttribute('aria-invalid', 'true'); say(t); el.focus(); };
  btn.disabled = false;
  f.addEventListener('input', e => e.target.removeAttribute('aria-invalid'));
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const name = f.uname.value.trim(), email = f.uemail.value.trim();
    const chosen = picks.filter(p => p.checked).map(p => p.value);
    if (!chosen.length) return fix(picks[0], 'Please pick the weekly news, the monthly updates, or both.');
    if (!name || !/\p{L}/u.test(name)) return fix(f.uname, 'Please add your first name.');
    if (!/^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/.test(email) || /\.\./.test(email)) return fix(f.uemail, 'Please check your email address; it looks incomplete.');
    const typo = /@(gmial|gmai|gamil|gmail\.co$|hotmial|yaho\.|outlok)/i.test(email);
    if (typo && f.dataset.typoOk !== email) { f.dataset.typoOk = email; return fix(f.uemail, 'That email address looks like a typo. Fix it, or press Sign up again to use it as is.'); }
    if (!f.uage.checked) return fix(f.uage, 'Please tick the box to confirm you are 13 or older. DiveFolk emails are for people 13 and older.');
    const body = new URLSearchParams();
    body.append('entry.1756586344', name);
    body.append('entry.1679550614', email);
    body.append('entry.1479853331', 'Updates signup');
    body.append('entry.1352073245', 'Yes');
    body.append('entry.1153514695', chosen.join(', '));
    btn.disabled = true; btn.textContent = 'Sending...';
    try {
      await fetch(ACTION, { method: 'POST', mode: 'no-cors', body });
      f.querySelectorAll('input, button').forEach(el => { el.disabled = true; });
      btn.textContent = 'Done';
      const what = { 'Weekly news': 'the weekly news', 'Monthly updates': 'monthly DiveFolk updates' };
      const who = document.createElement('span');  // keep the name out of Google Translate
      who.className = 'notranslate'; who.translate = false; who.textContent = name;
      say(`You're signed up for ${chosen.map(c => what[c]).join(' and ')}.${chosen.includes('Weekly news') ? ' The weekly news starts soon.' : ''}`);
      msg.prepend('Thanks, ', who, '. ');
      msg.tabIndex = -1; msg.focus();
    } catch (err) {
      btn.disabled = false; btn.textContent = 'Sign up';
      say('That didn\'t go through. Please check your connection and try again.');
    }
  });
})();
