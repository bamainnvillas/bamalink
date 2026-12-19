// =====================================================================
// BAMA Inn & Villas — pengaturan koneksi Supabase
// Isi dua nilai di bawah dari Supabase: Project Settings > API
//   - Project URL        -> SUPABASE_URL
//   - anon / public key  -> SUPABASE_ANON_KEY
// Anon key memang aman ditaruh di sini (publik). JANGAN taruh service_role key.
// Selama masih kosong, halaman tetap jalan dengan konten bawaan,
// tetapi statistik dan admin belum aktif.
// =====================================================================
window.BAMA_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: ""
};
