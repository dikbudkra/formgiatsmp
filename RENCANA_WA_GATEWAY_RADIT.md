# Rencana Pengembangan: WhatsApp Gateway dengan Kecerdasan R.A.D.I.T.
### Bidang SMP — Dinas Pendidikan dan Kebudayaan Kabupaten Karanganyar

Dokumen ini berisi cetak biru (blueprint) arsitektur, aturan privasi ketat, integrasi kecerdasan buatan, serta tahapan implementasi untuk menghubungkan **R.A.D.I.T. (*Robot Asisten Data dan Informasi Terpusat*)** ke platform **WhatsApp Gateway (WAHA)** secara dua arah (*inbound & outbound*).

---

## 1. Kondisi Eksisting di `Code.gs`
Ekosistem **FormGiatSMP** sudah memiliki fondasi awal di [Code.gs](file:///home/jemprot/ProductJP/Aplikasi%20Daftar%20Peserta/Code.gs):
- **Engine AI R.A.D.I.T.**: Fungsi `askGeminiAboutActiveEvent()` dan `callGeminiAPI_()` berbasis Google Gemini API.
- **Engine WAHA Outbound**: Fungsi `getWahaConfig_()`, `checkWahaSessionWorking_()`, `sendViaWaha_()`, `sendWaRegistration()`, dan `sendWaAdmin()` sudah terpasang untuk mengirim E-Ticket, PDF Biodata, dan pesan panitia.
- **Flag Modul Kegiatan**: Di database kegiatan sudah tersedia `modulBiodata` (`ON`/`OFF`), `modulSertifikat` (`ON`/`OFF`), `statusUnduhSertifikat` (`KUNCI`/buka), dan `kriteriaUnduhSertifikat` (`HADIR`, dll.).

---

## 2. Perubahan Footer Resmi R.A.D.I.T.
Pada fungsi `appendRaditFooter_()` di `Code.gs`, teks footer diperbarui menjadi:

```text
────────────────────────
*R.A.D.I.T.* _(Robot Asisten Data dan Informasi Terpusat)_
Bidang SMP – DISDIKBUD Kabupaten Karanganyar
_Pesan ini dikirim secara otomatis melalui layanan asisten informasi._
```

*(Kalimat larangan membalas pesan dihapus karena nomor R.A.D.I.T. kini melayani tanya-jawab dua arah untuk peserta kegiatan aktif.)*

---

## 3. Aturan Baku & Batasan Mutlak Layanan Inbound WA R.A.D.I.T.

Agar privasi peserta terjaga 100% dan tidak terjadi kebocoran data atau spam, mesin penjawab WA R.A.D.I.T. wajib menerapkan aturan berikut secara **deterministik di backend (`Code.gs`) sebelum memanggil Gemini**:

1. **Hanya Aktif Saat Ada Kegiatan Aktif**:
   - Jika tidak ada kegiatan aktif (status standby / semua kegiatan tidak aktif), **R.A.D.I.T. tidak boleh menjawab** pesan masuk (meskipun data peserta lama masih tersimpan di Spreadsheet).
2. **Hanya Membalas Nomor WA Peserta Terdaftar (Silent Ignore untuk Lainnya)**:
   - Kunci pencocokan (*primary key*) adalah **nomor WA pengirim** yang dinormalisasi (`628xxx`) terhadap kolom `No. WhatsApp` peserta pada **kegiatan aktif**.
   - Jika nomor pengirim **tidak terdaftar** sebagai peserta di kegiatan aktif tersebut -> **abaikan / tidak perlu dijawab** (mencegah spam, salah sasaran, dan *loop* antar-bot).
3. **Isolasi Data Total (Zero Cross-Participant Leak)**:
   - R.A.D.I.T. **hanya** menerima konteks data milik **1 peserta** yang nomor WA-nya cocok.
   - R.A.D.I.T. **dilarang keras** mengetahui atau membocorkan data peserta lain, rekap global, maupun daftar sekolah lain.
4. **Informasi yang Diperbolehkan Dijawab**:
   - Nomor Registrasi (`regId`)
   - Nomor Urut Pendaftaran
   - Nama Kegiatan, Tempat, dan Tanggal Pelaksanaan
   - **Biodata**: Hanya boleh dikirimkan via WA apabila `modulBiodata === "ON"`. Jika `OFF`, sampaikan dengan sopan bahwa layanan biodata belum diaktifkan.
   - **Sertifikat**:
     - Jika `modulSertifikat` belum `ON`: jawab dengan sopan bahwa R.A.D.I.T. belum mengetahui apakah tersedia sertifikat atau tidak pada kegiatan ini.
     - Jika `modulSertifikat === "ON"` tetapi `statusUnduhSertifikat` belum dibuka/ON: jawab dengan sopan bahwa sertifikat tersedia, namun saat ini belum diperbolehkan untuk dikirim/diunduh.
     - Jika `modulSertifikat === "ON"` dan download sudah ON (serta memenuhi `kriteriaUnduhSertifikat`, yaitu jika `modulEticketPresensi === "ON"` dan kriteria bukan `"SEMUA"`, peserta wajib berstatus `HADIR`; jika modul E-Ticket `OFF`, semua peserta terdaftar berhak): sertifikat dapat dikirimkan.
5. **Di Luar Topik Kepesertaan**:
   - Jawab dengan sopan bahwa R.A.D.I.T. hanya melayani informasi kepesertaan kegiatan yang bersangkutan dan tidak dapat menjawab pertanyaan di luar topik tersebut.

---

## 4. Arsitektur Alur Inbound (WAHA -> Webhook -> `Code.gs`)

```mermaid
flowchart LR
    P["Peserta WA"] -->|Kirim Pesan| WAHA["WAHA Server"]
    WAHA -->|Webhook POST| RELAY["Webhook Relay / Middleware"]
    RELAY -->|200 OK Cepat| WAHA
    RELAY -->|Forward JSON + Secret| GAS["Code.gs (waWebhook)"]
    GAS -->|1. Cek Kegiatan Aktif| ACT{"Ada Kegiatan Aktif?"}
    ACT -->|Tidak| SILENT1["Abaikan (No Reply)"]
    ACT -->|Ya| MATCH{"Nomor WA Ada di Peserta Aktif?"}
    MATCH -->|Tidak| SILENT2["Abaikan (No Reply)"]
    MATCH -->|Ya| SCOPE["Ambil Data 1 Peserta + Status Modul"]
    SCOPE --> GEMINI["Gemini AI (Strict Personal Context)"]
    GEMINI --> SEND["sendViaWaha_() + Footer Baru"]
    SEND --> P
```

---

## 5. Rekomendasi Tambahan Penting (Pengamanan & UX)

1. **Penanganan 1 Nomor WA untuk >1 Peserta**:
   - Jika ada kasus 1 nomor WA dipakai mendaftarkan 2 orang (misal operator sekolah mendaftarkan 2 guru dengan nomor yang sama), sistem harus mengambil **semua baris peserta** yang cocok dengan nomor WA tersebut agar R.A.D.I.T. bisa menyebutkan keduanya atau meminta peserta memilih `regId`-nya.
2. **Validasi `kriteriaUnduhSertifikat` Mengikuti `modulEticketPresensi`**:
   - Sesuai logika di `Code.gs` (`requireHadir = isEticketEnabled && kriteria !== "SEMUA"`): jika modul E-Ticket & Presensi QR `ON` dan kriteria bukan `SEMUA`, peserta wajib berstatus `HADIR` sebelum sertifikat bisa diberikan. Jika modul E-Ticket `OFF`, kriteria hadir otomatis gugur.
3. **Abaikan Pesan Grup, Status, & Pesan Diri Sendiri (`fromMe`)**:
   - Webhook wajib memfilter hanya pesan chat pribadi (`@c.us` / bukan `@g.us` grup, bukan `status@broadcast`, dan `fromMe === false`) agar R.A.D.I.T. tidak membalas di grup atau membalas pesannya sendiri.
4. **Debounce Jeda Tunggu & Gabung Pertanyaan + Rate Limit**:
   - Terapkan *message debouncing* agar jika peserta menyapa lalu mengirim 2–3 pertanyaan berturut-turut, sistem menunggu terlebih dahulu lalu menjawab **sekalian dalam 1 balasan**.
   - **Opsi Durasi**:
     - **Via Relay/VPS**: Jeda acak **20–45 detik** (*sliding window* — timer di-reset setiap ada chat baru hingga peserta selesai mengetik).
     - **Via Time-Driven Trigger GAS (1 menit)**: Tetap layak digunakan (centang biru mati, terasa natural seperti admin manusia mengecek data), dengan syarat cek selisih waktu pesan terakhir minimal 20 detik agar tidak membalas saat peserta masih mengetik.
   - Terapkan juga *rate limit* per nomor pengirim via `CacheService` agar kuota Gemini tetap aman.
5. **Simpan Memori Chat Singkat per Nomor (`CacheService`)**:
   - Simpan 3–4 giliran percakapan terakhir per nomor WA (TTL 15 menit) agar peserta bisa bertanya lanjutan dengan natural.
6. **Dua Saklar Kontrol di `marshal.html` / `Config`**:
   - **Saklar 1 (`WA_SEND_ON_REGISTER`)**: Mengaktifkan/mematikan kirim WA otomatis setelah pendaftaran.
   - **Saklar 2 (`WA_AUTO_REPLY_ENABLED`)**: Mengaktifkan/mematikan fitur balas otomatis R.A.D.I.T. untuk chat masuk.
7. **Info Fitur Chat R.A.D.I.T. di Pesan Pendaftaran (Jadi 1 Pesan)**:
   - Disisipkan langsung pada pesan konfirmasi pendaftaran / pengiriman E-Ticket & Biodata (tidak perlu kirim WA terpisah agar hemat kuota, lebih cepat, dan lebih aman dari risiko spam/banned).
8. **Mekanisme Eskalasi 3 Lapis Unduh Biodata & Sertifikat via WA**:
   - **Lapis 1 — Magic Link Unduh Otomatis (Default)**:
     R.A.D.I.T. mengirim tautan khusus ke `index.html` (`?action=biodata&regId=...` / `?action=sertifikat&regId=...`) yang langsung memicu unduh otomatis, disertai pesan bahwa jika belum berhasil mengunduh silakan kabari R.A.D.I.T. lagi.
   - **Lapis 2 — Kirim File Langsung ke Chat WA (Fallback Kendala)**:
     Jika peserta membalas dengan keluhan (misal: *"tidak bisa download"*, *"tidak tahu cara download"*, atau *"sudah download tapi tidak keluar"*), R.A.D.I.T. otomatis mengirim file PDF/gambar langsung ke chat WA peserta (untuk Biodata via HTML-to-PDF di `Code.gs` / arsip Drive; untuk Sertifikat via *headless renderer* di VPS WAHA).
   - **Lapis 3 — Arahkan ke DISDIKBUD / Panitia**:
     Jika setelah Lapis 2 peserta masih mengaku belum bisa membuka/menerima file, R.A.D.I.T. menjawab dengan sangat sopan dan meminta peserta menghubungi **Bidang SMP DISDIKBUD Kabupaten Karanganyar / panitia kegiatan** secara langsung untuk dibantu secara manual.
