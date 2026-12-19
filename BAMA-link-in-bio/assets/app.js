{
const CFG = window.BAMA_CONFIG || {};
const ON = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
const API = (CFG.SUPABASE_URL || "").replace(/\/$/, "") + "/rest/v1";
// Kunci baru (sb_publishable_...) cukup lewat header apikey; kunci lama (anon, JWT eyJ...) juga dikirim sebagai Bearer.
const KEY = CFG.SUPABASE_ANON_KEY || "";
const HDR = KEY.startsWith("eyJ") ? { apikey: KEY, Authorization: "Bearer " + KEY } : { apikey: KEY };

const T = {
  en: {
    wa: "WhatsApp for booking", waSub: "Book direct, stay easy",
    cat: "See room catalog", catSub: "Hotel rooms and 3-bedroom villa",
    map: "Location on Google Maps", mapSub: "Sumbergondo, Bumiaji, Batu",
    or: "Or book on", rooms: "Room <i>catalog</i>",
    fac: "Hotel <i>facilities</i>", near: "Close to every <i>Batu attraction</i>",
    min: "min", nearNote: "Approximate driving time from BAMA Inn & Villas. Tap a place to open the route in Google Maps.",
    prev: "Previous photo", next: "Next photo", bookOn: "Book on",
    social: "Social media", viewAlt: "Mountain and Batu city view from BAMA", heroAlt: "BAMA Inn & Villas pool at sunset"
  },
  id: {
    wa: "WhatsApp untuk booking", waSub: "Book direct, stay easy",
    cat: "Lihat katalog kamar", catSub: "Hotel room dan 3 bedroom villa",
    map: "Lokasi Google Maps", mapSub: "Sumbergondo, Bumiaji, Kota Batu",
    or: "Atau pesan lewat", rooms: "Katalog <i>kamar</i>",
    fac: "Fasilitas <i>hotel</i>", near: "Dekat ke semua <i>wisata Batu</i>",
    min: "menit", nearNote: "Perkiraan waktu berkendara dari BAMA Inn & Villas. Ketuk tempat tujuan untuk membuka rute di Google Maps.",
    prev: "Foto sebelumnya", next: "Foto berikutnya", bookOn: "Pesan di",
    social: "Media sosial", viewAlt: "Pemandangan gunung dan kota Batu dari BAMA", heroAlt: "Kolam renang BAMA Inn & Villas saat senja"
  }
};

const ICON = {
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.6 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.1.1-1.8-.1-3-1-5-3.9-5.2-4.1-.2-.2-1.2-1.6-1.2-3s.8-2.2 1-2.5c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6c-.2.2-.3.4-.1.7.6 1 1.4 1.8 2.4 2.4.3.2.5.1.7-.1l.7-.8c.2-.2.4-.2.6-.1l2 1c.3.1.4.2.5.3 0 .2 0 .8-.2 1.4Z"/></svg>',
  bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 18V8m0 6h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  go: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 11 21 3l-8 18-2-8-8-2Z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  tt: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.5 3c.4 2.2 1.8 3.6 4 3.8v3.1c-1.5 0-2.8-.4-4-1.2v6.1a5.8 5.8 0 1 1-5-5.7v3.2a2.6 2.6 0 1 0 1.8 2.5V3h3.2Z"/></svg>'
};

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tx = (o, l) => (o && typeof o === "object") ? (o[l] || o.en || o.id || "") : (o || "");
const safeUrl = u => /^(https?:)?\/\//i.test(u || "") || /^[\w./-]+$/.test(u || "") ? u : "#";
const fmtPhone = n => { const d = String(n || "").replace(/\D/g, ""); return d.startsWith("62") ? "+62 " + d.slice(2).replace(/(\d{3})(\d{4})(\d+)/, "$1-$2-$3") : d; };
const store = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch (e) { } } };

let lang = (new URLSearchParams(location.search).get("lang") || store.get("bama_lang") || "en").toLowerCase();
if (!T[lang]) lang = "en";
let C = window.BAMA_DEFAULT;

function gallery(photos, alt, t) {
  const p = (photos || []).filter(Boolean);
  if (!p.length) return "";
  const nav = p.length > 1 ? `<button class="nav prev" type="button" aria-label="${esc(t.prev)}">‹</button><button class="nav next" type="button" aria-label="${esc(t.next)}">›</button><span class="cnt">1/${p.length}</span>` : "";
  return `<div class="gal"><div class="track">${p.map((s, i) => `<img src="${esc(safeUrl(s))}" alt="${esc(alt)} ${i + 1}" loading="lazy">`).join("")}</div>${nav}</div>`;
}

function render() {
  const t = T[lang], L = C.links || {};
  document.documentElement.lang = lang;
  document.querySelectorAll(".lang button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  const wa = "https://wa.me/" + String(L.whatsapp || "").replace(/\D/g, "");
  const waBook = wa + "?text=" + encodeURIComponent(tx(C.waMessage, lang));

  document.getElementById("hero").style.backgroundImage = `url("${safeUrl(C.hero)}")`;
  document.getElementById("hero").setAttribute("aria-label", t.heroAlt);
  document.getElementById("tagline").textContent = tx(C.tagline, lang);
  document.getElementById("addr").textContent = C.address || "";

  document.getElementById("links").innerHTML = `
    <a class="btn main" href="${esc(waBook)}" target="_blank" rel="noopener" data-t="book_whatsapp">${ICON.wa}<span>${esc(t.wa)}<small>${esc(fmtPhone(L.whatsapp))} · ${esc(t.waSub)}</small></span></a>
    <a class="btn" href="#rooms" data-t="catalog">${ICON.bed}<span>${esc(t.cat)}<small>${esc(t.catSub)}</small></span></a>
    <a class="btn" href="${esc(safeUrl(L.maps))}" target="_blank" rel="noopener" data-t="maps">${ICON.pin}<span>${esc(t.map)}<small>${esc(t.mapSub)}</small></span></a>
    <p class="lbl">${esc(t.or)}</p>
    <div class="ota">
      <a class="btn ag" href="${esc(safeUrl(L.agoda))}" target="_blank" rel="noopener" data-t="book_agoda" aria-label="${esc(t.bookOn)} Agoda"><img src="assets/img/agoda.png" alt="Agoda" width="70" height="36"></a>
      <a class="btn tv" href="${esc(safeUrl(L.traveloka))}" target="_blank" rel="noopener" data-t="book_traveloka" aria-label="${esc(t.bookOn)} Traveloka"><img src="assets/img/traveloka.png" alt="Traveloka" width="91" height="20"></a>
      <a class="btn tk" href="${esc(safeUrl(L.tiket))}" target="_blank" rel="noopener" data-t="book_tiket" aria-label="${esc(t.bookOn)} tiket.com"><img src="assets/img/tiket.png" alt="tiket.com" width="92" height="20"></a>
    </div>`;

  document.getElementById("rooms-h").innerHTML = t.rooms;
  document.getElementById("room-list").innerHTML = (C.rooms || []).map(r => `
    <article class="room${r.featured ? " villa" : ""}">
      ${gallery(r.photos, tx(r.name, lang), t)}
      <div class="b">
        ${tx(r.tag, lang) ? `<span class="tag">${esc(tx(r.tag, lang))}</span>` : ""}
        <div class="t"><h3>${esc(tx(r.name, lang))}</h3><span class="price">${esc(r.price)} <small>${esc(tx(r.unit, lang))}</small></span></div>
        <p class="meta">${esc(tx(r.meta, lang))}</p>
        <ul class="feat">${((r.features || {})[lang] || (r.features || {}).en || []).map(f => `<li>${esc(f)}</li>`).join("")}</ul>
      </div>
    </article>`).join("");
  document.getElementById("rooms-note").textContent = tx(C.roomsNote, lang);

  const F = C.facilities || {};
  document.getElementById("fac-h").innerHTML = t.fac;
  document.getElementById("fac-gal").innerHTML = gallery(F.photos, tx(t.fac.replace(/<[^>]+>/g, ""), lang), t);
  document.getElementById("fac-gal").hidden = !(F.photos || []).length;
  document.getElementById("fac-list").innerHTML = ((F.items || {})[lang] || (F.items || {}).en || []).map(f => `<div>${esc(f)}</div>`).join("");

  document.getElementById("near-h").innerHTML = t.near;
  const v = document.getElementById("view");
  v.src = safeUrl(C.view); v.alt = t.viewAlt; v.hidden = !C.view;
  document.getElementById("near-list").innerHTML = (C.nearby || []).map(n => {
    const href = /^https?:\/\//i.test(n.q || "") ? n.q : "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(n.q || tx(n.name, "en"));
    return `<li><a href="${esc(href)}" target="_blank" rel="noopener" data-t="nearby:${esc(tx(n.name, "en"))}"><b>${esc(n.min)}<small>${esc(t.min)}</small></b><span>${esc(tx(n.name, lang))}</span>${ICON.go}</a></li>`;
  }).join("");
  document.getElementById("near-note").textContent = t.nearNote;

  const H = C.handles || {};
  document.getElementById("soc").setAttribute("aria-label", t.social);
  document.getElementById("soc").innerHTML = `
    <a href="${esc(safeUrl(L.instagram))}" target="_blank" rel="noopener" aria-label="Instagram" data-t="social_instagram">${ICON.ig}</a>
    <a href="${esc(wa)}" target="_blank" rel="noopener" aria-label="WhatsApp" data-t="social_whatsapp">${ICON.wa}</a>
    <a href="${esc(safeUrl(L.tiktok))}" target="_blank" rel="noopener" aria-label="TikTok" data-t="social_tiktok">${ICON.tt}</a>`;
  document.getElementById("handles").textContent = `IG ${H.instagram || ""} · TikTok ${H.tiktok || ""}`;
  document.getElementById("phone").textContent = "WhatsApp " + fmtPhone(L.whatsapp);
  document.getElementById("copy").textContent = `© ${new Date().getFullYear()} ${C.name || "BAMA Inn & Villas"}, Kota Batu`;

  initGalleries();
}

function initGalleries() {
  for (const g of document.querySelectorAll(".gal")) {
    const tr = g.querySelector(".track"), n = tr.children.length, c = g.querySelector(".cnt");
    if (n < 2) continue;
    const go = d => { const i = Math.round(tr.scrollLeft / tr.clientWidth); tr.scrollTo({ left: Math.max(0, Math.min(n - 1, i + d)) * tr.clientWidth, behavior: "smooth" }) };
    g.querySelector(".prev").addEventListener("click", () => go(-1));
    g.querySelector(".next").addEventListener("click", () => go(1));
    tr.tabIndex = 0;
    tr.addEventListener("keydown", e => { if (e.key === "ArrowLeft") { e.preventDefault(); go(-1) } if (e.key === "ArrowRight") { e.preventDefault(); go(1) } });
    tr.addEventListener("scroll", () => { c.textContent = (Math.round(tr.scrollLeft / tr.clientWidth) + 1) + "/" + n }, { passive: true });
  }
}

// ---- statistik (anonim: tanpa cookie, hanya ID acak di browser) ----
let vid = store.get("bama_vid");
if (!vid) { vid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); store.set("bama_vid", vid); }
const device = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : (/iPad|Tablet/i.test(navigator.userAgent) ? "tablet" : "desktop");
let ref = "";
try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) { }
const utm = new URLSearchParams(location.search).get("utm_source");
if (utm) ref = utm;

function track(type, label) {
  if (!ON) return;
  try {
    fetch(API + "/events", {
      method: "POST", keepalive: true,
      headers: Object.assign({ "Content-Type": "application/json", Prefer: "return=minimal" }, HDR),
      body: JSON.stringify({ type, label: (label || "").slice(0, 80), lang, visitor: vid, referrer: ref.slice(0, 200), device })
    }).catch(() => { });
  } catch (e) { }
}

document.addEventListener("click", e => {
  const a = e.target.closest("[data-t]");
  if (a) track("click", a.dataset.t);
  const b = e.target.closest(".lang button");
  if (b && b.dataset.lang !== lang) { lang = b.dataset.lang; store.set("bama_lang", lang); render(); }
});

render();

async function loadRemote() {
  if (!ON) return;
  try {
    const r = await fetch(API + "/site_content?id=eq.1&select=data", { headers: HDR });
    if (!r.ok) return;
    const rows = await r.json();
    if (rows[0] && rows[0].data) { const d = rows[0].data; C = Object.assign({}, window.BAMA_DEFAULT, d, { links: Object.assign({}, window.BAMA_DEFAULT.links, d.links) }); render(); }
  } catch (e) { }
}
loadRemote().finally(() => track("view", location.pathname));
}
