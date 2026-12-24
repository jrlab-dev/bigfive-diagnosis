(async () => {
  const box = document.getElementById('ad-choice');
  const path = location.pathname;
  if (!box || !/^\/(en|zh-tw)\/(?:tests\/|30\/|120\/)?$/.test(path) ||
      location.search || location.hash || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  const tw = path.startsWith('/zh-tw/');
  const key = 'bf_display_v1';
  let saved, region;
  try {
    saved = localStorage.getItem(key);
    const response = await fetch('/cdn-cgi/trace', {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'});
    if (!response.ok) return;
    region = (await response.text()).match(/^loc=(TW|JP|HK|SG|AU|NZ|CA|US)$/m)?.[1];
    if (!region) return;
  } catch { return; }
  if (!box.isConnected) return;
  const [title, notice, more, no, yes, change, stop, label] = ['title','notice','more','no','yes','change','stop','label'].map(k => box.dataset[k]);
  const automatic = ['TW','JP','US'].includes(region);
  const {short, info, off} = box.dataset;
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
    #ad-choice details button{margin-top:10px}
  `;
  document.head.append(style);
  function choose(value) {
    try { localStorage.setItem(key, value); } catch { return; }
    if (value === 'yes') show();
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
    box.innerHTML = `<div class="bf-unit">${label}<ins class="adsbygoogle" style="display:block" data-ad-client="${client}" data-ad-slot="${tw?'3206852764':'5835876374'}" data-ad-format="horizontal" data-full-width-responsive="false"></ins></div><details><summary>${short} · ${title}</summary><div class="bf-preferences">${info} <a href="${policy}" target="_blank" rel="noopener noreferrer">${more}</a></div><button type="button">${off}</button></details>`;
    if (region === 'US') box.querySelector('ins').dataset.restrictDataProcessing = '1';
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
    script.onload = () => { if (box.isConnected) window.adsbygoogle.push({}); };
    script.onerror = () => box.querySelector('.bf-unit')?.remove();
    document.head.append(script);
  }
  window.addEventListener('storage', e => {
    if (box.isConnected && (!e.key || e.key === key) && e.newValue !== 'yes') location.reload();
  });
  if (saved === 'no') declined();
  else if (saved === 'yes' || (automatic && saved === null)) show();
  else preferences();
})();
