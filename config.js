// =====================================================================
// BAMA Inn & Villas — pengaturan koneksi Supabase
// Isi dua nilai di bawah dari Supabase:
//   - Project URL  -> SUPABASE_URL
//       (tombol "Connect" di atas dashboard, atau Settings > Data API)
//   - Publishable key (sb_publishable_...) -> SUPABASE_ANON_KEY
//       (Settings > API Keys). Kunci lama "anon" (eyJ...) di tab
//       "Legacy API Keys" juga bisa dipakai.
// Kunci ini memang aman ditaruh di sini (publik).
// JANGAN taruh secret key (sb_secret_...) atau service_role key.
// Selama masih kosong, halaman tetap jalan dengan konten bawaan,
// tetapi statistik dan admin belum aktif.
// =====================================================================
window.BAMA_CONFIG = {
  SUPABASE_URL: "https://zuqhenyzeqkancihyupw.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_Qfl-WIG7PUlSy1_69iZBtg_MWBjgBOw"
};
