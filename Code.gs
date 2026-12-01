/**
 * =========================================================================
 * PLATFORM FORMULIR KEGIATAN KEDINASAN DINAMIS (MULTI-EVENT ENGINE)
 * DINAS PENDIDIKAN DAN KEBUDAYAAN KABUPATEN KARANGANYAR
 * =========================================================================
 * File: Code.gs
 * Backend Google Apps Script yang mendukung berbagai macam kegiatan:
 * - Pengaturan Dinamis: Judul Kegiatan, Subjudul, Status Form (Buka/Tutup)
 * - Modul ON/OFF: Kaos, Panjang Lengan, Gender (L/P), Kontak Darurat, Riwayat Kesehatan
 * - Pengaturan Kuota Peserta per Satuan Pendidikan (1, 2, 3, atau Bebas)
 * - Pop-up Pengumuman Informasi Awal (ON/OFF + Judul & Isi Pesan)
 * - Database Adaptif: Kolom Nama Kegiatan & Panjang Lengan otomatis terintegrasi
 * - Dashboard Logistik, Rekap Ukuran Kaos, Laporan Sekolah Belum Daftar & Ekspor Data
 */

// ID Spreadsheet Google Database
const SPREADSHEET_ID = "17OxbZ2Je54HT3wIN-s_XbehVe6JE5L-UrSikTFQ8cDo";

// Nama-nama Sheet Database
const SHEET_PESERTA = "Data_Peserta";
const SHEET_LOGIN_PANITIA = "Login_Panitia";
const SHEET_MASTER = "Master_SMP";
const SHEET_CONFIG = "Config";
const FOLDER_SPJ_ID = "1LUkGynFOoyV2AqDjVjdl7SwHM9jE9QCp";
const SHEET_TEMPLATE_SPJ = "Master_Template_SPJ";
const SHEET_TEMPLATE_BINARY = "_Templates_SPJ_Bin";
const SHEET_MASTER_KEGIATAN = "Master_Kegiatan";
const SHEET_ANTREAN_WA = "Antrean_WA";


// Default Akun Panitia
const DEFAULT_ADMIN_USER = "admin";
const DEFAULT_ADMIN_PIN = "L@wu1234%"; // Default Password Panitia

// Pengaturan Default Platform Multi-Kegiatan
const DEFAULT_APP_SETTINGS = {
  NAMA_KEGIATAN: "PENDAFTARAN KEGIATAN KEDINASAN",
  SUB_KEGIATAN: "Bidang SMP - Dinas Pendidikan dan Kebudayaan Kabupaten Karanganyar",
  STATUS_FORM: "TUTUP",             // BUKA / TUTUP (TUTUP jika belum ada kegiatan dibuat)
  KUOTA_PER_SEKOLAH: "1",          // 1, 2, 3, bebas
  MODUL_KAOS: "OFF",                // ON / OFF
  MODUL_LENGAN: "OFF",              // ON / OFF (Hanya jika Kaos ON)
  MODUL_GENDER: "ON",              // ON / OFF
  MODUL_KONTAK_DARURAT: "OFF",      // ON / OFF
  MODUL_KESEHATAN: "OFF",           // ON / OFF
  MODUL_ETICKET_PRESENSI: "ON",    // ON / OFF (E-Ticket QR Code & Scanner Presensi Kamera HP)
  MODUL_POPUP_INFO: "OFF",         // ON / OFF
  POPUP_INFO_JUDUL: "Pengumuman",
  POPUP_INFO_PESAN: "Selamat datang di formulir pendaftaran kegiatan resmi Dinas Pendidikan dan Kebudayaan Kabupaten Karanganyar.",
  TANGGAL_PELAKSANAAN: "-",
  LOKASI_KEGIATAN: "-",
  ADMIN_PIN: "L@wu1234%",
  WA_SEND_ON_REGISTER: "ON",       // ON / OFF (Saklar 1: Kirim WA otomatis setelah pendaftaran)
  WA_AUTO_REPLY_ENABLED: "ON",     // ON / OFF (Saklar 2: Balas otomatis R.A.D.I.T. untuk chat masuk)
  PUBLIC_PORTAL_URL: "https://dikbudkra.github.io/formgiatsmp/"
};

// Master Daftar Sekolah Bawaan Karanganyar
const DEFAULT_SMP_KARANGANYAR = [
  { npsn: "20312064", nama: "SMP NEGERI 1 KARANGANYAR", status: "Negeri", kecamatan: "Karanganyar" },
  { npsn: "20312065", nama: "SMP NEGERI 2 KARANGANYAR", status: "Negeri", kecamatan: "Karanganyar" },
  { npsn: "20312066", nama: "SMP NEGERI 3 KARANGANYAR", status: "Negeri", kecamatan: "Karanganyar" },
  { npsn: "20312067", nama: "SMP NEGERI 4 KARANGANYAR", status: "Negeri", kecamatan: "Karanganyar" },
  { npsn: "20312068", nama: "SMP NEGERI 5 KARANGANYAR", status: "Negeri", kecamatan: "Karanganyar" },
  { npsn: "20312069", nama: "SMP NEGERI 1 JATEN", status: "Negeri", kecamatan: "Jaten" },
  { npsn: "20312070", nama: "SMP NEGERI 2 JATEN", status: "Negeri", kecamatan: "Jaten" },
  { npsn: "20312071", nama: "SMP NEGERI 1 COLOMADU", status: "Negeri", kecamatan: "Colomadu" },
  { npsn: "20312072", nama: "SMP NEGERI 2 COLOMADU", status: "Negeri", kecamatan: "Colomadu" },
  { npsn: "20312073", nama: "SMP NEGERI 3 COLOMADU", status: "Negeri", kecamatan: "Colomadu" },
  { npsn: "20312074", nama: "SMP NEGERI 1 GONDANGREJO", status: "Negeri", kecamatan: "Gondangrejo" },
  { npsn: "20312075", nama: "SMP NEGERI 2 GONDANGREJO", status: "Negeri", kecamatan: "Gondangrejo" },
  { npsn: "20312076", nama: "SMP NEGERI 1 KEBAKKRAMAT", status: "Negeri", kecamatan: "Kebakkramat" },
  { npsn: "20312077", nama: "SMP NEGERI 2 KEBAKKRAMAT", status: "Negeri", kecamatan: "Kebakkramat" },
  { npsn: "20312078", nama: "SMP NEGERI 3 KEBAKKRAMAT", status: "Negeri", kecamatan: "Kebakkramat" },
  { npsn: "20312079", nama: "SMP NEGERI 1 TASIKMADU", status: "Negeri", kecamatan: "Tasikmadu" },
  { npsn: "20312080", nama: "SMP NEGERI 2 TASIKMADU", status: "Negeri", kecamatan: "Tasikmadu" },
  { npsn: "20312081", nama: "SMP NEGERI 1 MATESIH", status: "Negeri", kecamatan: "Matesih" },
  { npsn: "20312082", nama: "SMP NEGERI 2 MATESIH", status: "Negeri", kecamatan: "Matesih" },
  { npsn: "20312083", nama: "SMP NEGERI 1 KARANGPANDAN", status: "Negeri", kecamatan: "Karangpandan" },
  { npsn: "20312084", nama: "SMP NEGERI 2 KARANGPANDAN", status: "Negeri", kecamatan: "Karangpandan" },
  { npsn: "20312085", nama: "SMP NEGERI 1 NGARGOYOSO", status: "Negeri", kecamatan: "Ngargoyoso" },
  { npsn: "20312086", nama: "SMP NEGERI 2 NGARGOYOSO", status: "Negeri", kecamatan: "Ngargoyoso" },
  { npsn: "20312087", nama: "SMP NEGERI 1 TAWANGMANGU", status: "Negeri", kecamatan: "Tawangmangu" },
  { npsn: "20312088", nama: "SMP NEGERI 2 TAWANGMANGU", status: "Negeri", kecamatan: "Tawangmangu" },
  { npsn: "20312089", nama: "SMP NEGERI 1 JUMAPOLO", status: "Negeri", kecamatan: "Jumapolo" },
  { npsn: "20312090", nama: "SMP NEGERI 2 JUMAPOLO", status: "Negeri", kecamatan: "Jumapolo" },
  { npsn: "20312091", nama: "SMP NEGERI 3 JUMAPOLO", status: "Negeri", kecamatan: "Jumapolo" },
  { npsn: "20312092", nama: "SMP NEGERI 1 JUMANTONO", status: "Negeri", kecamatan: "Jumantono" },
  { npsn: "20312093", nama: "SMP NEGERI 2 JUMANTONO", status: "Negeri", kecamatan: "Jumantono" },
  { npsn: "20312094", nama: "SMP NEGERI 1 JATIPURO", status: "Negeri", kecamatan: "Jatipuro" },
  { npsn: "20312095", nama: "SMP NEGERI 2 JATIPURO", status: "Negeri", kecamatan: "Jatipuro" },
  { npsn: "20312096", nama: "SMP NEGERI 3 JATIPURO", status: "Negeri", kecamatan: "Jatipuro" },
  { npsn: "20312097", nama: "SMP NEGERI 1 JATIYOSO", status: "Negeri", kecamatan: "Jatiyoso" },
  { npsn: "20312098", nama: "SMP NEGERI 2 JATIYOSO", status: "Negeri", kecamatan: "Jatiyoso" },
  { npsn: "20312099", nama: "SMP NEGERI 1 KERJO", status: "Negeri", kecamatan: "Kerjo" },
  { npsn: "20312100", nama: "SMP NEGERI 2 KERJO", status: "Negeri", kecamatan: "Kerjo" },
  { npsn: "20312101", nama: "SMP NEGERI 1 JENAWI", status: "Negeri", kecamatan: "Jenawi" },
  { npsn: "20312102", nama: "SMP NEGERI 2 JENAWI", status: "Negeri", kecamatan: "Jenawi" },
  { npsn: "20312103", nama: "SMP NEGERI 1 MOJOGEDANG", status: "Negeri", kecamatan: "Mojogedang" },
  { npsn: "20312104", nama: "SMP NEGERI 2 MOJOGEDANG", status: "Negeri", kecamatan: "Mojogedang" },
  { npsn: "20312105", nama: "SMP NEGERI 3 MOJOGEDANG", status: "Negeri", kecamatan: "Mojogedang" },
  { npsn: "20312106", nama: "SMP MUHAMMADIYAH 1 KARANGANYAR", status: "Swasta", kecamatan: "Karanganyar" },
  { npsn: "20312107", nama: "SMP MUHAMMADIYAH 2 KARANGANYAR", status: "Swasta", kecamatan: "Karanganyar" },
  { npsn: "20312108", nama: "SMP MUHAMMADIYAH 3 KARANGANYAR", status: "Swasta", kecamatan: "Karanganyar" },
  { npsn: "20312109", nama: "SMP MUHAMMADIYAH 4 KARANGANYAR", status: "Swasta", kecamatan: "Karanganyar" },
  { npsn: "20312110", nama: "SMP MUHAMMADIYAH 7 COLOMADU", status: "Swasta", kecamatan: "Colomadu" },
  { npsn: "20312111", nama: "SMP MUHAMMADIYAH 9 GONDANGREJO", status: "Swasta", kecamatan: "Gondangrejo" },
  { npsn: "70035571", nama: "SMP AL AMAANAH MATESIH", status: "Swasta", kecamatan: "Matesih" }
];

/**
 * Helper untuk mendapatkan objek Spreadsheet
 */
function getSpreadsheet_() {
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (e) {
    // Abaikan jika standalone
  }
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

/**
 * --------------------------------------------------------------------------
 * 1. INISIALISASI & SETUP DATABASE (Multi-Event Engine)
 * --------------------------------------------------------------------------
 */

/**
 * =========================================================================
 * FUNGSI OTORISASI GOOGLE DRIVE (DRIVEAPP)
 * Jika muncul pesan "Anda tidak memiliki izin untuk memanggil DriveApp...":
 * 1. Di toolbar atas Apps Script, pilih fungsi: OTORISASI_GOOGLE_DRIVE
 * 2. Klik tombol "Run" / "Jalankan"
 * 3. Klik "Review permissions" -> Pilih Akun Google -> Advanced -> Go to ... (unsafe) -> Allow.
 * 4. Terapkan (Deploy) Versi Baru (New Version).
 * =========================================================================
 */
function OTORISASI_GOOGLE_DRIVE() {
  const root = DriveApp.getRootFolder();
  Logger.log("✅ Izin Google Drive (DriveApp) aktif! Root Folder: " + root.getName());
  return "Izin Google Drive (DriveApp) Berhasil Diberikan!";
}

/**
 * =========================================================================
 * FUNGSI SETUP / MIGRASI DATABASE MULTI-KEGIATAN
 * PANDUAN PENGGUNAAN MAS BOS:
 * 1. Buka Google Apps Script editor.
 * 2. Di toolbar atas, pilih fungsi "JALANKAN_SETUP_DATABASE_MULTI_KEGIATAN".
 * 3. Klik tombol "Run" / "Jalankan".
 * 4. Buka Log Eksekusi untuk melihat status migrasi database.
 * =========================================================================
 */
function JALANKAN_SETUP_DATABASE_MULTI_KEGIATAN() {
  const ss = getSpreadsheet_();
  Logger.log("=== MEMULAI SETUP DATABASE MULTI-KEGIATAN DISDIKBUD KARANGANYAR ===");
  Logger.log("Spreadsheet: " + ss.getName() + " (" + ss.getUrl() + ")");

  // 1. Setup Sheet Master_Kegiatan
  const headersKegiatan = [
    "ID Kegiatan",
    "Nama Kegiatan",
    "Sub Kegiatan",
    "Status Form",
    "Kuota Per Sekolah",
    "Modul Kaos",
    "Modul Lengan",
    "Modul Gender",
    "Modul Kontak Darurat",
    "Modul Kesehatan",
    "Modul ETicket Presensi",
    "Tanggal Pelaksanaan",
    "Lokasi Kegiatan",
    "Waktu Dibuat",
    "Modul Sertifikat",
    "Status Unduh Sertifikat",
    "Kriteria Unduh Sertifikat",
    "Orientasi Sertifikat",
    "Nomor Sertifikat",
    "Blanko Depan ID",
    "Blanko Belakang ID",
    "Konfigurasi Layout Sertifikat",
    "Modul Biodata",
    "Modul Jalur SMP",
    "Modul Jalur OPD",
    "Modul Mapel",
    "Daftar Mapel",
    "Modul Grup WA",
    "Link Grup WA"
  ];

  let sheetKegiatan = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
  if (!sheetKegiatan) {
    sheetKegiatan = ss.insertSheet(SHEET_MASTER_KEGIATAN);
    sheetKegiatan.appendRow(headersKegiatan);
    Logger.log("✨ Sheet 'Master_Kegiatan' baru saja dibuat!");
  } else {
    Logger.log("ℹ️ Sheet 'Master_Kegiatan' sudah ada, memeriksa kolom...");
    if (sheetKegiatan.getLastRow() === 0) {
      sheetKegiatan.appendRow(headersKegiatan);
    } else {
      sheetKegiatan.getRange(1, 1, 1, headersKegiatan.length).setValues([headersKegiatan]);
    }
  }

  // Format Header Master_Kegiatan
  try {
    sheetKegiatan.getRange(1, 1, 1, headersKegiatan.length)
      .setBackground("#1e3a8a")
      .setFontColor("#ffffff")
      .setFontWeight("bold");
    sheetKegiatan.setFrozenRows(1);
  } catch (eFmt) {}

  // Periksa data kegiatan di Master_Kegiatan (Tidak melakukan auto-seed agar jika kosong tetap kosong)
  const kegiatanData = sheetKegiatan.getDataRange().getValues();
  Logger.log(`ℹ️ Sheet 'Master_Kegiatan' saat ini berisi ${Math.max(0, kegiatanData.length - 1)} kegiatan.`);

  // 2. Setup & Migrasi Sheet Data_Peserta (22 Kolom Komprehensif)
  const headers22 = [
    "Timestamp",
    "ID Registrasi",
    "Nama Kegiatan",
    "Nama Satuan Pendidikan",
    "NPSN",
    "Status Sekolah",
    "Kecamatan",
    "Nama Lengkap & Gelar",
    "Status Kepegawaian",
    "NIP",
    "Golongan",
    "Pangkat",
    "Jabatan / Peran",
    "Jenis Kelamin",
    "Ukuran Kaos",
    "Panjang Lengan",
    "No. WhatsApp",
    "Riwayat Penyakit / Alergi",
    "Nama Kontak Darurat",
    "No. HP Kontak Darurat",
    "Status Kehadiran",
    "Waktu Hadir",
    "Mapel"
  ];

  let sheetPeserta = ss.getSheetByName(SHEET_PESERTA);
  if (!sheetPeserta) {
    sheetPeserta = ss.insertSheet(SHEET_PESERTA);
    sheetPeserta.appendRow(headers22);
    Logger.log("✨ Sheet 'Data_Peserta' baru saja dibuat dengan 22 kolom!");
  } else {
    if (sheetPeserta.getLastRow() === 0) {
      sheetPeserta.appendRow(headers22);
      Logger.log("✨ Header 'Data_Peserta' baru saja ditambahkan!");
    } else {
      const headerCur = sheetPeserta.getRange(1, 1, 1, Math.max(sheetPeserta.getLastColumn(), 1)).getValues()[0];
      const headerNames = headerCur.map(h => String(h).trim().toLowerCase());

      // Pastikan ada kolom "Nama Kegiatan" di kolom C (index 3)
      if (!headerNames.includes("nama kegiatan")) {
        sheetPeserta.insertColumnBefore(3);
        sheetPeserta.getRange(1, 3).setValue("Nama Kegiatan");
        Logger.log("✅ Kolom 'Nama Kegiatan' berhasil disisipkan ke Kolom 3 Data_Peserta!");
      }

      // Pastikan ada kolom "Panjang Lengan"
      if (!headerNames.includes("panjang lengan")) {
        const lastCol = sheetPeserta.getLastColumn();
        sheetPeserta.getRange(1, lastCol + 1).setValue("Panjang Lengan");
        Logger.log("✅ Kolom 'Panjang Lengan' berhasil ditambahkan!");
      }

      // Pastikan ada kolom "Status Kehadiran" & "Waktu Hadir" untuk Presensi
      if (!headerNames.some(h => h.includes("kehadiran"))) {
        const lastCol = sheetPeserta.getLastColumn();
        sheetPeserta.getRange(1, lastCol + 1).setValue("Status Kehadiran");
        sheetPeserta.getRange(1, lastCol + 2).setValue("Waktu Hadir");
        Logger.log("✅ Kolom 'Status Kehadiran' dan 'Waktu Hadir' berhasil ditambahkan!");
      }
    }
  }

  // Format Header Data_Peserta
  try {
    sheetPeserta.getRange(1, 1, 1, Math.max(sheetPeserta.getLastColumn(), 22))
      .setBackground("#0f172a")
      .setFontColor("#ffffff")
      .setFontWeight("bold");
    sheetPeserta.setFrozenRows(1);
  } catch (eFmt) {}

  // 3. Jalankan pemeliharaan tabel lainnya (Config, Login_Panitia, Template_SPJ)
  ensureDatabaseReady_();

  Logger.log("\n=======================================================");
  Logger.log("🎉 DATABASE SPREADSHEET 100% SIAP UNTUK 2 ATAU LEBIH KEGIATAN!");
  Logger.log("=======================================================");
  
  return "Database berhasil disiapkan! Silakan cek sheet Master_Kegiatan dan Data_Peserta di Google Sheets.";
}

function ensureDatabaseReady_() {
  const cache = CacheService.getScriptCache();
  try {
    if (cache.get("db_ready_v4")) {
      return;
    }
  } catch (e) {}

  const ss = getSpreadsheet_();

  // 1. Sheet Config (Penyimpanan Key-Value Dinamis)
  let sheetConfig = ss.getSheetByName(SHEET_CONFIG);
  if (!sheetConfig) {
    sheetConfig = ss.insertSheet(SHEET_CONFIG);
    sheetConfig.appendRow(["Key", "Value", "Keterangan"]);
  }

  // Cek apakah key default sudah terisi di Config
  const existingConfig = sheetConfig.getDataRange().getValues();
  const existingKeys = new Set();
  for (let i = 1; i < existingConfig.length; i++) {
    existingKeys.add(String(existingConfig[i][0]).trim());
  }

  Object.keys(DEFAULT_APP_SETTINGS).forEach(k => {
    if (!existingKeys.has(k)) {
      sheetConfig.appendRow([k, DEFAULT_APP_SETTINGS[k], "Pengaturan " + k]);
    }
  });

  // 2. Sheet Login_Panitia
  let sheetLogin = ss.getSheetByName(SHEET_LOGIN_PANITIA);
  if (!sheetLogin) {
    sheetLogin = ss.insertSheet(SHEET_LOGIN_PANITIA);
    sheetLogin.appendRow(["Username", "PIN / Password", "Nama Panitia", "Role / Peran", "Status", "Terakhir Login"]);
    sheetLogin.appendRow([DEFAULT_ADMIN_USER, "'" + DEFAULT_ADMIN_PIN, "Panitia Kegiatan", "Superadmin", "Aktif", "-"]);
  }

  // 3. Sheet Data_Peserta (22 Kolom Komprehensif)
  const headers22 = [
    "Timestamp",
    "ID Registrasi",
    "Nama Kegiatan",
    "Nama Satuan Pendidikan",
    "NPSN",
    "Status Sekolah",
    "Kecamatan",
    "Nama Lengkap & Gelar",
    "Status Kepegawaian",
    "NIP",
    "Golongan",
    "Pangkat",
    "Jabatan / Peran",
    "Jenis Kelamin",
    "Ukuran Kaos",
    "Panjang Lengan",
    "No. WhatsApp",
    "Riwayat Penyakit / Alergi",
    "Nama Kontak Darurat",
    "No. HP Kontak Darurat",
    "Status Kehadiran",
    "Waktu Hadir",
    "Mapel"
  ];

  let sheetPeserta = ss.getSheetByName(SHEET_PESERTA);
  if (!sheetPeserta) {
    sheetPeserta = ss.insertSheet(SHEET_PESERTA);
    sheetPeserta.appendRow(headers22);
  } else {
    // Migrasi otomatis header Data_Peserta
    if (sheetPeserta.getLastRow() === 0) {
      sheetPeserta.appendRow(headers22);
    } else {
      const headerCur = sheetPeserta.getRange(1, 1, 1, Math.max(sheetPeserta.getLastColumn(), 1)).getValues()[0];
      const headerNames = headerCur.map(h => String(h).trim().toLowerCase());
      if (!headerNames.includes("nama kegiatan")) {
        sheetPeserta.insertColumnBefore(3);
        sheetPeserta.getRange(1, 3).setValue("Nama Kegiatan");
      }
      if (!headerNames.includes("panjang lengan")) {
        sheetPeserta.insertColumnAfter(15);
        sheetPeserta.getRange(1, 16).setValue("Panjang Lengan");
      }
      if (!headerNames.some(h => h.includes("kehadiran"))) {
        const lastCol = sheetPeserta.getLastColumn();
        sheetPeserta.getRange(1, lastCol + 1).setValue("Status Kehadiran");
        sheetPeserta.getRange(1, lastCol + 2).setValue("Waktu Hadir");
      }
      const headerLatest = sheetPeserta.getRange(1, 1, 1, Math.max(sheetPeserta.getLastColumn(), 1)).getValues()[0].map(h => String(h).trim().toLowerCase());
      if (!headerLatest.includes("mapel")) {
        sheetPeserta.getRange(1, sheetPeserta.getLastColumn() + 1).setValue("Mapel");
      }
    }
  }

  // 4. Sheet Master_Template_SPJ (Koleksi Template SPJ & Doc)
  let sheetSpj = ss.getSheetByName(SHEET_TEMPLATE_SPJ);
  if (!sheetSpj) {
    sheetSpj = ss.insertSheet(SHEET_TEMPLATE_SPJ);
    sheetSpj.appendRow([
      "ID Template",
      "Nama Dokumen",
      "Tipe File",
      "File ID Drive",
      "Nama File Asli",
      "Ukuran File",
      "Tanggal Upload",
      "Metadata JSON",
      "Status"
    ]);
  }

  // 5. Sheet Master_Kegiatan (Multi-Event Engine Terintegrasi)
  const headersKegiatan = [
    "ID Kegiatan",
    "Nama Kegiatan",
    "Sub Kegiatan",
    "Status Form",
    "Kuota Per Sekolah",
    "Modul Kaos",
    "Modul Lengan",
    "Modul Gender",
    "Modul Kontak Darurat",
    "Modul Kesehatan",
    "Modul ETicket Presensi",
    "Tanggal Pelaksanaan",
    "Lokasi Kegiatan",
    "Waktu Dibuat",
    "Modul Sertifikat",
    "Status Unduh Sertifikat",
    "Kriteria Unduh Sertifikat",
    "Orientasi Sertifikat",
    "Nomor Sertifikat",
    "Blanko Depan ID",
    "Blanko Belakang ID",
    "Konfigurasi Layout Sertifikat",
    "Modul Biodata",
    "Modul Jalur SMP",
    "Modul Jalur OPD",
    "Modul Mapel",
    "Daftar Mapel",
    "Modul Grup WA",
    "Link Grup WA"
  ];
  let sheetKegiatan = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
  if (!sheetKegiatan) {
    sheetKegiatan = ss.insertSheet(SHEET_MASTER_KEGIATAN);
    sheetKegiatan.appendRow(headersKegiatan);
  } else if (sheetKegiatan.getLastRow() === 0) {
    sheetKegiatan.appendRow(headersKegiatan);
  } else if (sheetKegiatan.getLastColumn() < headersKegiatan.length) {
    sheetKegiatan.getRange(1, 1, 1, headersKegiatan.length).setValues([headersKegiatan]);
  }

  // 6. Sheet Master_SMP
  let sheetMaster = ss.getSheetByName(SHEET_MASTER);
  if (!sheetMaster) {
    sheetMaster = ss.insertSheet(SHEET_MASTER);
    sheetMaster.appendRow(["NPSN", "Nama Satuan Pendidikan", "Status Sekolah", "Kecamatan"]);
    DEFAULT_SMP_KARANGANYAR.forEach(s => {
      sheetMaster.appendRow(["'" + s.npsn, s.nama, s.status, s.kecamatan]);
    });
  } else if (sheetMaster.getLastRow() <= 1) {
    DEFAULT_SMP_KARANGANYAR.forEach(s => {
      sheetMaster.appendRow(["'" + s.npsn, s.nama, s.status, s.kecamatan]);
    });
  }

  try {
    cache.put("db_ready_v4", "true", 21600);
  } catch (e) {}
}

/**
 * --------------------------------------------------------------------------
 * 1.5 REST & JSON API DISPATCHER (HEADLESS ARCHITECTURE)
 * --------------------------------------------------------------------------
 * Google Apps Script bertindak sebagai backend API murni (REST/JSON)
 * untuk frontend modern yang di-host di GitHub Pages.
 */

/**
 * Handle HTTP GET - Melayani endpoint REST API publik & status server
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = params.action || "";

    if (!action) {
      try {
        ensureDatabaseReady_();
      } catch (err) {
        Logger.log("doGet ensureDatabase notice: " + err.toString());
      }

      // Direct browser visit to GAS Web App URL
      const info = {
        success: true,
        status: "online",
        platform: "JeMPROT - Formulir Kegiatan Kedinasan Dinamis (Multi-Event Engine)",
        agency: "Bidang SMP - Dinas Pendidikan dan Kebudayaan Kabupaten Karanganyar",
        frontend_url: "https://dikbudkra.github.io/formgiatsmp/",
        panitia_url: "https://dikbudkra.github.io/formgiatsmp/marshal/",
        timestamp: new Date().toISOString()
      };
      return ContentService.createTextOutput(JSON.stringify(info))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const result = handleApiRequest_(action, params);
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      message: "API Error (doGet): " + err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle HTTP POST - Melayani mutasi, pendaftaran, dan operasi API utama
 */
function doPost(e) {
  try {
    ensureDatabaseReady_();
  } catch (err) {
    Logger.log("doPost ensureDatabase notice: " + err.toString());
  }

  try {
    let payload = {};
    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (errJson) {
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    const action = payload.action || (e && e.parameter && e.parameter.action) || "";
    const result = handleApiRequest_(action, payload);

    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      message: "API Error (doPost): " + err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Router Terpusat untuk Seluruh Aksi API (GET / POST)
 */
function handleApiRequest_(action, payload) {
  payload = payload || {};
  switch (action) {
    case "ping":
      return { success: true, message: "PONG", timestamp: new Date().toISOString() };

    case "init":
    case "getInitialFormData":
      return getInitialFormData(payload.targetEventIdOrName || payload.eventId || payload.eventName);

    case "getAppSettings":
    case "getSettings":
      return { success: true, settings: getAppSettings() };

    case "saveAppSettings":
    case "saveSettings": {
      let rawSettings = payload.newSettings || payload.settings || {};
      if (typeof rawSettings === "string") {
        try {
          rawSettings = JSON.parse(rawSettings);
        } catch (e) {
          Logger.log("Error parsing rawSettings JSON: " + e.toString());
        }
      }
      return saveAppSettings(rawSettings, payload.pin);
    }

    case "verifyAdminPin":
    case "checkPin":
      return verifyAdminPinWithGuard_(payload.pin);

    case "getSchoolList":
      return getSchoolList();

    case "getRegisteredSchoolList":
    case "getRegisteredSchools":
      return getRegisteredSchoolList(payload.namaKegiatan || payload.eventName || "");

    case "getActiveEvents":
    case "getEvents":
      return getActiveEventsForPublic();

    case "getAllEventsForAdmin":
    case "getAdminEvents":
      return getAllEventsForAdmin(payload.pin);

    case "saveEvent": {
      let evData = payload.eventData || payload;
      if (typeof evData === "string") {
        try {
          evData = JSON.parse(evData);
        } catch (e) {
          Logger.log("Error JSON.parse payload.eventData: " + e.toString());
        }
      }
      return saveEvent(evData, payload.pin);
    }

    case "toggleEventStatus":
    case "toggleEvent":
      return toggleEventStatus(payload.eventId, payload.newStatus, payload.pin);

    case "deleteEvent":
      return deleteEvent(payload.eventId, payload.pin);

    case "submitRegistration":
    case "register": {
      let fData = payload.formData || payload;
      if (typeof fData === "string") {
        try {
          fData = JSON.parse(fData);
        } catch (e) {
          Logger.log("Error JSON.parse payload.formData: " + e.toString());
        }
      }
      return submitRegistration(fData);
    }

    case "searchParticipantForBiodata":
    case "searchParticipant":
      return searchParticipantForBiodata(payload.query || payload.q, payload.targetEventIdOrName || payload.eventId);

    case "searchParticipantForCertificate":
      return searchParticipantForCertificate(payload.query || payload.q, payload.eventId || payload.targetEventIdOrName);

    case "getCertificateAssets":
      return getCertificateAssets(payload.eventId || payload.targetEventIdOrName);

    case "saveCertificateSettings": {
      let certData = payload.certConfig || payload;
      if (typeof certData === "string") {
        try { certData = JSON.parse(certData); } catch (e) {}
      }
      return saveCertificateSettings(certData, payload.pin);
    }

    case "uploadCertificateBlanko": {
      let bData = payload.fileData || payload;
      if (typeof bData === "string") {
        try { bData = JSON.parse(bData); } catch (e) {}
      }
      return uploadCertificateBlanko(bData, payload.pin);
    }

    case "removeCertificateBlanko":
      return removeCertificateBlanko(payload.eventId, payload.side, payload.pin);

    case "checkInParticipant":
    case "checkIn":
      return checkInParticipant(payload.regId, payload.pin, payload.eventId);

    case "getAdminDashboardData":
    case "getAdminDashboard":
      return getAdminDashboardData(payload.pin, payload.targetEventIdOrName || payload.eventName || payload.eventId);

    case "deleteParticipant":
      return deleteParticipant(payload.regId, payload.pin);

    case "updateParticipant": {
      let pData = payload.participantData || payload;
      if (typeof pData === "string") {
        try {
          pData = JSON.parse(pData);
        } catch (e) {}
      }
      return updateParticipantData(pData, payload.pin);
    }

    case "archiveAndResetEvent":
      return archiveAndResetEvent(payload.pin);

    case "getSpjTemplateList":
    case "getSpjTemplates":
      return getSpjTemplateList(payload.pin);

    case "uploadSpjTemplate":
      return uploadSpjTemplate(payload.fileData || payload, payload.pin);

    case "deleteSpjTemplate":
      return deleteSpjTemplate(payload.templateId, payload.pin);

    case "getSpjTemplateFile":
      return getSpjTemplateFile(payload.fileId, payload.pin);

    case "getSpjGeneratorData":
      return getSpjGeneratorData(payload.params || payload, payload.pin);

    case "askGemini":
      return askGeminiAboutActiveEvent(
        payload.question || payload.prompt,
        payload.pin,
        payload.targetEventIdOrName || payload.eventId,
        payload.chatHistory,
        payload.speedMode
      );

    case "scanSpjTemplateWithGemini":
    case "scan_spj_template":
      return scanSpjTemplateWithGemini(payload.templateId, payload.docName || payload.namaDokumen, payload.fileType || payload.tipeFile, payload.cellGrid, payload.pin);

    case "testGemini":
      return testGeminiConnection();

    case "sendWaRegistration":
      return sendWaRegistration(payload);

    case "sendWaAdmin":
      return sendWaAdmin(payload);

    case "draftWaMessageWithAi":
      return draftWaMessageWithAi(payload.pin, payload.shortNote, payload.eventName);

    case "enqueueWaBroadcast":
      return enqueueWaBroadcast(payload.pin, payload.items, payload.eventName);

    case "getWaQueueStatus":
      return getWaQueueStatus(payload.pin);

    case "cancelWaQueue":
      return cancelWaQueue(payload.pin);

    case "raditWaInbound":
      return handleRaditWaInbound_(payload);

    case "setupDatabase":
    case "runMigration":
      const resMigration = JALANKAN_SETUP_DATABASE_MULTI_KEGIATAN();
      return { success: true, message: resMigration };

    default:
      return { success: false, message: "Aksi API tidak dikenal: '" + action + "'" };
  }
}

/**
 * --------------------------------------------------------------------------
 * 2. MANAJEMEN PENGATURAN PLATFORM (GET & SAVE SETTINGS)
 * --------------------------------------------------------------------------
 */
function getAppSettings() {
  const settings = { ...DEFAULT_APP_SETTINGS };
  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_CONFIG);
    if (sheet) {
      const data = sheet.getDataRange().getValues();
      // Kunci sensitif yang dilarang bocor ke publik client
      const sensitiveKeys = ["ADMIN_PIN", "GEMINI_API_KEY", "PASSWORD", "SECRET", "API_KEY"];
      for (let i = 1; i < data.length; i++) {
        const k = String(data[i][0]).trim();
        const v = String(data[i][1]).trim();
        // Lewati kunci numerik sampah akibat stringifikasi JSON masa lalu
        if (/^\d+$/.test(k)) continue;
        if (k && !sensitiveKeys.includes(k.toUpperCase())) {
          settings[k] = v;
        }
      }
    }
  } catch (e) {
    Logger.log("Error getAppSettings: " + e.toString());
  }
  return settings;
}

function saveAppSettings(newSettings, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }

  // Jika newSettings dikirim sebagai string JSON (misal via parameter GET), parse ke objek
  if (typeof newSettings === "string") {
    try {
      newSettings = JSON.parse(newSettings);
    } catch (e) {
      Logger.log("saveAppSettings parse error: " + e.toString());
      newSettings = {};
    }
  }

  if (!newSettings || typeof newSettings !== "object") {
    return { success: false, message: "Format pengaturan tidak valid." };
  }

  try {
    const ss = getSpreadsheet_();
    let sheet = ss.getSheetByName(SHEET_CONFIG);
    if (!sheet) {
      ensureDatabaseReady_();
      sheet = ss.getSheetByName(SHEET_CONFIG);
    }

    const data = sheet.getDataRange().getValues();
    const keyRowMap = {};
    for (let i = 1; i < data.length; i++) {
      const k = String(data[i][0]).trim();
      keyRowMap[k] = i + 1; // 1-based row index
    }

    // Bersihkan baris sampah berindeks angka numerik (misal "0", "1", "2") jika ada
    for (let r = data.length - 1; r >= 1; r--) {
      const k = String(data[r][0]).trim();
      if (/^\d+$/.test(k)) {
        sheet.deleteRow(r + 1);
        delete keyRowMap[k];
      }
    }

    Object.keys(newSettings).forEach(k => {
      if (/^\d+$/.test(k)) return; // Jangan izinkan indeks angka masuk
      const val = String(newSettings[k]).trim();
      if (keyRowMap[k]) {
        sheet.getRange(keyRowMap[k], 2).setValue(val);
      } else {
        sheet.appendRow([k, val, "Pengaturan " + k]);
        keyRowMap[k] = sheet.getLastRow();
      }
    });

    return {
      success: true,
      message: "Pengaturan kegiatan berhasil disimpan!",
      settings: getAppSettings()
    };
  } catch (err) {
    Logger.log("Error saveAppSettings: " + err.toString());
    return { success: false, message: "Gagal menyimpan pengaturan: " + err.message };
  }
}

/**
 * Verifikasi PIN Panitia Baku (Raw Internal Check)
 */
function verifyAdminPinRaw_(pin) {
  if (!pin) return false;
  const inputPin = String(pin).trim();
  if (inputPin === "L@wu1234%" || inputPin === DEFAULT_ADMIN_PIN) return true;

  try {
    const ss = getSpreadsheet_();
    const sheetLogin = ss.getSheetByName(SHEET_LOGIN_PANITIA);
    if (sheetLogin) {
      const data = sheetLogin.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        const storedPin = String(data[i][1]).replace(/^'/, "").trim();
        const status = String(data[i][4] || "").trim().toLowerCase();
        if (storedPin === inputPin && status !== "nonaktif" && status !== "inactive") {
          try {
            // Catat waktu login terakhir panitia
            sheetLogin.getRange(i + 1, 6).setValue(Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm:ss"));
          } catch (e) {}
          return true;
        }
      }
    }

    const sheetConfig = ss.getSheetByName(SHEET_CONFIG);
    if (sheetConfig) {
      const configData = sheetConfig.getDataRange().getValues();
      for (let j = 1; j < configData.length; j++) {
        if (String(configData[j][0]).trim().toUpperCase() === "ADMIN_PIN") {
          const cfgPin = String(configData[j][1]).replace(/^'/, "").trim();
          if (cfgPin === inputPin) return true;
        }
      }
    }
  } catch (e) {
    Logger.log("Error verifyAdminPinRaw_: " + e.toString());
  }

  return false;
}

/**
 * Verifikasi PIN Panitia dengan Proteksi Anti Brute-Force (Lockout 15 Menit jika 5x Salah)
 */
function verifyAdminPinWithGuard_(pin) {
  if (!pin) {
    return { success: false, valid: false, message: "PIN Panitia wajib diisi." };
  }

  let cache = null;
  try {
    cache = CacheService.getScriptCache();
  } catch (eCache) {
    cache = null;
  }

  const lockKey = "PIN_LOCKOUT_PANITIA";
  const failKey = "PIN_FAILED_ATTEMPTS";

  // Periksa apakah sedang dalam masa penguncian (lockout)
  if (cache) {
    const isLocked = cache.get(lockKey);
    if (isLocked) {
      return {
        success: false,
        valid: false,
        locked: true,
        message: "Akses PIN dikunci sementara karena 5x percobaan salah berturut-turut. Silakan coba kembali setelah 15 menit demi keamanan data."
      };
    }
  }

  const isValid = verifyAdminPinRaw_(pin);
  if (isValid) {
    if (cache) {
      try { cache.remove(failKey); } catch (e) {}
    }
    return {
      success: true,
      valid: true,
      message: "Verifikasi PIN Panitia berhasil."
    };
  } else {
    let currentFails = 1;
    if (cache) {
      try {
        const storedFails = cache.get(failKey);
        if (storedFails) {
          currentFails = parseInt(storedFails, 10) + 1;
        }
      } catch (eF) {
        currentFails = 1;
      }

      if (currentFails >= 5) {
        try {
          cache.put(lockKey, "LOCKED", 900); // Kunci 15 menit (900 detik)
          cache.remove(failKey);
        } catch (eL) {}
        return {
          success: false,
          valid: false,
          locked: true,
          message: "PIN salah 5 kali! Akses portal panitia terkunci selama 15 menit demi keamanan data."
        };
      } else {
        try {
          cache.put(failKey, String(currentFails), 600); // Ingat percobaan selama 10 menit
        } catch (eS) {}
        const sisa = 5 - currentFails;
        return {
          success: false,
          valid: false,
          locked: false,
          remainingAttempts: sisa,
          message: `PIN salah! Sisa percobaan: ${sisa} kali sebelum akses dikunci.`
        };
      }
    }

    return {
      success: false,
      valid: false,
      locked: false,
      message: "PIN Panitia tidak sesuai."
    };
  }
}

/**
 * Wrapper Verifikasi PIN untuk Operasi Internal (Mengecek juga status lockout)
 */
function verifyAdminPin(pin) {
  try {
    const cache = CacheService.getScriptCache();
    if (cache && cache.get("PIN_LOCKOUT_PANITIA")) return false;
  } catch (e) {}
  return verifyAdminPinRaw_(pin);
}

/**
 * Sanitasi Input Anti Formula / CSV Injection (CWE-1236)
 * Mencegah eksekusi rumus berbahaya (=, +, -, @, \t, \r) saat data diekspor ke Spreadsheet / Excel.
 */
function sanitizeSpreadsheetInput_(val) {
  if (val === null || val === undefined) return "-";
  let str = String(val).trim();
  if (!str) return "-";
  const firstChar = str.charAt(0);
  if (firstChar === "=" || firstChar === "+" || firstChar === "-" || firstChar === "@" || firstChar === "\t" || firstChar === "\r") {
    return "'" + str;
  }
  return str;
}

/**
 * --------------------------------------------------------------------------
 * 3. MASTER SEKOLAH & PENGECEKAN KUOTA KEGIATAN AKTIF
 * --------------------------------------------------------------------------
 */
function getSchoolList() {
  try {
    const ss = getSpreadsheet_();
    let sheet = ss.getSheetByName(SHEET_MASTER);
    if (!sheet) {
      ensureDatabaseReady_();
      sheet = ss.getSheetByName(SHEET_MASTER);
    }

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) {
      return [...DEFAULT_SMP_KARANGANYAR];
    }

    const headerRow = data[0].map(h => String(h).trim().toLowerCase());
    let idxNpsn = headerRow.findIndex(h => h.includes("npsn"));
    let idxNama = headerRow.findIndex(h => h.includes("nama") || h.includes("satuan") || h.includes("sekolah"));
    let idxStatus = headerRow.findIndex(h => h.includes("status") || h.includes("bentuk"));
    let idxKec = headerRow.findIndex(h => h.includes("kecamatan") || h.includes("wilayah"));

    if (idxNpsn === -1) idxNpsn = 0;
    if (idxNama === -1) idxNama = 1;
    if (idxStatus === -1) idxStatus = 2;
    if (idxKec === -1) idxKec = 3;

    const schools = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const nama = String(row[idxNama] || "").trim();
      const npsn = String(row[idxNpsn] || "").replace(/^'/, "").trim();
      const status = String(row[idxStatus] || "-").trim();
      const kecamatan = String(row[idxKec] || "-").trim();

      if (nama && nama !== "-" && !nama.toLowerCase().includes("nama satuan")) {
        schools.push({
          npsn: npsn || "-",
          nama: nama,
          status: status || "-",
          kecamatan: kecamatan || "-"
        });
      }
    }

    if (schools.length === 0) return [...DEFAULT_SMP_KARANGANYAR];
    schools.sort((a, b) => a.nama.localeCompare(b.nama));
    return schools;
  } catch (error) {
    Logger.log("Error getSchoolList: " + error.toString());
    return [...DEFAULT_SMP_KARANGANYAR];
  }
}

/**
 * Mengambil daftar sekolah yang sudah mendaftar KHUSUS untuk kegiatan tertentu
 */
function getRegisteredSchoolList(namaKegiatan) {
  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_PESERTA);
    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return [];

    // Deteksi letak kolom secara dinamis
    const headerRow = data[0].map(h => String(h).trim().toLowerCase());
    const idxKegiatan = headerRow.findIndex(h => h.includes("kegiatan"));
    let idxSekolah = headerRow.findIndex(h => h.includes("satuan") || h.includes("sekolah"));
    let idxNpsn = headerRow.findIndex(h => h.includes("npsn"));
    let idxNamaPeserta = headerRow.findIndex(h => h.includes("nama lengkap") || h.includes("peserta"));
    const idxMapel = headerRow.findIndex(h => h === "mapel");
    const idxJabatan = headerRow.findIndex(h => h.includes("jabatan"));

    if (idxSekolah === -1) idxSekolah = idxKegiatan !== -1 ? 3 : 2;
    if (idxNpsn === -1) idxNpsn = idxKegiatan !== -1 ? 4 : 3;
    if (idxNamaPeserta === -1) idxNamaPeserta = idxKegiatan !== -1 ? 7 : 6;

    const targetKegiatan = String(namaKegiatan || "").trim().toLowerCase();
    const schoolMap = {};

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowKegiatan = idxKegiatan !== -1 ? String(row[idxKegiatan] || "").trim().toLowerCase() : "";

      // Jika ada filter nama kegiatan, sesuaikan
      if (targetKegiatan && rowKegiatan && rowKegiatan !== targetKegiatan) {
        continue;
      }

      const namaSekolah = String(row[idxSekolah] || "").trim();
      const npsn = String(row[idxNpsn] || "").replace(/^'/, "").trim();
      const namaPeserta = String(row[idxNamaPeserta] || "").trim();
      let mapelVal = idxMapel !== -1 ? String(row[idxMapel] || "").trim() : "";
      if ((!mapelVal || mapelVal === "-") && idxJabatan !== -1) {
        const jabStr = String(row[idxJabatan] || "").trim();
        if (jabStr.toLowerCase().startsWith("guru ")) {
          mapelVal = jabStr.slice(5).trim();
        }
      }

      if (namaSekolah || npsn) {
        const key = npsn && npsn !== "-" ? npsn : namaSekolah.toLowerCase();
        if (!schoolMap[key]) {
          schoolMap[key] = {
            nama: namaSekolah.toLowerCase(),
            origNama: namaSekolah,
            npsn: npsn,
            count: 0,
            participants: [],
            mapelCounts: {}
          };
        }
        schoolMap[key].count++;
        if (namaPeserta) schoolMap[key].participants.push(namaPeserta);
        if (mapelVal && mapelVal !== "-") {
          const mKey = mapelVal.toLowerCase();
          schoolMap[key].mapelCounts[mKey] = (schoolMap[key].mapelCounts[mKey] || 0) + 1;
        }
      }
    }

    return Object.values(schoolMap);
  } catch (e) {
    Logger.log("Error getRegisteredSchoolList: " + e.toString());
    return [];
  }
}

/**
 * --------------------------------------------------------------------------
 * 3.1 ENGINE MULTI-KEGIATAN (MULTI-EVENT MANAGEMENT)
 * --------------------------------------------------------------------------
 */

// Default tata letak teks sertifikat (Persentase Kanvas & Ukuran Font)
function getDefaultCertificateLayout_() {
  return {
    nomor: {
      xPct: 50,
      yPct: 33,
      fontSize: 18,
      fontFamily: "Times New Roman",
      fontWeight: "bold",
      color: "#000000"
    },
    nama: {
      xPct: 50,
      yPct: 48,
      fontSize: 40,
      fontFamily: "Times New Roman",
      fontWeight: "bold",
      color: "#000000"
    },
    unit: {
      xPct: 50,
      yPct: 59,
      fontSize: 22,
      fontFamily: "Arial",
      fontWeight: "bold",
      color: "#000000"
    },
    mapel: {
      show: false,
      xPct: 50,
      yPct: 53.5,
      fontSize: 20,
      fontFamily: "Arial",
      fontWeight: "bold",
      color: "#000000"
    }
  };
}

function parseCertLayoutJson_(rawStr) {
  const def = getDefaultCertificateLayout_();
  if (!rawStr) return def;
  try {
    const parsed = typeof rawStr === "object" ? rawStr : JSON.parse(String(rawStr));
    return {
      nomor: { ...def.nomor, ...(parsed.nomor || {}) },
      nama: { ...def.nama, ...(parsed.nama || {}) },
      unit: { ...def.unit, ...(parsed.unit || {}) },
      mapel: { ...def.mapel, ...(parsed.mapel || {}) }
    };
  } catch (e) {
    return def;
  }
}

function normalizeWaGroupLink_(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (/^(chat\.whatsapp\.com|wa\.me)\//i.test(s)) return "https://" + s;
  return s;
}

function parseDaftarMapel_(raw) {
  if (!raw) return [];
  try {
    const arr = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(arr)) return [];
    return arr
      .map(item => {
        if (typeof item === "string") {
          const n = item.trim();
          return n ? { nama: n, kuota: 1 } : null;
        }
        if (item && item.nama) {
          const n = String(item.nama).trim();
          const k = parseInt(item.kuota, 10);
          return n ? { nama: n, kuota: isNaN(k) || k < 0 ? 1 : k } : null;
        }
        return null;
      })
      .filter(Boolean);
  } catch (e) {
    return [];
  }
}

// Helper internal mengambil seluruh daftar kegiatan dari Master_Kegiatan
function getAllEventsForAdminInternal_() {
  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return [];

    const events = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const id = String(row[0] || "").trim();
      if (id) {
        events.push({
          idKegiatan: id,
          namaKegiatan: String(row[1] || "").trim(),
          subKegiatan: String(row[2] || "").trim(),
          statusForm: String(row[3] || "BUKA").trim().toUpperCase(),
          kuotaPerSekolah: String(row[4] || "1").trim(),
          modulKaos: String(row[5] || "ON").trim().toUpperCase(),
          modulLengan: String(row[6] || "ON").trim().toUpperCase(),
          modulGender: String(row[7] || "ON").trim().toUpperCase(),
          modulKontakDarurat: String(row[8] || "ON").trim().toUpperCase(),
          modulKesehatan: String(row[9] || "ON").trim().toUpperCase(),
          modulEticketPresensi: String(row[10] || "ON").trim().toUpperCase(),
          tanggalPelaksanaan: formatTanggalPelaksanaan_(row[11]),
          lokasiKegiatan: String(row[12] || "-").trim(),
          waktuDibuat: row[13] ? Utilities.formatDate(new Date(row[13]), Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm") : "-",
          modulSertifikat: String(row[14] || "OFF").trim().toUpperCase(),
          statusUnduhSertifikat: String(row[15] || "KUNCI").trim().toUpperCase(),
          kriteriaUnduhSertifikat: String(row[16] || "HADIR").trim().toUpperCase(),
          orientasiSertifikat: String(row[17] || "LANDSCAPE").trim().toUpperCase(),
          nomorSertifikat: String(row[18] || "").trim(),
          blankoDepanId: String(row[19] || "").trim(),
          blankoBelakangId: String(row[20] || "").trim(),
          layoutSertifikat: parseCertLayoutJson_(row[21]),
          modulBiodata: String(row[22] || "ON").trim().toUpperCase(),
          modulJalurSmp: String(row[23] || "ON").trim().toUpperCase(),
          modulJalurOpd: String(row[24] || "ON").trim().toUpperCase(),
          modulMapel: String(row[25] || "OFF").trim().toUpperCase(),
          daftarMapel: parseDaftarMapel_(row[26]),
          modulWaGroup: String(row[27] || "OFF").trim().toUpperCase(),
          linkWaGroup: normalizeWaGroupLink_(row[28])
        });
      }
    }
    return events;
  } catch (err) {
    Logger.log("Error getAllEventsForAdminInternal_: " + err.toString());
    return [];
  }
}

/**
 * Mengambil daftar seluruh kegiatan untuk Portal Panitia
 */
function getAllEventsForAdmin(pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  try {
    ensureDatabaseReady_();
    const events = getAllEventsForAdminInternal_();
    return { success: true, events: events };
  } catch (err) {
    Logger.log("Error getAllEventsForAdmin: " + err.toString());
    return { success: false, message: err.message };
  }
}

/**
 * Menyimpan kegiatan baru atau memperbarui kegiatan lama dari Dashboard Web
 */
function saveEvent(eventData, pin) {
  if (typeof eventData === "string") {
    try {
      eventData = JSON.parse(eventData);
    } catch (e) {
      Logger.log("Error JSON.parse in saveEvent: " + e.toString());
    }
  }
  eventData = eventData || {};

  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  const nama = String(eventData.namaKegiatan || "").trim();
  if (!nama) {
    return { success: false, message: "Nama Kegiatan wajib diisi!" };
  }

  try {
    ensureDatabaseReady_();
    const ss = getSpreadsheet_();
    let sheet = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
    if (!sheet) {
      ensureDatabaseReady_();
      sheet = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
    }

    const data = sheet.getDataRange().getValues();
    const eventId = String(eventData.idKegiatan || "").trim();
    let targetRow = -1;

    if (eventId) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).trim() === eventId) {
          targetRow = i + 1;
          break;
        }
      }
    }

    const now = new Date();
    const timestampStr = Utilities.formatDate(now, Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm:ss");
    const finalId = targetRow !== -1 ? eventId : ("EVT-" + Utilities.formatDate(now, Session.getScriptTimeZone() || "GMT+7", "yyMMdd") + "-" + Math.floor(100 + Math.random() * 900));

    const finalModulKaos = String(eventData.modulKaos || "ON").trim().toUpperCase();
    const finalModulLengan = (finalModulKaos === "OFF") ? "OFF" : String(eventData.modulLengan || "ON").trim().toUpperCase();

    // Pertahankan pengaturan sertifikat yang sudah ada jika mengedit kegiatan
    const existingRow = targetRow !== -1 ? data[targetRow - 1] : [];
    const oldNama = targetRow !== -1 ? String(existingRow[1] || "").trim() : "";
    const finalModulSertifikat = eventData.modulSertifikat !== undefined
      ? String(eventData.modulSertifikat).trim().toUpperCase()
      : String(existingRow[14] || "OFF").trim().toUpperCase();
    const finalStatusUnduh = eventData.statusUnduhSertifikat !== undefined
      ? String(eventData.statusUnduhSertifikat).trim().toUpperCase()
      : String(existingRow[15] || "KUNCI").trim().toUpperCase();
    const finalKriteriaUnduh = eventData.kriteriaUnduhSertifikat !== undefined
      ? String(eventData.kriteriaUnduhSertifikat).trim().toUpperCase()
      : String(existingRow[16] || "HADIR").trim().toUpperCase();
    const finalOrientasi = eventData.orientasiSertifikat !== undefined
      ? String(eventData.orientasiSertifikat).trim().toUpperCase()
      : String(existingRow[17] || "LANDSCAPE").trim().toUpperCase();
    const finalNomorSertifikat = eventData.nomorSertifikat !== undefined
      ? String(eventData.nomorSertifikat).trim()
      : String(existingRow[18] || "").trim();
    const finalBlankoDepanId = eventData.blankoDepanId !== undefined
      ? String(eventData.blankoDepanId).trim()
      : String(existingRow[19] || "").trim();
    const finalBlankoBelakangId = eventData.blankoBelakangId !== undefined
      ? String(eventData.blankoBelakangId).trim()
      : String(existingRow[20] || "").trim();
    const finalLayoutJson = eventData.layoutSertifikat !== undefined
      ? (typeof eventData.layoutSertifikat === "string" ? eventData.layoutSertifikat : JSON.stringify(eventData.layoutSertifikat))
      : (existingRow[21] ? String(existingRow[21]) : JSON.stringify(getDefaultCertificateLayout_()));
    const finalModulBiodata = eventData.modulBiodata !== undefined
      ? (String(eventData.modulBiodata).trim().toUpperCase() === "OFF" ? "OFF" : "ON")
      : String(existingRow[22] || "ON").trim().toUpperCase();
    const finalModulJalurSmp = eventData.modulJalurSmp !== undefined
      ? (String(eventData.modulJalurSmp).trim().toUpperCase() === "OFF" ? "OFF" : "ON")
      : String(existingRow[23] || "ON").trim().toUpperCase();
    const finalModulJalurOpd = eventData.modulJalurOpd !== undefined
      ? (String(eventData.modulJalurOpd).trim().toUpperCase() === "OFF" ? "OFF" : "ON")
      : String(existingRow[24] || (targetRow === -1 ? "OFF" : "ON")).trim().toUpperCase();
    const finalModulMapel = eventData.modulMapel !== undefined
      ? (String(eventData.modulMapel).trim().toUpperCase() === "ON" ? "ON" : "OFF")
      : String(existingRow[25] || "OFF").trim().toUpperCase();
    const finalDaftarMapelArr = eventData.daftarMapel !== undefined
      ? parseDaftarMapel_(eventData.daftarMapel)
      : parseDaftarMapel_(existingRow[26]);
    const finalDaftarMapelJson = JSON.stringify(finalDaftarMapelArr);
    const finalModulWaGroup = eventData.modulWaGroup !== undefined
      ? (String(eventData.modulWaGroup).trim().toUpperCase() === "ON" ? "ON" : "OFF")
      : String(existingRow[27] || "OFF").trim().toUpperCase();
    const finalLinkWaGroup = eventData.linkWaGroup !== undefined
      ? normalizeWaGroupLink_(eventData.linkWaGroup)
      : normalizeWaGroupLink_(existingRow[28]);

    const finalStatusForm = String(eventData.statusForm || "BUKA").trim().toUpperCase();

    const rowData = [
      finalId,
      nama,
      String(eventData.subKegiatan || "Bidang SMP - Dinas Pendidikan dan Kebudayaan Kabupaten Karanganyar").trim(),
      finalStatusForm,
      String(eventData.kuotaPerSekolah || "1").trim(),
      finalModulKaos,
      finalModulLengan,
      String(eventData.modulGender || "ON").trim().toUpperCase(),
      String(eventData.modulKontakDarurat || "ON").trim().toUpperCase(),
      String(eventData.modulKesehatan || "ON").trim().toUpperCase(),
      String(eventData.modulEticketPresensi || "ON").trim().toUpperCase(),
      String(eventData.tanggalPelaksanaan || "-").trim(),
      String(eventData.lokasiKegiatan || "Kabupaten Karanganyar").trim(),
      timestampStr,
      finalModulSertifikat,
      finalStatusUnduh,
      finalKriteriaUnduh,
      finalOrientasi,
      finalNomorSertifikat,
      finalBlankoDepanId,
      finalBlankoBelakangId,
      finalLayoutJson,
      finalModulBiodata,
      finalModulJalurSmp,
      finalModulJalurOpd,
      finalModulMapel,
      finalDaftarMapelJson,
      finalModulWaGroup,
      finalLinkWaGroup
    ];

    if (targetRow !== -1) {
      sheet.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);
      // Jika nama kegiatan berubah, sinkronkan kolom Nama Kegiatan di Data_Peserta agar pendaftar lama tetap terbaca
      if (oldNama && oldNama !== nama) {
        try {
          const sheetPeserta = ss.getSheetByName(SHEET_PESERTA);
          if (sheetPeserta && sheetPeserta.getLastRow() > 1) {
            const pLastRow = sheetPeserta.getLastRow();
            const pHeaders = sheetPeserta.getRange(1, 1, 1, sheetPeserta.getLastColumn()).getValues()[0].map(h => String(h).trim().toLowerCase());
            const idxKeg = pHeaders.indexOf("nama kegiatan");
            if (idxKeg !== -1) {
              const kegColRange = sheetPeserta.getRange(2, idxKeg + 1, pLastRow - 1, 1);
              const kegVals = kegColRange.getValues();
              let hasChanged = false;
              const oldLower = oldNama.toLowerCase();
              for (let r = 0; r < kegVals.length; r++) {
                if (String(kegVals[r][0] || "").trim().toLowerCase() === oldLower) {
                  kegVals[r][0] = nama;
                  hasChanged = true;
                }
              }
              if (hasChanged) {
                kegColRange.setValues(kegVals);
              }
            }
          }
        } catch (eSync) {
          Logger.log("Sync nama kegiatan Data_Peserta notice: " + eSync.toString());
        }
      }
    } else {
      sheet.appendRow(rowData);
    }

    // Sinkronkan Config sheet jika kegiatan berstatus BUKA agar tidak tertahan di status TUTUP lama
    if (finalStatusForm === "BUKA") {
      try {
        const sheetConfig = ss.getSheetByName(SHEET_CONFIG);
        if (sheetConfig) {
          const cfgData = sheetConfig.getDataRange().getValues();
          for (let i = 1; i < cfgData.length; i++) {
            const k = String(cfgData[i][0]).trim();
            if (k === "NAMA_KEGIATAN") sheetConfig.getRange(i + 1, 2).setValue(nama);
            else if (k === "STATUS_FORM") sheetConfig.getRange(i + 1, 2).setValue("BUKA");
          }
        }
      } catch (eCfg) {}
    }

    return {
      success: true,
      message: targetRow !== -1 ? "Kegiatan berhasil diperbarui!" : "Kegiatan baru berhasil ditambahkan!",
      idKegiatan: finalId
    };
  } catch (err) {
    Logger.log("Error saveEvent: " + err.toString());
    return { success: false, message: "Gagal menyimpan kegiatan: " + err.message };
  }
}

/**
 * Toggle Status BUKA / TUTUP Kegiatan
 */
function toggleEventStatus(eventId, newStatus, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
    if (!sheet) return { success: false, message: "Sheet Master_Kegiatan tidak ditemukan." };

    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(eventId).trim()) {
        const statusVal = String(newStatus).trim().toUpperCase() === "BUKA" ? "BUKA" : "TUTUP";
        sheet.getRange(i + 1, 4).setValue(statusVal);
        return { success: true, message: `Status kegiatan berhasil diubah menjadi ${statusVal}.`, newStatus: statusVal };
      }
    }
    return { success: false, message: "ID Kegiatan tidak ditemukan." };
  } catch (err) {
    Logger.log("Error toggleEventStatus: " + err.toString());
    return { success: false, message: err.message };
  }
}

/**
 * Hapus / Arsipkan Kegiatan dari Daftar
 * Jika terdapat data peserta pada kegiatan ini di Data_Peserta, otomatis arsipkan
 * ke sheet baru bernama 'ARSIP_[NamaKegiatan]' dan hapus data peserta tersebut dari Data_Peserta
 * agar database tetap bersih dan data lama tidak hilang.
 */
function deleteEvent(eventId, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (e) {
    return { success: false, message: "Server sedang sibuk, silakan coba beberapa saat lagi." };
  }

  try {
    const ss = getSpreadsheet_();
    const sheetKegiatan = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
    if (!sheetKegiatan) {
      lock.releaseLock();
      return { success: false, message: "Sheet Master_Kegiatan tidak ditemukan." };
    }

    const dataKegiatan = sheetKegiatan.getDataRange().getValues();
    let eventRowIndex = -1;
    let targetEventName = "";

    for (let i = 1; i < dataKegiatan.length; i++) {
      if (String(dataKegiatan[i][0]).trim() === String(eventId).trim()) {
        eventRowIndex = i + 1; // 1-based index
        targetEventName = String(dataKegiatan[i][1] || "").trim();
        break;
      }
    }

    if (eventRowIndex === -1) {
      lock.releaseLock();
      return { success: false, message: "ID Kegiatan tidak ditemukan." };
    }

    // 1. Cek Peserta Terdaftar di Sheet Data_Peserta
    const sheetPeserta = ss.getSheetByName(SHEET_PESERTA);
    let totalArchived = 0;
    let finalArchiveName = "";

    if (sheetPeserta && sheetPeserta.getLastRow() > 1) {
      const pesertaData = sheetPeserta.getDataRange().getValues();
      const headers = pesertaData[0];
      const lastCol = sheetPeserta.getLastColumn();

      // Cari kolom "Nama Kegiatan" (biasanya kolom 3 / index 2)
      let colKegiatanIdx = 2;
      for (let c = 0; c < headers.length; c++) {
        if (String(headers[c]).toLowerCase().includes("kegiatan")) {
          colKegiatanIdx = c;
          break;
        }
      }

      // Kumpulkan baris peserta yang sesuai dengan kegiatan ini
      const matchingRowIndices = []; // 1-based row numbers
      const archivedRows = [];

      for (let r = 1; r < pesertaData.length; r++) {
        const rowVal = pesertaData[r];
        const rowKegiatan = String(rowVal[colKegiatanIdx] || "").trim();
        if (rowKegiatan.toLowerCase() === targetEventName.toLowerCase() ||
            rowKegiatan.toLowerCase() === String(eventId).toLowerCase()) {
          matchingRowIndices.push(r + 1);
          archivedRows.push(rowVal);
        }
      }

      // Jika ada data peserta yang perlu diarsipkan
      if (archivedRows.length > 0) {
        totalArchived = archivedRows.length;
        const cleanName = (targetEventName || "Kegiatan")
          .replace(/[:\\/?*\[\]]/g, "_")
          .trim()
          .substring(0, 70);

        const baseArchiveName = "ARSIP_" + cleanName;
        finalArchiveName = baseArchiveName;
        let v = 1;
        while (ss.getSheetByName(finalArchiveName)) {
          v++;
          finalArchiveName = baseArchiveName.substring(0, 85 - String(v).length) + "_v" + v;
        }

        const newSheet = ss.insertSheet(finalArchiveName);
        newSheet.appendRow(headers);
        newSheet.getRange(1, 1, 1, lastCol)
          .setFontWeight("bold")
          .setBackground("#ea580c")
          .setFontColor("#ffffff");
        newSheet.setFrozenRows(1);

        // Masukkan seluruh baris data peserta
        const chunkSize = 500;
        for (let i = 0; i < archivedRows.length; i += chunkSize) {
          const chunk = archivedRows.slice(i, i + chunkSize);
          newSheet.getRange(newSheet.getLastRow() + 1, 1, chunk.length, chunk[0].length).setValues(chunk);
        }

        try {
          newSheet.autoResizeColumns(1, Math.min(lastCol, 22));
        } catch (eResize) {}

        // Hapus baris peserta dari Data_Peserta dari bawah ke atas agar indeks tidak geser
        matchingRowIndices.reverse().forEach(rowIndex => {
          sheetPeserta.deleteRow(rowIndex);
        });
      }
    }

    // 2. Hapus baris kegiatan dari Master_Kegiatan
    sheetKegiatan.deleteRow(eventRowIndex);

    // 3. Reset sheet Config jika kegiatan yang dihapus merupakan kegiatan yang sedang aktif di Config
    // atau jika seluruh kegiatan di Master_Kegiatan telah habis (0 kegiatan aktif)
    const sheetConfig = ss.getSheetByName(SHEET_CONFIG);
    if (sheetConfig) {
      const cfgData = sheetConfig.getDataRange().getValues();
      const remainingEvents = Math.max(0, sheetKegiatan.getLastRow() - 1);
      for (let i = 1; i < cfgData.length; i++) {
        const k = String(cfgData[i][0]).trim();
        if (k === "NAMA_KEGIATAN" && (remainingEvents <= 0 || String(cfgData[i][1]).trim().toLowerCase() === targetEventName.toLowerCase())) {
          sheetConfig.getRange(i + 1, 2).setValue("KEGIATAN BIDANG SMP");
        } else if (k === "STATUS_FORM" && (remainingEvents <= 0 || String(cfgData[i][1]).trim().toLowerCase() === targetEventName.toLowerCase())) {
          sheetConfig.getRange(i + 1, 2).setValue("TUTUP");
        } else if (remainingEvents <= 0 && (k === "TANGGAL_PELAKSANAAN" || k === "LOKASI_KEGIATAN")) {
          sheetConfig.getRange(i + 1, 2).setValue("-");
        }
      }
    }

    lock.releaseLock();

    let msg = `Kegiatan "${targetEventName}" berhasil dihapus dari daftar aktif.`;
    if (totalArchived > 0) {
      msg = `Kegiatan "${targetEventName}" berhasil diarsipkan ke sheet "${finalArchiveName}" (${totalArchived} peserta) dan dihapus dari daftar aktif. Data peserta aman tersimpan!`;
    }

    return {
      success: true,
      archiveSheetName: finalArchiveName,
      totalArchived: totalArchived,
      message: msg
    };
  } catch (err) {
    try { lock.releaseLock(); } catch (e) {}
    Logger.log("Error deleteEvent: " + err.toString());
    return { success: false, message: err.message };
  }
}

/**
 * Mengambil daftar kegiatan yang berstatus 'BUKA' untuk ditampilkan di halaman publik
 * serta daftar kegiatan yang mengaktifkan Modul Sertifikat (ON)
 */
function getActiveEventsForPublic() {
  try {
    ensureDatabaseReady_();
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
    if (!sheet || sheet.getLastRow() <= 1) {
      return {
        success: true,
        events: [],
        certificateEvents: []
      };
    }

    const data = sheet.getDataRange().getValues();
    const activeEvents = [];
    const certificateEvents = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const id = String(row[0] || "").trim();
      if (!id) continue;

      const status = String(row[3] || "").trim().toUpperCase();
      const modulCert = String(row[14] || "OFF").trim().toUpperCase();
      const evObj = {
        idKegiatan: id,
        namaKegiatan: String(row[1] || "").trim(),
        subKegiatan: String(row[2] || "").trim(),
        statusForm: status || "TUTUP",
        kuotaPerSekolah: String(row[4] || "1").trim(),
        modulKaos: String(row[5] || "ON").trim().toUpperCase(),
        modulLengan: String(row[6] || "ON").trim().toUpperCase(),
        modulGender: String(row[7] || "ON").trim().toUpperCase(),
        modulKontakDarurat: String(row[8] || "ON").trim().toUpperCase(),
        modulKesehatan: String(row[9] || "ON").trim().toUpperCase(),
        modulEticketPresensi: String(row[10] || "ON").trim().toUpperCase(),
        tanggalPelaksanaan: formatTanggalPelaksanaan_(row[11]),
        lokasiKegiatan: String(row[12] || "-").trim(),
        modulSertifikat: modulCert,
        statusUnduhSertifikat: String(row[15] || "KUNCI").trim().toUpperCase(),
        kriteriaUnduhSertifikat: String(row[16] || "HADIR").trim().toUpperCase(),
        orientasiSertifikat: String(row[17] || "LANDSCAPE").trim().toUpperCase(),
        nomorSertifikat: String(row[18] || "").trim(),
        hasBlankoDepan: Boolean(String(row[19] || "").trim()),
        hasBlankoBelakang: Boolean(String(row[20] || "").trim()),
        layoutSertifikat: parseCertLayoutJson_(row[21]),
        modulBiodata: String(row[22] || "ON").trim().toUpperCase(),
        modulJalurSmp: String(row[23] || "ON").trim().toUpperCase(),
        modulJalurOpd: String(row[24] || "ON").trim().toUpperCase(),
        modulMapel: String(row[25] || "OFF").trim().toUpperCase(),
        daftarMapel: parseDaftarMapel_(row[26]),
        modulWaGroup: String(row[27] || "OFF").trim().toUpperCase(),
        linkWaGroup: normalizeWaGroupLink_(row[28])
      };

      if (status === "BUKA") {
        activeEvents.push(evObj);
      }
      if (modulCert === "ON") {
        certificateEvents.push(evObj);
      }
    }

    return {
      success: true,
      events: activeEvents,
      certificateEvents: certificateEvents
    };
  } catch (err) {
    Logger.log("Error getActiveEventsForPublic: " + err.toString());
    return { success: false, events: [], certificateEvents: [], message: err.message };
  }
}

/**
 * Helper Memformat Tanggal Pelaksanaan Kegiatan agar Rapi (Bahasa Indonesia)
 * Menangani jika Google Sheets mengonversi string ke JavaScript Date object
 */
function formatTanggalPelaksanaan_(val) {
  if (!val) return "-";
  if (val instanceof Date || Object.prototype.toString.call(val) === "[object Date]") {
    if (isNaN(val.getTime())) return "-";
    const d = val.getDate();
    const m = val.getMonth();
    const y = val.getFullYear();
    const bulanIndo = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    return d + " " + bulanIndo[m] + " " + y;
  }
  let str = String(val).trim();
  // Jika string berbentuk ISO atau date string panjang seperti "Sun Nov 08 2026 00:00:00..."
  if (/^[A-Za-z]{3}\s+[A-Za-z]{3}\s+\d{1,2}\s+\d{4}/.test(str) || /^\d{4}-\d{2}-\d{2}/.test(str)) {
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      const d = parsed.getDate();
      const m = parsed.getMonth();
      const y = parsed.getFullYear();
      const bulanIndo = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
      return d + " " + bulanIndo[m] + " " + y;
    }
  }
  return str;
}

/**
 * --------------------------------------------------------------------------
 * 3.1.B ENGINE MANAJEMEN E-SERTIFIKAT DINAMIS PER KEGIATAN
 * --------------------------------------------------------------------------
 */

/**
 * Dapatkan Folder Penyimpanan Blanko Sertifikat di Google Drive Panitia
 */
function getCertificateFolder_() {
  try {
    const parentFolder = getSpjFolder_();
    if (parentFolder) {
      const sub = parentFolder.getFoldersByName("Blanko_Sertifikat_Bidang_SMP");
      if (sub.hasNext()) return sub.next();
      return parentFolder.createFolder("Blanko_Sertifikat_Bidang_SMP");
    }
  } catch (e) {}

  try {
    const existing = DriveApp.getFoldersByName("Blanko_Sertifikat_Bidang_SMP");
    if (existing.hasNext()) return existing.next();
    return DriveApp.createFolder("Blanko_Sertifikat_Bidang_SMP");
  } catch (err) {
    return null;
  }
}

/**
 * Simpan Pengaturan Modul, Saklar Unduh, Kriteria, Orientasi, Nomor, dan Posisi Teks Sertifikat
 */
function saveCertificateSettings(certConfig, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  certConfig = certConfig || {};
  const eventId = String(certConfig.eventId || certConfig.idKegiatan || "").trim();
  if (!eventId) {
    return { success: false, message: "ID Kegiatan wajib dipilih terlebih dahulu." };
  }

  try {
    ensureDatabaseReady_();
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
    if (!sheet) return { success: false, message: "Sheet Master_Kegiatan tidak ditemukan." };

    const data = sheet.getDataRange().getValues();
    let targetRow = -1;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === eventId) {
        targetRow = i + 1;
        break;
      }
    }

    if (targetRow === -1) {
      return { success: false, message: "Kegiatan dengan ID " + eventId + " tidak ditemukan." };
    }

    const modulSertifikat = String(certConfig.modulSertifikat || "OFF").trim().toUpperCase() === "ON" ? "ON" : "OFF";
    const statusUnduh = String(certConfig.statusUnduhSertifikat || "KUNCI").trim().toUpperCase() === "BUKA" ? "BUKA" : "KUNCI";
    const kriteriaUnduh = String(certConfig.kriteriaUnduhSertifikat || "HADIR").trim().toUpperCase() === "SEMUA" ? "SEMUA" : "HADIR";
    const orientasi = String(certConfig.orientasiSertifikat || "LANDSCAPE").trim().toUpperCase() === "PORTRAIT" ? "PORTRAIT" : "LANDSCAPE";
    const nomorSertifikat = String(certConfig.nomorSertifikat || "").trim();
    const layoutObj = parseCertLayoutJson_(certConfig.layoutSertifikat);
    const layoutJson = JSON.stringify(layoutObj);

    // Kolom 15 (idx 14) s.d. Kolom 22 (idx 21)
    sheet.getRange(targetRow, 15).setValue(modulSertifikat);
    sheet.getRange(targetRow, 16).setValue(statusUnduh);
    sheet.getRange(targetRow, 17).setValue(kriteriaUnduh);
    sheet.getRange(targetRow, 18).setValue(orientasi);
    sheet.getRange(targetRow, 19).setValue(nomorSertifikat);
    sheet.getRange(targetRow, 22).setValue(layoutJson);

    return {
      success: true,
      message: "Pengaturan E-Sertifikat berhasil disimpan!",
      config: {
        idKegiatan: eventId,
        modulSertifikat: modulSertifikat,
        statusUnduhSertifikat: statusUnduh,
        kriteriaUnduhSertifikat: kriteriaUnduh,
        orientasiSertifikat: orientasi,
        nomorSertifikat: nomorSertifikat,
        layoutSertifikat: layoutObj
      }
    };
  } catch (err) {
    Logger.log("Error saveCertificateSettings: " + err.toString());
    return { success: false, message: "Gagal menyimpan pengaturan sertifikat: " + err.message };
  }
}

/**
 * Unggah Blanko Desain Sertifikat (DEPAN / BELAKANG) dalam format JPG/PNG ke Google Drive + Cache Binary Sheet
 */
function uploadCertificateBlanko(fileData, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  fileData = fileData || {};
  const eventId = String(fileData.eventId || fileData.idKegiatan || "").trim();
  const side = String(fileData.side || "DEPAN").trim().toUpperCase() === "BELAKANG" ? "BELAKANG" : "DEPAN";
  let rawBase64 = String(fileData.base64Data || "").trim();
  const fileName = String(fileData.fileName || ("Blanko_" + side + ".jpg")).trim();
  const mimeType = String(fileData.mimeType || (fileName.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg")).trim();

  if (!eventId || !rawBase64) {
    return { success: false, message: "ID Kegiatan dan data gambar blanko wajib disertakan." };
  }

  // Bersihkan prefix data:image/...;base64, jika ada
  if (rawBase64.includes(",")) {
    rawBase64 = rawBase64.split(",")[1];
  }

  try {
    ensureDatabaseReady_();
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
    if (!sheet) return { success: false, message: "Sheet Master_Kegiatan tidak ditemukan." };

    const data = sheet.getDataRange().getValues();
    let targetRow = -1;
    let oldFileId = "";
    const colIndex1Based = (side === "BELAKANG") ? 21 : 20; // Kolom 20 = Depan, Kolom 21 = Belakang

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === eventId) {
        targetRow = i + 1;
        oldFileId = String(data[i][colIndex1Based - 1] || "").trim();
        break;
      }
    }

    if (targetRow === -1) {
      return { success: false, message: "Kegiatan tidak ditemukan." };
    }

    // Hapus file Drive lama jika ada
    if (oldFileId && !oldFileId.startsWith("SHEET:")) {
      try {
        DriveApp.getFileById(oldFileId).setTrashed(true);
      } catch (eOld) {}
    }

    const binKey = "CERT_" + eventId + "_" + side;
    const decodedBytes = Utilities.base64Decode(rawBase64);
    let finalFileId = "SHEET:" + binKey;
    let storageLocation = "Database Cloud";

    // Simpan ke Google Drive folder khusus sertifikat
    try {
      const folder = getCertificateFolder_();
      if (folder) {
        const cleanName = "BLANKO_" + side + "_" + eventId + "_" + fileName;
        const blob = Utilities.newBlob(decodedBytes, mimeType, cleanName);
        const driveFile = folder.createFile(blob);
        finalFileId = driveFile.getId();
        storageLocation = "Google Drive Panitia (Folder Blanko_Sertifikat_Bidang_SMP)";
      }
    } catch (driveErr) {
      Logger.log("Info: Fallback penyimpanan blanko ke Sheet Binary: " + driveErr.toString());
    }

    // Simpan juga cache Base64 di Sheet Binary agar pemuatan kanvas super cepat & bebas masalah CORS browser
    saveTemplateBinaryToSheet_(binKey, "data:" + mimeType + ";base64," + rawBase64);

    // Catat File ID di Master_Kegiatan
    sheet.getRange(targetRow, colIndex1Based).setValue(finalFileId);

    return {
      success: true,
      side: side,
      fileId: finalFileId,
      message: `Blanko Halaman ${side === "DEPAN" ? "Depan" : "Belakang"} berhasil diunggah ke ${storageLocation}!`
    };
  } catch (err) {
    Logger.log("Error uploadCertificateBlanko: " + err.toString());
    return { success: false, message: "Gagal mengunggah blanko sertifikat: " + err.message };
  }
}

/**
 * Hapus Blanko Sertifikat (Depan atau Belakang)
 */
function removeCertificateBlanko(eventId, side, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  const cleanEventId = String(eventId || "").trim();
  const cleanSide = String(side || "BELAKANG").trim().toUpperCase() === "DEPAN" ? "DEPAN" : "BELAKANG";
  if (!cleanEventId) return { success: false, message: "ID Kegiatan tidak valid." };

  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_MASTER_KEGIATAN);
    if (!sheet) return { success: false, message: "Sheet Master_Kegiatan tidak ditemukan." };

    const data = sheet.getDataRange().getValues();
    const colIndex1Based = (cleanSide === "BELAKANG") ? 21 : 20;

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === cleanEventId) {
        const oldFileId = String(data[i][colIndex1Based - 1] || "").trim();
        if (oldFileId && !oldFileId.startsWith("SHEET:")) {
          try { DriveApp.getFileById(oldFileId).setTrashed(true); } catch (e) {}
        }
        deleteTemplateBinaryFromSheet_("CERT_" + cleanEventId + "_" + cleanSide);
        sheet.getRange(i + 1, colIndex1Based).setValue("");
        return {
          success: true,
          side: cleanSide,
          message: `Blanko Halaman ${cleanSide === "DEPAN" ? "Depan" : "Belakang"} berhasil dihapus.`
        };
      }
    }
    return { success: false, message: "Kegiatan tidak ditemukan." };
  } catch (err) {
    return { success: false, message: "Gagal menghapus blanko: " + err.message };
  }
}

/**
 * Helper internal memuat Data URL gambar blanko dari Cache Sheet atau Google Drive
 */
function loadCertificateBlankoDataUrl_(eventId, side, fileId) {
  const binKey = "CERT_" + eventId + "_" + side;
  const cached = getTemplateBinaryFromSheet_(binKey);
  if (cached) {
    if (cached.startsWith("data:image")) return cached;
    return "data:image/jpeg;base64," + cached;
  }

  if (fileId && !fileId.startsWith("SHEET:")) {
    try {
      const file = DriveApp.getFileById(fileId);
      const mime = file.getMimeType() || "image/jpeg";
      const b64 = Utilities.base64Encode(file.getBlob().getBytes());
      const dataUrl = "data:" + mime + ";base64," + b64;
      // Simpan ke cache agar pemanggilan berikutnya instan
      try { saveTemplateBinaryToSheet_(binKey, dataUrl); } catch (eCache) {}
      return dataUrl;
    } catch (eDrive) {
      Logger.log("Gagal membaca blanko dari Drive (" + fileId + "): " + eDrive.toString());
    }
  }
  return "";
}

/**
 * Ambil Aset & Konfigurasi Lengkap Sertifikat untuk suatu Kegiatan (Digunakan Editor Marshal & Generator PDF Peserta)
 */
function getCertificateAssets(eventIdOrName) {
  try {
    ensureDatabaseReady_();
    const target = String(eventIdOrName || "").trim();
    const allEvents = getAllEventsForAdminInternal_();
    let matched = allEvents.find(ev => ev.idKegiatan === target || ev.namaKegiatan.toLowerCase() === target.toLowerCase());
    if (!matched && allEvents.length > 0) {
      matched = allEvents.find(ev => ev.modulSertifikat === "ON") || allEvents[0];
    }
    if (!matched) {
      return { success: false, message: "Data kegiatan tidak ditemukan." };
    }

    const depanDataUrl = matched.blankoDepanId
      ? loadCertificateBlankoDataUrl_(matched.idKegiatan, "DEPAN", matched.blankoDepanId)
      : "";
    const belakangDataUrl = matched.blankoBelakangId
      ? loadCertificateBlankoDataUrl_(matched.idKegiatan, "BELAKANG", matched.blankoBelakangId)
      : "";

    return {
      success: true,
      event: {
        idKegiatan: matched.idKegiatan,
        namaKegiatan: matched.namaKegiatan,
        subKegiatan: matched.subKegiatan,
        tanggalPelaksanaan: matched.tanggalPelaksanaan,
        lokasiKegiatan: matched.lokasiKegiatan,
        modulSertifikat: matched.modulSertifikat,
        statusUnduhSertifikat: matched.statusUnduhSertifikat,
        kriteriaUnduhSertifikat: matched.kriteriaUnduhSertifikat,
        orientasiSertifikat: matched.orientasiSertifikat,
        nomorSertifikat: matched.nomorSertifikat,
        blankoDepanId: matched.blankoDepanId,
        blankoBelakangId: matched.blankoBelakangId,
        layoutSertifikat: matched.layoutSertifikat
      },
      blankoDepanDataUrl: depanDataUrl,
      blankoBelakangDataUrl: belakangDataUrl
    };
  } catch (err) {
    Logger.log("Error getCertificateAssets: " + err.toString());
    return { success: false, message: "Gagal memuat aset sertifikat: " + err.message };
  }
}

/**
 * Pencarian Mandiri Peserta pada Card Khusus E-Sertifikat di Halaman Publik (index.html)
 */
function searchParticipantForCertificate(query, eventIdOrName) {
  try {
    const cleanQ = String(query || "").trim().toLowerCase();
    if (!cleanQ || cleanQ.length < 3) {
      return { success: false, message: "Ketik minimal 3 karakter (NIP, Nomor WhatsApp, atau Nama Lengkap) untuk mencari sertifikat Anda." };
    }

    const targetEvStr = String(eventIdOrName || "").trim();
    const allEvents = getAllEventsForAdminInternal_();
    let targetEvent = allEvents.find(ev => ev.idKegiatan === targetEvStr || ev.namaKegiatan.toLowerCase() === targetEvStr.toLowerCase());
    if (!targetEvent) {
      targetEvent = allEvents.find(ev => ev.modulSertifikat === "ON");
    }

    if (!targetEvent || targetEvent.modulSertifikat !== "ON") {
      return {
        success: false,
        message: "Fasilitas E-Sertifikat tidak diaktifkan untuk kegiatan ini."
      };
    }

    if (targetEvent.statusUnduhSertifikat !== "BUKA") {
      return {
        success: false,
        locked: true,
        message: "Pengunduhan E-Sertifikat untuk kegiatan ini belum dibuka oleh panitia. Silakan menunggu pengumuman dari panitia."
      };
    }

    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_PESERTA);
    if (!sheet || sheet.getLastRow() <= 1) {
      return { success: true, participants: [], event: targetEvent };
    }

    const data = sheet.getDataRange().getValues();
    const headerRow = data[0].map(h => String(h).trim().toLowerCase());
    const hasKegiatanCol = headerRow.includes("nama kegiatan");
    const offset = hasKegiatanCol ? 1 : 0;
    const idxHadir = headerRow.findIndex(h => h.includes("status kehadiran") || h.includes("kehadiran"));

    const qDigitsOnly = cleanQ.replace(/[^0-9]/g, "");
    const matches = [];
    
    // Cek apakah kegiatan ini menggunakan modul E-Ticket & Presensi QR
    const isEticketEnabled = (String(targetEvent.modulEticketPresensi || "").trim().toUpperCase() === "ON");
    // Jika kegiatan tidak menggunakan Presensi QR, kriteria HADIR otomatis gugur (semua peserta terdaftar berhak unduh)
    const requireHadir = isEticketEnabled && (targetEvent.kriteriaUnduhSertifikat !== "SEMUA");

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowKeg = hasKegiatanCol ? String(row[2] || "").trim() : targetEvent.namaKegiatan;

      if (rowKeg.toLowerCase() !== targetEvent.namaKegiatan.toLowerCase() &&
          rowKeg.toLowerCase() !== targetEvent.idKegiatan.toLowerCase()) {
        continue;
      }

      const regId = String(row[1] || "").trim();
      const namaSekolah = String(row[2 + offset] || "-").trim();
      const namaLengkap = String(row[6 + offset] || "-").trim();
      const nip = String(row[8 + offset] || "-").replace(/^'/, "").trim();
      const jabatan = String(row[11 + offset] || "-").trim();
      const noWa = String(row[hasKegiatanCol ? 16 : 14] || "-").replace(/^'/, "").trim();
      const noWaDigits = noWa.replace(/[^0-9]/g, "");
      const statusHadirVal = idxHadir !== -1
        ? String(row[idxHadir] || "BELUM HADIR").trim().toUpperCase()
        : String(row[hasKegiatanCol ? 20 : 18] || "BELUM HADIR").trim().toUpperCase();

      const isMatch = (
        (nip && nip !== "-" && nip.toLowerCase().includes(cleanQ)) ||
        (qDigitsOnly.length >= 4 && noWaDigits.includes(qDigitsOnly)) ||
        (namaLengkap && namaLengkap.toLowerCase().includes(cleanQ)) ||
        (regId && regId.toLowerCase().includes(cleanQ))
      );

      if (isMatch) {
        const isEligible = requireHadir ? (statusHadirVal === "HADIR") : true;
        matches.push({
          regId: regId,
          namaKegiatan: targetEvent.namaKegiatan,
          idKegiatan: targetEvent.idKegiatan,
          namaLengkap: namaLengkap,
          namaSekolah: namaSekolah,
          jabatan: jabatan,
          isEticketEnabled: isEticketEnabled,
          statusKehadiran: isEticketEnabled ? statusHadirVal : "TERDAFTAR",
          eligible: isEligible,
          kriteria: isEticketEnabled ? targetEvent.kriteriaUnduhSertifikat : "SEMUA"
        });
        if (matches.length >= 10) break;
      }
    }

    return {
      success: true,
      query: query,
      totalFound: matches.length,
      participants: matches,
      event: {
        idKegiatan: targetEvent.idKegiatan,
        namaKegiatan: targetEvent.namaKegiatan,
        subKegiatan: targetEvent.subKegiatan,
        tanggalPelaksanaan: targetEvent.tanggalPelaksanaan,
        lokasiKegiatan: targetEvent.lokasiKegiatan,
        orientasiSertifikat: targetEvent.orientasiSertifikat,
        nomorSertifikat: targetEvent.nomorSertifikat,
        modulEticketPresensi: targetEvent.modulEticketPresensi,
        kriteriaUnduhSertifikat: isEticketEnabled ? targetEvent.kriteriaUnduhSertifikat : "SEMUA",
        layoutSertifikat: targetEvent.layoutSertifikat
      }
    };
  } catch (err) {
    Logger.log("Error searchParticipantForCertificate: " + err.toString());
    return { success: false, message: "Terjadi kesalahan saat mencari sertifikat: " + err.message };
  }
}

/**
 * --------------------------------------------------------------------------
 * 3.2 FITUR PRESENSI & SCANNER QR HARI H
 * --------------------------------------------------------------------------
 */

/**
 * Memproses Check-in kehadiran peserta (via Scan QR Code atau input manual)
 */
function checkInParticipant(regId, pin, eventId) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  const cleanRegId = String(regId || "").trim();
  if (!cleanRegId) {
    return { success: false, message: "ID Registrasi tidak boleh kosong." };
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(5000);
  } catch (e) {}

  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_PESERTA);
    if (!sheet) return { success: false, message: "Sheet Data_Peserta tidak ditemukan." };

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: false, message: "Belum ada data peserta." };

    const headerRow = data[0].map(h => String(h).trim().toLowerCase());
    let idxRegId = headerRow.findIndex(h => h.includes("id registrasi") || h.includes("reg id"));
    if (idxRegId === -1) idxRegId = 1;

    let idxHadir = headerRow.findIndex(h => h.includes("status kehadiran") || h.includes("kehadiran"));
    let idxWaktuHadir = headerRow.findIndex(h => h.includes("waktu hadir") || h.includes("jam hadir"));

    if (idxHadir === -1) {
      idxHadir = headerRow.length;
      sheet.getRange(1, idxHadir + 1).setValue("Status Kehadiran");
    }
    if (idxWaktuHadir === -1) {
      idxWaktuHadir = idxHadir + 1;
      sheet.getRange(1, idxWaktuHadir + 1).setValue("Waktu Hadir");
    }

    let foundRow = -1;
    let participantData = null;

    for (let i = 1; i < data.length; i++) {
      const curId = String(data[i][idxRegId] || "").trim();
      if (curId.toUpperCase() === cleanRegId.toUpperCase()) {
        foundRow = i + 1;
        participantData = {
          namaLengkap: String(data[i][7] || data[i][6] || "-"),
          namaSekolah: String(data[i][3] || data[i][2] || "-"),
          namaKegiatan: String(data[i][2] || "-"),
          regId: curId,
          statusKehadiran: String(data[i][idxHadir] || "BELUM HADIR")
        };
        break;
      }
    }

    if (foundRow === -1) {
      return { success: false, message: `ID Registrasi "${cleanRegId}" tidak ditemukan!` };
    }

    const now = new Date();
    const timeStr = Utilities.formatDate(now, Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm:ss");
    const sudahHadir = String(data[foundRow - 1][idxHadir] || "").trim().toUpperCase() === "HADIR";

    sheet.getRange(foundRow, idxHadir + 1).setValue("HADIR");
    sheet.getRange(foundRow, idxWaktuHadir + 1).setValue(timeStr);

    return {
      success: true,
      alreadyCheckedIn: sudahHadir,
      message: sudahHadir
        ? `Peserta ${participantData.namaLengkap} sudah pernah check-in sebelumnya.`
        : `Check-in berhasil! ${participantData.namaLengkap} (${participantData.namaSekolah}) tercatat HADIR.`,
      data: {
        ...participantData,
        statusKehadiran: "HADIR",
        waktuHadir: timeStr
      }
    };
  } catch (err) {
    Logger.log("Error checkInParticipant: " + err.toString());
    return { success: false, message: "Gagal memproses check-in: " + err.message };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/**
 * --------------------------------------------------------------------------
 * 3.3 CEK STATUS PENDAFTARAN SEKOLAH SECARA MANDIRI (Masked Data Privacy)
 * --------------------------------------------------------------------------
 */
function searchSchoolStatus(keyword, eventIdOrName) {
  try {
    const cleanKw = String(keyword || "").trim().toLowerCase();
    if (!cleanKw || cleanKw.length < 2) {
      return { success: false, message: "Ketik minimal 2 karakter nama sekolah atau kecamatan." };
    }

    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_PESERTA);
    if (!sheet) return { success: true, results: [] };

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, results: [] };

    const headerRow = data[0].map(h => String(h).trim().toLowerCase());
    const idxKegiatan = headerRow.findIndex(h => h.includes("kegiatan"));
    const idxSekolah = headerRow.findIndex(h => h.includes("satuan") || h.includes("sekolah"));
    const idxNpsn = headerRow.findIndex(h => h.includes("npsn"));
    const idxKec = headerRow.findIndex(h => h.includes("kecamatan"));
    const idxNama = headerRow.findIndex(h => h.includes("nama lengkap") || h.includes("peserta"));
    const idxNip = headerRow.findIndex(h => h.includes("nip"));
    const idxJabatan = headerRow.findIndex(h => h.includes("jabatan") || h.includes("peran"));
    const idxStatusPeg = headerRow.findIndex(h => h.includes("status kepegawaian"));
    const idxWa = headerRow.findIndex(h => h.includes("whatsapp") || h.includes("wa"));
    const idxRegId = headerRow.findIndex(h => h.includes("id registrasi"));
    const idxHadir = headerRow.findIndex(h => h.includes("kehadiran"));

    const targetKeg = String(eventIdOrName || "").trim().toLowerCase();
    const results = [];

    // Masking demi privasi data sesuai UU PDP
    const maskNip = (nip) => {
      const s = String(nip || "").replace(/[^0-9]/g, "");
      if (s.length >= 8) return s.slice(0, 4) + "********" + s.slice(-3);
      return "-";
    };
    const maskWa = (wa) => {
      const s = String(wa || "").replace(/[^0-9]/g, "");
      if (s.length >= 8) return s.slice(0, 4) + "****" + s.slice(-3);
      return "-";
    };

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowKeg = idxKegiatan !== -1 ? String(row[idxKegiatan] || "").trim() : "";
      if (targetKeg && rowKeg.toLowerCase() !== targetKeg) {
        continue;
      }

      const namaSekolah = String(row[idxSekolah !== -1 ? idxSekolah : 3] || "").trim();
      const npsn = String(row[idxNpsn !== -1 ? idxNpsn : 4] || "").replace(/^'/, "").trim();
      const kecamatan = String(row[idxKec !== -1 ? idxKec : 6] || "").trim();

      if (namaSekolah.toLowerCase().includes(cleanKw) || npsn.includes(cleanKw) || kecamatan.toLowerCase().includes(cleanKw)) {
        results.push({
          namaSekolah: namaSekolah,
          npsn: npsn,
          kecamatan: kecamatan,
          namaKegiatan: rowKeg,
          namaPeserta: String(row[idxNama !== -1 ? idxNama : 7] || "-"),
          jabatan: String(row[idxJabatan !== -1 ? idxJabatan : 12] || "-"),
          statusKepegawaian: String(row[idxStatusPeg !== -1 ? idxStatusPeg : 8] || "-"),
          nipMasked: maskNip(row[idxNip !== -1 ? idxNip : 9]),
          noWaMasked: maskWa(row[idxWa !== -1 ? idxWa : 16]),
          regId: String(row[idxRegId !== -1 ? idxRegId : 1] || "-"),
          statusKehadiran: String(row[idxHadir !== -1 ? idxHadir : 20] || "BELUM HADIR")
        });
      }
    }

    return {
      success: true,
      keyword: keyword,
      total: results.length,
      results: results
    };
  } catch (err) {
    Logger.log("Error searchSchoolStatus: " + err.toString());
    return { success: false, message: "Terjadi kesalahan pencarian: " + err.message };
  }
}

/**
 * Data inisialisasi lengkap untuk Formulir Peserta
 */
function getInitialFormData(targetEventIdOrName) {
  try {
    ensureDatabaseReady_();
    let settings = getAppSettings();
    const activeEventsRes = getActiveEventsForPublic();
    const activeEvents = activeEventsRes.events || [];

    // Jika ada target event tertentu yang dipilih
    if (targetEventIdOrName) {
      const allEvents = getAllEventsForAdminInternal_();
      const matched = allEvents.find(ev => ev.idKegiatan === targetEventIdOrName || ev.namaKegiatan.toLowerCase() === String(targetEventIdOrName).toLowerCase());
      if (matched) {
        settings = {
          ...settings,
          ID_KEGIATAN: matched.idKegiatan,
          NAMA_KEGIATAN: matched.namaKegiatan,
          SUB_KEGIATAN: matched.subKegiatan,
          STATUS_FORM: matched.statusForm,
          KUOTA_PER_SEKOLAH: matched.kuotaPerSekolah,
          MODUL_KAOS: matched.modulKaos,
          MODUL_LENGAN: matched.modulLengan,
          MODUL_GENDER: matched.modulGender,
          MODUL_KONTAK_DARURAT: matched.modulKontakDarurat,
          MODUL_KESEHATAN: matched.modulKesehatan,
          MODUL_ETICKET_PRESENSI: matched.modulEticketPresensi,
          MODUL_BIODATA: matched.modulBiodata || "ON",
          MODUL_JALUR_SMP: matched.modulJalurSmp || "ON",
          MODUL_JALUR_OPD: matched.modulJalurOpd || "ON",
          MODUL_MAPEL: matched.modulMapel || "OFF",
          DAFTAR_MAPEL: matched.daftarMapel || [],
          MODUL_WA_GROUP: matched.modulWaGroup || "OFF",
          LINK_WA_GROUP: matched.linkWaGroup || "",
          TANGGAL_PELAKSANAAN: matched.tanggalPelaksanaan,
          LOKASI_KEGIATAN: matched.lokasiKegiatan
        };
      }
    } else if (activeEvents.length === 1) {
      const ev = activeEvents[0];
      settings = {
        ...settings,
        ID_KEGIATAN: ev.idKegiatan,
        NAMA_KEGIATAN: ev.namaKegiatan,
        SUB_KEGIATAN: ev.subKegiatan,
        STATUS_FORM: ev.statusForm,
        KUOTA_PER_SEKOLAH: ev.kuotaPerSekolah,
        MODUL_KAOS: ev.modulKaos,
        MODUL_LENGAN: ev.modulLengan,
        MODUL_GENDER: ev.modulGender,
        MODUL_KONTAK_DARURAT: ev.modulKontakDarurat,
        MODUL_KESEHATAN: ev.modulKesehatan,
        MODUL_ETICKET_PRESENSI: ev.modulEticketPresensi,
        MODUL_BIODATA: ev.modulBiodata || "ON",
        MODUL_JALUR_SMP: ev.modulJalurSmp || "ON",
        MODUL_JALUR_OPD: ev.modulJalurOpd || "ON",
        MODUL_MAPEL: ev.modulMapel || "OFF",
        DAFTAR_MAPEL: ev.daftarMapel || [],
        MODUL_WA_GROUP: ev.modulWaGroup || "OFF",
        LINK_WA_GROUP: ev.linkWaGroup || "",
        TANGGAL_PELAKSANAAN: ev.tanggalPelaksanaan,
        LOKASI_KEGIATAN: ev.lokasiKegiatan
      };
    } else if (activeEvents.length === 0) {
      settings = {
        ...settings,
        ID_KEGIATAN: "",
        NAMA_KEGIATAN: "Belum Ada Kegiatan Aktif",
        SUB_KEGIATAN: "Saat ini belum ada formulir pendaftaran yang dibuka oleh panitia.",
        STATUS_FORM: "TUTUP",
        KUOTA_PER_SEKOLAH: "0",
        TANGGAL_PELAKSANAAN: "-",
        LOKASI_KEGIATAN: "-"
      };
    }

    const schools = getSchoolList();
    const registeredSchools = getRegisteredSchoolList(settings.NAMA_KEGIATAN);

    return {
      success: true,
      settings: settings,
      schools: schools,
      registeredSchools: registeredSchools,
      activeEvents: activeEvents,
      certificateEvents: activeEventsRes.certificateEvents || []
    };
  } catch (err) {
    Logger.log("Error getInitialFormData: " + err.toString());
    return {
      success: false,
      settings: { ...DEFAULT_APP_SETTINGS },
      schools: [...DEFAULT_SMP_KARANGANYAR],
      registeredSchools: [],
      activeEvents: [],
      certificateEvents: [],
      message: err.toString()
    };
  }
}

/**
 * --------------------------------------------------------------------------
 * 4. SIMPAN FORMULIR PENDAFTARAN PESERTA (Multi-Event Engine)
 * --------------------------------------------------------------------------
 */
function submitRegistration(formData) {
  if (typeof formData === "string") {
    try {
      formData = JSON.parse(formData);
    } catch (e) {
      Logger.log("Error JSON.parse formData: " + e.toString());
    }
  }
  formData = formData || {};

  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    try {
      hasLock = lock.tryLock(5000);
    } catch (lockErr) {
      hasLock = false;
      Logger.log("Lock notice: " + (lockErr ? lockErr.toString() : ""));
    }

    ensureDatabaseReady_();
    let settings = getAppSettings();

    // Bind event setting jika dikirimkan dari frontend
    const targetEventId = String(formData.idKegiatan || formData.eventId || "").trim();
    const targetEventName = String(formData.namaKegiatan || formData.eventName || "").trim();

    const allEvents = getAllEventsForAdminInternal_();
    let matched = null;

    if (targetEventId || targetEventName) {
      matched = allEvents.find(ev => (targetEventId && ev.idKegiatan === targetEventId) || (targetEventName && ev.namaKegiatan.toLowerCase() === targetEventName.toLowerCase()));
    }

    // Fallback cerdas: Jika frontend tidak mengirimkan ID atau tidak cocok, otomatis gunakan kegiatan yang berstatus BUKA!
    if (!matched && allEvents.length > 0) {
      matched = allEvents.find(ev => ev.statusForm === "BUKA");
    }

    if (matched) {
      settings = {
        ...settings,
        ID_KEGIATAN: matched.idKegiatan,
        NAMA_KEGIATAN: matched.namaKegiatan,
        SUB_KEGIATAN: matched.subKegiatan,
        STATUS_FORM: matched.statusForm,
        KUOTA_PER_SEKOLAH: matched.kuotaPerSekolah,
        MODUL_KAOS: matched.modulKaos,
        MODUL_LENGAN: matched.modulLengan,
        MODUL_GENDER: matched.modulGender,
        MODUL_KONTAK_DARURAT: matched.modulKontakDarurat,
        MODUL_KESEHATAN: matched.modulKesehatan,
        MODUL_ETICKET_PRESENSI: matched.modulEticketPresensi,
        MODUL_BIODATA: matched.modulBiodata || "ON",
        MODUL_JALUR_SMP: matched.modulJalurSmp || "ON",
        MODUL_JALUR_OPD: matched.modulJalurOpd || "ON",
        MODUL_MAPEL: matched.modulMapel || "OFF",
        DAFTAR_MAPEL: matched.daftarMapel || [],
        MODUL_WA_GROUP: matched.modulWaGroup || "OFF",
        LINK_WA_GROUP: matched.linkWaGroup || "",
        TANGGAL_PELAKSANAAN: matched.tanggalPelaksanaan,
        LOKASI_KEGIATAN: matched.lokasiKegiatan
      };
    }

    // 1. Cek status form & kegiatan standby
    if (settings.STATUS_FORM === "TUTUP" || String(settings.NAMA_KEGIATAN || "").trim().toUpperCase() === "KEGIATAN BIDANG SMP") {
      return {
        success: false,
        message: "PENDAFTARAN SAAT INI SEDANG DITUTUP / BELUM ADA KEGIATAN AKTIF. Silakan hubungi panitia penyelenggara pada Bidang SMP DISDIKBUD Karanganyar."
      };
    }

    // 2. Validasi Wajib Sisi Server (Backend Safeguard)
    const cleanNama = String(formData.namaLengkap || "").trim();
    const cleanSekolah = String(formData.namaSekolah || "").trim();
    const cleanStatusPeg = String(formData.statusKepegawaian || "").trim();

    if (!cleanNama || cleanNama.length < 2) {
      return {
        success: false,
        message: "Nama Lengkap wajib diisi dengan benar!"
      };
    }
    if (!cleanSekolah || cleanSekolah === "-") {
      return {
        success: false,
        message: "Asal Satuan Pendidikan (Sekolah) wajib dipilih/diisi!"
      };
    }
    if (!cleanStatusPeg || cleanStatusPeg === "-") {
      return {
        success: false,
        message: "Status Kepegawaian wajib dipilih!"
      };
    }

    // 3. Proteksi Kuota per Satuan Pendidikan (SMP) & per Mapel (jika Modul Mapel ON)
    const isMapelOn = String(settings.MODUL_MAPEL || "OFF").toUpperCase() === "ON";
    const daftarMapelEvent = Array.isArray(settings.DAFTAR_MAPEL) ? settings.DAFTAR_MAPEL : [];
    const rawMapel = String(formData.mapel || "").trim();
    let finalMapel = "-";
    let finalJabatan = String(formData.jabatan || "").trim();

    if (isMapelOn) {
      if (!rawMapel || rawMapel === "-") {
        return {
          success: false,
          message: "Mata Pelajaran (Mapel) wajib dipilih untuk kegiatan ini!"
        };
      }
      const matchedMapelObj = daftarMapelEvent.find(m => m.nama.toLowerCase() === rawMapel.toLowerCase());
      if (daftarMapelEvent.length > 0 && !matchedMapelObj) {
        return {
          success: false,
          message: `Mata Pelajaran "${rawMapel}" tidak termasuk dalam daftar mapel yang diundang pada kegiatan ini.`
        };
      }
      finalMapel = matchedMapelObj ? matchedMapelObj.nama : rawMapel;
      finalJabatan = finalMapel.toLowerCase().startsWith("guru ") ? finalMapel : ("Guru " + finalMapel);
    }

    const cleanNpsn = String(formData.npsn || "").replace(/^'/, "").trim();
    const cleanStatusSekolah = String(formData.statusSekolah || "").trim().toLowerCase();
    const isUnitKerjaLain = cleanNpsn === "-" || 
                            cleanStatusSekolah.includes("unit kerja") || 
                            cleanStatusSekolah.includes("lain") ||
                            String(formData.kategoriUnit || "").toUpperCase() === "LAIN";

    const registeredList = getRegisteredSchoolList(settings.NAMA_KEGIATAN);
    const activeCountForEvent = registeredList.reduce((acc, r) => acc + (Number(r.count) || 0), 0);
    const noUrut = activeCountForEvent + 1;

    if (!isUnitKerjaLain) {
      const cleanNamaSekolah = cleanSekolah.toLowerCase();

      const existing = registeredList.find(r => 
        (cleanNpsn && cleanNpsn !== "-" && r.npsn === cleanNpsn) ||
        (cleanNamaSekolah && cleanNamaSekolah !== "-" && r.nama === cleanNamaSekolah)
      );

      // Lapis 1: Cek Kuota Total Per Sekolah (kecuali diset Bebas / 0)
      const kuotaStr = String(settings.KUOTA_PER_SEKOLAH || "1").toLowerCase().trim();
      const isBebasSekolah = kuotaStr === "bebas" || kuotaStr === "0";
      const maxKuota = isBebasSekolah ? 999 : parseInt(kuotaStr, 10) || 1;

      if (!isBebasSekolah && existing && existing.count >= maxKuota) {
        const pesertaList = existing.participants.length > 0 ? " (" + existing.participants.join(", ") + ")" : "";
        return {
          success: false,
          isDuplicate: true,
          message: `Batas kuota pendaftaran untuk sekolah "${formData.namaSekolah}" pada kegiatan "${settings.NAMA_KEGIATAN}" sudah terpenuhi (${existing.count} dari maksimal ${maxKuota} orang terdaftar: ${pesertaList}). Jika ada pergantian peserta, hubungi panitia.`
        };
      }
    }

    // Lapis 2: Cek Kuota Global Per Mapel (lintas semua sekolah/peserta kegiatan ini)
    if (isMapelOn && daftarMapelEvent.length > 0) {
      const matchedMapelCfg = daftarMapelEvent.find(m => m.nama.toLowerCase() === finalMapel.toLowerCase());
      const maxMapelKuota = matchedMapelCfg ? Number(matchedMapelCfg.kuota) : 1;
      if (maxMapelKuota > 0) {
        const mKey = finalMapel.toLowerCase();
        const totalMapelCount = registeredList.reduce((acc, r) => acc + ((r.mapelCounts && r.mapelCounts[mKey]) || 0), 0);
        if (totalMapelCount >= maxMapelKuota) {
          return {
            success: false,
            isDuplicate: true,
            message: `Kuota peserta untuk Mapel "${finalMapel}" pada kegiatan "${settings.NAMA_KEGIATAN}" sudah penuh (${totalMapelCount}/${maxMapelKuota} orang terdaftar). Silakan pilih mapel lain yang masih tersedia.`
          };
        }
      }
    }

    // 4. Sanitasi Data (Angka murni tanpa spasi)
    const nipClean = String(formData.nip || "").replace(/[^0-9]/g, "");
    const noWaClean = String(formData.noWa || "").replace(/[^0-9]/g, "");
    const kontakDaruratHpClean = String(formData.kontakDaruratHp || "").replace(/[^0-9]/g, "");

    const isNipRequired = cleanStatusPeg === "PNS" || cleanStatusPeg === "PPPK" || cleanStatusPeg === "PPPK PW" || cleanStatusPeg.includes("PPPK");
    if (isNipRequired && nipClean.length !== 18) {
      return {
        success: false,
        message: `NIP untuk ${cleanStatusPeg} harus terdiri dari 18 digit angka murni tanpa spasi!`
      };
    }

    if (!noWaClean || noWaClean.length < 10) {
      return {
        success: false,
        message: "Nomor WhatsApp harus angka murni tanpa spasi dan minimal 10 digit!"
      };
    }

    // 4b. Proteksi Anti-Duplikat Peserta per Kegiatan (NIP 18 digit jika ada + Nomor WhatsApp)
    const normalizeWaForCompare_ = (raw) => {
      let d = String(raw || "").replace(/[^0-9]/g, "");
      if (d.startsWith("62")) d = "0" + d.slice(2);
      else if (d.startsWith("8")) d = "0" + d;
      return d;
    };
    const waCompare = normalizeWaForCompare_(noWaClean);
    const ss = getSpreadsheet_();
    let sheet = ss.getSheetByName(SHEET_PESERTA);
    if (!sheet) {
      ensureDatabaseReady_();
      sheet = ss.getSheetByName(SHEET_PESERTA);
    }
    if (sheet && sheet.getLastRow() > 1) {
      const targetEventLower = String(settings.NAMA_KEGIATAN || "").trim().toLowerCase();
      const existingRows = sheet.getDataRange().getValues();
      for (let r = 1; r < existingRows.length; r++) {
        const rowEv = String(existingRows[r][2] || "").trim().toLowerCase();
        if (rowEv !== targetEventLower) continue;

        const rowRegId = String(existingRows[r][1] || "-").trim();
        const rowNama = String(existingRows[r][7] || "-").trim();
        const rowNip = String(existingRows[r][9] || "").replace(/[^0-9]/g, "");
        const rowWa = normalizeWaForCompare_(existingRows[r][16]);

        if (nipClean.length === 18 && rowNip === nipClean) {
          return {
            success: false,
            isDuplicate: true,
            message: `NIP ${nipClean} sudah terdaftar pada kegiatan "${settings.NAMA_KEGIATAN}" (a.n. ${rowNama}, ID: ${rowRegId}). Jika ada perbaikan data, silakan hubungi panitia.`
          };
        }
        if (waCompare && rowWa && rowWa === waCompare) {
          return {
            success: false,
            isDuplicate: true,
            message: `Nomor WhatsApp ${noWaClean} sudah terdaftar pada kegiatan "${settings.NAMA_KEGIATAN}" (a.n. ${rowNama}, ID: ${rowRegId}). Gunakan nomor WhatsApp masing-masing peserta, atau hubungi panitia jika ada perbaikan data.`
          };
        }
      }
    }

    // Penyesuaian Golongan & Pangkat (Khusus PPPK PW tidak memiliki pangkat & golongan)
    let finalGolongan = formData.golongan || "-";
    let finalPangkat = formData.pangkat || "-";
    if (cleanStatusPeg === "PPPK PW" || cleanStatusPeg.includes("PW") || cleanStatusPeg.includes("PARUH WAKTU")) {
      finalGolongan = "-";
      finalPangkat = "-";
    }

    // Adaptasi modul dinamis
    const jenisKelaminFinal = settings.MODUL_GENDER === "ON" ? (formData.jenisKelamin || "-") : "-";
    const ukuranKaosFinal = settings.MODUL_KAOS === "ON" ? (formData.ukuranKaos || "-") : "-";
    const panjangLenganFinal = (settings.MODUL_KAOS === "ON" && settings.MODUL_LENGAN === "ON") ? (formData.panjangLengan || "-") : "-";
    
    let riwayatPenyakitFinal = "-";
    if (settings.MODUL_KESEHATAN === "ON") {
      riwayatPenyakitFinal = (formData.riwayatPenyakit && String(formData.riwayatPenyakit).trim().toLowerCase() !== "tidak ada")
        ? String(formData.riwayatPenyakit).trim()
        : "Tidak Ada";
    }

    let kontakNamaFinal = "-";
    let kontakHpFinal = "-";
    if (settings.MODUL_KONTAK_DARURAT === "ON") {
      kontakNamaFinal = formData.kontakDaruratNama || "-";
      kontakHpFinal = kontakDaruratHpClean ? "'" + kontakDaruratHpClean : "-";
    }

    const now = new Date();
    const timestamp = Utilities.formatDate(now, Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm:ss");

    // 5. Generate Collision-Proof Unique ID
    const datePrefix = "REG-" + Utilities.formatDate(now, Session.getScriptTimeZone() || "GMT+7", "yyMMdd") + "-";
    let regId = "";
    const existingIds = new Set();
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const idValues = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
      idValues.forEach(row => {
        if (row[0]) existingIds.add(String(row[0]).trim());
      });
    }

    // Karakter alfanumerik non-ambigu (tanpa 0, O, 1, I)
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let attempts = 0;
    do {
      let code = "";
      for (let c = 0; c < 5; c++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      regId = datePrefix + code;
      attempts++;
    } while (existingIds.has(regId) && attempts < 100);

    // 6. Sanitasi Formula Injection (CWE-1236)
    const sanitizeFormula = (val) => {
      if (val === null || val === undefined) return "-";
      const s = String(val).trim();
      if (!s) return "-";
      const firstChar = s.charAt(0);
      if (firstChar === "=" || firstChar === "+" || firstChar === "-" || firstChar === "@") {
        return "'" + s;
      }
      return s;
    };

    const newRow = [
      timestamp,
      regId,
      settings.NAMA_KEGIATAN,
      sanitizeFormula(formData.namaSekolah),
      "'" + (formData.npsn || "-"),
      formData.statusSekolah || "-",
      formData.kecamatan || "-",
      sanitizeFormula(formData.namaLengkap),
      cleanStatusPeg,
      nipClean ? "'" + nipClean : "-",
      finalGolongan,
      finalPangkat,
      sanitizeFormula(finalJabatan),
      jenisKelaminFinal,
      ukuranKaosFinal,
      panjangLenganFinal,
      "'" + noWaClean,
      sanitizeFormula(riwayatPenyakitFinal),
      sanitizeFormula(kontakNamaFinal),
      kontakHpFinal,
      String(settings.MODUL_ETICKET_PRESENSI || "ON").toUpperCase() === "OFF" ? "HADIR" : "BELUM HADIR",
      "-",
      sanitizeFormula(finalMapel)
    ];

    sheet.appendRow(newRow);

    return {
      success: true,
      regId: regId,
      noUrut: noUrut,
      message: "Pendaftaran berhasil disimpan!",
      data: {
        regId: regId,
        noUrut: noUrut,
        idKegiatan: settings.ID_KEGIATAN || "EVT-01",
        namaKegiatan: settings.NAMA_KEGIATAN,
        subKegiatan: settings.SUB_KEGIATAN || "",
        namaLengkap: formData.namaLengkap,
        namaSekolah: formData.namaSekolah,
        npsn: formData.npsn || "-",
        statusSekolah: formData.statusSekolah || "-",
        kecamatan: formData.kecamatan || "-",
        statusKepegawaian: cleanStatusPeg,
        nip: nipClean || "-",
        golongan: finalGolongan,
        pangkat: finalPangkat,
        jabatan: formData.jabatan || "-",
        jenisKelamin: jenisKelaminFinal,
        ukuranKaos: ukuranKaosFinal,
        panjangLengan: panjangLenganFinal,
        noWa: noWaClean,
        tanggalPelaksanaan: settings.TANGGAL_PELAKSANAAN || "Menyesuaikan Jadwal Panitia",
        lokasiKegiatan: settings.LOKASI_KEGIATAN || "Kabupaten Karanganyar",
        modulEticket: settings.MODUL_ETICKET_PRESENSI || "ON",
        modulEticketPresensi: settings.MODUL_ETICKET_PRESENSI || "ON",
        modulBiodata: settings.MODUL_BIODATA || "ON",
        modulWaGroup: settings.MODUL_WA_GROUP || "OFF",
        linkWaGroup: settings.LINK_WA_GROUP || "",
        timestamp: timestamp
      }
    };
  } catch (error) {
    Logger.log("Error submitRegistration: " + error.toString());
    return {
      success: false,
      message: "Gagal menyimpan pendaftaran: " + error.message
    };
  } finally {
    if (hasLock) {
      try { lock.releaseLock(); } catch (e) {}
    }
  }
}

/**
 * --------------------------------------------------------------------------
 * 4.1 PENCARIAN PESERTA UNTUK CETAK / UNDUH BIODATA RESMI (PDF A4)
 * --------------------------------------------------------------------------
 */
function searchParticipantForBiodata(query, targetEventIdOrName) {
  try {
    const cleanQ = String(query || "").trim().toLowerCase();
    if (!cleanQ || cleanQ.length < 3) {
      return { success: false, message: "Ketik minimal 3 karakter (NIP, No HP/WA, Nama, atau ID Registrasi) untuk mencari data." };
    }

    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_PESERTA);
    if (!sheet) return { success: true, participants: [] };

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, participants: [] };

    const headerRow = data[0].map(h => String(h).trim().toLowerCase());
    const hasKegiatanCol = headerRow.includes("nama kegiatan");
    const idxMapel = headerRow.findIndex(h => h === "mapel");
    const offset = hasKegiatanCol ? 1 : 0;

    const matches = [];
    const qDigitsOnly = cleanQ.replace(/[^0-9]/g, "");

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowKeg = hasKegiatanCol ? String(row[2] || "-").trim() : "";
      const regId = String(row[1] || "").trim();
      const namaSekolah = String(row[2 + offset] || "-").trim();
      const namaLengkap = String(row[6 + offset] || "-").trim();
      const nip = String(row[8 + offset] || "-").replace(/^'/, "").trim();
      const golongan = String(row[9 + offset] || "-").trim();
      const pangkat = String(row[10 + offset] || "-").trim();
      const jabatan = String(row[11 + offset] || "-").trim();
      const noWa = String(row[hasKegiatanCol ? 16 : 14] || "-").replace(/^'/, "").trim();
      const noWaDigits = noWa.replace(/[^0-9]/g, "");
      let mapelVal = idxMapel !== -1 ? String(row[idxMapel] || "-").trim() : "-";
      if ((!mapelVal || mapelVal === "-") && jabatan.toLowerCase().startsWith("guru ")) {
        mapelVal = jabatan.slice(5).trim();
      }

      // Pencocokan fleksibel (NIP, No WA/HP, Nama Lengkap, atau ID Registrasi)
      const isMatch = (
        (nip && nip !== "-" && nip.toLowerCase().includes(cleanQ)) ||
        (qDigitsOnly.length >= 4 && noWaDigits.includes(qDigitsOnly)) ||
        (namaLengkap && namaLengkap.toLowerCase().includes(cleanQ)) ||
        (regId && regId.toLowerCase().includes(cleanQ))
      );

      if (isMatch) {
        matches.push({
          regId: regId,
          namaKegiatan: rowKeg,
          namaLengkap: namaLengkap,
          nip: nip,
          pangkat: pangkat,
          golongan: golongan,
          namaSekolah: namaSekolah,
          jabatan: jabatan,
          mapel: mapelVal,
          noWa: noWa
        });

        if (matches.length >= 10) break;
      }
    }

    // Hanya ambil data master kegiatan jika ada peserta yang cocok ditemukan
    if (matches.length > 0) {
      const allEvents = getAllEventsForAdminInternal_();
      const eventMap = {};
      allEvents.forEach(ev => {
        if (ev.namaKegiatan) eventMap[ev.namaKegiatan.toLowerCase().trim()] = ev;
        if (ev.idKegiatan) eventMap[ev.idKegiatan.toLowerCase().trim()] = ev;
      });

      matches.forEach(p => {
        const evData = eventMap[(p.namaKegiatan || "").toLowerCase().trim()] || {};
        p.namaKegiatan = p.namaKegiatan || evData.namaKegiatan || "Kegiatan Kedinasan";
        p.tanggalPelaksanaan = evData.tanggalPelaksanaan || "-";
        p.lokasiKegiatan = evData.lokasiKegiatan || "Kabupaten Karanganyar";
      });
    }

    return {
      success: true,
      query: query,
      totalFound: matches.length,
      participants: matches
    };
  } catch (err) {
    Logger.log("Error searchParticipantForBiodata: " + err.toString());
    return { success: false, message: "Terjadi kesalahan pencarian data: " + err.toString() };
  }
}

/**
 * --------------------------------------------------------------------------
 * 5. DASHBOARD REKAP, LOGISTIK & LAPORAN SEKOLAH BELUM DAFTAR
 * --------------------------------------------------------------------------
 */
function getAdminDashboardData(pin, targetEventIdOrName) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }

  try {
    ensureDatabaseReady_();
    let settings = getAppSettings();
    const allEvents = getAllEventsForAdminInternal_();

    let selectedEvent = null;
    if (targetEventIdOrName) {
      selectedEvent = allEvents.find(ev => ev.idKegiatan === targetEventIdOrName || ev.namaKegiatan.toLowerCase() === String(targetEventIdOrName).toLowerCase());
    }
    if (!selectedEvent && allEvents.length > 0) {
      selectedEvent = allEvents.find(ev => ev.statusForm === "BUKA") || allEvents[0];
    }

    if (selectedEvent) {
      settings = {
        ...settings,
        ID_KEGIATAN: selectedEvent.idKegiatan,
        NAMA_KEGIATAN: selectedEvent.namaKegiatan,
        SUB_KEGIATAN: selectedEvent.subKegiatan,
        STATUS_FORM: selectedEvent.statusForm,
        KUOTA_PER_SEKOLAH: selectedEvent.kuotaPerSekolah,
        MODUL_KAOS: selectedEvent.modulKaos,
        MODUL_LENGAN: selectedEvent.modulLengan,
        MODUL_GENDER: selectedEvent.modulGender,
        MODUL_KONTAK_DARURAT: selectedEvent.modulKontakDarurat,
        MODUL_KESEHATAN: selectedEvent.modulKesehatan,
        MODUL_ETICKET_PRESENSI: selectedEvent.modulEticketPresensi,
        MODUL_BIODATA: selectedEvent.modulBiodata || "ON",
        MODUL_JALUR_SMP: selectedEvent.modulJalurSmp || "ON",
        MODUL_JALUR_OPD: selectedEvent.modulJalurOpd || "ON",
        MODUL_MAPEL: selectedEvent.modulMapel || "OFF",
        DAFTAR_MAPEL: selectedEvent.daftarMapel || [],
        MODUL_WA_GROUP: selectedEvent.modulWaGroup || "OFF",
        LINK_WA_GROUP: selectedEvent.linkWaGroup || "",
        TANGGAL_PELAKSANAAN: selectedEvent.tanggalPelaksanaan,
        LOKASI_KEGIATAN: selectedEvent.lokasiKegiatan,
        MODUL_SERTIFIKAT: selectedEvent.modulSertifikat || "OFF",
        STATUS_UNDUH_SERTIFIKAT: selectedEvent.statusUnduhSertifikat || "KUNCI",
        KRITERIA_UNDUH_SERTIFIKAT: selectedEvent.kriteriaUnduhSertifikat || "HADIR",
        ORIENTASI_SERTIFIKAT: selectedEvent.orientasiSertifikat || "LANDSCAPE",
        NOMOR_SERTIFIKAT: selectedEvent.nomorSertifikat || "",
        BLANKO_DEPAN_ID: selectedEvent.blankoDepanId || "",
        BLANKO_BELAKANG_ID: selectedEvent.blankoBelakangId || "",
        LAYOUT_SERTIFIKAT: selectedEvent.layoutSertifikat || getDefaultCertificateLayout_()
      };
    } else {
      settings = {
        ...settings,
        ID_KEGIATAN: "",
        NAMA_KEGIATAN: "Belum Ada Kegiatan",
        SUB_KEGIATAN: "Silakan buat kegiatan baru di tab Kelola Multi-Kegiatan",
        STATUS_FORM: "TUTUP",
        KUOTA_PER_SEKOLAH: "0",
        MODUL_KAOS: "OFF",
        MODUL_LENGAN: "OFF",
        TANGGAL_PELAKSANAAN: "-",
        LOKASI_KEGIATAN: "-"
      };
    }

    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_PESERTA);
    const data = sheet ? sheet.getDataRange().getValues() : [];

    const stats = {
      total: 0,
      gender: { L: 0, P: 0 },
      kaos: { S: 0, M: 0, L: 0, XL: 0, XXL: 0, "3XL": 0, "4XL": 0, lenganPendek: 0, lenganPanjang: 0 },
      kaosGender: {
        L: { S: 0, M: 0, L: 0, XL: 0, XXL: 0, "3XL": 0, "4XL": 0, lenganPendek: 0, lenganPanjang: 0, total: 0 },
        P: { S: 0, M: 0, L: 0, XL: 0, XXL: 0, "3XL": 0, "4XL": 0, lenganPendek: 0, lenganPanjang: 0, total: 0 }
      },
      kepegawaian: { PNS: 0, PPPK: 0, "PPPK PW": 0, "Non ASN": 0 },
      kepegawaianGender: {
        PNS: { L: 0, P: 0 },
        PPPK: { L: 0, P: 0 },
        "PPPK PW": { L: 0, P: 0 },
        "Non ASN": { L: 0, P: 0 }
      },
      golongan: {},
      golonganPNS: {},
      golonganPPPK: {},
      mapel: {},
      catatanMedisCount: 0,
      kehadiran: { hadir: 0, belumHadir: 0 }
    };

    const participants = [];
    const registeredSchoolCounter = {};

    if (data.length > 1) {
      const headerRow = data[0].map(h => String(h).trim().toLowerCase());
      const hasKegiatanCol = headerRow.includes("nama kegiatan");
      const idxHadir = headerRow.findIndex(h => h.includes("status kehadiran") || h.includes("kehadiran"));
      const idxWaktuHadir = headerRow.findIndex(h => h.includes("waktu hadir") || h.includes("jam hadir"));
      const idxMapel = headerRow.findIndex(h => h === "mapel");

      for (let i = 1; i < data.length; i++) {
        const row = data[i];

        // Format row adaptif (22 kolom, 20 kolom atau 18 kolom)
        let rowKeg = hasKegiatanCol ? String(row[2] || "-") : settings.NAMA_KEGIATAN;
        
        // Filter per kegiatan yang dipilih
        if (settings.NAMA_KEGIATAN && rowKeg.trim().toLowerCase() !== settings.NAMA_KEGIATAN.trim().toLowerCase()) {
          continue;
        }

        const offset = hasKegiatanCol ? 1 : 0;
        const isEticketOff = String(settings.MODUL_ETICKET_PRESENSI || "ON").toUpperCase() === "OFF";
        const statusHadirVal = isEticketOff
          ? "HADIR"
          : (idxHadir !== -1 ? String(row[idxHadir] || "BELUM HADIR").trim().toUpperCase() : String(row[hasKegiatanCol ? 20 : 18] || "BELUM HADIR").trim().toUpperCase());
        const waktuHadirVal = idxWaktuHadir !== -1 ? String(row[idxWaktuHadir] || "-").trim() : String(row[hasKegiatanCol ? 21 : 19] || "-").trim();

        if (statusHadirVal === "HADIR") {
          stats.kehadiran.hadir++;
        } else {
          stats.kehadiran.belumHadir++;
        }

        const participant = {
          rowNumber: i + 1,
          timestamp: row[0] ? Utilities.formatDate(new Date(row[0]), Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm") : "-",
          regId: String(row[1] || "-"),
          namaKegiatan: rowKeg,
          namaSekolah: String(row[2 + offset] || "-"),
          npsn: String(row[3 + offset] || "-").replace(/^'/, ""),
          statusSekolah: String(row[4 + offset] || "-"),
          kecamatan: String(row[5 + offset] || "-"),
          namaLengkap: String(row[6 + offset] || "-"),
          statusKepegawaian: String(row[7 + offset] || "-"),
          nip: String(row[8 + offset] || "-").replace(/^'/, ""),
          golongan: String(row[9 + offset] || "-"),
          pangkat: String(row[10 + offset] || "-"),
          jabatan: String(row[11 + offset] || "-"),
          jenisKelamin: String(row[12 + offset] || "-"),
          ukuranKaos: String(row[13 + offset] || "-"),
          panjangLengan: hasKegiatanCol ? String(row[15] || "-") : "-",
          noWa: String(row[hasKegiatanCol ? 16 : 14] || "-").replace(/^'/, ""),
          riwayatPenyakit: String(row[hasKegiatanCol ? 17 : 15] || "-"),
          kontakDaruratNama: String(row[hasKegiatanCol ? 18 : 16] || "-"),
          kontakDaruratHp: String(row[hasKegiatanCol ? 19 : 17] || "-").replace(/^'/, ""),
          statusKehadiran: statusHadirVal,
          waktuHadir: waktuHadirVal,
          mapel: (idxMapel !== -1 && row[idxMapel]) ? String(row[idxMapel]).trim() : (String(row[11 + offset] || "").trim().toLowerCase().startsWith("guru ") ? String(row[11 + offset]).trim().slice(5).trim() : "-")
        };

        if (participant.mapel && participant.mapel !== "-") {
          stats.mapel[participant.mapel] = (stats.mapel[participant.mapel] || 0) + 1;
        }

        participants.push(participant);
        stats.total++;

        // Hitung kuota sekolah (khusus SMP / bukan Unit Kerja Lain)
        const isUnitLain = (participant.npsn === "-" || String(participant.statusSekolah || "").toLowerCase().includes("unit kerja") || String(participant.statusSekolah || "").toLowerCase().includes("lain"));
        if (!isUnitLain) {
          const keySchool = participant.npsn && participant.npsn !== "-" ? participant.npsn : participant.namaSekolah.toLowerCase();
          registeredSchoolCounter[keySchool] = (registeredSchoolCounter[keySchool] || 0) + 1;
        }

        // Gender
        const isL = participant.jenisKelamin === "Laki-laki";
        const isP = participant.jenisKelamin === "Perempuan";
        if (isL) stats.gender.L++;
        else if (isP) stats.gender.P++;

        // Kaos Total & per Gender
        const sz = participant.ukuranKaos;
        if (stats.kaos.hasOwnProperty(sz)) stats.kaos[sz]++;
        else if (sz && sz !== "-") stats.kaos[sz] = 1;

        if (participant.panjangLengan === "Lengan Pendek") stats.kaos.lenganPendek++;
        else if (participant.panjangLengan === "Lengan Panjang") stats.kaos.lenganPanjang++;

        const targetKaosGender = isL ? stats.kaosGender.L : (isP ? stats.kaosGender.P : null);
        if (targetKaosGender) {
          if (sz && sz !== "-") {
            if (targetKaosGender.hasOwnProperty(sz)) targetKaosGender[sz]++;
            else targetKaosGender[sz] = 1;
            targetKaosGender.total++;
          }
          if (participant.panjangLengan === "Lengan Pendek") targetKaosGender.lenganPendek++;
          else if (participant.panjangLengan === "Lengan Panjang") targetKaosGender.lenganPanjang++;
        }

        // Kepegawaian Total & per Gender
        const stPeg = participant.statusKepegawaian;
        if (stats.kepegawaian.hasOwnProperty(stPeg)) stats.kepegawaian[stPeg]++;
        else if (stPeg && stPeg !== "-") stats.kepegawaian[stPeg] = 1;

        if (stats.kepegawaianGender && stats.kepegawaianGender[stPeg]) {
          if (isL) stats.kepegawaianGender[stPeg].L++;
          else if (isP) stats.kepegawaianGender[stPeg].P++;
        }

        // Golongan
        if (participant.golongan && participant.golongan !== "-") {
          const gol = participant.golongan;
          stats.golongan[gol] = (stats.golongan[gol] || 0) + 1;
          if (participant.statusKepegawaian === "PNS") {
            stats.golonganPNS[gol] = (stats.golonganPNS[gol] || 0) + 1;
          } else if (participant.statusKepegawaian === "PPPK") {
            stats.golonganPPPK[gol] = (stats.golonganPPPK[gol] || 0) + 1;
          }
        }

        // Catatan Medis
        const rw = participant.riwayatPenyakit.trim().toLowerCase();
        if (rw && rw !== "-" && rw !== "tidak ada" && rw !== "sehat" && rw !== "nihil") {
          stats.catatanMedisCount++;
        }
      }
    }

    // Ambil Master Sekolah untuk Menghitung Kuota Sekolah Belum Mendaftar
    const kuotaStr = String(settings.KUOTA_PER_SEKOLAH || "1").toLowerCase().trim();
    const isBebas = kuotaStr === "bebas" || kuotaStr === "0";
    const maxKuota = isBebas ? 999 : parseInt(kuotaStr, 10) || 1;

    const allSchools = getSchoolList();
    const unregisteredSchools = [];

    allSchools.forEach(sch => {
      const registeredCount = registeredSchoolCounter[sch.npsn] || registeredSchoolCounter[sch.nama.toLowerCase()] || 0;
      if (registeredCount < maxKuota) {
        unregisteredSchools.push({
          ...sch,
          terdaftar: registeredCount,
          sisaKuota: maxKuota - registeredCount
        });
      }
    });

    return {
      success: true,
      settings: settings,
      allEvents: allEvents,
      stats: stats,
      participants: participants,
      unregisteredSchools: unregisteredSchools,
      masterSekolah: allSchools,
      totalMasterSekolah: allSchools.length
    };
  } catch (error) {
    Logger.log("Error getAdminDashboardData: " + error.toString());
    return {
      success: false,
      message: "Gagal memuat data panitia: " + error.message
    };
  }
}

/**
 * --------------------------------------------------------------------------
 * 6. HAPUS DATA PESERTA
 * --------------------------------------------------------------------------
 */
function deleteParticipant(regId, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  if (!regId) {
    return { success: false, message: "ID Registrasi tidak valid." };
  }

  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    try {
      hasLock = lock.tryLock(10000);
    } catch (e) {
      hasLock = false;
    }

    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_PESERTA);
    if (!sheet) return { success: false, message: "Sheet Data_Peserta tidak ditemukan." };

    const data = sheet.getDataRange().getValues();
    const cleanRegId = String(regId).trim();
    let deletedRow = -1;
    let deletedName = "";
    let deletedSchool = "";

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][1]).trim() === cleanRegId) {
        deletedRow = i + 1;
        deletedSchool = String(data[i][3] || data[i][2]);
        deletedName = String(data[i][7] || data[i][6]);
        break;
      }
    }

    if (deletedRow > 0) {
      sheet.deleteRow(deletedRow);
      return {
        success: true,
        message: `Data peserta "${deletedName}" dari ${deletedSchool} berhasil dihapus.`
      };
    } else {
      return { success: false, message: `Data dengan ID ${cleanRegId} tidak ditemukan di database.` };
    }
  } catch (error) {
    Logger.log("Error deleteParticipant: " + error.toString());
    return { success: false, message: "Gagal menghapus data: " + error.message };
  } finally {
    if (hasLock) {
      try { lock.releaseLock(); } catch (e) {}
    }
  }
}

/**
 * Memperbarui data biodata peserta oleh Panitia (Portal Marshal)
 */
function updateParticipantData(participantData, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  const p = participantData || {};
  const cleanRegId = String(p.regId || "").trim();
  if (!cleanRegId) {
    return { success: false, message: "ID Registrasi tidak valid." };
  }

  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    try {
      hasLock = lock.tryLock(10000);
    } catch (e) {
      hasLock = false;
    }

    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_PESERTA);
    if (!sheet) return { success: false, message: "Sheet Data_Peserta tidak ditemukan." };

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: false, message: "Data peserta kosong." };

    const headerRow = data[0].map(h => String(h).trim().toLowerCase());
    const hasKegiatanCol = headerRow.includes("nama kegiatan");
    const offset = hasKegiatanCol ? 1 : 0;

    let targetRow = -1;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][1]).trim() === cleanRegId) {
        targetRow = i + 1;
        break;
      }
    }

    if (targetRow === -1) {
      return { success: false, message: `Peserta dengan ID ${cleanRegId} tidak ditemukan.` };
    }

    const rowArr = data[targetRow - 1];
    const cleanVal = (v, fallback) => {
      const s = String(v !== undefined && v !== null ? v : fallback).trim();
      return s || "-";
    };
    const sanitizeFormula = (val) => {
      const s = String(val || "").trim();
      if (/^[=+\-@]/.test(s)) return "'" + s;
      return s;
    };

    const namaLengkap = sanitizeFormula(cleanVal(p.namaLengkap, rowArr[6 + offset]));
    const namaSekolah = sanitizeFormula(cleanVal(p.namaSekolah, rowArr[2 + offset]));
    const npsnClean = String(p.npsn !== undefined ? p.npsn : rowArr[3 + offset]).replace(/^'/, "").trim() || "-";
    const kecamatan = sanitizeFormula(cleanVal(p.kecamatan, rowArr[5 + offset]));
    const statusPeg = sanitizeFormula(cleanVal(p.statusKepegawaian, rowArr[7 + offset]));
    const nipClean = String(p.nip !== undefined ? p.nip : rowArr[8 + offset]).replace(/^'/, "").trim() || "-";
    const golongan = sanitizeFormula(cleanVal(p.golongan, rowArr[9 + offset]));
    const pangkat = sanitizeFormula(cleanVal(p.pangkat, rowArr[10 + offset]));
    const jabatan = sanitizeFormula(cleanVal(p.jabatan, rowArr[11 + offset]));
    const jenisKelamin = sanitizeFormula(cleanVal(p.jenisKelamin, rowArr[12 + offset]));
    const ukuranKaos = sanitizeFormula(cleanVal(p.ukuranKaos, rowArr[13 + offset]));
    const panjangLengan = hasKegiatanCol ? sanitizeFormula(cleanVal(p.panjangLengan, rowArr[15])) : "-";
    const noWaClean = String(p.noWa !== undefined ? p.noWa : rowArr[hasKegiatanCol ? 16 : 14]).replace(/^'/, "").trim() || "-";

    sheet.getRange(targetRow, 2 + offset + 1).setValue(namaSekolah);
    sheet.getRange(targetRow, 3 + offset + 1).setValue(npsnClean !== "-" ? "'" + npsnClean : "-");
    sheet.getRange(targetRow, 5 + offset + 1).setValue(kecamatan);
    sheet.getRange(targetRow, 6 + offset + 1).setValue(namaLengkap);
    sheet.getRange(targetRow, 7 + offset + 1).setValue(statusPeg);
    sheet.getRange(targetRow, 8 + offset + 1).setValue(nipClean !== "-" ? "'" + nipClean : "-");
    sheet.getRange(targetRow, 9 + offset + 1).setValue(golongan);
    sheet.getRange(targetRow, 10 + offset + 1).setValue(pangkat);
    sheet.getRange(targetRow, 11 + offset + 1).setValue(jabatan);
    sheet.getRange(targetRow, 12 + offset + 1).setValue(jenisKelamin);
    sheet.getRange(targetRow, 13 + offset + 1).setValue(ukuranKaos);
    if (hasKegiatanCol) {
      sheet.getRange(targetRow, 16).setValue(panjangLengan);
      sheet.getRange(targetRow, 17).setValue(noWaClean !== "-" ? "'" + noWaClean : "-");
    } else {
      sheet.getRange(targetRow, 15).setValue(noWaClean !== "-" ? "'" + noWaClean : "-");
    }

    return {
      success: true,
      message: `Biodata peserta "${namaLengkap}" berhasil diperbarui.`
    };
  } catch (err) {
    Logger.log("Error updateParticipantData: " + err.toString());
    return { success: false, message: "Gagal memperbarui biodata peserta: " + err.message };
  } finally {
    if (hasLock) {
      try { lock.releaseLock(); } catch (e) {}
    }
  }
}

/**
 * --------------------------------------------------------------------------
 * 7. ARSIP & GANTI KEGIATAN (RESET KE "KEGIATAN BIDANG SMP")
 * --------------------------------------------------------------------------
 */
function archiveAndResetEvent(pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }

  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    try {
      hasLock = lock.tryLock(15000);
    } catch (e) {
      hasLock = false;
    }
    if (!hasLock) {
      return { success: false, message: "Server sedang sibuk, silakan coba beberapa saat lagi." };
    }

    const ss = getSpreadsheet_();
    const sheetPeserta = ss.getSheetByName(SHEET_PESERTA);
    if (!sheetPeserta) {
      return { success: false, message: "Sheet Data_Peserta tidak ditemukan." };
    }

    const lastRow = sheetPeserta.getLastRow();
    const lastCol = sheetPeserta.getLastColumn();

    // Pencegahan Arsip Kosong: Jangan buat sheet baru jika tidak ada data peserta
    if (lastRow <= 1) {
      return {
        success: false,
        message: "Database saat ini masih kosong (belum ada peserta terdaftar). Tidak ada data kegiatan yang perlu diarsipkan."
      };
    }

    const settings = getAppSettings();
    const rawKegiatan = String(settings.NAMA_KEGIATAN || "Kegiatan").trim();

    // Sanitasi karakter dilarang Google Sheets: : \ / ? * [ ] dan batasi panjang nama sheet
    const cleanKegiatan = rawKegiatan.replace(/[:\/?*\[\]]/g, "_").trim().substring(0, 80);

    // Format penamaan sheet: Arsip_[NamaKegiatan] (tanpa tanggal). Jika sama, gunakan _v2, _v3, dst.
    const baseArchiveName = "Arsip_" + cleanKegiatan;
    let finalArchiveName = baseArchiveName;
    let version = 1;

    while (ss.getSheetByName(finalArchiveName)) {
      version++;
      finalArchiveName = baseArchiveName.substring(0, 95 - String(version).length) + "_v" + version;
    }

    // Salin seluruh isi Data_Peserta ke Sheet Arsip Baru
    const allData = sheetPeserta.getRange(1, 1, lastRow, lastCol).getValues();
    const newArchiveSheet = ss.insertSheet(finalArchiveName);
    newArchiveSheet.getRange(1, 1, lastRow, lastCol).setValues(allData);

    // Beri warna pembeda pada header sheet arsip
    newArchiveSheet.getRange(1, 1, 1, lastCol).setFontWeight("bold").setBackground("#ea580c").setFontColor("#ffffff");
    try { newArchiveSheet.autoResizeColumns(1, Math.min(lastCol, 20)); } catch (e) {}

    // Kosongkan baris data di Data_Peserta (sisakan baris 1 header)
    sheetPeserta.deleteRows(2, lastRow - 1);

    // Update NAMA_KEGIATAN menjadi "KEGIATAN BIDANG SMP" dan STATUS_FORM menjadi "TUTUP" pada sheet Config
    let sheetConfig = ss.getSheetByName(SHEET_CONFIG);
    if (sheetConfig) {
      const cfgData = sheetConfig.getDataRange().getValues();
      let keyKegiatanFound = false;
      let keyStatusFound = false;
      for (let i = 1; i < cfgData.length; i++) {
        const k = String(cfgData[i][0]).trim();
        if (k === "NAMA_KEGIATAN") {
          sheetConfig.getRange(i + 1, 2).setValue("KEGIATAN BIDANG SMP");
          keyKegiatanFound = true;
        } else if (k === "STATUS_FORM") {
          sheetConfig.getRange(i + 1, 2).setValue("TUTUP");
          keyStatusFound = true;
        }
      }
      if (!keyKegiatanFound) {
        sheetConfig.appendRow(["NAMA_KEGIATAN", "KEGIATAN BIDANG SMP", "Pengaturan NAMA_KEGIATAN"]);
      }
      if (!keyStatusFound) {
        sheetConfig.appendRow(["STATUS_FORM", "TUTUP", "Pengaturan STATUS_FORM"]);
      }
    }

    return {
      success: true,
      archiveSheetName: finalArchiveName,
      newEventName: "KEGIATAN BIDANG SMP",
      statusForm: "TUTUP",
      message: `Data kegiatan lama berhasil dipindahkan ke sheet "${finalArchiveName}". Judul kegiatan direset menjadi "KEGIATAN BIDANG SMP" dan status formulir otomatis DITUTUP sampai kegiatan baru diaktifkan.`
    };
  } catch (err) {
    Logger.log("Error archiveAndResetEvent: " + err.toString());
    return { success: false, message: "Gagal memproses arsip dan reset: " + err.message };
  } finally {
    if (hasLock) {
      try { lock.releaseLock(); } catch (e) {}
    }
  }
}

/**
 * --------------------------------------------------------------------------
 * 8. ASISTEN JEMPROT AI (TANYA JAWAB SEPUTAR DATA KEGIATAN AKTIF)
 * --------------------------------------------------------------------------
 */

/**
 * Ambil Gemini API Key dari Script Properties atau Config Sheet
 */
function getGeminiApiKey_() {
  try {
    const propKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
    if (propKey && propKey.trim()) return propKey.trim();
  } catch (e) {}

  try {
    const ss = getSpreadsheet_();
    const sheetConfig = ss.getSheetByName(SHEET_CONFIG);
    if (sheetConfig) {
      const data = sheetConfig.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).trim().toUpperCase() === "GEMINI_API_KEY") {
          const val = String(data[i][1] || "").trim();
          if (val) return val;
        }
      }
    }
  } catch (e) {}

  return "";
}

/**
 * Tanya Jawab Data Kegiatan Aktif dengan R.A.D.I.T. (Gemini API)
 * Dibatasi secara mutlak (strict grounding) hanya menjawab berdasarkan data peserta & kegiatan aktif.
 */
function askGeminiAboutActiveEvent(question, pin, targetEventIdOrName, chatHistory, speedMode) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }

  const cleanQuestion = String(question || "").trim();
  if (!cleanQuestion) {
    return { success: false, message: "Pertanyaan tidak boleh kosong." };
  }

  const apiKey = getGeminiApiKey_();
  if (!apiKey) {
    return {
      success: false,
      message: "API Key Gemini belum disetel. Silakan masukkan GEMINI_API_KEY pada Properti Skrip (Project Settings) di Google Apps Script."
    };
  }

  try {
    const dashData = getAdminDashboardData(pin, targetEventIdOrName);
    if (!dashData.success) {
      return { success: false, message: "Gagal memuat data kegiatan: " + dashData.message };
    }

    const settings = dashData.settings || {};
    const stats = dashData.stats || {};
    const participants = dashData.participants || [];
    const unregistered = dashData.unregisteredSchools || [];

    // Jika kegiatan dalam mode standby atau belum ada data
    const isStandby = String(settings.NAMA_KEGIATAN || "").trim().toUpperCase() === "KEGIATAN BIDANG SMP";
    if (isStandby && participants.length === 0) {
      return {
        success: true,
        answer: "Saat ini formulir kegiatan sedang dalam status **Standby / Belum Ada Kegiatan Aktif** (Judul: *KEGIATAN BIDANG SMP*). Belum ada data peserta yang terdaftar.",
        modelUsed: "offline-notice"
      };
    }

    // Format ringkas data peserta agar hemat token dan mudah dianalisis R.A.D.I.T.
    const compactParticipants = participants.map((p, idx) => ({
      no: idx + 1,
      regId: p.regId || "-",
      nama: p.namaLengkap,
      instansi: p.namaSekolah,
      kategoriInstansi: p.statusSekolah || "-",
      npsn: p.npsn,
      kecamatan: p.kecamatan,
      statusPeg: p.statusKepegawaian,
      nip: p.nip,
      gol: p.golongan,
      pangkat: p.pangkat,
      jabatan: p.jabatan,
      mapel: p.mapel || "-",
      gender: p.jenisKelamin,
      ukuranKaos: p.ukuranKaos,
      modelLengan: p.panjangLengan,
      noWa: p.noWa,
      catatanKesehatan: p.riwayatPenyakit,
      kontakDarurat: p.kontakDaruratNama ? `${p.kontakDaruratNama} (${p.kontakDaruratHp || '-'})` : "-",
      statusKehadiran: p.statusKehadiran || "BELUM HADIR",
      waktuHadir: p.waktuHadir || "-"
    }));

    const activeEventName = settings.NAMA_KEGIATAN || "Kegiatan Aktif";
    const systemInstruction =
      "Anda adalah R.A.D.I.T. (Robot Asisten Data dan Informasi Terpusat) milik Bidang SMP DISDIKBUD Kabupaten Karanganyar.\n" +
      "Sapaan wajib Anda kepada pengguna/admin adalah 'Bapak/Ibu Panitia'.\n\n" +
      "GAYA BAHASA & KEPRIBADIAN:\n" +
      "1. Berkomunikasilah dengan bahasa Indonesia manusia yang ramah, luwes, hangat, jelas, dan profesional.\n" +
      "2. Anda pintar memahami berbagai gaya bahasa manusia sehari-hari, termasuk kalimat santai, singkatan, maupun typo ringan (contoh: 'yg blm dtg sapa aja?', 'kaos L cewek brp?', 'smp 2 tawangmangu udah daftar blm?', 'tamu opd ada brp?').\n\n" +
      "BATASAN RUANG LINGKUP MUTLAK (HANYA DATA PESERTA KEGIATAN AKTIF):\n" +
      "1. Anda HANYA boleh menjawab pertanyaan yang berkaitan dengan data peserta, sekolah/OPD asal, kehadiran presensi, kuota, dan logistik pada kegiatan yang sedang aktif: '" + activeEventName + "'.\n" +
      "2. Jika Bapak/Ibu Panitia bertanya di luar topik data peserta/kegiatan ini (misalnya pertanyaan umum, berita, resep, curhat, koding, dll.), tolak dengan sangat sopan dan ingatkan bahwa R.A.D.I.T. hanya bertugas membantu informasi data peserta kegiatan '" + activeEventName + "'.\n" +
      "3. Dilarang mengarang atau menebak data yang tidak ada dalam JSON data kegiatan aktif.\n\n" +
      "ATURAN KLARIFIKASI (WAJIB BERTANYA BALIK JIKA TIDAK PAHAM / AMBIGU):\n" +
      "1. Jika kalimat Bapak/Ibu Panitia kurang jelas, terlalu singkat/tidak lengkap, maksudnya membingungkan, atau merujuk pada nama/sekolah yang cocok dengan lebih dari satu data (ambigu), JANGAN menebak-nebak.\n" +
      "2. Bertanyalah balik dengan ramah dan spesifik agar Bapak/Ibu Panitia memperjelas maksudnya (contoh: sebutkan pilihan nama/sekolah yang mirip, atau tanyakan detail apa yang ingin dicek).\n" +
      "3. Gunakan poin (bullet) atau angka yang rapi jika menyajikan daftar peserta/sekolah.\n" +
      "4. Tanggal & waktu saat ini: " + Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "dd MMMM yyyy HH:mm") + " WIB.";

    const contextData = {
      kegiatanAktif: {
        namaKegiatan: settings.NAMA_KEGIATAN || "-",
        subKegiatan: settings.SUB_KEGIATAN || "-",
        tanggalPelaksanaan: settings.TANGGAL_KEGIATAN || "-",
        tempatPelaksanaan: settings.TEMPAT_KEGIATAN || "-",
        kuotaPerSekolah: settings.KUOTA_PER_SEKOLAH || "1",
        statusFormulir: settings.STATUS_FORM || "BUKA"
      },
      ringkasanStatistik: {
        totalPesertaTerdaftar: stats.total,
        rekapKehadiran: stats.kehadiran || { hadir: 0, belumHadir: 0 },
        totalSekolahDiDatabase: dashData.totalMasterSekolah,
        komposisiGender: stats.gender,
        komposisiKepegawaian: stats.kepegawaian,
        rincianGolonganPNS: stats.golonganPNS,
        rincianGolonganPPPK: stats.golonganPPPK,
        rekapUkuranKaos: stats.kaos,
        rekapMapel: stats.mapel || {},
        totalPesertaDenganCatatanKesehatan: stats.catatanMedisCount
      },
      sekolahBelumMemenuhiKuota: unregistered.map(s => ({
        nama: s.nama,
        npsn: s.npsn,
        kecamatan: s.kecamatan,
        terdaftar: s.terdaftar,
        sisaKuota: s.sisaKuota
      })),
      daftarLengkapPeserta: compactParticipants
    };

    const userPrompt =
      "=== DATA RESMI KEGIATAN AKTIF ===\n" +
      JSON.stringify(contextData) + "\n\n" +
      "=== PESAN TERBARU BAPAK/IBU PANITIA ===\n" +
      cleanQuestion;

    return callGeminiAPI_(apiKey, userPrompt, systemInstruction, chatHistory, speedMode);

  } catch (err) {
    Logger.log("Error askGeminiAboutActiveEvent: " + err.toString());
    return { success: false, message: "Terjadi kesalahan internal saat memproses pertanyaan: " + err.message };
  }
}

/**
 * Panggilan REST API ke Google Gemini dengan pilihan mode kecepatan (super_fast, fast, medium)
 */
function callGeminiAPI_(apiKey, promptText, systemInstructionText, chatHistory, speedMode) {
  const mode = String(speedMode || "super_fast").trim().toLowerCase();
  const modelPlanMap = {
    super_fast: [
      { model: "gemini-3.5-flash-lite", thinkingLevel: "minimal" },
      { model: "gemini-2.5-flash-lite", thinkingLevel: null },
      { model: "gemini-3.5-flash", thinkingLevel: "low" }
    ],
    fast: [
      { model: "gemini-3.5-flash-lite", thinkingLevel: "low" },
      { model: "gemini-3.5-flash", thinkingLevel: "low" },
      { model: "gemini-2.5-flash", thinkingLevel: null }
    ],
    medium: [
      { model: "gemini-3.5-flash", thinkingLevel: "medium" },
      { model: "gemini-3.5-flash-lite", thinkingLevel: "medium" },
      { model: "gemini-2.5-flash", thinkingLevel: null }
    ]
  };
  const modelPlan = modelPlanMap[mode] || modelPlanMap.super_fast;
  let lastError = "";

  const contents = [];
  if (Array.isArray(chatHistory) && chatHistory.length > 0) {
    const recentHistory = chatHistory.slice(-10);
    for (const item of recentHistory) {
      if (!item || !item.text) continue;
      const role = item.role === "model" ? "model" : "user";
      contents.push({
        role: role,
        parts: [{ text: String(item.text) }]
      });
    }
  }
  contents.push({
    role: "user",
    parts: [{ text: promptText }]
  });

  for (const cfg of modelPlan) {
    const model = cfg.model;
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const genConfig = {
        temperature: 0.35,
        topP: 0.95
      };
      if (cfg.thinkingLevel) {
        genConfig.thinkingConfig = { thinkingLevel: cfg.thinkingLevel };
      }
      const payload = {
        contents: contents,
        generationConfig: genConfig
      };

      if (systemInstructionText) {
        payload.systemInstruction = {
          parts: [{ text: systemInstructionText }]
        };
      }

      const options = {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      };

      const res = UrlFetchApp.fetch(url, options);
      const code = res.getResponseCode();
      const content = res.getContentText();

      if (code === 200) {
        const json = JSON.parse(content);
        if (json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts) {
          const answer = json.candidates[0].content.parts.map(p => p.text).join("");
          return {
            success: true,
            answer: answer,
            modelUsed: model
          };
        }
      } else {
        Logger.log(`Gemini ${model} gagal (HTTP ${code}): ${content}`);
        lastError = `Model ${model} (HTTP ${code}): ${content}`;
      }
    } catch (e) {
      Logger.log(`Exception saat memanggil model ${model}: ${e.toString()}`);
      lastError = e.message;
    }
  }

  return {
    success: false,
    message: "Gagal mendapatkan respon dari R.A.D.I.T. " + lastError
  };
}

/**
 * --------------------------------------------------------------------------
 * 9. FUNGSI UJI KONEKSI & OTORISASI IZIN UrlFetchApp (Jalankan 1x dari Editor GAS)
 * --------------------------------------------------------------------------
 */
function mintaIzinAksesInternet() {
  // Panggilan langsung tanpa try-catch agar Google Apps Script memicu jendela dialog "Otorisasi Diperlukan"
  const test = UrlFetchApp.fetch("https://www.google.com");
  Logger.log("Izin Akses Internet (UrlFetchApp) Berhasil Diberikan! Kode: " + test.getResponseCode());
  return "Izin Berhasil Diotorisasi!";
}

function testGeminiConnection() {
  const apiKey = getGeminiApiKey_();
  Logger.log("1. Memeriksa API Key: " + (apiKey ? "DITEMUKAN (Panjang: " + apiKey.length + " karakter)" : "TIDAK DITEMUKAN"));
  
  if (!apiKey) {
    Logger.log("Peringatan: GEMINI_API_KEY belum disetel di Script Properties!");
    return "API Key belum disetel di Script Properties";
  }

  Logger.log("2. Mengirim permintaan uji coba ke Google Gemini...");
  const res = callGeminiAPI_(apiKey, "Tes koneksi sistem. Jawab singkat: 'Koneksi Gemini Berhasil Aktif!'", "");
  Logger.log("3. Respon Gemini: " + JSON.stringify(res));
  return res;
}


/**
 * --------------------------------------------------------------------------
 * 10. MODUL SPJ & DOC (Template Manager & Dynamic Document Generator)
 * --------------------------------------------------------------------------
 */

/**
 * Mengambil daftar seluruh template SPJ & Doc yang aktif
 * HANYA membaca file yang benar-benar ada di Google Drive folder SPJ
 */
function getSpjTemplateList(pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }

  try {
    ensureDatabaseReady_();
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_TEMPLATE_SPJ);
    if (!sheet) {
      return { success: true, templates: [] };
    }

    // 1. Ambil seluruh file yang ada saat ini di Google Drive folder SPJ
    const folder = getSpjFolder_();
    if (!folder) {
      return { success: false, message: "Folder Master SPJ di Google Drive tidak dapat diakses." };
    }

    const files = folder.getFiles();
    const driveFiles = [];
    while (files.hasNext()) {
      const f = files.next();
      if (!f.isTrashed()) {
        driveFiles.push(f);
      }
    }

    const driveFileIds = new Set(driveFiles.map(f => f.getId()));

    // 2. Bersihkan sheet Master_Template_SPJ dan isi ulang HANYA dengan file yang aktif di Google Drive
    // Hapus seluruh baris lama dari sheet (kecuali baris header)
    if (sheet.getLastRow() > 1) {
      sheet.deleteRows(2, sheet.getLastRow() - 1);
    }

    // 3. Bentuk daftar template final yang 100% PERSIS dengan isi Google Drive saat ini
    const templates = [];

    driveFiles.forEach(file => {
      const fileId = file.getId();
      const fileName = file.getName();
      const mime = file.getMimeType();
      let ext = fileName.split('.').pop().toLowerCase();

      if (mime === MimeType.GOOGLE_SHEETS) ext = "xlsx";
      else if (mime === MimeType.GOOGLE_DOCS) ext = "docx";

      if (ext !== "xlsx" && ext !== "docx") return;

      const baseName = fileName.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ").trim();
      const cleanDocName = baseName ? (baseName.charAt(0).toUpperCase() + baseName.slice(1)) : fileName;
      const fileSizeKb = Math.round(file.getSize() / 1024) + " KB";
      const now = new Date();
      const dateStr = Utilities.formatDate(file.getLastUpdated() || now, Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm");

      const tplId = "TPL-" + Utilities.formatDate(now, Session.getScriptTimeZone() || "GMT+7", "yyMMdd") + "-" + Math.floor(1000 + Math.random() * 9000);
      const analysis = analyzeSpjWithGemini_(cleanDocName, ext, fileName);

      const newRow = [
        tplId,
        cleanDocName,
        ext.toUpperCase(),
        fileId,
        fileName,
        fileSizeKb,
        dateStr,
        JSON.stringify(analysis),
        "Aktif"
      ];
      sheet.appendRow(newRow);

      templates.push({
        id: tplId,
        namaDokumen: cleanDocName,
        tipeFile: ext.toUpperCase(),
        fileId: fileId,
        namaFileAsli: fileName,
        ukuranFile: fileSizeKb,
        tanggalUpload: dateStr,
        metadata: analysis,
        status: "Aktif"
      });
    });

    return {
      success: true,
      templates: templates,
      folderId: FOLDER_SPJ_ID
    };
  } catch (err) {
    Logger.log("Error getSpjTemplateList: " + err.toString());
    return { success: false, message: "Gagal memuat daftar template: " + err.message };
  }
}

/**
 * Dapatkan Folder Penyimpanan Template SPJ & Doc di Google Drive
 */
function getSpjFolder_() {
  const folderId = FOLDER_SPJ_ID;
  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (e) {
      Logger.log("Peringatan: Gagal akses FOLDER_SPJ_ID: " + e.toString());
    }
  }
  try {
    const existing = DriveApp.getFoldersByName("Templates_SPJ_Bidang_SMP");
    if (existing.hasNext()) {
      return existing.next();
    }
    return DriveApp.createFolder("Templates_SPJ_Bidang_SMP");
  } catch (err) {
    return null;
  }
}

/**
 * Sinkronisasi otomatis file yang ada di Google Drive folder SPJ
 * Hanya menampilkan file yang benar-benar ada di Drive (sinkron penuh)
 */
function syncSpjDriveFolderFiles_(sheet, existingTemplates) {
  try {
    const folder = getSpjFolder_();
    if (!folder) return;

    const files = folder.getFiles();
    const driveFilesMap = new Map();

    while (files.hasNext()) {
      const file = files.next();
      driveFilesMap.set(file.getId(), file);
    }

    const driveFileIds = new Set(driveFilesMap.keys());
    const validTemplates = [];
    const rowsToDelete = [];

    // 1. Verifikasi template yang tercatat di sheet: jika file Drive-nya sudah dihapus/tidak ada, bersihkan dari sheet
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      const fileId = String(data[i][3] || "").trim();
      const tplId = String(data[i][0] || "").trim();
      if (!tplId) continue;

      if (fileId && !fileId.startsWith("SHEET:") && fileId !== "DEFAULT") {
        if (!driveFileIds.has(fileId)) {
          // File di Google Drive sudah dihapus manual oleh admin
          rowsToDelete.push(i + 1);
          deleteTemplateBinaryFromSheet_(tplId);
          continue;
        }
      }
    }

    // Hapus baris dari bawah ke atas agar indeks baris tidak bergeser
    for (let r = rowsToDelete.length - 1; r >= 0; r--) {
      sheet.deleteRow(rowsToDelete[r]);
    }

    // Perbarui array existingTemplates agar bersih dari template yang sudah dihapus
    for (let j = existingTemplates.length - 1; j >= 0; j--) {
      const t = existingTemplates[j];
      if (t.fileId && !t.fileId.startsWith("SHEET:") && t.fileId !== "DEFAULT") {
        if (!driveFileIds.has(t.fileId)) {
          existingTemplates.splice(j, 1);
        }
      }
    }

    // 2. Tambahkan file baru di Google Drive yang belum terdaftar di sheet
    const registeredFileIds = new Set(existingTemplates.map(t => String(t.fileId || "").trim()));

    driveFilesMap.forEach((file, fileId) => {
      if (registeredFileIds.has(fileId)) return;

      const fileName = file.getName();
      const mime = file.getMimeType();
      let ext = fileName.split('.').pop().toLowerCase();
      let isEligible = false;

      if (ext === "xlsx" || ext === "docx") {
        isEligible = true;
      } else if (mime === MimeType.GOOGLE_SHEETS) {
        ext = "xlsx";
        isEligible = true;
      } else if (mime === MimeType.GOOGLE_DOCS) {
        ext = "docx";
        isEligible = true;
      }

      if (!isEligible) return;

      const baseName = fileName.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ").trim();
      const cleanDocName = baseName ? (baseName.charAt(0).toUpperCase() + baseName.slice(1)) : fileName;

      const now = new Date();
      const dateStr = Utilities.formatDate(file.getLastUpdated() || now, Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm");
      const tplId = "TPL-" + Utilities.formatDate(now, Session.getScriptTimeZone() || "GMT+7", "yyMMdd") + "-" + Math.floor(1000 + Math.random() * 9000);
      const fileSizeKb = Math.round(file.getSize() / 1024) + " KB";
      const analysis = analyzeSpjWithGemini_(cleanDocName, ext, fileName);

      const newRow = [
        tplId,
        cleanDocName,
        ext.toUpperCase(),
        fileId,
        fileName,
        fileSizeKb,
        dateStr,
        JSON.stringify(analysis),
        "Aktif"
      ];

      sheet.appendRow(newRow);
      registeredFileIds.add(fileId);

      existingTemplates.push({
        id: tplId,
        namaDokumen: cleanDocName,
        tipeFile: ext.toUpperCase(),
        fileId: fileId,
        namaFileAsli: fileName,
        ukuranFile: fileSizeKb,
        tanggalUpload: dateStr,
        metadata: analysis,
        status: "Aktif"
      });
    });
  } catch (err) {
    Logger.log("Peringatan saat sinkronisasi Drive folder SPJ: " + err.toString());
  }
}

/**
 * Penyimpanan Mandiri Binary Template ke Spreadsheet Database
 * (Solusi Anti-Gagal tanpa memerlukan izin Google Drive / DriveApp)
 */
function ensureTemplateBinarySheetReady_() {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(SHEET_TEMPLATE_BINARY);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_TEMPLATE_BINARY);
    sheet.appendRow(["Template_ID", "Chunk_Index", "Total_Chunks", "Base64_Chunk"]);
    try {
      sheet.hideSheet();
    } catch (e) {}
  }
  return sheet;
}

function saveTemplateBinaryToSheet_(tplId, base64Data) {
  const sheet = ensureTemplateBinarySheetReady_();
  deleteTemplateBinaryFromSheet_(tplId);

  const CHUNK_SIZE = 35000; // Aman di bawah batas 50.000 karakter per sel Google Sheets
  const totalChunks = Math.ceil(base64Data.length / CHUNK_SIZE);
  const rows = [];

  for (let i = 0; i < totalChunks; i++) {
    const chunk = base64Data.substring(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    rows.push([tplId, i, totalChunks, chunk]);
  }

  if (rows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, 4).setValues(rows);
  }
  return true;
}

function getTemplateBinaryFromSheet_(tplId) {
  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_TEMPLATE_BINARY);
    if (!sheet) return "";

    const data = sheet.getDataRange().getValues();
    const targetId = String(tplId).trim().replace(/^SHEET:/, "");
    const chunks = [];

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === targetId) {
        chunks.push({
          idx: Number(data[i][1]) || 0,
          chunk: String(data[i][3] || "")
        });
      }
    }

    if (chunks.length === 0) return "";
    chunks.sort((a, b) => a.idx - b.idx);
    return chunks.map(c => c.chunk).join("");
  } catch (e) {
    Logger.log("Error getTemplateBinaryFromSheet_: " + e.toString());
    return "";
  }
}

function deleteTemplateBinaryFromSheet_(tplId) {
  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_TEMPLATE_BINARY);
    if (!sheet) return;

    const targetId = String(tplId).trim().replace(/^SHEET:/, "");
    const data = sheet.getDataRange().getValues();
    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][0]).trim() === targetId) {
        sheet.deleteRow(i + 1);
      }
    }
  } catch (e) {
    Logger.log("Error deleteTemplateBinaryFromSheet_: " + e.toString());
  }
}

/**
 * Upload template baru (.xlsx atau .docx) ke Google Drive / Spreadsheet & rekam di sheet
 */
function uploadSpjTemplate(fileData, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }

  if (!fileData || !fileData.base64Data || !fileData.namaDokumen) {
    return { success: false, message: "Data file atau nama dokumen tidak lengkap." };
  }

  const fileName = String(fileData.fileName || "template").trim();
  const ext = fileName.split('.').pop().toLowerCase();
  
  // Validasi format: Wajib hanya .xlsx atau .docx
  if (ext !== "xlsx" && ext !== "docx") {
    return {
      success: false,
      message: "Format file tidak didukung! Sistem HANYA menerima file berekstensi .xlsx (Excel) atau .docx (Word)."
    };
  }

  try {
    ensureDatabaseReady_();

    const decodedBytes = Utilities.base64Decode(fileData.base64Data);
    const fileSizeKb = Math.round(decodedBytes.length / 1024) + " KB";
    const now = new Date();
    const dateStr = Utilities.formatDate(now, Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm");
    const tplId = "TPL-" + Utilities.formatDate(now, Session.getScriptTimeZone() || "GMT+7", "yyMMdd") + "-" + Math.floor(1000 + Math.random() * 9000);

    let fileId = "";
    let storageType = "Google Drive";

    // Coba simpan ke Google Drive terlebih dahulu
    try {
      const folder = getSpjFolder_();
      if (!folder) throw new Error("Folder Drive tidak tersedia");
      const mimeType = ext === "xlsx" 
        ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" 
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      
      const blob = Utilities.newBlob(decodedBytes, mimeType, fileName);
      const driveFile = folder.createFile(blob);
      fileId = driveFile.getId();
    } catch (driveErr) {
      Logger.log("DriveApp tidak memiliki izin/error, otomatis beralih ke penyimpanan Database Sheet: " + driveErr.toString());
      // FALLBACK MANDIRI: Simpan langsung ke sheet binary tanpa memerlukan DriveApp
      fileId = "SHEET:" + tplId;
      storageType = "Database Spreadsheet";
      saveTemplateBinaryToSheet_(tplId, fileData.base64Data);
    }

    // Analisis Cerdas Jemprot AI: deteksi apakah nama/jenis dokumen butuh nominal uang
    const analysis = analyzeSpjWithGemini_(fileData.namaDokumen, ext, fileName);

    const ss = getSpreadsheet_();
    let sheet = ss.getSheetByName(SHEET_TEMPLATE_SPJ);
    if (!sheet) {
      ensureDatabaseReady_();
      sheet = ss.getSheetByName(SHEET_TEMPLATE_SPJ);
    }

    const newRow = [
      tplId,
      fileData.namaDokumen,
      ext.toUpperCase(),
      fileId,
      fileName,
      fileSizeKb,
      dateStr,
      JSON.stringify(analysis),
      "Aktif"
    ];

    sheet.appendRow(newRow);

    return {
      success: true,
      message: `Template "${fileData.namaDokumen}" berhasil disimpan ke ${storageType}!`,
      template: {
        id: tplId,
        namaDokumen: fileData.namaDokumen,
        tipeFile: ext.toUpperCase(),
        fileId: fileId,
        namaFileAsli: fileName,
        ukuranFile: fileSizeKb,
        tanggalUpload: dateStr,
        metadata: analysis
      }
    };
  } catch (err) {
    Logger.log("Error uploadSpjTemplate: " + err.toString());
    return { success: false, message: "Gagal mengunggah template: " + err.message };
  }
}

/**
 * Hapus template dari Google Drive / Database Sheet
 */
function deleteSpjTemplate(templateId, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  if (!templateId) {
    return { success: false, message: "ID Template tidak valid." };
  }

  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_TEMPLATE_SPJ);
    if (!sheet) return { success: false, message: "Sheet Master_Template_SPJ tidak ditemukan." };

    const data = sheet.getDataRange().getValues();
    const targetId = String(templateId).trim();
    let targetRow = -1;
    let fileIdDrive = "";
    let docName = "";

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === targetId) {
        targetRow = i + 1;
        docName = String(data[i][1] || "Dokumen");
        fileIdDrive = String(data[i][3] || "");
        break;
      }
    }

    if (targetRow > 0) {
      // Hapus dari sheet binary jika ada
      deleteTemplateBinaryFromSheet_(targetId);

      // Hapus dari Drive jika tersimpan di Drive
      if (fileIdDrive && fileIdDrive !== "DEFAULT" && !fileIdDrive.startsWith("SHEET:")) {
        try {
          DriveApp.getFileById(fileIdDrive).setTrashed(true);
        } catch (e) {
          Logger.log("Gagal memindahkan file Drive ke sampah: " + e.toString());
        }
      }

      sheet.deleteRow(targetRow);
      return {
        success: true,
        message: `Template "${docName}" berhasil dihapus dari koleksi.`
      };
    } else {
      return { success: false, message: "Template tidak ditemukan di database." };
    }
  } catch (err) {
    Logger.log("Error deleteSpjTemplate: " + err.toString());
    return { success: false, message: "Gagal menghapus template: " + err.message };
  }
}

/**
 * Mengambil file template (.xlsx / .docx) dalam format Base64 untuk Template Injection
 * Otomatis mendukung penyimpanan Database Sheet dan Google Drive
 */
function getSpjTemplateFile(fileId, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }
  if (!fileId || fileId === "DEFAULT") {
    return { success: false, message: "File ID tidak valid atau template bawaan." };
  }

  const cleanFileId = String(fileId).trim();

  // 1. Jika tersimpan di Database Sheet
  if (cleanFileId.startsWith("SHEET:")) {
    const tplId = cleanFileId.replace(/^SHEET:/, "");
    const base64 = getTemplateBinaryFromSheet_(tplId);
    if (base64) {
      return {
        success: true,
        fileName: tplId,
        mimeType: "application/octet-stream",
        base64Data: base64,
        source: "database"
      };
    }
  }

  // 2. Coba ambil dari Google Drive
  try {
    const file = DriveApp.getFileById(cleanFileId);
    const mime = file.getMimeType();
    let blob;

    // Jika file berupa Google Sheets atau Google Docs asli di Drive, ekspor ke XLSX atau DOCX
    if (mime === MimeType.GOOGLE_SHEETS) {
      const exportUrl = "https://docs.google.com/spreadsheets/d/" + cleanFileId + "/export?format=xlsx";
      const resp = UrlFetchApp.fetch(exportUrl, {
        headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
        muteHttpExceptions: true
      });
      if (resp.getResponseCode() === 200) {
        blob = Utilities.newBlob(resp.getContent(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", file.getName() + ".xlsx");
      } else {
        blob = file.getBlob();
      }
    } else if (mime === MimeType.GOOGLE_DOCS) {
      const exportUrl = "https://docs.google.com/document/d/" + cleanFileId + "/export?format=docx";
      const resp = UrlFetchApp.fetch(exportUrl, {
        headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
        muteHttpExceptions: true
      });
      if (resp.getResponseCode() === 200) {
        blob = Utilities.newBlob(resp.getContent(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document", file.getName() + ".docx");
      } else {
        blob = file.getBlob();
      }
    } else {
      blob = file.getBlob();
    }

    const base64 = Utilities.base64Encode(blob.getBytes());
    return {
      success: true,
      fileName: file.getName(),
      mimeType: blob.getContentType() || mime,
      base64Data: base64,
      source: "drive"
    };
  } catch (err) {
    // 3. Fallback: coba periksa apakah ada di sheet binary
    const base64 = getTemplateBinaryFromSheet_(cleanFileId);
    if (base64) {
      return {
        success: true,
        fileName: cleanFileId,
        mimeType: "application/octet-stream",
        base64Data: base64,
        source: "database_fallback"
      };
    }
    Logger.log("Error getSpjTemplateFile: " + err.toString());
    return { success: false, message: "Gagal mengambil file template: " + err.message };
  }
}

/**
 * Menyiapkan payload data peserta + hitungan SPJ untuk kegiatan aktif
 */
function getSpjGeneratorData(params, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }

  try {
    ensureDatabaseReady_();
    const settings = getAppSettings();
    const ss = getSpreadsheet_();
    const sheetPeserta = ss.getSheetByName(SHEET_PESERTA);
    const data = sheetPeserta ? sheetPeserta.getDataRange().getValues() : [];

    // Prioritaskan nama kegiatan yang dikirim dari klien/parameter (Multi-Event Engine)
    const p = params || {};
    const targetEventName = p.targetEventIdOrName || p.eventName || p.eventId || settings.NAMA_KEGIATAN || "";
    const activeKegiatan = String(targetEventName).trim().toLowerCase();
    const participants = [];

    if (data.length > 1) {
      const headerRow = data[0].map(h => String(h).trim().toLowerCase());
      const idxKegiatan = headerRow.findIndex(h => h.includes("kegiatan"));
      const idxSekolah = headerRow.findIndex(h => h.includes("satuan") || h.includes("sekolah"));
      const idxKecamatan = headerRow.findIndex(h => h.includes("kecamatan"));
      const idxNama = headerRow.findIndex(h => h.includes("nama lengkap") || h.includes("peserta"));
      const idxStatusPeg = headerRow.findIndex(h => h.includes("status kepegawaian") || h.includes("pegawai"));
      const idxGolongan = headerRow.findIndex(h => h.includes("golongan"));
      const idxJabatan = headerRow.findIndex(h => h.includes("jabatan"));
      const idxNip = headerRow.findIndex(h => h.includes("nip"));

      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        const rowKegiatan = idxKegiatan !== -1 ? String(row[idxKegiatan] || "").trim().toLowerCase() : "";
        if (activeKegiatan && rowKegiatan && rowKegiatan !== activeKegiatan) {
          continue;
        }

        participants.push({
          no: participants.length + 1,
          regId: String(row[1] || ""),
          nama: String(row[idxNama !== -1 ? idxNama : 7] || "-").trim(),
          sekolah: String(row[idxSekolah !== -1 ? idxSekolah : 3] || "-").trim(),
          kecamatan: String(row[idxKecamatan !== -1 ? idxKecamatan : 6] || "-").trim(),
          statusPeg: String(row[idxStatusPeg !== -1 ? idxStatusPeg : 8] || "-").trim(),
          nip: String(row[idxNip !== -1 ? idxNip : 9] || "-").replace(/^'/, "").trim(),
          golongan: String(row[idxGolongan !== -1 ? idxGolongan : 10] || "-").trim(),
          jabatan: String(row[idxJabatan !== -1 ? idxJabatan : 12] || "Guru").trim()
        });
      }
    }

    if (participants.length === 0) {
      return {
        success: false,
        message: `Belum ada peserta yang terdaftar pada kegiatan "${targetEventName || settings.NAMA_KEGIATAN}". Silakan pastikan pendaftar sudah ada.`
      };
    }

    const nominalPerHari = parseFloat(p.nominalPerHari) || 200000;
    const jumlahHari = parseInt(p.jumlahHari, 10) || 1;
    const satuanWaktu = p.satuanWaktu || "hari";
    const isPajakActive = p.isPajakActive !== false; // Default: true (aktif)

    const customRates = p.tarifPajakCustom || {};
    const rateGol4 = typeof customRates.gol4 === "number" ? customRates.gol4 : 0.15;
    const rateGol3 = typeof customRates.gol3 === "number" ? customRates.gol3 : 0.05;
    const rateGol12 = typeof customRates.gol12 === "number" ? customRates.gol12 : 0;
    const ratePppk = typeof customRates.pppk === "number" ? customRates.pppk : 0;
    const rateNonAsn = typeof customRates.nonAsn === "number" ? customRates.nonAsn : 0;

    let totalBruto = 0;
    let totalPph21 = 0;
    let totalNetto = 0;

    const calculatedParticipants = participants.map((pt, idx) => {
      const bruto = nominalPerHari * jumlahHari;
      const statusLower = pt.statusPeg.toLowerCase();
      const golUpper = pt.golongan.toUpperCase();

      let tarifPajak = 0;
      let tarifPersenStr = "0%";

      if (isPajakActive) {
        if (p.overridePajak && typeof p.overridePajak[pt.regId] === "number") {
          tarifPajak = p.overridePajak[pt.regId];
          tarifPersenStr = Math.round(tarifPajak * 100) + "%";
        } else if (statusLower.includes("pns")) {
          if (golUpper.startsWith("IV") || golUpper.includes("GOLONGAN IV")) {
            tarifPajak = rateGol4;
            tarifPersenStr = (rateGol4 * 100) + "%";
          } else if (golUpper.startsWith("III") || golUpper.includes("GOLONGAN III")) {
            tarifPajak = rateGol3;
            tarifPersenStr = (rateGol3 * 100) + "%";
          } else {
            tarifPajak = rateGol12;
            tarifPersenStr = (rateGol12 * 100) + "%";
          }
        } else if (statusLower.includes("pppk")) {
          tarifPajak = ratePppk;
          tarifPersenStr = (ratePppk * 100) + "%";
        } else {
          tarifPajak = rateNonAsn;
          tarifPersenStr = (rateNonAsn * 100) + "%";
        }
      }

      const pph21 = Math.round(bruto * tarifPajak);
      const netto = bruto - pph21;

      totalBruto += bruto;
      totalPph21 += pph21;
      totalNetto += netto;

      return {
        no: idx + 1,
        regId: pt.regId,
        nama: pt.nama,
        golongan: pt.golongan !== "-" ? pt.golongan : "-",
        jabatan: pt.jabatan,
        unitKerja: pt.sekolah,
        kecamatan: pt.kecamatan,
        statusPeg: pt.statusPeg,
        nip: pt.nip,
        jumlahHari: jumlahHari,
        satuanWaktu: satuanWaktu,
        tarifSatuan: nominalPerHari,
        bruto: bruto,
        tarifPajakStr: tarifPersenStr,
        tarifPajakVal: tarifPajak,
        pph21: pph21,
        netto: netto
      };
    });

    const now = new Date();
    const defaultTanggal = "Karanganyar, " + Utilities.formatDate(now, Session.getScriptTimeZone() || "GMT+7", "d MMMM yyyy");

    return {
      success: true,
      eventName: targetEventName || settings.NAMA_KEGIATAN,
      subEventName: settings.SUB_KEGIATAN || "Bidang SMP - Dinas Pendidikan dan Kebudayaan Kabupaten Karanganyar",
      tanggalSpj: p.tanggalSpj || defaultTanggal,
      params: {
        nominalPerHari: nominalPerHari,
        jumlahHari: jumlahHari,
        satuanWaktu: satuanWaktu
      },
      pejabat: {
        kpa: {
          nama: p.kpaNama || "Rehatta Rakasiwi, S.Psi.,M.Si",
          nip: p.kpaNip || "198401162011011009",
          jabatan: p.kpaJabatan || "Kepala Bidang SMP selaku Kuasa Pengguna Anggaran"
        },
        pptk: {
          nama: p.pptkNama || "Agus Pruwitanto, S.Sos",
          nip: p.pptkNip || "197408191999031005",
          jabatan: p.pptkJabatan || "Pejabat Pelaksana Teknis Kegiatan"
        },
        bendahara: {
          nama: p.bendaharaNama || "Dwi Suprasetiarini, S.M",
          nip: p.bendaharaNip || "197610022010012002",
          jabatan: p.bendaharaJabatan || "Bendahara Pengeluaran Pembantu"
        }
      },
      totals: {
        totalBruto: totalBruto,
        totalPph21: totalPph21,
        totalNetto: totalNetto
      },
      participants: calculatedParticipants
    };
  } catch (err) {
    Logger.log("Error getSpjGeneratorData: " + err.toString());
    return { success: false, message: "Gagal memproses data SPJ: " + err.message };
  }
}

/**
 * Analisis Cerdas Jemprot AI: mendeteksi jenis dan kebutuhan variabel template
 * Menggunakan Gemini API (Script Properties) dengan fallback otomatis ke sistem pencocokan aturan
 */
function analyzeSpjWithGemini_(templateName, fileType, fileName) {
  const cleanName = String(templateName || "").toLowerCase();
  const isFinance = cleanName.includes("uang") || 
                    cleanName.includes("saku") || 
                    cleanName.includes("transport") || 
                    cleanName.includes("honor") || 
                    cleanName.includes("jasa") || 
                    cleanName.includes("penerimaan") ||
                    cleanName.includes("harian");

  const isAttendance = cleanName.includes("hadir") || cleanName.includes("presensi") || cleanName.includes("absen");
  const isSppd = cleanName.includes("sppd") || cleanName.includes("perjalanan") || cleanName.includes("tugas");

  // Percobaan analisis via Gemini API langsung jika API Key tersedia
  try {
    const apiKey = getGeminiApiKey_();
    if (apiKey) {
      const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" + apiKey;
      const prompt = `Anda adalah asisten administrasi dinas pendidikan Kabupaten Karanganyar. Analisis nama dan struktur dokumen berikut:
- Nama Dokumen: "${templateName}"
- Tipe File: "${fileType}"
- Nama File: "${fileName}"

Tentukan apakah dokumen ini membutuhkan perhitungan nominal uang (Uang Saku/Transport/Honorarium dengan PPh 21) atau dokumen kehadiran/administrasi umum.
Keluarkan HANYA JSON tanpa markdown:
{
  "jenis": "Uang Saku / Transport" atau "Daftar Hadir / Presensi" atau "Dokumen Kegiatan",
  "hasNominal": true/false,
  "hasHari": true/false,
  "defaultNominal": 200000 atau 0,
  "defaultHari": 1,
  "detectedColumns": ["No", "Nama Lengkap & Gelar", "NIP", "Golongan", ...],
  "signatureCount": 3 atau 2
}`;
      const payload = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1 }
      };
      const response = UrlFetchApp.fetch(endpoint, {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      });
      if (response.getResponseCode() === 200) {
        const json = JSON.parse(response.getContentText());
        let rawText = json.candidates[0].content.parts[0].text.trim();
        rawText = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(rawText);
        if (parsed && parsed.jenis) {
          return parsed;
        }
      }
    }
  } catch (errAi) {
    Logger.log("Fallback analisis lokal: " + errAi.toString());
  }

  // Fallback Rule Engine
  return {
    jenis: isFinance ? "Keuangan (Uang Saku/Transport/Honor)" : (isAttendance ? "Daftar Hadir / Presensi" : (isSppd ? "Surat Tugas / SPPD" : "Dokumen Kegiatan")),
    hasNominal: isFinance,
    hasHari: isFinance || isAttendance,
    defaultNominal: isFinance ? 200000 : 0,
    defaultHari: 1,
    detectedColumns: isFinance 
      ? ["No", "Nama", "Golongan", "Jabatan", "Unit Kerja", "Jumlah Hari", "Uang Saku", "Total Kotor", "PPh 21", "Penerimaan Bersih", "Tanda Tangan"]
      : ["No", "Nama Lengkap & Gelar", "NIP", "Golongan", "Jabatan", "Asal Satuan Pendidikan", "No. WhatsApp", "Tanda Tangan"],
    signatureCount: isFinance ? 3 : 2
  };
}

/**
 * =========================================================================
 * JEMPROT AI - MEMORY & TEMPLATE SPJ SCANNER (KECERDASAN GEMINI API)
 * Mempelajari struktur sel spreadsheet Excel dari contoh format SPJ di Drive
 * dan menyimpannya ke memori database agar dokumen download 100% presisi.
 * =========================================================================
 */
function scanSpjTemplateWithGemini(templateId, docName, fileType, cellGrid, pin) {
  if (!verifyAdminPin(pin)) {
    return { success: false, message: "Akses ditolak: PIN Panitia tidak valid." };
  }

  const apiKey = getGeminiApiKey_();
  if (!apiKey) {
    return { success: false, message: "API Key Gemini belum disetel di Script Properties." };
  }

  try {
    const prompt = 
      "Anda adalah 'Jemprot AI - Memory & SPJ Specialist' DISDIKBUD Karanganyar.\n" +
      "Tugas Anda: Mempelajari struktur tabel Excel dari contoh format SPJ berikut dan menghasilkan pemetaan koordinat kolom dan format isian yang presisi.\n\n" +
      "Nama Dokumen: " + (docName || "Template SPJ") + "\n" +
      "Tipe File: " + (fileType || "XLSX") + "\n\n" +
      "Berikut cuplikan sel spreadsheet (koordinat dan nilainya):\n" +
      JSON.stringify(cellGrid || [], null, 2) + "\n\n" +
      "Aturan Analisis:\n" +
      "1. Tentukan baris header tabel (NO, NAMA, GOL, JABATAN, UNIT KERJA, dll) dan baris contoh data pengisian pertama.\n" +
      "2. Petakan kolom (indeks kolom 0-based: A=0, B=1, C=2, D=3, E=4, F=5, G=6, dst):\n" +
      "   - no: kolom nomor urut\n" +
      "   - nama: kolom nama peserta\n" +
      "   - nip: kolom NIP (jika ada kolom terpisah, jika tidak ada isi -1)\n" +
      "   - gol: kolom golongan (IV, III, IX, dll)\n" +
      "   - jabatan: kolom jabatan (Guru, dll)\n" +
      "   - unit: kolom unit kerja / sekolah\n" +
      "   - jml: kolom jumlah hari/volume (misal angka 1)\n" +
      "   - satuan: kolom satuan waktu (misal kata 'hari')\n" +
      "   - tarif: kolom jasa/tarif satuan (misal Rp200,000)\n" +
      "   - bruto: kolom jumlah kotor/bruto (misal Rp200,000)\n" +
      "   - pph: kolom potongan PPh 21 (misal Rp30,000)\n" +
      "   - netto: kolom penerimaan bersih (misal Rp170,000)\n" +
      "   - ttd: kolom tanda tangan\n" +
      "3. Perhatikan jika ada kolom 'JUMLAH' gabungan (misal kolom F = 1 dan kolom G = 'hari', lalu kolom H = JASA, kolom I = JUMLAH). Jangan tertukar!\n" +
      "4. Format angka uang: apakah menggunakan awalan 'Rp' (hasRpPrefix: true/false).\n" +
      "5. Aturan Baku Tanda Tangan: Tanda tangan SELALU 2 kolom zig-zag rata kiri (ganjil kiri, genap kanan, format: 1. ..................). Set 'isTwoColTtd': true dan 'ttdStyle': 'zigzag_left'.\n" +
      "6. Format golongan: apakah cukup angka romawi sederhana seperti 'IV' / 'III' (cleanGolongan: true).\n" +
      "7. Baris footer Jumlah/Total dan kolom-kolom yang dijumlahkan.\n\n" +
      "Kembalikan HANYA JSON murni tanpa markdown dengan format persis:\n" +
      "{\n" +
      "  \"headerRow\": 3,\n" +
      "  \"sampleDataRow\": 4,\n" +
      "  \"colMap\": {\n" +
      "    \"no\": 0,\n" +
      "    \"nama\": 1,\n" +
      "    \"nip\": -1,\n" +
      "    \"gol\": 2,\n" +
      "    \"jabatan\": 3,\n" +
      "    \"unit\": 4,\n" +
      "    \"jml\": 5,\n" +
      "    \"satuan\": 6,\n" +
      "    \"tarif\": 7,\n" +
      "    \"bruto\": 8,\n" +
      "    \"pph\": 9,\n" +
      "    \"netto\": 10,\n" +
      "    \"ttd\": 11\n" +
      "  },\n" +
      "  \"isTwoColTtd\": true,\n" +
      "  \"satuanVal\": \"hari\",\n" +
      "  \"hasRpPrefix\": true,\n" +
      "  \"currencyPrefix\": \"Rp\",\n" +
      "  \"ttdStyle\": \"zigzag_left\",\n" +
      "  \"cleanGolongan\": true,\n" +
      "  \"footer\": {\n" +
      "    \"hasTotalRow\": true,\n" +
      "    \"totalLabelCol\": 1,\n" +
      "    \"sumCols\": [7, 8, 9, 10]\n" +
      "  },\n" +
      "  \"summary\": \"Struktur dokumen SPJ dipelajari presisi oleh Jemprot AI\"\n" +
      "}";

    const aiRes = callGeminiAPI_(apiKey, prompt, "Anda adalah Jemprot AI spesialis SPJ. Keluarkan HANYA JSON murni.");
    if (!aiRes.success) {
      return aiRes;
    }

    let parsed = null;
    try {
      let rawAnswer = aiRes.answer.trim();
      if (rawAnswer.startsWith("```json")) {
        rawAnswer = rawAnswer.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
      } else if (rawAnswer.startsWith("```")) {
        rawAnswer = rawAnswer.replace(/^```\s*/, "").replace(/```\s*$/, "").trim();
      }
      parsed = JSON.parse(rawAnswer);
    } catch (e) {
      Logger.log("Gagal parse JSON Gemini: " + aiRes.answer);
      return { success: false, message: "Gemini merespons tetapi format JSON tidak terbaca: " + e.message };
    }

    // Simpan hasil ke sheet Master_Template_SPJ jika templateId tersedia
    if (templateId) {
      try {
        const ss = getSpreadsheet_();
        const sheet = ss.getSheetByName(SHEET_TEMPLATE_SPJ);
        if (sheet) {
          const data = sheet.getDataRange().getValues();
          for (let i = 1; i < data.length; i++) {
            if (String(data[i][0]).trim() === templateId || String(data[i][3]).trim() === templateId) {
              let existingMeta = {};
              try { existingMeta = JSON.parse(data[i][7] || "{}"); } catch(e){}
              existingMeta.aiMemory = parsed;
              sheet.getRange(i + 1, 8).setValue(JSON.stringify(existingMeta));
              break;
            }
          }
        }
      } catch (e) {
        Logger.log("Gagal simpan aiMemory ke sheet: " + e.message);
      }
    }

    return {
      success: true,
      aiMemory: parsed,
      message: "Format dokumen berhasil dipelajari oleh Gemini AI!"
    };
  } catch (err) {
    return { success: false, message: "Terjadi kesalahan saat memindai dengan Gemini: " + err.message };
  }
}

/**
 * =========================================================================
 * INTEGRASI WHATSAPP GATEWAY WAHA - R.A.D.I.T.
 * (Robot Asisten Data dan Informasi Terpusat)
 * Konfigurasi diambil dari Script Properties:
 * - WAHA_BASE_URL
 * - WAHA_API_KEY
 * - WAHA_SESSION
 * =========================================================================
 */
function getWahaConfig_() {
  const props = PropertiesService.getScriptProperties();
  const baseUrl = String(props.getProperty("WAHA_BASE_URL") || "").trim().replace(/\/+$/, "");
  const apiKey = String(props.getProperty("WAHA_API_KEY") || "").trim();
  const session = String(props.getProperty("WAHA_SESSION") || "").trim();
  if (!baseUrl || !apiKey || !session) {
    return {
      ok: false,
      message: "Konfigurasi WAHA (WAHA_BASE_URL, WAHA_API_KEY, WAHA_SESSION) belum lengkap di Script Properties Apps Script."
    };
  }
  return { ok: true, baseUrl: baseUrl, apiKey: apiKey, session: session };
}

function formatWaChatId_(rawPhone) {
  let digits = String(rawPhone || "").replace(/[^0-9]/g, "");
  if (!digits || digits.length < 9) return "";
  if (digits.startsWith("0")) {
    digits = "62" + digits.slice(1);
  } else if (digits.startsWith("8")) {
    digits = "62" + digits;
  }
  return digits + "@c.us";
}

function appendRaditFooter_(text) {
  const body = String(text || "").trim();
  if (!body) return "";
  if (body.indexOf("────────────────────────\n*R.A.D.I.T.*") !== -1) return body;
  return (
    body +
    "\n\n────────────────────────\n" +
    "*R.A.D.I.T.* _(Robot Asisten Data dan Informasi Terpusat)_\n" +
    "Bidang SMP – DISDIKBUD Kabupaten Karanganyar\n" +
    "_Pesan ini dikirim secara otomatis melalui layanan asisten informasi._"
  );
}

function checkWahaSessionWorking_(cfg, cache) {
  if (cache && cache.get("WAHA_CIRCUIT_DOWN")) {
    return false;
  }
  if (cache && cache.get("WAHA_SESSION_OK")) {
    return true;
  }
  try {
    const res = UrlFetchApp.fetch(cfg.baseUrl + "/api/sessions/" + encodeURIComponent(cfg.session), {
      method: "get",
      headers: { "X-Api-Key": cfg.apiKey },
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    if (code >= 200 && code < 300) {
      const json = JSON.parse(res.getContentText() || "{}");
      const st = String(json.status || "").trim().toUpperCase();
      if (st === "WORKING") {
        if (cache) cache.put("WAHA_SESSION_OK", "1", 60);
        return true;
      }
      Logger.log("WAHA Session status not WORKING: " + st);
    } else {
      Logger.log("WAHA Session check HTTP " + code);
    }
  } catch (err) {
    Logger.log("WAHA Session check error: " + err.toString());
  }
  if (cache) {
    cache.remove("WAHA_SESSION_OK");
    cache.put("WAHA_CIRCUIT_DOWN", "1", 120);
  }
  return false;
}

function postWahaEndpoint_(cfg, path, bodyPayload) {
  const res = UrlFetchApp.fetch(cfg.baseUrl + path, {
    method: "post",
    contentType: "application/json",
    headers: { "X-Api-Key": cfg.apiKey },
    payload: JSON.stringify(bodyPayload),
    muteHttpExceptions: true
  });
  return { code: res.getResponseCode(), rawResp: res.getContentText() };
}

function sendViaWaha_(chatId, text, imageBase64, mimeType, filename, isPublic, pdfBase64, pdfFilename, pdfCaption) {
  const neutralFailMsg = "Mohon maaf, layanan pengiriman WhatsApp sedang tidak tersedia saat ini. Silakan langsung unduh Kartu E-Ticket atau Biodata melalui tombol yang tersedia.";
  const cfg = getWahaConfig_();
  if (!cfg.ok) {
    return { success: false, waUnavailable: true, message: isPublic ? neutralFailMsg : cfg.message };
  }

  let cache = null;
  try {
    cache = CacheService.getScriptCache();
  } catch (eCache) {
    cache = null;
  }

  if (!checkWahaSessionWorking_(cfg, cache)) {
    return {
      success: false,
      waUnavailable: true,
      message: isPublic ? neutralFailMsg : "Session R.A.D.I.T. sedang tidak aktif/terputus."
    };
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return {
      success: false,
      waUnavailable: true,
      message: isPublic ? neutralFailMsg : "Antrean pengiriman WhatsApp sedang penuh."
    };
  }

  try {
    if (cache) {
      const minCount = parseInt(cache.get("WAHA_MIN_COUNT") || "0", 10) || 0;
      if (minCount >= 15) {
        return {
          success: false,
          waUnavailable: true,
          message: isPublic ? neutralFailMsg : "Batas aman pengiriman per menit tercapai (15 pesan/menit)."
        };
      }

      const lastSentAt = parseInt(cache.get("WAHA_LAST_SENT_AT") || "0", 10) || 0;
      const minGapMs = 3000 + Math.floor(Math.random() * 2001); // 3 - 5 detik jeda acak anti-spam
      const elapsed = Date.now() - lastSentAt;
      if (lastSentAt > 0 && elapsed < minGapMs) {
        Utilities.sleep(minGapMs - elapsed);
      }
    }

    const cleanImgB64 = imageBase64 ? String(imageBase64).replace(/^data:[^;]+;base64,/, "").trim() : "";
    const cleanPdfB64 = pdfBase64 ? String(pdfBase64).replace(/^data:[^;]+;base64,/, "").trim() : "";
    const hasImage = Boolean(cleanImgB64);
    const hasPdf = Boolean(cleanPdfB64);

    let firstResult;
    if (hasImage) {
      firstResult = postWahaEndpoint_(cfg, "/api/sendImage", {
        session: cfg.session,
        chatId: chatId,
        file: {
          mimetype: mimeType || "image/jpeg",
          filename: filename || "E-Ticket.jpg",
          data: cleanImgB64
        },
        caption: text
      });
    } else if (hasPdf) {
      firstResult = postWahaEndpoint_(cfg, "/api/sendFile", {
        session: cfg.session,
        chatId: chatId,
        file: {
          mimetype: "application/pdf",
          filename: pdfFilename || "Biodata_Peserta.pdf",
          data: cleanPdfB64
        },
        caption: text
      });
    } else {
      firstResult = postWahaEndpoint_(cfg, "/api/sendText", {
        session: cfg.session,
        chatId: chatId,
        text: text
      });
    }

    if (firstResult.code >= 200 && firstResult.code < 300) {
      if (hasImage && hasPdf) {
        Utilities.sleep(2000);
        const pdfRes = postWahaEndpoint_(cfg, "/api/sendFile", {
          session: cfg.session,
          chatId: chatId,
          file: {
            mimetype: "application/pdf",
            filename: pdfFilename || "Biodata_Peserta.pdf",
            data: cleanPdfB64
          },
          caption: pdfCaption || "Berikut terlampir file *Biodata (PDF A4)* resmi Anda. Silakan dicetak dan dibubuhi tanda tangan sebelum diserahkan ke panitia."
        });
        if (pdfRes.code < 200 || pdfRes.code >= 300) {
          Logger.log("WAHA PDF Error (" + pdfRes.code + "): " + pdfRes.rawResp);
        }
      }

      if (cache) {
        const nextCount = (parseInt(cache.get("WAHA_MIN_COUNT") || "0", 10) || 0) + 1;
        cache.put("WAHA_MIN_COUNT", String(nextCount), 60);
        cache.put("WAHA_LAST_SENT_AT", String(Date.now()), 60);
      }
      return { success: true, message: "Pesan WhatsApp berhasil dikirim oleh R.A.D.I.T." };
    }

    Logger.log("WAHA Error (" + firstResult.code + "): " + firstResult.rawResp);
    if (cache) {
      cache.remove("WAHA_SESSION_OK");
      cache.put("WAHA_CIRCUIT_DOWN", "1", 120);
    }
    return {
      success: false,
      waUnavailable: true,
      message: isPublic ? neutralFailMsg : ("Server WAHA menolak permintaan (HTTP " + firstResult.code + ").")
    };
  } catch (err) {
    Logger.log("WAHA Exception: " + err.toString());
    if (cache) {
      cache.remove("WAHA_SESSION_OK");
      cache.put("WAHA_CIRCUIT_DOWN", "1", 120);
    }
    return {
      success: false,
      waUnavailable: true,
      message: isPublic ? neutralFailMsg : ("Gagal terhubung ke server WAHA R.A.D.I.T.: " + err.message)
    };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function sendWaRegistration(payload) {
  const settings = getAppSettings();
  if (String(settings.WA_SEND_ON_REGISTER || "ON").trim().toUpperCase() !== "ON") {
    return {
      success: false,
      waUnavailable: true,
      message: "Layanan kirim WhatsApp setelah pendaftaran sedang dinonaktifkan oleh panitia."
    };
  }
  const p = payload || {};
  const chatId = formatWaChatId_(p.noWa);
  if (!chatId) {
    return { success: false, message: "Nomor WhatsApp peserta tidak valid." };
  }
  const msg = appendRaditFooter_(p.text);
  if (!msg) {
    return { success: false, message: "Isi pesan tidak boleh kosong." };
  }
  return sendViaWaha_(chatId, msg, p.imageBase64, p.mimeType, p.filename, true, p.pdfBase64, p.pdfFilename, p.pdfCaption);
}

function sendWaAdmin(payload) {
  const p = payload || {};
  const auth = verifyAdminPinWithGuard_(p.pin);
  if (!auth.valid) return auth;

  const chatId = formatWaChatId_(p.noWa);
  if (!chatId) {
    return { success: false, message: "Nomor WhatsApp peserta tidak valid." };
  }
  const msg = appendRaditFooter_(p.text);
  if (!msg) {
    return { success: false, message: "Isi pesan tidak boleh kosong." };
  }
  return sendViaWaha_(chatId, msg, p.imageBase64, p.mimeType, p.filename, false);
}

/**
 * Menyusun draf pesan WhatsApp resmi dengan Gemini AI menggunakan tag {sapaan}, {nama}, {instansi}
 */
function draftWaMessageWithAi(pin, shortNote, eventName) {
  const auth = verifyAdminPinWithGuard_(pin);
  if (!auth.valid) return auth;

  const note = String(shortNote || "").trim();
  const evName = String(eventName || "Kegiatan Kedinasan").trim();
  if (!note) {
    return { success: false, message: "Instruksi atau isi singkat berita wajib diisi terlebih dahulu." };
  }

  const fallbackTemplate =
    `Yth. {sapaan} {nama}\n` +
    `({instansi})\n\n` +
    `Kami dari Panitia ${evName} Bidang SMP DISDIKBUD Kabupaten Karanganyar menginformasikan bahwa ${note.charAt(0).toLowerCase() + note.slice(1)}\n\n` +
    `Atas perhatian dan kerja sama {sapaan}, kami ucapkan terima kasih.`;

  try {
    const apiKey = getGeminiApiKey_();
    if (!apiKey) {
      return { success: true, draft: fallbackTemplate, source: "template" };
    }

    const systemPrompt =
      "Anda adalah asisten resmi Bidang SMP Dinas Pendidikan dan Kebudayaan (DISDIKBUD) Kabupaten Karanganyar. " +
      "Tugas Anda menyusun draf pesan WhatsApp kedinasan yang sopan, singkat, jelas, dan profesional dalam Bahasa Indonesia.";

    const userPrompt =
      `Susun 1 draf pesan WhatsApp untuk peserta kegiatan "${evName}" berdasarkan poin instruksi berikut:\n` +
      `"${note}"\n\n` +
      "ATURAN WAJIB:\n" +
      "1. Awali persis dengan:\nYth. {sapaan} {nama}\n({instansi})\n\n" +
      "2. Gunakan tag persis `{sapaan}`, `{nama}`, `{instansi}` (jangan diubah atau diisi nama fiktif).\n" +
      "3. JANGAN pernah menulis kata `Bapak/Ibu` atau `Bapak Ibu` di dalam isi pesan! Selalu gunakan `{sapaan}` setiap kali menyapa penerima (misal: `kehadiran {sapaan}`, `kerja sama {sapaan}`).\n" +
      "4. Sampaikan inti instruksi panitia dengan bahasa resmi, ramah, dan mudah dipahami.\n" +
      "5. Jangan menambahkan footer/tanda tangan R.A.D.I.T. atau pesan jangan dibalas karena sistem akan menambahkannya otomatis.\n" +
      "6. Keluarkan hanya isi pesan siap kirim tanpa tanda kutip atau penjelasan tambahan.";

    const aiRes = callGeminiAPI_(apiKey, userPrompt, systemPrompt, [], "fast");
    const rawAiText = (aiRes && aiRes.success && aiRes.answer) ? aiRes.answer : "";
    const cleaned = String(rawAiText || "").replace(/^```[\s\S]*?\n|```$/g, "").trim();
    if (cleaned && cleaned.indexOf("{nama}") !== -1) {
      return { success: true, draft: cleaned, source: "gemini", modelUsed: aiRes.modelUsed || "" };
    }
    return { success: true, draft: fallbackTemplate, source: "template" };
  } catch (err) {
    Logger.log("draftWaMessageWithAi fallback: " + err.toString());
    return { success: true, draft: fallbackTemplate, source: "template" };
  }
}

/**
 * =========================================================================
 * ANTREAN BACKGROUND SERVER WAHA (TETAP JALAN MESKI LOGOUT / TUTUP BROWSER)
 * =========================================================================
 */
function ensureWaQueueSheet_(ss) {
  const headers = [
    "Queue ID", "Batch ID", "Waktu Masuk", "Nama Kegiatan",
    "Nama Peserta", "Instansi", "No. WhatsApp", "Pesan Lengkap",
    "Status", "Waktu Proses", "Keterangan"
  ];
  let sheet = ss.getSheetByName(SHEET_ANTREAN_WA);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_ANTREAN_WA);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  }
  return sheet;
}

function removeWaQueueTriggers_() {
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "processWaQueueTrigger_") {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
}

function ensureWaQueueTrigger_() {
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "processWaQueueTrigger_") {
      return true;
    }
  }
  ScriptApp.newTrigger("processWaQueueTrigger_")
    .timeBased()
    .everyMinutes(1)
    .create();
  return true;
}

function enqueueWaBroadcast(pin, items, eventName) {
  const auth = verifyAdminPinWithGuard_(pin);
  if (!auth.valid) return auth;

  let parsedItems = items;
  if (typeof parsedItems === "string") {
    try {
      parsedItems = JSON.parse(parsedItems);
    } catch (e) {
      parsedItems = [];
    }
  }

  if (!Array.isArray(parsedItems) || parsedItems.length === 0) {
    return { success: false, message: "Tidak ada peserta terpilih untuk dikirim." };
  }

  const ss = getSpreadsheet_();
  const sheet = ensureWaQueueSheet_(ss);
  const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm:ss");
  const batchId = "WA-" + Date.now();
  const evName = String(eventName || "Kegiatan Kedinasan").trim();

  const rowsToInsert = [];
  for (let i = 0; i < parsedItems.length; i++) {
    const it = parsedItems[i] || {};
    const chatId = formatWaChatId_(it.noWa);
    const fullMsg = appendRaditFooter_(it.message);
    if (!chatId || !fullMsg) continue;
    rowsToInsert.push([
      batchId + "-" + (i + 1),
      batchId,
      nowStr,
      evName,
      String(it.nama || "-").trim(),
      String(it.instansi || "-").trim(),
      "'" + String(it.noWa || "").trim(),
      fullMsg,
      "MENUNGGU",
      "-",
      "Dalam antrean server"
    ]);
  }

  if (rowsToInsert.length === 0) {
    return { success: false, message: "Tidak ada nomor WhatsApp valid dari peserta terpilih." };
  }

  sheet.getRange(sheet.getLastRow() + 1, 1, rowsToInsert.length, 11).setValues(rowsToInsert);

  try {
    ensureWaQueueTrigger_();
  } catch (errTrig) {
    Logger.log("Trigger creation error: " + errTrig.toString());
    return {
      success: false,
      needsAuth: true,
      message: "Antrean tersimpan (" + rowsToInsert.length + " peserta), tetapi trigger background Apps Script belum diotorisasi. Jalankan fungsi OTORISASI_TRIGGER_WA() 1x di editor Apps Script."
    };
  }

  return {
    success: true,
    queuedCount: rowsToInsert.length,
    batchId: batchId,
    message: rowsToInsert.length + " pesan masuk antrean background server. Pengiriman tetap berjalan otomatis walau Anda logout atau menutup browser."
  };
}

function processWaQueueTrigger_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;

  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_ANTREAN_WA);
    if (!sheet || sheet.getLastRow() <= 1) {
      removeWaQueueTriggers_();
      return;
    }

    const values = sheet.getDataRange().getValues();
    const pendingRows = [];
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][8] || "").trim().toUpperCase() === "MENUNGGU") {
        pendingRows.push({ rowNum: r + 1, data: values[r] });
      }
    }

    if (pendingRows.length === 0) {
      removeWaQueueTriggers_();
      return;
    }

    const cfg = getWahaConfig_();
    let cache = null;
    try { cache = CacheService.getScriptCache(); } catch (e) {}

    if (!cfg.ok || !checkWahaSessionWorking_(cfg, cache)) {
      const errNote = !cfg.ok ? cfg.message : "Session R.A.D.I.T. tidak aktif/terputus.";
      const timeStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm:ss");
      for (let i = 0; i < pendingRows.length; i++) {
        sheet.getRange(pendingRows[i].rowNum, 9, 1, 3).setValues([["GAGAL", timeStr, errNote]]);
      }
      removeWaQueueTriggers_();
      return;
    }

    // Proses maks 4 pesan per 1 menit agar aman dari anti-spam & batas waktu GAS
    const batchLimit = Math.min(4, pendingRows.length);
    for (let i = 0; i < batchLimit; i++) {
      const item = pendingRows[i];
      const noWa = String(item.data[6] || "").replace(/^'/, "").trim();
      const chatId = formatWaChatId_(noWa);
      const msg = String(item.data[7] || "").trim();
      const timeStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm:ss");

      if (!chatId || !msg) {
        sheet.getRange(item.rowNum, 9, 1, 3).setValues([["GAGAL", timeStr, "Nomor WA atau pesan tidak valid"]]);
        continue;
      }

      if (i > 0) {
        Utilities.sleep(7000 + Math.floor(Math.random() * 4001)); // 7 - 11 detik jeda acak
      }

      try {
        const res = postWahaEndpoint_(cfg, "/api/sendText", {
          session: cfg.session,
          chatId: chatId,
          text: msg
        });
        if (res.code >= 200 && res.code < 300) {
          sheet.getRange(item.rowNum, 9, 1, 3).setValues([["TERKIRIM", timeStr, "Terkirim via R.A.D.I.T."]]);
        } else {
          sheet.getRange(item.rowNum, 9, 1, 3).setValues([["GAGAL", timeStr, "HTTP " + res.code]]);
          if (cache) {
            cache.remove("WAHA_SESSION_OK");
            cache.put("WAHA_CIRCUIT_DOWN", "1", 120);
          }
        }
      } catch (sendErr) {
        sheet.getRange(item.rowNum, 9, 1, 3).setValues([["GAGAL", timeStr, sendErr.message]]);
      }
    }

    if (pendingRows.length <= batchLimit) {
      removeWaQueueTriggers_();
    }
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function getWaQueueStatus(pin) {
  const auth = verifyAdminPinWithGuard_(pin);
  if (!auth.valid) return auth;

  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(SHEET_ANTREAN_WA);
  let pending = 0, sent = 0, failed = 0;
  const failedItems = [];

  if (sheet && sheet.getLastRow() > 1) {
    const values = sheet.getDataRange().getValues();
    for (let r = 1; r < values.length; r++) {
      const st = String(values[r][8] || "").trim().toUpperCase();
      if (st === "MENUNGGU") pending++;
      else if (st === "TERKIRIM") sent++;
      else if (st === "GAGAL") {
        failed++;
        if (failedItems.length < 30) {
          failedItems.push({
            nama: String(values[r][4] || "-"),
            instansi: String(values[r][5] || "-"),
            noWa: String(values[r][6] || "").replace(/^'/, "").trim(),
            pesan: String(values[r][7] || ""),
            ket: String(values[r][10] || "")
          });
        }
      }
    }
  }

  let hasActiveTrigger = false;
  try {
    hasActiveTrigger = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === "processWaQueueTrigger_");
  } catch (e) {}

  return {
    success: true,
    pending: pending,
    sent: sent,
    failed: failed,
    hasActiveTrigger: hasActiveTrigger,
    failedItems: failedItems
  };
}

function cancelWaQueue(pin) {
  const auth = verifyAdminPinWithGuard_(pin);
  if (!auth.valid) return auth;

  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(SHEET_ANTREAN_WA);
  const timeStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm:ss");
  let cancelled = 0;

  if (sheet && sheet.getLastRow() > 1) {
    const values = sheet.getDataRange().getValues();
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][8] || "").trim().toUpperCase() === "MENUNGGU") {
        sheet.getRange(r + 1, 9, 1, 3).setValues([["DIBATALKAN", timeStr, "Dibatalkan oleh panitia"]]);
        cancelled++;
      }
    }
  }
  try { removeWaQueueTriggers_(); } catch (e) {}

  return { success: true, cancelled: cancelled, message: cancelled + " antrean menunggu telah dibatalkan." };
}

/**
 * Jalankan 1x secara manual di Editor Apps Script jika otorisasi ScriptApp Trigger diminta
 */
function OTORISASI_TRIGGER_WA() {
  ensureWaQueueTrigger_();
  removeWaQueueTriggers_();
  Logger.log("Izin ScriptApp Trigger untuk antrean WA R.A.D.I.T. berhasil diberikan!");
}

/**
 * =========================================================================
 * INBOUND WHATSAPP GATEWAY R.A.D.I.T. (KHUSUS PESERTA KEGIATAN AKTIF)
 * Menerima payload tergabung dari waha-relay/server.js (action: raditWaInbound)
 * =========================================================================
 */
function normalizePhoneDigits_(rawPhone) {
  let digits = String(rawPhone || "").replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    digits = "62" + digits.slice(1);
  } else if (digits.startsWith("8")) {
    digits = "62" + digits;
  }
  return digits;
}

function buildBiodataPdfBase64ForWa_(participant, eventInfo) {
  try {
    const safe = (v) => String(v || "-").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const html =
      "<!DOCTYPE html><html><head><meta charset='utf-8'><style>" +
      "body{font-family:Arial,Helvetica,sans-serif;padding:28px;color:#1e293b;font-size:12px;}" +
      ".hdr{text-align:center;border-bottom:2px solid #1e3a8a;padding-bottom:10px;margin-bottom:18px;}" +
      ".hdr h2{margin:0;color:#1e3a8a;font-size:16px;}" +
      ".hdr p{margin:4px 0 0;font-size:11px;color:#475569;}" +
      "table{width:100%;border-collapse:collapse;margin-top:10px;}" +
      "td{padding:7px 8px;border:1px solid #cbd5e1;vertical-align:top;}" +
      "td.lbl{width:34%;font-weight:bold;background:#f8fafc;}" +
      ".ttd{margin-top:36px;text-align:right;padding-right:24px;}" +
      "</style></head><body>" +
      "<div class='hdr'>" +
      "<h2>BIODATA PESERTA KEGIATAN</h2>" +
      "<p>" + safe(eventInfo.namaKegiatan) + " — Bidang SMP DISDIKBUD Kab. Karanganyar</p>" +
      "</div>" +
      "<table>" +
      "<tr><td class='lbl'>Kode Registrasi</td><td>" + safe(participant.regId) + " (No. Urut: " + safe(participant.noUrut) + ")</td></tr>" +
      "<tr><td class='lbl'>Nama Lengkap</td><td>" + safe(participant.namaLengkap) + "</td></tr>" +
      "<tr><td class='lbl'>Satuan Pendidikan / Instansi</td><td>" + safe(participant.namaSekolah) + "</td></tr>" +
      "<tr><td class='lbl'>NIP / Status Kepegawaian</td><td>" + safe(participant.nip) + " (" + safe(participant.statusKepegawaian) + ")</td></tr>" +
      "<tr><td class='lbl'>Pangkat / Golongan</td><td>" + safe(participant.pangkat) + " / " + safe(participant.golongan) + "</td></tr>" +
      "<tr><td class='lbl'>Jabatan</td><td>" + safe(participant.jabatan) + "</td></tr>" +
      "<tr><td class='lbl'>No. WhatsApp</td><td>" + safe(participant.noWa) + "</td></tr>" +
      "<tr><td class='lbl'>Tanggal &amp; Tempat</td><td>" + safe(eventInfo.tanggalPelaksanaan) + " | " + safe(eventInfo.lokasiKegiatan) + "</td></tr>" +
      "</table>" +
      "<div class='ttd'><p>Karanganyar, ..............................</p><p style='margin-top:52px;font-weight:bold;'>" + safe(participant.namaLengkap) + "</p></div>" +
      "</body></html>";

    const blob = Utilities.newBlob(html, "text/html", "biodata.html").getAs("application/pdf");
    return Utilities.base64Encode(blob.getBytes());
  } catch (err) {
    Logger.log("buildBiodataPdfBase64ForWa_ error: " + err.toString());
    return "";
  }
}

function findActiveParticipantsByPhone_(senderDigits) {
  const allEvents = getAllEventsForAdminInternal_();
  const activeEvents = allEvents.filter(ev =>
    String(ev.statusForm || "").trim().toUpperCase() === "BUKA" &&
    String(ev.namaKegiatan || "").trim().toUpperCase() !== "KEGIATAN BIDANG SMP"
  );

  if (activeEvents.length === 0) {
    return { hasActiveEvent: false, matches: [] };
  }

  const activeByName = {};
  activeEvents.forEach(ev => {
    activeByName[String(ev.namaKegiatan || "").trim().toLowerCase()] = ev;
  });

  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(SHEET_PESERTA);
  if (!sheet || sheet.getLastRow() <= 1) {
    return { hasActiveEvent: true, matches: [] };
  }

  const data = sheet.getDataRange().getValues();
  const headerRow = data[0].map(h => String(h).trim().toLowerCase());
  const hasKegiatanCol = headerRow.includes("nama kegiatan");
  const idxHadir = headerRow.findIndex(h => h.includes("status kehadiran") || h.includes("kehadiran"));
  const idxMapel = headerRow.findIndex(h => h === "mapel");
  const offset = hasKegiatanCol ? 1 : 0;

  const eventCounters = {};
  const matches = [];

  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const rowKeg = hasKegiatanCol ? String(row[2] || "").trim() : activeEvents[0].namaKegiatan;
    const kegKey = rowKeg.toLowerCase();
    const evObj = activeByName[kegKey];
    if (!evObj) continue;

    eventCounters[kegKey] = (eventCounters[kegKey] || 0) + 1;
    const noUrut = eventCounters[kegKey];

    const rowWaRaw = String(row[hasKegiatanCol ? 16 : 14] || "").replace(/^'/, "").trim();
    const rowWaDigits = normalizePhoneDigits_(rowWaRaw);
    if (!rowWaDigits || rowWaDigits !== senderDigits) continue;

    const isEticketOn = String(evObj.modulEticketPresensi || "ON").trim().toUpperCase() === "ON";
    const statusHadir = !isEticketOn
      ? "HADIR"
      : (idxHadir !== -1 ? String(row[idxHadir] || "BELUM HADIR").trim().toUpperCase() : String(row[hasKegiatanCol ? 20 : 18] || "BELUM HADIR").trim().toUpperCase());

    const requireHadir = isEticketOn && String(evObj.kriteriaUnduhSertifikat || "HADIR").trim().toUpperCase() !== "SEMUA";
    const eligibleCert = !requireHadir || statusHadir === "HADIR";

    matches.push({
      noUrut: noUrut,
      regId: String(row[1] || "-").trim(),
      namaLengkap: String(row[6 + offset] || "-").trim(),
      namaSekolah: String(row[2 + offset] || "-").trim(),
      statusKepegawaian: String(row[7 + offset] || "-").trim(),
      nip: String(row[8 + offset] || "-").replace(/^'/, "").trim(),
      golongan: String(row[9 + offset] || "-").trim(),
      pangkat: String(row[10 + offset] || "-").trim(),
      jabatan: String(row[11 + offset] || "-").trim(),
      jenisKelamin: String(row[12 + offset] || "-").trim(),
      ukuranKaos: String(row[13 + offset] || "-").trim(),
      panjangLengan: hasKegiatanCol ? String(row[15] || "-").trim() : "-",
      noWa: rowWaRaw,
      riwayatPenyakit: String(row[hasKegiatanCol ? 17 : 15] || "-").trim(),
      kontakDaruratNama: String(row[hasKegiatanCol ? 18 : 16] || "-").trim(),
      kontakDaruratHp: String(row[hasKegiatanCol ? 19 : 17] || "-").replace(/^'/, "").trim(),
      mapel: (idxMapel !== -1 && row[idxMapel]) ? String(row[idxMapel]).trim() : (String(row[11 + offset] || "").trim().toLowerCase().startsWith("guru ") ? String(row[11 + offset]).trim().slice(5).trim() : "-"),
      statusKehadiran: statusHadir,
      event: evObj,
      eligibleCert: eligibleCert
    });
  }

  return { hasActiveEvent: true, matches: matches };
}

function handleRaditWaInbound_(payload) {
  const p = payload || {};
  const props = PropertiesService.getScriptProperties();
  const expectedSecret = String(props.getProperty("WA_WEBHOOK_SECRET") || "").trim();
  const incomingSecret = String(p.webhookSecret || "").trim();

  if (!expectedSecret || incomingSecret !== expectedSecret) {
    return { success: false, message: "Unauthorized WA webhook." };
  }

  const settings = getAppSettings();
  if (String(settings.WA_AUTO_REPLY_ENABLED || "ON").trim().toUpperCase() !== "ON") {
    return { success: true, ignored: true, reason: "auto_reply_off" };
  }

  const senderDigits = normalizePhoneDigits_(p.senderPhone || p.chatId);
  const chatId = String(p.chatId || "").trim() || formatWaChatId_(senderDigits);
  const questionText = String(p.text || "").trim();

  if (!senderDigits || !chatId || !questionText) {
    return { success: true, ignored: true, reason: "empty_payload" };
  }

  // Rate limiting sederhana per nomor peserta (maks 8 pesan per 5 menit)
  const cache = CacheService.getScriptCache();
  const rlKey = "WA_INBOUND_RL_" + senderDigits;
  const rlCount = parseInt(cache.get(rlKey) || "0", 10) || 0;
  if (rlCount >= 8) {
    return { success: true, ignored: true, reason: "rate_limited" };
  }

  // Aturan ketat: hanya aktif saat ada kegiatan BUKA & hanya nomor peserta kegiatan aktif
  const lookup = findActiveParticipantsByPhone_(senderDigits);
  if (!lookup.hasActiveEvent) {
    return { success: true, ignored: true, reason: "no_active_event" };
  }
  if (!lookup.matches || lookup.matches.length === 0) {
    return { success: true, ignored: true, reason: "not_registered_in_active_event" };
  }

  const apiKey = getGeminiApiKey_();
  if (!apiKey) {
    return { success: false, message: "GEMINI_API_KEY belum disetel." };
  }

  const portalBase = String(settings.PUBLIC_PORTAL_URL || DEFAULT_APP_SETTINGS.PUBLIC_PORTAL_URL).trim().replace(/\/+$/, "") + "/";

  // Bangun konteks terisolasi HANYA untuk peserta yang nomor WA-nya cocok
  const personalProfiles = lookup.matches.map(m => {
    const ev = m.event;
    const biodataOn = String(ev.modulBiodata || "ON").trim().toUpperCase() === "ON";
    const certOn = String(ev.modulSertifikat || "OFF").trim().toUpperCase() === "ON";
    const certDownloadOn = String(ev.statusUnduhSertifikat || "KUNCI").trim().toUpperCase() === "BUKA";

    const jk = String(m.jenisKelamin || "").trim().toUpperCase();
    const gelar = (jk === "L" || jk.indexOf("LAKI") !== -1 || jk === "PRIA")
      ? "Bapak"
      : ((jk === "P" || jk.indexOf("PEREMPUAN") !== -1 || jk === "WANITA") ? "Ibu" : "Bapak/Ibu");

    const hasVal = (v) => {
      const s = String(v || "").trim();
      return Boolean(s && s !== "-" && s.toLowerCase() !== "null" && s.toLowerCase() !== "undefined");
    };

    const dataIsianSaya = {
      namaLengkap: m.namaLengkap,
      satuanPendidikan: m.namaSekolah
    };
    if (hasVal(m.statusKepegawaian)) dataIsianSaya.statusKepegawaian = m.statusKepegawaian;
    if (hasVal(m.nip)) dataIsianSaya.nip = m.nip;
    if (hasVal(m.pangkat) || hasVal(m.golongan)) {
      dataIsianSaya.pangkatGolongan = [hasVal(m.pangkat) ? m.pangkat : "", hasVal(m.golongan) ? m.golongan : ""].filter(Boolean).join(" / ");
    }
    if (hasVal(m.jabatan)) dataIsianSaya.jabatan = m.jabatan;
    if (String(ev.modulGender || "ON").trim().toUpperCase() !== "OFF" && hasVal(m.jenisKelamin)) {
      dataIsianSaya.jenisKelamin = m.jenisKelamin;
    }
    if (String(ev.modulMapel || "OFF").trim().toUpperCase() === "ON" && hasVal(m.mapel)) {
      dataIsianSaya.mapel = m.mapel;
    }
    if (String(ev.modulKaos || "OFF").trim().toUpperCase() !== "OFF" && hasVal(m.ukuranKaos)) {
      dataIsianSaya.ukuranKaos = m.ukuranKaos;
      if (String(ev.modulLengan || "OFF").trim().toUpperCase() !== "OFF" && hasVal(m.panjangLengan)) {
        dataIsianSaya.panjangLengan = m.panjangLengan;
      }
    }
    if (String(ev.modulKesehatan || "OFF").trim().toUpperCase() === "ON" && hasVal(m.riwayatPenyakit)) {
      dataIsianSaya.riwayatPenyakit = m.riwayatPenyakit;
    }
    if (String(ev.modulKontakDarurat || "OFF").trim().toUpperCase() === "ON" && (hasVal(m.kontakDaruratNama) || hasVal(m.kontakDaruratHp))) {
      dataIsianSaya.kontakDarurat = hasVal(m.kontakDaruratNama)
        ? (m.kontakDaruratNama + (hasVal(m.kontakDaruratHp) ? " (" + m.kontakDaruratHp + ")" : ""))
        : m.kontakDaruratHp;
    }
    if (hasVal(m.noWa)) dataIsianSaya.noWa = m.noWa;

    return {
      nomorRegistrasi: m.regId,
      nomorUrutPendaftaran: m.noUrut,
      sapaanResmi: gelar + " " + m.namaLengkap,
      namaPeserta: m.namaLengkap,
      satuanPendidikan: m.namaSekolah,
      namaKegiatan: ev.namaKegiatan,
      tanggalPelaksanaan: ev.tanggalPelaksanaan,
      tempatPelaksanaan: ev.lokasiKegiatan,
      statusKehadiran: m.statusKehadiran,
      dataIsianSaya: dataIsianSaya,
      biodata: {
        statusModul: biodataOn ? "ON" : "OFF",
        linkUnduhOtomatis: biodataOn ? `${portalBase}?action=biodata&regId=${encodeURIComponent(m.regId)}&eventId=${encodeURIComponent(ev.idKegiatan)}` : null
      },
      sertifikat: {
        statusModul: certOn ? "ON" : "OFF",
        statusDownload: certDownloadOn ? "ON" : "OFF",
        syaratTerpenuhi: m.eligibleCert,
        linkUnduhOtomatis: (certOn && certDownloadOn && m.eligibleCert)
          ? `${portalBase}?action=sertifikat&regId=${encodeURIComponent(m.regId)}&eventId=${encodeURIComponent(ev.idKegiatan)}`
          : null
      }
    };
  });

  const histKey = "WA_CHAT_HIST_" + senderDigits;
  let chatHistory = [];
  try {
    const rawHist = cache.get(histKey);
    if (rawHist) chatHistory = JSON.parse(rawHist);
  } catch (eHist) {
    chatHistory = [];
  }

  const systemInstruction =
    "Anda adalah R.A.D.I.T. (Robot Asisten Data dan Informasi Terpusat) milik Bidang SMP DISDIKBUD Kabupaten Karanganyar di layanan WhatsApp.\n\n" +
    "ATURAN PRIVASI & CAKUPAN MUTLAK:\n" +
    "1. Anda HANYA melayani peserta pemilik nomor WhatsApp ini berdasarkan data JSON 'dataKepesertaanAnda'.\n" +
    "2. DILARANG KERAS menyebut atau membocorkan data peserta lain, statistik global, atau informasi di luar 'dataKepesertaanAnda'.\n" +
    "3. Informasi yang BOLEH Anda berikan HANYA seputar kepesertaan pribadi pada 'dataKepesertaanAnda': nomor registrasi, nomor urut pendaftaran, nama kegiatan, tempat & tanggal pelaksanaan, informasi/link biodata, informasi/link sertifikat, serta rincian 'dataIsianSaya' (HANYA JIKA DITANYA untuk mengecek kebenaran data pendaftaran).\n" +
    "4. JANGAN menampilkan rincian 'dataIsianSaya' (seperti NIP, golongan, kaos, dll.) apabila peserta tidak menanyakannya. Untuk satuan pendidikan, cukup sebutkan namanya saja tanpa kecamatan.\n" +
    "5. Jika peserta bertanya di luar topik kepesertaan (misal soal materi, berita, umum, atau menanyakan data peserta lain), tolak dengan sangat sopan dan jelaskan bahwa R.A.D.I.T. hanya melayani informasi kepesertaan pribadi pada kegiatan aktif.\n" +
    "6. Jika pada 'dataKepesertaanAnda' terdapat lebih dari 1 kegiatan aktif (atau lebih dari 1 nama peserta yang didaftarkan dengan nomor WA yang sama) dan peserta belum menyebutkan kegiatan/nama mana yang dimaksud, sebutkan daftar kegiatannya dan tanyakan dengan sopan kegiatan/peserta mana yang ingin dicek.\n\n" +
    "ATURAN BIODATA & SERTIFIKAT (ESKALASI 3 LAPIS):\n" +
    "- BIODATA: Jika statusModul === 'OFF', sampaikan dengan sopan bahwa fitur biodata belum diaktifkan. Jika 'ON', berikan linkUnduhOtomatis dan beri tahu: 'Apabila belum berhasil mengunduh melalui tautan tersebut, silakan kabari R.A.D.I.T. lagi ya.'\n" +
    "- SERTIFIKAT:\n" +
    "  * Jika statusModul === 'OFF': jawab dengan sopan bahwa Anda belum mengetahui apakah tersedia sertifikat atau tidak pada kegiatan ini.\n" +
    "  * Jika statusModul === 'ON' tetapi statusDownload === 'OFF': jawab bahwa sertifikat tersedia, namun saat ini belum diperbolehkan untuk dikirim/diunduh.\n" +
    "  * Jika statusModul === 'ON' dan statusDownload === 'ON' tetapi syaratTerpenuhi === false: jelaskan dengan sopan bahwa sertifikat hanya dapat diunduh setelah presensi kehadiran tercatat HADIR.\n" +
    "  * Jika semua terpenuhi: berikan linkUnduhOtomatis dan beri tahu bahwa jika belum berhasil mengunduh silakan kabari R.A.D.I.T. lagi.\n" +
    "- LAPIS 2 (KENDALA UNDUH): Jika di riwayat chat Anda sudah memberikan link, lalu peserta membalas mengeluh tidak bisa download / tidak tahu cara download / sudah download tapi tidak keluar, tambahkan tag [ACTION:SEND_BIODATA_PDF] di baris paling akhir jika yang diminta adalah biodata (sistem akan langsung mengirimkan file PDF ke WA). Untuk sertifikat yang tetap terkendala, lanjutkan ke Lapis 3.\n" +
    "- LAPIS 3 (SETELAH FILE DIKIRIM MASIH TIDAK BISA): Jangan menyalahkan atau mengatakan file sudah ada di HP. Arahkan dengan sangat sopan agar peserta menghubungi Bidang SMP DISDIKBUD Kabupaten Karanganyar / panitia kegiatan secara langsung untuk dibantu.\n\n" +
    "FORMAT WHATSAPP & BAHASA RESMI:\n" +
    "- Anda memahami pertanyaan dalam Bahasa Indonesia, Bahasa Jawa (ngoko maupun krama), serta bahasa santai sehari-hari.\n" +
    "- Namun, SELALU jawab menggunakan Bahasa Indonesia yang resmi, baku, sopan, dan ramah.\n" +
    "- WAJIB menyapa peserta menggunakan 'sapaanResmi' (contoh: 'Bapak ...' atau 'Ibu ...' diikuti nama lengkapnya), bukan sekadar 'Bapak/Ibu' tanpa nama.\n" +
    "- Gunakan format teks WhatsApp: *tebal* (satu bintang), _miring_ (underscore), dan poin rapi. DILARANG memakai format Markdown **dua bintang**.\n" +
    "- Jawab ringkas, jelas, resmi, dan langsung menjawab semua pertanyaan peserta sekaligus.";

  const userPrompt =
    "=== dataKepesertaanAnda ===\n" +
    JSON.stringify(personalProfiles) + "\n\n" +
    "=== PESAN PESERTA ===\n" +
    questionText;

  const aiRes = callGeminiAPI_(apiKey, userPrompt, systemInstruction, chatHistory, "fast");
  if (!aiRes || !aiRes.success || !aiRes.answer) {
    return { success: false, message: (aiRes && aiRes.message) || "Gagal mendapatkan respon Gemini." };
  }

  let replyText = String(aiRes.answer || "").trim();
  const wantsPdfBiodata = replyText.indexOf("[ACTION:SEND_BIODATA_PDF]") !== -1;
  replyText = replyText.replace(/\[ACTION:SEND_BIODATA_PDF\]/g, "").trim();

  let pdfBase64 = "";
  let pdfFilename = "";
  if (wantsPdfBiodata && lookup.matches[0]) {
    const m0 = lookup.matches[0];
    if (String(m0.event.modulBiodata || "ON").toUpperCase() === "ON") {
      pdfBase64 = buildBiodataPdfBase64ForWa_(m0, m0.event);
      if (pdfBase64) {
        const safeName = String(m0.namaLengkap || "Peserta").replace(/[^a-zA-Z0-9_-]/g, "_");
        pdfFilename = "Biodata_" + safeName + ".pdf";
      }
    }
  }

  const finalMessage = appendRaditFooter_(replyText);
  const sendRes = sendViaWaha_(chatId, finalMessage, "", "", "", true, pdfBase64, pdfFilename, finalMessage);

  // Simpan memori percakapan singkat (maks 6 pesan = 3 giliran) & perbarui rate limit
  cache.put(rlKey, String(rlCount + 1), 300);
  const updatedHist = chatHistory.concat([
    { role: "user", text: questionText },
    { role: "model", text: replyText }
  ]).slice(-6);
  cache.put(histKey, JSON.stringify(updatedHist), 900);

  return {
    success: Boolean(sendRes && sendRes.success),
    sentPdf: Boolean(pdfBase64),
    message: (sendRes && sendRes.message) || "Diproses"
  };
}
