# BAMA Inn & Villas — Link-in-Bio

Halaman link-in-bio BAMA Inn & Villas. Ada versi English (default) dan Indonesia, plus halaman admin untuk:

- melihat statistik: pengunjung unik, total kunjungan, klik booking (WhatsApp, Agoda, Traveloka, tiket.com), klik per tombol, asal pengunjung, perangkat, dan bahasa
- mengganti link (WhatsApp, Maps, Agoda, Traveloka, tiket.com, Instagram, TikTok) dan pesan WhatsApp otomatis
- mengubah nama kamar, harga, info, dan fasilitas, serta menambah atau menghapus tipe kamar
- menambah, menghapus, dan mengurutkan foto kamar dan fasilitas, serta mengganti foto utama
- mengatur daftar wisata terdekat
- membuat backup dan memulihkan konten

Website-nya statis (GitHub Pages). Data admin dan statistik disimpan di **Supabase**, yang gratis untuk skala ini.

```
index.html            halaman publik
config.js             ← isi URL & anon key Supabase di sini
assets/app.js         tampilan, pilihan bahasa, dan pencatatan klik
assets/content.js     konten bawaan (dipakai sebelum ada konten dari admin)
assets/img/           foto, logo BAMA, logo Agoda/Traveloka/tiket.com
admin/                halaman admin (buka: alamat-website/admin/)
supabase/setup.sql    script database (dijalankan sekali)
```

---

## Langkah 1 — Upload ke GitHub

1. Login ke GitHub dengan akun BAMA, lalu buat repository baru, misalnya `bama-link`. Pilih **Public**.
2. Klik **Add file → Upload files**, lalu seret **semua isi folder ini**, termasuk folder `assets`, `admin`, `supabase`, dan file `.nojekyll`. Klik **Commit changes**.
   - File `.nojekyll` tersembunyi di Mac. Tekan `Cmd + Shift + .` di Finder supaya terlihat. Kalau terlewat, website tetap jalan.
3. Buka **Settings → Pages**. Pada *Source* pilih **Deploy from a branch**, branch **main**, folder **/ (root)**, lalu **Save**.
4. Tunggu 1–2 menit. Alamatnya akan seperti `https://namaakun.github.io/bama-link/`.

Di tahap ini halaman sudah tampil dengan konten bawaan. Statistik dan admin aktif setelah Langkah 2.

## Langkah 2 — Siapkan Supabase (sekali saja)

1. Daftar di [supabase.com](https://supabase.com) dengan email BAMA, lalu buat **New project** (region: Singapore).
2. Buka **SQL Editor → New query**, tempel seluruh isi `supabase/setup.sql`.
   **Di baris paling bawah, ganti `admin@ganti-dengan-email-bama.com` dengan email admin BAMA**, lalu klik **Run**.
3. Buka **Authentication → Users → Add user → Create new user**. Isi email yang sama dengan langkah 2 dan buat password. Centang *Auto Confirm User*.
4. Buka **Authentication → Sign In / Providers**, lalu matikan **Allow new users to sign up**. Dengan begitu orang lain tidak bisa membuat akun.
5. Ambil dua nilai ini:
   - **Project URL** (`https://xxxx.supabase.co`): klik tombol **Connect** di bagian atas dashboard project, atau buka **Project Settings → Data API**.
   - **Publishable key** (diawali `sb_publishable_…`): buka **Project Settings → API Keys**, lalu salin dari bagian *Publishable key*.
     Project lama mungkin masih punya **anon key** (diawali `eyJ…`) di tab **Legacy API Keys**. Itu juga bisa dipakai, tetapi Supabase sedang menghapus kunci lama, jadi lebih baik pakai publishable key.

## Langkah 3 — Sambungkan website ke Supabase

1. Di GitHub, buka file `config.js`, klik ikon pensil (Edit).
2. Isi:
   ```js
   SUPABASE_URL: "https://xxxx.supabase.co",
   SUPABASE_ANON_KEY: "sb_publishable_...",
   ```
3. Klik **Commit changes**. Tunggu sekitar 1 menit.

> Publishable/anon key memang boleh publik, karena akses dijaga oleh aturan database. **Jangan pernah** memasukkan secret key (`sb_secret_…`) atau `service_role` key.

## Langkah 4 — Login admin

1. Buka `https://namaakun.github.io/bama-link/admin/`.
2. Login dengan email dan password dari Langkah 2.
3. Pertama kali masuk akan muncul "Belum ada konten tersimpan". Tekan **Simpan** sekali supaya konten awal masuk ke database.

Setelah itu semua perubahan dilakukan dari admin. Setiap perubahan baru tampil di website setelah tombol **Simpan** ditekan.

---

## Tips

- **Link untuk bio:** pakai `https://…/bama-link/?utm_source=instagram` di bio IG dan `?utm_source=tiktok` di bio TikTok. Asal pengunjung akan tercatat terpisah di statistik. Link pendek (s.id/bit.ly) bisa diarahkan ke alamat ini.
- **Link bahasa Indonesia langsung:** tambahkan `?lang=id`. Pilihan bahasa pengunjung juga diingat di browser mereka.
- **Foto:** upload dari admin otomatis dikecilkan (maks. 1600 px) supaya halaman tetap cepat. Menghapus foto dari daftar tidak menghapus filenya dari Supabase Storage, jadi masih bisa dipakai lagi.
- **Admin tambahan:** jalankan di SQL Editor `insert into admins (email) values ('email@baru.com');`, lalu buat user-nya di Authentication.
- **Domain sendiri** (opsional): di Settings → Pages → Custom domain, misalnya `link.bamavilla.com`.
- **Privasi:** statistik bersifat anonim. Tidak ada cookie, hanya ID acak di browser pengunjung untuk menghitung pengunjung unik.

## Arti angka di statistik

| Angka | Artinya |
|---|---|
| Pengunjung unik | Jumlah orang (browser) berbeda yang membuka halaman |
| Total kunjungan | Berapa kali halaman dibuka, termasuk kunjungan ulang |
| Klik booking | Klik tombol WhatsApp booking + Agoda + Traveloka + tiket.com |
| Pengunjung yang klik booking | Klik booking dibagi pengunjung unik |

Catatan: klik booking hanya menunjukkan niat. Booking yang benar-benar terjadi tetap dicek di WhatsApp/Agoda/Traveloka/tiket.com.
