import { getState, updateState, isAdmin } from '../store.js?v=20';
import * as JadwalData from '../jadwal-data.js?v=20';

export const meta = {
  id: 'data-pegawai',
  title: 'Data Pegawai & Guru',
  icon: '👥',
  category: 'administrasi',
  getBadge: (s) => `${Array.isArray(s?.dataPegawai) ? s.dataPegawai.length : 0} PTK • ${isAdmin() ? 'Mode Admin' : 'Lihat'}`
};

// Daftar nama dummy lama yang harus otomatis dibersihkan dari database
const NAMA_DUMMY_LAMA = [
  'azi ahmad fauzan',
  'ihah muplihah',
  'nenden kartika',
  'nazarudin'
];

// Mapping Jabatan & Wali Kelas Resmi (Sesuai Surat Tugas 1–27)
const JABATAN_RESMI_MAP = {
  'yusufbahar': { jabatan: 'Pembina / Ceramah Umum', role: 'guru' },
  'sitimuzdalifah': { jabatan: 'Kepala Sekolah', role: 'kepsek' },
  'rahman': { jabatan: 'Wakasek Kurikulum', role: 'wakasek' },
  'faturrahman': { jabatan: 'Wakasek Kesiswaan', role: 'wakasek' },
  'lianarliani': { jabatan: 'Wakasek Hubungan Industri & Wali Kelas XI (TKJ B)', role: 'wakasek' },
  'eliani': { jabatan: 'Kepala Jurusan Keperawatan & Wali Kelas X (LPKC)', role: 'guru' },
  'kiki': { jabatan: 'Kepala Jurusan Bisnis Manajemen & Wali Kelas X (BD A)', role: 'guru' },
  'purkonudin': { jabatan: 'Kepala Jurusan Otomotif', role: 'guru' },
  'yusufrahmatillah': { jabatan: 'Kepala Jurusan Teknik Komputer dan Jaringan & Wali Kelas X (TKJ A)', role: 'guru' },
  'adilah': { jabatan: 'Wali Kelas X (BD B)', role: 'guru' },
  'ayidarwis': { jabatan: 'Wali Kelas X Otomotif', role: 'guru' },
  'erikirawan': { jabatan: 'Wali Kelas X (TKJ B)', role: 'guru' },
  'ailisda': { jabatan: 'Wali Kelas XI (BD A)', role: 'guru' },
  'nelifitriani': { jabatan: 'Wali Kelas XI (BD B)', role: 'guru' },
  'resahasna': { jabatan: 'Wali Kelas XI (LPKC)', role: 'guru' },
  'ajatsudrajat': { jabatan: 'Wali Kelas XI TSM', role: 'guru' },
  'saepulbahri': { jabatan: 'Wali Kelas XI TKR', role: 'guru' },
  'nuryanti': { jabatan: 'Wali Kelas XI (TKJ A)', role: 'guru' },
  'anggilaksani': { jabatan: 'Wali Kelas XII (BD A)', role: 'guru' },
  'sitifatimah': { jabatan: 'Wali Kelas XII (BD B)', role: 'guru' },
  'uuhulfah': { jabatan: 'Wali Kelas XII (LPKC)', role: 'guru' },
  'ihsan': { jabatan: 'Wali Kelas XII Otomotif', role: 'guru' },
  'nurulhasanah': { jabatan: 'Wali Kelas XII (TKJ A)', role: 'guru' },
  'ikbalfadilah': { jabatan: 'Wali Kelas XII (TKJ B)', role: 'guru' }
};

function getRoleBadge(role) {
  const r = String(role || 'guru').trim().toLowerCase();
  if (r === 'admin') return '<span class="tag-amber">ADMIN</span>';
  if (r === 'kepsek') return '<span class="badge-pill" style="background:rgba(192,132,252,0.22);color:#e9d5ff;border-color:rgba(192,132,252,0.45);">KEPALA SEKOLAH</span>';
  if (r === 'wakasek') return '<span class="badge-pill" style="background:rgba(56,189,248,0.22);color:#7dd3fc;border-color:rgba(56,189,248,0.45);">WAKASEK</span>';
  return '<span class="tag-emerald">GURU</span>';
}

function normalizeEmailUsername(raw) {
  const clean = String(raw || '').trim().toLowerCase().replace(/\s+/g, '');
  if (!clean) return '';
  if (clean === 'admin' || clean === 'admin@smkannuur.sch.id') return 'admin';
  if (clean.includes('@')) return clean;
  return `${clean}@smkannuur.sch.id`;
}

function getShortUser(raw) {
  return String(raw || '').trim().toLowerCase().split('@')[0];
}

function isDummyRecord(p) {
  const namaLow = String(p?.nama || '').trim().toLowerCase();
  return NAMA_DUMMY_LAMA.some((dummy) => namaLow.includes(dummy));
}

// Sinkronisasi daftar akun guru agar bersih dari data dummy, jabatan sesuai SK terbaru, dan password tersimpan sebagai string bersih
function bangunDaftarAkunResmi(existingList = []) {
  const list = Array.isArray(existingList) ? existingList : [];
  const masterGuru = Array.isArray(JadwalData.MASTER_GURU) ? JadwalData.MASTER_GURU : [];

  // 1. Pertahankan akun Admin utama
  const adminExisting = list.find(
    (p) => String(p.role || '').toLowerCase() === 'admin' || getShortUser(p.username) === 'admin'
  );
  const hasil = [
    {
      id: adminExisting?.id || '1',
      nama: adminExisting?.nama || 'Administrator Sekolah',
      jabatan: adminExisting?.jabatan || 'Admin Sistem & Operator',
      status: 'Aktif',
      role: 'admin',
      username: 'admin',
      password: String(adminExisting?.password ?? 'admin123').trim() || 'admin123'
    }
  ];

  // 2. Bangun 33 akun guru resmi dari MASTER_GURU, pertahankan password jika sudah pernah diubah admin
  const usedShortUsers = new Set(['admin']);
  masterGuru.forEach((g) => {
    const shortU = getShortUser(g.username);
    usedShortUsers.add(shortU);

    const existing = list.find((p) => {
      if (isDummyRecord(p)) return false;
      const pShort = getShortUser(p.username);
      if (pShort && pShort === shortU) return true;
      const pClean = String(p.nama || '').toLowerCase().split(',')[0].trim();
      const gClean = String(g.nama || '').toLowerCase().split(',')[0].trim();
      return pClean && gClean && (pClean === gClean || pClean.includes(gClean) || gClean.includes(pClean));
    });

    const resmiInfo = JABATAN_RESMI_MAP[shortU];
    const kodeInfo = Array.isArray(g.kodeList) && g.kodeList.length > 0 ? ` (${g.kodeList.join(', ')})` : '';
    const jabatanFinal = resmiInfo
      ? `${resmiInfo.jabatan}${kodeInfo}`
      : (existing?.jabatan || `${g.jabatan || 'Guru Mapel'}${kodeInfo}`);
    const roleFinal = resmiInfo ? resmiInfo.role : (existing?.role || 'guru');
    const usernameFinal = existing?.username
      ? normalizeEmailUsername(existing.username)
      : normalizeEmailUsername(shortU);
    const passClean = String(existing?.password ?? '123456').trim() || '123456';

    hasil.push({
      id: existing?.id || `guru-${g.no}`,
      nama: g.nama,
      jabatan: jabatanFinal,
      status: existing?.status || 'Aktif',
      role: roleFinal,
      username: usernameFinal,
      password: passClean
    });
  });

  // 3. Pertahankan akun tambahan sah yang dibuat manual oleh Admin (selain dummy lama)
  list.forEach((p) => {
    if (isDummyRecord(p)) return;
    const pShort = getShortUser(p.username);
    if (!pShort || usedShortUsers.has(pShort)) return;
    usedShortUsers.add(pShort);
    hasil.push({
      ...p,
      username: normalizeEmailUsername(p.username),
      password: String(p.password ?? '123456').trim() || '123456',
      status: p.status || 'Aktif'
    });
  });

  return hasil;
}

function showPegawaiModal(htmlContent) {
  let modal = document.getElementById('pegawai-action-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'pegawai-action-modal';
    modal.className = 'modal-backdrop';
    modal.style.zIndex = '999';
    document.body.appendChild(modal);
  }
  modal.innerHTML = `<div class="modal-box glass-panel" style="max-width:460px;">${htmlContent}</div>`;
  modal.classList.remove('hidden');

  modal.onclick = (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  };
  modal.querySelectorAll('[data-close-pegawai-modal]').forEach((btn) => {
    btn.onclick = () => modal.classList.add('hidden');
  });
  return modal;
}

export function render(container) {
  const s = getState();
  const adminMode = isAdmin();
  const rawList = Array.isArray(s.dataPegawai) ? s.dataPegawai : [];
  const hasDummyOrMismatch =
    rawList.some((p) => isDummyRecord(p)) ||
    rawList.some((p) => typeof p.password === 'number');

  // Tampilkan daftar bersih (filter dummy jika belum dibersihkan)
  const displayList = rawList.filter((p) => !isDummyRecord(p));

  container.innerHTML = `
    <div class="${adminMode ? 'module-grid-2' : ''}">
      ${adminMode ? `
      <form id="form-pegawai" class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;gap:6px;">
          <h3 style="font-size:1rem;">Tambah Akun &amp; Data PTK</h3>
          <span class="tag-amber">Khusus Administrator</span>
        </div>

        <div style="padding:10px 12px;border-radius:10px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.35);margin-bottom:12px;">
          <div style="font-size:0.8rem;line-height:1.45;margin-bottom:8px;">
            <strong>Sinkronisasi Database PTK &amp; Akun Login</strong><br/>
            <span class="text-muted">Menghapus nama dummy lama, menyamakan jabatan 33 guru &amp; wali kelas resmi, serta menormalkan format sandi agar login tidak gagal.</span>
          </div>
          <button type="button" id="btn-sync-master-guru" class="btn btn-outline w-full" style="font-size:0.8rem;">
            🔄 Sinkronkan 33 Akun Guru Resmi &amp; Bersihkan Data Lama
          </button>
        </div>

        <div class="form-group">
          <label>Nama Lengkap &amp; Gelar</label>
          <input type="text" name="nama" placeholder="Contoh: Hj. Siti Muzdalifah, S.Pd.I" required />
        </div>
        <div class="form-group">
          <label>Jabatan / Mapel</label>
          <input type="text" name="jabatan" placeholder="Contoh: Kepala Sekolah / Wakasek / Guru" required />
        </div>
        <div class="form-group">
          <label>Role Akses</label>
          <select name="role">
            <option value="guru">Guru / Staf</option>
            <option value="wakasek">Wakasek (Wakil Kepala Sekolah)</option>
            <option value="kepsek">Kepala Sekolah</option>
            <option value="admin">Administrator</option>
          </select>
        </div>
        <div class="form-group">
          <label>Username Login (Otomatis @smkannuur.sch.id)</label>
          <input type="text" name="username" placeholder="Contoh: rahman atau rahman@smkannuur.sch.id" required />
        </div>
        <div class="form-group">
          <label>Password Login</label>
          <input type="text" name="password" placeholder="Minimal 4 karakter" required minlength="4" />
        </div>
        <button type="submit" class="btn btn-primary w-full">Simpan Akun &amp; Sinkron ke Sheets</button>
      </form>` : ''}

      <div class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <h3 style="font-size:1rem;">Direktori PTK &amp; Akun Login (${displayList.length})</h3>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            ${hasDummyOrMismatch && adminMode ? '<span class="tag-amber">⚠️ Klik Sinkronkan untuk membersihkan data lama</span>' : ''}
            ${!adminMode ? '<span class="badge-pill">Mode Lihat Saja</span>' : ''}
          </div>
        </div>

        <div class="form-group" style="margin-bottom:10px;">
          <input type="text" id="search-ptk-input" placeholder="🔍 Cari nama guru, jabatan, atau username..." />
        </div>

        <div style="overflow-x:auto;">
          <table class="data-table" id="table-ptk-directory">
            <thead>
              <tr>
                <th>Nama PTK &amp; Jabatan</th>
                <th>Role</th>
                ${adminMode ? '<th>Username</th><th>Password</th>' : ''}
                <th>Status</th>
                ${adminMode ? '<th>Aksi Admin</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${displayList.map((p) => {
                const realIdx = rawList.findIndex((item) => String(item.id) === String(p.id) && item.username === p.username);
                const passText = String(p.password ?? '').trim() || '123456';
                return `
                  <tr data-search="${String(`${p.nama} ${p.jabatan} ${p.username}`).toLowerCase().replace(/"/g, '&quot;')}">
                    <td>
                      <strong>${p.nama}</strong>
                      <div class="text-muted" style="font-size:0.75rem;">${p.jabatan || '-'}</div>
                    </td>
                    <td>${getRoleBadge(p.role)}</td>
                    ${adminMode ? `
                      <td><code style="color:var(--accent-secondary);font-weight:700;">${p.username || '-'}</code></td>
                      <td><code style="color:var(--text-muted);">${passText}</code></td>
                    ` : ''}
                    <td><span class="tag-emerald">${p.status || 'Aktif'}</span></td>
                    ${adminMode ? `
                      <td style="white-space:nowrap;">
                        <button type="button" class="btn btn-outline" data-action="edit" data-real-index="${realIdx}">🔑 Ubah Sandi &amp; Role</button>
                        ${getShortUser(p.username) !== 'admin'
                          ? `<button type="button" class="btn btn-danger" data-action="delete" data-real-index="${realIdx}">🗑️ Hapus</button>`
                          : ''}
                      </td>
                    ` : ''}
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Pencarian cepat di tabel Direktori PTK
  const searchInput = container.querySelector('#search-ptk-input');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const kw = searchInput.value.trim().toLowerCase();
      container.querySelectorAll('#table-ptk-directory tbody tr').forEach((tr) => {
        const hay = tr.dataset.search || '';
        tr.style.display = !kw || hay.includes(kw) ? '' : 'none';
      });
    });
  }

  if (!adminMode) return;

  // Tombol Sinkronisasi 33 Akun Guru Resmi & Hapus Data Dummy Lama
  const btnSync = container.querySelector('#btn-sync-master-guru');
  if (btnSync) {
    btnSync.onclick = () => {
      const daftarBersih = bangunDaftarAkunResmi(getState().dataPegawai);
      updateState((st) => {
        st.dataPegawai = daftarBersih;
      }, `Berhasil menyinkronkan ${daftarBersih.length} akun resmi & menghapus data dummy lama`);
      render(container);
    };
  }

  // Tambah Akun Baru
  const form = container.querySelector('#form-pegawai');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const username = normalizeEmailUsername(fd.get('username'));
      const password = String(fd.get('password') || '').trim();

      const exists = getState().dataPegawai.some(
        (p) => normalizeEmailUsername(p.username) === username
      );
      if (exists) {
        alert(`Username "${username}" sudah digunakan!`);
        return;
      }

      updateState((st) => {
        st.dataPegawai.push({
          id: `ptk-${Date.now()}`,
          nama: String(fd.get('nama') || '').trim(),
          jabatan: String(fd.get('jabatan') || '').trim(),
          status: 'Aktif',
          role: String(fd.get('role') || 'guru'),
          username,
          password
        });
      }, `Akun "${username}" berhasil ditambahkan`);

      e.target.reset();
      render(container);
    };
  }

  // Event Delegation untuk Tombol Ubah Sandi & Hapus
  const tableEl = container.querySelector('#table-ptk-directory');
  if (tableEl) {
    tableEl.onclick = (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      e.preventDefault();

      const idx = Number(btn.dataset.realIndex);
      const action = btn.dataset.action;
      const list = getState().dataPegawai;
      const user = list[idx];
      if (!user) return;

      if (action === 'edit') {
        const isMainAdmin = getShortUser(user.username) === 'admin';
        const modal = showPegawaiModal(`
          <div class="modal-header">
            <h3>🔑 Ubah Sandi, Username &amp; Role</h3>
            <button type="button" class="mini-btn" data-close-pegawai-modal>✕</button>
          </div>
          <form id="form-modal-edit-pegawai">
            <div class="sub-card" style="margin-bottom:12px;padding:12px;">
              <strong>${user.nama}</strong>
              <div class="text-muted" style="font-size:0.78rem;margin-top:2px;">ID: ${user.id}</div>
            </div>
            <div class="form-group">
              <label>Username Login</label>
              <input type="text" name="username" value="${user.username || ''}" ${isMainAdmin ? 'readonly' : 'required'} />
            </div>
            <div class="form-group">
              <label>Jabatan / Tugas</label>
              <input type="text" name="jabatan" value="${user.jabatan || ''}" required />
            </div>
            <div class="form-group">
              <label>Role Akses</label>
              <select name="role" ${isMainAdmin ? 'disabled' : ''}>
                <option value="guru" ${user.role === 'guru' ? 'selected' : ''}>Guru / Staf</option>
                <option value="wakasek" ${user.role === 'wakasek' ? 'selected' : ''}>Wakasek (Wakil Kepala Sekolah)</option>
                <option value="kepsek" ${user.role === 'kepsek' ? 'selected' : ''}>Kepala Sekolah</option>
                <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrator</option>
              </select>
            </div>
            <div class="form-group">
              <label>Password Baru</label>
              <input type="text" name="password" value="${String(user.password ?? '').trim()}" required minlength="4" />
            </div>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;">
              <button type="button" class="btn btn-outline" data-close-pegawai-modal>Batal</button>
              <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
            </div>
          </form>
        `);

        const editForm = modal.querySelector('#form-modal-edit-pegawai');
        editForm.onsubmit = (ev) => {
          ev.preventDefault();
          const fd = new FormData(editForm);
          const newUsername = isMainAdmin ? 'admin' : normalizeEmailUsername(fd.get('username'));
          const newPass = String(fd.get('password') || '').trim();
          const newJabatan = String(fd.get('jabatan') || user.jabatan).trim();
          const newRole = isMainAdmin ? 'admin' : String(fd.get('role') || user.role);

          updateState((st) => {
            if (st.dataPegawai[idx]) {
              st.dataPegawai[idx].username = newUsername;
              st.dataPegawai[idx].password = newPass;
              st.dataPegawai[idx].jabatan = newJabatan;
              st.dataPegawai[idx].role = newRole;
            }
            if (st.currentUser && String(st.currentUser.id) === String(user.id)) {
              st.currentUser.username = newUsername;
              st.currentUser.role = newRole;
              st.currentUser.jabatan = newJabatan;
            }
          }, `Akun "${newUsername}" berhasil diperbarui`);

          modal.classList.add('hidden');
          render(container);
        };
      }

      if (action === 'delete') {
        const modal = showPegawaiModal(`
          <div class="modal-header">
            <h3 style="color:var(--accent-coral);">🗑️ Hapus Akun PTK</h3>
            <button type="button" class="mini-btn" data-close-pegawai-modal>✕</button>
          </div>
          <div class="sub-card" style="margin-bottom:14px;border-color:rgba(251,113,133,0.45);">
            <p style="font-size:0.86rem;line-height:1.5;margin-bottom:8px;">
              Yakin ingin menghapus akun berikut dari daftar PTK?
            </p>
            <strong>${user.nama}</strong>
            <div class="text-muted" style="font-size:0.78rem;margin-top:2px;">
              Username: <code>${user.username}</code> • Role: ${String(user.role || 'guru').toUpperCase()}
            </div>
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end;">
            <button type="button" class="btn btn-outline" data-close-pegawai-modal>Batal</button>
            <button type="button" class="btn btn-danger" id="btn-confirm-del-ptk">Ya, Hapus Akun</button>
          </div>
        `);

        modal.querySelector('#btn-confirm-del-ptk').onclick = () => {
          updateState((st) => {
            st.dataPegawai.splice(idx, 1);
          }, `Akun "${user.nama}" telah dihapus`);

          modal.classList.add('hidden');
          render(container);
        };
      }
    };
  }
}