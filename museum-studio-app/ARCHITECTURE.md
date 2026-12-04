# Arsitektur Aplikasi — Museum & Digital Art Studio

![Flowchart Arsitektur Museum Studio](Flowchart.drawio.png)

## Penjelasan Alur Sistem

* **Buka Dashboard & Pilih Menu:** Halaman utama aplikasi tempat pengguna memilih menu di sisi kiri untuk pindah ke empat bagian: melihat koleksi karya, membuat karya baru, melihat ruang pameran, atau menyusun ruang pameran.
* **Ambil Data Karya & Penyimpanan Sementara (`GET /api/artworks` & `artworksStore`):** Saat galeri dibuka, tampilan aplikasi meminta daftar karya ke server, lalu server mengambil data dari tempat penyimpanan sementara di memori (yang awalnya kosong) untuk ditampilkan menjadi kartu-kartu karya di layar.
* **Alur 3 Tahap Buat Karya (`POST /api/artworks`):**
  1. **Atur Ukuran & Warna Kanvas:** Pengguna menentukan ukuran lebar-tinggi bidang gambar dan warna dasarnya terlebih dahulu sebelum area menggambar dimunculkan.
  2. **Gambar di Kanvas:** Pengguna menggambar atau menghapus langsung memakai mouse/layar sentuh di area kanvas, lalu hasil gambarnya diubah menjadi format gambar agar bisa disimpan.
  3. **Isi Detail & Simpan Karya:** Pengguna mengisi judul, jenis media/medium, dan deskripsi karya (atau memakai link gambar yang sudah ada), lalu mengirimkannya ke server. Server memeriksa kelengkapan datanya sebelum menyimpannya ke daftar karya.
* **Lihat & Buat Ruang Pameran (`GET /api/exhibitions` & `POST /api/exhibitions`):** Pengguna bisa melihat daftar ruang pameran beserta urutan karya yang dipajang dan catatan kuratornya, atau membuat ruang pameran baru dengan memilih karya, menentukan nomor urutnya, dan menulis catatan kurator.
* **Garis Putus-Putus (Rencana Pengembangan Berikutnya):**
  * **Tur 360 Derajat:** Rencana mengembangkan ruang pameran menjadi tampilan ruangan 360 derajat yang bisa dilihat sekelilingnya dan diklik karyanya.
  * **Database Permanen (D1 + Drizzle):** Rencana menyimpan data ke database sungguhan agar karya dan pameran tidak hilang saat server dimatikan atau diulang.
  * **Akun & Login Pengguna (Auth JWT):** Rencana menambahkan fitur masuk akun agar data karya dan pameran terhubung dengan pengguna masing-masing.