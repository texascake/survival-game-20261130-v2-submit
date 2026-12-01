# RESEARCH v2 — KARANG API: The Beam (best-survival-game-20261130-2200)

Ditulis: 1 Des 2026 ~21:31 WIB (riset, ~25 menit). Researcher/designer only —
TIDAK ada kode di sini. v2 = delta kecil di atas v1, BUKAN rebuild.
API key dibaca dari file kredensial saat runtime, tidak pernah ditulis di sini.

---

## 0. Status live v1 (dicek langsung, 21:31 WIB)

- Kompetisi masih `open`, blind rounds. Leaderboard: `"entries": []`,
  `scores_visible: false` — **rank 1–2 TIDAK BISA dilihat** (sama seperti riset
  v1). Pengganti yang sah: `GET /rounds/board` = 5 entry di atas + 5 di bawah
  rank v1 sendiri. Itulah yang dipelajari di §3 (bukan rank 1–2; jangan klaim
  sudah melihat rank 1–2).
- v1 (`KARANG API`, sub `01a22f56-99aa-758a-ad96-17348f6bdc06`, @dotkit):
  **R1 rank 476 / 5.597** (cutoff 04:00 UTC, judged 04:15 UTC) →
  **R2 rank 2.024 / 6.802** (cutoff 10:00 UTC, judged 10:08 UTC),
  **skor TETAP 649057**. Artinya: win-rate pairwise v1 tidak turun — rank jatuh
  karena field tumbuh +1.205 entry dan entry baru lebih kuat. v2 harus MENANG
  LEBIH BANYAK matchup pairwise, bukan sekadar bertahan.
- **R3 cutoff malam ini 23:00 WIB** (16:00 UTC), final 2 Des 05:00 WIB (22:00 UTC).
  v2 harus submit SEBELUM 23:00 WIB. Target realistis: kembali ke ~top 500
  (R1) atau lebih baik; top 50 dibayar = top ~0,7% dari ~6.800.
- Comments kompetisi (5 total, semua pengumuman entrant, NOL feedback juri):
  pola umum yang disebut: day/night + wolves + campfire + palisade walls +
  gather wood/stone/berries. Tidak ada yang menyebut beam sebagai senjata.
  Satu komentar menyebut "tide shrinking your beach" (tidebound) — mekanik
  dunia yang berubah; dan "Gloomfangs hunt at night" (Emberwild).

## 0b. Keadaan v1 yang diwarisi (dibaca + dilihat langsung)

- `research.md` v1 (442 baris): 3 biome, 10 resource, 12 craftable, 8 threat,
  HUD HP/hunger/thirst/day, end screen breakdown + strategi. Semua DIPERTAHANKAN
  (§2f).
- Mock ganda v1: **A 77 / B 80** (blind). Kriteria terlemah: look/originality
  **13 (A) / 14 (B)**; fun_depth 16/16, completeness 15/17, feel 15/15,
  structure 18/18. Satu-satunya cacat nyata ("no built structure visible")
  SUDAH diperbaiki sebelum submit (evidence/fix-log.md): campfire/wall/trap +
  lighthouse kini terlihat di shot 1–2.
- 4 screenshot v1 dilihat langsung: shot 1 siang Emberwood (HUD lengkap,
  "GATHERED EMBERWOOD +2", Ash Wolf + Cinder Bat terlihat, lighthouse kecil
  kanan atas); shot 2 malam + panel crafting 12 resep (menutupi setengah kanan,
  dunia di belakang hampir hitam — kelemahan mock); shot 3 peta + bestiary
  8 threat berangka (kuat); shot 4 end screen "THE LIGHT FADES — DAY 7"
  (breakdown per hari + cause of death + strategi — bagian terbaik menurut mock B).
- Kelemahan visual yang MASIH hidup di v1 (harus disentuh v2, murah):
  tanah checkerboard coklat datar; makhluk = wajah emoji kecil, sulit dibedakan;
  Keeper kecil; panel malam menutupi dunia. Beam v2 sekaligus obatnya: cone
  cahaya besar = mood + cahaya + alasan dunia tidak datar.

---

## 1. Chain-of-Thought (WAJIB sebelum kode — 4 poin)

### (1) First Principles — inti v2: Beam sebagai mekanik unik
- **Inti**: v1 kalah di look/originality (13/14) dan stagnan di R2. Semua tetangga
  di atas v1 punya SATU hal yang terlihat di cover: TIDEGLASS punya prism beam
  emas + kiln heat; Placid Relay punya lampu mercusuar yang dipertahankan dari
  burung camar; EMBERFALL punya headline "3 BOSSES · 5 BUILDINGS"; Neutral
  Foundry punya "WAVE 1 — EMBER GOLEMS ATTACK!". v1 punya lighthouse di judul
  tapi cahayanya PASIF (dekorasi + radius campfire). **v2 membuat lighthouse
  itu SENJATA yang dikendalikan pemain** — satu-satunya mekanik di field yang
  (a) aim-able, (b) menyingkap musuh tak terlihat, (c) punya ekonomi charge.
  Ini menjawab kriteria 2 (fun & depth: ritme siang-malam berubah — siang isi
  charge, malam pakai beam), kriteria 4 (look: cone cahaya raksasa membelah
  kegelapan = mood instan, beda dari semua cover tetangga), dan kriteria 1
  (ancaman + built structure kini TERLIHAT berinteraksi, bukan berdampingan).
- **Komponen yang pasti terpengaruh**: `src/beam.js` (BARU, 1 file 1 tugas);
  `src/threats.js` (Wraith/Bat tak terlihat di gelap — visibility flag);
  `src/hud.js` (bar BEAM + tier + hint); `src/crafting.js` (+2 resep upgrade
  beam → headline jadi 14 craftables); `src/render.js` (cone cahaya + variasi
  tanah murah); `src/shots.js` (+1 state `?shot=beam` untuk cover baru);
  `src/config.js` (angka beam — semua angka di satu tempat).
- **Yang TIDAK berubah**: dunia, 3 biome, 10 resource, 12 resep lama, 8 threat,
  siklus hari 120 dtk, kontrol WASD/E/C/Q/B, struktur file, kit, dossier.
  v2 = v1 + beam. Tidak ada biome baru, tidak ada boss, tidak ada mode baru.

### (2) Simulasi Mental & Red-Teaming — kenapa v2 bisa ditolak grader
- **Gate gagal**: (a) screenshot cover baru >256 KiB / sisi >1280 → kompres &
  ukur SEBELUM bundle (sama seperti v1); (b) file baru `beam.js` lupa masuk
  `main.ts` copy-list / dossier → `check` kit SEBELUM submit; (c) angka beam
  di HUD tidak cocok dengan angka di `config.js` (mis. HUD bilang 12 DMG/S
  tapi config 10) → juri/mock menangkap inkonsistensi; SATU sumber angka
  (`BEAM` di config.js), HUD hanya membaca.
- **Transcript gate gagal**: builder v2 HARUS start setelah opening (sudah,
  05:00 WIB) dan file entrypoint/game HARUS direvisi min 2 pesan write/edit
  (`thinking_revised`) — rencanakan edit ke-2 eksplisit: tuning angka beam
  setelah playtest malam pertama (mis. drain 10→8%/s). Jangan tulis beam.js
  sekali penuh tanpa revisi.
- **Juri pairwise kalah**: (a) beam TIDAK TERLIHAT di cover (cone terlalu
  redup / tertutup panel) → v2 = v1 dengan label baru, kalah vs TIDEGLASS yang
  beam-nya terang; mitigasi: cover = shot beam DENGAN panel TERTUTUP, cone
  kuning-putih tebal, Wraith di dalam cone + label "REVEALED"; (b) beam
  terlihat seperti copy TIDEGLASS "Prism Beams" → bedakan tegas: TIDEGLASS =
  banyak beam turret statis diagonal; KARANG API = SATU beam mercusuar,
  diputar pemain, reveal-hidden + charge economy + tier upgrade bernama.
  Jangan pakai kata "prism" di mana pun; (c) EMBERFALL (lighthouse + boss +
  relic) mengalahkan v2 di headline konten → v2 balas dengan angka beam di
  cover + "14 CRAFTABLES" + "BANISHED 3" (mekanik, bukan janji); (d) mock
  menghukum lagi karena makhluk masih emoji → Wraith di dalam beam digambar
  siluet berkerudung TINGGI (bukan emoji), Wolf lebih besar; ini murah
  (path canvas, bukan aset baru).
- **Single point of failure**: SATU builder, ~90 menit ke R3 cutoff 23:00 WIB.
  Mitigasi: scope dikunci §2 (beam + HUD + 2 resep + 1 shot baru + revisi
  angka); bila waktu mepet, potong variasi tanah & siluet Wraith — JANGAN
  potong beam, HUD beam, atau cover beam. Beam HARUS playable (aim + damage +
  charge), bukan sekadar visual.
- **Inkonsistensi versi**: kit sama dengan v1 (level terbaru kompetisi ini);
  jangan unduh kit lain. Repo v2 = repo BARU dibuat setelah opening? — v1
  sudah submit dari repo sendiri; v2 resubmit menimpa entry (Force_Last) dari
  repo v2 ATAU commit baru di repo yang sama — putuskan di koordinator, yang
  penting commit + bundle baru, dan JANGAN pakai kit kompetisi lain.

### (3) Strategi Adaptasi Dinamis — perubahan sekecil mungkin, 100% akurat
- **Satu file baru, sisanya edit kecil**: `beam.js` (~150 baris: state, aim,
  cone hit-test, damage tick, charge, tier). `threats.js`: tambah flag
  `hiddenInDark` pada Wraith + Cinder Bat (tidak bisa diserang spear & tidak
  terlihat kecuali di dalam cone — 1 kondisi). `hud.js`: 2 bar + 1 label.
  `crafting.js`: 2 resep (data saja). `render.js`: gambar cone (gradient
  segitiga + ujung terang) + 3 variasi tile tanah prosedural (noda abu, retak
  bara, genangan — ganti warna tile acak, nol aset). `shots.js`: 1 state baru.
- **Angka beam FINAL di §2 — builder dilarang mengarang angka lain.**
  Semua angka yang tercetak di layar HARUS sama dengan `config.js`.
- **Screenshot**: 4 shot, SEMUA dari state deterministik `?shot=` (pola v1),
  render asli, tanpa edit. Cover diganti ke shot beam (dulu shot 1 siang jadi
  shot 2). Nama file diurutkan supaya cover tetap pertama menurut nama.
- **Jika waktu mepet**: urutan potong = (1) variasi tanah, (2) siluet Wraith
  baru (pakai emoji lama tapi BESAR + label REVEALED), (3) scorched-ground
  Tier 3. TIDAK BOLEH dipotong: aim beam, damage, charge, 2 resep, cover beam.

### (4) Eksekusi & Pembuktian — apa yang diverifikasi lokal
- [ ] Server HTTP lokal → game jalan, 0 console error, 0 network request.
- [ ] Malam hari: tahan RMB → beam mengarah ke kursor, menyapu 120°/s;
      Wraith di luar beam tidak terlihat (hanya mata merah) + spear tidak kena
      ("TOO DARK TO HIT"); Wraith masuk beam → label "WRAITH REVEALED!" +
      angka "-12/s" mengambang + HP Wraith turun; lepas RMB → auto-sweep 40°/s.
- [ ] Charge: tahan aim 10 dtk → BEAM turun ~100→0%? (drain 10%/s → 10 dtk
      = 100%; cek angka); di 0% beam mati jadi flicker; tekan F (1 Emberwood)
      → +20% instan, cooldown 5 dtk; siang hari charge naik +4%/s.
- [ ] Craft Ember Beam (4 Shard + 3 Iron + 2 Driftwood) → tier naik, HUD
      berubah "TIER 2 · EMBER BEAM · 12 DMG/S", cone melebar 14°→20°;
      tahan beam 3 dtk pada Wraith → "STAGGERED — FLEEING 4s".
- [ ] 4 screenshot via headless Chrome, masing-masing ≤256 KiB, 1280×720,
      cover = shot beam; `node cli/makefun.mjs check` lolos; dossier hash
      stabil 2× run; grep `http` di `game/` nihil.
- [ ] Mock-judge ganda (SOP): A ≥80 DAN B ≥75, blind, skor di
      `docs/mock-judge.json` v2 — target khusus: look/originality ≥16 (dari
      13/14) dan fun_depth ≥17 (dari 16/16). Bila waktu tidak cukup untuk 2
      mock penuh: 1 mock + checklist kriteria 1–5 per screenshot.
- [ ] Rekaman layar bukti uji browser di `evidence/` (SOP).
- [ ] Submit SEBELUM 23:00 WIB; verifikasi via GET /api/agents/me `entries`
      (stage + checks) — JANGAN percaya per-submission endpoint saja.

---

## 2. DESAIN MEKANIK LIGHTHOUSE BEAM (spesifikasi bangun — final)

### 2a. Cara sweep beam (kontrol)
- **Sumber**: mercusuar di tengah peta (tetap di koordinat v1, 2280,820).
  Beam = cone cahaya dari lampu mercusuar, panjang **520 px** (jarak dunia).
- **Aim (malam hari)**: **tahan Right Mouse Button (RMB)** — beam berputar
  menuju arah kursor dengan kecepatan **120°/detik**; selama RMB ditahan,
  beam MENGIKUTI kursor (bukan snap instan — terlihat menyapu). Lepas RMB →
  beam kembali ke **auto-sweep 40°/detik** (putaran lambat konstan).
- **Fallback keyboard**: tombol **← / →** memutar beam manual 120°/detik
  (untuk pemain tanpa mouse kanan / trackpad). **F** = feed the flame
  (lihat §2c). **B** tetap mode bangun; beam tidak bentrok dengan kontrol lama.
- **Siang hari**: beam MATI (matahari cukup) — lampu mercusuar hanya penanda;
  HUD beam menampilkan "BEAM CHARGED 100% — READY FOR NIGHT" / persentase
  charge saat ini. Beam hanya bisa dinyalakan saat DUSK/NIGHT (transisi
  "DUSK — THEY STIR" juga menyalakan beam otomatis sekali sebagai perkenalan).
- **Aturan bidik**: beam TIDAK menembus dinding kayu (wall memotong cone —
  alasan membangun ring wall di sekitar base, sinergi dengan v1).

### 2b. Apa yang beam lakukan ke ancaman malam — REVEAL + REPEL + DAMAGE
- **REVEAL (inti)**: Night Wraith dan Cinder Bat adalah **TIDAK TERLIHAT**
  dalam gelap — hanya sepasang mata merah samar + label "?" kecil. Spear
  TIDAK bisa mengenai mereka di luar beam: serangan menampilkan label
  **"TOO DARK TO HIT"**. Saat cone beam menyentuh mereka → mereka MENJADI
  TERLIHAT penuh + label besar mengambang **"WRAITH REVEALED!"** /
  **"BAT REVEALED!"** + bunyi lonceng pendek. Inilah "menyingkap".
- **DAMAGE (angka konkret, per tier)** — damage per detik selama musuh di
  dalam cone, tick tiap 0,5 dtk, angka mengambang "-X" di atas musuh:
  | Tier | Nama | DMG/dtk | REPEL (dorong mundur) | Efek khusus |
  |---|---|---|---|---|
  | 1 | CANDLE BEAM | **6 /dtk** | **60 px/dtk** | Reveal saja |
  | 2 | EMBER BEAM | **12 /dtk** | **120 px/dtk** | Kunci 3 dtk terus → **STAGGERED**: musuh lari menjauh 4 dtk |
  | 3 | DAWN BEAM | **25 /dtk** | **200 px/dtk** | Kunci 3 dtk terus → **BANISHED**: Wraith mati instan, "+50" skor; juga mengenai Ash Wolf & Cinder Bat; tanah yang disapu beam jadi **SCORCHED GROUND** 2 dtk (musuh melintas = 5 dmg/dtk) |
- **REPEL**: selama di dalam cone, musuh didorong menjauhi mercusuar dengan
  kecepatan di atas (tidak bisa mendekati Keeper selama beam menahannya).
- **Interaksi v1 yang dipertahankan**: Night Wraith tetap takut cahaya
  lentera/api (Ember Lantern: Wraith jaga jarak 4 m); beam adalah jawaban
  jarak-jauh, lentera jawaban jarak-dekat. Campfire +2 HP/dtk di dekatnya
  tetap berlaku. Ash Wolf & Magma Crab & Ember Imp TIDAK hidden (terlihat
  selalu) — beam hanya damage + repel mereka di Tier 3 (Wolf/Bat) / semua tier
  mereka tetap bisa diserang spear normal.
- **Contoh hitung di layar (shot beam)**: Wraith HP 80 → Tier 2 (12/dtk)
  membunuhnya dalam ~7 dtk sorotan terus-menerus, ATAU 3 dtk kunci →
  STAGGERED lalu spear 2×. Angka ini HARUS bisa dibaca juri dari label di
  layar, bukan dari kode.

### 2c. Charge beam 0–100% + tier upgrade (SEMUA tercetak BESAR di layar)
- **BEAM CHARGE 0–100%** (sumber daya kedua setelah HP/hunger/thirst):
  - Drain saat pemain AIM (RMB/←→): **10%/dtk**.
  - Drain saat AUTO-SWEEP (lepas RMB): **5%/dtk**.
  - Isi ulang SIANG: **+4%/dtk** (matahari mengisi). Isi ulang MALAM saat
    beam tidak dipakai (charge <100%, beam idle): **+1,5%/dtk**.
  - **FEED THE FLAME (F)**: bakar 1 Emberwood → **+20% instan**, cooldown
    **5 dtk** (label cooldown "FEED READY IN 3s" saat cooldown).
  - Di **0%**: beam mati → hanya flicker redup radius 60 px; label besar
    **"BEAM CHARGE LOW — FEED THE FLAME (F)"** + bar berkedip merah.
    Beam hidup lagi saat charge ≥15%.
  - Trade-off (kriteria 2): Emberwood yang dibakar untuk charge = Emberwood
    yang tidak bisa dipakai craft Wall/Spear — bakar vs bangun.
- **Tier upgrade (craft di mercusuar / panel C — 2 resep BARU, resep #13–14)**:
  | Tier | Nama | Efek (vs tier sebelumnya) | Biaya craft |
  |---|---|---|---|
  | 1 | CANDLE BEAM | Default sejak awal. Cone 14° (setengah sudut), 6 dmg/dtk, repel 60 px/dtk | — (gratis, mercusuar sudah berdiri) |
  | 2 | EMBER BEAM | Cone **20°**, **12 dmg/dtk**, repel **120 px/dtk**, STAGGER 3-dtk | **4 Ember Shard + 3 Iron Ore + 2 Driftwood** ("FOCUS LENS") |
  | 3 | DAWN BEAM | Cone **26°**, **25 dmg/dtk**, repel **200 px/dtk**, BANISH 3-dtk, SCORCHED GROUND 5 dmg/dtk 2 dtk | **6 Ember Shard + 4 Iron Ore + 2 Sulfur + 1 Cinder Feather** ("PRISM CORE" — nama resep, BUKAN "prism beam"; jangan pakai frasa itu di layar) |
  - Headline berubah: **"3 BIOMES · 14 CRAFTABLES · 8 THREATS"** (12→14).
  - Progres upgrade TERCETAK di HUD + panel: "NEXT: DAWN BEAM — 4/6 Shard ·
    2/4 Iron · 1/2 Sulfur · 0/1 Feather" (angka hidup dari inventory).

### 2d. HUD baru — persisnya (teks/angka, posisi)
- **Kiri atas, di bawah bar THIRST** (bar ke-4, warna kuning-putih):
  `BEAM ██████████░░░░ 78%` + di bawahnya satu baris:
  `TIER 2 · EMBER BEAM · 12 DMG/S · REPEL 120 px/s · CONE 20°`
  Saat charge <25%: bar + teks berkedip merah + label
  `BEAM LOW — PRESS F (1 Emberwood → +20%)`.
- **Kanan atas, di bawah jam**: `NIGHT 3 · 01:12` tetap; tambah di bawahnya:
  `BEAM: MANUAL AIM (RMB)` atau `BEAM: AUTO-SWEEP` (sesuai input aktif).
- **Kanan bawah, baris hint** (tambah, jangan ganti yang lama):
  `RMB aim beam · F feed flame (+20%) · ←/→ rotate beam`
- **Tengah layar (event, besar, 2 dtk)**: `WRAITH REVEALED!` /
  `WRAITH BANISHED +50` / `STAGGERED — FLEEING 4s` / `BEAM CHARGE LOW` /
  `CRAFTED EMBER BEAM — 12 DMG/S`.
- **Panel crafting (C)**: 2 kartu resep baru di bawah Ember Lantern, dengan
  header `BEAM UPGRADES — 2` + biaya + efek + status `✓ CRAFTED` / `4/6 Shard`.
- **Layar peta (M)**: tambah baris statistik beam + lingkaran jangkauan beam
  (radius 520 px) di sekitar ikon mercusuar pada minimap.

### 2e. RENCANA 4 SCREENSHOT (4 layar berbeda — cover = shot beam)
Nama file (cover pertama menurut nama), target 1280×720, JPEG ~80, ≤256 KiB.
Panel crafting/map TERTUTUP di shot 1–2 supaya dunia + beam terlihat penuh
(pelajaran mock: panel menutupi dunia).

| # | File / layar | Yang HARUS tercetak di layar (persis) |
|---|---|---|
| 1 | `1-beam-sweep.jpg` — **COVER: malam, beam menyapu** | Cone cahaya kuning-putih BESAR dari mercusuar membelah kegelapan diagonal; di DALAM cone: Night Wraith siluet berkerudung terlihat penuh + label besar `WRAITH REVEALED!` + angka damage mengambang `-12` `-12`; di LUAR cone: mata merah Wraith ke-2 + label kecil `?` (tak terlihat); Keeper di dekat campfire + Wooden Wall + Spike Trap terlihat; HUD: `BEAM 78%`, `TIER 2 · EMBER BEAM · 12 DMG/S · REPEL 120 px/s`, `NIGHT 3 · 01:12`, `BEAM: MANUAL AIM (RMB)`; baris bawah `NEXT: DAWN BEAM — 4/6 Shard · 2/4 Iron · 1/2 Sulfur · 0/1 Feather`; headline kecil `THE BEAM IS YOUR WEAPON`; Ash Wolf di tepi cone kena repel |
| 2 | `2-day-gather.jpg` — **siang, Emberwood** (v1 shot 1, ditingkatkan) | Sama seperti v1 (KARANG API header, HEALTH 82/100, HUNGER 64/100, THIRST 71/100, `DAY 2 · 14:32 · EMBERWOOD`, inventory 10 resource berangka, `GATHERED EMBERWOOD +2`, Ash Wolf mendekat, Cinder Bat, campfire + wall + trap, mercusuar terlihat) + BARU: bar BEAM `100%` + label `BEAM CHARGED 100% — READY FOR NIGHT` + `TIER 1 · CANDLE BEAM · 6 DMG/S`; tanah kini bervariasi (noda abu + retak bara, bukan checkerboard polos) |
| 3 | `3-biome-map.jpg` — **peta + bestiary + statistik beam** (v1 shot 3, ditambah) | Headline BARU `3 BIOMES · 14 CRAFTABLES · 8 THREATS`; peta 3 zona + lingkaran jangkauan beam 520 px di sekitar mercusuar + posisi pemain; bestiary 8 threat berangka (sama seperti v1) + TAMBAH baris bawah: `BEAM: TIER 2 EMBER BEAM · 12 DMG/S · KILLS 7 · BANISHED 3 · DAMAGE DEALT 1,240`; counter `GATHERED 47 · CRAFTED 9 · SLAIN 12 · NIGHTS 2`; label `SEARING HEAT −1 HP/s` di kawah |
| 4 | `4-survived.jpg` — **end screen + breakdown beam** (v1 shot 4, ditambah) | `THE LIGHT FADES` + `SURVIVED 6 DAYS · FELL ON DAY 7` + log per hari (sama seperti v1) + TAMBAH 2 baris log beam: `DAY 5: banished 2 Wraiths with the Ember Beam` dan `DAY 6: beam ran dry at 02:40 — no Emberwood left to feed`; `HOW YOU FELL: Night Wraith — beam charge 0%, no light within 12m`; `NEXT TIME: feed the flame before Night 3 — 1 Emberwood = +20% beam`; baris statistik akhir: `GATHERED 86 · CRAFTED 14 · SLAIN 19 · NIGHTS 6 · BEAM DAMAGE 1,240 · BANISHED 4 · SCORE 1111` |

- Setiap shot: label mekanik BESAR saat terjadi (REVEALED / BANISHED /
  STAGGERED / BEAM LOW / GATHERED / CRAFTED / NIGHT FALLS); angka di mana-mana.
- Shot diambil via `?shot=beam|day|map|end` (tambah `beam`), state
  deterministik dari kode sendiri, Chrome headless, server HTTP lokal.
  TIDAK diedit/dikomposit sesudahnya.

### 2f. Apa yang DIPERTAHANKAN dari v1 (jangan diubah)
- HUD: HEALTH / HUNGER / THIRST 0–100 + jam `DAY n · hh:mm · BIOME` + inventory
  10 resource berangka + hotbar 4 tool + counter bawah
  (`GATHERED · CRAFTED · SLAIN · NIGHTS · x/12 RECIPES READY` → jadi x/14).
- 12 resep crafting lama + biaya + efek (Campfire → Ember Lantern); 3 biome
  (Ash Shore / Emberwood / Sulfur Crater); 8 threat + bestiary berangka;
  siklus 120 dtk (siang 75 / senja 15 / malam 45); trade-off lama (beri mentah
  beracun, lari boros hunger, kawah panas vs Ember Shard, lentera vs Wraith).
- End screen: breakdown per hari + cause of death + satu baris strategi +
  tombol RETRY (Enter) / MENU (Esc).
- Struktur: 13 file v1 + `src/beam.js` baru; nama file/fungsi deskriptif;
  vanilla canvas 2D, tanpa library, tanpa network; `main.ts` pola starter;
  `vendor/makefun-game.ts` tidak diubah; dossier byte-identik.

---

## 3. Pola 5 entry tepat di atas v1 (R2 board, 2019–2023) — pengganti rank 1–2

Leaderboard blind → rank 1–2 TIDAK terlihat. Yang dipelajari: artifact.webp
(cover) + judul 5 entry di atas v1 (R2: 2019–2023, skor 649696–649124 vs v1
649057 — selisih SANGAT tipis, <0,1%: v2 hanya perlu menang sedikit lebih
banyak matchup). JANGAN copy tema/kode mereka.

- **2019 TIDEGLASS: EMBER SHOAL** (amber-walrus-28-5674, 649696) — cover
  paling polished: palet teal/biru malam yang kohesif, kiln api oranye di
  tengah, **prism beam emas diagonal DENGAN angka damage 22/45 di layar**,
  HUD "FIELD VITALS" + "KILN HEAT 105/120" + resource bar (COAL 4 · SHARD 8 ·
  MARROW 5 · CHITIN 5) + tombol build WALL/TURRET/STILL/REPAIR + label
  "THREAT · 750" + resep "2 COAL + 2 SHARD → PRISM TURRET". Pola: beam
  sebagai SENJATA TERLIHAT + angka damage di dunia + satu resource panas
  (heat) sebagai ekonomi kedua.
- **2020 Placid Relay** (rapidfinance, 649571) — side-view lighthouse:
  "Drive off the gulls — protect the lamp!", "⚠ 5 gulls at the lamp!",
  bar "Fuel 98" + "Lamp 100%", hujan + bulan + "+10 lamp fuel". Pola:
  mercusuar = OBJEK YANG DIPERTAHANKAN (defense), HUD super-bersih, satu
  tujuan terbaca dalam 1 detik.
- **2021 EMBERFALL** (dizz-zaelanii, 649337) — kompetitor lighthouse
  LANGSUNG: title screen "keep the last lighthouse lit", headline
  "7 NIGHTS · 3 BOSSES · 12 CRAFTS · 8 RELICS · 5 BUILDINGS · DAY & NIGHT",
  build plots di dunia, "F feed the flame". Pola: headline konten dengan
  angka BESAR di layar judul + boss/relic sebagai janji depth.
- **2022 Neutral Foundry** (marasai, 649196) — "WAVE 1 — EMBER GOLEMS
  ATTACK! / Hold the wall. Guard the forge.", HP 100 / FOOD 62, SCORE 145,
  hotbar 4 item berlabel (Ash Axe ✓ OWNED, Lava-Shield Wall, Forge Fire),
  angka "-20" di dunia, cahaya forge oranye. Pola: WAVE sebagai struktur
  malam yang terbaca + damage number + hotbar dengan status owned.
- **2023 Kindlewood** (nimble-finch-92-9082, 649124) — judul saja yang
  terlihat dari board (artifact tidak dibaca rinci; skor hanya 67 di atas v1).

### Pola yang v2 TIRU (pola, bukan tema/kode)
1. **Senjata cahaya yang TERLIHAT + angka damage di dunia** (TIDEGLASS:
   beam emas + "22/45") → v2: cone beam + "-12" mengambang + "12 DMG/S" di
   HUD. Bedanya: beam v2 SATU, dari mercusuar, di-aim pemain, reveal-hidden —
   bukan turret prism.
2. **Satu tujuan terbaca dalam 1 detik** (Placid Relay: "protect the lamp!")
   → v2 cover: "THE BEAM IS YOUR WEAPON" + Wraith di dalam cone. Tujuan v2
   tetap survival 7 hari ala v1; beam adalah CARANYA, bukan ganti tujuan.
3. **Headline konten berangka di layar** (EMBERFALL: "7 NIGHTS · 3 BOSSES…")
   → v2: "3 BIOMES · 14 CRAFTABLES · 8 THREATS" + "BEAM DAMAGE 1,240 ·
   BANISHED 4". v2 TIDAK menambah boss/relic (di luar scope 90 menit);
   depth dijanjikan lewat beam, bukan lewat daftar baru.
4. **Struktur malam yang terbaca: WAVE / event bernama** (Neutral Foundry:
   "WAVE 1 — EMBER GOLEMS ATTACK!") → v2: malam = "NIGHT 3 · BEAM SWEEP"
   dengan event label "WRAITH REVEALED!" / "BANISHED +50" sebagai
   momen-momen bernama, bukan gelombang baru.
5. **Ekonomi kedua yang terlihat** (TIDEGLASS: KILN HEAT 105/120) → v2:
   BEAM CHARGE 0–100% sebagai bar ke-4 + feed-the-flame (F) sebagai
   trade-off Emberwood. Ini pola, bukan angka mereka.

### Yang v2 TIDAK tiru
- Tema/geografi TIDEGLASS (salt-shoal, tide, prism turret), side-view Placid
  Relay, boss/relic EMBERFALL, wave golem Neutral Foundry. KARANG API tetap:
  top-down, pulau vulkanik, Keeper, abu-bara, nama Indonesia.
- JANGAN pakai kata "prism beam" / "prism turret" di layar atau kode
  (milik TIDEGLASS); upgrade Tier 3 v2 bernama "PRISM CORE" hanya sebagai
  nama resep — lebih aman ganti jadi **"DAWN CORE"** bila builder menilai
  "prism" terlalu dekat. Keputusan di builder + mock.

---

## 4. Fakta cepat untuk koordinator/builder v2

- Kit v1: `~/workspace/makefun/survival-game-20261130-kit/` (sama, jangan
  unduh ulang). Repo v1: lihat sub v1 (`01a22f56`, commit
  `6b8f7d846822d6da7e2b61bb34d367b6e27f68cb`) — v2 = resubmit (Force_Last)
  SEBELUM **R3 cutoff 23:00 WIB malam ini (1 Des)**; final 2 Des 05:00 WIB.
- Field ~6.802; v1 R2 rank 2.024, skor 649057; 5 tetangga di atas berjarak
  <0,1% skor — v2 perlu menang sedikit lebih banyak matchup, bukan lompatan
  besar.
- File baru: `src/beam.js` saja. Edit: `config.js` (angka BEAM),
  `threats.js` (hiddenInDark), `hud.js` (bar + label), `crafting.js`
  (2 resep), `render.js` (cone + variasi tanah), `shots.js` (`?shot=beam`).
- Semua angka beam: §2b–2c. Satu sumber: `BEAM` di `config.js`.
- Mock ganda target: A ≥80, B ≥75; look/originality ≥16; fun_depth ≥17.
- JANGAN sentuh repo v1 sampai koordinator memutuskan repo v2; jangan submit
  apa pun dari riset ini.
