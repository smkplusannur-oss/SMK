import { getState, updateState, isAdmin } from '../store.js';

export const meta = {
  id: 'data-pegawai',
  title: 'Data Pegawai & Guru',
  icon: '👥',
  category: 'administrasi',
  getBadge: (s) => `${s.dataPegawai.length} PTK • ${isAdmin() ? 'Mode Admin' : 'Lihat'}`
};

function getRoleBadge(role) {
  const r = String(role || 'guru').toLowerCase();
  if (r === 'admin') return '<span class="tag-amber">ADMIN</span>';
  if (r === 'kepsek') return '<span class="badge-pill" style="background:rgba(192,132,252,0.22);color:#e9d5ff;border-color:rgba(192,132,252,0.45);">KEPALA SEKOLAH</span>';
  if (r === 'wakasek') return '<span class="badge-pill" style="background:rgba(56,189,248,0.22);color:#7dd3fc;border-color:rgba(56,189,248,0.45);">WAKASEK</span>';
  return '<span class="tag-emerald">GURU</span>';
}

function normalizeEmailUsername(raw) {
  const clean = String(raw || '').trim().toLowerCase().replace(/\s+/g, '');
  if (!clean) return '';
  if (clean === 'admin') return 'admin';
  if (clean.includes('@')) return clean;
  return `${clean}@smkannuur.sch.id`;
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
  modal.innerHTML = `<div class="modal-box glass-panel" style="max-width:440px;">${htmlContent}</div>`;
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

  container.innerHTML = `
    <div class="${adminMode ? 'module-grid-2' : ''}">
      ${adminMode ? `
      <form id="form-pegawai" class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <h3 style="font-size:1rem;">Tambah Akun &amp; Data PTK</h3>
          <span class="tag-amber">Khusus Administrator</span>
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
          <h3 style="font-size:1rem;">Direktori PTK &amp; Akun Login (${s.dataPegawai.length})</h3>
          ${!adminMode ? '<span class="badge-pill">Mode Lihat Saja</span>' : ''}
        </div>
        <table class="data-table">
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
            ${s.dataPegawai.map((p, idx) => `
              <tr>
                <td>
                  <strong>${p.nama}</strong>
                  <div class="text-muted" style="font-size:0.75rem;">${p.jabatan}</div>
                </td>
                <td>${getRoleBadge(p.role)}</td>
                ${adminMode ? `
                  <td><code style="color:var(--accent-secondary);font-weight:700;">${p.username || '-'}</code></td>
                  <td><code style="color:var(--text-muted);">${p.password || '••••••'}</code></td>
                ` : ''}
                <td><span class="tag-emerald">${p.status || 'Aktif'}</span></td>
                ${adminMode ? `
                  <td style="white-space:nowrap;">
                    <button type="button" class="btn btn-outline" data-action="edit" data-index="${idx}">🔑 Ubah Sandi &amp; Role</button>
                    ${String(p.username).toLowerCase() !== 'admin'
                      ? `<button type="button" class="btn btn-danger" data-action="delete" data-index="${idx}">🗑️ Hapus</button>`
                      : ''}
                  </td>
                ` : ''}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  if (!adminMode) return;

  // Tambah Akun Baru
  const form = container.querySelector('#form-pegawai');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const username = normalizeEmailUsername(fd.get('username'));
      const password = String(fd.get('password') || '').trim();

      const exists = getState().dataPegawai.some((p) => String(p.username || '').toLowerCase() === username);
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
  const tableEl = container.querySelector('table');
  if (tableEl) {
    tableEl.onclick = (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      e.preventDefault();

      const idx = Number(btn.dataset.index);
      const action = btn.dataset.action;
      const list = getState().dataPegawai;
      const user = list[idx];
      if (!user) return;

      if (action === 'edit') {
        const isMainAdmin = String(user.username).toLowerCase() === 'admin';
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
              <input type="text" name="password" value="${user.password || ''}" required minlength="4" />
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