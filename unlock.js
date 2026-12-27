'use strict';

// 2026-05-21 00:00:00 JST = 2026-05-20T15:00:00Z
var UNLOCK_DEPLOY_DATE = '2026-05-20T15:00:00.000Z';

var UNLOCK_TABLE = [
  // 2026-11-14：恋愛・インポスター・愛着・マインドセット・HEXACOの5つは「受けるのは無料」。
  // 枚数はそのまま、開くものを「ビッグファイブとの掛け合わせ（総合レポートのクロス分析）」に変えた（TAKE_FREE_IDS）。
  // 理由＝鍵を外した3つ（11/7）で受け終える人が約4倍になった。鍵は受ける前でなく、結果を見たあとの「つながり」に置く。
  { cards:  1, id: 'love',               label: '恋愛スタイル×ビッグファイブのクロス分析', url: 'report.html' },
  // 2026-08-09：総合レポートを8枚→1枚へ（診断を1回受ければ開く）。
  // 理由＝①中身は全部無料コンテンツで、隠す理由が無かった ②「¥980を断った人の出口」として
  // result.htmlから案内している先が、カード8枚未満の人には鍵付きの扉になっていた
  // ③クロス分析は「他の診断を受けた人にしか書けない」ので、カード枚数で隠す必要が無い
  // （未受診の人には「サブ診断を受けるとここに表示されます」という案内文が元から出る作り）
  // loveの後に置いているのは、解放バナーを「恋愛スタイル→総合レポート」の順に出すため
  { cards:  1, id: 'report',             label: '総合レポート',          url: 'report.html' },
  // 2026-11-08：キャリア適性・RIASECは鍵なし（ALWAYS_UNLOCKED_IDS）、キャリア統合分析は35→3枚。
  // 理由＝授業（Chromebook）で来た157台がキャリア適性2台・RIASEC 0台で止まっていた。2つを受けるともらえるコイン2枚でガチャを引けば3枚に届く。
  { cards:  3, id: 'career-integration', label: 'キャリア統合分析',      url: 'career-integration.html' },
  { cards:  4, id: 'impostor',           label: 'インポスター症候群×ビッグファイブのクロス分析', url: 'report.html' },
  { cards:  5, id: 'other-detailed',     label: 'あの人の性格診断 精密版（60問）', url: 'other_quiz.html' },
  { cards:  6, id: 'team',               label: 'チーム相性診断',        url: 'team.html' },
  { cards: 70, id: 'other-detailed2',   label: 'あの人の性格診断 120問相当精密版', url: 'other_quiz.html' },
  // 2026-11-07：鍵の見直し。あの人診断・価値観・ダークトライアドは鍵なし（ALWAYS_UNLOCKED_IDS）へ。
  // 理由＝検索で診断ページがよく表示され、来た人の大半が鍵の画面で止まっていた（初日の人の半分は0〜1枚）。
  // 愛着10→7（総合レポートの「次のおすすめ」の74％が愛着）、RIASEC30→28・統制の所在40→38（あの人の保存件数と同じ枚数で重なっていたため）。
  { cards:  7, id: 'attachment',         label: '愛着スタイル×ビッグファイブのクロス分析', url: 'report.html' },
  { cards: 14, id: 'mindset',            label: 'マインドセット×ビッグファイブのクロス分析', url: 'report.html' },
  { cards: 20, id: 'zukan_s2',           label: 'コレクション Stage 2',   url: 'zukan.html' },
  { cards: 25, id: 'eq',                 label: 'EQ診断',               url: 'eq.html' },
  { cards: 30, id: 'other_limit_30',     label: 'あの人保存30件に拡張',   url: null },
  { cards: 38, id: 'locus',              label: '統制の所在診断',        url: 'locus.html' },
  { cards: 40, id: 'other_limit_40',     label: 'あの人保存40件に拡張',   url: null },
  { cards: 45, id: 'sdt',                label: '動機タイプ診断',        url: 'sdt.html' },
  { cards: 50, id: 'other_limit_50',     label: 'あの人保存50件に拡張',   url: null },
  { cards: 55, id: 'other-dark-triad',   label: 'あの人のダークトライアド診断', url: 'other_dark_triad.html' },
  { cards: 60, id: 'other-attachment',   label: 'あの人の愛着スタイル診断', url: 'other_attachment.html' },
  { cards: 65, id: 'other-eq',           label: 'あの人のEQ診断',          url: 'other_eq.html' },
  { cards: 77, id: 'bigfiveman',         label: 'ビッグファイブマン分析',   url: 'team.html' },
  { cards: 80, id: 'other_limit_70',     label: 'あの人保存70件に拡張',    url: null },
  { cards: 110, id: 'other_limit_85',    label: 'あの人保存85件に拡張',    url: null },
  { cards: 150, id: 'other_limit_100',   label: 'あの人保存100件に拡張',   url: null },
  { cards: 90, id: 'group',             label: 'グループ分けツール',       url: 'group.html' },
  { cards: 100, id: 'zukan_s3',          label: '完全図鑑 Stage 3',      url: 'zukan.html' },
  { cards: 200, id: 'hexaco',            label: 'HEXACO×ビッグファイブのクロス分析', url: 'report.html' },
];

// 常に解放済みのID
var ALWAYS_UNLOCKED_IDS = ['bigfive', 'hsp', 'kodomo', 'other', 'schwartz', 'dark-triad', 'career', 'riasec'];

function isLegacyUser() {
  try { if (localStorage.getItem('bigfive_legacy_user') === 'true') return true; } catch(e) { return false; }
  try {
    var album = JSON.parse(localStorage.getItem('bigfive_album') || '[]');
    var myResults = JSON.parse(localStorage.getItem('bigfive_my_results') || '[]');
    var allData = album.concat(myResults);
    var hasOldData = allData.some(function(r) {
      return r.date && r.date < UNLOCK_DEPLOY_DATE;
    });
    if (hasOldData) {
      localStorage.setItem('bigfive_legacy_user', 'true');
      return true;
    }
  } catch(e) {}
  return false;
}

// 600円で開いた人（2026-10-17）。300枚集めた人と同じく、全ての機能が開く。
// 印は2種類＝①支払いの記録 bigfive_paid（Stripeで支払い済み・返金していない）
// ②有料化の前に「600円で今すぐ開く」を押した人の印 counted_paid_buy_click（その人たちは今後も開いたまま）
function isPaidUser() {
  try { if (localStorage.getItem('counted_paid_buy_click') === '1') return true; } catch(e) { return false; }
  try {
    var r = JSON.parse(localStorage.getItem('bigfive_paid') || 'null');
    return !!(r && typeof r.sid === 'string' && r.sid.indexOf('cs_') === 0 && typeof r.tok === 'string' && !r.refunded);
  } catch(e) { return false; }
}

function getCardCount() {
  try {
    return JSON.parse(localStorage.getItem('bigfive_album') || '[]').length;
  } catch(e) { return 0; }
}

// ===== 600円の案内への入口（2026-12-27）=====
// 総合レポート・マイページ・鍵の画面（EQ・統制の所在・動機タイプ）から、120問版の結果ページの案内（#rep300-ways）へ送る。
// 出すのは、120問版の結果が端末にあり、まだ開いていない人（未購入・300枚未満）だけ。
var REP300_CARDS = 300;
var REP300_GATE_IDS = ['eq', 'locus', 'sdt'];

// 自分の結果（bigfive_my_results）から、いちばん新しい120問版を選ぶ。
// 30項目の点数が1つでも欠けている古い保存データは、結果ページに案内が出ないので対象にしない
function getLatest120Result() {
  var list = [];
  try { list = JSON.parse(localStorage.getItem('bigfive_my_results') || '[]'); } catch (e) { return null; }
  if (!Array.isArray(list)) return null;
  var best = null;
  list.forEach(function(r) {
    if (!r || String(r.version) !== '120' || !/^[1-5]{5}$/.test(String(r.code || '')) || !r.facets) return;
    var fq = '', ok = true;
    ['N', 'E', 'O', 'A', 'C'].forEach(function(fac) {
      for (var i = 1; i <= 6; i++) {
        var v = String(r.facets[fac + i] === undefined || r.facets[fac + i] === null ? '' : r.facets[fac + i]);
        if (!/^[1-5]$/.test(v)) { ok = false; return; }
        fq += v;
      }
    });
    if (!ok || fq.length !== 30) return;
    var at = Date.parse(r.date) || 0;
    if (!best || at > best.at) best = { code: String(r.code), gender: r.gender === 'M' ? 'M' : 'F', facets: fq, at: at };
  });
  return best;
}

// 案内のURL。出さない人には空文字を返す
function getRep300EntryUrl(from) {
  if (isPaidUser() || getCardCount() >= REP300_CARDS) return '';
  var r = getLatest120Result();
  if (!r) return '';
  return 'result.html?code=' + r.code + '&v=120&gender=' + r.gender + '&facets=' + r.facets +
    '&saved=1&from=' + encodeURIComponent(from) + '#rep300-ways';
}

// 控えめな文字リンク。出さない人には空文字を返す
function rep300EntryHtml(from, text, style) {
  var url = getRep300EntryUrl(from);
  if (!url) return '';
  return '<a href="' + url.replace(/&/g, '&amp;') + '" data-rep300-entry="' + from + '" style="text-decoration:underline;text-underline-offset:3px;line-height:1.7;text-wrap:balance;word-break:auto-phrase;' + (style || '') + '">' + text + '</a>';
}

// 別タブでの購入・300枚到達やブラウザ「戻る」後に、出しっぱなしの案内リンクを消す
function refreshRep300Entries() {
  if (!isPaidUser() && getCardCount() < REP300_CARDS) return;
  document.querySelectorAll('a[data-rep300-entry]').forEach(function(el) {
    el.style.display = 'none';
  });
}
window.addEventListener('pageshow', refreshRep300Entries);
window.addEventListener('storage', refreshRep300Entries);

// どの入口から押されたか（nav.js の gtag が、GA4と行動の記録の両方へ送る）
document.addEventListener('click', function(event) {
  var link = event.target && event.target.closest ? event.target.closest('a[data-rep300-entry]') : null;
  if (!link) return;
  try {
    if (localStorage.getItem('dev_nocount') === '1') return;
    if (typeof window.gtag === 'function') window.gtag('event', 'rep300_entry_click', { from: link.getAttribute('data-rep300-entry'), transport_type: 'beacon' });
  } catch (e) {}
});

// 受けるのは無料で、掛け合わせ（クロス分析）だけ枚数で開く診断（2026-11-14）
var TAKE_FREE_IDS = ['love', 'impostor', 'attachment', 'mindset', 'hexaco'];
function isTakeFree(featureId) { return TAKE_FREE_IDS.indexOf(featureId) >= 0; }

// ページ（診断そのもの）が使えるか。受けるのが無料の診断は常に true
function isUnlocked(featureId) {
  if (ALWAYS_UNLOCKED_IDS.indexOf(featureId) >= 0) return true;
  if (isTakeFree(featureId)) return true;
  return isCrossUnlocked(featureId);
}

// ビッグファイブとの掛け合わせ（総合レポートのクロス分析）が開いているか。
// 受けるのが無料の診断も、ここは今までどおりカードの枚数で決まる
function isCrossUnlocked(featureId) {
  if (ALWAYS_UNLOCKED_IDS.indexOf(featureId) >= 0) return true;
  if (isLegacyUser()) return true;
  if (isPaidUser()) return true;
  var count = getCardCount();
  var entry = null;
  for (var i = 0; i < UNLOCK_TABLE.length; i++) {
    if (UNLOCK_TABLE[i].id === featureId) { entry = UNLOCK_TABLE[i]; break; }
  }
  if (!entry) return true;
  return count >= entry.cards;
}

function getNewUnlocks(oldCount, newCount) {
  if (isLegacyUser() || isPaidUser()) return [];
  return UNLOCK_TABLE.filter(function(e) {
    return e.cards > oldCount && e.cards <= newCount;
  });
}

function getRequiredCards(featureId) {
  for (var i = 0; i < UNLOCK_TABLE.length; i++) {
    if (UNLOCK_TABLE[i].id === featureId) return UNLOCK_TABLE[i].cards;
  }
  return 0;
}

function getOtherLimit() {
  if (isLegacyUser() || isPaidUser()) return 100;
  var count = getCardCount();
  if (count >= 150) return 100;
  if (count >= 110) return 85;
  if (count >= 80) return 70;
  if (count >= 50) return 50;
  if (count >= 40) return 40;
  if (count >= 30) return 30;
  if (count >= 1)  return 20;
  // カード0枚でも基本10件（シェアで初めて来た人がすぐ保存できる＝通常運営。
  // こども診断・あの人診断側のMath.max(10,...)下駄と同じ値）
  return 10;
}

// ゲート表示（ロックされたページ用）
function renderGate(featureId) {
  if (isUnlocked(featureId)) return;
  if (document.getElementById('unlock-gate')) return;
  var required = getRequiredCards(featureId);
  var current = getCardCount();
  var remaining = required - current;
  var label = featureId;
  for (var i = 0; i < UNLOCK_TABLE.length; i++) {
    if (UNLOCK_TABLE[i].id === featureId) { label = UNLOCK_TABLE[i].label; break; }
  }
  var pct = required > 0 ? Math.min(100, Math.round(current / required * 100)) : 0;

  var isLight = document.body.classList.contains('theme-light');
  var c = isLight ? {
    bg: 'rgba(248,250,252,0.20)',
    cardBg: '#f8fafc',
    cardShadow: '0 8px 32px rgba(0,0,0,0.18)',
    text: '#1e293b',
    sub: '#475569',
    muted: '#64748b',
    h2: '#1e293b',
    boxBg: 'rgba(139,92,246,0.06)',
    boxBorder: 'rgba(139,92,246,0.2)',
    label: '#6d28d9',
    accent: '#7c3aed',
    barBg: '#e2e8f0',
    backLink: '#94a3b8'
  } : {
    bg: 'rgba(10,14,39,0.20)',
    cardBg: '#0a0e27',
    cardShadow: '0 8px 32px rgba(0,0,0,0.5)',
    text: '#e2e8f0',
    sub: '#94a3b8',
    muted: '#64748b',
    h2: '#e2e8f0',
    boxBg: 'rgba(139,92,246,0.1)',
    boxBorder: 'rgba(139,92,246,0.3)',
    label: '#c4b5fd',
    accent: '#a78bfa',
    barBg: '#1e293b',
    backLink: '#64748b'
  };

  // 少ない枚数で開くもの（QUICK_GATES）は「すぐ開く」ことが伝わるよう、その人の今の状態に合わせた最短ルートを出す（2026-10-22）
  // 鍵の枚数（UNLOCK_TABLE）は変えない。順番は 自分の診断 → ガチャ → あの人診断（あの人診断は鍵なし・2026-11-07）
  if (QUICK_GATES[featureId]) {
    renderQuickGate(featureId, c, current, required);
    return;
  }

  var teamNote = '';
  if (featureId === 'team') {
    teamNote = '<p style="color:' + c.text + ';font-size:0.8rem;margin:0 0 20px 0;line-height:1.6;background:' + c.boxBg + ';border:1px solid ' + c.boxBorder + ';border-radius:10px;padding:12px 14px;text-align:left;">💡 あの人の性格診断をすると、カードが増えるうえに、そのまま「チーム相性診断」のメンバーとしても使えるようになります。</p>';
  }

  var rep300Entry = REP300_GATE_IDS.indexOf(featureId) >= 0
    ? rep300EntryHtml('unlock_' + featureId, '120問版の結果がある方は、600円でまとめて開く方法もあります →', 'display:block;color:' + c.sub + ';font-size:0.8rem;margin:0 0 14px 0;')
    : '';

  document.body.style.overflow = 'hidden';
  var gate = document.createElement('div');
  gate.id = 'unlock-gate';
  gate.innerHTML =
    '<div style="position:fixed;top:52px;left:0;right:0;bottom:0;background:' + c.bg + ';backdrop-filter:none;-webkit-backdrop-filter:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;z-index:9999;padding:24px 20px;text-align:center;font-family:\'Hiragino Sans\',\'Noto Sans JP\',sans-serif;overflow-y:auto;">'
    + '<div style="max-width:340px;width:100%;margin:auto 0;flex-shrink:0;background:' + c.cardBg + ';border-radius:16px;padding:24px 20px;box-shadow:' + c.cardShadow + ';">'
    + '<div style="font-size:2.5rem;margin-bottom:12px;">🔒</div>'
    + '<h2 style="color:' + c.h2 + ';font-size:1.15rem;margin-bottom:16px;line-height:1.5;">' + label + '</h2>'
    + '<div style="background:' + c.boxBg + ';border:1px solid ' + c.boxBorder + ';border-radius:12px;padding:16px;margin-bottom:20px;text-align:left;">'
    + '<p style="color:' + c.label + ';font-size:0.85rem;margin:0 0 10px 0;font-weight:bold;">解放条件</p>'
    + '<p style="color:' + c.text + ';font-size:0.95rem;margin:0 0 6px 0;line-height:1.6;">集めたカードは ' + current + ' 枚です。</p>'
    + '<p style="color:' + c.sub + ';font-size:0.85rem;margin:0 0 12px 0;line-height:1.6;">カード <strong style="color:' + c.accent + ';">' + required + '枚</strong> で解放<wbr><span style="white-space:nowrap">（あと' + remaining + '枚）</span></p>'
    + '<div style="border-top:1px solid ' + c.boxBorder + ';padding-top:12px;">'
    + '<p style="color:' + c.sub + ';font-size:0.8rem;margin:0 0 6px 0;font-weight:bold;">カードの増やし方</p>'
    + '<p style="color:' + c.muted + ';font-size:0.8rem;margin:0 0 4px 0;line-height:1.6;">・ビッグファイブ診断を受ける（自分・あの人どちらでも）</p>'
    + '<p style="color:' + c.muted + ';font-size:0.8rem;margin:0 0 4px 0;line-height:1.6;">・<a href="gacha.html" style="color:inherit;text-decoration:underline">ガチャを回す</a>（初めに使えるのは3コインです）</p>'
    + '<p style="color:' + c.muted + ';font-size:0.8rem;margin:0 0 8px 0;line-height:1.6;">・友達から診断結果をシェアしてもらう</p>'
    + '<p style="color:' + c.muted + ';font-size:0.75rem;margin:0;line-height:1.6;opacity:0.8;">※ 同じカード・絵柄・診断版の重複は追加されません。<a href="child-update.html" style="color:inherit">カードの種類と新しいルール</a></p>'
    + '</div>'
    + '</div>'
    + teamNote
    + '<div style="margin-bottom:16px;">'
    + '<div style="background:' + c.barBg + ';border-radius:999px;height:8px;width:100%;">'
    + '<div style="background:linear-gradient(90deg,#8b5cf6,#ec4899);height:100%;border-radius:999px;width:' + pct + '%;"></div>'
    + '</div>'
    + '</div>'
    + '<a href="quiz.html" style="display:block;background:linear-gradient(135deg,#8b5cf6,#ec4899);color:#fff;padding:14px 24px;border-radius:12px;text-decoration:none;font-weight:bold;font-size:0.95rem;margin-bottom:12px;">診断でカードを集める</a>'
    + rep300Entry
    + '<a href="index.html" style="display:inline-block;color:' + c.backLink + ';font-size:0.8rem;text-decoration:none;">トップに戻る</a>'
    + '</div>'
    + '</div>';
  document.body.appendChild(gate);
}

// 少ない枚数で開くものの鍵の画面（最短ルートつき）。what＝そのページで何が分かるか（各ページの説明文に合わせる）
var QUICK_GATES = {
  report:   { title: '総合レポート',                what: '受けた診断の結果をまとめて、あなたの性格を一画面で読めます' },
  'career-integration': { title: 'キャリア統合分析', what: 'キャリア適性（性格）とRIASEC（興味）の結果を重ねて、26職種の総合ランキングが分かります' },
  team:     { title: 'チーム相性診断',              what: '職場や仲間（最大8人）の性格を並べて、チーム全体の相性・一人ひとりの役割・相性のよいペアが分かります' }
};

// その人の今の状態から、開くまでの手順を組み立てる
function quickGatePlan(featureId, current, required) {
  var need = Math.max(0, required - current);
  var mine = [];
  try { mine = JSON.parse(localStorage.getItem('bigfive_my_results') || '[]') || []; } catch (e) { mine = []; }
  var selfDone = mine.length > 0 || current > 0;
  var coins = 3;                                  // ガチャのコインは、初めての人は3枚から（gacha-utils.js と同じ）
  var fresh = true;
  try {
    var raw = localStorage.getItem('bigfive_coins');
    if (raw !== null) { coins = Math.max(0, parseInt(raw, 10) || 0); fresh = false; }
  } catch (e) {}
  var bonus = {};
  try { bonus = JSON.parse(localStorage.getItem('bigfive_coin_bonus') || '{}') || {}; } catch (e) { bonus = {}; }
  if (bonus['10']) fresh = false;
  var steps = [];
  var left = need;
  if (!selfDone && left > 0) {                    // 自分の診断（10問）＝カード1枚＋初回ならコイン1枚
    steps.push({ kind: 'self' }); left -= 1;
    if (!bonus['10']) coins += 1;
  }
  var g = Math.min(coins, left);
  if (g > 0) { steps.push({ kind: 'gacha', n: g, coins: coins }); left -= g; coins -= g; }
  if (left > 0 && featureId !== 'other') {
    steps.push({ kind: 'other', n: left }); left = 0;   // あの人診断（1人ごとにカード1枚。鍵なし）
  }
  if (left > 0) {                                 // コインが足りないとき：別の版（30問）で自分を診断＝別のカード1枚＋初回ならコイン3枚
    steps.push({ kind: 'self30', coins: bonus['30'] ? 0 : 3 }); left -= 1;
    var g2 = Math.min(bonus['30'] ? 0 : 3, left);
    if (g2 > 0) { steps.push({ kind: 'gacha', n: g2, coins: g2, after30: true }); left -= g2; }
    if (left > 0 && featureId !== 'other') { steps.push({ kind: 'other', n: left }); left = 0; }
  }
  return { need: need, selfDone: selfDone, fresh: fresh, steps: steps, left: left };
}

function renderQuickGate(featureId, c, current, required) {
  var info = QUICK_GATES[featureId];
  // 説明が長いので、カードは透けない色にし、後ろは強めにぼかす（後ろの文字が重なって読みにくいため）
  var light = document.body.classList.contains('theme-light');
  c.solid = light ? '#ffffff' : '#0f1430';
  c.veil = light ? 'rgba(241,245,249,0.88)' : 'rgba(5,8,25,0.88)';
  var plan = quickGatePlan(featureId, current, required);
  var pct = required > 0 ? Math.min(100, Math.round(current / required * 100)) : 0;
  var btn = 'display:block;background:linear-gradient(135deg,#8b5cf6,#ec4899);color:#fff;padding:11px 14px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:0.9rem;margin-top:8px;text-align:center;';
  var stepBox = 'background:' + c.boxBg + ';border:1px solid ' + c.boxBorder + ';border-radius:12px;padding:12px 14px;margin:0 0 10px 0;text-align:left;';
  var num = function (n, done) {
    return '<span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;margin-right:8px;font-size:0.8rem;font-weight:bold;flex-shrink:0;' +
      (done ? 'background:#10b981;color:#fff;">✓' : 'background:' + c.accent + ';color:#fff;">' + n) + '</span>';
  };
  var head = function (n, done, text) {
    return '<div style="display:flex;align-items:center;color:' + c.text + ';font-size:0.92rem;font-weight:bold;line-height:1.5;">' + num(n, done) + '<span>' + text + '</span></div>';
  };
  var small = function (text) {
    return '<p style="color:' + c.sub + ';font-size:0.8rem;margin:6px 0 0 30px;line-height:1.6;">' + text + '</p>';
  };
  var html = '';
  var n = 0;
  var minutes = 0;
  if (plan.selfDone) html += '<div style="' + stepBox + 'opacity:0.75;">' + head('', true, '自分の診断') + small('済んでいます') + '</div>';
  for (var i = 0; i < plan.steps.length; i++) {
    var st = plan.steps[i];
    n++;
    if (st.kind === 'self') {
      minutes += 2;
      html += '<div style="' + stepBox + '">' + head(n, false, '自分を診断する（10問・約2分）') +
        small('カードが1枚と、ガチャで使える1コインがもらえます') +
        '<a href="quiz.html?v=10" style="' + btn + '">自分を診断する</a></div>';
    } else if (st.kind === 'self30') {
      minutes += 5;
      html += '<div style="' + stepBox + '">' + head(n, false, '自分を30問版でも診断する（約5分）') +
        small('10問版とは別のカードとして1枚増えます' + (st.coins ? '。ガチャで使える' + st.coins + 'コインももらえます' : '')) +
        '<a href="quiz.html?v=30" style="' + btn + '">30問版で診断する</a></div>';
    } else if (st.kind === 'gacha') {
      minutes += 1;
      var why = st.after30 ? '30問版でもらうコインで引けます' :
        (plan.selfDone ? 'いま' + st.coins + 'コインあります' :
          plan.fresh ? '最初からある3コインと、①でもらう1コインで、' + st.coins + 'コインになります' : '①のあと、' + st.coins + 'コインになります');
      html += '<div style="' + stepBox + '">' + head(n, false, 'ガチャを' + st.n + '回引く（約1分）') +
        small('1コインで1回。' + why + '。1回ごとにカードが1枚増えます') +
        '<a href="gacha.html" style="' + btn + '">ガチャを引く</a></div>';
    } else if (st.kind === 'other') {
      minutes += 5 * st.n;
      html += '<div style="' + stepBox + '">' + head(n, false, '職場の人や友だちを' + st.n + '人を「あの人の性格診断」で診断する（1人30問・約5分）') +
        small('1人ごとにカードが1枚増えます' + (featureId === 'team' ? '。<b>診断した人は、そのままこのチームのメンバーになります</b>' : '')) +
        '<a href="other_quiz.html" style="' + btn + '">あの人の性格診断をする</a></div>';
    }
  }
  var soon = minutes <= 3 ? '約3分で' : '約' + (Math.ceil(minutes / 5) * 5) + '分で';

  document.body.style.overflow = 'hidden';
  var gate = document.createElement('div');
  gate.id = 'unlock-gate';
  gate.innerHTML =
    '<div style="position:fixed;top:52px;left:0;right:0;bottom:0;background:' + c.veil + ';display:flex;flex-direction:column;align-items:center;justify-content:flex-start;z-index:9999;padding:20px 16px 96px;text-align:center;font-family:\'Hiragino Sans\',\'Noto Sans JP\',sans-serif;overflow-y:auto;">'
    + '<div style="max-width:380px;width:100%;margin:auto 0;background:' + c.solid + ';border-radius:16px;padding:22px 18px;box-shadow:' + c.cardShadow + ';">'
    + '<div style="font-size:2.2rem;margin-bottom:6px;">' + (featureId === 'team' ? '👥' : '🔓') + '</div>'
    + '<h2 style="color:' + c.h2 + ';font-size:1.15rem;margin:0 0 8px 0;line-height:1.5;">' + info.title + '</h2>'
    + '<p style="color:' + c.text + ';font-size:0.95rem;margin:0 0 4px 0;line-height:1.6;text-wrap:balance;word-break:auto-phrase;">' + info.what + '</p>'
    + '<p style="color:' + c.accent + ';font-size:1.05rem;font-weight:bold;margin:12px 0 4px 0;line-height:1.6;">カードを集めると開きます。<br>下の順番なら' + soon + 'できます</p>'
    + '<p style="color:' + c.sub + ';font-size:0.8rem;margin:0 0 8px 0;">いま カード ' + current + '枚 ／ ' + required + '枚で開く（あと ' + plan.need + '枚）</p>'
    + '<div style="background:' + c.barBg + ';border-radius:999px;height:8px;width:100%;margin-bottom:16px;">'
    + '<div style="background:linear-gradient(90deg,#8b5cf6,#ec4899);height:100%;border-radius:999px;width:' + pct + '%;"></div></div>'
    + html
    + '<p style="color:' + c.sub + ';font-size:0.8rem;margin:12px 0 4px 0;line-height:1.6;">' + required + '枚になると「' + info.title + 'が解放されました！」と出ます。「今すぐ使う」を押すと、このページに戻れます。</p>'
    + '<p style="color:' + c.muted + ';font-size:0.72rem;margin:0 0 14px 0;line-height:1.6;">※ ガチャで同じカードが出たときは増えません（まれです）。<a href="child-update.html" style="color:inherit">カードのルール</a></p>'
    + '<a href="index.html" style="display:inline-block;color:' + c.backLink + ';font-size:0.8rem;text-decoration:none;">トップに戻る</a>'
    + '</div>'
    + '</div>';
  document.body.appendChild(gate);
}

// data-feature-gate属性がある場合は自動ゲートチェック
document.addEventListener('DOMContentLoaded', function() {
  var gateId = document.body.getAttribute('data-feature-gate');
  if (gateId) renderGate(gateId);
});
