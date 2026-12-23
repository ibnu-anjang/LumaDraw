<p align="center">
  <img src="./public/lumadrawlogo.png" alt="LumaDraw Logo" width="140" />
</p>

<h1 align="center">LumaDraw — Golf &amp; Ballroom Lucky Draw</h1>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-D4AF37.svg" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/Version-1.3.0-EA580C.svg" alt="Version 1.3.0" />
  <img src="https://img.shields.io/badge/React-18-61DAFB.svg" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PWA-Offline%20Ready-10B981.svg" alt="PWA Ready" />
  <img src="https://img.shields.io/badge/Docker-GHCR%20Ready-2496ED.svg" alt="Docker Ready" />
</p>

<p align="center">
  <strong>Live Web App (GitHub Pages):</strong>
  <a href="https://ibnu-anjang.github.io/LumaDraw/">https://ibnu-anjang.github.io/LumaDraw/</a>
  &nbsp;|&nbsp;
  <strong>Layar Viewer 2:</strong>
  <a href="https://ibnu-anjang.github.io/LumaDraw/?view=stage">?view=stage</a>
</p>

**LumaDraw** adalah aplikasi web Lucky Draw profesional **100% client-side** (bisa dibuka langsung dari link browser, di-install sebagai **PWA offline**, atau dijalankan lokal via **Docker / Node.js**) yang dirancang untuk layar LED/proyektor panggung pada acara turnamen golf, gala dinner, dan corporate event. Seluruh mekanik undian acak (`crypto.getRandomValues`), audio sintetis, persistensi data (`localStorage`), sinkronisasi layar kedua (`BroadcastChannel`), serta ekspor berjalan langsung di browser tanpa ketergantungan backend maupun koneksi internet saat acara berlangsung.

---

## Fitur Utama

### 1. Console Operator & Dual-Screen Viewer (`?view=stage`)
- **Console Operator + Live Mini-Preview 16:9**: Layout `100vh` tanpa scroll yang memisahkan monitor preview 16:9, control deck hadiah/aksi, dan panel riwayat kanan agar seluruh kontrol tetap terlihat rapi di layar laptop.
- **Dual-Screen Extended Display**: Buka jendela **Layar Viewer** (`/?view=stage`) untuk digeser ke layar proyektor/LED, sementara laptop operator memegang kendali penuh. Keduanya sinkron real-time melalui `BroadcastChannel`.
- **Duplicate Display Mode (`V`)**: Tekan `V` untuk menyembunyikan seluruh tombol operator pada 1 layar yang sama.
- **Zero-Scroll Fit-to-Screen**: Layar Viewer dikunci ke `h-screen w-screen overflow-hidden` dengan **Auto-Fit Grid** & ukuran font dinamis (`clamp()`) untuk 1 hingga 10+ pemenang sekaligus.
- **Custom Branding & Crop 16:9**: Upload **Logo Acara**, pilih **Judul Teks** atau **Gambar Judul / Banner**, atur styling frame (`Tanpa Border`, `Border Emas`, `Card Kaca`, `Latar Putih`), posisi watermark *"Powered by LumaDraw"*, serta crop & resize gambar langsung di browser (`react-easy-crop`) dengan preview dan rasio `16:9` yang konsisten dengan frame layar panggung.
- **5 Preset Tema + Custom Color Picker**: *Emerald Gold*, *Royal Navy Gold*, *Velvet Burgundy*, *Obsidian Silver*, dan *Pondok Indah Golf* (Putih & Orange cerah kontras tinggi), atau atur bebas warna latar, aksen, dan segmen roda undian.

### 2. Mekanik Undian & Kontrol Operator
- **2 Mode Undian**:
  - **Rolling Slot Drum**: Guliran fisik vertikal mulus 60fps dengan garis bidik tengah dan skala ukuran yang otomatis mengikuti zoom nama pemenang.
  - **Spinning Wheel**: Roda putar HTML5 Canvas dengan pengaturan diameter (*Sedang*, *Besar*, *Penuh / Maks*), jarum penunjuk akurat, LED marquee, *live pointer ticker*, dan transisi halus yang menyembunyikan roda saat kartu pemenang tampil penuh.
- **Kontrol Alur Pemenang & Pemenang Pilihan**:
  - **Pemenang Pilihan / Titipan per Hadiah**: Di `Pengaturan → Hadiah`, panitia dapat mencari peserta atau langsung mengetik nama pemenang khusus untuk hadiah terkait (berjalan alami lewat animasi undian).
  - **Tarikan Cepat (`1, 2, 3, 5, 10`)**: Mengundi 1 hingga 10 pemenang sekaligus.
  - **Stay on Active Prize**: Tetap berada di hadiah aktif setelah kocokan selesai agar MC/operator dapat memverifikasi kehadiran pemenang.
  - **Hanguskan & Undi Ulang** / **Hanguskan per Pemenang**: Mengembalikan kuota hadiah dan mencatat status `Hangus` di riwayat audit.
  - **Kocok Lagi (`R`)**: Mengocok otomatis jumlah slot pengganti yang masih kurang.
  - **Tampilkan Semua Pemenang (`A`)**: Menampilkan hanya pemenang pengganti saat kocok ulang, lalu menggabungkan seluruh pemenang sah hadiah tersebut di panggung & layar Viewer dengan 1 klik.
  - **Recap Pemenang (`W`)**: Overlay rekap seluruh pemenang (bisa difilter per hadiah) di panggung & layar Viewer.
  - **Backup & Restore (`.json`) + Panduan (`?`)**: Ekspor/impor cadangan data acara penuh antar perangkat serta modal panduan pemakaian cepat.
  - **Zoom In / Zoom Out (`+` / `-`)**: Penyesuaian ukuran nama pemenang per hadiah, tersimpan otomatis di `localStorage`.
- **Manajemen Peserta & Keamanan Data**:
  - **Multi-Pool Peserta**: Pool bawaan *Semua Peserta* aktif otomatis, dilengkapi 2 template daftar khusus siap pakai (*VIP / Member* dan *Sponsor / Tamu Khusus*) yang bisa diedit, ditambah, atau dihapus sesuai kebutuhan.
  - **Rapid Entry Modal**: Tambah peserta manual beruntun cukup tekan `Enter` (input auto-reset & auto-focus tanpa menutup modal), plus import Excel/CSV/Paste WhatsApp.
  - **Multi-Select & Verifikasi Hapus 2 Langkah**: Pilih beberapa peserta untuk hapus massal serta konfirmasi centang 2 langkah saat menghapus peserta maupun hadiah.
- **Audio & Efek**: Web Audio API synthesizer (detak dinamis, countdown `3-2-1`, fanfare kemenangan) + konfeti (`canvas-confetti`).
- **Riwayat & Ekspor 1-Klik**: Panel riwayat otomatis (`H`) dengan ekspor ke `.xlsx`, `.csv`, dan Salin Teks WhatsApp.

---

## Shortcut Keyboard Operator

| Tombol | Fungsi |
| :--- | :--- |
| `Space` | Mulai undian |
| `R` | Kocok Lagi (slot pengganti / sisa kuota) |
| `A` | Toggle tampilkan kocokan terakhir vs. semua pemenang sah hadiah aktif |
| `W` | Buka / tutup overlay Rekap Pemenang (tersinkron ke Viewer) |
| `O` | Buka / tutup panel **Pengaturan** |
| `H` | Buka / tutup panel **Riwayat** |
| `V` | Toggle **Mode Penonton** di layar yang sama |
| `F` / `F11` | Masuk / keluar mode **Fullscreen** |
| `?` | Buka / tutup modal **Panduan & Info Aplikasi** |

---

## Menjalankan Secara Lokal (Development)

```bash
npm install
npm run dev
```

Pemeriksaan typecheck, unit test, dan production build:

```bash
npm run typecheck
npm test
npm run build
```

---

## Cara Menggunakan (Tanpa Install vs Lokal)

### Opsi A — Langsung dari Link Browser / PWA Offline (Paling Praktis)
1. Buka **`https://ibnu-anjang.github.io/LumaDraw/`** di browser (Chrome / Edge / Safari) pada laptop panitia — tidak perlu Docker maupun Node.js.
2. Klik **Layar Viewer** (atau buka **`https://ibnu-anjang.github.io/LumaDraw/?view=stage`**) lalu seret tab/jendela ke layar proyektor/LED *(operator & viewer sinkron otomatis di perangkat yang sama)*.
3. *(Opsional)* Klik ikon **Install App** di address bar browser untuk memasang sebagai aplikasi desktop standalone (**PWA**) yang tetap bisa dipakai saat Wi-Fi venue terputus.

### Opsi B — Deployment Lokal dengan Docker / Node.js Fallback

Aplikasi dikemas dengan multi-stage Docker (`node:22-alpine` → `nginx:1.27-alpine`) lengkap dengan endpoint `/healthz`, security/hardening Compose, pre-built image GHCR (`ghcr.io/ibnu-anjang/lumadraw:latest`), serta **fallback Node.js otomatis (`vite preview`)** di Windows maupun Linux jika Docker belum terpasang/berjalan.

### 1. Start Cepat (1 Perintah / Klik Ganda)

**Linux / macOS:**

```bash
./LumaDraw.sh                     # Launcher pintar (auto-start, status, menu Buka Browser/Stop/Update)
./scripts/linux/start.sh          # Nyalakan container, cek /healthz, dan buka browser
./scripts/linux/start.sh --build  # Rebuild image sebelum menyalakan
./scripts/linux/stop.sh           # Hentikan container dengan aman
```

Jika ingin ikon **klik ganda di Desktop Linux**:

```bash
./scripts/linux/install-desktop.sh
```

Perintah di atas memasang **1 shortcut pintar `LumaDraw.desktop`** (otomatis membersihkan shortcut lama, langsung ditandai trusted via `gio`, serta menampilkan status `AKTIF` / `MATI`, notifikasi desktop, dan menu cepat Buka Browser / Stop / Update).

**Windows (Klik Ganda — Sama Seperti Menu Pintar Linux):**

- Klik ganda **`LumaDraw.bat`** untuk launcher tunggal pintar (saat mati otomatis start + buka browser lalu pilih `[M]` Menu atau `[Enter]` Tutup; saat aktif langsung tampilkan status & menu Buka Browser / Viewer / Stop / Update — otomatis memakai **Docker Desktop**, atau fallback ke **Node.js**).
- Atau jalankan sekali **`scripts\windows\install-desktop.bat`** untuk memasang shortcut **`LumaDraw.lnk`** berikon resmi di **Desktop & Start Menu Windows**.
- Script utilitas Windows tersedia rapi di **`scripts\windows\`** (`start.bat`, `stop.bat`, `update.bat`, `doctor.bat`, `uninstall-desktop.bat`).

Akses aplikasi di `http://localhost:8080` (dan `http://localhost:8080/?view=stage` untuk Layar Viewer).

### 2. Update Cepat & DevOps Commands (`Makefile`)

```bash
./scripts/linux/update.sh   # Pull Git + rebuild Docker + verifikasi /healthz + prune image lama (Linux/macOS)
```

Atau gunakan `make`:

```bash
make start            # Jalankan & buka browser
make build-start      # Build ulang & jalankan
make update           # Pull & redeploy server
make desktop          # Pasang shortcut Desktop Linux (.desktop)
make menu             # Buka menu status & kontrol di terminal
make doctor           # Cek prasyarat (Git, Docker/Node, port 8080) & auto-fix port
make uninstall        # Bersihkan shortcut Desktop & container (tanpa hapus repo)
make logs             # Pantau log Nginx container
make status           # Cek status & healthcheck
make stop             # Matikan container
```

---

## Struktur Proyek

```text
LumaDraw/
├── .github/workflows/
│   ├── ci.yml                      # CI guards (CRLF/ASCII & bash -n), test, GHCR image & Win .exe
│   └── pages.yml                   # Auto-build & deploy ke GitHub Pages
├── public/
│   ├── lumadrawlogo.ico            # Ikon shortcut Windows Desktop
│   ├── lumadraw-192.png            # Ikon PWA 192x192
│   ├── lumadrawlogo.png            # Logo default LumaDraw (512x512 PNG)
│   ├── manifest.webmanifest        # Web App Manifest (PWA)
│   └── sw.js                       # Service Worker offline cache (di-stamp saat build)
├── scripts/
│   ├── windows/
│   │   ├── LumaDrawLauncher.cs     # Source native WinForms GUI launcher (.exe berikon LumaDraw)
│   │   ├── doctor.bat              # Preflight check prasyarat & bentrok port di Windows
│   │   ├── install-desktop.bat     # Build LumaDrawLauncher.exe & pasang shortcut Desktop Windows
│   │   ├── launch-ui.vbs           # Fallback launcher senyap Windows
│   │   ├── lumadraw-ui.ps1         # Fallback GUI WPF untuk Windows
│   │   ├── start.bat               # Launcher Windows (Docker / Node.js fallback)
│   │   ├── stop.bat                # Shutdown server aman untuk Windows
│   │   ├── uninstall-desktop.bat   # Hapus shortcut, .exe launcher & container Windows
│   │   └── update.bat              # Updater cerdas (tag rollback, stash, pull GHCR / rebuild)
│   └── linux/
│       ├── doctor.sh               # Preflight check prasyarat & bentrok port di Linux
│       ├── install-desktop.sh      # Pasang shortcut tunggal klik ganda di Desktop Linux
│       ├── launch-desktop.sh       # Wrapper terminal untuk Linux Desktop
│       ├── menu.sh                 # Menu interaktif & cek status LumaDraw
│       ├── start.sh                # Launcher Linux/macOS (Docker / Node.js fallback)
│       ├── stop.sh                 # Shutdown aman container Docker & server Node.js
│       ├── uninstall-desktop.sh    # Hapus shortcut Desktop & container Linux
│       └── update.sh               # Updater cerdas (tag rollback, stash, pull GHCR / rebuild)
├── src/
│   ├── components/                 # OperatorConsole, StageDisplay, SpinWheel, SlotDrum, HelpModal, dll.
│   ├── data/sampleData.ts          # Data contoh awal (20 peserta, 3 pool, & 4 hadiah)
│   ├── types/index.ts              # Tipe TypeScript terpusat
│   └── utils/                      # audio, draw, export, image, storage, sync, themes, winnerSizing
├── tests/
│   └── lumadraw.test.ts            # Unit tests (draw, tema, backup, pool, sizing, PWA)
├── Dockerfile
├── LumaDraw.bat                    # Entrypoint utama Windows (GUI/CLI launcher pintar)
├── LumaDraw.sh                     # Entrypoint utama Linux (launcher menu pintar)
├── Makefile                        # Shortcut perintah maintenance DevOps
├── docker-compose.yml
├── LICENSE
└── nginx.conf
```

---

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT License](./LICENSE) © 2026 Ibnu Anjang Maulidi.
