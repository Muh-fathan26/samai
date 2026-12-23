(function () {
  'use strict';
  var S = window.SAMAI;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rp(n) { return 'Rp ' + n.toLocaleString('id-ID'); }
  function wa(text) { return 'https://wa.me/' + S.wa + '?text=' + encodeURIComponent(text); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function img(k) { return 'images/' + k + '.webp'; }
  function minPrice(p) { return Math.min.apply(null, p.variants.map(function (v) { return v.price; })); }
  function catName(id) { return S.cats.filter(function (c) { return c.id === id; })[0].name; }
  function byId(id) { return S.products.filter(function (p) { return p.id === id; })[0]; }

  /* ================= KARTU PRODUK ================= */
  function card(p) {
    var n = p.variants.length, lo = minPrice(p);
    var sz = n > 1 ? n + ' pilihan ukuran' : p.variants[0].label;
    return '<a class="pcard" href="' + p.id + '.html">' +
      '<div class="ph"><img src="' + img(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" width="360" height="360"><span class="tag">' + esc(catName(p.cat)) + '</span></div>' +
      '<div class="bd"><h4>' + esc(p.name) + '</h4><p class="sz">' + esc(sz) + '</p>' +
      '<div class="pr"><div><small>' + (n > 1 ? 'mulai dari' : 'harga') + '</small><b>' + rp(lo) + '</b></div><span aria-hidden="true"><svg class="arrow"><use href="#arr"/></svg></span></div></div></a>';
  }

  /* ================= BERANDA ================= */
  function pick(p) {
    var rows = p.spec.slice(0, 3).map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
    return '<a class="pick" href="' + p.id + '.html"><div class="ph"><img src="' + img(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" width="360" height="300"></div>' +
      '<div class="bd"><h3>' + esc(p.name) + '</h3><dl>' + rows + '</dl>' +
      '<div class="foot"><b>' + (p.variants.length > 1 ? 'mulai ' : '') + rp(minPrice(p)) + '</b><span aria-hidden="true"><svg class="arrow"><use href="#arr"/></svg></span></div></div></a>';
  }
  function initHome() {
    var pk = $('#picks');
    if (pk) pk.innerHTML = ['kurma-medjool', 'kurma-ajwa', 'kurma-sukari', 'kurma-khalas-saad'].map(function (id) { return pick(byId(id)); }).join('');
    var chipsEl = $('#chips'), listEl = $('#plist'), q = $('#q');
    var state = { cat: 'all', term: '' };
    function render() {
      var term = state.term.toLowerCase().trim();
      var html = '', total = 0;
      S.cats.forEach(function (c) {
        if (state.cat !== 'all' && state.cat !== c.id) return;
        var items = S.products.filter(function (p) {
          if (p.cat !== c.id) return false;
          if (!term) return true;
          return (p.name + ' ' + p.kw + ' ' + p.variants.map(function (v) { return v.label; }).join(' ')).toLowerCase().indexOf(term) > -1;
        });
        if (!items.length) return;
        total += items.length;
        html += '<div class="group"><h3>' + esc(c.name) + '<small>' + items.length + ' produk</small></h3><div class="grid">' + items.map(card).join('') + '</div></div>';
      });
      listEl.innerHTML = html || '<div class="empty"><p><b>Tidak ada produk dengan kata itu.</b></p><p>Coba kata lain, atau tanya langsung lewat <a href="' + wa('Halo Samai Store, saya mencari produk: ' + state.term) + '" target="_blank" rel="noopener">WhatsApp</a>.</p></div>';
    }
    function chips() {
      var all = [{ id: 'all', name: 'Semua', n: S.products.length }].concat(S.cats.map(function (c) {
        return { id: c.id, name: c.name, n: S.products.filter(function (p) { return p.cat === c.id; }).length };
      }));
      chipsEl.innerHTML = all.map(function (c) {
        return '<button type="button" class="fchip" data-c="' + c.id + '" aria-pressed="' + (state.cat === c.id) + '">' + esc(c.name) + '<small>' + c.n + '</small></button>';
      }).join('');
    }
    chipsEl.addEventListener('click', function (e) {
      var b = e.target.closest('.fchip'); if (!b) return;
      state.cat = b.getAttribute('data-c'); chips(); render();
    });
    [].forEach.call(document.querySelectorAll('.tile'), function (t) {
      t.addEventListener('click', function () { state.cat = t.getAttribute('data-c'); state.term = ''; q.value = ''; chips(); render(); });
    });
    q.addEventListener('input', function () { state.term = q.value; render(); });
    chips(); render();

  }

  /* ================= DETAIL PRODUK ================= */
  function initDetail(id) {
    var p = byId(id), root = $('#detail-root');
    if (!p) { root.innerHTML = '<p>Produk tidak ditemukan. <a href="index.html#katalog">Kembali ke katalog</a>.</p>'; return; }
    var cur = 0;
    var h = decodeURIComponent((location.hash || '').replace('#', ''));
    p.variants.forEach(function (v, i) { if (v.id === h) cur = i; });

    var thumbs = [], seen = {};
    [p.img].concat(p.variants.map(function (v) { return v.img || p.img; })).forEach(function (k) { if (!seen[k]) { seen[k] = 1; thumbs.push(k); } });

    var related = S.products.filter(function (x) { return x.cat === p.cat && x.id !== p.id; });
    var more = S.products.filter(function (x) { return x.cat !== p.cat; });
    related = related.concat(more).slice(0, 4);

    root.innerHTML =
      '<nav class="crumbs" aria-label="Jejak halaman"><a href="index.html">Beranda</a> / <a href="index.html#katalog">Katalog</a> / <span>' + esc(p.name) + '</span></nav>' +
      '<div class="d-grid">' +
        '<div class="gallery">' +
          '<div class="stage-card" id="stage"><img id="mainImg" src="' + img(p.variants[cur].img || p.img) + '" alt="' + esc(p.name) + '" width="720" height="720">' +
            (thumbs.length > 1 ? '<button type="button" class="gnav prev" id="gPrev" aria-label="Foto sebelumnya"><svg class="arrow" aria-hidden="true"><use href="#arr"/></svg></button><button type="button" class="gnav next" id="gNext" aria-label="Foto berikutnya"><svg class="arrow" aria-hidden="true"><use href="#arr"/></svg></button><span class="gcount" id="gCount" aria-live="polite"></span>' : '') +
          '</div>' +
          (thumbs.length > 1 ? '<div class="thumbs" id="thumbs">' + thumbs.map(function (k) { return '<button type="button" data-k="' + k + '" aria-label="Lihat foto lain" aria-pressed="false"><img src="' + img(k) + '" alt="" loading="lazy"></button>'; }).join('') + '</div>' : '') +
          '<p class="tip">Foto produk dari katalog Samai Store. Kemasan dan tampilan bisa sedikit berbeda dari stok terbaru.</p>' +
        '</div>' +
        '<div class="d-info">' +
          '<a class="pill" href="index.html#katalog">' + esc(catName(p.cat)) + '</a>' +
          '<h1>' + esc(p.name) + '</h1>' +
          '<p class="lead">' + esc(p.lead) + '</p>' +
          '<div class="buybox">' +
            '<p class="lbl">' + (p.variants.length > 1 ? 'Pilih ukuran' : 'Ukuran') + '</p>' +
            '<div class="opts" id="opts" role="radiogroup" aria-label="Pilih ukuran">' +
              p.variants.map(function (v, i) { return '<button type="button" class="opt" role="radio" data-i="' + i + '" aria-checked="' + (i === cur) + '"><b>' + esc(v.label) + '</b><span>' + rp(v.price) + '</span></button>'; }).join('') +
            '</div>' +
            '<div class="price"><b id="price"></b><span id="plabel"></span></div>' +
            '<a class="btn primary big" id="order" target="_blank" rel="noopener" href="#">Pesan via WhatsApp</a>' +
            '<p class="fine">Pesan akan terisi otomatis dengan nama produk dan ukuran. Stok dan ongkos kirim dikonfirmasi lewat chat. Harga mengikuti katalog dan bisa berubah.</p>' +
          '</div>' +
          '<div id="isiBox"></div>' +
          '<h2>Tentang produk</h2>' +
          p.about.map(function (t) { return '<p style="margin-bottom:.7rem">' + esc(t) + '</p>'; }).join('') +
          (p.spec && p.spec.length ? '<h2>Info singkat</h2><dl class="spec">' + p.spec.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' : '') +
          (p.cocok && p.cocok.length ? '<h2>Cocok untuk</h2><ul class="for">' + p.cocok.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '') +
          (p.note ? '<p class="disclaimer">' + esc(p.note) + '</p>' : '') +
        '</div>' +
      '</div>' +
      '<section class="related" aria-labelledby="relh"><h2 id="relh">Produk lainnya</h2><div class="grid">' + related.map(card).join('') + '</div></section>';

    root.classList.add('enter');
    var mainImg = $('#mainImg'), thumbsEl = $('#thumbs'), gCount = $('#gCount');
    function setImg(k) {
      mainImg.src = img(k);
      if (thumbsEl) [].forEach.call(thumbsEl.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-k') === k)); });
      if (gCount) gCount.textContent = (thumbs.indexOf(k) + 1) + ' / ' + thumbs.length;
    }
    function step(d) {
      var k = mainImg.getAttribute('src').replace(/^images\//, '').replace(/\.webp$/, '');
      var n = (thumbs.indexOf(k) + d + thumbs.length) % thumbs.length;
      setImg(thumbs[n]);
    }
    function setVariant(i) {
      cur = i;
      var v = p.variants[i];
      [].forEach.call($('#opts').children, function (b, j) { b.setAttribute('aria-checked', String(j === i)); });
      $('#price').textContent = rp(v.price);
      $('#plabel').textContent = p.name + ' · ' + v.label;
      $('#order').href = wa('Halo Samai Store, saya mau pesan ' + p.name + ' - ' + v.label + ' (' + rp(v.price) + '). Apakah stoknya tersedia?');
      setImg(v.img || p.img);
      $('#isiBox').innerHTML = v.isi ? '<h2>Isi ' + esc(v.label) + '</h2><ul class="isi">' + v.isi.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '';
      try { history.replaceState(null, '', '#' + v.id); } catch (e) {}
    }
    $('#opts').addEventListener('click', function (e) { var b = e.target.closest('.opt'); if (b) setVariant(+b.getAttribute('data-i')); });
    if (thumbsEl) thumbsEl.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setImg(b.getAttribute('data-k')); });
    setVariant(cur);
    document.title = p.name + ' — Samai Store';

    if ($('#gPrev')) {
      $('#gPrev').addEventListener('click', function () { step(-1); });
      $('#gNext').addEventListener('click', function () { step(1); });
    }
  }

  /* ================= UMUM ================= */
  var nav = $('#nav'), menuBtn = $('#menuBtn');
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { var o = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', String(o)); });
    nav.addEventListener('click', function (e) { if (e.target.closest('ul a')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); } });
  }
  var yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  var page = document.body.getAttribute('data-page');
  if (page === 'home') initHome();
  else if (page === 'detail') initDetail(document.body.getAttribute('data-id'));
})();
