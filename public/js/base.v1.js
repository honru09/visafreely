/* Base shell & homepage checker behaviors extracted from src/layouts/Base.astro.
   Cache-busted by versioned filename: bump .v1 -> .v2 and update Base.astro src when editing. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header shadow on scroll */
  var header = document.getElementById('site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* reveal on scroll (IntersectionObserver, once).
     All statistics are server-rendered final values and are never
     animated — no frame may ever display a wrong number. */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('inview');
        io.unobserve(en.target);
      });
    }, { threshold: 0.25 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('inview'); });
  }

  /* FAQ accordion */
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var btn = item.querySelector('.faq-q');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* hub filter chips */
  document.querySelectorAll('[data-filter-root]').forEach(function (root) {
    var chips = root.querySelectorAll('.fchip');
    var sections = root.querySelectorAll('[data-status]');
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('on', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var f = chip.getAttribute('data-filter');
        sections.forEach(function (s) {
          s.hidden = !(f === 'all' || s.getAttribute('data-status') === f);
          if (!s.hidden && f !== 'all' && s.tagName === 'DETAILS') s.open = true;
        });
      });
    });
  });

  /* ============ homepage checker (only when #ck-form exists) ============ */
  var form = document.getElementById('ck-form');
  if (!form) return;
  var inP = document.getElementById('ck-passport');
  var inD = document.getElementById('ck-destination');
  var listP = document.getElementById('ck-list-p');
  var listD = document.getElementById('ck-list-d');
  var flagP = document.getElementById('ck-flag-p');
  var flagD = document.getElementById('ck-flag-d');
  var out = document.getElementById('ck-result');
  var swap = document.getElementById('ck-swap');
  // Verified dates arrive per-passport from /verified/<PC>.json
  // (fetched on the first check for that passport) — the full map
  // is no longer inlined into the page (L3 home slimming).
  var VERIFIED = {};
  var vShards = {};
  var vWaiters = {};
  function loadVerifiedShard(pc, cb) {
    if (vShards[pc]) { cb(); return; }
    if (vWaiters[pc]) { vWaiters[pc].push(cb); return; }
    vWaiters[pc] = [cb];
    fetch('/verified/' + pc + '.json')
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (j) {
        for (var k in j) VERIFIED[k] = j[k];
        vShards[pc] = true;
        var ws = vWaiters[pc] || [];
        delete vWaiters[pc];
        ws.forEach(function (f) { f(); });
      });
  }
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return iso;
    return parseInt(m[3], 10) + ' ' + MONTHS[parseInt(m[2], 10) - 1] + ' ' + m[1];
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function flagEmoji(code) {
    if (!/^[A-Za-z]{2}$/.test(code || '')) return '';
    try {
      return String.fromCodePoint.apply(null, code.toUpperCase().split('').map(function (c) { return 127397 + c.charCodeAt(0); }));
    } catch (e) { return ''; }
  }
  function sealSVG(state, size) {
    var uid = 'j' + Math.random().toString(36).slice(2, 8);
    var top = '<path id="' + uid + 't" d="M11.5,48 a36.5,36.5 0 0,1 73,0" fill="none"/>';
    var bot = '<path id="' + uid + 'b" d="M4.8,48 a43.2,43.2 0 0,0 86.4,0" fill="none"/>';
    var center = '<g transform="translate(48 48.8) scale(0.58) translate(-37.2 -32)" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round">'
      + '<rect x="16" y="8" width="32" height="48" rx="6" stroke-width="3.8"/>'
      + '<path d="M21.5 14 V50" stroke-width="2"/>'
      + '<circle cx="34" cy="27.5" r="10.5" stroke-width="2.4"/>'
      + '<ellipse cx="34" cy="27.5" rx="4.2" ry="10.5" stroke-width="2.2"/>'
      + '<path d="M23.5 27.5 H44.5" stroke-width="2.2"/>'
      + '<path class="stamp-check" d="M38 44 L45.5 52.5 L58 39" stroke="var(--check, currentColor)" stroke-width="4.6"/>'
      + '</g>';
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 96 96" fill="none" aria-hidden="true">'
      + '<defs>' + top + bot + '</defs>'
      + '<g transform="rotate(-8 48 48)">'
      + '<circle cx="48" cy="48" r="45" stroke="currentColor" stroke-width="2.6" fill="none"' + (state === 'pending' ? ' stroke-dasharray="5 4"' : '') + '/>'
      + '<circle cx="48" cy="48" r="33.5" stroke="currentColor" stroke-width="1.3" opacity="0.55" fill="none"/>'
      + '<text style="font-family:var(--font);font-size:9.5px;font-weight:700;letter-spacing:2.2px" fill="currentColor"><textPath href="#' + uid + 't" startOffset="50%" text-anchor="middle">VISAFREELY</textPath></text>'
      + '<text style="font-family:var(--font);font-size:9.5px;font-weight:700;letter-spacing:2.2px" fill="currentColor"><textPath href="#' + uid + 'b" startOffset="50%" text-anchor="middle">' + (state === 'verified' ? '· VERIFIED ·' : 'NOT YET VERIFIED') + '</textPath></text>'
      + center
      + '</g></svg>';
  }

  var idx = null;
  var byName = {};
    function normQ(s) {
      return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7a3\u0e00-\u0e7f]/g, '');
    }
    function akaHit(a, qn, prefix) {
      if (!a || !qn) return false;
      var ts = a.split('|');
      for (var k = 0; k < ts.length; k++) {
        var ix = ts[k].indexOf(qn);
        if (prefix ? ix === 0 : ix >= 0) return true;
      }
      return false;
    }

  function attachCombo(input, list, flagEl) {
    var wrap = input.parentElement;
    var active = -1;
    var current = [];
    function close() {
      wrap.classList.remove('open');
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      active = -1;
    }
    function render() {
      var q = input.value.trim().toLowerCase();
      var qn = normQ(q);
      var all = idx.countries;
      var starts = [], contains = [];
      for (var i = 0; i < all.length; i++) {
        var n = all[i].name.toLowerCase();
        if (n.indexOf(q) === 0 || akaHit(all[i].a, qn, true)) starts.push(all[i]);
        else if (q && (n.indexOf(q) >= 0 || akaHit(all[i].a, qn, false))) contains.push(all[i]);
      }
      current = q ? starts.concat(contains) : all;
      if (!current.length) {
        list.innerHTML = '<li class="ck-empty">No country matches — try another spelling.</li>';
      } else {
        list.innerHTML = current.map(function (c, i) {
          return '<li class="ck-option" role="option" id="' + list.id + '-o' + i + '" data-name="' + esc(c.name) + '" aria-selected="false">'
            + '<span class="fl">' + flagEmoji(c.code) + '</span>' + esc(c.name)
            + '<span class="cd">' + esc(c.code) + '</span></li>';
        }).join('');
      }
      wrap.classList.add('open');
      input.setAttribute('aria-expanded', 'true');
      active = -1;
    }
    function setActive(i) {
      var opts = list.querySelectorAll('.ck-option');
      opts.forEach(function (o, j) { o.classList.toggle('active', j === i); });
      active = i;
      if (i >= 0 && opts[i]) { input.setAttribute('aria-activedescendant', opts[i].id); opts[i].scrollIntoView({ block: 'nearest' }); }
      else input.removeAttribute('aria-activedescendant');
    }
    function choose(c) {
      input.value = c.name;
      var f = flagEmoji(c.code);
      flagEl.textContent = f;
      input.classList.toggle('has-flag', !!f);
      close();
    }
    input.addEventListener('input', function () { flagEl.textContent = ''; input.classList.remove('has-flag'); if (idx) render(); });
    input.addEventListener('focus', function () { if (idx) render(); });
    /* A touch-scroll of the list starts with a touch outside the input, which can
       blur it; never let the blur timer close the list mid-gesture. Interaction
       with the list (press or scroll, incl. momentum) keeps refreshing the hold. */
    var holdUntil = 0;
    function hold() { holdUntil = Date.now() + 800; }
    list.addEventListener('pointerdown', hold);
    list.addEventListener('touchstart', hold, { passive: true });
    list.addEventListener('scroll', hold, { passive: true });
    input.addEventListener('blur', function () {
      setTimeout(function deferClose() {
        if (Date.now() < holdUntil) setTimeout(deferClose, 400);
        else close();
      }, 120);
    });
    input.addEventListener('keydown', function (ev) {
      if (!idx) return;
      if (ev.key === 'ArrowDown') { ev.preventDefault(); if (!wrap.classList.contains('open')) render(); setActive(Math.min(active + 1, current.length - 1)); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); setActive(Math.max(active - 1, 0)); }
      else if (ev.key === 'Enter' && wrap.classList.contains('open') && active >= 0 && current[active]) { ev.preventDefault(); choose(current[active]); }
      else if (ev.key === 'Escape') { close(); }
    });
    list.addEventListener('mousedown', function (ev) {
      var li = ev.target.closest ? ev.target.closest('.ck-option') : null;
      if (!li) return;
      ev.preventDefault();
      var name = li.getAttribute('data-name');
      var c = byName[name.toLowerCase()];
      if (c) choose(c);
    });
    return { choose: choose };
  }
  var comboP = null, comboD = null;
  if (swap) {
    swap.addEventListener('click', function () {
      var t = inP.value; inP.value = inD.value; inD.value = t;
      var tf = flagP.textContent; flagP.textContent = flagD.textContent; flagD.textContent = tf;
      inP.classList.toggle('has-flag', !!flagP.textContent);
      inD.classList.toggle('has-flag', !!flagD.textContent);
      swap.classList.toggle('flip');
      inP.focus();
    });
  }
  function resolve(input) {
    var v = input.value.trim().toLowerCase();
    if (!v) return null;
    if (byName[v]) return byName[v];
    var prefix = null, contains = null;
    for (var i = 0; i < idx.countries.length; i++) {
      var n = idx.countries[i].name.toLowerCase();
      if (n.indexOf(v) === 0) { if (prefix) return null; prefix = idx.countries[i]; }
      else if (n.indexOf(v) >= 0 && !contains) contains = idx.countries[i];
    }
    return prefix || contains;
  }
  function doCheck() {
    var pc0 = resolve(inP);
    if (!pc0) { renderCheck(); return; }
    loadVerifiedShard(pc0.code, renderCheck);
  }
  /* KB-18 (2026-11-15): a new result settles in — the container's
     height morphs from the previous result to the new one on the
     site's spring curve instead of snapping open (homepage
     showcase surface only; pair pages untouched). The content
     swaps instantly; only the container height animates, via
     WAAPI, on the --spring curve at the --dur-3 anchor step
     (tokens: KB-16). Reduced motion skips the morph entirely —
     the global CSS rule cannot reach WAAPI, so the `reduce`
     check lives here. Registered as "settle-result" in
     DESIGN-COMPONENTS.md. */
  var settleEase = null, settleMs = 450;
  try {
    var rootCs = getComputedStyle(document.documentElement);
    settleEase = (rootCs.getPropertyValue('--spring') || '').trim() || null;
    var durRaw = (rootCs.getPropertyValue('--dur-3') || '').trim();
    var dur3 = parseFloat(durRaw);
    if (dur3 > 0) settleMs = durRaw.indexOf('ms') >= 0 ? dur3 : (durRaw.indexOf('s') >= 0 ? dur3 * 1000 : dur3);
  } catch (e) {}
  function setResult(html) {
    var prevH = out.hidden ? 0 : out.offsetHeight;
    if (out.getAnimations) out.getAnimations().forEach(function (a) { a.cancel(); });
    out.innerHTML = html;
    out.hidden = false;
    out.style.overflow = 'hidden';
    var newH = out.offsetHeight;
    if (reduce || !out.animate || !settleEase || !newH || newH === prevH) { out.style.overflow = ''; return; }
    var anim = out.animate(
      [{ height: prevH + 'px' }, { height: newH + 'px' }],
      { duration: settleMs, easing: settleEase }
    );
    var clear = function () { out.style.overflow = ''; };
    anim.onfinish = clear;
    anim.oncancel = clear;
    if (anim.finished && anim.finished.then) anim.finished.then(clear, clear);
  }
  function renderCheck() {
    var pc = resolve(inP), dc = resolve(inD);
    if (!pc || !dc) {
      setResult('<div class="verdict-card"><div class="vc-main"><div class="vc-big">Pick both countries from the list</div><div class="vc-sub">Start typing and choose a passport and a destination.</div></div></div>');
      return;
    }
    if (pc.code === dc.code) {
      setResult('<div class="verdict-card"><div class="vc-main"><div class="vc-big">That is your own country</div><div class="vc-sub">No visa is involved — you already live there.</div></div></div>');
      return;
    }
    var row = (idx.rows[pc.code] || []).find(function (r) { return idx.countries[r[0]].code === dc.code; });
    if (!row) { setResult('<div class="verdict-card"><div class="vc-main"><div class="vc-big">No data for this pair</div></div></div>'); return; }
    var code = row[1], days = row[2];
    var verdict = idx.status[code];
    if (code === 'F' && days) verdict = 'Visa free for ' + days + ' days';
    else if (code === 'A' && days) verdict = 'Visa on arrival (up to ' + days + ' days)';
    else if (code === 'E') verdict = 'e-Visa required before travel';
    else if (code === 'T') verdict = 'Electronic travel authorisation required';
    var key = pc.code + ':' + dc.code;
    var CAMPAIGNS = window.__VF_CAMPAIGNS || {};
    var offer = '';
    if (code === 'R' || code === 'E' || code === 'T') {
      var csid = CAMPAIGNS[key];
      var evHref = csid ? 'https://evisas.com/?ref=visafreely&sid=' + csid : 'https://evisas.com/?ref=visafreely';
      var evLabel = code === 'T'
        ? 'File the ' + esc(dc.name) + ' authorisation with eVisas'
        : code === 'E'
          ? 'Apply for the ' + esc(dc.name) + ' e-Visa with eVisas'
          : 'Get the ' + esc(dc.name) + ' visa handled by eVisas';
      offer = ' <a class="btn ghost" data-offer="evisas-checker" href="' + evHref + '" rel="sponsored nofollow noopener" target="_blank">' + evLabel + ' <span class="arr">→</span></a>';
    }
    var vDate = VERIFIED[key];
    var seal = vDate
      ? '<div class="vc-seal" style="color:var(--brand)"><div class="stamp-anim stamp-anim-pulse">' + sealSVG('verified', 96) + '</div><span class="vc-seal-cap"><span class="nw">' + esc(fmtDate(vDate)) + '</span><br/>against an official source</span></div>'
      : '<div class="vc-seal" style="color:#6f6a5e">' + sealSVG('pending', 96) + '<span class="vc-seal-cap">Dataset value —<br/>not yet individually verified</span></div>';
    setResult(
      '<div class="verdict-card enter s-' + code + '">'
      + '<div class="vc-main">'
      + '<p class="vc-route">' + esc(pc.name) + ' passport → ' + esc(dc.name) + '</p>'
      + '<div class="vc-big">' + esc(verdict) + '</div>'
      + '<div class="vc-sub">' + (days ? 'Maximum stay ' + days + ' days' : 'See the full page for stay details') + '</div>'
      + '<p class="vc-actions"><a class="btn" href="/visa/' + pc.slug + '/' + dc.slug + '/">Full requirement page <span class="arr">→</span></a>' + offer + '</p>'
      + '</div>' + seal + '</div>');
  }
  form.addEventListener('submit', function (ev) { ev.preventDefault(); if (idx) doCheck(); });
  fetch('/check.json')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      idx = data;
      idx.countries.forEach(function (c) { byName[c.name.toLowerCase()] = c; });
      comboP = attachCombo(inP, listP, flagP);
      comboD = attachCombo(inD, listD, flagD);
      var chips = document.querySelectorAll('.route-chip');
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          var p = byName[chip.getAttribute('data-p').toLowerCase()];
          var d = byName[chip.getAttribute('data-d').toLowerCase()];
          if (p) comboP.choose(p);
          if (d) comboD.choose(d);
          doCheck();
          out.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
        });
      });
    })
    .catch(function () {
      setResult('<div class="verdict-card"><div class="vc-main"><div class="vc-big">The checker could not load its index</div><div class="vc-sub">Please use the passport pages instead.</div></div></div>');
    });
})();
