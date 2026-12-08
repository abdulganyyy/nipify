# Product Requirements Document (PRD): Nipify — Platform Latihan & Simulasi CAT SKD CPNS

**Versi Dokumen:** 1.0  
**Tanggal:** 8 Desember 2026  
**Target Regulasi:** KEPMENPANRB Nomor 674 Tahun 2026  
**Tech Stack Utama:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Supabase (PostgreSQL & Auth)

---

## 1. Ringkasan Proyek & Target Pengguna

### 1.1 Visi Produk
**Nipify** adalah aplikasi web persiapan **Seleksi Kompetensi Dasar (SKD) CPNS** dari nol yang dirancang menyerupai antarmuka dan alur ujian resmi **CAT BKN (Computer Assisted Test Badan Kepegawaian Negara)**, sekaligus menyediakan mode belajar terpandu untuk pemula. Setiap pengguna memiliki akun pribadi agar riwayat skor, pembahasan, progres belajar, dan kelemahan per sub-materi tersimpan aman dan terstruktur.

### 1.2 Target Pengguna
- **Pemula CPNS (First-Timer):** Pelamar yang memulai persiapan dari nol, membutuhkan latihan bertahap per sub-materi tanpa tekanan waktu, dengan pembahasan langsung setelah menjawab.
- **Pejuang Tryout CAT:** Pelamar yang ingin membiasakan diri dengan ritme, tekanan waktu (100 menit untuk 110 soal), navigasi nomor soal, serta evaluasi *passing grade* sesuai aturan resmi **KEPMENPANRB No. 674 Tahun 2026**.
- **Pengguna Multi-Perangkat:** Pelajar yang belajar secara fleksibel melalui laptop/desktop maupun smartphone (*mobile-responsive*).

### 1.3 Tujuan Utama Produk
1. Memberikan pengalaman simulasi ujian yang akurat mengikuti bobot nilai, durasi, jumlah soal, dan ambang batas terbaru tahun anggaran 2026.
2. Membantu pemula memahami pola soal TWK, TIU, dan TKP secara bertahap lewat **Mode Belajar** dan evaluasi kelemahan sub-materi di **Dashboard Progress**.
3. Menjaga fokus membaca soal teks panjang maupun visual dengan antarmuka bersih berbasis putih, minim distraksi, dan nyaman di mata dalam sesi belajar panjang.

---

## 2. Aturan & Kisi-Kisi SKD (Berdasarkan Surat Edaran Resmi 2026)

Sumber hukum: **Keputusan Menteri PANRB Nomor 674 Tahun 2026** (*Mekanisme Seleksi Pengadaan Pegawai Negeri Sipil dan Nilai Ambang Batas Seleksi Kompetensi Dasar Tahun Anggaran 2026*, ditetapkan 20 November 2026) pada `edaran/2026kepmenpanrb674.pdf`.

### 2.1 Struktur Ujian, Durasi, & Pembobotan (Lampiran I Huruf F)

| Parameter | Ketentuan Resmi KEPMENPANRB No. 674 Tahun 2026 |
| :--- | :--- |
| **Total Soal** | **110 butir soal** |
| **Komposisi Subtes** | **TWK:** 30 soal · **TIU:** 35 soal · **TKP:** 45 soal |
| **Durasi Ujian** | **100 menit** (Umum) · **130 menit** (Khusus penyandang disabilitas sensorik netra pada kebutuhan khusus penyandang disabilitas) |
| **Pembobotan TWK & TIU** | Jawaban benar = **5** · Jawaban salah atau tidak menjawab = **0** |
| **Pembobotan TKP** | Setiap opsi (A–E) memiliki bobot bernilai **paling rendah 1 dan paling tinggi 5** · Tidak menjawab = **0** |
| **Nilai Maksimal** | **550** (TWK: **150**, TIU: **175**, TKP: **225**) |

### 2.2 Nilai Ambang Batas / Passing Grade (Lampiran II)

| Kategori Kebutuhan | Syarat Kelulusan Passing Grade |
| :--- | :--- |
| **Kebutuhan Umum** (dan Kebutuhan Khusus Putra/Putri Kalimantan & Wilayah Perbatasan sesuai ketentuan umum/khusus terkait) | **TWK ≥ 65**, **TIU ≥ 80**, **TKP ≥ 166** |
| **Kebutuhan Khusus Cum Laude & Diaspora** | **Nilai Kumulatif SKD ≥ 311**, **TIU ≥ 85** |
| **Kebutuhan Khusus Penyandang Disabilitas & Putra/Putri Papua** | **Nilai Kumulatif SKD ≥ 286**, **TIU ≥ 60** |
| **Kebutuhan Khusus Olahragawan Berprestasi** | Nilai terendah dari pelamar pada kategori kebutuhan khusus olahragawan berprestasi (peringkat kompetitif internal; di aplikasi ditandai sebagai mode simulasi informatif) |

> [!NOTE]
> Aplikasi perlu menyediakan pilihan kategori formasi (*default*: **Kebutuhan Umum**) pada profil pengguna dan opsi simulasi agar kalkulasi status **Lulus / Tidak Lulus Passing Grade** akurat sesuai jalur yang diambil peserta.

### 2.3 Kisi-Kisi Materi Resmi SKD 2026 (Lampiran I Huruf F.1)

1. **Tes Wawasan Kebangsaan (TWK) — 5 Sub-Materi:**
   - **Nasionalisme** (mampu mewujudkan kepentingan nasional melalui cita-cita dan tujuan yang sama dengan tetap mempertahankan identitas nasional)
   - **Integritas** (mampu menjunjung tinggi kejujuran, ketangguhan, komitmen, dan konsistensi sebagai satu kesatuan sikap untuk mencapai tujuan nasional)
   - **Bela Negara** (mampu berperan aktif dalam mempertahankan eksistensi bangsa dan negara)
   - **Empat Konsensus Kebangsaan / Pilar Negara** (membentuk karakter positif melalui pemahaman dan pengamalan nilai-nilai dalam **Pancasila**, **UUD NRI Tahun 1945**, **NKRI**, dan **Bhinneka Tunggal Ika**)
   - **Bahasa Indonesia** (mampu menggunakan bahasa Indonesia sebagai bahasa persatuan yang sangat penting kedudukannya dalam kehidupan bermasyarakat, berbangsa, dan bernegara)

2. **Tes Intelegensia Umum (TIU) — 3 Kelompok, 10 Sub-Materi:**
   - **Kemampuan Verbal:**
     1. *Silogisme* (penalaran deduktif — menarik simpulan logis dari dua pernyataan atau lebih)
     2. *Penalaran Induktif* (mengamati pola/bukti khusus untuk menarik kesimpulan umum)
     3. *Analitis* (menganalisis informasi yang diberikan dan menarik kesimpulan)
   - **Kemampuan Numerik:**
     4. *Berhitung* (kemampuan hitung sederhana)
     5. *Deret Angka* (melihat pola hubungan angka)
     6. *Perbandingan Kuantitatif* (menarik kesimpulan berdasarkan dua data kuantitatif yang diberikan)
     7. *Soal Cerita* (melakukan analisis kuantitatif dari informasi yang diberikan)
   - **Kemampuan Figural:**
     8. *Serial* (melihat pola hubungan dalam bentuk gambar berseri)
     9. *Analogi* (membandingkan dua gambar yang memiliki hubungan tertentu dan mengaplikasikannya pada kondisi lain)
     10. *Penalaran Matriks* (menganalisis hubungan antar-elemen gambar dalam baris dan kolom matriks untuk melengkapi bagian yang rumpang)

3. **Tes Karakteristik Pribadi (TKP) — 6 Sub-Materi:**
   - **Pelayanan Publik**
   - **Jejaring Kerja**
   - **Sosial Budaya**
   - **Teknologi Informasi dan Komunikasi (Adaptasi TIK)**
   - **Profesionalisme**
   - **Anti Radikalisme**

---

### 2.4 Inventaris & Pemetaan Bahan Ajar Lokal (`materi/`)

Seluruh dokumen di `edaran/` dan `materi/` telah dipindai dan dapat dibaca. Berikut kondisi aktual dari **10 file** pada folder `materi/`:

| No | Nama File | Jumlah Halaman / Isi | Ringkasan Cakupan & Catatan Kualitas |
| :-: | :--- | :--- | :--- |
| 1 | `2537. Drilling Semua Jenis Soal CPNS Best Seller 2019.pdf` | 724 hal (lengkap) | Terbitan Grasindo (cet. 2017). Memuat ringkasan & soal **TKP** (dengan bobot skor 1–5 per opsi, klasifikasi aspek lama pra-2021), **TIU** (Verbal klasik: sinonim, antonim, analogi, pengelompokan kata; Numerik/Kuantitatif lengkap termasuk berhitung, deret, aritmetika, geometri), dan **TWK** lengkap termasuk **Kemampuan Berbahasa Indonesia & Pemahaman Bacaan**. Juga memuat psikotes PnP (non-SKD). |
| 2 | `2543. CPNS 2019 2020.pdf` | 614 hal (lengkap) | Terbitan Grasindo (2018). Memuat ringkasan & soal **TWK** (Pancasila, UUD 1945, NKRI, Bhinneka), **TIU** (Analogi, Sinonim, Antonim, Pengelompokan Kata, Pemahaman Bacaan, Deret Angka/Huruf, Hitung Cepat, Penalaran Logis/Silogisme, Analitis, Soal Cerita Matematika), **TKP** (bobot skor 1–5, aspek lama), + 3 paket Simulasi CAT & Tes Spasial (*Klasifikasi Gambar*, di bagian Psikotes). |
| 3 | `BANK SOAL TIU, TKW DAN TKP ASN-CPNS.pdf` | 612 hal (lengkap) | Berisi 30 paket soal + pembahasan tanpa ringkasan teori: Deret, Matematika Dasar, Sinonim, Antonim, Analogi Kata, Pemahaman Wacana, Penalaran Logis, Analitis, Sejarah, UU, Tata Negara, Kebijakan Pemerintah, Kewarganegaraan, **TKP** (2 paket lengkap bobot skor 1–5 per opsi), Kompilasi TWK, & 2 Try Out CAT. |
| 4 | `CPNS 2023 2024.pdf` | 765 hal (lengkap) | Memuat ringkasan **TWK** (Pancasila, UUD 1945, Bhinneka, NKRI), **TIU** (Verbal, Numerikal, Logika Deduksi, Logika Analisis), **TKP** ringkasan materi, **10 Paket Soal & Pembahasan CAT**, serta Bagian 7 **Tes Figural** (Deret & Analogi gambar berbasis gambar/scan). |
| 5 | `Peringkat 1 SKD CPNS 2023-2024.pdf` | 102 hal (lengkap) | Memuat 1 paket lengkap **110 soal + pembahasan SKD** (30 TWK, 35 TIU, 45 TKP) yang paling mendekati struktur modern: mencakup **TWK** (Nasionalisme, Integritas, Bela Negara, Pilar Negara), **TIU** (termasuk Figural Serial, Ketaksamaan, Analogi, dan 1 soal Matriks 3×3), serta **TKP 45 soal dengan tabel skor 1–5 lengkap** mencakup aspek **TIK** dan **Anti-Radikalisme**. |
| 6 | `TIU - ANALOGI.pdf` | 13 hal (lengkap) | Kumpulan 100 soal + pembahasan **TIU Analogi Verbal** (`A : B = C : D`). Tidak ada ringkasan materi. |
| 7 | `SOAL_TIU_ANALOGI.docx` | 844 paragraf (lengkap) | Bank soal + pembahasan **TIU Analogi Verbal** (varian/duplikat materi serupa dengan `TIU - ANALOGI.pdf`). |
| 8 | `[276] [E-B.O.O.K] THE MASTER SKD CPNS & KEDINASAN 2024-2025.pdf` | **94 hal PDF (TERPOTONG)** | Daftar isi mencantumkan 280 halaman (TWK, TIU, TKP), namun **file PDF ini hanya berisi hingga halaman buku ke-75**. Hanya memuat **Ringkasan Materi TWK lengkap** (Integritas, Nasionalisme, Bela Negara, Pilar Negara, Bahasa Indonesia) + soal latihan Integritas, Nasionalisme, Bela Negara, dan Pilar Negara (pembahasan terpotong di nomor 12). **Seluruh bagian TIU, TKP, dan latihan Bahasa Indonesia tidak terdapat dalam file ini.** |
| 9 | `[277] [E-B.O.O.K] FOKUS TIU SKD CPNS & KEDINASAN 2024-2025.pdf` | **141 hal PDF (TERPOTONG)** | Daftar isi mencantumkan 195 halaman (seluruh sub-materi TIU), namun **file PDF ini hanya berisi hingga halaman buku ke-68**. Hanya memuat **Analogi Verbal**, **Penalaran Logis (Silogisme)**, dan **pengantar Analitis (3 contoh soal)**. **Bagian Numerik dan Figural tidak terdapat dalam file ini.** |
| 10 | `[292] [E-B.O.O.K.] 1000 BANK SOAL CPNS-ASN-PPPK 2024-2025 - DILENGKAPI PEMBAHASAN.pdf` | 74 hal (lengkap) | Memuat 1 paket latihan SKD 100 soal (35 TWK, 30 TIU, 35 TKP) + 327 soal Bank Soal TWK. **Catatan penting:** kunci/pembahasan TKP pada file ini hanya menyebut 1 huruf opsi terbaik dan **tidak mencantumkan rincian bobot skor 1–5** untuk keempat opsi lainnya. |

#### Matriks Kesenjangan Kisi-Kisi SKD 2026 vs Bahan Ajar Lokal

| Subtes | Sub-Materi Resmi 2026 | Status Ketersediaan Lokal | Sumber Utama di `materi/` | Catatan & Tindak Lanjut saat Generate JSON |
| :--- | :--- | :---: | :--- | :--- |
| **TWK** | Nasionalisme | **Tersedia** | `[276]`, `Peringkat 1`, `[292]`, `cpns23` | Materi & soal memadai. |
| **TWK** | Integritas | **Tersedia** | `[276]`, `Peringkat 1` | Materi & 30 soal khusus di `[276]`. |
| **TWK** | Bela Negara | **Tersedia** | `[276]`, `Peringkat 1` | Materi & 30 soal khusus di `[276]`. |
| **TWK** | Empat Konsensus Kebangsaan (Pancasila, UUD 1945, NKRI, Bhinneka) | **Melimpah** | `2537`, `2543`, `BANK SOAL`, `cpns23`, `[292]`, `[276]`, `Peringkat 1` | Sangat cukup; lakukan kurasi terhadap pasal/aturan lama jika buku terbitan 2017–2019. |
| **TWK** | Bahasa Indonesia | **Terbatas / Parsial** | `2537` (Bab 13 Ringkas 9–10), `[276]` (ringkasan saja), `[292]` (1 soal) | **Perlu suplementasi soal** kalimat efektif, ejaan (EYD V), dan simpulan paragraf karena `[276]` terpotong sebelum soal Bahasa Indonesia. |
| **TIU** | Verbal: Silogisme (Penalaran Deduktif) | **Tersedia** | `[277]`, `2543`, `BANK SOAL`, `cpns23`, `Peringkat 1` | Soal & pembahasan melimpah. |
| **TIU** | Verbal: Penalaran Induktif | **KOSONG / BELUM ADA** | — *(tidak terpisah di bahan lokal)* | **Gap Kritis 2026:** Kisi-kisi 2026 memasukkan *Penalaran Induktif* (bukan Analogi Verbal/Sinonim/Antonim). Agent harus men-generate bank soal baru untuk sub-materi ini dari nol. |
| **TIU** | Verbal: Analitis | **Tersedia** | `2543`, `BANK SOAL`, `cpns23`, `Peringkat 1` | Cukup memadai (`[277]` terpotong, gunakan 4 sumber lainnya). |
| **TIU** | Numerik: Berhitung | **Tersedia** | `2537`, `2543`, `BANK SOAL`, `cpns23`, `Peringkat 1` | Soal hitungan cepat, pecahan, persentase, aljabar sangat cukup. |
| **TIU** | Numerik: Deret Angka | **Tersedia** | `2537`, `2543`, `BANK SOAL`, `cpns23`, `Peringkat 1` | Melimpah (fokus pada deret angka sesuai 2026). |
| **TIU** | Numerik: Perbandingan Kuantitatif | **Terbatas / Tersebar** | `2537`, `Peringkat 1`, tersebar di paket soal `cpns23` | Soal perbandingan hubungan $P$ dan $Q$ perlu dikurasi/ditambah agar seimbang. |
| **TIU** | Numerik: Soal Cerita | **Tersedia** | `2537`, `2543`, `BANK SOAL`, `cpns23`, `Peringkat 1` | Sangat cukup. |
| **TIU** | Figural: Serial | **Terbatas (Berbasis Gambar)** | `Peringkat 1`, `cpns23` (Bagian 7) | Soal ada, namun berbentuk gambar scan/vektor sehingga perlu dibuat ulang menjadi SVG/PNG bersih saat di-seed ke aplikasi. |
| **TIU** | Figural: Analogi | **Terbatas (Berbasis Gambar)** | `Peringkat 1`, `cpns23` (Bagian 7) | Sama seperti Serial, perlu asset gambar bersih. *(Catatan: `2543` hal. 465 berisi Klasifikasi Gambar yang tidak ada di kisi-kisi 2026).* |
| **TIU** | Figural: Penalaran Matriks | **SANGAT MINIM (Hanya 1 soal)** | `Peringkat 1` (hal. 59 no. 34) | **Gap Kritis 2026:** Menggantikan *Ketaksamaan Gambar*. Perlu pembuatan bank soal + asset SVG/gambar matriks baru. |
| **TKP** | Pelayanan Publik | **Tersedia** | `Peringkat 1`, `2537`, `2543`, `BANK SOAL`, `cpns23` | Pastikan hanya mengimpor soal yang memiliki skor lengkap 1–5 (`[292]` perlu pelengkapan bobot skor manual). |
| **TKP** | Jejaring Kerja | **Tersedia** | `Peringkat 1`, `2537`, `2543`, `BANK SOAL`, `cpns23` | Cukup. |
| **TKP** | Sosial Budaya | **Tersedia** | `Peringkat 1`, `2537`, `2543`, `BANK SOAL`, `cpns23` | Cukup. |
| **TKP** | Adaptasi terhadap TIK | **Terbatas** | `Peringkat 1` | **Perlu suplementasi** (literasi digital, keamanan data ASN, adaptasi AI/e-government) karena buku 2017–2019 belum memisahkannya. |
| **TKP** | Profesionalisme | **Tersedia** | `Peringkat 1`, `2537`, `2543`, `BANK SOAL`, `cpns23` | Cukup. |
| **TKP** | Anti Radikalisme | **SANGAT MINIM** | `Peringkat 1` (sebagian soal di paket 45 soal) | **Gap Kritis 2026:** Tidak ada pada buku terbitan 2017–2019 (`2537`, `2543`, `BANK SOAL`). Perlu suplementasi soal TKP Anti-Radikalisme beserta bobot 1–5. |
| *Di luar 2026* | *TIU Sinonim, Antonim, Analogi Verbal, Pengelompokan Kata; Figural Ketaksamaan/Klasifikasi* | **Melimpah** | `TIU - ANALOGI.pdf`, `SOAL_TIU_ANALOGI.docx`, `[277]`, `2537`, `2543` | Tidak masuk dalam rincian sub-materi KEPMENPANRB 674/2026; dapat ditandai sebagai **Materi Suplemen / Opsional** di Mode Belajar agar tidak membingungkan target tryout 2026. |

---

## 3. Fitur Utama (Core Features)

### 3.1 Autentikasi Sederhana (Username & Password)
- **Registrasi Akun:** Pengguna cukup mengisi `username`, `password`, konfirmasi `password`, serta pilihan opsional kategori formasi (`Umum`, `Cum Laude / Diaspora`, `Disabilitas / Putra-Putri Papua`).
- **Login:** Masuk menggunakan `username` dan `password` saja, tanpa konfirmasi email atau OTP.
- **Manajemen Profil Sederhana:** Pengguna dapat mengubah kategori formasi target (*passing grade*) atau mengganti password.

### 3.2 Mode Belajar (Khusus Pemula)
- **Filter Bertingkat:** Pilih berdasarkan Subtes (**TWK**, **TIU**, **TKP**) lalu pilih Sub-materi spesifik (contoh: *Silogisme*, *Deret Angka*, *Anti Radikalisme*, atau *Semua Sub-materi*).
- **Tanpa Tekanan Waktu (Default):** Tidak ada *countdown* yang menghentikan sesi, disertai opsi toggle **"Aktifkan Timer Latihan"** (misalnya 60 detik/soal) sebagai pengukur kecepatan baca.
- **Pembahasan Instan (*Immediate Feedback*):** Begitu pengguna memilih dan mengonfirmasi jawaban untuk 1 soal:
  - Untuk **TWK & TIU:** Opsi benar disorot **Hijau** (+5 poin), opsi salah yang dipilih disorot **Merah** (0 poin), lalu kotak pembahasan langsung muncul di bawah soal.
  - Untuk **TKP:** Menampilkan **bobot skor seluruh opsi (1–5)** beserta alasan mengapa opsi bernilai 5 paling ideal dan opsi lainnya bernilai lebih rendah.
- **Navigasi & Penyimpanan Progres:** Riwayat soal yang sudah dikerjakan dalam Mode Belajar tersimpan per `user_id` agar pengguna bisa melanjutkan atau mengulang sub-materi yang belum dikuasai.

### 3.3 Mode Simulasi CAT SKD (Mirip CAT BKN)
- **Konfigurasi Paket Tryout:**
  - Paket simulasi standar **110 soal** (**30 TWK → 35 TIU → 45 TKP**) dengan durasi **100 menit** (atau **130 menit** jika mode disabilitas sensorik netra dipilih).
  - Soal disajikan satu per satu per layar seperti antarmuka CAT BKN resmi.
- **Mekanisme Pengerjaan CAT BKN:**
  - **Timer Mundur Otomatis** persisten (berbasis timestamp `started_at` + durasi di server/database agar *refresh* browser tidak mereset waktu). Memberikan peringatan visual (**Merah**) saat waktu tersisa $\le 5$ menit.
  - **Panel Navigasi Nomor Soal (1–110):**
    - Di Desktop: Panel grid permanen di sisi kanan layar.
    - Di Mobile: Tombol sticky di header/bottom bar yang membuka **Sheet/Drawer** berisi grid nomor soal agar area baca soal tetap lega.
    - **Indikator Warna Nomor Soal:** Putih/Abu-abu (belum dikunjungi / belum dijawab), **Hijau** (sudah dijawab), **Merah** (belum dijawab — opsi opsional ditandai/dilewati saat mengerjakan), **Biru** (soal yang sedang dibuka).
  - **Aksi Soal:** Tombol **"Simpan & Lanjutkan"** (menyimpan jawaban pilihan dan berpindah ke nomor berikutnya) dan **"Lewatkan Soal Ini"** (berpindah tanpa menyimpan jawaban).
  - **Submit & Auto-Submit:** Tombol **"Selesai Ujian"** memicu dialog konfirmasi (menampilkan jumlah soal terjawab vs belum terjawab). Jika timer habis (`00:00:00`), jawaban yang sudah tersimpan otomatis dikirim (*auto-submit*) dan sesi ditutup.
- **Halaman Hasil & Review Pembahasan:**
  - Langsung menyimpan skor akhir ke tabel `exam_sessions` dan detail jawaban ke `user_answers`.
  - Menampilkan **Kartu Skor per Subtes** (TWK, TIU, TKP, Total /550) beserta perbandingan terhadap nilai ambang batas kategori formasi pengguna.
  - Menampilkan **Badge Status Kelulusan**: **LULUS PASSING GRADE** (Hijau) atau **TIDAK LULUS PASSING GRADE** (Merah) lengkap dengan rincian subtes mana yang belum memenuhi syarat.
  - Tombol **"Review Pembahasan"** untuk meninjau semua 110 soal (bisa difilter: *Semua*, *Salah / Skor Tidak Maksimal*, *Per Subtes*).

### 3.4 Dashboard Progress & Evaluasi
- **Statistik Ringkas Pengguna:** Total simulasi selesai, skor tertinggi, rata-rata skor 5 tryout terakhir, serta persentase kelulusan passing grade.
- **Grafik Perkembangan Nilai:** Grafik garis (*line chart*) tren skor Total, TWK, TIU, dan TKP lintas sesi simulasi dari waktu ke waktu, disertai garis referensi ambang batas.
- **Analisis Kelemahan Sub-Materi:**
  - Menghitung performa pengguna di setiap `sub_materi` dari gabungan hasil **Simulasi CAT** dan **Mode Belajar**.
  - **TWK & TIU:** Dihitung dari persentase akurasi jawaban benar ($\frac{\text{jumlah benar}}{\text{total soal dikerjakan}} \times 100\%$).
  - **TKP:** Dihitung dari persentase pencapaian poin terhadap skor maksimal ($\frac{\text{total skor diperoleh}}{\text{jumlah soal} \times 5} \times 100\%$).
  - Menampilkan daftar **"Prioritas Belajar"** (3–5 sub-materi terlemah dengan tombol pintas **"Latih Sub-Materi Ini"** menuju Mode Belajar).
- **Riwayat Tryout:** Tabel/list seluruh sesi ujian terdahulu dengan akses cepat kembali ke rincian hasil & pembahasan.

### 3.5 Manajemen Bank Soal (Workflow Lokal -> Seeding JSON)
- **Prinsip Workflow:** Soal **tidak** di-generate lewat LLM di dalam aplikasi web saat runtime. Sebaliknya:
  1. Agent/operator memproses materi lokal (`materi/`) dan kisi-kisi 2026 menjadi file JSON terstruktur (misal `data/questions/<paket_atau_subtes>.json`) di repositori lokal.
  2. Validasi skema JSON dijalankan terlebih dahulu (memastikan bobot skor TKP A–E bernilai 1–5 lengkap, gambar soal figural tersedia di `public/images/questions/` atau Supabase Storage, serta tag `sub_materi` valid).
  3. Script seeding lokal (`npm run seed:questions`) mengunggah/upsert isi JSON secara idempoten ke tabel `questions` di Supabase menggunakan `SUPABASE_SERVICE_ROLE_KEY`.

---

## 4. Panduan Desain UI/UX

### 4.1 Prinsip Desain
- **Clean, Minimalist & Lega (*Generous Whitespace*):** Area baca soal diberi *max-width* optimal (`~65–72ch`), ukuran font nyaman ($\ge 16\text{px}$ pada body soal di mobile & desktop), *line-height* `1.65`, dan jarak antar opsi yang lapang agar tidak melelahkan mata saat membaca wacana panjang.
- **Mobile-First & Desktop-Friendly:** Tombol aksi utama di mobile mudah dijangkau ibu jari (*sticky bottom bar* untuk *Lewatkan* / *Simpan & Lanjutkan* saat simulasi), tanpa *horizontal scroll*.
- **Konsistensi shadcn/ui:** Seluruh elemen interaktif menggunakan komponen standar **shadcn/ui** agar aksesibel (dukungan keyboard, ARIA labels, focus ring) dan seragam.

### 4.2 Daftar Komponen shadcn/ui yang Digunakan

| Komponen shadcn/ui | Fungsi di Aplikasi |
| :--- | :--- |
| `Card` | Wadah soal utama, kartu ringkasan skor subtes, kartu daftar sub-materi, dan kartu login/register. |
| `Button` | Aksi utama (*Simpan & Lanjutkan*, *Mulai Simulasi*), *Lewatkan*, tombol navigasi nomor soal, dan filter. |
| `Input` & `Form` | Input username & password (dengan validasi pesan error inline) dan form pengaturan profil. |
| `Badge` | Label subtes (`TWK`/`TIU`/`TKP`), tag `sub_materi`, status `LULUS` / `TIDAK LULUS`, dan label skor opsi TKP (`+5` s.d. `+1`). |
| `Dialog` | Konfirmasi **"Selesai Ujian"**, peringatan timer habis, serta modal konfirmasi reset latihan. |
| `Sheet` (Drawer) | Panel navigasi 110 nomor soal pada tampilan HP (*slide-over drawer* dari kanan/bawah). |
| `Tabs` | Berpindah antara subtes pada halaman Review Pembahasan atau Statistik Dashboard (`Overview` / `TWK` / `TIU` / `TKP`). |
| `Progress` | Indikator progres soal terjawab ($\text{terjawab} / 110$) dan bar pencapaian akurasi tiap sub-materi. |
| `RadioGroup` / Custom Option Cards | Pilihan opsi A–E yang dapat diklik pada seluruh area kartu opsi agar nyaman di layar sentuh. |
| `Alert` | Banner peringatan sisa waktu menipis ($\le 5$ menit) atau informasi ketidaklengkapan syarat passing grade. |

### 4.3 Palet Warna (Base Putih)

| Peran Warna | Token Semantik | Kode Warna Referensi (Tailwind) | Penggunaan Spesifik |
| :--- | :--- | :--- | :--- |
| **Putih (Base)** | `--background`, `--card` | `#FFFFFF` / `#F8FAFC` (surface ringan) | Latar belakang utama halaman & kartu soal untuk kontras teks tinggi (`#0F172A`) dan kenyamanan baca jangka panjang. |
| **Biru (Primary)** | `--primary` | `#2563EB` (`blue-600`) | Tombol aksi utama (*Simpan & Lanjutkan*, *Masuk*), border/latar opsi yang sedang dipilih, dan indikator **nomor soal yang sedang dibuka** pada panel navigasi CAT. |
| **Hijau (Success)** | `--success` | `#16A34A` (`green-600`) | Indikator **nomor soal sudah dijawab** pada navigasi CAT, sorotan jawaban benar (+5), nilai skor 5 di TKP, dan badge **LULUS Passing Grade**. |
| **Merah (Destructive)** | `--destructive` | `#DC2626` (`red-600`) | Indikator **nomor soal belum dijawab** (atau saat mode review menandai soal salah/kosong), peringatan **timer kritis ($\le 5$ menit)**, dan status **TIDAK LULUS Passing Grade**. |

### 4.4 Struktur Layout Layar Simulasi CAT (Responsif)
- **Desktop ($\ge 1024\text{px}$):**
  - *Top Header:* Logo ringkas, nama paket ujian, badge subtes aktif, **Timer Mundur**, dan tombol **"Selesai Ujian"**.
  - *2-Column Workspace:* Kiri (70%) berisi `Card` soal, gambar (jika ada soal figural), pilihan A–E, dan tombol **Lewatkan** / **Simpan & Lanjutkan**. Kanan (30%) berisi panel tetap grid 110 nomor soal (dikelompokkan atau berurutan 1–110 dengan legenda warna Biru/Hijau/Merah) dan `Progress` total terjawab.
- **Mobile ($< 1024\text{px}$):**
  - *Sticky Top Bar:* Nomor soal (`Soal 14/110`), Timer Mundur, dan tombol **"Daftar Soal"** yang membuka `Sheet` drawer grid 110 nomor.
  - *Main Content:* Kartu soal memenuhi lebar layar dengan *padding* lega.
  - *Sticky Bottom Bar:* Tombol **"Lewatkan"** dan **"Simpan & Lanjutkan"** (Biru Primary) sejajar penuh lebar.

---

## 5. Arsitektur Teknis & Skema Database (Supabase)

### 5.1 Tech Stack
- **Framework:** Next.js 15+ (App Router, Server Components, Server Actions / Route Handlers)
- **Bahasa:** TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS + shadcn/ui + Lucide Icons + Recharts (untuk grafik Dashboard)
- **Backend & Database:** Supabase (PostgreSQL, Supabase Auth, `@supabase/ssr`)

### 5.2 Strategi Autentikasi (Username + Password tanpa Verifikasi Email)
Karena Supabase Auth secara bawaan mewajibkan `email` atau `phone`, aplikasi menerapkan pola **Synthetic Internal Email Mapping** secara transparan di layer aplikasi (Server Action):
1. **Normalisasi Username:** Input `username` divalidasi dengan regex `^[a-zA-Z0-9_]{3,24}$` dan diubah menjadi huruf kecil (`lowercase`), misal `Budi_ASN` $\rightarrow$ `budi_asn`.
2. **Pemetaan Internal:** Di balik layar (sisi server/client sebelum memanggil `supabase.auth`), `username` dipetakan menjadi email internal sintetis:
   `budi_asn` $\rightarrow$ `budi_asn@skd.local` (domain internal konsisten, tidak pernah dikirimkan email sungguhan).
3. **Konfigurasi Supabase Auth (Tanpa Verifikasi Email):**
   - Pada dashboard Supabase (**Authentication → Providers → Email**), matikan opsi **"Confirm email"** sehingga `supabase.auth.signUp()` langsung menghasilkan sesi aktif (`session` langsung terbit) dan pengguna bisa langsung masuk ke aplikasi.
   - *(Opsional pengamanan tambahan)* Gunakan Server Action dengan Supabase Admin Client (`auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { username } })`) saat registrasi agar format email sintetis tervalidasi di server, lalu langsung panggil `signInWithPassword` untuk membuat cookie sesi pengguna.
4. **Penyimpanan Username di `profiles`:** Trigger database PostgreSQL otomatis menyisipkan baris ke tabel `public.profiles` ketika baris baru dibuat di `auth.users`, dengan kolom `username` unik (`UNIQUE`) untuk mencegah duplikasi nama pengguna.

### 5.3 Skema Database PostgreSQL (Supabase)

```sql
-- 1. Tabel profiles: menyimpan identitas publik & target kategori passing grade
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE,
  target_category TEXT NOT NULL DEFAULT 'umum'
    CHECK (target_category IN ('umum', 'cumlaude_diaspora', 'disabilitas_papua')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel questions: mendukung soal teks & figural (image_url), serta skor TWK/TIU (5/0) & TKP (1-5)
CREATE TABLE public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_code TEXT NOT NULL UNIQUE, -- Kode unik idempoten untuk script seed JSON (mis: 'TWK-2026-001')
  subtest TEXT NOT NULL CHECK (subtest IN ('TWK', 'TIU', 'TKP')),
  topic_group TEXT,                   -- Misal untuk TIU: 'Verbal' | 'Numerik' | 'Figural'
  sub_materi TEXT NOT NULL,           -- Misal: 'Silogisme', 'Penalaran Matriks', 'Anti Radikalisme'
  is_official_2026 BOOLEAN NOT NULL DEFAULT TRUE, -- FALSE jika materi suplemen (mis: Analogi Verbal klasik)
  package_tag TEXT,                   -- Opsional: pengelompokan paket tryout (mis: 'paket-1', 'bank-umum')
  question_text TEXT NOT NULL,
  question_image_url TEXT,            -- Wajib/opsional untuk soal TIU Figural
  -- Format options JSONB: [{"key":"A","text":"...","score":5,"image_url":null}, ...]
  options JSONB NOT NULL,
  correct_option TEXT,                -- 'A'..'E' untuk TWK/TIU; opsional (opsi skor 5) untuk TKP
  explanation TEXT NOT NULL,
  source_ref TEXT,                    -- Referensi asal materi (mis: 'Peringkat 1 hal. 59' atau 'Generated-2026')
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel exam_sessions: sesi latihan belajar maupun simulasi CAT
CREATE TABLE public.exam_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('study', 'simulation')),
  title TEXT NOT NULL,                -- Misal: 'Simulasi CAT SKD Paket 1' atau 'Latihan TIU: Silogisme'
  passing_grade_category TEXT NOT NULL DEFAULT 'umum'
    CHECK (passing_grade_category IN ('umum', 'cumlaude_diaspora', 'disabilitas_papua')),
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed', 'expired')),
  duration_seconds INTEGER,           -- 6000 (100 mnt) / 7800 (130 mnt) untuk simulation; NULL untuk study bebas
  question_ids UUID[] NOT NULL,       -- Urutan tetap soal (110 UUID untuk CAT; dinamis untuk Mode Belajar)
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  score_twk INTEGER NOT NULL DEFAULT 0,
  score_tiu INTEGER NOT NULL DEFAULT 0,
  score_tkp INTEGER NOT NULL DEFAULT 0,
  total_score INTEGER NOT NULL DEFAULT 0,
  is_passed BOOLEAN
);

-- 4. Tabel user_answers: jawaban per butir soal per sesi
CREATE TABLE public.user_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.exam_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  question_order INTEGER NOT NULL,    -- Posisi nomor urut (1..110) di sesi tersebut
  selected_option TEXT CHECK (selected_option IN ('A', 'B', 'C', 'D', 'E')),
  score_earned INTEGER NOT NULL DEFAULT 0 CHECK (score_earned BETWEEN 0 AND 5),
  is_skipped BOOLEAN NOT NULL DEFAULT FALSE,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, question_id)
);

-- Indeks untuk performa query dashboard & navigasi sesi
CREATE INDEX idx_questions_subtest_materi ON public.questions(subtest, sub_materi);
CREATE INDEX idx_exam_sessions_user_status ON public.exam_sessions(user_id, status, started_at DESC);
CREATE INDEX idx_user_answers_session ON public.user_answers(session_id, question_order);
CREATE INDEX idx_user_answers_user_question ON public.user_answers(user_id, question_id);
```

### 5.4 Aturan Row Level Security (RLS)

```sql
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_answers ENABLE ROW LEVEL SECURITY;

-- PROFILES: pengguna hanya bisa melihat dan mengubah profilnya sendiri
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- QUESTIONS: dapat dibaca oleh seluruh user terautentikasi; tulis/update hanya oleh service_role (seed script)
CREATE POLICY "Authenticated users can read questions"
  ON public.questions FOR SELECT
  TO authenticated
  USING (true);

-- EXAM SESSIONS: isolasi penuh per user_id
CREATE POLICY "Users can manage own exam sessions"
  ON public.exam_sessions FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- USER ANSWERS: isolasi penuh per user_id dan harus merujuk pada sesi milik sendiri
CREATE POLICY "Users can manage own answers"
  ON public.user_answers FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.exam_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  );
```

> [!IMPORTANT]
> **Integritas Skor di Server:** Perhitungan `score_earned`, `score_twk`, `score_tiu`, `score_tkp`, `total_score`, dan `is_passed` wajib dieksekusi di **Server Action / Route Handler** (bukan di browser) dengan membaca bobot skor asli dari tabel `questions`, sekaligus memvalidasi batas waktu (`NOW() <= started_at + duration_seconds + toleransi`). Pada saat ujian `in_progress` di Mode Simulasi, API tidak boleh mengirimkan field `score`, `correct_option`, maupun `explanation` ke klien hingga sesi berstatus `completed`.

---

### 5.5 Format Standar JSON Bank Soal (Untuk Workflow Generate & Seeding)

Struktur JSON dirancang seragam untuk ketiganya (**TWK**, **TIU**, dan **TKP**) dengan array `options` yang secara eksplisit menyimpan bobot `score` per opsi:
- **TWK & TIU:** Tepat 1 opsi memiliki `"score": 5` dan 4 opsi lainnya `"score": 0` (dengan `correct_option` menunjuk kunci tersebut).
- **TKP:** Kelima opsi A–E masing-masing memiliki bobot unik `"score"` bernilai `1`, `2`, `3`, `4`, dan `5`.

```json
{
  "schema_version": "1.0",
  "batch_name": "skd-2026-batch-01",
  "questions": [
    {
      "external_code": "TWK-2026-0001",
      "subtest": "TWK",
      "topic_group": null,
      "sub_materi": "Integritas",
      "is_official_2026": true,
      "package_tag": "paket-simulasi-01",
      "question_text": "Seorang pejabat pengadaan barang di instansi pemerintah ditawari komisi oleh rekanan setelah proyek selesai dilaksanakan dengan baik dan sesuai spesifikasi kontrak. Sikap yang mencerminkan nilai integritas ASN yang tepat adalah ...",
      "question_image_url": null,
      "options": [
        { "key": "A", "text": "Menerima pemberian tersebut karena proyek sudah selesai tanpa merugikan negara.", "score": 0, "image_url": null },
        { "key": "B", "text": "Menolaknya secara halus dan menyarankan rekanan menyumbangkannya ke panti asuhan atas nama pribadi.", "score": 0, "image_url": null },
        { "key": "C", "text": "Menolak secara tegas dan melaporkan potensi gratifikasi tersebut kepada Unit Pengendalian Gratifikasi (UPG) atau KPK.", "score": 5, "image_url": null },
        { "key": "D", "text": "Membagi komisi tersebut secara merata kepada seluruh anggota tim panitia pengadaan.", "score": 0, "image_url": null },
        { "key": "E", "text": "Menerima sementara lalu mengembalikannya jika ada pemeriksaan dari inspektorat.", "score": 0, "image_url": null }
      ],
      "correct_option": "C",
      "explanation": "Integritas ASN menuntut penolakan tegas terhadap segala bentuk gratifikasi yang berhubungan dengan jabatan serta kepatuhan melaporkan upaya pemberian gratifikasi sesuai mekanisme hukum yang berlaku.",
      "source_ref": "Kurasi materi Integritas ([276] hal. 12 & regulasi gratifikasi)"
    },
    {
      "external_code": "TIU-2026-0001",
      "subtest": "TIU",
      "topic_group": "Figural",
      "sub_materi": "Penalaran Matriks",
      "is_official_2026": true,
      "package_tag": "paket-simulasi-01",
      "question_text": "Perhatikan pola perubahan bentuk dan rotasi pada matriks 3x3 berikut. Gambar yang paling tepat untuk mengisi kotak bertanda tanya (?) adalah ...",
      "question_image_url": "/images/questions/tiu-matriks-0001-prompt.svg",
      "options": [
        { "key": "A", "text": "Gambar A", "score": 0, "image_url": "/images/questions/tiu-matriks-0001-a.svg" },
        { "key": "B", "text": "Gambar B", "score": 5, "image_url": "/images/questions/tiu-matriks-0001-b.svg" },
        { "key": "C", "text": "Gambar C", "score": 0, "image_url": "/images/questions/tiu-matriks-0001-c.svg" },
        { "key": "D", "text": "Gambar D", "score": 0, "image_url": "/images/questions/tiu-matriks-0001-d.svg" },
        { "key": "E", "text": "Gambar E", "score": 0, "image_url": "/images/questions/tiu-matriks-0001-e.svg" }
      ],
      "correct_option": "B",
      "explanation": "Pada setiap baris dari kiri ke kanan, elemen luar berotasi 90 derajat searah jarum jam dan jumlah titik di dalam bertambah satu. Maka pada baris ketiga kolom ketiga diperoleh konfigurasi pada Gambar B.",
      "source_ref": "Generated-2026 (Penalaran Matriks Figural)"
    },
    {
      "external_code": "TKP-2026-0001",
      "subtest": "TKP",
      "topic_group": null,
      "sub_materi": "Anti Radikalisme",
      "is_official_2026": true,
      "package_tag": "paket-simulasi-01",
      "question_text": "Dalam grup komunikasi internal unit kerja, seorang rekan membagikan tautan artikel yang merendahkan kelompok masyarakat tertentu serta mengajak pegawai lain untuk tidak melayani kelompok tersebut. Tindakan Anda adalah ...",
      "question_image_url": null,
      "options": [
        { "key": "A", "text": "Membaca sekilas dan mengabaikannya agar tidak memicu perdebatan di grup kerja.", "score": 2, "image_url": null },
        { "key": "B", "text": "Mengingatkan secara santun dan objektif di grup bahwa pelayanan ASN wajib bebas diskriminasi, serta berkoordinasi dengan atasan/kode etik bila berlanjut.", "score": 5, "image_url": null },
        { "key": "C", "text": "Langsung keluar dari grup komunikasi tersebut sebagai bentuk penolakan.", "score": 1, "image_url": null },
        { "key": "D", "text": "Menghubungi rekan tersebut secara pribadi untuk menyarankan agar unggahan dihapus.", "score": 4, "image_url": null },
        { "key": "E", "text": "Meminta rekan lain yang lebih senior untuk menanggapi unggahan tersebut.", "score": 3, "image_url": null }
      ],
      "correct_option": "B",
      "explanation": "Nilai tertinggi (5) menunjukkan sikap tegas namun santun dalam menjaga netralitas layanan publik ASN, menangkal narasi intoleran/eksklusif secara konstruktif, dan menjaga mekanisme pelaporan etik instansi.",
      "source_ref": "Generated-2026 (TKP Anti Radikalisme)"
    }
  ]
}
```

#### Aturan Validasi JSON sebelum Seeding
1. `external_code` harus unik dan konsisten (agar script seed bisa dijalankan ulang dengan aman menggunakan *upsert*).
2. Nilai `subtest` wajib `'TWK'`, `'TIU'`, atau `'TKP'`.
3. Jumlah elemen dalam `options` wajib tepat 5 dengan `key` berurutan `'A'`, `'B'`, `'C'`, `'D'`, `'E'`.
4. Jika `subtest` adalah `'TWK'` atau `'TIU'`, total bobot `score` seluruh opsi wajib tepat `5` (satu opsi bernilai `5`, empat opsi bernilai `0`) dan `correct_option` cocok dengan opsi bernilai `5`.
5. Jika `subtest` adalah `'TKP'`, himpunan nilai `score` pada `options` wajib merupakan permutasi lengkap dari `{1, 2, 3, 4, 5}`.
6. Jika `question_image_url` atau `options[*].image_url` tidak bernilai `null`, file aset gambar harus ada dan dapat diakses sebelum proses seed dilanjutkan.

---

## 6. Roadmap Pengembangan Bertahap (Phased Milestones)

### Fase 1: Setup Fondasi, UI Core, Database Supabase, & Autentikasi
- Inisialisasi proyek Next.js (App Router) + TypeScript + Tailwind CSS.
- Instalasi & konfigurasi komponen dasar **shadcn/ui** beserta *design tokens* palet Putih / Biru / Hijau / Merah.
- Eksekusi skema SQL Supabase (`profiles`, `questions`, `exam_sessions`, `user_answers`), trigger pembuatan profil otomatis, dan kebijakan RLS.
- Implementasi alur **Register & Login (Username + Password $\rightarrow$ `username@skd.local`)** serta middleware proteksi rute terautentikasi dan halaman pengaturan target kategori formasi.

### Fase 2: Pipeline Seeding Soal JSON & Mode Belajar (Pemula)
- Pembuatan validator + script CLI seeding JSON (`seed-questions`) menuju tabel `questions` di Supabase secara idempoten.
- Pembuatan batch awal bank soal JSON hasil kurasi dari `materi/` dan suplementasi gap kisi-kisi 2026 (*Penalaran Induktif*, *Penalaran Matriks* + SVG, *Bahasa Indonesia*, *TIK*, dan *Anti Radikalisme*).
- Pembangunan halaman **Mode Belajar**: pemilihan subtes/sub-materi, toggle timer opsional, tampilan baca soal lega + render gambar figural, serta *immediate feedback* (penyorotan Hijau/Merah untuk TWK/TIU dan rincian bobot 1–5 untuk TKP + kotak pembahasan).

### Fase 3: Mode Simulasi CAT BKN & Penyimpanan Skor
- Pembangunan mesin ujian **Simulasi CAT SKD** (dukungan 110 soal komposisi 30 TWK + 35 TIU + 45 TKP, timer persisten berbasis server `started_at` untuk 100 menit / 130 menit).
- Implementasi panel navigasi nomor soal 1–110 dengan indikator warna (Biru aktif, Hijau terjawab, Merah belum terjawab): sidebar permanen di desktop dan **Sheet/Drawer** di mobile.
- Implementasi aksi *Simpan & Lanjutkan*, *Lewatkan*, dialog konfirmasi *Selesai Ujian*, dan *auto-submit* ketika timer habis.
- Kalkulasi skor & evaluasi *passing grade* di sisi server, penyimpanan ke `exam_sessions` & `user_answers`, serta halaman **Hasil Ujian & Review Pembahasan**.

### Fase 4: Dashboard Progress, Grafik Perkembangan, & Pengayaan Bank Soal
- Pembangunan halaman **Dashboard Progress**: statistik ringkas, grafik garis perkembangan skor Total / TWK / TIU / TKP per sesi simulasi, serta riwayat seluruh tryout.
- Implementasi modul **Analisis Kelemahan Sub-Materi** (menggabungkan akurasi TWK/TIU & rasio skor TKP) disertai rekomendasi *Prioritas Belajar* yang terhubung langsung ke Mode Belajar.
- Penambahan paket-paket simulasi JSON lanjutan (Paket 2, 3, dst.) dan optimasi UX mobile + aksesibilitas akhir sebelum rilis.
