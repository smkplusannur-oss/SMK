import { SCHOOL_LOGO_SVG, getState, updateState, subscribe, playClickSound, pullFromGoogleSheets } from './store.js';
import * as Kalender from './modules/kalender.js';
import * as AgendaGuru from './modules/agenda-guru.js';
import * as IzinTugas from './modules/izin-tugas.js';
import * as PresensiSiswa from './modules/presensi-siswa.js';
import * as Penyambutan from './modules/penyambutan.js';
import * as Piket from './modules/piket.js';
import * as TodoDivisi from './modules/todo-divisi.js';
import * as Disposisi from './modules/disposisi.js';
import * as Saran from './modules/saran.js';
import * as DataPegawai from './modules/data-pegawai.js';
import * as Rapat from './modules/rapat.js';
import * as BukuTamu from './modules/buku-tamu.js';

const MODULES = {
  'kalender': Kalender,
  'agenda-guru': AgendaGuru,
  'izin-tugas': IzinTugas,
  'presensi-siswa': PresensiSiswa,
  'penyambutan': Penyambutan,
  'piket': Piket,
  'todo-divisi': TodoDivisi,
  'disposisi': Disposisi,
  'saran': Saran,
  'data-pegawai': DataPegawai,
  'rapat': Rapat,
  'buku-tamu': BukuTamu
};

let slideIndex = 3; // Default ke slide 4/5: PELAKSANAAN TKA
let slidePlaying = true;
let activeCategory = 'all';
let activeModuleId = null;

function mountLogos() {
  ['header-logo', 'watermark-logo', 'lock-logo'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = SCHOOL_LOGO_SVG;
  });
}

function renderAll() {
  const s = getState();
  document.documentElement.setAttribute('data-theme', s.theme);

  // Watermark opacity
  const wmWrap = document.getElementById('watermark-wrap');
  const wmVal = document.getElementById('watermark-val');
  const wmSlider = document.getElementById('watermark-slider');
  if (wmWrap) wmWrap.style.opacity = (s.watermarkOpacity / 100).toFixed(2);
  if (wmVal) wmVal.textContent = `${s.watermarkOpacity}%`;
  if (wmSlider) wmSlider.value = s.watermarkOpacity;

  // Profil User di Header & Lock Screen
  const initials = s.user.name.split(' ').slice(0, 2).map((n) => n[0]).join('');
  document.getElementById('header-avatar').textContent = initials;
  document.getElementById('header-user-name').textContent = s.user.name;
  document.getElementById('header-user-role').textContent = s.user.role;
  document.getElementById('lock-user-name').textContent = s.user.name;
  document.getElementById('lock-user-role').textContent = `${s.user.role} • SMK Plus An-Nuur`;

  // Widget Status Sinkron
  const pct = PresensiSiswa.calcPresensiPct(s);
  const openTodos = s.todoDivisi.filter((t) => !t.selesai).length;
  document.getElementById('widget-presensi-badge').textContent = `${pct}% Hadir`;
  document.getElementById('widget-agenda-text').textContent = `${openTodos} Todo Aktif • ${s.bukuTamu.length} Tamu`;

  // Notifikasi
  const unread = s.notifications.filter((n) => !n.read).length;
  document.getElementById('notif-badge').textContent = unread;
  document.getElementById('notif-list').innerHTML = s.notifications
    .map((n) => `<div class="notif-item"><div>${n.text}</div><small class="text-muted">${n.time}</small></div>`)
    .join('');

  renderCarousel();
  renderShortcuts();
}

function renderCarousel() {
  const list = getState().announcements;
  const item = list[slideIndex % list.length];
  document.getElementById('slide-tag').textContent = item.tag;
  document.getElementById('slide-date').textContent = `📅 ${item.date}`;
  document.getElementById('slide-counter').textContent = `${slideIndex + 1} / ${list.length}`;
  document.getElementById('slide-title').textContent = item.title;
  document.getElementById('slide-desc').textContent = item.desc;

  const dotsEl = document.getElementById('slide-dots');
  dotsEl.innerHTML = list
    .map((_, idx) => `<button class="slide-dot ${idx === slideIndex ? 'active' : ''}" data-dot="${idx}"></button>`)
    .join('');
  dotsEl.querySelectorAll('[data-dot]').forEach((b) => {
    b.onclick = () => {
      slideIndex = Number(b.dataset.dot);
      renderCarousel();
    };
  });
}

function renderShortcuts() {
  const s = getState();
  const grid = document.getElementById('shortcut-grid');
  const visible = s.shortcutOrder
    .filter((id) => !s.hiddenShortcuts.includes(id))
    .map((id) => MODULES[id])
    .filter((mod) => mod && (activeCategory === 'all' || mod.meta.category === activeCategory));

  document.getElementById('shortcut-count').textContent = visible.length;
  grid.innerHTML = visible
    .map((mod) => `
      <div class="shortcut-card" data-open-module="${mod.meta.id}">
        <div class="sc-left">
          <div class="sc-icon">${mod.meta.icon}</div>
          <div class="sc-info">
            <strong>${mod.meta.title}</strong>
            <small>${mod.meta.getBadge(s)}</small>
          </div>
        </div>
        <span class="text-muted">›</span>
      </div>`)
    .join('');

  grid.querySelectorAll('[data-open-module]').forEach((card) => {
    card.onclick = () => {
      playClickSound();
      openModule(card.dataset.openModule);
    };
  });
}

function openModule(id) {
  const mod = MODULES[id];
  if (!mod) return;
  activeModuleId = id;
  document.getElementById('view-dashboard').classList.replace('active', 'hidden');
  document.getElementById('view-module').classList.replace('hidden', 'active');
  document.getElementById('module-title').textContent = `${mod.meta.icon} ${mod.meta.title}`;
  document.getElementById('module-subtitle').textContent = `Modul ${mod.meta.title} — Terhubung ke Reactive Store SMK Plus An-Nuur`;
  mod.render(document.getElementById('module-content'));
  updateDockState(id);
}

function openProfilView() {
  activeModuleId = 'profil';
  const s = getState();
  document.getElementById('view-dashboard').classList.replace('active', 'hidden');
  document.getElementById('view-module').classList.replace('hidden', 'active');
  document.getElementById('module-title').textContent = '👤 Profil Saya';
  document.getElementById('module-subtitle').textContent = 'Perubahan otomatis tersinkron ke bilah atas & layar kunci';
  const body = document.getElementById('module-content');
  body.innerHTML = `
    <form id="form-profil" class="sub-card" style="max-width:520px">
      <div class="form-group"><label>Nama Lengkap & Gelar</label><input type="text" name="name" value="${s.user.name}" required /></div>
      <div class="form-group"><label>Email Belajar.id</label><input type="email" name="email" value="${s.user.email}" required /></div>
      <div class="form-group"><label>Jabatan / Divisi</label><input type="text" name="role" value="${s.user.role}" required /></div>
      <div class="form-group"><label>Unit Kerja</label><input type="text" name="unit" value="${s.user.unit}" required /></div>
      <button type="submit" class="btn btn-primary w-full">Simpan & Sinkronkan Profil</button>
    </form>`;
  body.querySelector('#form-profil').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    updateState((st) => {
      st.user.name = fd.get('name');
      st.user.email = fd.get('email');
      st.user.role = fd.get('role');
      st.user.unit = fd.get('unit');
    }, 'Profil berhasil disinkronkan');
  };
  updateDockState('profil');
}

function showDashboard() {
  activeModuleId = null;
  document.getElementById('view-module').classList.replace('active', 'hidden');
  document.getElementById('view-dashboard').classList.replace('hidden', 'active');
  updateDockState('dashboard');
}

function updateDockState(target) {
  document.querySelectorAll('.dock-item[data-nav], .dock-item[data-module]').forEach((btn) => {
    const key = btn.dataset.nav || btn.dataset.module;
    btn.classList.toggle('active', key === target);
  });
}

function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('global-modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('global-modal').classList.add('hidden');
}

function bindEvents() {
  document.getElementById('brand-home').onclick = showDashboard;
  document.getElementById('btn-back-dashboard').onclick = showDashboard;
  document.getElementById('user-profile-pill').onclick = openProfilView;

  // Navigasi Dock & Quick Trio
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.onclick = () => {
      playClickSound();
      if (el.dataset.nav === 'dashboard') showDashboard();
      if (el.dataset.nav === 'profil') openProfilView();
    };
  });
  document.querySelectorAll('[data-module]').forEach((el) => {
    el.onclick = () => {
      playClickSound();
      openModule(el.dataset.module);
    };
  });

  // Carousel Controls
  document.getElementById('btn-slide-prev').onclick = () => {
    const len = getState().announcements.length;
    slideIndex = (slideIndex - 1 + len) % len;
    renderCarousel();
  };
  document.getElementById('btn-slide-next').onclick = () => {
    const len = getState().announcements.length;
    slideIndex = (slideIndex + 1) % len;
    renderCarousel();
  };
  document.getElementById('btn-slide-play').onclick = (e) => {
    slidePlaying = !slidePlaying;
    e.target.textContent = slidePlaying ? '⏸' : '▶';
  };
  document.getElementById('btn-slide-detail').onclick = () => {
    const item = getState().announcements[slideIndex];
    openModal(item.title, `<p class="text-muted">${item.date}</p><p class="mt-4">${item.desc}</p><div class="sub-card mt-4">${item.detail}</div>`);
  };

  // Filter Kategori Shortcut
  document.querySelectorAll('#category-tabs .tab-btn').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#category-tabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.cat;
      renderShortcuts();
    };
  });

  // Atur Visibilitas Shortcut
  document.getElementById('btn-customize-shortcut').onclick = () => {
    const s = getState();
    const html = s.shortcutOrder.map((id) => {
      const m = MODULES[id];
      const checked = !s.hiddenShortcuts.includes(id);
      return `<label style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08)">
        <input type="checkbox" data-sc-toggle="${id}" ${checked ? 'checked' : ''} style="width:auto" />
        <span>${m.meta.icon} <strong>${m.meta.title}</strong></span>
      </label>`;
    }).join('');
    openModal('Atur Tampilan Shortcut Saya', html);
    document.querySelectorAll('[data-sc-toggle]').forEach((cb) => {
      cb.onchange = () => {
        const id = cb.dataset.scToggle;
        updateState((st) => {
          if (cb.checked) st.hiddenShortcuts = st.hiddenShortcuts.filter((x) => x !== id);
          else if (!st.hiddenShortcuts.includes(id)) st.hiddenShortcuts.push(id);
        });
      };
    });
  };

  // Watermark Slider, Tema, Notif, Sound, Fullscreen
  document.getElementById('btn-watermark-toggle').onclick = () => {
    document.getElementById('watermark-popover').classList.toggle('hidden');
  };
  document.getElementById('watermark-slider').oninput = (e) => {
    updateState((st) => { st.watermarkOpacity = Number(e.target.value); });
  };
  document.getElementById('btn-theme-toggle').onclick = () => {
    updateState((st) => { st.theme = st.theme === 'emerald' ? 'terracotta' : 'emerald'; }, 'Tema warna diganti');
  };
  document.getElementById('btn-notif-toggle').onclick = () => {
    document.getElementById('notif-popover').classList.toggle('hidden');
  };
  document.getElementById('btn-mark-read').onclick = () => {
    updateState((st) => { st.notifications.forEach((n) => (n.read = true)); }, 'Semua notifikasi dibaca');
  };
  document.getElementById('btn-sound-toggle').onclick = (e) => {
    updateState((st) => { st.soundEnabled = !st.soundEnabled; });
    e.target.textContent = getState().soundEnabled ? '🔊' : '🔇';
  };
  document.getElementById('btn-fullscreen').onclick = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  };

  // Tutup Semua & Lock Screen
  document.getElementById('btn-focus-mode').onclick = () => {
    document.querySelectorAll('.popover').forEach((p) => p.classList.add('hidden'));
    closeModal();
    showDashboard();
  };
  document.getElementById('btn-logout').onclick = () => {
    document.getElementById('lock-screen').classList.remove('hidden');
  };
  document.getElementById('btn-unlock').onclick = () => {
    document.getElementById('lock-screen').classList.add('hidden');
  };

  // Command Palette Ctrl+K
  const openSearch = () => {
    const items = Object.values(MODULES)
      .map((m) => `<button class="btn btn-outline w-full" style="text-align:left;margin-bottom:6px" data-jump="${m.meta.id}">${m.meta.icon} ${m.meta.title}</button>`)
      .join('');
    openModal('Pencarian Cepat Fitur (Ctrl+K)', `<input type="text" id="cmd-input" placeholder="Ketik nama modul..." class="mb-3" /><div id="cmd-list" class="mt-4">${items}</div>`);
    const inp = document.getElementById('cmd-input');
    inp.focus();
    inp.oninput = () => {
      const q = inp.value.toLowerCase();
      document.querySelectorAll('[data-jump]').forEach((b) => {
        b.style.display = b.textContent.toLowerCase().includes(q) ? 'block' : 'none';
      });
    };
    document.querySelectorAll('[data-jump]').forEach((b) => {
      b.onclick = () => {
        closeModal();
        openModule(b.dataset.jump);
      };
    });
  };
  document.getElementById('btn-open-search').onclick = openSearch;
  document.getElementById('btn-close-modal').onclick = closeModal;
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });
}

// Jam Real-Time & Auto-Slide
setInterval(() => {
  const now = new Date();
  const clockEl = document.getElementById('live-clock');
  if (clockEl) clockEl.textContent = now.toTimeString().slice(0, 8);
}, 1000);

setInterval(() => {
  if (slidePlaying && !activeModuleId) {
    slideIndex = (slideIndex + 1) % getState().announcements.length;
    renderCarousel();
  }
}, 7000);

mountLogos();
bindEvents();
subscribe(renderAll);
renderAll();
pullFromGoogleSheets();