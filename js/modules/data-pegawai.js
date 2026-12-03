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
  if (r === 'wakasek') return '<span class="badge-pill" style="background:rgba(56,189,248,0.2);color:#7dd3fc;border-color:rgba(56,189,248,0.4);">WAKASEK</span>';
  return '<span class="tag-emerald">GURU</span>';
}

function openCustomActionModal(htmlContent) {
  let modal = document.getElementById('pegawai-action-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'pegawai-action-modal';
    modal.className = 'modal-backdrop';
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
          <h3 style="font-size:1rem;">Tambah Akun &amp; Data Guru</h3>
          <span class="tag-amber">Khusus Administrator</span>
        </div>
        <div class="form-group">
          <label>Nama Lengkap &amp; Gelar</label>
          <input type="text" name="nama" placeholder="Contoh: Drs. H. Mahmudin" required />
        </div>
        <div class="form-group">
          <label>Jabatan / Mapel</label>
          <input type="text" name="jabatan" placeholder="Contoh: Wakasek Kurikulum / Guru TKJ" required />
        </div>
        <div class="form-group">
          <label>Role Akses</label>
          <select name="role">
            <option value="guru">Guru / Staf</option>
            <option value="wakasek">Wakasek (Wakil Kepala Sekolah)</option>
            <option value="admin">Administrator</option>
          </select>
        </div>
        <div class="form-group">
          <label>Username Login</label>
          <input type="text" name="username" placeholder="Tanpa spasi, misal: mahmudin" required />
        </div>
        <div class="form-group">
          <label>Password Login</label>
          <input type="text" name="password" placeholder="Minimal 4 karakter" required minlength="4" />
        </div>
        <button type="submit" class="btn btn-primary w-full">Simpan Akun &amp; Sinkron ke Sheets</button>
      </form>` : ''}

      <div class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <h3 style="font-size:1rem;">Direktori PTK &amp; Akun Login Guru (${s.dataPegawai.length})</h3>
          ${!adminMode ? '<span class="badge-pill">Mode Lihat Saja (Login Admin untuk Kelola Akun)</span>' : ''}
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
            ${s.dataPegawai.map((p) => `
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
                    <button type="button" class="btn btn-outline btn-edit-pegawai" data-id="${String(p.id)}">🔑 Ubah Sandi / Role</button>
                    ${String(p.username).toLowerCase() !== 'admin'
                      ? `<button type="button" class="btn btn-danger btn-del-pegawai" data-id="${String(p.id)}">🗑️ Hapus</button>`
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
      const username = String(fd.get('username') || '').trim().toLowerCase().replace(/\s+/g, '');
      const password = String(fd.get('password') || '').trim();

      const exists = getState().dataPegawai.some((p) => String(p.username || '').toLowerCase() === username);
      if (exists) {
        alert(`Username "${username}" sudah digunakan! Silakan pilih username lain.`);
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
      }, `Akun guru "${username}" berhasil ditambahkan`);

      e.target.reset();
      render(container);
    };
  }

  // Tampilan Modal Ubah Sandi & Role
  container.querySelectorAll('.btn-edit-pegawai').forEach((btn) => {
    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const targetId = String(btn.dataset.id);
      const user = getState().dataPegawai.find((x) => String(x.id) === targetId);
      if (!user) return;

      const isMainAdmin = String(user.username).toLowerCase() === 'admin';
      const modal = openCustomActionModal(`
        <div class="modal-header">
          <h3>🔑 Ubah Sandi &amp; Role Akun</h3>
          <button type="button" class="mini-btn" data-close-pegawai-modal>✕</button>
        </div>
        <form id="form-modal-edit-pegawai">
          <div class="sub-card" style="margin-bottom:12px;padding:12px;">
            <strong>${user.nama}</strong>
            <div class="text-muted" style="font-size:0.78rem;margin-top:2px;">Username: <code style="color:var(--accent-secondary);">${user.username}</code></div>
          </div>
          <div class="form-group">
            <label>Role Akses</label>
            <select name="role" ${isMainAdmin ? 'disabled' : ''}>
              <option value="guru" ${user.role === 'guru' ? 'selected' : ''}>Guru / Staf</option>
              <option value="wakasek" ${user.role === 'wakasek' ? 'selected' : ''}>Wakasek (Wakil Kepala Sekolah)</option>
              <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrator</option>
            </select>
          </div>
          <div class="form-group">
            <label>Password Baru (Minimal 4 karakter)</label>
            <input type="text" name="password" value="${user.password || ''}" required minlength="4" placeholder="Masukkan sandi baru..." />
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
        const newPass = String(fd.get('password') || '').trim();
        const newRole = isMainAdmin ? 'admin' : String(fd.get('role') || user.role);

        if (newPass.length < 4) return;

        updateState((st) => {
          const item = st.dataPegawai.find((x) => String(x.id) === targetId);
          if (item) {
            item.password = newPass;
            item.role = newRole;
          }
          if (st.currentUser && String(st.currentUser.id) === targetId) {
            st.currentUser.role = newRole;
          }
        }, `Sandi & role akun "${user.username}" diperbarui`);

        modal.classList.add('hidden');
        render(container);
      };
    };
  });

  // Tampilan Modal Konfirmasi Hapus Akun
  container.querySelectorAll('.btn-del-pegawai').forEach((btn) => {
    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const targetId = String(btn.dataset.id);
      const user = getState().dataPegawai.find((x) => String(x.id) === targetId);
      if (!user) return;

      const modal = openCustomActionModal(`
        <div class="modal-header">
          <h3 style="color:var(--accent-coral);">🗑️ Hapus Akun Guru</h3>
          <button type="button" class="mini-btn" data-close-pegawai-modal>✕</button>
        </div>
        <div class="sub-card" style="margin-bottom:14px;border-color:rgba(251,113,133,0.45);">
          <p style="font-size:0.86rem;line-height:1.5;margin-bottom:8px;">
            Apakah Anda yakin ingin menghapus akun berikut secara permanen?
          </p>
          <strong>${user.nama}</strong>
          <div class="text-muted" style="font-size:0.78rem;margin-top:2px;">
            Jabatan: ${user.jabatan} • Username: <code>${user.username}</code>
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="btn btn-outline" data-close-pegawai-modal>Batal</button>
          <button type="button" class="btn btn-danger" id="btn-confirm-delete-pegawai">Ya, Hapus Akun</button>
        </div>
      `);

      modal.querySelector('#btn-confirm-delete-pegawai').onclick = () => {
        updateState((st) => {
          st.dataPegawai = st.dataPegawai.filter((x) => String(x.id) !== targetId);
        }, `Akun "${user.nama}" telah dihapus`);

        modal.classList.add('hidden');
        render(container);
      };
    };
  });
}