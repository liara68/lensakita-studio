/* js/payment.js - Pembayaran QRIS (pembayaran.html) dan struk (struk.html).
   Alur: pelanggan memindai QRIS, membayar lewat aplikasi pembayarannya, lalu menekan "Saya Sudah Membayar".
   Status menjadi "Menunggu Konfirmasi" (pending) dan HANYA admin yang bisa mengubahnya menjadi "Berhasil"
   setelah memeriksa dana masuk (Admin > Transaksi). Halaman ini tidak pernah menandai pembayaran sebagai berhasil. */
const $ = id => document.getElementById(id);
const me = Auth.current();
if (!me) location.replace('../login.html');
const today = () => new Date().toLocaleDateString('sv-SE');

// Ambil data transaksi dari ?trx=ID, pastikan pelanggan hanya bisa melihat miliknya (admin boleh semua)
function getCtx() {
  const id = +new URLSearchParams(location.search).get('trx');
  const db = Store.load();
  const t = db.transactions.find(x => x.id === id);
  if (!t || (me.role !== 'admin' && t.userId !== me.id)) return null;
  const b = db.bookings.find(x => x.id === t.bookingId);
  const s = db.services.find(x => x.id === b.serviceId);
  return {t, b, s, p: db.packages.find(x => x.id === b.packageId), c: db.categories.find(x => x.id === s.categoryId), cu: db.users.find(x => x.id === t.userId)};
}
const badge = key => `<span class="badge b-${key}">${esc(STATUS_BAYAR[key] || key)}</span>`;
const row = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;

/* ===== pembayaran.html =====
   Pembayaran manual hanya mengirim permintaan verifikasi (pending), tidak pernah menandai lunas.
   QRIS dan payment gateway harus dikonfigurasi dengan data resmi sebelum bisa digunakan.
*/
const PAYMENT_CONFIG = {
  qrisImage: '../assets/images/qris.png', // unggah QRIS resmi milik toko
  banks: {
    BCA: { account: '', holder: '' }, // isi melalui konfigurasi pemilik toko
    BNI: { account: '', holder: '' }
  },
  gateway: { enabled: false, provider: 'Midtrans', clientKey: '' }
};

if (me && $('payBox')) {
  const ctx = getCtx();
  if (me.role === 'admin') location.replace('../admin/dashboard.html');
  else if (!ctx) $('payBox').innerHTML = '<div class="empty">Transaksi tidak ditemukan. <a href="riwayat.html">Kembali ke riwayat</a></div>';
  else {
    const {t, b, s, p, cu} = ctx;
    const blocked = t.status === 'berhasil' ? 'Pesanan ini sudah lunas.' : b.status === 'dibatalkan' ? 'Pesanan dibatalkan, pembayaran tidak dapat dilakukan.' : '';
    $('payInfo').innerHTML = row('No. transaksi', esc(t.trxNo)) + row('No. booking', esc(b.code)) + row('Nama pelanggan', esc(cu.name)) +
      row('Layanan', esc(s.name)) + row('Paket', esc(p.name)) + row('Tanggal acara', fmtDate(b.date)) +
      row('Status pembayaran', badge(t.status)) + row('Total pembayaran', `<strong>${rupiah(b.total)}</strong>`);
    if (blocked) {
      $('payAction').innerHTML = `<div class="alert alert-error show">${blocked}</div><p style="margin-top:14px">${t.status === 'berhasil' ? `<a class="btn btn-sm" href="struk.html?trx=${t.id}">Lihat Struk</a> ` : ''}<a href="riwayat.html">Kembali ke riwayat</a></p>`;
    } else if (t.status === 'pending') {
      $('payAction').innerHTML = `<div class="alert alert-wait show"><strong>Menunggu Konfirmasi.</strong> Permintaan verifikasi pembayaran telah dikirim${t.confirmedAt ? ' pada ' + fmtDate(t.confirmedAt) : ''}. Admin akan memeriksa dana masuk. Status belum berarti pembayaran berhasil.</div><p style="margin-top:14px"><a href="riwayat.html">Kembali ke riwayat</a></p>`;
    } else {
      const methods = [
        {id:'QRIS', logo:'▦', title:'QRIS', sub:'Pindai dengan mobile banking atau e-wallet'},
        {id:'BCA', logo:'BCA', title:'Transfer BCA', sub:'Transfer ke rekening resmi toko'},
        {id:'BNI', logo:'BNI', title:'Transfer BNI', sub:'Transfer ke rekening resmi toko'},
        {id:'Kartu Kredit', logo:'▣', title:'Kartu Kredit', sub:'Pembayaran melalui payment gateway'},
        {id:'GoPay', logo:'G', title:'GoPay', sub:'QR Code atau payment gateway'}
      ];
      $('methods').innerHTML = methods.map((m,i) => `<label class="payment-method"><input type="radio" name="method" value="${esc(m.id)}" ${i===0?'checked':''}><span class="method-logo">${m.logo}</span><span class="method-copy"><strong>${m.title}</strong><small>${m.sub}</small></span></label>`).join('');
      if (t.status === 'gagal' || t.status === 'kedaluwarsa') $('methods').insertAdjacentHTML('beforebegin', `<div class="alert alert-error show">Pembayaran sebelumnya berstatus ${esc(STATUS_BAYAR[t.status])}. Silakan pilih metode pembayaran kembali.</div>`);
      const detail = $('methodDetails'), btn = $('btnPay'), ack = $('paymentAck'), ackWrap = $('ackWrap');
      const qrisMarkup = `<div class="payment-unavailable"><strong>QRIS resmi belum dipasang</strong><p>Pemilik toko perlu menambahkan gambar QRIS resmi pada <code>assets/images/qris.png</code>. Jangan gunakan gambar QR contoh.</p></div>`;
      function renderMethod() {
        const chosen = document.querySelector('input[name="method"]:checked')?.value;
        ack.checked = false; ackWrap.hidden = true; btn.disabled = true;
        if (chosen === 'QRIS') {
          const img = new Image(); img.alt = 'QRIS resmi LensaKita Studio'; img.className = 'official-qris';
          img.onload = () => { detail.innerHTML = `<h3>Bayar dengan QRIS</h3><p>Scan kode resmi berikut dan pastikan nominal sesuai pesanan.</p><div class="official-qris-wrap"></div><p class="payment-total">${rupiah(b.total)}</p><p class="payment-hint">Setelah membayar, centang pernyataan konfirmasi di bawah. Admin tetap perlu memverifikasi dana masuk.</p>`; detail.querySelector('.official-qris-wrap').appendChild(img); ackWrap.hidden = false; };
          img.onerror = () => { detail.innerHTML = qrisMarkup; };
          img.src = PAYMENT_CONFIG.qrisImage;
        } else if (chosen === 'BCA' || chosen === 'BNI') {
          const bank = PAYMENT_CONFIG.banks[chosen];
          if (!bank.account || !bank.holder) {
            detail.innerHTML = `<h3>Transfer Bank ${chosen}</h3><div class="payment-unavailable"><strong>Rekening toko belum dikonfigurasi</strong><p>Nomor rekening dan nama pemilik harus diisi oleh pemilik toko menggunakan data rekening resmi. Informasi rekening tidak dibuat otomatis.</p></div>`;
          } else {
            detail.innerHTML = `<h3>Transfer Bank ${chosen}</h3><dl class="bank-detail"><dt>Bank</dt><dd>${chosen}</dd><dt>Nomor rekening</dt><dd>${esc(bank.account)}</dd><dt>Nama pemilik</dt><dd>${esc(bank.holder)}</dd><dt>Nominal</dt><dd><strong>${rupiah(b.total)}</strong></dd></dl><p class="payment-hint">Transfer sesuai nominal, lalu kirim konfirmasi untuk diperiksa admin.</p>`;
            ackWrap.hidden = false;
          }
        } else {
          const name = chosen === 'GoPay' ? 'GoPay' : 'Kartu Kredit';
          detail.innerHTML = `<h3>${name}</h3><div class="payment-unavailable"><strong>Integrasi payment gateway belum aktif</strong><p>${esc(PAYMENT_CONFIG.gateway.provider)} belum dikonfigurasi. Metode ini baru dapat digunakan setelah backend, kredensial resmi, dan URL notifikasi pembayaran dipasang. Tidak ada transaksi yang dibuat saat ini.</p></div>`;
        }
      }
      $('methods').addEventListener('change', renderMethod);
      ack.addEventListener('change', () => { btn.disabled = !ack.checked; });
      btn.onclick = () => {
        if (btn.disabled || !ack.checked) return;
        const chosen = document.querySelector('input[name="method"]:checked')?.value;
        if (!['QRIS','BCA','BNI'].includes(chosen)) return;
        if (!confirm('Kirim konfirmasi untuk diverifikasi admin? Status tidak langsung menjadi Berhasil.')) return;
        const db = Store.load(), tr = db.transactions.find(x => x.id === t.id), bk = db.bookings.find(x => x.id === tr.bookingId);
        if (!tr || tr.status === 'berhasil' || tr.status === 'pending' || bk.status === 'dibatalkan') return location.reload();
        tr.amount = bk.total; tr.method = chosen; tr.status = 'pending'; tr.paidAt = null; tr.confirmedAt = today();
        if (!Store.save(db)) return;
        location.href = 'riwayat.html?pay=pending';
      };
      renderMethod();
    }
  }
}

/* ===== struk.html ===== */
if (me && $('receipt')) {
  const ctx = getCtx();
  $('btnBack').href = me.role === 'admin' ? '../admin/transaksi.html' : 'riwayat.html';
  if (!ctx) { $('receipt').innerHTML = '<div class="empty">Struk tidak ditemukan.</div>'; $('toolbar').style.display = 'none'; }
  else {
    const {t, b, s, p, c, cu} = ctx;
    // LUNAS hanya jika status berhasil DAN nominal sama dengan total pesanan
    const lunas = t.status === 'berhasil' && t.amount === b.total;
    $('receipt').innerHTML = `
      <div class="r-head"><div class="r-logo">L</div><h2>LensaKita Studio</h2>
        <p>Jl. Cahaya No. 12, Jakarta Selatan</p><p>0812-0000-1234 &middot; halo@lensakita.test</p></div>
      <div class="r-stamp ${lunas ? 'ok' : 'no'}">${lunas ? 'LUNAS' : 'BELUM LUNAS'}</div>
      <dl class="r-list">
        ${row('No. transaksi', esc(t.trxNo))}${row('No. booking', esc(b.code))}${row('Nama pelanggan', esc(cu.name))}
        ${row('Tanggal transaksi', fmtDate(t.paidAt || t.createdAt))}${row('Jenis layanan', esc(c.name) + ' - ' + esc(s.name))}
        ${row('Paket', esc(p.name))}${row('Tanggal pemesanan jasa', fmtDate(b.date) + ', ' + esc(b.time) + ' WIB')}
        ${row('Metode pembayaran', esc(t.method) || '-')}${row('Status pembayaran', esc(STATUS_BAYAR[t.status]))}
      </dl>
      <div class="r-total"><span>Total pembayaran</span><strong>${rupiah(b.total)}</strong></div>
      <p class="r-note">${lunas ? 'Pembayaran berhasil diterima. Terima kasih telah memilih LensaKita Studio.' : 'Pembayaran belum lunas (status: ' + esc(STATUS_BAYAR[t.status]) + '). Dokumen ini bukan bukti pembayaran.'}</p>`;

    // Pilih ukuran kertas lewat @page, lalu cetak
    const printNow = () => {
      const thermal = $('fmt').value === 'thermal';
      $('receipt').classList.toggle('thermal', thermal);
      let st = $('pageStyle'); if (!st) { st = document.createElement('style'); st.id = 'pageStyle'; document.head.appendChild(st); }
      st.textContent = thermal ? '@page{size:80mm auto;margin:4mm}' : '@page{size:A4;margin:15mm}';
      window.print();
    };
    $('btnPrint').onclick = printNow;
    // Download PDF: browser menyimpan PDF lewat dialog cetak (pilih "Save as PDF" / "Simpan sebagai PDF")
    $('btnPdf').onclick = () => { toast('Pada dialog cetak, pilih tujuan "Save as PDF".'); setTimeout(printNow, 900); };
    $('fmt').onchange = () => $('receipt').classList.toggle('thermal', $('fmt').value === 'thermal');
  }
}
