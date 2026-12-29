(async () => {
  const box = document.getElementById('ad-choice');
  const path = location.pathname;
  const preview = location.search === '?fc=alwaysshow&fctype=gdpr';
  const europe = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' '));
  if (!box || !/^\/(en|zh-tw)\/(?:tests\/|30\/|120\/)?$/.test(path) ||
      (location.search && !preview) || location.hash || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  const tw = path.startsWith('/zh-tw/');
  const key = 'bf_display_v1';
  // ISO country codes for the visitor, independent of the language of the page.
  const us = ['US','PR','GU','VI','AS','MP'];
  const automaticRegions = new Set([
    ...us, 'TW','JP','HK','PK','KH','TL',
    'AU','NZ','FJ','FM','MH','NR','PW','PG','SB','TO','TV','WS',
    'BO','BS','DM','GT','HN','MX','VC','NA'
  ]);
  const optInRegions = new Set(['CA','SG']);
  let region, saved;
  try {
    const response = await fetch('/cdn-cgi/trace', {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'});
    if (!response.ok) return;
    region = (await response.text()).match(/^loc=([A-Z]{2})$/m)?.[1];
    // End the interim rollout before India's DPDP transition in May 2027.
    if (region === 'IN') {
      const serverTime = Date.parse(response.headers.get('date'));
      if (!(serverTime >= Date.UTC(2026,11,23) && serverTime < Date.UTC(2027,4,1))) return;
      automaticRegions.add('IN');
    }
    if (!preview && !europe.has(region) && !automaticRegions.has(region) && !optInRegions.has(region)) return;
    saved = localStorage.getItem(key);
  } catch { return; }
  if (!box.isConnected || (location.search && !preview) || location.hash) return;
  const automatic = automaticRegions.has(region);
  const [title, notice, more, no, yes, change, stop, label] = ['title','notice','more','no','yes','change','stop','label'].map(k => box.dataset[k]);
  const {short, off} = box.dataset;
  const policy = 'https://policies.google.com/technologies/partner-sites?hl=' + (tw ? 'zh-TW' : 'en');
  const style = document.createElement('style');
  style.textContent = `
    #ad-choice:empty{display:none}
    #ad-choice{position:relative;isolation:isolate;clear:both;box-sizing:border-box;max-width:660px;margin:28px auto;padding:0 12px;text-align:center;font:14px/1.6 system-ui,sans-serif}
    #ad-choice .bf-preferences{padding:16px;border-radius:16px;background:#f4f2fc;color:#383450;text-align:left}
    #ad-choice p{font:inherit;color:inherit;margin:6px 0}
    #ad-choice a{color:#503790;text-decoration:underline}
    #ad-choice button{display:inline-block;box-sizing:border-box;width:auto;min-height:44px;margin:0;padding:6px 12px;background:transparent;border:1px solid currentColor;border-radius:12px;color:inherit;cursor:pointer;font:inherit;box-shadow:none}
    #ad-choice .pair{margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px}
    #ad-choice .bf-unit{margin:36px auto;font-size:12px}
    #ad-choice .bf-unit:has(ins[data-ad-status="unfilled"]){display:none}
    #ad-choice summary{cursor:pointer;padding:10px;text-align:center}
    #ad-choice details{border-radius:14px;background:#f4f2fc;color:#383450}
    #ad-choice details[open]{padding-bottom:12px}
    #ad-choice .disclosure{max-width:490px;margin:0 auto;padding:10px 14px;color:#45405a;background:#f5f4fa;border-radius:14px;font-size:13px}
    #ad-choice .disclosure button{margin-top:8px;display:block;margin-inline:auto}
  `;
  document.head.append(style);
  // Use Google's message on these pages. Loading the library alone must not enqueue an ad.
  function europeanMessage() {
    const client = 'ca-pub-3383521071468015';
    const fc = window.googlefc = window.googlefc || {};
    fc.callbackQueue = fc.callbackQueue || [];
    const queue = window.adsbygoogle = window.adsbygoogle || [];
    queue.requestNonPersonalizedAds = 1;
    let sent = false;
    let ready = false;
    let allowed = false;
    const current = () => box.isConnected && !location.hash && !location.search;
    function refresh() {
      if (!allowed || !current()) {
        box.querySelector('.bf-unit')?.remove();
        return;
      }
      // Ensure that visitors can reopen Google's choices before requesting an ad.
      if (sent || preview || typeof window.googlefc.showRevocationMessage !== 'function') return;
      if (!ready) return loadAds();
      sent = true;
      box.insertAdjacentHTML('afterbegin', `<div class="bf-unit">${label}<ins class="adsbygoogle" style="display:block" data-ad-client="${client}" data-ad-slot="${tw?'3206852764':'5835876374'}" data-ad-format="horizontal" data-full-width-responsive="false"></ins></div>`);
      window.adsbygoogle.push({});
    }
    fc.callbackQueue.push({CONSENT_API_READY: () => {
      if (typeof window.__tcfapi !== 'function' || !box.isConnected) return;
      function offerSettings() {
        if (typeof window.googlefc.showRevocationMessage !== 'function' || box.querySelector('button')) return;
        const settings = document.createElement('button');
        settings.type = 'button';
        settings.textContent = box.dataset.eu;
        settings.onclick = () => {
          allowed = false;
          refresh();
          window.googlefc.showRevocationMessage();
        };
        box.append(settings);
        refresh();
      }
      offerSettings();
      fc.callbackQueue.push({CONSENT_DATA_READY: offerSettings});
      window.__tcfapi('addEventListener', 2, (tc, ok) => {
        offerSettings();
        const google = 755;
        const basis = id => {
          const restriction = tc?.publisher?.restrictions?.[id]?.[google];
          if (restriction === 0) return false;
          const consent = tc?.purpose?.consents?.[id] && tc?.vendor?.consents?.[google];
          const interest = tc?.purpose?.legitimateInterests?.[id] && tc?.vendor?.legitimateInterests?.[google];
          if (id === 1) return restriction !== 2 && consent;
          return restriction === 1 ? consent : interest;
        };
        allowed = ok && tc?.gdprApplies === true && tc.cmpStatus === 'loaded' &&
          ['tcloaded','useractioncomplete'].includes(tc.eventStatus) && !!tc.tcString &&
          [1,2,7,9,10].every(basis);
        refresh();
      });
    }});
    // Start the consent manager independently of the ad library.
    const frame = document.createElement('iframe');
    frame.name = 'googlefcPresent';
    frame.hidden = true;
    document.body.append(frame);
    const cmp = document.createElement('script');
    cmp.async = true;
    cmp.referrerPolicy = 'origin';
    cmp.src = 'https://fundingchoicesmessages.google.com/i/pub-3383521071468015?ers=1';
    document.head.append(cmp);
    let loading = false;
    function loadAds() {
      if (loading) return;
      loading = true;
      const loader = document.createElement('script');
      loader.async = true;
      loader.crossOrigin = 'anonymous';
      loader.referrerPolicy = 'origin';
      loader.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
      loader.onload = () => { ready = true; refresh(); };
      document.head.append(loader);
    }
  }
  function choose(value) {
    try { localStorage.setItem(key, value); } catch { return; }
    if (value === 'yes' && europe.has(region)) location.reload();
    else if (value === 'yes') show();
    else declined();
  }
  function options() {
    box.innerHTML = `<div class="bf-preferences"><div style="font-weight:700">${title}</div><p>${notice}</p><a target="_blank" rel="noopener noreferrer" href="${policy}">${more}</a><div class="pair"><button type="button">${no}</button><button type="button">${yes}</button></div></div>`;
    const buttons = box.querySelectorAll('button');
    buttons[0].onclick = () => choose('no');
    buttons[1].onclick = () => choose('yes');
  }
  function declined() {
    box.innerHTML = `<button type="button">${change}</button>`;
    box.firstChild.onclick = options;
  }
  function preferences() {
    box.innerHTML = '<details><summary></summary></details>';
    const settings = box.firstChild;
    settings.firstChild.textContent = title;
    settings.ontoggle = () => { if (settings.open) options(); };
  }
  function show() {
    const client = 'ca-pub-3383521071468015';
    const spanish = ['MX','GT','BO','HN'].includes(region);
    const extra = spanish ? '<p lang="es">Google usa tu dirección IP y cookies o identificadores para limitar la frecuencia de anuncios no personalizados, medir su rendimiento y prevenir fraudes.</p>' : '';
    box.innerHTML = `<div class="bf-unit">${label}<ins class="adsbygoogle" style="display:block" data-ad-client="${client}" data-ad-slot="${tw?'3206852764':'5835876374'}" data-ad-format="horizontal" data-full-width-responsive="false"></ins></div><div class="disclosure">${short} <a href="${policy}" target="_blank" rel="noopener noreferrer">${more}</a>${extra}<button type="button">${off}${spanish?' / Desactivar anuncios':''}</button></div>`;
    if (us.includes(region)) box.querySelector('ins').dataset.restrictDataProcessing = '1';
    box.querySelector('button').onclick = () => {
      box.querySelector('.bf-unit')?.remove();
      try { localStorage.setItem(key,'no'); } catch { box.remove(); return; }
      location.reload();
    };
    const queue = window.adsbygoogle = window.adsbygoogle || [];
    queue.requestNonPersonalizedAds = 1;
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
    script.onload = () => {
      if (box.isConnected && box.querySelector('ins') && !location.hash && !location.search) window.adsbygoogle.push({});
    };
    script.onerror = () => box.querySelector('.bf-unit')?.remove();
    document.head.append(script);
  }
  window.addEventListener('storage', e => {
    if (box.isConnected && (!e.key || e.key === key) && e.newValue !== 'yes') location.reload();
  });
  if (preview) europeanMessage();
  else if (saved === 'no') declined();
  else if (europe.has(region)) europeanMessage();
  else if (saved === 'yes' || (automatic && saved === null)) show();
  else preferences();
})();
