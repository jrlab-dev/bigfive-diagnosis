(async () => {
  const box = document.getElementById('ad-choice');
  const path = location.pathname;
  if (!box || !/^\/(en|zh-tw)\/(?:tests\/|30\/|120\/)?$/.test(path) ||
      location.search || location.hash || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  const tw = path.startsWith('/zh-tw/');
  const key = 'bf_display_v1';
  let saved;
  try {
    saved = localStorage.getItem(key);
    const response = await fetch('/cdn-cgi/trace', {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'});
    if (!response.ok || !/^loc=(TW|JP|HK|SG|AU|NZ|CA|US)$/m.test(await response.text())) return;
  } catch { return; }
  if (!box.isConnected) return;
  const [title, notice, more, no, yes, change, stop, label] = ['title','notice','more','no','yes','change','stop','label'].map(k => box.dataset[k]);
  const style = document.createElement('style');
  style.textContent = `
    #ad-choice:empty{display:none}
    #ad-choice{position:relative;isolation:isolate;clear:both;box-sizing:border-box;max-width:660px;margin:40px auto;text-align:center;font:14px/1.6 system-ui,sans-serif}
    #ad-choice .bf-preferences{padding:16px;border-radius:16px;background:#f4f2fc;color:#383450;text-align:left}
    #ad-choice p{font:inherit;color:inherit;margin:6px 0}
    #ad-choice a{color:#503790;text-decoration:underline}
    #ad-choice button{display:inline-block;box-sizing:border-box;width:auto;min-height:44px;margin:0;padding:6px 12px;background:transparent;border:1px solid currentColor;border-radius:12px;color:inherit;cursor:pointer;font:inherit;box-shadow:none}
    #ad-choice .pair{margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px}
    #ad-choice .bf-unit{margin:0 auto 40px;font-size:12px}
  `;
  document.head.append(style);
  function choose(value) {
    try { localStorage.setItem(key, value); } catch { return; }
    if (value === 'yes') show();
    else declined();
  }
  function options() {
    box.innerHTML = `<div class="bf-preferences"><div style="font-weight:700">${title}</div><p>${notice}</p><a target="_blank" rel="noopener noreferrer" href="https://policies.google.com/technologies/partner-sites?hl=${tw?'zh-TW':'en'}">${more}</a><div class="pair"><button type="button">${no}</button><button type="button">${yes}</button></div></div>`;
    const buttons = box.querySelectorAll('button');
    buttons[0].onclick = () => choose('no');
    buttons[1].onclick = () => choose('yes');
  }
  function declined() {
    box.innerHTML = `<button type="button">${change}</button>`;
    box.firstChild.onclick = options;
  }
  function show() {
    const client = 'ca-pub-3383521071468015';
    box.innerHTML = `<div class="bf-unit">${label}<ins class="adsbygoogle" style="display:block" data-ad-client="${client}" data-ad-slot="${tw?'3206852764':'5835876374'}" data-ad-format="horizontal" data-full-width-responsive="false"></ins></div><button type="button">${stop}</button>`;
    box.lastChild.onclick = () => {
      box.firstChild.remove();
      try { localStorage.setItem(key,'no'); } catch { box.remove(); return; }
      location.reload();
    };
    const queue = window.adsbygoogle = window.adsbygoogle || [];
    queue.requestNonPersonalizedAds = 1;
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
    script.onload = () => { if (box.isConnected) window.adsbygoogle.push({}); };
    script.onerror = () => box.querySelector('.bf-unit')?.remove();
    document.head.append(script);
  }
  window.addEventListener('storage', e => {
    if (box.isConnected && (!e.key || e.key === key) && e.newValue !== 'yes') location.reload();
  });
  if (saved === 'yes') show();
  else if (saved === 'no') declined();
  else options();
})();
