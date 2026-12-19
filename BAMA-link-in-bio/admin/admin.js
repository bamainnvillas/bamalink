{
const CFG = window.BAMA_CONFIG || {};
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const src = p => /^https?:\/\//i.test(p || "") ? p : "../" + (p || "");

if (!CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY || !window.supabase) {
  $("#setup").hidden = false;
  throw new Error("Supabase belum diatur");
}
const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);

let saved = null;   // konten yang tersimpan di database
let D = null;       // draft yang sedang diedit
let tab = "stats";
let days = 30;

// ---------- util ----------
function toast(t, ms = 2600) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => el.hidden = true, ms); }
function dirty() { $("#savebar").classList.toggle("on", JSON.stringify(D) !== JSON.stringify(saved)); }
function getP(path) { return path.split(".").reduce((o, k) => (o == null ? o : o[k]), D); }
function setP(path, val) {
  const ks = path.split("."); let o = D;
  ks.slice(0, -1).forEach((k, i) => { if (o[k] == null) o[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[k]; });
  o[ks[ks.length - 1]] = val;
}
const inp = (path, label, type = "text", ph = "") => `<label>${esc(label)}<input type="${type}" data-bind="${path}" value="${esc(getP(path))}" placeholder="${esc(ph)}"></label>`;
const area = (path, label, hint = "") => `<label>${esc(label)}${hint ? ` <span class="muted">(${esc(hint)})</span>` : ""}<textarea data-lines="${path}">${esc((getP(path) || []).join("\n"))}</textarea></label>`;
const txt = (path, label) => `<label>${esc(label)}<textarea data-bind="${path}" style="min-height:80px">${esc(getP(path))}</textarea></label>`;

// ---------- auth ----------
async function boot() {
  const { data } = await sb.auth.getSession();
  if (data.session) return enter();
  $("#login").hidden = false;
}
$("#login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const m = $("#login-msg"); m.className = "msg"; m.textContent = "Memeriksa…";
  const { error } = await sb.auth.signInWithPassword({ email: $("#email").value.trim(), password: $("#password").value });
  if (error) { m.className = "msg err"; m.textContent = "Email atau password salah."; return; }
  $("#password").value = "";
  enter();
});
$("#logout").addEventListener("click", async () => {
  if ($("#savebar").classList.contains("on") && !window.confirmLeave) { toast("Simpan atau batalkan perubahan dulu."); window.confirmLeave = true; return; }
  await sb.auth.signOut(); location.reload();
});

async function enter() {
  const { data: ok, error } = await sb.rpc("is_admin");
  if (error || !ok) {
    await sb.auth.signOut();
    $("#login").hidden = false; $("#app").hidden = true;
    const m = $("#login-msg"); m.className = "msg err";
    m.textContent = "Akun ini belum terdaftar sebagai admin. Tambahkan emailnya ke tabel admins di Supabase.";
    return;
  }
  $("#login").hidden = true; $("#app").hidden = false;
  await loadContent();
  show(location.hash.slice(1) || "stats");
}

async function loadContent() {
  const { data, error } = await sb.from("site_content").select("data").eq("id", 1).maybeSingle();
  if (error) toast("Gagal memuat konten: " + error.message, 5000);
  const dd = data ? data.data : {};
  saved = Object.assign(clone(window.BAMA_DEFAULT), dd, { links: Object.assign({}, window.BAMA_DEFAULT.links, dd.links) });
  D = clone(saved);
  if (!data) { saved = {}; toast("Belum ada konten tersimpan. Tekan Simpan untuk menyimpan konten awal.", 5000); }
  dirty();
}

// ---------- tabs ----------
const VIEWS = { stats: viewStats, links: viewLinks, rooms: viewRooms, photos: viewPhotos, nearby: viewNearby, backup: viewBackup };
function show(t) {
  if (!VIEWS[t]) t = "stats";
  tab = t;
  document.querySelectorAll("#tabs button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
  if (location.hash.slice(1) !== t) history.replaceState(null, "", "#" + t);
  scrollTo(0, 0);
  VIEWS[t]();
}
$("#tabs").addEventListener("click", e => { const b = e.target.closest("button[data-tab]"); if (b) show(b.dataset.tab); });
const rerender = () => { const y = scrollY; VIEWS[tab](); scrollTo(0, y); };

// ---------- statistik ----------
const LABELS = {
  book_whatsapp: "Booking via WhatsApp", book_agoda: "Booking via Agoda", book_traveloka: "Booking via Traveloka", book_tiket: "Booking via tiket.com", book_airbnb: "Booking via Airbnb (lama)",
  catalog: "Lihat katalog kamar", maps: "Lokasi Google Maps",
  social_instagram: "Instagram (footer)", social_tiktok: "TikTok (footer)", social_whatsapp: "WhatsApp (footer)"
};
const BOOK = ["book_whatsapp", "book_agoda", "book_traveloka", "book_tiket", "book_airbnb"];
const nice = k => LABELS[k] || (k.startsWith("nearby:") ? "Rute ke " + k.slice(7) : k);
const num = n => Number(n || 0).toLocaleString("id-ID");

async function viewStats() {
  $("#main").innerHTML = `
    <div class="sec-h"><div><h2>Statistik</h2><p class="muted">Pengunjung dan klik di halaman link-in-bio.</p></div>
      <div class="seg" id="range">${[7, 30, 90].map(d => `<button class="b sm${d === days ? " pri" : ""}" data-d="${d}">${d} hari</button>`).join("")}</div></div>
    <div id="stats"><p class="empty">Memuat statistik…</p></div>`;
  $("#range").addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (b) { days = +b.dataset.d; viewStats(); } });
  const { data: s, error } = await sb.rpc("site_stats", { p_days: days });
  if (tab !== "stats") return;
  if (error) { $("#stats").innerHTML = `<p class="empty">Gagal memuat: ${esc(error.message)}</p>`; return; }

  const clicks = s.clicks || {};
  const book = BOOK.reduce((a, k) => a + (clicks[k] || 0), 0);
  const conv = s.visitors ? Math.round(book / s.visitors * 1000) / 10 : 0;

  // isi hari kosong
  const map = Object.fromEntries((s.daily || []).map(r => [r.d, r]));
  const series = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    series.push({ d, views: (map[key] || {}).views || 0, bookings: (map[key] || {}).bookings || 0 });
  }
  const max = Math.max(1, ...series.map(r => r.views));
  const fmtD = d => d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });

  const list = (obj, total, cls = "") => {
    const ent = Object.entries(obj).sort((a, b) => b[1] - a[1]);
    if (!ent.length) return `<p class="empty">Belum ada data.</p>`;
    const top = Math.max(1, ent[0][1]);
    return `<ul class="rows">${ent.map(([k, v]) => `<li class="${cls && BOOK.includes(k) ? "bk" : ""}"><span>${esc(nice(k))}</span><b>${num(v)}${total ? ` <span class="muted">· ${Math.round(v / total * 100)}%</span>` : ""}</b><span class="bar"><i style="width:${v / top * 100}%"></i></span></li>`).join("")}</ul>`;
  };
  const totalViews = s.views || 0;

  $("#stats").innerHTML = `
    <div class="kpis">
      <div class="kpi"><b>${num(s.visitors)}</b><span>Pengunjung unik</span></div>
      <div class="kpi"><b>${num(s.views)}</b><span>Total kunjungan</span></div>
      <div class="kpi hl"><b>${num(book)}</b><span>Klik booking (WA + Agoda + Traveloka + tiket.com)</span></div>
      <div class="kpi"><b>${String(conv).replace(".", ",")}%</b><span>Pengunjung yang klik booking</span></div>
    </div>
    <div class="card" style="margin-top:14px">
      <h3>Kunjungan dan klik booking per hari</h3>
      <div class="chart" role="img" aria-label="Grafik kunjungan dan klik booking ${days} hari terakhir">
        ${series.map(r => `<div class="col" title="${fmtD(r.d)}: ${r.views} kunjungan, ${r.bookings} booking"><i style="height:${r.views / max * 100}%"></i>${r.bookings ? `<em style="height:${Math.max(2, r.bookings / max * 100)}%"></em>` : ""}</div>`).join("")}
      </div>
      <div class="axis"><span>${fmtD(series[0].d)}</span><span>${fmtD(series[series.length - 1].d)}</span></div>
      <div class="legend"><span>Kunjungan</span><span>Klik booking</span></div>
    </div>
    <div class="grid2" style="margin-top:14px">
      <div class="card"><h3>Klik per tombol</h3>${list(clicks, 0, "bk")}</div>
      <div class="card stack">
        <div><h3>Asal pengunjung</h3>${list(Object.fromEntries((s.referrers || []).map(r => [r.r, r.n])), totalViews)}</div>
        <div><h3>Perangkat</h3>${list(s.devices || {}, totalViews)}</div>
        <div><h3>Bahasa yang dipilih</h3>${list(Object.fromEntries(Object.entries(s.langs || {}).map(([k, v]) => [k === "en" ? "English" : k === "id" ? "Indonesia" : k, v])), totalViews)}</div>
      </div>
    </div>
    <p class="muted" style="margin-top:14px">Tips: tambahkan <code>?utm_source=instagram</code> atau <code>?utm_source=tiktok</code> di link bio supaya asal pengunjung tercatat dengan jelas.</p>`;
}

// ---------- link & teks ----------
function viewLinks() {
  $("#main").innerHTML = `
    <div class="sec-h"><div><h2>Link &amp; teks</h2><p class="muted">Semua tombol di halaman memakai link di sini.</p></div></div>
    <div class="stack">
      <div class="card stack"><h3>Booking &amp; lokasi</h3>
        <div class="grid2">
          ${inp("links.whatsapp", "Nomor WhatsApp (format 62…)", "tel", "6285177000657")}
          ${inp("links.maps", "Link Google Maps", "url")}
          ${inp("links.agoda", "Link Agoda", "url")}
          ${inp("links.traveloka", "Link Traveloka", "url")}
          ${inp("links.tiket", "Link tiket.com", "url")}
        </div>
        <div class="grid2">
          ${txt("waMessage.en", "Pesan WhatsApp otomatis (English)")}
          ${txt("waMessage.id", "Pesan WhatsApp otomatis (Indonesia)")}
        </div>
      </div>
      <div class="card stack"><h3>Media sosial</h3>
        <div class="grid2">
          ${inp("links.instagram", "Link Instagram", "url")}
          ${inp("handles.instagram", "Nama akun Instagram", "text", "@bamavillabatu")}
          ${inp("links.tiktok", "Link TikTok", "url")}
          ${inp("handles.tiktok", "Nama akun TikTok", "text", "@bamainnvillas")}
        </div>
      </div>
      <div class="card stack"><h3>Teks utama</h3>
        <div class="grid2">
          ${inp("tagline.en", "Tagline (English)")}
          ${inp("tagline.id", "Tagline (Indonesia)")}
        </div>
        ${inp("address", "Alamat")}
        <div class="grid2">
          ${txt("roomsNote.en", "Catatan di bawah katalog (English)")}
          ${txt("roomsNote.id", "Catatan di bawah katalog (Indonesia)")}
        </div>
      </div>
    </div>`;
}

// ---------- foto manager ----------
function photoGrid(path) {
  const arr = getP(path) || [];
  return `<div class="photos" data-photos="${path}">
    ${arr.map((p, i) => `<div class="ph"><span class="no">${i + 1}</span><img src="${esc(src(p))}" alt="Foto ${i + 1}" loading="lazy">
      <div class="ctl"><button type="button" data-mv="-1" data-i="${i}" aria-label="Geser ke kiri"${i === 0 ? " disabled" : ""}>←</button><button type="button" class="del" data-del="${i}" aria-label="Hapus foto">✕</button><button type="button" data-mv="1" data-i="${i}" aria-label="Geser ke kanan"${i === arr.length - 1 ? " disabled" : ""}>→</button></div></div>`).join("")}
    <label class="add">+ Tambah foto<br><span class="muted">bisa pilih beberapa</span><input type="file" accept="image/*" multiple data-up="${path}"></label>
  </div>`;
}
function singlePhoto(path, label) {
  return `<div class="single stack"><h3>${esc(label)}</h3><img src="${esc(src(getP(path)))}" alt="${esc(label)}">
    <label class="b sm" style="display:inline-flex;width:max-content">Ganti foto<input type="file" accept="image/*" data-one="${path}" hidden></label></div>`;
}

async function compress(file, max = 1600) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new Error("File bukan gambar yang bisa dibaca");
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, "image/jpeg", 0.82));
}
async function upload(file, folder) {
  const blob = await compress(file);
  const name = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage.from("photos").upload(name, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw error;
  return sb.storage.from("photos").getPublicUrl(name).data.publicUrl;
}
const folderOf = path => path.replace(/\.\d+\./g, "-").replace(/\W+/g, "-");

// ---------- kamar ----------
function viewRooms() {
  const rooms = D.rooms || (D.rooms = []);
  $("#main").innerHTML = `
    <div class="sec-h"><div><h2>Kamar &amp; harga</h2><p class="muted">Urutan di sini sama dengan urutan di halaman.</p></div>
      <button class="b" type="button" data-room-add>+ Tambah tipe kamar</button></div>
    <div class="stack">${rooms.map((r, i) => `
      <div class="card stack room-card">
        <div class="sec-h" style="margin:0"><h3>${esc((r.name || {}).en || "Kamar baru")}</h3>
          <div class="acts"><button class="b sm" data-room-mv="-1" data-i="${i}"${i === 0 ? " disabled" : ""}>↑ Naik</button><button class="b sm" data-room-mv="1" data-i="${i}"${i === rooms.length - 1 ? " disabled" : ""}>↓ Turun</button><button class="b sm dan" data-room-del="${i}">Hapus</button></div></div>
        <div class="grid2">
          ${inp(`rooms.${i}.name.en`, "Nama (English)")}${inp(`rooms.${i}.name.id`, "Nama (Indonesia)")}
          ${inp(`rooms.${i}.price`, "Harga", "text", "Rp650.000")}
          <label style="align-self:center"><input type="checkbox" data-check="rooms.${i}.featured"${r.featured ? " checked" : ""} style="width:auto;min-height:auto;margin-right:8px">Tampilkan dengan bingkai emas (unggulan)</label>
          ${inp(`rooms.${i}.unit.en`, "Satuan harga (English)", "text", "/night")}${inp(`rooms.${i}.unit.id`, "Satuan harga (Indonesia)", "text", "/malam")}
          ${inp(`rooms.${i}.meta.en`, "Info singkat (English)", "text", "24 m² · 2 rooms")}${inp(`rooms.${i}.meta.id`, "Info singkat (Indonesia)", "text", "24 m² · 2 kamar")}
          ${inp(`rooms.${i}.tag.en`, "Label kecil, boleh kosong (English)")}${inp(`rooms.${i}.tag.id`, "Label kecil, boleh kosong (Indonesia)")}
          ${area(`rooms.${i}.features.en`, "Fasilitas kamar (English)", "satu per baris")}${area(`rooms.${i}.features.id`, "Fasilitas kamar (Indonesia)", "satu per baris")}
        </div>
        <div><h3>Foto</h3><p class="muted">Foto pertama tampil paling awal di galeri.</p>${photoGrid(`rooms.${i}.photos`)}</div>
      </div>`).join("")}</div>`;
}

// ---------- foto & fasilitas ----------
function viewPhotos() {
  $("#main").innerHTML = `
    <div class="sec-h"><div><h2>Foto &amp; fasilitas</h2><p class="muted">Foto kamar diatur di tab Kamar &amp; harga.</p></div></div>
    <div class="stack">
      <div class="card grid2">${singlePhoto("hero", "Foto utama (paling atas)")}${singlePhoto("view", "Foto pemandangan (bagian wisata)")}</div>
      <div class="card stack"><h3>Galeri fasilitas</h3>${photoGrid("facilities.photos")}</div>
      <div class="card grid2">
        ${area("facilities.items.en", "Daftar fasilitas (English)", "satu per baris")}
        ${area("facilities.items.id", "Daftar fasilitas (Indonesia)", "satu per baris")}
      </div>
    </div>`;
}

// ---------- wisata ----------
function viewNearby() {
  const n = D.nearby || (D.nearby = []);
  $("#main").innerHTML = `
    <div class="sec-h"><div><h2>Wisata terdekat</h2><p class="muted">Kolom tujuan bisa diisi nama tempat (dicari di Google Maps) atau link Google Maps langsung.</p></div>
      <button class="b" type="button" data-near-add>+ Tambah tempat</button></div>
    <div class="card">${n.map((r, i) => `
      <div class="near-row">
        ${inp(`nearby.${i}.min`, "Menit", "number")}
        ${inp(`nearby.${i}.name.en`, "Nama (English)")}
        ${inp(`nearby.${i}.name.id`, "Nama (Indonesia)")}
        <div class="q">${inp(`nearby.${i}.q`, "Tujuan di Google Maps")}</div>
        <div class="acts"><button class="b sm" data-near-mv="-1" data-i="${i}" aria-label="Naik"${i === 0 ? " disabled" : ""}>↑</button><button class="b sm" data-near-mv="1" data-i="${i}" aria-label="Turun"${i === n.length - 1 ? " disabled" : ""}>↓</button><button class="b sm dan" data-near-del="${i}" aria-label="Hapus">✕</button></div>
      </div>`).join("") || `<p class="empty">Belum ada tempat.</p>`}</div>`;
}

// ---------- backup ----------
function viewBackup() {
  $("#main").innerHTML = `
    <div class="sec-h"><div><h2>Backup</h2><p class="muted">Simpan salinan konten sebelum perubahan besar.</p></div></div>
    <div class="grid2">
      <div class="card stack"><h3>Unduh backup</h3><p class="muted">File JSON berisi semua link, teks, harga, dan daftar foto.</p><button class="b" type="button" id="dl">Unduh backup</button></div>
      <div class="card stack"><h3>Pulihkan dari backup</h3><p class="muted">Pilih file backup, lalu tekan Simpan.</p><label class="b" style="width:max-content">Pilih file<input type="file" accept="application/json,.json" id="restore" hidden></label></div>
      <div class="card stack"><h3>Kembali ke konten awal</h3><p class="muted">Mengisi ulang semua isian dengan konten bawaan dari website. Belum tersimpan sampai Anda menekan Simpan.</p><button class="b dan" type="button" id="reset">Isi dengan konten awal</button></div>
    </div>`;
  $("#dl").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 2)], { type: "application/json" }));
    a.download = `bama-backup-${new Date().toLocaleDateString("sv-SE")}.json`; a.click();
  };
  $("#restore").onchange = async e => {
    try { D = Object.assign(clone(window.BAMA_DEFAULT), JSON.parse(await e.target.files[0].text())); dirty(); toast("Backup dimuat. Tekan Simpan untuk menerapkan."); }
    catch (err) { toast("File backup tidak valid."); }
  };
  $("#reset").onclick = () => { D = clone(window.BAMA_DEFAULT); dirty(); toast("Konten awal dimuat. Tekan Simpan untuk menerapkan."); };
}

// ---------- event editor ----------
const main = $("#main");
main.addEventListener("input", e => {
  const el = e.target;
  if (el.dataset.bind) setP(el.dataset.bind, el.type === "number" ? Number(el.value) : el.value);
  else if (el.dataset.lines) setP(el.dataset.lines, el.value.split("\n").map(s => s.trim()).filter(Boolean));
  else if (el.dataset.check) setP(el.dataset.check, el.checked);
  else return;
  dirty();
});
main.addEventListener("change", async e => {
  const el = e.target;
  if (el.dataset.check) { setP(el.dataset.check, el.checked); dirty(); return; }
  const many = el.dataset.up, one = el.dataset.one;
  if (!many && !one) return;
  const files = [...el.files]; if (!files.length) return;
  const path = many || one;
  try {
    toast(`Mengunggah ${files.length} foto…`, 60000);
    const urls = [];
    for (const [i, f] of files.entries()) { toast(`Mengunggah foto ${i + 1} dari ${files.length}…`, 60000); urls.push(await upload(f, folderOf(path))); }
    if (many) setP(path, (getP(path) || []).concat(urls)); else setP(path, urls[0]);
    dirty(); rerender(); toast("Foto terunggah. Tekan Simpan supaya tampil di website.");
  } catch (err) { toast("Gagal mengunggah: " + (err.message || err), 6000); }
});
main.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const grid = b.closest("[data-photos]");
  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };
  if (grid) {
    const arr = getP(grid.dataset.photos);
    if (b.dataset.mv) move(arr, +b.dataset.i, +b.dataset.mv);
    else if (b.dataset.del != null) { if (!confirmDel(b)) return; arr.splice(+b.dataset.del, 1); }
    else return;
  } else if (b.hasAttribute("data-room-add")) {
    D.rooms.push({ featured: false, tag: { en: "", id: "" }, name: { en: "New room", id: "Kamar baru" }, price: "Rp", unit: { en: "/night", id: "/malam" }, meta: { en: "", id: "" }, features: { en: [], id: [] }, photos: [] });
  } else if (b.dataset.roomMv) move(D.rooms, +b.dataset.i, +b.dataset.roomMv);
  else if (b.dataset.roomDel != null) { if (!confirmDel(b)) return; D.rooms.splice(+b.dataset.roomDel, 1); }
  else if (b.hasAttribute("data-near-add")) D.nearby.push({ min: 10, name: { en: "", id: "" }, q: "" });
  else if (b.dataset.nearMv) move(D.nearby, +b.dataset.i, +b.dataset.nearMv);
  else if (b.dataset.nearDel != null) D.nearby.splice(+b.dataset.nearDel, 1);
  else return;
  dirty(); rerender();
});
// klik hapus dua kali untuk konfirmasi
function confirmDel(b) {
  if (b.dataset.sure) return true;
  b.dataset.sure = "1"; const old = b.textContent; b.textContent = "Yakin?";
  setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = old; } }, 3000);
  return false;
}

// ---------- simpan ----------
$("#save").addEventListener("click", async () => {
  const btn = $("#save"); btn.disabled = true; btn.textContent = "Menyimpan…";
  const { error } = await sb.from("site_content").upsert({ id: 1, data: D, updated_at: new Date().toISOString() });
  btn.disabled = false; btn.textContent = "Simpan";
  if (error) { toast("Gagal menyimpan: " + error.message, 6000); return; }
  saved = clone(D); dirty(); toast("Tersimpan. Website sudah memakai konten terbaru.");
});
$("#discard").addEventListener("click", () => { D = clone(saved && saved.links ? saved : window.BAMA_DEFAULT); dirty(); rerender(); toast("Perubahan dibatalkan."); });
addEventListener("beforeunload", e => { if ($("#savebar").classList.contains("on")) { e.preventDefault(); e.returnValue = ""; } });

boot();
}
