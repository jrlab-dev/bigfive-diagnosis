/* English psychology tests: shared header, analytics consent and footer.
   Ported from the Japanese site's nav.js (light theme). No payments, unlock gates,
   gacha or Japanese navigation. Answers and scores are never sent to analytics. */
(function () {
  var root = '/en/';
  var tests = '/en/tests/';
  var path = location.pathname;
  var onHub = /\/en\/tests\/(index\.html)?$/.test(path);

  var css = `
#globalNav{position:fixed;top:0;left:0;right:0;z-index:9999;background:oklch(0.99 0.005 270 / 0.85);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-bottom:1px solid oklch(0.88 0.02 270 / 0.6);box-shadow:0 2px 20px oklch(0.58 0.22 285 / 0.08);transition:transform .32s cubic-bezier(.4,0,.2,1)}
#globalNav.nav-hidden{transform:translateY(-100%)}
.nav-inner{max-width:860px;margin:0 auto;padding:0 18px;height:52px;display:flex;align-items:center;gap:12px}
.nav-logo{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:oklch(0.52 0.22 285);font-weight:900;font-size:15px;letter-spacing:.02em;white-space:nowrap;flex-shrink:0}
.nav-links{display:flex;gap:2px;margin-left:auto}
.nav-links a{display:inline-flex;align-items:center;gap:4px;padding:6px 11px;border-radius:20px;font-size:13px;color:oklch(0.42 0.03 270);text-decoration:none;white-space:nowrap}
.nav-links a:hover{background:oklch(0.93 0.02 270);color:oklch(0.18 0.02 270)}
.nav-links a.nav-current{background:oklch(0.58 0.22 285 / 0.12);color:oklch(0.48 0.22 285);font-weight:600}
@media(max-width:400px){.nav-inner{padding:0 10px;gap:6px}.nav-links a{padding:6px 7px;font-size:12px}.nav-logo span{display:none}}
body{padding-top:52px!important;font-family:"Noto Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
#enMetrics{position:relative;z-index:2;width:min(92%,560px);margin:24px auto 0;font-size:13px;line-height:1.6;color:oklch(0.42 0.03 270);background:oklch(0.97 0.01 270 / .9);border:1px solid oklch(0.88 0.02 270);border-radius:14px;padding:12px 14px}
#enMetrics a{color:inherit}
#enMetrics div{display:flex;gap:8px;margin-top:8px}
#enMetrics button{flex:1;font:inherit;padding:9px;border-radius:10px;border:1px solid oklch(0.82 0.03 270);background:#fff;color:oklch(0.3 0.03 270);cursor:pointer}
#enMetrics button:only-child{flex:none;padding:6px 12px}
#globalFooter{position:relative;z-index:1;background:oklch(0.94 0.01 270);border-top:1px solid oklch(0.86 0.02 270);padding:16px 20px;margin-top:40px}
.footer-inner{max-width:860px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}
.footer-copy{font-size:13px;color:oklch(0.52 0.03 270)}
.footer-note{flex-basis:100%;font-size:12px;line-height:1.6;color:oklch(0.52 0.03 270)}
.footer-links{display:flex;flex-wrap:wrap;gap:6px 14px}
.footer-links a{font-size:13px;color:oklch(0.42 0.03 270);text-decoration:none;padding:8px 2px}
`;
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var nav = '<nav id="globalNav" aria-label="Site"><div class="nav-inner">' +
    '<a href="' + tests + '" class="nav-logo"><img src="' + tests + 'shared/logo.webp" alt="" width="64" height="64" style="height:28px;width:auto"><span>Big Five</span></a>' +
    '<div class="nav-links">' +
    '<a href="' + tests + '"' + (onHub ? ' class="nav-current" aria-current="page"' : '') + '>All tests</a>' +
    '<a href="' + root + '">Big Five test</a>' +
    '</div></div></nav>';
  document.body.insertAdjacentHTML('afterbegin', nav);

  var footer = '<footer id="globalFooter"><div class="footer-inner">' +
    '<span class="footer-copy">© Jr. Genius</span>' +
    '<div class="footer-links"><a href="' + tests + '">All tests</a><a href="' + root + '">Big Five test</a><a href="' + root + 'guide/">How to read Big Five results</a><a href="' + root + 'privacy.html">Privacy and cookies</a></div>' +
    '<p class="footer-note">Free, no sign-up. These are self-reflection quizzes we adapted from our Japanese site. They are not medical or psychological diagnoses.</p>' +
    '</div></footer>';

  var notice = '<span>Allow Google Analytics cookies to measure visits, traffic sources, location, starts and completions? Analytics receives no answers or scores. The test works either way.</span> ' +
    '<a href="https://policies.google.com/privacy?hl=en" rel="noreferrer" target="_blank">Privacy policy</a>' +
    '<div><button type="button" data-metrics="no">Decline</button><button type="button" data-metrics="yes">Allow</button></div>';
  var panel = document.createElement('aside');
  panel.id = 'enMetrics';
  panel.setAttribute('aria-label', 'Analytics settings');
  panel.innerHTML = notice;

  function mount() {
    document.body.insertAdjacentElement('beforeend', panel);
    document.body.insertAdjacentHTML('beforeend', footer);
  }

  var id = 'G-9DSFS2TYHG';
  var tracking = false;
  function tag() { window.dataLayer.push(arguments); }
  function setMetrics(allow) {
    try { localStorage.setItem('en_analytics', allow ? 'yes' : 'no'); } catch (e) {}
    if (tracking && !allow) {
      window['ga-disable-' + id] = true;
      tag('consent', 'update', { analytics_storage: 'denied' });
      tracking = false;
    }
    if (!allow) {
      panel.innerHTML = '<div><button type="button" data-metrics="change">Analytics off · Change preference</button></div>';
      return;
    }
    panel.innerHTML = '<div><button type="button" data-metrics="no">Withdraw analytics consent</button></div>';
    try {
      if (location.hostname !== 'bigfive.jr-genius.jp' || navigator.webdriver ||
          localStorage.getItem('dev_nocount') === '1' || tracking) return;
      var source = document.referrer ? new URL(document.referrer).origin : '';
      window['ga-disable-' + id] = false;
      window.dataLayer = window.dataLayer || [];
      tag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      tag('js', new Date());
      tag('config', id, { page_location: location.origin + location.pathname, page_referrer: source,
        allow_google_signals: false, allow_ad_personalization_signals: false, cookie_prefix: 'bfen', cookie_path: '/en/' });
      var s = document.createElement('script');
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      s.referrerPolicy = 'origin';
      document.head.appendChild(s);
      tracking = true;
    } catch (e) {}
  }
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-metrics]');
    if (!b) return;
    var v = b.getAttribute('data-metrics');
    if (v === 'change') {
      try { localStorage.removeItem('en_analytics'); } catch (e2) {}
      if (window['ga-disable-' + id]) location.reload(); else panel.innerHTML = notice;
    } else setMetrics(v === 'yes');
  });

  /* Pages call EnSite.measure('start'|'complete'). Only the test id is sent. */
  window.EnSite = {
    measure: function (kind) {
      if (!tracking) return;
      try { tag('event', 'en_test_' + kind, { test_id: document.body.getAttribute('data-test') || 'hub' }); } catch (e) {}
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  try {
    var pref = localStorage.getItem('en_analytics');
    if (pref) setMetrics(pref === 'yes');
  } catch (e) {}

  var navEl = document.getElementById('globalNav'), lastY = window.scrollY;
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    navEl.classList.toggle('nav-hidden', y > 60 && y > lastY);
    lastY = y;
  }, { passive: true });
})();
