// ===== EDIT DI SINI =====
const WA_LINK = "https://wa.me/6285879518201";          // ganti nomor WA kamu (62..., tanpa +)
const IG_LINK = "https://instagram.com/camerollen";
const TIKTOK_LINK = "https://www.tiktok.com/@helenapollina"; // ganti dengan akun TikTok kamu

// photos: kosongkan [] = otomatis baca folder images/<id>/ (1.jpg, 2.jpeg, 3.png, ...).
// Kalau nama file bukan angka, isi manual, mis. ["images/focus/a.jpg","images/focus/b.jpg"]
const PACKAGES = [
  { id: "focus",    name: "Focus on you",     photos: [], info: ["Untuk satu orang", "Durasi 60 menit", "Take unlimited foto", "15 Edited foto", "Rp170.000,00"] },
  { id: "bestizzo", name: "Bestizzo",         photos: [], info: ["Untuk dua orang", "Durasi 60 menit", "Take unlimited foto", "18 Edited foto", "Rp200.000,00"] },
  { id: "love",     name: "Love in Roll",     photos: [], info: ["Untuk couple", "Durasi 60 menit", "Take unlimited foto", "18 Edited foto", "Rp200.000,00"] },
  { id: "home",     name: "Back to Home",     photos: [], info: ["Untuk satu orang, include keluarga dan teman", "Durasi 90 menit", "Take unlimited foto", "25 Edited foto", "Rp250.000,00"] },
  { id: "rolling",  name: "Rolling Together", photos: [], info: ["Untuk grup max lima orang (apabila >5 orang, +Rp50.000,00/orang)", "Durasi 90 menit", "Take unlimited foto", "25 Edited foto", "Rp275.000,00"] }
];

// Halaman Home — sesuaikan isi syarat & ketentuan
const TERMS = [
  "Keep slot dilakukan melalui booking dan membayar DP Rp50.000,00.",
  "Ketika booking, wajib mencantumkan informasi berupa nama, hari/tanggal, jam, dan lokasi.",
  "Pelunasan dilakukan di hari-H sesi foto.",
  "Reschedule dapat dilakukan maksimal H-7 sesi foto (apabila masih tersedia slotnya).",
  "Foto raw akan dikirimkan seluruhnya ke klien maksimal H+2 dari sesi foto melalui Google Drive",
  "Klien diperkenankan memilih foto yang akan diedit dengan mengirimkan daftar kode foto, hingga batas waktu dua minggu setelah sesi foto.",
  "Hasil editan akan dikirimkan maksimal h+7 dari pengiriman daftar edit melalui Google Drive selama 1 bulan."
];

// Slideshow halaman package (maks. 10 foto, fade). Kosong [] = otomatis baca folder images/slides/
const SLIDES = [];

// Halaman Information — semua direktori langsung tampil
const INFO = [
  { id: "book", name: "How to book", body: `<ol>
      <li>Pilih paket di menu "package" dan "portofolio".</li>
      <li>Hubungi admin lewat WhatsApp dan isi form yang telah diberikan (nama, hari/tanggal, jam, lokasi, dan paket).</li>
      <li>Tunggu konfirmasi jadwal dan biaya transport dari admin.</li>
      <li>Lakukan pembayaran DP untuk keep slot.</li>
      <li>Sesi foto dilaksanakan, lalu hasil edit dikirim.</li></ol>` },
  { id: "extra", name: "Additional", body: `<ul>
      <li>Extra time : Rp60.000,00/30 menit (dapat dilakukan apabila tidak ada antrian foto di sesi foto selanjutnya).</li>
      <li>Khusus group package "Rolling Together" add member dikenakan biaya : Rp50.000,00/orang.</li>
      <li>Free transport bagi lokasi foto yang berada di area kampus Kota Yogyakarta dan sekitarnya.</li>
      <li>Free transport bagi lokasi foto yang berada di area kampus di Kabupaten Klaten dan sekitarnya.</li>
      <li>Tambahan transport bagi lokasi foto yang berada di area kampus di Surakarta (Rp20.000 - Rp30.000).</li>
      <li>Extra edit foto : Rp5000,00/foto.</li></ul>` },
  { id: "contact", name: "Contact", body: `<ul class="links">
      <li>Instagram : <a href="${IG_LINK}" target="_blank" rel="noopener">@camerollen</a></li>
      <li>TikTok : <a href="${TIKTOK_LINK}" target="_blank" rel="noopener">@helenapollina</a></li>
      <li>WhatsApp for booking : <a href="${WA_LINK}" target="_blank" rel="noopener">chat admin</a></li></ul>` }
];
// ========================

const $ = s => document.querySelector(s);
const app = $("#app");
const VIEWS = ["home", "package", "portofolio", "info"];
let open = null;                 // halaman package: satu paket terbuka
const openPorto = new Set();     // halaman portofolio: boleh banyak yang terbuka
let view = "home";
let slideIdx = 0;                // foto slideshow yang sedang tampil (tidak reset saat klik)
let pendingGo = null;            // paket tujuan dari link "Portofolio ›"

const photo = (src, cls = "", x = 30) => src
  ? `<img class="${cls}" src="${src}" alt="Foto Camerollen" loading="lazy">`
  : `<div class="ph ${cls}" style="--x:${x}%" role="img" aria-label="Foto belum diisi"></div>`;

function list(items, isOpen, bodyOf) {
  return items.map(p => {
    const o = isOpen(p.id);
    const btn = `<button class="pill" data-id="${p.id}" aria-expanded="${o}">${p.name}</button>`;
    return o ? `<div class="box">${btn}${bodyOf(p)}</div>` : btn;
  }).join("");
}

const packageBody = p => `<ul>${p.info.map(i => `<li>${i}</li>`).join("")}</ul><a class="more" href="#portofolio" data-go="${p.id}">Portofolio ›</a>`;
const portoBody = p => {
  const arr = photosOf[p.id];
  if (!arr) { loadPhotos(p); return `<p class="hint">memuat foto…</p>`; }
  return `<div class="slider" tabindex="0" aria-label="Portofolio ${p.name}">${(arr.length ? arr : [0,0,0,0,0]).map(s => photo(s)).join("")}</div><p class="hint">slide ›</p>`;
};

// ---------- Baca foto otomatis dari folder (1.jpg, 2.jpeg, ...) ----------
const EXTS = ["jpg", "jpeg", "png", "webp"];
const probe = src => new Promise(r => { const i = new Image(); i.onload = () => r(src); i.onerror = () => r(null); i.src = src; });
async function scan(folder, max) {
  const out = [];
  for (let n = 1; n <= max; n++) {
    const hit = (await Promise.all(EXTS.map(e => probe(`${folder}/${n}.${e}`)))).find(Boolean);
    if (!hit) break;
    out.push(hit);
  }
  return out;
}
const photosOf = {}, busy = new Set();
async function loadPhotos(p) {                           // dibaca saat paket pertama kali dibuka
  if (busy.has(p.id)) return; busy.add(p.id);
  photosOf[p.id] = p.photos.length ? p.photos : await scan(`images/${p.id}`, 30);
  if (view === "portofolio") render();
}
let slideList = null;
async function loadSlides() {
  if (slideList || busy.has("slides")) return; busy.add("slides");
  slideList = (SLIDES.length ? SLIDES : await scan("images/slides", 10)).slice(0, 10);
  if (view === "package") render();
}

let timer;
function startShow() {                                  // fade antar 10 foto
  clearInterval(timer);
  const s = [...app.querySelectorAll(".show>*")];
  if (s.length < 2) return;
  let i = Math.max(0, s.findIndex(el => el.classList.contains("on")));   // lanjut dari foto yang sedang tampil
  timer = setInterval(() => { s[i].classList.remove("on"); i = slideIdx = (i + 1) % s.length; s[i].classList.add("on"); }, 2000);
}

function render() {
  let html = `<h1 class="sub">your moment, rolled in camerollen</h1>`;
  if (view === "home") {
    html += `<p class="sub">available in Jogja, Klaten, and Solo</p>
      <div class="box"><h2 class="pill">Terms &amp; Conditions</h2><ol>${TERMS.map(t => `<li>${t}</li>`).join("")}</ol></div>`;
  } else if (view === "package") {
    html += list(PACKAGES, id => id === open, packageBody);
    loadSlides();                                         // slideshow selalu tampil, juga saat paket dibuka
    const n = slideList ? (slideList.length || 10) : 1;   // belum terbaca: 1 placeholder; folder kosong: 10 placeholder
    const on = slideIdx % n;
    html += `<div class="show">${Array.from({ length: n }, (_, i) => photo(slideList?.[i], i === on ? "on" : "", (i * 37) % 60 + 20)).join("")}</div>`;
  } else if (view === "portofolio") {
    html += list(PACKAGES, id => openPorto.has(id), portoBody);   // awalnya tertutup semua
  } else {
    html += INFO.map(i => `<div class="box"><h2 class="pill">${i.name}</h2>${i.body}</div>`).join("");
    html += `<p class="closing">camera, roll, and catch you!</p>`;
  }
  app.innerHTML = html;
  startShow();
}

app.addEventListener("click", e => {
  const go = e.target.closest("[data-go]");
  if (go) {                                                     // buka paket itu di portofolio, lalu geser ke sana
    e.preventDefault();
    openPorto.add(go.dataset.go);
    pendingGo = go.dataset.go;
    location.hash = "portofolio";
    return;
  }
  const pill = e.target.closest("button.pill");
  if (!pill) return;
  const id = pill.dataset.id;
  if (view === "portofolio") openPorto.has(id) ? openPorto.delete(id) : openPorto.add(id);   // buka/tutup, yang lain tetap
  else open = open === id ? null : id;
  render();
  app.querySelector(`[data-id="${id}"]`)?.focus();
});

// ---------- Routing hash ----------
function route() {
  const h = location.hash.slice(1);
  view = VIEWS.includes(h) ? h : "home";
  document.querySelectorAll("[data-nav]").forEach(a =>
    a.dataset.nav === view ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  render();
  const box = pendingGo && app.querySelector(`[data-id="${pendingGo}"]`)?.closest(".box");
  pendingGo = null;
  box ? box.scrollIntoView({ block: "start" }) : window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();
