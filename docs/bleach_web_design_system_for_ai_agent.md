# DESIGN SYSTEM & UI GUIDELINES: BLEACH ANIME WEBSITE

> **Context for AI Agent:** Dokumen ini adalah spesifikasi desain utama untuk membangun website bertema anime *Bleach* (estetika Tite Kubo / *Thousand-Year Blood War*). Ikuti aturan token desain, tipografi, layout, dan larangan (*anti-patterns*) di bawah ini secara ketat pada setiap komponen yang dibuat.

---

## 1. Core Aesthetic & Design Philosophy
- **Vibe:** High-fashion editorial, tajam, dingin, kontras ekstrem, dan minimalis agresif.
- **Prinsip Utama:** Gunakan *negative space* (ruang kosong) secara maksimal. Jangan memenuhi layar dengan dekorasi yang tidak perlu.
- **Aturan Proporsi Warna:**
  - **85%** Hitam & Putih pekat.
  - **10%** Abu-abu gelap (*charcoal* / *surface* / *border* tipis).
  - **5%** Warna aksen tajam (hanya untuk CTA, judul utama, indikator aktif, atau efek energi).

---

## 2. Color Tokens & Faction Theme Switcher
Gunakan CSS Variables berikut agar website mendukung pergantian tema berbasis faksi (**Shinigami** sebagai default, **Quincy**, dan **Arrancar**).

```css
/* Default Theme: Shinigami (TYBW / Classic) */
:root,
[data-theme="shinigami"] {
  --bg-primary: #09090B;       /* Void Black */
  --bg-surface: #141417;       /* Charcoal Ink */
  --text-primary: #F8F8FA;     /* Stark White */
  --text-muted: #A1A1AA;       /* Ash Gray */
  --border-subtle: rgba(248, 248, 250, 0.15);
  --accent-primary: #E11D48;   /* Blood Crimson (TYBW) - Ganti ke #FF5A00 untuk Substitute Orange klasik */
  --accent-secondary: #38BDF8; /* Reishi Cyan */
}

/* Faction Theme: Quincy (Wandenreich) */
[data-theme="quincy"] {
  --bg-primary: #F8F8FA;       /* Pure White */
  --bg-surface: #E4E4E7;       /* Cold Silver */
  --text-primary: #09090B;     /* Ink Black */
  --text-muted: #52525B;       /* Slate Gray */
  --border-subtle: rgba(9, 9, 11, 0.15);
  --accent-primary: #0284C7;   /* Quincy Ice Blue */
  --accent-secondary: #38BDF8; /* Spirit Bow Glow */
}

/* Faction Theme: Arrancar (Hueco Mundo) */
[data-theme="arrancar"] {
  --bg-primary: #050505;       /* Hueco Mundo Night */
  --bg-surface: #121215;       /* Hollow Bone Shadow */
  --text-primary: #FFFFFF;     /* Pure Bone White */
  --text-muted: #9CA3AF;       /* Desert Sand Gray */
  --border-subtle: rgba(255, 255, 255, 0.12);
  --accent-primary: #10B981;   /* Cero Emerald / Atau #A855F7 untuk Espada Purple */
  --accent-secondary: #F43F5E; /* Gran Rey Cero */
}
```

---

## 3. Typography System
Tipografi adalah elemen visual utama dalam desain ini. Impor font dari Google Fonts dan terapkan hierarki berikut:

- **Display / Hero Title:** `Anton`, `Oswald`, atau `Bebas Neue`
  - Wajib `text-transform: uppercase`, `letter-spacing: -0.02em` hingga `0.05em`, dan ukuran ekstra besar (*oversized*).
- **Japanese / Editorial Accent:** `Shippori Mincho` atau `Yuji Syuku`
  - Digunakan untuk nama *Zanpakuto*, *Bankai*, angka Kanji Divisi, dan kutipan puisi.
- **Body / UI Text:** `Inter` atau `Space Grotesk`
  - Bersih, kontras tinggi, mudah dibaca.
- **Vertical Text Element:**
  - Terapkan `writing-mode: vertical-rl; text-orientation: mixed;` untuk menampilkan puisi pembuka volume manga atau penanda *chapter* di sisi kiri/kanan viewport.

---

## 4. Layout & Visual Elements
- **Sharp Geometry:** Gunakan `border-radius: 0px` di seluruh komponen (tombol, kartu, input, modal).
- **Thin Dividers:** Gunakan garis batas tegas `1px solid var(--border-subtle)` untuk membagi grid ala panel manga.
- **Diagonal Cuts (`clip-path`):** Gunakan potongan diagonal tajam pada tombol CTA utama, pemisah antar-section, atau frame gambar karakter.
  - Contoh: `clip-path: polygon(0 0, 100% 0, 96% 100%, 0% 100%);`
- **Asymmetrical Manga Grid:** Gunakan CSS Grid asimetris (*bento-style* namun bersudut tajam) untuk galeri karakter atau arsip Divisi Gotei 13.
- **Oversized Background Watermarks:** Tempatkan nomor Divisi (Romawi/Kanji) atau nama karakter raksasa yang terpotong (*cropped*) di belakang gambar dengan `opacity: 0.04` hingga `0.08`.
- **Subtle Texture:** Tambahkan overlay *film grain/noise* tipis (`opacity: 0.03–0.05`, `pointer-events: none`) di atas background hitam agar tidak terlihat datar.

---

## 5. Micro-Interactions & Motion
Gunakan transisi yang cepat, tajam, dan mekanis (`cubic-bezier(0.16, 1, 0.3, 1)`, durasi `150ms–300ms`). Hindari animasi yang memantul (*bouncy*) atau lambat.

1. **Slash Hover Effect:**
   - Saat tombol atau kartu di-hover, munculkan pseudo-element garis diagonal putih/merah yang melesat cepat melintasi elemen (meniru tebasan pedang).
2. **Hard Color Inversion:**
   - Pada state `:hover` untuk tombol dan kartu karakter, balikkan warna secara instan (background hitam -> putih, teks putih -> hitam, atau sebaliknya).
3. **Scroll Reveal:**
   - Elemen muncul dengan efek *clip-path reveal* (seperti tirai/tebasan terbuka), bukan sekadar *fade-in* biasa.

---

## 6. Strict Anti-Patterns (DO NOT)
AI Agent **DILARANG** menerapkan hal-hal berikut:
- ❌ **JANGAN** gunakan sudut membulat besar (`rounded-xl`, `rounded-2xl`, `rounded-full` kecuali untuk indikator titik sangat kecil).
- ❌ **JANGAN** gunakan *soft drop-shadows* yang buram atau *glassmorphism* berlebihan.
- ❌ **JANGAN** gunakan gradasi warna-warni / pelangi (*neon multi-color gradients*).
- ❌ **JANGAN** menumpuk terlalu banyak warna aksen dalam satu layar sekaligus.

---

## 7. Agent Implementation Checklist
Sebelum menyelesaikan kode, pastikan:
- [ ] Semua warna menggunakan CSS Variables dari Bagian 2.
- [ ] Seluruh komponen menggunakan sudut tajam (`0px`) dan garis batas `1px`.
- [ ] Terdapat minimal satu elemen teks vertikal Jepang (`writing-mode: vertical-rl`).
- [ ] Interaksi hover menggunakan *hard inversion* atau efek *slash* diagonal.
- [ ] Layout responsif di mobile (teks vertikal dan watermark menyesuaikan agar tidak merusak keterbacaan).