// Browser behaviour that a Mendix widget has no property for: keyboard and focus in dialogs, copying,
// the carousel arrows and the log that follows its last line. It reads attributes that the pages set
// (role="dialog", data-close, data-autofocus, data-copy, data-scroll, data-follow) and never touches app data.
(function () {
  'use strict';
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]';
  var open = null, opener = null, lastFocus = null;

  function dialogs() { return document.querySelectorAll('[role="dialog"], [role="alertdialog"]'); }
  function top() { var all = dialogs(); return all.length ? all[all.length - 1] : null; }
  function focusable(root) { return Array.prototype.filter.call(root.querySelectorAll(FOCUSABLE), function (e) { return e.offsetParent !== null; }); }

  // ---- dialogs: move focus in, keep it there, give it back; the page behind does not scroll
  function syncDialog() {
    var d = top();
    document.body.style.overflow = d ? 'hidden' : '';
    if (d === open) return;
    if (d) {
      if (!open) opener = describe(lastFocus);
      if (!d.contains(document.activeElement)) {
        var first = d.querySelector('[data-autofocus]') || d.querySelector('[data-close]') || focusable(d)[0];
        if (first) first.focus({ preventScroll: true });
      }
    } else if (opener) {
      var back = find(opener); opener = null;
      if (back) back.focus({ preventScroll: true });
    }
    open = d;
  }
  // The element that opened a dialog may be drawn again meanwhile, so it is found back by its name.
  // the name of a choice without its price, which may have changed when the button is looked up again
  function labelOf(e) { var n = e.querySelector('.nm, .o-title'); return e.getAttribute('aria-label') || (n || e).textContent; }
  function describe(e) { return e && e !== document.body ? { node: e, label: labelOf(e) } : null; }
  function find(o) {
    if (o.node.isConnected) return o.node;
    return Array.prototype.find.call(document.querySelectorAll('button, a[href]'), function (e) { return labelOf(e) === o.label; });
  }
  // The client focuses the first link of a page that opens; only a Tab key shows the skip link.
  var tabbed = false;
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab') tabbed = true; }, true);
  document.addEventListener('pointerdown', function () { tabbed = false; }, true);
  document.addEventListener('focusin', function (e) { if (!tabbed && e.target.classList.contains('skip-link')) e.target.blur(); });
  document.addEventListener('focusin', function (e) { if (!top()) lastFocus = e.target; });
  document.addEventListener('pointerdown', function (e) { if (!top()) lastFocus = e.target.closest('button, a[href], .pcard') || lastFocus; }, true);
  document.addEventListener('keydown', function (e) {
    var d = top(); if (!d) return;
    if (e.key === 'Escape') { var c = d.querySelector('[data-close]'); if (c) { e.preventDefault(); c.click(); } return; }
    if (e.key !== 'Tab') return;
    var f = focusable(d); if (!f.length) return;
    var last = f[f.length - 1], inside = d.contains(document.activeElement);
    if (e.shiftKey ? !inside || document.activeElement === f[0] : !inside || document.activeElement === last) { e.preventDefault(); (e.shiftKey ? last : f[0]).focus(); }
  });

  // ---- a click on a link that the app handles itself must not reload the page; Enter and Space work on custom controls
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t.matches && t.matches('[role="button"]:not(button), [role="checkbox"]:not(button)')) { e.preventDefault(); t.click(); }
    // arrow keys move between the options of a radio group
    if (/^Arrow/.test(e.key) && t.matches && t.matches('[role="radio"], [role="tab"]')) {
      var g = t.closest('[role="radiogroup"], [role="tablist"]'); if (!g) return;
      var r = Array.prototype.filter.call(g.querySelectorAll('[role="radio"], [role="tab"]'), function (x) { return !x.disabled; }), i = r.indexOf(t);
      var n = r[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : r.length - 1)) % r.length];
      if (n) { e.preventDefault(); n.focus(); if (t.matches('[role="radio"]')) n.click(); }
    }
    var c = t.closest && t.closest('.carousel');
    if (c && t === c && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); slide(e.key === 'ArrowRight' ? 1 : -1); }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) { e.preventDefault(); var t = document.getElementById(a.getAttribute('href').slice(1)); if (t && a.classList.contains('skip-link')) t.focus(); }
    var k = e.target.closest && e.target.closest('[data-copy]');
    if (k && navigator.clipboard) navigator.clipboard.writeText(k.getAttribute('data-copy').replace('{origin}', location.origin));
    var s = e.target.closest && e.target.closest('[data-scroll]');
    if (s) slide(parseInt(s.getAttribute('data-scroll'), 10));
    if (e.target.closest && e.target.closest('[data-print]')) window.print();
  }, true);

  // ---- carousel
  function carousel() { return document.querySelector('.carousel'); }
  function cards(c) { return c.querySelectorAll('.pcard'); }
  function step(c) { var k = cards(c); return k.length > 1 ? k[1].offsetLeft - k[0].offsetLeft : c.clientWidth; }
  function slide(by) { var c = carousel(); if (c) c.scrollBy({ left: step(c) * by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function setHtml(e, h) { if (e.innerHTML !== h) e.innerHTML = h; }
  function syncCarousel() {
    var c = carousel(), n = c ? cards(c).length : 0; if (!n) return;
    var s = step(c), max = c.scrollWidth - c.clientWidth, start = c.scrollLeft <= 2, end = c.scrollLeft >= max - 2;
    var visible = Math.max(1, Math.floor((c.clientWidth + 20) / s)), first = end ? n - visible : Math.round(c.scrollLeft / s), last = Math.min(n, first + visible);
    c.classList.toggle('not-start', !start); c.classList.toggle('at-end', end);
    document.querySelectorAll('[data-scroll]').forEach(function (b) { b.disabled = b.getAttribute('data-scroll') === '-1' ? start : end; });
    document.querySelectorAll('[data-pos]').forEach(function (e) { setHtml(e, '<b>' + pad(first + 1) + (e.getAttribute('data-pos') === 'phone' ? '' : '–' + pad(last)) + '</b> / ' + pad(n)); });
    var dots = ''; for (var i = 0; i < n; i++) dots += '<i class="' + (i >= first && i < last ? 'on' : '') + '"></i>';
    document.querySelectorAll('[data-pager]').forEach(function (e) { setHtml(e, dots); });
  }
  document.addEventListener('scroll', function (e) { if (e.target.classList && e.target.classList.contains('carousel')) syncCarousel(); }, { capture: true, passive: true });
  addEventListener('resize', syncCarousel);

  // ---- a log follows its last line, unless the reader has scrolled up
  function syncLogs() {
    document.querySelectorAll('[data-follow]').forEach(function (l) {
      if (l.scrollHeight === l._h) return;
      if (l._h === undefined || l.scrollTop + l.clientHeight >= l._h - 24) l.scrollTop = l.scrollHeight;
      l._h = l.scrollHeight;
    });
  }

  // ---- the terminal on the home page types its command once per visit
  try { if (sessionStorage.getItem('gp-typed')) document.documentElement.classList.add('typed'); } catch (e) { /* storage is off: it types again */ }
  function markTyped() { if (document.querySelector('.typing')) try { sessionStorage.setItem('gp-typed', '1'); } catch (e) { /* see above */ } }

  // ---- error screens: falling code, the folded stack trace, trying the failed page again
  var RAIN = ['git checkout menu', 'oven.bake({ temp: 850 })', 'const dough = await ferment(48)', 'npm install toppings', 'git pull origin crust', 'while (hungry) { order(); }', 'SELECT * FROM pizzas', 'git revert MX-1025'];
  setInterval(function () {
    var r = document.querySelector('[data-rain]'); if (!r || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var all = RAIN.concat(r.getAttribute('data-rain')), d = 6 + Math.random() * 8, s = document.createElement('span');
    s.textContent = all[Math.floor(Math.random() * all.length)]; s.style.left = Math.random() * 100 + '%'; s.style.animationDuration = d + 's';
    r.appendChild(s); setTimeout(function () { s.remove(); }, d * 1000);
  }, 900);
  document.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('[data-more]');
    if (m) { m.closest('[data-trace]').classList.remove('collapsed'); m.hidden = true; }
    var r = e.target.closest && e.target.closest('[data-retry]');
    if (r) { r.disabled = true; var to = '/p/home'; try { to = sessionStorage.getItem('gp-failed') || to; } catch (x) { /* storage is off */ } location.assign(to); }
  });

  // ---- the client's own error dialogs never reach the guest: a lost connection becomes a toast, anything else the error screen
  var lostConnection = 0;
  function notice(kind, role, icon, text) {
    if (document.querySelector('.toast.' + kind.split(' ').pop())) return;
    var box = document.querySelector('.toasts') || document.body, t = document.createElement('div');
    t.className = 'toast ' + kind; t.setAttribute('role', role);
    t.innerHTML = '<span class="ms md" aria-hidden="true">' + icon + '</span><span></span><button type="button" class="toast-x" aria-label="Close notification"><span class="ms sm" aria-hidden="true">close</span></button>';
    t.children[1].textContent = text;
    t.querySelector('button').onclick = function () { t.remove(); };
    box.appendChild(t);
  }
  function offlineToast() { notice('error offline', 'alert', 'error', 'CONNECTION_LOST // The action could not be sent. Nothing was changed. Try again when the connection is back.'); }
  function staticError() {
    if (document.querySelector('.scr-static')) return;
    var e = document.createElement('div'); e.className = 'screen grid-bg scr-static'; e.setAttribute('role', 'alert');
    e.innerHTML = '<main class="err-page"><div class="err-wrap"><h1 class="flush"><span class="err-code">ERROR 500</span><span class="t-h1 err-title">SEG_FAULT</span></h1><p class="t-body-long">Something went wrong on our side. Your manifest and orders are safe. Try again in a moment.</p><button type="button" class="btn btn-primary" data-retry="true" aria-label="Try again">RETRY_DEPLOYMENT</button></div></main>';
    document.body.appendChild(e);
  }
  function syncClientDialogs() {
    var d = document.querySelector('.mx-dialog, .modal-dialog.mx-dialog-error'); if (!d || d._seen) return;
    d._seen = true;
    if (Date.now() - lostConnection < 15000 || !navigator.onLine) { var b = d.querySelector('button'); if (b) b.click(); offlineToast(); return; }
    // the error page itself does not open (no session, server gone): a fixed screen, and no further attempts until the guest asks
    if (/\/error/.test(location.pathname + location.hash)) { staticError(); return; }
    try { sessionStorage.setItem('gp-failed', location.pathname + location.search); } catch (x) { /* storage is off */ }
    location.assign('/p/error');
  }

  // ---- focus the first field with an error after a refused form
  var errorShown = null;
  function syncErrors() {
    var s = document.querySelector('[data-error-summary]'), run = s ? s.getAttribute('data-error-summary') : null;
    if (run === errorShown) return;
    errorShown = run;
    // the marks on the fields may arrive a moment after the summary
    if (run) setTimeout(function () { var f = document.querySelector('.field.invalid input'); if (f) f.focus(); }, 150);
  }

  // ---- text boxes get the attributes that a Mendix text box has no property for
  function syncFields() {
    document.querySelectorAll('[data-field]').forEach(function (f) {
      var i = f.querySelector('input, textarea'); if (!i) return;
      var id = f.getAttribute('data-field'), bad = f.classList.contains('invalid');
      if (i.id !== 'f-' + id) i.id = 'f-' + id;
      // not the type of the input: Mendix sets it back on every render, and each change loses the selection of who is typing
      if (f.dataset.type) { i.setAttribute('inputmode', f.dataset.type); i.setAttribute('autocapitalize', 'off'); i.setAttribute('spellcheck', 'false'); }
      if (f.dataset.ac) i.setAttribute('autocomplete', f.dataset.ac);
      if (f.dataset.req) i.setAttribute('aria-required', 'true');
      if (bad) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'e-' + id); } else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
    });
    document.querySelectorAll('input[data-origin]').forEach(function (i) { i.value = location.origin + i.getAttribute('data-origin'); });
  }
  document.addEventListener('click', function (e) {
    var l = e.target.closest && e.target.closest('[data-focus]'), t = l && document.getElementById('f-' + l.getAttribute('data-focus'));
    if (t) { e.preventDefault(); t.focus(); }
  });

  // ---- countdowns tick between two refreshes; every refresh brings new seconds
  function mmss(s) { s = Math.max(0, Math.round(s)); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); }
  function tick() {
    document.querySelectorAll('[data-countdown]').forEach(function (e) {
      var key = e.getAttribute('data-asof') + '/' + e.getAttribute('data-countdown');
      if (e._key !== key) { e._key = key; e._end = Date.now() + 1000 * e.getAttribute('data-countdown'); }
      var t = mmss((e._end - Date.now()) / 1000), n = document.createTreeWalker(e, NodeFilter.SHOW_TEXT).nextNode();
      if (n && n.nodeValue !== t) n.nodeValue = t;
    });
  }
  setInterval(tick, 250);

  // ---- an action that changes data runs once: its button is busy until the server has answered
  var pending = 0, slow = null, lastBegan = 0, lastEnded = 0;
  function began() { pending++; lastBegan = Date.now(); if (!slow) slow = setTimeout(function () { document.documentElement.classList.add('is-waiting'); }, 1000); }
  function ended() {
    pending = Math.max(0, pending - 1); lastEnded = Date.now(); if (pending) return;
    clearTimeout(slow); slow = null; document.documentElement.classList.remove('is-waiting');
    document.querySelectorAll('[aria-busy="true"]').forEach(function (b) { b.removeAttribute('aria-busy'); });
  }
  var realFetch = window.fetch;
  window.fetch = function () { began(); var p = realFetch.apply(this, arguments); p.then(ended, function () { lostConnection = Date.now(); ended(); }); return p; };
  var realSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function () { began(); this.addEventListener('loadend', ended, { once: true }); return realSend.apply(this, arguments); };
  var lastClick = 0, passing = false;
  // a click on a button ends the typing in a text box; the client sends that text a moment after the click
  var typed = false, lastEdit = 0;
  document.addEventListener('input', function () { typed = true; }, true);
  document.addEventListener('focusout', function () { if (typed) { typed = false; lastEdit = Date.now(); } }, true);
  // an answer still has to be handled when it has just arrived
  function busy() { return pending || Date.now() - lastEnded < 100 || Date.now() - lastClick < 200 || Date.now() - lastEdit < 150; }
  function whenIdle(target, since) {
    if (busy() && Date.now() - since < 5000) { setTimeout(function () { whenIdle(target, since); }, 50); return; }
    var b = find(target); if (!b) return;
    b.removeAttribute('aria-busy'); passing = true; b.click(); passing = false;
  }
  // every choice in the configurator and the checkout builds on the one before, so quick clicks wait for their turn
  var turns = [], turnStarted = 0;
  // a click has had its turn once its requests are answered and handled, or when it made none
  function turnOver() {
    var now = Date.now(); if (now - turnStarted > 5000) return true;
    return !pending && now - lastEdit > 150 && (lastBegan >= turnStarted ? now - lastEnded > 60 : now - turnStarted > 300);
  }
  function nextTurn() {
    if (!turns.length) return;
    if (!turnOver()) { setTimeout(nextTurn, 20); return; }
    var t = turns.shift(), b = t.node.isConnected ? t.node : find(t.target);
    turnStarted = Date.now();
    if (b && !b.disabled) { passing = true; b.click(); passing = false; }
    setTimeout(nextTurn, 20);
  }
  document.addEventListener('click', function (e) {
    var b = !passing && e.target.closest && e.target.closest('.conf button, .co button:not([data-busy])'); if (!b) return;
    if (!turns.length && turnOver()) { turnStarted = Date.now(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
    turns.push({ node: b, target: describe(b) }); if (turns.length === 1) nextTurn();
  }, true);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-busy]'); if (!b) { lastClick = Date.now(); return; }
    if (b.getAttribute('aria-busy') === 'true') { e.preventDefault(); e.stopImmediatePropagation(); return; }
    // a choice made just before is saved first, so that the action sees it (a test card and then Execute, for example)
    if (b.hasAttribute('data-after') && !passing && busy()) {
      e.preventDefault(); e.stopImmediatePropagation(); b.setAttribute('aria-busy', 'true');
      whenIdle(describe(b), Date.now()); return;
    }
    b.setAttribute('aria-busy', 'true');
    setTimeout(function () { if (!pending) b.removeAttribute('aria-busy'); }, 400);
  }, true);

  // ---- a cart ends with its session: the browser remembers that there was one, and says so when the guest comes back to an empty cart
  var known = null;
  function syncSession() {
    var b = document.querySelector('[data-session]'), code = b && b.getAttribute('data-session'), count = b ? +b.getAttribute('data-cart') || 0 : 0;
    if (!code || known === code + '/' + count) return;
    var first = known === null, old = null; known = code + '/' + count;
    try { old = JSON.parse(localStorage.getItem('gp-cart')); localStorage.setItem('gp-cart', JSON.stringify({ code: code, count: count })); } catch (e) { return; /* storage is off */ }
    if (first && old && old.code !== code && old.count > 0 && !count) notice('info lost-cart', 'status', 'info', 'Your session expired, so your manifest is empty again. Orders you placed are still there: use your tracking link, or git log --grep.');
  }

  var due = false;
  // the client puts the application title before a page title, also when there is none
  function syncTitle() { if (document.title.indexOf('- ') === 0) document.title = document.title.slice(2); }
  function sync() { due = false; syncTitle(); syncSession(); syncDialog(); syncCarousel(); syncLogs(); markTyped(); syncFields(); syncClientDialogs(); syncErrors(); tick(); }
  new MutationObserver(function () { if (!due) { due = true; requestAnimationFrame(sync); } }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-error-summary', 'class', 'data-countdown', 'data-origin', 'data-session', 'data-cart'] });
})();
