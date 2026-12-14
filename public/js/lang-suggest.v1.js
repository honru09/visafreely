/* Language suggestion (PLAN §4 layer 2): no stored preference ->
   match the browser language against launched locales and offer
   (never force) a switch. Dismissal is remembered.
   Reads suggestData from <script type="application/json" id="vf-suggest-data"> emitted by Base.astro
   from src/i18n/locales.ts + core-paths.json + availability.json (single source of truth, no drift).
   Cache-busted by versioned filename: bump .v1 -> .v2 and update Base.astro src when editing. */
(function () {
  try {
    if (localStorage.getItem('vf_lang')) return;
    if (localStorage.getItem('vf_lang_dismissed')) return;
    var dataEl = document.getElementById('vf-suggest-data');
    if (!dataEl) return;
    var suggestData = JSON.parse(dataEl.textContent || '{}');
    var match = null;
    var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < langs.length && !match; i++) {
      var tag = String(langs[i] || '');
      var low = tag.toLowerCase();
      var cand = null;
      if (low.indexOf('zh') === 0) {
        cand = /tw|hk|mo|hant/.test(low) ? 'zh-hant' : 'zh-hans';
      } else if (low.indexOf('ja') === 0) cand = 'ja';
      else if (low.indexOf('ko') === 0) cand = 'ko';
      else if (low.indexOf('th') === 0) cand = 'th';
      if (cand && suggestData.homes[cand] && suggestData.suggest[cand]) match = cand;
    }
    if (!match) return;
    var bar = document.getElementById('lang-bar');
    if (!bar) return;
    var copy = suggestData.suggest[match];
    bar.querySelector('[data-lb-text]').textContent = copy.text;
    var cta = bar.querySelector('[data-lb-cta]');
    cta.textContent = copy.cta;
    bar.querySelector('[data-lb-close]').setAttribute('aria-label', copy.close);
    bar.hidden = false;
    cta.addEventListener('click', function () {
      try { localStorage.setItem('vf_lang', match); } catch (e) {}
      try { document.cookie = 'vf_lang=' + encodeURIComponent(match) + '; path=/; max-age=31536000; SameSite=Lax'; } catch (e) {}
      var p = location.pathname;
      var hit = suggestData.corePaths.indexOf(p) >= 0;
      if (!hit) {
        for (var j = 0; j < suggestData.hubPrefixes.length; j++) {
          if (p.indexOf(suggestData.hubPrefixes[j]) === 0) { hit = true; break; }
        }
      }
      var target = hit ? '/' + match + (p === '/' ? '/' : p) : '/' + match + '/';
      location.href = target + location.search + location.hash;
    });
    bar.querySelector('[data-lb-close]').addEventListener('click', function () {
      try { localStorage.setItem('vf_lang_dismissed', '1'); } catch (e) {}
      bar.hidden = true;
    });
  } catch (e) {}
})();
