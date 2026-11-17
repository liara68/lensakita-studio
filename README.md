# LensaKita Studio (versi demo LocalStorage)

## Menjalankan
1. Buka folder `lensakita-studio` di Visual Studio Code.
2. Pasang ekstensi **Live Server**, klik kanan `index.html`, pilih **Open with Live Server**.
   (Membuka `index.html` langsung dengan klik dua kali juga bisa.)

## Akun demo (hanya untuk demonstrasi lokal)
- Admin: `admin` / `admin123`
- Pelanggan: `pelanggan` / `user123`

## Struktur
- `index.html, about.html, services.html, portfolio.html, pricing.html, contact.html, login.html, register.html`
- `user/` dashboard, booking, riwayat, pembayaran, struk, profil
- `admin/` dashboard, pelanggan, layanan, pemesanan, transaksi, laporan
- `css/` style, user, admin, print  |  `js/` storage, auth, main, pages, booking, payment, admin, laporan
- `docs/integrasi-midtrans.md` panduan integrasi Midtrans Sandbox dengan backend (opsional, untuk pembayaran otomatis di masa depan)

## Skenario uji
1. Pelanggan: login, buat booking, klik **Bayar**, pilih metode yang sudah dikonfigurasi, lakukan pembayaran sebenarnya, centang konfirmasi, lalu kirim untuk verifikasi admin (status menjadi "Menunggu Konfirmasi").
2. Admin: buka **Transaksi**, periksa dana masuk, lalu ubah status pembayaran menjadi "Berhasil" secara manual. Cek juga pesanan, laporan, filter, cetak.
3. Pelanggan: login ulang, status pembayaran sudah berubah dan struk bisa dicetak.
4. Admin: tombol **Reset data demo** di sidebar untuk mengulang dari awal.

## Catatan penting
- LocalStorage hanya untuk demonstrasi, BUKAN penyimpanan aman untuk produksi. Password demo tersimpan apa adanya.
- QRIS dan transfer bank memerlukan data resmi milik toko sebelum dapat dipakai. Kartu Kredit dan GoPay menunggu integrasi payment gateway backend. Konfirmasi pelanggan hanya mengubah status menjadi "Menunggu Konfirmasi"; admin wajib memverifikasi dana masuk sebelum mengubahnya menjadi "Berhasil".
- **Pasang gambar QRIS resmi** di `assets/images/qris.png`. Isi nomor rekening dan nama pemilik rekening resmi pada `PAYMENT_CONFIG.banks` di `js/payment.js`. Jangan memasukkan data contoh. Metode kartu kredit dan GoPay tetap nonaktif sampai backend payment gateway resmi dikonfigurasi.
- Pembayaran asli memerlukan backend (lihat docs/integrasi-midtrans.md). Server Key tidak boleh ada di JavaScript.
- Data hanya ada di browser yang dipakai. Membersihkan data situs akan mengembalikan data demo.
