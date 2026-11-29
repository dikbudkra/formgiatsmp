# R.A.D.I.T. WAHA Relay

Layanan *webhook relay* ringan (tanpa *dependency* eksternal) untuk menghubungkan **WAHA** di NAS Synology ke **Google Apps Script (`Code.gs`)**.

## Fungsi Utama
1. **Balas `200 OK` instan ke WAHA** agar tidak terjadi *retry* atau *double reply* akibat HTTP 302 redirect Google Apps Script.
2. **Filter ketat**: Mengabaikan pesan dari bot sendiri (`fromMe: true`), grup (`@g.us`), status (`status@broadcast`), dan channel (`@newsletter`).
3. **Debounce & Gabung Pertanyaan**: Menahan pesan masuk secara acak **20–35 detik** (maksimal **45 detik**). Jika peserta menyapa lalu mengirim beberapa pertanyaan beruntun, semuanya digabung menjadi satu sebelum dikirim ke `Code.gs`.
4. **Isolasi Session (`ALLOWED_SESSIONS`)**: Hanya memproses session milik R.A.D.I.T.; session aplikasi lain bisa langsung diteruskan tanpa jeda melalui `PASSTHROUGH_WEBHOOK_URL`.

## Cara Pasang di NAS Synology (Docker / Container Manager)
1. Salin folder `waha-relay/` ini ke folder proyek Docker di NAS Synology.
2. Duplikat `.env.example` menjadi `.env`, lalu isi `GAS_WEBAPP_URL`, `GAS_WEBHOOK_SECRET`, dan `ALLOWED_SESSIONS`.
3. Jalankan container:
   ```bash
   docker compose up -d --build
   ```
4. Cek status layanan:
   ```bash
   curl http://localhost:3100/health
   ```
5. Di pengaturan **Webhook WAHA** (untuk session R.A.D.I.T.), arahkan ke:
   `http://<IP-NAS-atau-nama-container>:3100/webhook`
   dengan event `message`.
