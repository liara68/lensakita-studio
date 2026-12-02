/* js/pages.js - Logika halaman publik: Services, Pricing, Portfolio, Contact.
   Setiap bagian hanya jalan jika elemen halamannya ada. */
const pkgCard = (p, svcId) => `
  <div class="pkg ${p.name==='Standard'?'best':''}">
    <h3>${esc(p.name)}</h3>
    <div class="price">${rupiah(p.price)}</div><small>Durasi sekitar ${p.hours} jam</small>
    <ul>${p.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
    <a class="btn" href="${document.body.dataset.root || ''}user/booking.html?service=${svcId}&package=${p.id}">Pesan Sekarang</a>
  </div>`;


/* ===== services.html ===== */
(async function () {
  const wrap = document.getElementById('serviceList');
  if (!wrap) return;

  wrap.innerHTML = '<p>Memuat layanan...</p>';

  // Ambil data langsung dari Supabase
  const [catRes, serviceRes, packageRes] = await Promise.all([
    supabaseClient.from('categories')
      .select('id, slug, name')
      .order('id'),

    supabaseClient.from('services')
      .select('id, category_id, name, price, description, image')
      .order('id'),

    supabaseClient.from('packages')
      .select('id, service_id, name, price, hours, features')
      .order('id')
  ]);

  // Periksa apakah ada error
  if (catRes.error || serviceRes.error || packageRes.error) {
    console.error(
      'Gagal mengambil data:',
      catRes.error || serviceRes.error || packageRes.error
    );
    wrap.innerHTML = '<p>Gagal memuat layanan. Silakan coba lagi.</p>';
    return;
  }

  // Sesuaikan nama kolom Supabase dengan kode website
  const categories = (catRes.data || []).map(c => ({
  ...c,
  id: Number(c.id)
}));

  const services = (serviceRes.data || []).map(s => ({
    ...s,
    categoryId: Number(s.category_id),
    desc: s.description
  }));

  const packages = (packageRes.data || []).map(p => ({
    ...p,
    serviceId: p.service_id,
    features: Array.isArray(p.features) ? p.features : []
  }));

  const db = { categories, services, packages };

  // Tampilkan layanan
  wrap.innerHTML = db.categories.map(c => `
    <h2 class="cat-title" id="${esc(c.slug)}">${esc(c.name)}</h2>
    <div class="grid g4">${db.services
  .filter(s =>
    Number(s.categoryId) === Number(c.id) &&
    !(s.image || '').includes('picsum.photos')
  )
  .map(s => `
      <article class="card">
        <img src="${esc(s.image || '')}" alt="${esc(s.name)}" loading="lazy">
        <div class="card-body"><h3>${esc(s.name)}</h3><p>${esc(s.desc || '')}</p>
          <div class="card-foot"><span class="price">Mulai ${rupiah(s.price)}</span>
          <button class="btn btn-sm" data-svc="${s.id}">Lihat paket</button></div>
        </div></article>`).join('')}
    </div>`).join('');

  // Fitur lihat paket
  const modal = document.getElementById('modal');
  const body = document.getElementById('modalBody');

  if (!modal || !body) return;

  const close = () => modal.classList.remove('open');

  wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-svc]');
    if (!b) return;

    const s = db.services.find(x => x.id === +b.dataset.svc);
    if (!s) return;

    body.innerHTML = `
      <div class="modal-top">
        <img src="${esc(s.image || '')}" alt="${esc(s.name)}">
        <div>
          <h2 id="modalTitle">${esc(s.name)}</h2>
          <p>${esc(s.desc || '')}</p>
        </div>
      </div>
      <div class="grid g3">
        ${db.packages.filter(p => p.serviceId === s.id)
          .map(p => pkgCard(p, s.id)).join('')}
      </div>`;

    modal.classList.add('open');
  });

  modal.addEventListener('click', e => {
    if (e.target === modal || e.target.closest('.modal-close')) close();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
  });

})();


/* ===== pricing.html ===== */

(async function () {
  const sel = document.getElementById('pricingService');
  if (!sel) return;

  const desc = document.getElementById('pricingDesc');
  const grid = document.getElementById('pricingGrid');

  sel.innerHTML = '<option>Memuat layanan...</option>';

  // Ambil data dari Supabase
  const [catRes, serviceRes, packageRes] = await Promise.all([
    supabaseClient.from('categories')
      .select('id, slug, name')
      .order('id'),

    supabaseClient.from('services')
      .select('id, category_id, name, price, description, image')
      .order('id'),

    supabaseClient.from('packages')
      .select('id, service_id, name, price, hours, features')
      .order('id')
  ]);

  // Periksa error
  if (catRes.error || serviceRes.error || packageRes.error) {
    console.error(
      'Gagal mengambil data Pricing:',
      catRes.error || serviceRes.error || packageRes.error
    );
    sel.innerHTML = '<option>Gagal memuat layanan</option>';
    desc.textContent = 'Data gagal dimuat.';
    return;
  }

  // Sesuaikan nama kolom Supabase
  const categories = (catRes.data || []).map(c => ({
  ...c,
  id: Number(c.id)
}));

  const services = (serviceRes.data || []).map(s => ({
    ...s,
    categoryId: Number(s.category_id),
    desc: s.description
    }));

  const packages = (packageRes.data || []).map(p => ({
    ...p,
    serviceId: p.service_id,
    features: Array.isArray(p.features) ? p.features : []
  }));

  const db = { categories, services, packages };

  // Tampilkan pilihan layanan
  sel.innerHTML = db.categories.map(c => `
    <optgroup label="${esc(c.name)}">
      ${db.services.filter(s =>
  Number(s.categoryId) === Number(c.id) &&
  !(s.image || '').includes('picsum.photos')
)
        .map(s => `<option value="${s.id}">${esc(s.name)}</option>`)
        .join('')}
    </optgroup>
  `).join('');

  // Pilih layanan berdasarkan URL jika tersedia
  const fromUrl = +new URLSearchParams(location.search).get('service');

  if (fromUrl && db.services.some(s => s.id === fromUrl)) {
    sel.value = fromUrl;
  }

  // Tampilkan deskripsi dan paket
  const draw = () => {
    const s = db.services.find(x => x.id === +sel.value);

    if (!s) {
      desc.textContent = 'Layanan tidak ditemukan.';
      grid.innerHTML = '';
      return;
    }

    desc.textContent = s.desc || '';

    grid.innerHTML = db.packages
      .filter(p => p.serviceId === s.id)
      .map(p => pkgCard(p, s.id))
      .join('');
  };

  sel.addEventListener('change', draw);
  draw();

})();


/* ===== portfolio.html ===== */
(async function () {
  const grid = document.getElementById('portoGrid');
  if (!grid) return;

  grid.innerHTML = '<p>Memuat portofolio...</p>';

  // Ambil data dari Supabase
  const [catRes, serviceRes, portfolioRes] = await Promise.all([
    supabaseClient.from('categories')
      .select('id, slug, name'),

    supabaseClient.from('services')
      .select('id, category_id, name, image'),

    supabaseClient.from('portfolio')
      .select('id, category_id, type, title, description, image, video')
      .order('created_at', { ascending: false })
  ]);

  // Periksa error
  if (catRes.error || serviceRes.error || portfolioRes.error) {
    console.error(
      'Gagal memuat Portfolio:',
      catRes.error || serviceRes.error || portfolioRes.error
    );
    grid.innerHTML = '<p>Gagal memuat portofolio.</p>';
    return;
  }

  const categories = catRes.data || [];
  const services = serviceRes.data || [];
  const portfolio = portfolioRes.data || [];

  // Cari slug kategori berdasarkan ID
  const slug = id =>
  (categories.find(c => Number(c.id) === Number(id)) || {}).slug;

  // Data portofolio dari Supabase
  const custom = portfolio.map(p => ({
    cat: slug(p.category_id),
    type: p.type || 'foto',
    label: p.title,
    src: p.image,
    video: p.video
  }));

  // Foto layanan tetap ditampilkan
  const serviceItems = services.map(s => ({
    cat: slug(s.category_id),
    type: 'foto',
    label: s.name,
    src: s.image
  }));

  const seenImages = new Set();

const items = custom.concat(serviceItems).filter(item => {
  const image = (item.src || '').trim();

  if (!image || seenImages.has(image)) {
    return false;
  }

  seenImages.add(image);
  return true;
});

  // Tampilkan foto atau video
  const media = i => {
    if (i.type !== 'video') {
      return `<img src="${esc(i.src || '')}" alt="${esc(i.label)}" loading="lazy">`;
    }

    const video = i.video || i.src || '';

    if (/youtube\.com|youtu\.be/.test(video)) {
      const match = video.match(
        /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([^?&/]+)/
      );
      const videoId = match ? match[1] : video;

      return `<iframe src="https://www.youtube.com/embed/${esc(videoId)}"
        title="${esc(i.label)}" loading="lazy" allowfullscreen></iframe>`;
    }

    return `<video src="${esc(video)}" controls preload="metadata"></video>`;
  };

  // Filter portofolio
  const draw = f => {
    grid.innerHTML = items
      .filter(i =>
        f === 'all' ||
        i.cat === f ||
        (f === 'video' && i.type === 'video')
      )
      .map(i => `
        <figure class="shot">
          ${media(i)}
          <span>${i.type === 'video' ? '&#9654; ' : ''}${esc(i.label)}</span>
        </figure>
      `).join('');
  };

  const filter = document.getElementById('portoFilter');

  if (filter) {
    filter.addEventListener('click', e => {
      const c = e.target.closest('.chip');
      if (!c) return;

      document.querySelectorAll('#portoFilter .chip')
        .forEach(x => x.classList.toggle('on', x === c));

      draw(c.dataset.f);
    });
  }

  draw('all');

})();


/* ===== contact.html ===== */

(function () {
  const f = document.getElementById('contactForm');
  if (!f) return;

  f.addEventListener('submit', async e => {
    e.preventDefault();

    const v = id => document.getElementById(id).value.trim();
    const msg = document.getElementById('msg');

    let err = '';

    if (v('cname').length < 3) {
      err = 'Nama minimal 3 karakter.';
    } else if (!/^\S+@\S+\.\S+$/.test(v('cemail'))) {
      err = 'Format email tidak valid.';
    } else if (v('cmessage').length < 10) {
      err = 'Pesan minimal 10 karakter.';
    }

    if (err) {
      msg.className = 'alert show alert-error';
      msg.textContent = err;
      return;
    }

    msg.className = 'alert show';
    msg.textContent = 'Mengirim pesan...';

    try {
      const { error } = await supabaseClient
        .from('messages')
        .insert([{
          name: v('cname'),
          email: v('cemail'),
          message: v('cmessage')
        }]);

      if (error) throw error;

      msg.className = 'alert show alert-success';
      msg.textContent = 'Pesan berhasil terkirim. Terima kasih!';

      f.reset();

    } catch (error) {
      console.error('Gagal mengirim pesan:', error);

      msg.className = 'alert show alert-error';
      msg.textContent = 'Pesan gagal dikirim. Silakan coba lagi.';
    }
  });
})();

