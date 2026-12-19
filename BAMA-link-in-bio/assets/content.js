// Konten bawaan halaman. Dipakai kalau Supabase belum diisi atau belum ada konten tersimpan.
// Setelah admin menekan "Simpan", konten dari database yang dipakai.
window.BAMA_DEFAULT = {
  name: "BAMA Inn & Villas",
  tagline: { en: "Your home away from home in Batu", id: "Rumah kedua Anda di Batu" },
  address: "Jl. Joko Bundu, Sumbergondo, Kec. Bumiaji, Kota Batu, Jawa Timur",
  hero: "assets/img/hero.jpg",
  view: "assets/img/view.jpg",
  links: {
    whatsapp: "6285177000657",
    maps: "https://maps.app.goo.gl/PAqva7jFXwcc36yB9",
    agoda: "https://www.agoda.com/bama-villa-batu-h82475033/hotel/malang-id.html",
    traveloka: "https://trv.lk/49808460",
    tiket: "https://www.tiket.com/id-id/homes/indonesia/bama-inn-villas-batu-908001787286975191",
    instagram: "https://www.instagram.com/bamavillabatu/",
    tiktok: "https://www.tiktok.com/@bamainnvillas"
  },
  handles: { instagram: "@bamavillabatu", tiktok: "@bamainnvillas" },
  waMessage: {
    en: "Hello BAMA Inn & Villas, I would like to book. Dates: ... Number of guests: ...",
    id: "Halo BAMA Inn & Villas, saya mau booking. Tanggal: ... Jumlah tamu: ..."
  },
  rooms: [
    {
      featured: true,
      tag: { en: "Family villa", id: "Family villa" },
      name: { en: "3 Bedroom Suite Villa", id: "3 Bedroom Suite Villa" },
      price: "Rp3.500.000",
      unit: { en: "/villa/night", id: "/villa/malam" },
      meta: { en: "155 m² · 4 villas · 6–8 guests", id: "155 m² · 4 villa · 6–8 tamu" },
      features: {
        en: ["Private jacuzzi", "3 bedrooms", "3 bathrooms", "Private balcony", "Rooftop", "Free WiFi"],
        id: ["Private jacuzzi", "3 kamar tidur", "3 kamar mandi", "Balkon pribadi", "Rooftop", "Free WiFi"]
      },
      photos: ["assets/img/v1.jpg", "assets/img/v2.jpg", "assets/img/v3.jpg", "assets/img/v4.jpg", "assets/img/v5.jpg", "assets/img/v6.jpg", "assets/img/v7.jpg"]
    },
    {
      featured: false,
      tag: { en: "", id: "" },
      name: { en: "Double Suite Room", id: "Double Suite Room" },
      price: "Rp650.000",
      unit: { en: "/night", id: "/malam" },
      meta: { en: "24 m² · 2 rooms", id: "24 m² · 2 kamar" },
      features: {
        en: ["180×200 bed", "Smart TV", "AC & water heater", "Amenities", "Free WiFi"],
        id: ["Bed 180×200", "Smart TV", "AC & water heater", "Amenities", "Free WiFi"]
      },
      photos: ["assets/img/d1.jpg", "assets/img/d2.jpg", "assets/img/d3.jpg", "assets/img/d4.jpg"]
    },
    {
      featured: false,
      tag: { en: "", id: "" },
      name: { en: "Single Standard Room", id: "Single Standard Room" },
      price: "Rp550.000",
      unit: { en: "/night", id: "/malam" },
      meta: { en: "21 m² · 16 rooms", id: "21 m² · 16 kamar" },
      features: {
        en: ["160×200 bed", "Smart TV", "AC & water heater", "Amenities", "Free WiFi"],
        id: ["Bed 160×200", "Smart TV", "AC & water heater", "Amenities", "Free WiFi"]
      },
      photos: ["assets/img/s1.jpg", "assets/img/s2.jpg", "assets/img/s3.jpg", "assets/img/s4.jpg"]
    }
  ],
  roomsNote: {
    en: "Every guest has free access to the swimming pool, kids playground and rooftop barcafe. Rates may change, especially in peak season.",
    id: "Semua tamu bebas akses kolam renang, kids playground, dan rooftop barcafe. Harga dapat berubah, terutama di musim liburan."
  },
  facilities: {
    photos: ["assets/img/f1.jpg", "assets/img/f2.jpg", "assets/img/f3.jpg", "assets/img/f4.jpg", "assets/img/f5.jpg"],
    items: {
      en: ["Swimming pool", "Kids playground", "Rooftop barcafe", "Free WiFi", "Free parking", "Prayer room"],
      id: ["Kolam renang", "Kids playground", "Rooftop barcafe", "Free WiFi", "Parkir gratis", "Musala"]
    }
  },
  nearby: [
    { min: 5, name: { en: "Mikutopia", id: "Mikutopia" }, q: "Mikutopia Batu" },
    { min: 5, name: { en: "Apple & orange picking", id: "Petik apel & jeruk" }, q: "Wisata Petik Apel Bumiaji Batu" },
    { min: 10, name: { en: "Batu Town Square", id: "Batu Town Square" }, q: "Batu Town Square" },
    { min: 10, name: { en: "Jatim Park 1", id: "Jatim Park 1" }, q: "Jatim Park 1 Batu" },
    { min: 10, name: { en: "Museum Angkut", id: "Museum Angkut" }, q: "Museum Angkut Batu" },
    { min: 15, name: { en: "Jatim Park 3", id: "Jatim Park 3" }, q: "Jatim Park 3 Batu" }
  ]
};
