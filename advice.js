/* ===== ビッグファイブ診断 共通接し方アドバイス生成 ===== */

function generateAdvice(rel, scores, name, options) {
  var svgSize = (options && options.svgSize) || 14;
  var includeTitle = !options || options.includeTitle !== false;
  var s = svgSize;
  var items = [];
  // 高め（4〜5）・中くらい（3）・低め（1〜2）の3つに分けて文を選ぶ
  function pick(v, hi, mid, lo) { return v >= 4 ? hi : v === 3 ? mid : lo; }

  if (rel === 'love') {
    items.push({ title: '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg> コミュニケーションの取り方', text: pick(scores.E, '社交的でエネルギッシュなタイプです。にぎやかな場所やデート、アクティビティを一緒に楽しむと関係が深まります。', 'にぎやかな場にも静かな時間にも、強くは寄らないタイプです。出かける日とゆっくり過ごす日を、その日の様子に合わせて選ぶと心地よく過ごせます。', '一人の時間を大切にするタイプです。静かなカフェやお家デート、落ち着ける環境での過ごし方がおすすめです。') });
    items.push({ title: '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg> 感情の受け止め方', text: pick(scores.N, '心配ごとや気がかりを感じやすく、気持ちが揺れやすいタイプです。気持ちの変化に寄り添い、否定せずに傾聴してあげることが大切です。', '気持ちの揺れやすさは中くらいのタイプです。心配ごとが重なっていそうなときは、少し気にかけて声をかけると安心します。', '心配ごとがあっても気持ちが揺れにくいタイプです。ふだんどおりの接し方で大丈夫です。') });
    if (scores.A <= 2) {
      items.push({ title: '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="3" x2="12" y2="21"/><path d="M4 8l4-5 4 5"/><path d="M16 8l4-5 4 5"/><path d="M2 8h6v4a3 3 0 01-6 0V8zM14 8h6v4a3 3 0 01-6 0V8z"/></svg> 意見の違いへの対応', text: '自己主張がはっきりしているタイプです。正直な意見を交わし合える関係ですが、衝突時は「どちらが正しいか」より「関係を大切にする」視点を持つと良いでしょう。' });
    }
  } else if (rel === 'work') {
    items.push({ title: '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg> 仕事の依頼方', text: pick(scores.C, '計画性が高く責任感の強いタイプです。期限と目的を明確に伝えると、確実に成果を出してくれます。', '計画にもその場の流れにも、強くは寄らないタイプです。目的と期限を伝えたうえで、進め方は相談して決めるとスムーズです。', '計画より、その場の流れで動きやすいタイプです。大まかな方向性と締め切りを伝え、途中で一度進み具合を確かめると進めやすくなります。') });
    items.push({ title: '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg> チームワーク', text: pick(scores.A, '協調性が高くチームの和を重視するタイプです。褒めて励ますとモチベーションが高まり、チームの潤滑油になってくれます。', '合わせることにも自分の考えを通すことにも、強くは寄らないタイプです。意見を聞きたいときは、はっきり尋ねると答えてくれます。', '思ったことをはっきり言うタイプです。遠慮なく議論に参加してもらうと、率直な意見が出てきます。') });
    items.push({ title: '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg> コミュニケーション', text: pick(scores.E, '人と話したり集まったりすると元気が出るタイプです。対面やオンラインで積極的に関わり、情報共有を促すとスムーズです。', '人と関わる仕事にも一人の作業にも、強くは寄らないタイプです。対面と文章のやり取りを、用件に合わせて使い分けるとスムーズです。', '一人や少人数で作業するほうが落ち着くタイプです。メールやチャットなど、文章でのやり取りを好む傾向があります。') });
  } else if (rel === 'friend') {
    items.push({ title: '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> 遊びの提案', text: pick(scores.O, '新しいことへの好奇心が強いタイプです。新しい店、新しいアクティビティ、興味深いイベントに誘うと喜ばれます。', '新しいことにも慣れた過ごし方にも、強くは寄らないタイプです。定番のプランに、ときどき新しい店を混ぜると楽しめます。', '安定を好むタイプです。慣れ親しんだ場所や定番のプラン、予測可能な過ごし方が安心感を与えます。') });
    items.push({ title: '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg> 会話のスタイル', text: pick(scores.E, '話すことで活力を得るタイプです。盛り上がる話題や共通の趣味、最新のニュースなどで楽しくお喋りをしましょう。', '盛り上がる話にも落ち着いた話にも、強くは寄らないタイプです。その日の雰囲気に合わせて話題を選ぶと楽しめます。', '自分から話を広げるより、聞く側に回ることが多いタイプです。少人数の落ち着いた環境で、ゆっくり話すほうが楽しめます。') });
    items.push({ title: '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg> ストレス発散', text: pick(scores.N, 'ストレスを感じやすいタイプです。愚痴を聞いてあげたり、リラックスできる時間を作ってあげると感謝されます。', '気持ちの揺れやすさは中くらいのタイプです。疲れていそうな日は話を聞き、元気な日は一緒に出かけるとよいでしょう。', '心配ごとがあっても気持ちが揺れにくいタイプです。ふだんどおりの過ごし方で大丈夫です。') });
  }

  // HTML生成
  var itemsHtml = items.map(function(item) {
    return '<div class="advice-item">' +
      '<p class="advice-item-title">' + item.title + '</p>' +
      '<p class="advice-item-text">' + item.text + '</p>' +
      '</div>';
  }).join('');

  if (includeTitle) {
    // 名前は利用者の入力なので、HTMLに入れる前にエスケープする
    var safeName = String(name == null ? '' : name).replace(/[&<>"']/g, function(ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
    return '<p class="advice-title"><svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg> ' + safeName + 'さんとの接し方アドバイス</p>' + itemsHtml;
  }
  return itemsHtml;
}
