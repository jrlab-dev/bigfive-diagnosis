/* 20260920版を引き継ぎ、タイプ名12件（名前の規則外だった12タイプ）の影響分だけ差し替える固定配信版。 */
(function (root) {
  'use strict';
  var release = '20261208';
  var origin = 'https://bigfive.jr-genius.jp';
  function build(path, input) {
    var p = new URLSearchParams(input || {});
    p.delete('release');
    p.delete('_t');
    var code = p.get('code') || p.get('type');
    var g = p.get('gender') || 'F';
    var v = p.get('v') || (path === '/share' ? '10' : p.get('rarity') === 'r0' ? '10' : '120');
    if (v === 'kid3') {
      var kidCode = p.get('code') || '';
      if (!/^[123]{3}$/.test(kidCode) || (p.get('gender') !== 'M' && p.get('gender') !== 'F')) return '';
      return origin + (path === '/share'
        ? '/kid-share/' + g + '-' + kidCode + '.html'
        : '/images/' + (p.get('type') === 'share' ? 'kid-share' : 'kid-cards') + '/' + g + '/' + kidCode + '.webp?v=20260927h');
    }
    var special = p.has('char') || p.has('milestone');
    if (!special) {
      p.set('gender', g);
      p.set('v', v);
      if (v === '10' && !p.has('rarity')) p.set('rarity', 'r0');
    }
    // 量産対象外の旧互換。古い明示r7を新R3画像へ名寄せしない。
    var legacy = !special && (v === 'child' ||
      (v === '10' && !/^[135]{5}$/.test(code || '')) ||
      (v === '30' && g === 'M' && code === '54421' && p.get('rarity') === 'r7'));
    if (!legacy) p.set('release', release);
    return origin + path + '?' + p.toString();
  }
  root.CardDelivery = Object.freeze({
    release: release,
    imageUrl: function (p) { return build('/ogp-image', p); },
    shareUrl: function (p) { return build('/share', p); }
  });
})(window);
