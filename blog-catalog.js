// Keep all links in HTML. Searches stay in this document only.
(() => {
  const el = id => document.getElementById(id);
  const grid = el('cardGrid'), search = el('find-story'), menu = el('themes');
  const labels = {people:'人間関係',love:'恋愛',kids:'子育て',work:'仕事・キャリア',
    worry:'性格の悩み',anohito:'あの人図鑑',knowledge:'診断の知識',diet:'ダイエット',
    feature:'ここだけの話',facet:'深掘り',ai:'AI',daily:'日常の行動',picks:'おすすめ'};
  const quick = Array.from(document.querySelectorAll('[data-topic]'));
  const groups = new Set(['all','latest', ...Object.keys(labels)]);
  const fold = value => value.normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0)-96))
    .replace(/子供|こども/g,'子ども').replace(/ひとみしり/g,'人見知り')
    .replace(/しっと/g,'嫉妬').replace(/かんしゃく/g,'癇癪').replace(/うそ/g,'嘘')
    .replace(/きょうだい|兄妹|姉妹|姉弟/g,'兄弟').replace(/れんあい/g,'恋愛')
    .replace(/びっぐふぁいぶ|big\s*5|big\s*five/g,'びっぐふぁいぶ');
  const cards = Array.from(grid.querySelectorAll('a.card'), node => {
    const d = node.dataset;
    const keys = new Set([d.cat,...(d.topics || '').split(' ').filter(Boolean)]);
    if (keys.has('relationship') || keys.has('anohito')) keys.add('people');
    const tag = node.querySelector('.card-tag');
    if (tag.textContent.includes('子育て')) keys.add('kids');
    if (d.pick === '1') keys.add('picks');
    const text = fold([node.textContent, keys.has('kids') ? '親子 子ども' : '', d.keywords || '',
      ...Array.from(keys, k => labels[k] || '')].join(' ')).replace(/\s+/g,'');
    const main = (d.topics || '').split(' ')[0] || (keys.has('kids') ? 'kids' : d.cat);
    tag.textContent = labels[main] || (main === 'relationship' ? '人間関係' : tag.textContent);
    const date = document.createElement('time');
    date.dateTime = d.date;
    date.textContent = d.date.slice(5).replace('-', ' / ');
    tag.after(date);
    if (d.rank) tag.dataset.place = d.rank + "位";
    if (d.rank) {
      const short = {"rennai-style-6-shurui.html":"「好き」にも6種類ある。あなたの恋愛スタイルは？","ijiru-seikaku-naze.html":"人をいじるのはなぜ？","hanashi-saegiru-hito.html":"人の話を遮るのはなぜ？"}[node.getAttribute("href")];
      if (short) { node.classList.add("has-brief"); const alt=document.createElement("span");alt.className="brief";alt.textContent=short;node.querySelector(".card-title").after(alt); }
    }
    return {node, keys, text, d};
  }).sort((a,b)=> b.d.date.localeCompare(a.d.date));
  const getGroup = () => {
    const key = location.hash.slice(1);
    return groups.has(key) ? key : '';
  };
  let group = getGroup(), limit = 12;
  el('total').textContent = cards.length;
  for (const [key,label] of Object.entries(labels)) {
    const count = cards.filter(c => c.keys.has(key)).length;
    if (count) menu.add(new Option(label+'（'+count+'）',key));
    const btn = quick.find(b => b.dataset.topic === key);
    if (btn) btn.querySelector('span').textContent = count;
  }
  const popular = cards.filter(c => c.d.rank).sort((a,b)=> Number(a.d.rank)-Number(b.d.rank));
  function render(focusNext=false) {
    const words = fold(search.value.trim()).split(/\s+/).filter(Boolean);
    const home = !group && !words.length;
    menu.value = group;
    for (const b of quick) b.setAttribute('aria-pressed', String(group === b.dataset.topic));
    const hits = cards.filter(c =>
      (!group || group === 'all' || (group === 'latest' ? !c.d.job : c.keys.has(group))) &&
      words.every(word => c.text.includes(word)));
    el('popular').hidden = el('recent').hidden = !home;
    el('results').hidden = home;
    el('empty').hidden = !!hits.length;
    el('broaden').hidden = !group || group === 'all';
    el('summary').textContent = (words.length ? '検索結果' : labels[group] || (group === 'latest' ? '新着記事' : '全記事'))+'　'+hits.length+'件';
    el('more').hidden = home || hits.length <= limit;
    el('more').textContent = 'もっと見る（残り'+Math.max(0,hits.length-limit)+'件）';
    const visible = home ? [...popular,...cards.filter(c=>!c.d.job && !c.d.rank).slice(0,8)] : hits.slice(0,limit);
    for (const c of cards) c.node.hidden = true;
    for (const c of visible) {
      const img = c.node.querySelector('img');
      if (!img.getAttribute('src')) img.src = img.dataset.src;
      c.node.hidden = false;
      c.node.classList.toggle('ranked', home && !!c.d.rank);
      grid.append(c.node);
    }
    if (home && popular.length) popular[popular.length-1].node.after(el('recent'));
    if (focusNext) hits[limit-12]?.node.focus({preventScroll:true});
  }
  function choose(key, keep=false) {
    group = key;
    if (!keep) search.value = '';
    limit = 12;
    try { history.replaceState(history.state,'',location.pathname + location.search + (key ? '#'+key : '')); } catch {}
    render();
  }
  quick.forEach(btn => btn.onclick=()=>choose(group===btn.dataset.topic ? '' : btn.dataset.topic));
  menu.onchange=()=>choose(menu.value);
  el('show-all').onclick=()=>{choose('all');el('reset').focus({preventScroll:true})};
  el('show-new').onclick=()=>{choose('latest');el('shelfTitle').focus({preventScroll:true});window.scrollTo(0,0)};
  el('reset').onclick=()=>{choose('');el('shelfTitle').focus({preventScroll:true});window.scrollTo(0,0)};
  el('broaden').onclick=()=>{choose('all',true);el('shelfTitle').focus({preventScroll:true})};
  el('more').onclick=()=>{limit+=12;render(true)};
  search.oninput=()=>{limit=12;render()};
  window.addEventListener('hashchange',()=>choose(getGroup()));
  render();
  document.querySelector('.shelf').classList.add('ready');
})();
