/* クロス予告カード（2026-08-03・気づかせ計画 柱①）
 * 単発診断の結果ページに、その人の実データで「クロス分析の入り口」を1枚見せる。
 * 文言は無料クロス（cross-att-texts.js）の既存文の書き出しを流用＝新規執筆なし。
 * 3状態：①BF＋該当文あり=書き出しチラ見せ ②BFありだが該当文なし=総合レポート案内 ③BF未受診=BFへの誘い
 * 計測：cross_teaser_view / cross_teaser_click（端末1回・dev_nocount対応） */
(function () {
  'use strict';

  var PAGE = (location.pathname.split('/').pop() || '').replace(/\?.*$/, '');

  function safe(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function count(name) {
    try {
      if (localStorage.getItem('dev_nocount') === '1') return;
      if (localStorage.getItem('counted_' + name) === '1') return;
      localStorage.setItem('counted_' + name, '1');
      fetch('/count/hit?e=' + name, { method: 'POST', keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  /* ビッグファイブ（report.htmlと同じ読み方・レベル分け） */
  function getBF() {
    var list = safe('bigfive_my_results') || [];
    if (!list.length) return null;
    var idx = Math.max(0, Math.min(parseInt(localStorage.getItem('bigfive_active_my_index'), 10) || 0, list.length - 1));
    var s = (list[idx] || {}).scores || {};
    function level(v) { if (!v) return 'mid'; if (v >= 4) return 'high'; if (v <= 2) return 'low'; return 'mid'; }
    return { O: level(s.O), C: level(s.C), E: level(s.E), A: level(s.A), N: level(s.N) };
  }

  function dlv(v) { return v >= 60 ? 'high' : (v < 40 ? 'low' : ''); }

  /* ページごとの候補選び（report.htmlの無料クロス選抜と同じ条件） */
  var PICKERS = {
    'attachment.html': function (CA, lv) {
      var r = safe('attachment_result'); if (!r || !r.typeKey) return null;
      return {
        cands: (CA.cuts || []).filter(function (c) { return c.type === r.typeKey && lv[c.factor] === c.dir; }),
        soron: (CA.soron || {})[r.typeKey]
      };
    },
    'hsp.html': function (CA, lv) {
      var r = safe('hsp_result'); var t = r && r.scores ? r.scores.total : null; if (t == null) return null;
      var l = t >= 34 ? 'high' : (t <= 19 ? 'low' : ''); if (!l) return { cands: [], soron: null };
      return {
        cands: (CA.hspcuts || []).filter(function (c) { return c.hsp === l && lv[c.factor] === c.dir; }),
        soron: (CA.hsp_soron || {})[l]
      };
    },
    'impostor.html': function (CA, lv) {
      var r = safe('impostor_result'); if (!r || r.severityLevel !== 'high') return null;
      return {
        cands: (CA.impcuts || []).filter(function (c) { return c.imp === 'high' && lv[c.factor] === c.dir; }),
        soron: CA.imp_soron
      };
    },
    'eq.html': function (CA, lv) {
      var r = safe('eq_result'); if (!r || (!r.level && !r.weakest)) return null;
      return {
        cands: (CA.eqcuts || []).filter(function (c) { return c.eq === r.level && lv[c.factor] === c.dir; }),
        soron: CA.eq_soron
      };
    },
    'dark-triad.html': function (CA, lv) {
      var r = safe('dark_triad_result'); var s = r && r.scores; if (!s) return null;
      var mine = { narc: dlv(s.nPct), mach: dlv(s.mPct), psy: dlv(s.pPct) };
      return {
        cands: (CA.dtcuts || []).filter(function (c) { return mine[c.dt] === c.lvl && lv[c.factor] === c.dir; }),
        soron: CA.dt_soron
      };
    },
    'locus.html': function (CA, lv) {
      var r = safe('locus_result'); if (!r || !r.type) return null;
      var cands = (CA.locuscuts || []).filter(function (c) { return c.locus === r.type && lv[c.factor] === c.dir; });
      var m = safe('mindset_result');
      if (m && m.type) cands = cands.concat((CA.lm || []).filter(function (c) { return c.locus === r.type && c.mind === m.type; }));
      return { cands: cands, soron: CA.locus_soron };
    },
    'mindset.html': function (CA, lv) {
      var r = safe('mindset_result'); if (!r || !r.type) return null;
      var cands = (CA.mindcuts || []).filter(function (c) { return c.mind === r.type && lv[c.factor] === c.dir; });
      var l = safe('locus_result');
      if (l && l.type) cands = cands.concat((CA.lm || []).filter(function (c) { return c.mind === r.type && c.locus === l.type; }));
      return { cands: cands, soron: CA.mind_soron };
    },
    'sdt.html': function (CA, lv) {
      var r = safe('sdt_result'); if (!r || !r.strongest) return null;
      /* 3つとも満たされにくい（いちばん上も4未満）ときは、report.html の sdtStrongestMet と同じく
         「満たされている欲求」前提の文を出さない。総合レポートにも続きが出ないので、カードごと出さない（2026-12-17）。
         scores が無い古い保存は今までどおり */
      var sc = r.scores;
      if (sc && typeof sc === 'object') {
        var v = ['autonomy', 'competence', 'relatedness'].map(function (k) { return Number(sc[k]); }).filter(isFinite);
        if (v.length && Math.max.apply(null, v) < 4) return null;
        /* 3つとも同点（4以上）は、sdt.html の allSame と同じく特定の欲求を取り上げない */
        if (v.length === 3 && v.every(function (x) { return Math.abs(x - v[0]) < 1e-9; })) return null;
      }
      return {
        cands: (CA.sdtcuts || []).filter(function (c) { return c.sdtk === r.strongest && lv[c.factor] === c.dir; }),
        soron: CA.sdt_soron
      };
    },
    'love.html': function (CA, lv) {
      var r = safe('love_result'); if (!r || !r.mainStyle) return null;
      return {
        cands: (CA.lovecuts || []).filter(function (c) { return c.lovek === r.mainStyle && lv[c.factor] === c.dir; }),
        soron: CA.love_soron
      };
    },
    'schwartz.html': function (CA, lv) {
      var r = safe('schwartz_result'); if (!r) return null;
      return { cands: [], soron: null }; /* 価値観の無料クロス文は無し＝総合レポート案内 */
    },
    'hexaco.html': function (CA, lv) {
      var r = safe('hexaco_result'); var h = r && r.scores ? r.scores.H : null;
      if (typeof h !== 'number') return null;
      var l = h >= 4.0 ? 'high' : (h < 2.5 ? 'low' : ''); if (!l) return { cands: [], soron: null };
      return {
        cands: (CA.hexcuts || []).filter(function (c) { return c.hexh === l && lv[c.factor] === c.dir; }),
        soron: CA.hex_soron
      };
    },
    'riasec.html': function (CA, lv) {
      var r = safe('riasec_result'); var code = r && r.scores ? r.scores.code : '';
      var t = code ? String(code).charAt(0) : ''; if (!t || 'RIASEC'.indexOf(t) < 0) return null;
      return {
        cands: (CA.ricuts || []).filter(function (c) { return c.ri === t && lv[c.factor] === c.dir; }),
        soron: CA.ri_soron
      };
    }
  };

  if (!PICKERS[PAGE]) return;

  /* 掛け合わせ（クロス分析）の鍵（2026-11-14）：受けるのは無料、ビッグファイブとのつながりはカードの枚数で開く */
  var CROSS_ID = { 'love.html': 'love', 'impostor.html': 'impostor', 'attachment.html': 'attachment',
    'mindset.html': 'mindset', 'hexaco.html': 'hexaco', 'eq.html': 'eq', 'locus.html': 'locus' };
  function crossLeft() {
    var id = CROSS_ID[PAGE];
    if (!id || typeof isCrossUnlocked !== 'function') return 0;
    try {
      if (isCrossUnlocked(id)) return 0;
      return Math.max(1, getRequiredCards(id) - getCardCount());
    } catch (e) { return 0; }
  }

  function esc(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* 書き出しの切り出し：最初の段落から、100字以内で最後の「。」まで（短すぎるときは92字＋…） */
  function preview(body) {
    var p = String(body).split('\n\n')[0];
    if (p.length <= 100) return p;
    var head = p.slice(0, 100);
    var cut = head.lastIndexOf('。');
    if (cut >= 40) return head.slice(0, cut + 1);
    return p.slice(0, 92) + '…';
  }

  /* 診断ごとのビッグファイブ未受診向け案内（2026-12-29。クロス分析あり対象時のみ使用） */
  var INVITE_COPY = {
    'dark-triad.html': 'この結果と<b>ビッグファイブ診断</b>を掛け合わせると、人との関わり方の傾向を総合レポートで読めるようになります（結果の組み合わせによって表示されます）。',
    'love.html': '恋愛スタイルと<b>ビッグファイブ診断</b>をあわせて見ると、相性やつまずきやすい場面の背景まで整理しやすくなります。',
    'hsp.html': 'HSPの傾向と<b>ビッグファイブ診断</b>を掛け合わせると、疲れやすい場面と活かし方を総合レポートで読めるようになります（結果の組み合わせによって表示されます）。',
    'attachment.html': '愛着スタイルと<b>ビッグファイブ診断</b>をあわせて見ると、人との距離感のくせや安心しやすい関わり方が見えてきます。',
    'impostor.html': 'この結果と<b>ビッグファイブ診断</b>をあわせて見ると、自分を過小評価しやすい背景と対処のヒントが見えてきます。',
    'mindset.html': 'マインドセットと<b>ビッグファイブ診断</b>をあわせて見ると、伸びやすい学び方や向いている環境が見えてきます。',
    'riasec.html': '職業興味と<b>ビッグファイブ診断</b>をあわせて受けると、総合レポートでクロス分析を読めるほか、カード3枚以上で26職種のキャリア統合分析も開きます。',
    'hexaco.html': 'HEXACOの正直さ・謙虚さ（H因子）と<b>ビッグファイブ診断</b>をあわせて見ると、対人スタイルの特徴がさらに立体的に見えます。',
    'eq.html': 'EQの傾向と<b>ビッグファイブ診断</b>をあわせて見ると、感情の扱い方と性格の強みがつながって見えます。',
    'locus.html': '統制の所在と<b>ビッグファイブ診断</b>をあわせて見ると、行動の切り替え方やストレスへの向き合い方が見えてきます。',
    'sdt.html': '動機タイプと<b>ビッグファイブ診断</b>を掛け合わせると、やる気が続きやすい条件を総合レポートで読めるようになります（結果の組み合わせによって表示されます）。'
  };

  function ensureStyle() {
    if (document.getElementById('crossTeaserStyle')) return;
    var st = document.createElement('style');
    st.id = 'crossTeaserStyle';
    st.textContent = '#crossTeaserCard .ct-label{font-size:.76rem;font-weight:700;letter-spacing:.06em;color:#c4b5fd;margin-bottom:8px;}body.theme-light #crossTeaserCard{background:rgba(245,243,255,0.92) !important;}body.theme-light #crossTeaserCard .ct-label{color:#5b21b6 !important;}';
    document.head.appendChild(st);
  }

  function buildCard(state, quoteHtml) {
    ensureStyle();
    var box = document.createElement('div');
    box.id = 'crossTeaserCard';
    box.setAttribute('style',
      'max-width:640px;width:100%;box-sizing:border-box;margin:18px auto 16px;padding:16px 18px;border:1px solid rgba(139,92,246,.42);' +
      'border-radius:14px;background:rgba(139,92,246,.10);text-align:left;line-height:1.75;');
    var label = '<div class="ct-label">' +
      (state === 'generic' ? '総合レポート' : state === 'invite' ? 'もうひと掘り' : (state === 'locked' ? 'あなた専用のクロス分析（🔒 カードで開く）' : 'あなた専用のクロス分析（無料）')) + '</div>';
    var slug = PAGE.replace(/\.html$/, '');
    var cta;
    if (state === 'locked') {
      cta = '<a href="gacha.html" data-ct="1" style="display:inline-block;margin-top:10px;background:#6d28d9;color:#fff;' +
        'padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:.92rem;">ガチャでカードを集める →</a>';
    } else if (state === 'invite') {
      cta = '<a href="start.html?from=sub_' + encodeURIComponent(slug) + '" data-ct="1" data-ct-invite="1" style="display:inline-block;margin-top:10px;background:#6d28d9;color:#fff;' +
        'padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:.92rem;">ビッグファイブ診断を受ける<span style="white-space:nowrap;">（約2分〜）</span> →</a>';
    } else {
      cta = '<a href="report.html" data-ct="1" style="display:inline-block;margin-top:10px;background:#6d28d9;color:#fff;' +
        'padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:.92rem;">' + (state === 'generic' ? '総合レポートを開く' : '続きを総合レポートで読む（無料）') + ' →</a>';
    }
    box.innerHTML = label + quoteHtml + cta;
    return box;
  }

  /* この診断で、ビッグファイブと組み合わせた無料の文が1つでもありうるか（ビッグファイブの高低を問わず）。
     cuts は high/low のどちらかに向いているので、全部高い・全部低いの2通りで拾えば漏れない */
  var ALL_HIGH = { O: 'high', C: 'high', E: 'high', A: 'high', N: 'high' };
  var ALL_LOW = { O: 'low', C: 'low', E: 'low', A: 'low', N: 'low' };
  function possible(CA) {
    var h = PICKERS[PAGE](CA, ALL_HIGH), l = PICKERS[PAGE](CA, ALL_LOW);
    return !!((h && ((h.cands || []).length || h.soron)) || (l && (l.cands || []).length));
  }

  function render() {
    var area = document.getElementById('resultArea');
    if (!area || !area.offsetParent) return false;           /* 結果がまだ表示されていない */
    var old = document.getElementById('crossTeaserCard');
    if (old && old.parentNode) old.parentNode.removeChild(old); /* 再診断で結果が変わったら、前の予告を消して選び直す（2026-12-17） */

    var CA = window.CROSS_ATT || {};
    var lv = getBF();
    /* この診断の結果が無い・クロス分析の対象外（例：sdt で3つとも満たされにくい）＝ビッグファイブの有無を問わず出さない。
       以前はビッグファイブ未受診だと先に誘いを出し、総合レポートに入らない分析まで「自動で追加されます」と案内していた（2026-12-17） */
    if (!PICKERS[PAGE](CA, lv || ALL_HIGH)) return true;
    var can = possible(CA);
    var card;
    if (!lv) {
      var inviteHtml = can
        ? (INVITE_COPY[PAGE] || 'この結果は、<b>ビッグファイブ診断</b>と掛け合わせると「あなた専用のクロス分析」として総合レポートで読めるようになります。')
        : (PAGE === 'schwartz.html'
            ? '価値観（何を大切にしたいか）と<b>ビッグファイブ診断</b>（ふだんどう動くか）をあわせて見ると、自分らしい選び方が見えてきます。'
            : '<b>ビッグファイブ診断</b>も受けると、自分の性格を5つの面から振り返れます。');
      card = buildCard('invite', '<div style="font-size:.92rem;">' + inviteHtml + '</div>');
    } else {
      var picked = PICKERS[PAGE](CA, lv);
      var left = can ? crossLeft() : 0;
      if (left > 0) {
        card = buildCard('locked',
          '<div style="font-size:.92rem;">この結果とあなたのビッグファイブを重ねた<b>クロス分析</b>は、カードを<b>あと' + left + '枚</b>集めると総合レポートに追加されます。' +
          'カードはガチャやほかの診断で増えます。</div>');
      } else {
        var cands = (picked.cands || []).slice().sort(function (a, b) { return b.total - a.total; });
        var body = cands.length ? cands[0].body : picked.soron;
        if (body) {
          card = buildCard('quote',
            '<div style="font-size:.93rem;opacity:.92;">' + esc(preview(body)) + '</div>' +
            '<div style="font-size:.78rem;opacity:.65;margin-top:6px;">— あなたのビッグファイブとこの診断を重ねた分析の書き出しです</div>');
        } else {
          card = buildCard('generic',
            '<div style="font-size:.92rem;">' + (PAGE === 'schwartz.html' ? 'あなたの価値観と性格の関係を読めます。' : 'ビッグファイブの結果を振り返り、ほかの診断も探せます。') + '</div>');
        }
      }
    }
    /* 結果を読んだ直後・ナビボタン（「トップに戻る」等）の直前に差し込む（2026-12-29） */
    var anchor = area.querySelector('.result-nav, .nav-btns') || area.querySelector('.disclaimer');
    if (anchor && anchor.parentNode === area) area.insertBefore(card, anchor);
    else area.appendChild(card);
    count('cross_teaser_view');
    var a = card.querySelector('a[data-ct]');
    if (a) a.addEventListener('click', function () {
      count('cross_teaser_click');
      if (a.getAttribute('data-ct-invite') === '1') {
        try {
          if (localStorage.getItem('dev_nocount') === '1') return;
          if (typeof window.gtag === 'function') {
            window.gtag('event', 'sub_to_bf_click', { from: PAGE, transport_type: 'beacon' });
          }
        } catch (e) {}
      }
    });
    return true;
  }

  function withData(cb) {
    if (window.CROSS_ATT) return cb();
    var s = document.createElement('script');
    s.src = 'cross-att-texts.js?v=20261217';
    s.onload = cb;
    s.onerror = function () {};
    document.head.appendChild(s);
  }

  /* 結果の表示を見張る。結果が出るたび（「もう一度診断する」のあとも）、保存された結果とビッグファイブが
     前に描いたときと違えば描き直す。前は最初の表示で見張りを止めていたため、再診断しても前の予告が残っていた（2026-12-17） */
  var KEYS = ['attachment_result', 'hsp_result', 'impostor_result', 'eq_result', 'dark_triad_result', 'locus_result',
    'mindset_result', 'sdt_result', 'love_result', 'schwartz_result', 'hexaco_result', 'riasec_result',
    'bigfive_my_results', 'bigfive_active_my_index'];
  function signature() {
    try { return KEYS.map(function (k) { return localStorage.getItem(k) || ''; }).join('\u0001'); } catch (e) { return ''; }
  }
  var drawnSig = null, wasVisible = false, loading = false;
  setInterval(function () {
    var area = document.getElementById('resultArea');
    var visible = !!(area && area.offsetParent);
    if (!visible) { wasVisible = false; return; }
    var sig = signature();
    if (wasVisible && sig === drawnSig) return;
    wasVisible = true;
    if (loading) return;
    loading = true;
    withData(function () {
      loading = false;
      drawnSig = signature();
      render();
    });
  }, 750);
})();
