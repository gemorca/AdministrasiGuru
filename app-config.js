/**
 * Konfigurasi bersama untuk seluruh guru (diisi admin sekolah, sekali saja).
 *
 * Mode 1 - Multi-Guru dengan Login (disarankan): isi `sheetsUrl` dengan URL Web App Apps Script
 *   (berakhiran /exec). Semua data (akun, kelas, siswa, nilai, dll.) tersimpan di Google Spreadsheet
 *   sekolah. Aplikasi menampilkan halaman Masuk / Daftar. Lihat apps-script/PANDUAN.md.
 *   AI Gemini memakai Web App yang sama dan otomatis memakai sesi login guru (tanpa token di browser).
 *
 * Mode 2 - Lokal Satu Pengguna: kosongkan `sheetsUrl`. Data tersimpan di browser masing-masing.
 *   AI (opsional) memakai proxy Apps Script lewat `ai.proxyUrl` + `ai.token`.
 *
 * JANGAN menaruh API key Gemini atau APP_TOKEN rahasia di berkas ini bila situs dipublikasikan:
 * berkas ini dapat dibaca siapa pun. Pada Mode 1 token tidak diperlukan.
 */
window.APP_CONFIG = window.APP_CONFIG || {
    sheetsUrl: 'https://script.google.com/macros/s/AKfycbz7ymx2vIOgjFsMlsRHEqt9CGBjF_ufbYgJ1ontY8WpvaJiMO7kb8IpSBeoI90DPi-rxw/exec',
    // Jeda tarik berkala di latar (ms): 150000 (2,5 menit) optimal untuk ±23 guru agar hemat kuota Apps Script.
    // Saat guru menyimpan data atau kembali membuka tab aplikasi, sinkronisasi tetap berjalan seketika.
    syncPollMs: 150000,
    // Batas waktu tanpa aktivitas (menit) sebelum akun otomatis keluar demi keamanan perangkat bersama.
    sessionIdleMinutes: 15,
    ai: {
        proxyUrl: '',                       // kosong = pakai sheetsUrl (Mode 1)
        token: '',                          // hanya untuk Mode 2
        model: 'gemini-3.6-flash',          // model bawaan (bisa juga openrouter/... atau groq/...)
        fallbackModel: 'gemini-3.5-flash-lite'  // model cadangan bawaan (opsional, bisa lintas provider)
    }
};
