import { SCHOOL_LOGO_SVG, getState, updateState, subscribe, playClickSound, pullFromGoogleSheets, isAdmin } from './store.js';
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

let activeCategory = 'all';
let activeModuleId = null;

function mountLogos() {
  ['header-logo', 'watermark-logo', 'lock-logo'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = SCHOOL_LOGO_SVG;
  });
}

function setLoginFieldsLocked(isLocked) {
  const unameInput = document.getElementById('login-username');
  const passInput = document.getElementById('login-password');
  const submitBtn = document.querySelector('.btn-lamp-submit');

  if (unameInput) unameInput.disabled = false;
  if (passInput) passInput.disabled = false;
  if (submitBtn) submitBtn.disabled = false;

  if (isLocked) {
    if (unameInput) unameInput.value = '';
    if (passInput) passInput.value = '';
  } else if (unameInput) {
    setTimeout(() => unameInput.focus(), 120);
  }
}

function getMyAttendanceSummary(s) {
  const activeAccount = s.currentUser || s.user || { name: 'Administrator' };
  const userNameLower = String(activeAccount.name || '').trim().toLowerCase();
  const firstWord = userNameLower.split(/[\s,]+/)[0] || '';

  const matchPerson = (text) => {
    if (!text) return false;
    const t = String(text).toLowerCase();
    return t.includes(userNameLower) || (firstWord.length >= 3 && t.includes(firstWord));
  };

  const agendas = Array.isArray(s.agendaGuru) ? s.agendaGuru : [];
  const izins = Array.isArray(s.izinTugas) ? s.izinTugas : [];
  const pikets = Array.isArray(s.piket) ? s.piket : [];

  const myAgendas = agendas.filter((a) => matchPerson(a.guru || a.nama || a.pengajar));
  const myIzins = izins.filter((i) => matchPerson(i.nama || i.guru || i.pemohon));
  const myPikets = pikets.filter((p) => matchPerson(p.petugas || p.guru || p.nama));

  const effectiveAgendas = myAgendas.length > 0 ? myAgendas : agendas;
  const effectivePikets = myPikets.length > 0 ? myPikets : pikets;

  const totalHadir = effectiveAgendas.length + effectivePikets.length;
  const totalIzin = myIzins.length;
  const totalSemua = totalHadir + totalIzin;
  const persentase = totalSemua > 0 ? Math.round((totalHadir / totalSemua) * 100) : 100;

  return {
    accountName: activeAccount.name,
    isPersonalFiltered: myAgendas.length > 0 || myPikets.length > 0 || myIzins.length > 0,
    hadirMengajar: effectiveAgendas.length,
    tugasPiket: effectivePikets.length,
    izinTugas: totalIzin,
    persentase,
    agendas: effectiveAgendas,
    pikets: effectivePikets,
    izins: myIzins
  };
}

function renderMyAttendance() {
  const s = getState();
  const summary = getMyAttendanceSummary(s);

  const periodEl = document.getElementById('my-att-period');
  const rateEl = document.getElementById('my-att-rate');
  const titleEl = document.getElementById('my-att-title');
  const descEl = document.getElementById('my-att-desc');
  const statsEl = document.getElementById('my-att-stats');

  const nowStr = new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  if (periodEl) periodEl.textContent = `📅 ${nowStr}`;
  if (rateEl) rateEl.textContent = `${summary.persentase}% Kehadiran`;
  if (titleEl) titleEl.textContent = 'Rekap Catatan Kehadiran Saya';

  if (descEl) {
    descEl.textContent = summary.isPersonalFiltered
      ? `Ringkasan aktivitas kehadiran pribadi untuk ${summary.accountName} berdasarkan jurnal mengajar, piket, dan izin tugas.`
      : `Ringkasan catatan kehadiran untuk ${summary.accountName} (tersinkron dengan jurnal mengajar & piket sekolah).`;
  }

  if (statsEl) {
    statsEl.innerHTML = `
      <div class="att-stat-chip">
        <span class="att-num">${summary.hadirMengajar}</span>
        <small>Jurnal Mengajar</small>
      </div>
      <div class="att-stat-chip">
        <span class="att-num">${summary.tugasPiket}</span>
        <small>Kehadiran Piket</small>
      </div>
      <div class="att-stat-chip">
        <span class="att-num">${summary.izinTugas}</span>
        <small>Catatan Izin/Tugas</small>
      </div>
    `;
  }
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

  // Tampilkan atau sembunyikan layar login sesuai status sesi
  const lockScreen = document.getElementById('lock-screen');
  if (lockScreen) {
    const isLoggedIn = Boolean(s.currentUser);
    lockScreen.classList.toggle('hidden', isLoggedIn);
    if (!isLoggedIn) {
      const isLampOn = lockScreen.classList.contains('lamp-on');
      setLoginFieldsLocked(!isLampOn);
    }
  }

  // Profil User aktif di Header / Sidebar
  const activeAccount = s.currentUser || s.user;
  const initials = activeAccount.name.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase();
  const avatarEl = document.getElementById('header-avatar');
  const nameEl = document.getElementById('header-user-name');
  const roleEl = document.getElementById('header-user-role');
  if (avatarEl) avatarEl.textContent = initials || 'U';
  if (nameEl) nameEl.textContent = activeAccount.name;
  if (roleEl) {
    roleEl.textContent = activeAccount.role === 'admin'
      ? '🛡️ ADMINISTRATOR'
      : (activeAccount.jabatan || activeAccount.role);
  }

  // Tombol Dock Khusus Admin
  const adminDockBtn = document.getElementById('dock-admin-users');
  if (adminDockBtn) {
    adminDockBtn.classList.toggle('hidden', !isAdmin());
  }

  // Widget Status Sinkron
  const pct = PresensiSiswa.calcPresensiPct(s);
  const openTodos = s.todoDivisi.filter((t) => !t.selesai).length;
  const presensiBadge = document.getElementById('widget-presensi-badge');
  const agendaText = document.getElementById('widget-agenda-text');
  if (presensiBadge) presensiBadge.textContent = `${pct}% Hadir`;
  if (agendaText) agendaText.textContent = `${openTodos} Todo Aktif • ${s.bukuTamu.length} Tamu`;

  // Notifikasi
  const unread = s.notifications.filter((n) => !n.read).length;
  const notifBadge = document.getElementById('notif-badge');
  const notifList = document.getElementById('notif-list');
  if (notifBadge) notifBadge.textContent = unread;
  if (notifList) {
    notifList.innerHTML = s.notifications
      .map((n) => `<div class="notif-item"><div>${n.text}</div><small class="text-muted">${n.time}</small></div>`)
      .join('');
  }

  renderMyAttendance();
  renderShortcuts();

  if (activeModuleId === 'data-pegawai') {
    const modContent = document.getElementById('module-content');
    if (modContent) DataPegawai.render(modContent);
  }
}

function renderShortcuts() {
  const s = getState();
  const grid = document.getElementById('shortcut-grid');
  if (!grid) return;

  const visible = s.shortcutOrder
    .filter((id) => !s.hiddenShortcuts.includes(id))
    .map((id) => MODULES[id])
    .filter((mod) => mod && (activeCategory === 'all' || mod.meta.category === activeCategory));

  const countEl = document.getElementById('shortcut-count');
  if (countEl) countEl.textContent = visible.length;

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

function switchView(viewId) {
  ['view-dashboard', 'view-menu-utama', 'view-module'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === viewId) {
      el.classList.remove('hidden');
      el.classList.add('active');
    } else {
      el.classList.remove('active');
      el.classList.add('hidden');
    }
  });
}

function showDashboard() {
  activeModuleId = null;
  switchView('view-dashboard');
  updateDockState('dashboard');
}

function showMenuUtama() {
  activeModuleId = null;
  renderShortcuts();
  switchView('view-menu-utama');
  updateDockState('menu-utama');
}

function openModule(id) {
  const mod = MODULES[id];
  if (!mod) return;
  activeModuleId = id;
  switchView('view-module');
  document.getElementById('module-title').textContent = `${mod.meta.icon} ${mod.meta.title}`;
  document.getElementById('module-subtitle').textContent = `Modul ${mod.meta.title} — Terhubung ke Google Sheets SMK Plus An-Nuur`;
  mod.render(document.getElementById('module-content'));
  updateDockState(id);
}

function openProfilView() {
  activeModuleId = 'profil';
  const s = getState();
  const activeAccount = s.currentUser || s.user;
  switchView('view-module');
  document.getElementById('module-title').textContent = '👤 Profil Saya';
  document.getElementById('module-subtitle').textContent = `Akun aktif: ${activeAccount.username || '-'} (${isAdmin() ? 'Administrator' : 'Guru / Staf'})`;
  const body = document.getElementById('module-content');
  body.innerHTML = `
    <form id="form-profil" class="sub-card" style="max-width:520px">
      <div class="form-group"><label>Nama Lengkap & Gelar</label><input type="text" name="name" value="${activeAccount.name}" required /></div>
      <div class="form-group"><label>Jabatan / Divisi</label><input type="text" name="role" value="${activeAccount.jabatan || activeAccount.role}" required /></div>
      <div class="form-group"><label>Username Login</label><input type="text" value="${activeAccount.username || '-'}" disabled /></div>
      <div class="form-group"><label>Role Sistem</label><input type="text" value="${isAdmin() ? 'Administrator (Akses Penuh)' : 'Guru / Staf'}" disabled /></div>
      <button type="submit" class="btn btn-primary w-full">Simpan Perubahan Profil</button>
    </form>`;
  body.querySelector('#form-profil').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const newName = fd.get('name');
    const newJabatan = fd.get('role');
    updateState((st) => {
      st.user.name = newName;
      st.user.role = newJabatan;
      if (st.currentUser) {
        st.currentUser.name = newName;
        st.currentUser.jabatan = newJabatan;
        const peg = st.dataPegawai.find((p) => p.id === st.currentUser.id);
        if (peg) {
          peg.nama = newName;
          peg.jabatan = newJabatan;
        }
      }
    }, 'Profil berhasil disinkronkan');
  };
  updateDockState('profil');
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
  document.getElementById('global-modal')?.classList.remove('hidden');
}

function closeModal() {
  document.getElementById('global-modal')?.classList.add('hidden');
}

function bindEvents() {
  const on = (id, event, fn) => {
    const el = document.getElementById(id);
    if (el) el[event] = fn;
  };

  on('brand-home', 'onclick', showDashboard);
  on('btn-back-dashboard', 'onclick', showMenuUtama);
  on('user-profile-pill', 'onclick', openProfilView);

  // Interaksi Tali Sakelar Lampu
  const lampScreen = document.getElementById('lock-screen');
  const lampArea = document.getElementById('lamp-toggle-area');
  const lampPullCord = document.getElementById('lamp-pull-cord');
  const lampHintText = document.getElementById('lamp-hint-text');

  const toggleLampState = (forceState) => {
    if (!lampScreen) return;
    const nextState = typeof forceState === 'boolean'
      ? forceState
      : !lampScreen.classList.contains('lamp-on');

    if (lampPullCord) {
      lampPullCord.classList.add('pulling');
      setTimeout(() => lampPullCord.classList.remove('pulling'), 240);
    }

    lampScreen.classList.toggle('lamp-on', nextState);
    setLoginFieldsLocked(!nextState);

    if (lampHintText) {
      lampHintText.textContent = nextState
        ? '✨ Lampu menyala — Silakan isi Username & Password'
        : '💡 Tarik / klik tali lampu untuk membuka form login';
    }
    playClickSound();
  };

  if (lampArea) {
    let touchStartY = 0;
    lampArea.onclick = () => toggleLampState();

    lampArea.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches[0]) touchStartY = e.touches[0].clientY;
    }, { passive: true });

    lampArea.addEventListener('touchend', (e) => {
      if (e.changedTouches && e.changedTouches[0]) {
        const deltaY = e.changedTouches[0].clientY - touchStartY;
        if (deltaY > 15) {
          e.preventDefault();
          toggleLampState();
        }
      }
    });
  }

  // Login Multi-Role
  on('form-login', 'onsubmit', (e) => {
    e.preventDefault();
    if (lampScreen && !lampScreen.classList.contains('lamp-on')) {
      toggleLampState(true);
      return;
    }

    const uname = document.getElementById('login-username').value.trim().toLowerCase();
    const pass = document.getElementById('login-password').value;
    const found = getState().dataPegawai.find(
      (p) => String(p.username || '').toLowerCase() === uname && String(p.password || '') === pass
    );

    if (!found) {
      alert('Username atau Password salah! Hubungi Administrator sekolah.');
      return;
    }

    playClickSound();
    updateState((st) => {
      st.currentUser = {
        id: found.id,
        name: found.nama,
        jabatan: found.jabatan,
        role: found.role || 'guru',
        username: found.username
      };
      st.user.name = found.nama;
      st.user.role = found.jabatan;
    }, `Selamat datang, ${found.nama}`);
    e.target.reset();
    showDashboard();
  });

  // Logout
  on('btn-logout', 'onclick', () => {
    playClickSound();
    toggleLampState(false);
    updateState((st) => {
      st.currentUser = null;
    }, 'Anda telah keluar dari sesi');
  });

  // Navigasi Sidebar & Tombol
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.onclick = () => {
      playClickSound();
      if (el.dataset.nav === 'dashboard') showDashboard();
      if (el.dataset.nav === 'menu-utama') showMenuUtama();
      if (el.dataset.nav === 'profil') openProfilView();
    };
  });
  document.querySelectorAll('[data-module]').forEach((el) => {
    el.onclick = () => {
      playClickSound();
      openModule(el.dataset.module);
    };
  });

  // Rincian Rekap Catatan Kehadiran Saya
  on('btn-my-att-detail', 'onclick', () => {
    const summary = getMyAttendanceSummary(getState());
    const agendaRows = summary.agendas.slice(0, 6).map((a) => `
      <div class="notif-item">
        <strong>${a.mapel || a.kegiatan || 'Agenda Mengajar'}</strong> (${a.kelas || '-'})
        <div class="text-muted">${a.tanggal || 'Hari ini'} • ${a.materi || a.catatan || 'Hadir mengajar'}</div>
      </div>`).join('') || '<p class="text-muted" style="font-size:0.82rem;">Belum ada catatan jurnal mengajar.</p>';

    const izinRows = summary.izins.slice(0, 5).map((i) => `
      <div class="notif-item">
        <strong>${i.jenis || i.keterangan || 'Izin / Tugas Luar'}</strong>
        <div class="text-muted">${i.tanggal || '-'} • Status: ${i.status || 'Tercatat'}</div>
      </div>`).join('') || '<p class="text-muted" style="font-size:0.82rem;">Tidak ada catatan izin / ketidakhadiran.</p>';

    openModal(`📋 Rekap Kehadiran — ${summary.accountName}`, `
      <div class="my-att-stats" style="margin-bottom:14px;">
        <div class="att-stat-chip"><span class="att-num">${summary.hadirMengajar}</span><small>Jurnal Mengajar</small></div>
        <div class="att-stat-chip"><span class="att-num">${summary.tugasPiket}</span><small>Tugas Piket</small></div>
        <div class="att-stat-chip"><span class="att-num">${summary.izinTugas}</span><small>Izin / Tugas</small></div>
      </div>
      <div class="sub-card" style="margin-bottom:12px;">
        <strong style="display:block;margin-bottom:8px;color:var(--accent-primary);">📝 Riwayat Kehadiran Mengajar</strong>
        ${agendaRows}
      </div>
      <div class="sub-card">
        <strong style="display:block;margin-bottom:8px;color:var(--accent-secondary);">📄 Riwayat Izin / Tugas Dinas</strong>
        ${izinRows}
      </div>
    `);
  });

  // Filter Kategori Menu Utama
  document.querySelectorAll('#category-tabs .tab-btn').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#category-tabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.cat;
      renderShortcuts();
    };
  });

  // Atur Visibilitas Modul di Menu Utama
  on('btn-customize-shortcut', 'onclick', () => {
    const s = getState();
    const html = s.shortcutOrder.map((id) => {
      const m = MODULES[id];
      const checked = !s.hiddenShortcuts.includes(id);
      return `<label style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08)">
        <input type="checkbox" data-sc-toggle="${id}" ${checked ? 'checked' : ''} style="width:auto" />
        <span>${m.meta.icon} <strong>${m.meta.title}</strong></span>
      </label>`;
    }).join('');
    openModal('Atur Tampilan Menu Utama', html);
    document.querySelectorAll('[data-sc-toggle]').forEach((cb) => {
      cb.onchange = () => {
        const id = cb.dataset.scToggle;
        updateState((st) => {
          if (cb.checked) st.hiddenShortcuts = st.hiddenShortcuts.filter((x) => x !== id);
          else if (!st.hiddenShortcuts.includes(id)) st.hiddenShortcuts.push(id);
        });
      };
    });
  });

  // Watermark Slider, Tema, Notif, Sound, Fullscreen
  on('btn-watermark-toggle', 'onclick', () => {
    document.getElementById('watermark-popover')?.classList.toggle('hidden');
  });
  on('watermark-slider', 'oninput', (e) => {
    updateState((st) => { st.watermarkOpacity = Number(e.target.value); });
  });
  on('btn-theme-toggle', 'onclick', () => {
    updateState((st) => { st.theme = st.theme === 'emerald' ? 'terracotta' : 'emerald'; }, 'Tema warna diganti');
  });
  on('btn-notif-toggle', 'onclick', () => {
    document.getElementById('notif-popover')?.classList.toggle('hidden');
  });
  on('btn-mark-read', 'onclick', () => {
    updateState((st) => { st.notifications.forEach((n) => (n.read = true)); }, 'Semua notifikasi dibaca');
  });
  on('btn-sound-toggle', 'onclick', (e) => {
    updateState((st) => { st.soundEnabled = !st.soundEnabled; });
    e.target.textContent = getState().soundEnabled ? '🔊' : '🔇';
  });
  on('btn-fullscreen', 'onclick', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  });

  // Tutup Semua
  on('btn-focus-mode', 'onclick', () => {
    document.querySelectorAll('.popover').forEach((p) => p.classList.add('hidden'));
    closeModal();
    showDashboard();
  });

  // Command Palette Ctrl+K
  const openSearch = () => {
    const items = Object.values(MODULES)
      .map((m) => `<button class="btn btn-outline w-full" style="text-align:left;margin-bottom:6px" data-jump="${m.meta.id}">${m.meta.icon} ${m.meta.title}</button>`)
      .join('');
    openModal('Pencarian Cepat Fitur (Ctrl+K)', `<input type="text" id="cmd-input" placeholder="Ketik nama modul..." class="mb-3" /><div id="cmd-list" class="mt-4">${items}</div>`);
    const inp = document.getElementById('cmd-input');
    if (inp) {
      inp.focus();
      inp.oninput = () => {
        const q = inp.value.toLowerCase();
        document.querySelectorAll('[data-jump]').forEach((b) => {
          b.style.display = b.textContent.toLowerCase().includes(q) ? 'block' : 'none';
        });
      };
    }
    document.querySelectorAll('[data-jump]').forEach((b) => {
      b.onclick = () => {
        closeModal();
        openModule(b.dataset.jump);
      };
    });
  };
  on('btn-open-search', 'onclick', openSearch);
  on('btn-close-modal', 'onclick', closeModal);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });
}

// Jam Real-Time
setInterval(() => {
  const now = new Date();
  const clockEl = document.getElementById('live-clock');
  if (clockEl) clockEl.textContent = now.toTimeString().slice(0, 8);
}, 1000);

mountLogos();
bindEvents();
subscribe(renderAll);
renderAll();
pullFromGoogleSheets();