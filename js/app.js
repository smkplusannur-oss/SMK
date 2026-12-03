import { SCHOOL_LOGO_SVG, getState, updateState, subscribe, playClickSound, pullFromGoogleSheets, isAdmin } from './store.js?v=15';
import {
  MASTER_GURU,
  DAFTAR_KELAS,
  HARI_LIST,
  JAM_SLOT,
  JADWAL_MATRIKS,
  JADWAL_PIKET_HARIAN,
  getNamaHariSekarang,
  resolveKodeInfo,
  findGuruByAccount,
  getJadwalGuruHariIni
} from './jadwal-data.js?v=15';
import * as Kalender from './modules/kalender.js?v=15';
import * as AgendaGuru from './modules/agenda-guru.js?v=15';
import * as IzinTugas from './modules/izin-tugas.js?v=15';
import * as PresensiSiswa from './modules/presensi-siswa.js?v=15';
import * as Penyambutan from './modules/penyambutan.js?v=15';
import * as Piket from './modules/piket.js?v=15';
import * as TodoDivisi from './modules/todo-divisi.js?v=15';
import * as Disposisi from './modules/disposisi.js?v=15';
import * as Saran from './modules/saran.js?v=15';
import * as DataPegawai from './modules/data-pegawai.js?v=15';
import * as Rapat from './modules/rapat.js?v=15';
import * as BukuTamu from './modules/buku-tamu.js?v=15';

const DOMAIN_SEKOLAH = 'smkannuur.sch.id';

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
let activeJadwalTab = 'hari-ini';
let selectedKelasFilter = 'X OTO';
let selectedHariFilter = getNamaHariSekarang();

function toSchoolEmail(rawUsername) {
  const u = String(rawUsername || '').trim().toLowerCase().replace(/\s+/g, '');
  if (!u || u === 'admin') return u || 'admin';
  if (u.includes('@')) return u;
  return `${u}@${DOMAIN_SEKOLAH}`;
}

function detectRoleFromJabatan(jabatan, fallbackRole = 'guru') {
  const jab = String(jabatan || '').toLowerCase();
  if (jab.includes('kepala sekolah') && !jab.includes('wakil')) return 'kepsek';
  if (jab.includes('wakasek') || jab.includes('wakil kepala')) return 'wakasek';
  return fallbackRole;
}

function formatRoleLabel(account) {
  if (!account) return 'Guru / Staf';
  const r = String(account.role || 'guru').toLowerCase();
  if (r === 'admin') return '🛡️ ADMINISTRATOR';
  if (r === 'kepsek') return '👑 KEPALA SEKOLAH';
  if (r === 'wakasek') return `📋 WAKASEK • ${account.jabatan || ''}`;
  return account.jabatan || account.role || 'Guru / Staf';
}

function formatRoleSystemText(role) {
  const r = String(role || 'guru').toLowerCase();
  if (r === 'admin') return 'Administrator (Akses Penuh)';
  if (r === 'kepsek') return 'Kepala Sekolah';
  if (r === 'wakasek') return 'Wakasek (Wakil Kepala Sekolah)';
  return 'Guru / Staf';
}

// Sinkronkan 33 data guru resmi & migrasi seluruh username ke format nama@smkannuur.sch.id
function ensureAllTeachersSeeded() {
  const s = getState();
  const list = Array.isArray(s.dataPegawai) ? s.dataPegawai : [];

  let needsUpdate = false;
  list.forEach((p) => {
    const uname = String(p.username || '').trim().toLowerCase();
    if (uname && uname !== 'admin' && !uname.includes('@')) {
      needsUpdate = true;
    }
    const autoRole = detectRoleFromJabatan(p.jabatan, p.role || 'guru');
    if (p.role !== 'admin' && p.role !== autoRole && (autoRole === 'kepsek' || autoRole === 'wakasek')) {
      needsUpdate = true;
    }
  });

  const existingBaseNames = new Set(
    list.map((p) => String(p.username || '').toLowerCase().split('@')[0])
  );
  const missing = MASTER_GURU.filter((g) => !existingBaseNames.has(g.username.toLowerCase()));
  if (missing.length > 0) needsUpdate = true;

  if (!needsUpdate) return;

  updateState((st) => {
    // 1. Update format email & role pada akun yang sudah ada
    st.dataPegawai.forEach((p) => {
      const uname = String(p.username || '').trim().toLowerCase();
      if (uname && uname !== 'admin' && !uname.includes('@')) {
        p.username = toSchoolEmail(uname);
      }
      if (p.role !== 'admin') {
        const detected = detectRoleFromJabatan(p.jabatan, p.role || 'guru');
        if (detected === 'kepsek' || detected === 'wakasek') {
          p.role = detected;
        }
      }
    });

    // 2. Tambahkan akun guru dari MASTER_GURU yang belum ada
    missing.forEach((g) => {
      const role = detectRoleFromJabatan(g.jabatan, 'guru');
      st.dataPegawai.push({
        id: `guru-${g.no}`,
        nama: g.nama,
        jabatan: `${g.jabatan} (${g.kodeList.join(', ')})`,
        status: 'Aktif',
        username: toSchoolEmail(g.username),
        password: g.password || 'annuur2026',
        role
      });
    });
  });
}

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
  const firstWord = userNameLower.split(/[\s,.]+/)[0] || '';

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
  const activeAccount = s.currentUser || s.user;
  const normalizedAcc = {
    ...activeAccount,
    username: String(activeAccount.username || '').split('@')[0]
  };
  const guruObj = findGuruByAccount(normalizedAcc);
  const hariIni = getNamaHariSekarang();
  const jadwalHariIni = guruObj ? getJadwalGuruHariIni(guruObj, hariIni) : [];

  const periodEl = document.getElementById('my-att-period');
  const rateEl = document.getElementById('my-att-rate');
  const titleEl = document.getElementById('my-att-title');
  const descEl = document.getElementById('my-att-desc');
  const statsEl = document.getElementById('my-att-stats');

  const nowStr = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  if (periodEl) periodEl.textContent = `📅 ${nowStr}`;
  if (rateEl) rateEl.textContent = guruObj ? `Kode: ${guruObj.kodeList.join(', ')}` : `${summary.persentase}% Kehadiran`;
  if (titleEl) titleEl.textContent = 'Rekap Catatan Kehadiran Saya';

  if (descEl) {
    if (guruObj) {
      descEl.textContent = jadwalHariIni.length > 0
        ? `Hari ${hariIni}: Anda memiliki ${jadwalHariIni.length} jam mengajar (${[...new Set(jadwalHariIni.map((j) => j.kelas))].join(', ')}).`
        : `Hari ${hariIni}: Tidak ada jam mengajar terjadwal untuk akun ${guruObj.nama}.`;
    } else {
      descEl.textContent = `Ringkasan catatan kehadiran untuk ${summary.accountName} (tersinkron dengan jurnal mengajar & piket sekolah).`;
    }
  }

  if (statsEl) {
    statsEl.innerHTML = `
      <div class="att-stat-chip">
        <span class="att-num">${guruObj ? jadwalHariIni.length : summary.hadirMengajar}</span>
        <small>${guruObj ? `Jam Mengajar (${hariIni})` : 'Jurnal Mengajar'}</small>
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

function renderJadwalSayaView() {
  const container = document.getElementById('jadwal-saya-content');
  const headingEl = document.getElementById('jadwal-saya-heading');
  const subEl = document.getElementById('jadwal-saya-sub');
  if (!container) return;

  const s = getState();
  const activeAccount = s.currentUser || s.user;
  const normalizedAcc = {
    ...activeAccount,
    username: String(activeAccount.username || '').split('@')[0]
  };
  const guruObj = findGuruByAccount(normalizedAcc);
  const hariIni = getNamaHariSekarang();
  const roleLower = String(activeAccount.role || '').toLowerCase();
  const canViewAll = isAdmin() || roleLower === 'wakasek' || roleLower === 'kepsek';

  if (headingEl) {
    headingEl.textContent = guruObj
      ? `🗓️ Jadwal Mengajar — ${guruObj.nama}`
      : '🗓️ Jadwal Pelajaran & Jadwal Mengajar Guru';
  }
  if (subEl) {
    subEl.textContent = guruObj
      ? `${guruObj.jabatan} • Kode Mapel: ${guruObj.kodeList.join(', ')} • Hari Ini: ${hariIni}`
      : `Mode ${formatRoleSystemText(activeAccount.role)} • Jadwal 33 Guru & 20 Kelas TP 2026/2027`;
  }

  if (activeJadwalTab === 'hari-ini') {
    const daftarPiketHariIni = JADWAL_PIKET_HARIAN[hariIni] || [];
    const isPiketHariIni = guruObj && daftarPiketHariIni.some((p) => p.toLowerCase().includes(guruObj.nama.split(',')[0].toLowerCase()));

    if (guruObj) {
      const rows = getJadwalGuruHariIni(guruObj, hariIni);
      container.innerHTML = `
        <div class="sub-card" style="margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
          <div>
            <strong>Status Piket Hari ${hariIni}:</strong>
            <span class="${isPiketHariIni ? 'tag-amber' : 'tag-emerald'}" style="margin-left:8px;">
              ${isPiketHariIni ? '🛡️ ANDA BERTUGAS PIKET HARI INI' : 'Tidak Jadwal Piket'}
            </span>
          </div>
          <small class="text-muted">Petugas Piket ${hariIni}: ${daftarPiketHariIni.join(' • ')}</small>
        </div>
        <div class="sub-card">
          <h3 style="margin-bottom:10px;font-size:1rem;">📚 Jadwal Mengajar Anda Hari ${hariIni} (${rows.length} Jam Pelajaran)</h3>
          ${rows.length === 0
            ? `<p class="text-muted">Tidak ada jadwal mengajar pada hari ${hariIni}.</p>`
            : `<table class="data-table">
                <thead>
                  <tr>
                    <th>Jam Ke-</th>
                    <th>Waktu</th>
                    <th>Kode</th>
                    <th>Mata Pelajaran</th>
                    <th>Kelas</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.map((r) => `
                    <tr>
                      <td><strong>Jam ${r.jam}</strong></td>
                      <td>${r.waktu}</td>
                      <td><span class="tag-amber">${r.kode}</span></td>
                      <td><strong>${r.mapel}</strong></td>
                      <td><span class="tag-emerald">${r.kelas}</span></td>
                    </tr>`).join('')}
                </tbody>
              </table>`
          }
        </div>
      `;
    } else {
      const semuaHariIni = MASTER_GURU.map((g) => ({
        guru: g,
        jadwal: getJadwalGuruHariIni(g, hariIni)
      })).filter((x) => x.jadwal.length > 0);

      container.innerHTML = `
        <div class="sub-card" style="margin-bottom:14px;">
          <strong>🛡️ Petugas Piket Hari ${hariIni}:</strong> ${daftarPiketHariIni.join(' • ')}
        </div>
        <div class="sub-card">
          <h3 style="margin-bottom:10px;font-size:1rem;">📋 Rekap Guru Mengajar Hari ${hariIni} (${semuaHariIni.length} Guru Aktif)</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama Guru</th>
                <th>Total Jam</th>
                <th>Rincian Jam &amp; Kelas</th>
              </tr>
            </thead>
            <tbody>
              ${semuaHariIni.map(({ guru, jadwal }) => `
                <tr>
                  <td><span class="tag-amber">${guru.kodeList.join(', ')}</span></td>
                  <td><strong>${guru.nama}</strong><br/><small class="text-muted">${guru.jabatan}</small></td>
                  <td><strong>${jadwal.length} Jam</strong></td>
                  <td>${jadwal.map((j) => `<span class="badge-pill" style="margin:2px;display:inline-block;">Jam ${j.jam} (${j.kelas})</span>`).join('')}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    return;
  }

  if (activeJadwalTab === 'mingguan-saya') {
    const targetGuru = guruObj || MASTER_GURU[0];
    const perHariHtml = HARI_LIST.map((h) => {
      const rows = getJadwalGuruHariIni(targetGuru, h);
      return `
        <div class="sub-card" style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="color:var(--accent-secondary);">📅 HARI ${h}</strong>
            <span class="tag-emerald">${rows.length} Jam</span>
          </div>
          ${rows.length === 0
            ? `<small class="text-muted">Tidak ada jam mengajar.</small>`
            : `<table class="data-table">
                <thead><tr><th>Jam</th><th>Waktu</th><th>Kode</th><th>Mata Pelajaran</th><th>Kelas</th></tr></thead>
                <tbody>
                  ${rows.map((r) => `<tr><td>Jam ${r.jam}</td><td>${r.waktu}</td><td>${r.kode}</td><td>${r.mapel}</td><td><strong>${r.kelas}</strong></td></tr>`).join('')}
                </tbody>
              </table>`
          }
        </div>
      `;
    }).join('');

    container.innerHTML = `
      ${(canViewAll || !guruObj) ? `
        <div class="form-group" style="max-width:360px;margin-bottom:14px;">
          <label>Pilih Guru untuk Melihat Jadwal Mingguan</label>
          <select id="admin-pick-guru">
            ${MASTER_GURU.map((g) => `<option value="${g.no}" ${g.no === targetGuru.no ? 'selected' : ''}>[${g.kodeList.join(',')}] ${g.nama}</option>`).join('')}
          </select>
        </div>` : ''}
      ${perHariHtml}
    `;

    const picker = document.getElementById('admin-pick-guru');
    if (picker) {
      picker.onchange = () => {
        const chosen = MASTER_GURU.find((g) => g.no === Number(picker.value));
        if (chosen) {
          const perHariChosen = HARI_LIST.map((h) => {
            const rows = getJadwalGuruHariIni(chosen, h);
            return `
              <div class="sub-card" style="margin-bottom:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong style="color:var(--accent-secondary);">📅 HARI ${h} — ${chosen.nama}</strong>
                  <span class="tag-emerald">${rows.length} Jam</span>
                </div>
                ${rows.length === 0
                  ? `<small class="text-muted">Tidak ada jam mengajar.</small>`
                  : `<table class="data-table">
                      <thead><tr><th>Jam</th><th>Waktu</th><th>Kode</th><th>Mata Pelajaran</th><th>Kelas</th></tr></thead>
                      <tbody>
                        ${rows.map((r) => `<tr><td>Jam ${r.jam}</td><td>${r.waktu}</td><td>${r.kode}</td><td>${r.mapel}</td><td><strong>${r.kelas}</strong></td></tr>`).join('')}
                      </tbody>
                    </table>`
                }
              </div>`;
          }).join('');
          container.innerHTML = picker.parentElement.outerHTML + perHariChosen;
          document.getElementById('admin-pick-guru').value = chosen.no;
          document.getElementById('admin-pick-guru').onchange = picker.onchange;
        }
      };
    }
    return;
  }

  if (activeJadwalTab === 'semua-kelas') {
    const colIdx = DAFTAR_KELAS.indexOf(selectedKelasFilter);
    const slots = JAM_SLOT[selectedHariFilter] || [];
    container.innerHTML = `
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
        <div class="form-group" style="min-width:180px;margin:0;">
          <label>Pilih Hari</label>
          <select id="filter-jadwal-hari">
            ${HARI_LIST.map((h) => `<option value="${h}" ${h === selectedHariFilter ? 'selected' : ''}>${h}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="min-width:180px;margin:0;">
          <label>Pilih Kelas</label>
          <select id="filter-jadwal-kelas">
            ${DAFTAR_KELAS.map((k) => `<option value="${k}" ${k === selectedKelasFilter ? 'selected' : ''}>${k}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="sub-card">
        <h3 style="margin-bottom:10px;font-size:1rem;">🏫 Jadwal Pelajaran Kelas ${selectedKelasFilter} — Hari ${selectedHariFilter}</h3>
        <table class="data-table">
          <thead>
            <tr>
              <th>Jam Ke-</th>
              <th>Waktu</th>
              <th>Kode</th>
              <th>Mata Pelajaran / Kegiatan</th>
              <th>Guru Pengampu</th>
            </tr>
          </thead>
          <tbody>
            ${slots.map((slot) => {
              if (slot.kegiatan) {
                return `<tr>
                  <td>Jam ${slot.jam}</td>
                  <td>${slot.waktu}</td>
                  <td><span class="tag-emerald">UMUM</span></td>
                  <td colspan="2"><strong>${slot.kegiatan}</strong></td>
                </tr>`;
              }
              const kode = (JADWAL_MATRIKS[selectedHariFilter]?.[slot.jam] || [])[colIdx] || '-';
              const info = resolveKodeInfo(kode);
              return `<tr>
                <td>Jam ${slot.jam}</td>
                <td>${slot.waktu}</td>
                <td><span class="tag-amber">${info.kode}</span></td>
                <td><strong>${info.mapel}</strong></td>
                <td>${info.guru}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('filter-jadwal-hari').onchange = (e) => {
      selectedHariFilter = e.target.value;
      renderJadwalSayaView();
    };
    document.getElementById('filter-jadwal-kelas').onchange = (e) => {
      selectedKelasFilter = e.target.value;
      renderJadwalSayaView();
    };
    return;
  }

  if (activeJadwalTab === 'piket-guru') {
    container.innerHTML = `
      <div class="sub-card">
        <h3 style="margin-bottom:12px;font-size:1rem;">🛡️ Jadwal Piket Harian Guru TP 2026/2027</h3>
        <table class="data-table">
          <thead>
            <tr>
              <th>Hari</th>
              <th>Daftar Guru Petugas Piket</th>
            </tr>
          </thead>
          <tbody>
            ${HARI_LIST.map((h) => `
              <tr>
                <td><strong style="color:var(--accent-secondary);">${h}</strong></td>
                <td>${(JADWAL_PIKET_HARIAN[h] || []).map((nama) => `<span class="badge-pill" style="margin:2px 4px 2px 0;display:inline-block;">${nama}</span>`).join('')}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;
  }
}

function renderAll() {
  const s = getState();
  document.documentElement.setAttribute('data-theme', s.theme);

  const wmWrap = document.getElementById('watermark-wrap');
  const wmVal = document.getElementById('watermark-val');
  const wmSlider = document.getElementById('watermark-slider');
  if (wmWrap) wmWrap.style.opacity = (s.watermarkOpacity / 100).toFixed(2);
  if (wmVal) wmVal.textContent = `${s.watermarkOpacity}%`;
  if (wmSlider) wmSlider.value = s.watermarkOpacity;

  const lockScreen = document.getElementById('lock-screen');
  if (lockScreen) {
    const isLoggedIn = Boolean(s.currentUser);
    lockScreen.classList.toggle('hidden', isLoggedIn);
    if (!isLoggedIn) {
      const isLampOn = lockScreen.classList.contains('lamp-on');
      setLoginFieldsLocked(!isLampOn);
    }
  }

  const activeAccount = s.currentUser || s.user;
  const initials = activeAccount.name.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase();
  const avatarEl = document.getElementById('header-avatar');
  const nameEl = document.getElementById('header-user-name');
  const roleEl = document.getElementById('header-user-role');
  if (avatarEl) avatarEl.textContent = initials || 'U';
  if (nameEl) nameEl.textContent = activeAccount.name;
  if (roleEl) roleEl.textContent = formatRoleLabel(activeAccount);

  const adminDockBtn = document.getElementById('dock-admin-users');
  if (adminDockBtn) {
    adminDockBtn.classList.toggle('hidden', !isAdmin());
  }

  const pct = PresensiSiswa.calcPresensiPct(s);
  const openTodos = s.todoDivisi.filter((t) => !t.selesai).length;
  const presensiBadge = document.getElementById('widget-presensi-badge');
  const agendaText = document.getElementById('widget-agenda-text');
  if (presensiBadge) presensiBadge.textContent = `${pct}% Hadir`;
  if (agendaText) agendaText.textContent = `${openTodos} Todo Aktif • ${s.bukuTamu.length} Tamu`;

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
  renderJadwalSayaView();

  if (activeModuleId === 'data-pegawai') {
    const pegawaiModal = document.getElementById('pegawai-action-modal');
    const isModalOpen = pegawaiModal && !pegawaiModal.classList.contains('hidden');
    if (!isModalOpen) {
      const modContent = document.getElementById('module-content');
      if (modContent) DataPegawai.render(modContent);
    }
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
  ['view-dashboard', 'view-menu-utama', 'view-jadwal-saya', 'view-module'].forEach((id) => {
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

function showJadwalSaya() {
  activeModuleId = null;
  renderJadwalSayaView();
  switchView('view-jadwal-saya');
  updateDockState('jadwal-saya');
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
  document.getElementById('module-subtitle').textContent = `Akun aktif: ${activeAccount.username || '-'} (${formatRoleSystemText(activeAccount.role)})`;
  const body = document.getElementById('module-content');
  body.innerHTML = `
    <form id="form-profil" class="sub-card" style="max-width:520px">
      <div class="form-group"><label>Nama Lengkap &amp; Gelar</label><input type="text" name="name" value="${activeAccount.name}" required /></div>
      <div class="form-group"><label>Jabatan / Divisi</label><input type="text" name="role" value="${activeAccount.jabatan || activeAccount.role}" required /></div>
      <div class="form-group"><label>Username Login</label><input type="text" value="${activeAccount.username || '-'}" disabled /></div>
      <div class="form-group"><label>Role Sistem</label><input type="text" value="${formatRoleSystemText(activeAccount.role)}" disabled /></div>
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
        const peg = st.dataPegawai.find((p) => String(p.id) === String(st.currentUser.id));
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

  // Login Multi-Role (Mendukung format lengkap rahman@smkannuur.sch.id maupun singkat rahman)
  on('form-login', 'onsubmit', (e) => {
    e.preventDefault();
    if (lampScreen && !lampScreen.classList.contains('lamp-on')) {
      toggleLampState(true);
      return;
    }

    const rawInput = document.getElementById('login-username').value.trim().toLowerCase();
    const pass = document.getElementById('login-password').value;
    const normalizedEmail = toSchoolEmail(rawInput);

    let found = getState().dataPegawai.find((p) => {
      const dbUser = String(p.username || '').toLowerCase();
      const matchUser = dbUser === rawInput || dbUser === normalizedEmail;
      return matchUser && String(p.password || '') === pass;
    });

    if (!found && pass === 'annuur2026') {
      const baseInput = rawInput.split('@')[0];
      const matchedMaster = MASTER_GURU.find(
        (g) => g.username === baseInput || g.kodeList.some((k) => k.toLowerCase() === baseInput)
      );
      if (matchedMaster) {
        found = {
          id: `guru-${matchedMaster.no}`,
          nama: matchedMaster.nama,
          jabatan: matchedMaster.jabatan,
          role: detectRoleFromJabatan(matchedMaster.jabatan, 'guru'),
          username: toSchoolEmail(matchedMaster.username)
        };
      }
    }

    if (!found) {
      alert('Username (contoh: rahman@smkannuur.sch.id) atau Password salah!');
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

  on('btn-logout', 'onclick', () => {
    playClickSound();
    toggleLampState(false);
    updateState((st) => {
      st.currentUser = null;
    }, 'Anda telah keluar dari sesi');
  });

  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.onclick = () => {
      playClickSound();
      if (el.dataset.nav === 'dashboard') showDashboard();
      if (el.dataset.nav === 'menu-utama') showMenuUtama();
      if (el.dataset.nav === 'jadwal-saya') showJadwalSaya();
      if (el.dataset.nav === 'profil') openProfilView();
    };
  });
  document.querySelectorAll('[data-module]').forEach((el) => {
    el.onclick = () => {
      playClickSound();
      openModule(el.dataset.module);
    };
  });

  document.querySelectorAll('#jadwal-view-tabs .tab-btn').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#jadwal-view-tabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeJadwalTab = btn.dataset.jtab;
      renderJadwalSayaView();
    };
  });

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

  document.querySelectorAll('#category-tabs .tab-btn').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#category-tabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.cat;
      renderShortcuts();
    };
  });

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

  on('btn-focus-mode', 'onclick', () => {
    document.querySelectorAll('.popover').forEach((p) => p.classList.add('hidden'));
    closeModal();
    document.getElementById('pegawai-action-modal')?.classList.add('hidden');
    showDashboard();
  });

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

setInterval(() => {
  const now = new Date();
  const clockEl = document.getElementById('live-clock');
  if (clockEl) clockEl.textContent = now.toTimeString().slice(0, 8);
}, 1000);

ensureAllTeachersSeeded();
mountLogos();
bindEvents();
subscribe(renderAll);
renderAll();
pullFromGoogleSheets();