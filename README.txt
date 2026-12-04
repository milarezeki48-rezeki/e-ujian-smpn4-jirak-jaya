================================================================================
E-UJIAN SMPN 4 JIRAK JAYA (CBT) - Google Apps Script (MVP)
================================================================================
Logo Sekolah:
https://cdn.phototourl.com/anon/2026-11-28-7ee7c09d-eeb4-400c-84cf-981b1a81252f.jpg

ISI PAKET:
1. Code.gs    -> Backend Google Apps Script + Seeder Bank Soal Prakarya
2. Index.html -> Antarmuka Web App (HTML + CSS + JavaScript)
3. README.txt -> Panduan instalasi, format sheet, dan catatan operasional

--------------------------------------------------------------------------------
LANGKAH INSTALASI
--------------------------------------------------------------------------------
1. Buat Google Spreadsheet baru (jangan dipublikasikan secara umum).
2. Buka menu Extensions > Apps Script (atau Ekstensi > Apps Script).
3. Ganti isi file Kode.gs / Code.gs dengan seluruh kode dari file Code.gs, lalu Simpan (Ctrl+S).
4. Di panel File kiri, klik ikon "+" > HTML, beri nama Index (tanpa ekstensi .html),
   tempel seluruh isi file Index.html, lalu Simpan (Ctrl+S).
5. Dari dropdown fungsi di editor Apps Script, pilih setupDatabase() lalu klik Run.
   (Berikan izin akses Spreadsheet saat diminta).
6. Pilih fungsi createInitialAdmin() lalu klik Run satu kali.
   Akun awal admin:
   - Username : administrator
   - Password : administrator
   (Segera ganti password setelah login pertama lewat tombol "Ganti Password").
7. Seluruh sheet data (UJIAN, SOAL, SESI_UJIAN, SISWA, KELAS, MAPEL, USERS)
   dibiarkan kosong selain akun administrator agar dapat diinput manual.
   Jika di Spreadsheet masih terdapat data uji coba lama dan ingin dikosongkan
   kembali (kecuali akun administrator), jalankan fungsi
   resetSemuaDataKecualiAdmin() dari editor Apps Script atau klik tombol
   "Kosongkan Semua Data" pada dashboard Admin.
8. Isi sheet SISWA, KELAS, dan MAPEL langsung di Spreadsheet (atau lewat tab
   "Data Master" di Web App). Pastikan penulisan kolom SISWA.kelas sama
   dengan UJIAN.kelas (atau gunakan SEMUA pada UJIAN.kelas).
   Jika ada perubahan data di Spreadsheet setelah aplikasi berjalan, jalankan
   fungsi syncSpreadsheetData() di editor atau klik tombol "Sinkronkan Spreadsheet"
   di dashboard Admin agar ID kosong & akun siswa otomatis tersinkron.
9. Deploy > New deployment > pilih tipe "Web app":
   - Execute as : Me
   - Who has access: Atur sesuai kebijakan sekolah (mis. Anyone atau domain sekolah).
   - Jangan publikasikan Google Spreadsheet-nya!
10. Buka URL Web App, login sebagai administrator / administrator:
    - Masuk ke tab "Akun Siswa & Pengguna" -> klik "Buat Akun Siswa Massal".
      Password awal siswa otomatis sama dengan NISN dan wajib diganti saat
      login pertama.
    - Tambahkan akun guru/admin/kepala melalui tombol "+ Tambah Pegawai / User"
      di Web App, ATAU secara manual pada sheet USERS dengan bantuan helper
      generateStaffPasswordHash('PasswordAnda') / createStaffAccount(...) di
      editor Apps Script. Jangan pernah menyimpan password teks biasa di USERS.

--------------------------------------------------------------------------------
FORMAT PENTING TIAP SHEET
--------------------------------------------------------------------------------
1. UJIAN:
   - ujianId        : ID unik, contoh:
                      SAS-GJL-2026-PRAKARYA-7
                      SAS-GJL-2026-PRAKARYA-8
                      SAS-GJL-2026-PRAKARYA-9
   - judul          : Nama ujian yang tampil di dashboard siswa
   - jenis          : STS atau SAS
   - mapel          : Nama mata pelajaran
   - kelas          : Harus sama persis dengan SISWA.kelas, atau SEMUA
                      (dapat juga dipisah koma, misal: 7A, 7B)
   - durasiMenit    : Angka durasi pengerjaan dalam menit (mis. 90)
   - tanggalMulai   : Isi sebagai tanggal-waktu spreadsheet
   - tanggalSelesai : Isi sebagai tanggal-waktu spreadsheet
   - status             : AKTIF agar dapat dibuka siswa (DRAFT / NONAKTIF untuk arsip)
   - token              : Token ujian yang dibagikan pengawas
   - modeToken          : MANUAL (rilis/ubah manual) atau OTOMATIS (rotasi berkala)
   - intervalTokenMenit : Interval menit ganti token otomatis (mis. 15)
   - tokenUpdatedAt     : Waktu rilis/pembaruan token terakhir
   - acakSoal           : YA atau TIDAK
   - acakOpsi           : YA atau TIDAK

2. SOAL:
   - soalId         : ID unik dalam satu ujian (mis. S-01, S-02)
   - ujianId        : Harus sama dengan UJIAN.ujianId
   - tipe           : PG atau ESSAY
   - pertanyaan     : Teks pertanyaan
   - opsiA..opsiE   : Isi untuk PG (kosongkan opsiE jika hanya 4 pilihan A-D)
   - kunci          : A / B / C / D / E untuk PG
   - bobot          : Angka bobot soal (mis. 2.5 untuk 40 soal = total 100)
   - gambarUrl      : URL gambar publik yang dapat diakses siswa (opsional)
   - urutan         : Nomor urut tampilan dasar

3. USERS:
   - role               : admin, guru, kepala, atau siswa
   - aktif              : YA atau TIDAK
   - passwordHash & salt: Dihasilkan dengan SHA-256 (helper di Apps Script)
   - wajibGantiPassword : YA untuk memaksa ganti password saat login

--------------------------------------------------------------------------------
BATASAN MVP & REKOMENDASI PRODUKSI
--------------------------------------------------------------------------------
- Penilaian otomatis hanya untuk Pilihan Ganda (PG). Soal ESSAY dinilai manual
  melalui tombol "Detail / Nilai" pada tab Hasil & Nilai Ujian (Guru/Admin).
- Pengacakan opsi mengacak urutan tampilan huruf (A, B, C, D...), tetapi
  sistem menyimpan huruf asal (origKey) sehingga kunci jawaban tetap valid.
- Timer di browser berfungsi sebagai pengingat; backend tetap memeriksa
  tanggalSelesai ujian saat menyimpan dan mengumpulkan jawaban (dengan toleransi
  jaringan 120 detik). Untuk produksi penuh, disarankan menyimpan deadline
  per sesi peserta dan memvalidasi tiap penyimpanan jawaban terhadap deadline
  individu tersebut.
- Google Apps Script & Google Sheets memiliki batas kuota eksekusi bersamaan
  (concurrent execution & LockService) dan bukan platform ideal untuk ujian
  serentak skala besar ratusan siswa dalam satu detik. Lakukan uji beban
  dengan jumlah siswa per sesi yang realistis (mis. per kelas/ruangan).
- Sebelum produksi skala penuh, disarankan menambah: pembatasan percobaan
  login (rate limiting), audit log akses, alur reset password aman, validasi
  jadwal server lebih ketat, backup spreadsheet berkala, dan pengujian keamanan.
================================================================================
