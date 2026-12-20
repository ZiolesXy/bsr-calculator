# BSR Planner: Revisi Desain

Berdasarkan review `bsr-calculator-redesign.pdf` (19 halaman).
**Skor awal:** slop level 3/10, kualitas keseluruhan 7.5/10.
**Target setelah revisi:** slop level 2/10, kualitas 8.5/10.

> Catatan: 9 dari 19 halaman dicek langsung secara visual (1, 2, 3, 4, 8, 12, 13, 18, 19). Sisanya dinilai dari teks dan pola yang sama, jadi cek ulang di Figma untuk halaman 5, 6, 7, 9, 10, 11, 14, 15, 16, 17.

---

## Ringkasan Prioritas

| # | Revisi | Dampak | Usaha |
|---|--------|--------|-------|
| 1 | Perbesar dan naikkan kontras label kecil | Tinggi | Rendah |
| 2 | Perbaiki clipping dan overlap (hal. 1, 2) | Tinggi | Rendah |
| 3 | Seragamkan sidebar dan nama menu | Tinggi | Sedang |
| 4 | Perbaiki angka mock yang tidak konsisten | Sedang | Rendah |
| 5 | Kurangi trope dekoratif | Sedang | Sedang |
| 6 | Isi atau atur ulang ruang kosong desktop | Sedang | Sedang |
| 7 | Sinkronkan teks brief dengan hasil | Rendah | Rendah |
| 8 | Perbaiki progress bar dan modal | Rendah | Rendah |

---

## 1. Keterbacaan Label Kecil

**Masalah:** Label mono uppercase sekitar 8-9px, abu di atas hitam, tracking lebar. Sulit dibaca, terutama di mobile.

**Revisi:**
- Ukuran minimum label: **11px** (desktop) dan **11px** (mobile). Jangan ada teks fungsional di bawah itu.
- Kurangi letter-spacing label dari lebar ke sekitar `0.08em`.
- Naikkan kontras label sekunder. Target rasio **minimal 4.5:1** terhadap background.
  - Tema Shinigami: label abu dari sekitar `#71717A` ke `#A1A1AA` atau lebih terang.
  - Cek ulang tiap tema (Quincy dan Arrancar) dengan contrast checker.
- Teks bantu seperti "Set your target level range..." dan "Storage / Import" juga naik ke minimal 12px.

**Berlaku di:** semua halaman.

---

## 2. Clipping dan Overlap

| Halaman | Masalah | Perbaikan |
|---------|---------|-----------|
| 1 | Teks "…preserved in Settings with 0px shar" terpotong di kanan panel | Beri padding kanan, aktifkan wrap, atau pendekkan kalimat |
| 2 | Strip vertikal "// 01 + kanji" menempel dan terpotong di tepi kanan | Beri margin 24px dari tepi, atau hapus strip (lihat poin 5) |
| 2 | Ghost numeral "01 // 壱" menabrak deskripsi di bawahnya | Geser numeral ke atas-kanan dan beri jarak minimal 16px dari teks, atau turunkan opacity ke sekitar 4% |

---

## 3. Navigasi Konsisten

**Masalah:**
- Halaman 13, 18, 19 (Daily Schedule dan Overview) tidak punya sidebar, sedangkan halaman desktop lain punya.
- Label menu tidak seragam: "05 EXTRA / SCHEDULE" (hal. 2, 6, 7, 8) vs "05 EXTRA / PLANNER" (hal. 12).

**Revisi:**
- Pakai **satu nama** untuk menu 05. Rekomendasi: **`05 EXTRA`** (isinya Total Planner, Overview, Daily Schedule, jadi "Schedule" saja tidak mewakili).
- Semua halaman desktop memakai shell yang sama: sidebar kiri 230px, header, konten.
- Halaman 13, 18, 19 ditambahkan sidebar dengan item **05 EXTRA** dalam keadaan aktif.
- Di mobile: pastikan label bottom nav ("EXTRA") sama dengan sidebar desktop.

---

## 4. Konsistensi Angka (Mock Data)

**Masalah:** Combined Kans (2,195,000) tidak cocok dengan penjumlahan komponennya.

| Komponen | Nilai |
|----------|-------|
| Character (level 480K + ascension 165K) | 645,000 |
| Weapon ascension kans | 140,000 |
| Skill + passive kans | 740,000 |
| Stamp kans | 390,000 |
| **Jumlah** | **1,915,000** |
| Weapon gold (mata uang terpisah) | 320,000 |

**Revisi:**
- Ganti **Combined Kans** menjadi **1,915,000** di halaman 12, 16, dan 18.
- Weapon Gold tetap ditampilkan terpisah (320,000). Jangan dijumlahkan ke Kans karena beda resource.
- Tambahkan catatan kecil di bawah angka: "Belum termasuk Weapon Gold".

**Yang sudah benar (jangan diubah):**
- 42% covered = 902,200 / 2,148,000
- Missing EXP karakter = 2,148,000 − 902,200 = 1,245,800
- Grand Total Missing EXP = 1,245,800 + 864,500 + 512,400 = 2,622,700
- Estimasi farming: 32 run × 30 stamina = 960, dibagi 240/hari = 4 hari

---

## 5. Kurangi Trope Dekoratif

**Masalah:** Kombinasi label mono uppercase tracking lebar, prefix `//`, ghost numeral, kanji dekoratif, dan istilah teknis dibuat mudah dikenali sebagai estetika "terminal editorial" generik.

**Revisi (pilih sebagian, jangan semua sekaligus):**
- **Pertahankan:** judul Anton uppercase, aksen oranye, geometri 0px, color coding material. Ini identitas utamanya.
- **Pertahankan sebagian:** kanji hanya di header/branding, bukan di tiap section.
- **Kurangi:**
  - Hapus strip kanji vertikal di sisi kanan (hal. 2).
  - Prefix `//` hanya untuk judul halaman, bukan untuk setiap label section.
  - Ghost numeral cukup di halaman utama kalkulator, bukan di semua panel.
- Ganti label seperti "SLASH HOVER" dan "HARD INVERSION" di spec sheet dengan deskripsi biasa. Istilah itu catatan internal, bukan UI.

---

## 6. Ruang Kosong di Desktop

**Masalah:** Hampir semua halaman desktop hanya mengisi separuh atas, sisanya hitam kosong.

**Opsi (pilih satu):**
- **A. Sticky output panel.** Panel output kanan dibuat sticky sehingga tetap terlihat saat konten kiri di-scroll. Ruang kosong terasa disengaja.
- **B. Isi dengan konten berguna.** Tambahkan ringkasan "Next step" di bawah panel input, misalnya link ke kalkulator berikutnya atau preview Daily Schedule.
- **C. Batasi lebar layout.** Pusatkan konten dengan max-width sekitar 1200px dan turunkan tinggi frame agar tidak ada area mati.

Rekomendasi: **A + C**.

**Mobile (hal. 3):** celah kosong antara kartu input dan sticky output bar wajar untuk frame statis, tapi pastikan di versi nyata konten bisa scroll dan bar tidak menutupi input terakhir (beri padding bawah sebesar tinggi bar).

---

## 7. Sinkronkan Brief dengan Hasil

**Masalah:** Subjudul menyebut "85% Stark Black & White / 10% Charcoal Ink", tetapi tema default dark penuh. Itu bukan komposisi editorial hitam-putih.

**Revisi (pilih satu):**
- **A. Ubah teks.** Contoh: "Dark-first: 85% Void Black / 10% Charcoal / 5% Accent (Orange + Crimson)".
- **B. Ubah desain.** Jadikan tema Quincy (terang) sebagai default agar sesuai klaim "stark black & white".

Rekomendasi: **A**, karena lebih cepat dan sesuai kebutuhan game (dark UI umum untuk sesi farming).

---

## 8. Detail Komponen

### Progress bar
- Bar harus proporsional dengan nilainya. Di halaman 13, bar Tamahagane 75% tergambar sekitar 70%. Hitung lebar dari persentase (`lebar = track × persen`).
- Pastikan bar 44% dan 75% sudah dicek ulang.

### Modal konfirmasi (hal. 13)
- Saat ini modal tampil sebagai kartu biasa di samping panel. Untuk menunjukkan perilaku sebenarnya, buat versi **overlay**: scrim `rgba(0,0,0,0.7)`, modal di tengah, fokus pada tombol CANCEL.
- Pertahankan versi kartu sebagai referensi komponen di spec sheet, tapi beri label "Component spec".

### State aktif
- Bottom nav mobile: indikator aktif sekarang hanya teks oranye dan garis tipis. Tambahkan background tint atau garis atas 3px agar lebih jelas.
- Tab "OVERVIEW (ACTIVE)" dan "CORE STAMP / SET STAMP (ACTIVE)": teks "(ACTIVE)" di label itu sebaiknya dihapus, karena state aktif sudah ditunjukkan warna. Label hanya muncul di frame spec.

### Hierarchy data
- Angka kecil di breakdown (Total EXP, Owned EXP, dst.) sudah rapi. Pertahankan.
- Pada Overview (hal. 18), tiga kartu per section punya bobot sama. Beri penekanan lebih pada satu angka utama per section agar tidak datar.

---

## Checklist per Halaman

- [ ] **1** Design system: perbaiki clipping, ubah subjudul (poin 2, 7)
- [ ] **2** Character desktop: hapus strip vertikal, perbaiki ghost numeral (poin 2, 5)
- [ ] **3** Character mobile: pastikan padding bawah untuk sticky bar (poin 6)
- [ ] **4** Settings mobile: cek kontras label di tema Quincy (poin 1)
- [ ] **5-7, 9, 11** Weapon / Skill / Stamp: cek kontras dan ukuran label (poin 1)
- [ ] **8** Stamp desktop: atur ruang kosong (poin 6)
- [ ] **10** Daily Schedule mobile: cek nama menu dan bottom nav (poin 3)
- [ ] **12** Total Planner: ganti nama menu 05, perbaiki Combined Kans (poin 3, 4)
- [ ] **13** Daily Schedule desktop: tambah sidebar, perbaiki progress bar, versi modal overlay (poin 3, 8)
- [ ] **14-15** Settings dan Extra mobile: konsistensi nama menu (poin 3)
- [ ] **16** Total Planner mobile: perbaiki Combined Kans (poin 4)
- [ ] **17** Overview mobile: cek angka (poin 4)
- [ ] **18** Overview desktop: tambah sidebar, perbaiki Combined Kans, perkuat hierarchy (poin 3, 4, 8)
- [ ] **19** Wizard: tambah sidebar (poin 3)

---

## Urutan Kerja yang Disarankan

1. **Perbaikan cepat :** poin 1, 2, 4, 7.
2. **Struktur :** poin 3 dan 6, karena menyentuh banyak frame.
3. **Polish :** poin 5 dan 8.

Setelah selesai, kirim ulang PDF-nya dan gw rate ulang.
