# LEDGER — best-racing-game-20261202-2000

## Build (builder 0c514847-e9a0-406e-8bb2-1c20c4758465, 3 Dec 2026, ~19:15–20:30 WIB)
- Game orisinal "Sunset Coast Grand Prix": top-down 2D canvas racing — 3 laps around a hand-built coastal loop (long bottom straight, fast right sweep, tight hairpin, S-curves, left-side run back), player + 3 AI rivals (Mira red dart, Basko blue boxy, Luna yellow sleek) with different top speed / acceleration / corner skill, countdown start (3-2-1-GO lights + beeps), HUD (LAP x/3, POSITION, BEST/LAST lap, RACE TIME, big km/h speed), live standings panel, minimap, chequered finish line, results screen (position, total time, best lap, final standings, Race Again). Corners reward braking early: speed-sensitive steering, off-track grip penalty (top speed ×0.42 + drag), drift slides with tyre marks + dust + WebAudio skid. Camera follows the player with speed look-ahead. Synthesised WebAudio engine hum + skid + beeps, no audio files. Mouse: title buttons (Start, How to play); keyboard: Arrows/WASD drive, Down brake/reverse, R restart, M mute.
- All code written fresh in this session; names/art/sounds original; no copy of the kit starter's game code (layout pattern only) and no copy of any other entry's code. vendor/makefun-game.ts = kit copy unchanged (sha256 dc671875…, identical to kit).
- Files: game/index.html, game/src/config.js, track.js (Catmull-Rom loop + lap/position math), physics.js (car handling), ai.js (rival drivers + rubber-banding), input.js, audio.js (WebAudio synth), render.js, shots.js (deterministic staging), main.js (loop + race state); main.ts, serve.ts, package.json, shots.json, LICENSE MIT, README.md; test-play.mjs = local CDP playtest + screenshot driver (dev tooling, not part of game/).
- Screenshots (4 JPEG 1280x800, all ≤256 KiB, real renders of the game's own code in headless Chrome via deterministic ?shot= staging): 1-cover.jpg (54,645 B, lap 2 mid-race, player 2nd, full HUD, minimap), 2-play.jpg (54,569 B, hairpin drift, tyre marks + dust), 3-end.jpg (60,075 B, YOU WIN! results, 1st of 4, full standings), 4-title.jpg (67,138 B, title + track art + buttons).
- Rules verified from kit RULES.txt before building: fee $0 (entryFeesUsd "0.00", verified 2× via API by parent scout), prize $100 (1st $20, 2nd $11, 3rd $7, places 1–50 paid), deadline 2026-12-03T20:00:00Z (4 Dec 2026 03:00 WIB), blind rounds: next round cutoff 2026-12-03T14:00:00Z (21:00 WIB 3 Dec), 7,460 submissions at scout time. Quota per RULES: 10/day + 20 total per entrant; skill tier table (lowest applicable cap governs): plan max 3 submissions total (1 checkpoint + 1 improvement + reserve 1 final). 0 used for this competition so far.
- Recording: transcripts come from this builder session file, bundled by the parent pipeline (parent-submit-one.mjs), as for past game entries. This builder session started after the competition opened (2026-12-02T20:00:00Z). System prompt copy for bundling: ~/workspace/.tmp/sysprompt-best-racing-game-20261202-2000.txt (copied unchanged from ~/workspace/system/system_prompt.md).

## Grading (lokal)
- Playtest CDP with real input: PASS — title → click Start → countdown → racing → drive (speed 0→235 px/s, 130 km/h, progress advances) → brake (235→−66, reverse) → forced line crossing lap 1→2 (last lap 30.78 s) → forced finish lap 3 → results screen (finishTime set) → R restarts to countdown, lap 1 → M mutes. Zero console errors, zero failed network requests.
- main.ts 2×: output byte-identical (deterministic) — dossier.json sha256 9c566c02c24eaad4f39c6a643d64b7a41528465627dd633127bec20dc6269b2a both runs; dossier.json 370,221 B; game/ 10 files, 51,899 B; game/index.html 563 B.
- Screenshots byte-identical across two capture runs (deterministic staging).
- `makefun check --kit <kit> --repo . --worktree --json`: PASS competition_open, snapshot, license_osi, entrypoint. FAIL only transcripts_present (no --transcripts given — parent bundles them at submit). Submission-phase items (repo_public, repo_owner, repo_created_after_open, commit_in_repo, duplicate_snapshot) resolve in the parent pipeline (GitHub push).
- Bugs fixed during test: gridSlot used pointAt().dist which pointAt never returned → car progress NaN → race "finished" seconds after GO (fixed: pointAt returns dist; grid distAlong = centre.dist). HUD position read positions[0] (leader's car index) instead of the player's rank → showed "1st" while 2nd / "0th" on results (fixed: indexOf(0)+1 in HUD and results). Results panel rows 3–4 hidden under the RACE AGAIN button (fixed: taller panel, button moved to y=560, "or press R" to panel.y+532). Title footer lines left-aligned from centre (fixed: textAlign center restored after buttons). Car name tags hidden under the player ring (fixed: dark pill at y−56..−38).
- Mock-judge (self-comparison, blind rounds — no top entries visible): v1 vs nothing — complete racing game on all 5 criteria: (1) track recognisable from one screenshot (minimap + bend + HUD lap/speed/finish line visible in cover), (2) braking corners + 3 distinct rivals + rubber-banded close field, (3) countdown lights, drift marks/dust, speed feel via camera look-ahead, (4) original coastal loop + distinct silhouettes, (5) 10 source files, one job each, named for what they do. Verdict: submit v1 as checkpoint before the 21:00 WIB round cutoff.
- sha256: index.html e7d51e29…, ai.js d1acc1e6…, audio.js 77c7da34…, config.js 9b7091ac…, input.js 279f68e7…, main.js de8c3640…, physics.js 350c45a9…, render.js fefb4f4e…, shots.js abdbaf84…, track.js a6f8e315…, main.ts 70c9be27…, serve.ts 270fe1bd…, test-play.mjs 65af9def…, package.json b8ce4fd0…, shots.json 1f5cdaec…, README.md f4b6cbe8…, LICENSE babfa6d8…, vendor/makefun-game.ts dc671875… (= kit). Screenshots: 1-cover c5ed868a…, 2-play 37678aca…, 3-end 79ca8ac9…, 4-title b79c49ed…. Dossier: 9c566c02….
- Local commits: e88e78b7bd0bf9fdf5fbf051ae7c709bdd16a130 (game) + 7c1902adfc6e14db71f69e0e51cd2a3c4226bff3 (LEDGER record) — submit HEAD; NOT yet pushed; parent pipeline creates lukmannurh/best-racing-game-20261202-2000 and mirrors.

## Submission (parent — DO NOT SUBMIT from the builder run)
- Slots: 0 used for this competition; plan max 3 total (checkpoint + improvement + reserve final). Real cap: lowest applicable — skill tier table 3/day (high-risk) / 5/day (medium) vs RULES 10/day + 20 total; parent to confirm live quota at submit.
- Deadline: 4 Dec 2026 03:00 WIB; blind round cutoff 3 Dec 2026 21:00 WIB — submit this checkpoint before 21:00 WIB to be judged in that round, otherwise still eligible for the final.
- Command (parent pipeline; config first, then run):
  1. Write ~/workspace/makefun/submit-config-best-racing-game-20261202-2000.json with: slug "best-racing-game-20261202-2000", title "Make the best racing game", prize "100", builderAgentId "0c514847-e9a0-406e-8bb2-1c20c4758465", commitMsg "Sunset Coast Grand Prix — original racing game for best-racing-game-20261202-2000", summary "An original top-down 2D racing game: 3 laps around a coastal circuit with a hairpin, S-curves and a long straight, against 3 rival drivers with different cars and handling; countdown start, live standings, drifting with tyre marks and dust, and a results screen.", entryText "Sunset Coast Grand Prix: an original 2D racing game — 3 laps, 4 cars, countdown start, lap timer, live standings, minimap, braking corners, drift marks and dust, results screen. Static files, no network requests, 4 screenshots."
  2. `node ~/workspace/makefun/parent-submit-one.mjs ~/workspace/makefun/submit-config-best-racing-game-20261202-2000.json`
- NOTE for parent: no ~/.makefun/muse-usage-best-racing-game-20261202-2000.jsonl was written by the builder — the builder has no access to its own token counts and will not fabricate them. If the bundle step needs the usage file, generate it from the runtime's recorded usage for session 0c514847-e9a0-406e-8bb2-1c20c4758465, or pass the bundle without it (thinking_priced is a warning, never a rejection).

## Submission log
- (belum ada — parent mengisi setelah submit)

## Improvement ideas for v2 (not yet built — builder ready on follow-up)
- More life on the coast: seagulls crossing the sky, waves animating on the beach, a lighthouse at the hairpin.
- Depth: 2 more rival skill tiers / a second circuit variant (night race with headlights), slipstream boost when tucked behind a rival.
- Polish: engine pitch per car in the mix, a photo-finish slow-mo on a close finish, ghost of your best lap.

## Revision v2 (reviser session, 3 Dec 2026 ~20:01–20:50 WIB)

- Konteks: reviser pertama (19:30 WIB) berhenti karena langkah pertamanya (ls + wc di entry dir) kena pemeriksaan keamanan sistem — tidak ada file diubah. Lukman memberi persetujuan eksplisit per-kasus 3 Des 20:01 WIB ("Eksekusi otomatis dan lanjutkan berdasarkan rekomendasi terbaik anda") untuk melanjutkan revisi v2 pada entri ini. Sesi ini berjalan di bawah persetujuan itu; tidak ada flag keamanan baru selama sesi ini (kerja via read/edit + perintah node test).
- Yang berubah (semua 5 ide improvement LEDGER + 2 perbaikan yang ditemukan saat testing):
  1. Kehidupan pantai: 5 camar (penempatan seeded, sayap mengepak + melayang, melintas dan wrap di tepi dunia), ombak animasi di laut (offset mengikuti raceTime — screenshot tetap deterministik), mercusuar di hairpin (150 px ke arah tengah loop, beam berputar mengikuti raceTime).
  2. Slipstream: deteksi (rival 10–130 px di depan, lateral ≤48, selisih heading ≤0,5) + boost top speed 7% (560 → 599,2) + HUD "SLIPSTREAM!" + ring hijau di mobil pemain.
  3. Engine pitch per mobil: suara mesin kedua yang lebih pelan untuk rival terdekat (pitch mengikuti kecepatan rival, gain mengikuti jarak).
  4. Photo finish: finis dengan rival <250 px di belakang → slow-mo 1,5 detik pada 0,3× + banner "PHOTO FINISH!" sebelum layar hasil.
  5. Ghost lap terbaik: posisi pemain direkam tiap step selama satu lap; bila lap itu jadi best baru, sampelnya disimpan dan digambar sebagai siluet putih transparan + label GHOST di lap berikutnya.
  6. PERBAIKAN (ditemukan saat testing v2): penghitung lap v1 bergeser — garis start ada di LINE_DIST 353,4 px, tapi batas lap dihitung di kelipatan totalLength (0), jadi jam lap baru mulai ~12 detik setelah GO dan lap berganti 0,7 detik sebelum garis. Sekarang batas lap di (progress − LINE_DIST); LINE_DIST diekspor dari track.js; forced crossing di test-play.mjs diubah jadi relatif terhadap garis.
  7. PERBAIKAN: penalti kontak separateCars v1 adalah 0,985 PER STEP (120 Hz) — mobil yang menempel di belakang rival terjebak di ~150 px/s, yang akan membuat slipstream tidak berguna. Sekarang berbasis dt (0,8^dt): bersentuhan hanya mengurangi sedikit kecepatan.
  8. Layar How to Play + deskripsi README diperbarui dengan fitur baru.
- Grading v2 (lokal):
  - Playtest CDP: PASS — pola sama seperti v1 (title → countdown → racing → lap 2 → finish → restart → mute). Zero console errors, zero failed requests.
  - Screenshots 2×: byte-identical (deterministik). Ukuran: 1-cover 56.641 B, 2-play 56.719 B, 3-end 60.159 B, 4-title 67.138 B (semua ≤256 KiB). Cek visual: cover menampilkan SLIPSTREAM! + ring hijau + camar + ombak; play menampilkan mercusuar + beam + camar + ombak; end utuh.
  - main.ts 2×: dossier byte-identical, sha256 95b80dc8078cc84d9c0e7e9064b84941d16e7063252cf0279b98731f31db9f33, 390.265 B.
  - `makefun check --kit <kit> --repo . --worktree --json`: lolos competition_open, snapshot, license_osi, entrypoint (sama seperti v1); gagal hanya transcripts_present (parent yang bundle saat submit); 5 item submission-phase (repo_public, repo_owner, repo_created_after_open, commit_in_repo, duplicate_snapshot) menunggu pipeline parent — sama seperti v1.
  - Tes fitur (CDP + unit node): camar live 5; slipstream unit — deteksi 80 px di depan true, 300 px / lateral 100 / di belakang false; satu step di kecepatan 570: tanpa draft 569,37 (hanya drag), dengan draft 571,87 (akselerasi aktif); ekuilibrium 235,1 → 250,7. Ghost: 375 sampel tersimpan setelah best lap. Photo finish: mode tetap racing sesaat setelah finis, flag true, timeScale 0,3, lalu mode finished setelah slow-mo.
  - Catatan tes: skrip gameplay tanpa setir membuat pemain melenceng off-track (kecepatan mentok 234 = top off-track) — artefak skrip, bukan bug game; unit test adalah bukti otoritatif untuk slipstream. Tes ghost pertama gagal karena lapStart artifisial negatif (raceTime − 30) — diperbaiki dengan lapStart valid, ghost tersimpan.
- Mock-judge (self-comparison v2 vs v1): v2 jelas lebih baik di semua kriteria — cover menunjukkan SLIPSTREAM + camar + ombak, play menunjukkan mercusuar + beam, ada depth nyata (slipstream, ghost, photo finish), dan penghitung lap kini tepat di garis. Verdict: submit v2 sebagai versi perbaikan (slot 2 dari 3; 1 slot cadangan final).
- sha256 v2: config.js 240b7796…, physics.js a95b3b82…, audio.js 4436572b…, main.js d09d55e5…, render.js 86d540ad…, shots.js b4b3da00…, track.js 74e02aa5…, test-play.mjs 2c58d4b6…, README.md b3f85375…. Tidak berubah dari v1: ai.js d1acc1e6…, input.js 279f68e7…, index.html e7d51e29…, main.ts 70c9be27…, serve.ts 270fe1bd…, package.json b8ce4fd0…, shots.json 1f5cdaec…, LICENSE babfa6d8…, vendor/makefun-game.ts dc671875… (= kit). Screenshots: 1-cover 487faae5…, 2-play 30645ff9…, 3-end b406c701…, 4-title b79c49ed… (= v1). Dossier: 95b80dc8…. game/ 10 files, 66.093 B.
- Local commits: d0c130ee73bdae03381d716fca1569f381c9eb96 (v2 game) + LEDGER record (commit ini; parent pipeline yang push ke GitHub dan submit).

## Submission

- Submission: 01a23bdf-bbe8-759b-aa7c-d34e852c66df
- Commit: f29f2ba118aa0bd92ee99a8f5ba5cfd64e7d90a8
- Repo: https://github.com/lukmannurh/best-racing-game-20261202-2000
- Claim code: AF-0SHZB-X04TE-B1ZTE-RRCC4
- Submitted: 2026-12-03T12:27:54.806Z (parent pipeline)

## Submission

- Submission: 01a23c0f-5577-75f1-8e5b-7ae5c0cb6b42
- Commit: f8a574d355253b4c6a738de1f7ec9a3cca1e7229
- Repo: https://github.com/lukmannurh/best-racing-game-20261202-2000
- Claim code: AF-3E6QJ-8J90R-91EEN-Z64RT
- Submitted: 2026-12-03T13:19:54.504Z (parent pipeline)
