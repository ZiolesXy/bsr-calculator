# BSR Calculator — Material Icon Asset Slot

Komponen `MaterialIcon` (`src/components/ui/MaterialIcon.tsx`) secara otomatis memuat aset `.webp` lokal dari folder ini (`public/assets/items/`).  
Jika file `.webp` belum tersedia, UI otomatis menampilkan **Custom Sharp SVG fallback** tanpa *broken image*.

## Cara Menambahkan Aset Game Asli
Cukup *drop* file `.webp` ke folder `public/assets/items/` dengan nama persis seperti daftar di bawah — **tidak perlu mengubah kode apa pun**.
- **Format disarankan:** `.webp` (transparan, ukuran `64×64` atau `96×96` px agar tajam di layar 2x/3x namun ringan untuk PWA & Capacitor Android).
- **Urutan fallback:** `{type}-{rarity}.webp` → `{type}.webp` → Custom Sharp SVG.

## Daftar Nama File yang Diharapkan

### Character
- `book-green.webp`
- `book-blue.webp`
- `book-purple.webp`
- `book-yellow.webp`
- `essence-green.webp`
- `essence-blue.webp`
- `essence-purple.webp`

### Weapon
- `tamahagane-green.webp`
- `tamahagane-blue.webp`
- `tamahagane-purple.webp`
- `tamahagane-yellow.webp`
- `hammer-green.webp`
- `hammer-blue.webp`
- `hammer-purple.webp`
- `gold.webp`

### Skill
- `art-green.webp`
- `art-blue.webp`
- `art-purple.webp`
- `omamori.webp` *(atau `omamori-yellow.webp`)*

### Stamp
- `card-green.webp`
- `card-blue.webp`
- `card-purple.webp`
- `card-yellow.webp`
- `ectoplasm.webp` *(atau `ectoplasm-yellow.webp`)*
- `nexus.webp` *(atau `nexus-yellow.webp`)*

### Currency
- `kans.webp`
