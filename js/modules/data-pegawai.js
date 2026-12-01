import { getState, updateState, isAdmin, pushNotification } from '../store.js';

export const meta = {
  id: 'data-pegawai',
  title: 'Data Pegawai & Guru',
  icon: '👥',
  category: 'administrasi',
  getBadge: (s) => `${s.dataPegawai.length} PTK • ${isAdmin() ? 'Mode Admin' : 'Lihat Saja'}`
};

export function render(container) {
  const s = getState();
  const adminMode = isAdmin();

  container.innerHTML = `
    <div class="${adminMode ? 'module-grid-2' : ''}">
      ${adminMode ? `
        <form id="form-pegawai" class="sub-card">
          <div class="carousel-top">
            <h3>Tambah Akun & Data Guru</h3>
            <span class="tag-amber">Khusus Administrator</span>
          </div>
          <div class="form-group mt-4">
            <label>Nama Lengkap & Gelar</label>
            <input type="text" name="nama" required placeholder="Contoh: Drs. H. Mahmudin" />
          </div>
          <div class="form-group">
            <label>Jabatan / Mapel</label>
            <input type="text" name="jabatan" required placeholder="Contoh: Guru Produktif TKJ" />
          </div>
          <div class="form-group">
            <label>Role Akses</label>
            <select name="role">
              <option value="guru">Guru / Staf</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <div class="form-group">
            <label>Username Login</label>
            <input type="text" name="username" required placeholder="Tanpa spasi, misal: mahmudin" />
          </div>
          <div class="form-group">
            <label>Password Login</label>
            <input type="text" name="password" required placeholder="Minimal 4 karakter" />
          </div>
          <button type="submit" class="btn btn-primary w-full">Simpan Akun & Sinkron ke Sheets</button>
        </form>
      ` : `
        <div class="sub-card" style="margin-bottom:14px;border-color:rgba(245,158,11,0.45)">
          <strong>🔒 Mode Akses Guru:</strong> Penambahan dan pengaturan <em>Username & Password</em> guru hanya dapat dilakukan oleh akun <strong>Administrator</strong>.
        </div>
      `}

      <div class="sub-card">
        <h3>Direktori PTK & Akun Login Guru</h3>
        <table class="data-table mt-4">
          <thead>
            <tr>
              <th>Nama PTK & Jabatan</th>
              <th>Role</th>
              <th>Username</th>
              <th>Password</th>
              <th>Status</th>
              ${adminMode ? '<th>Aksi Admin</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${s.dataPegawai.map((p) => `
              <tr>
                <td><strong>${p.nama}</strong><br><small class="text-muted">${p.jabatan}</small></td>
                <td><span class="${p.role === 'admin' ? 'tag-amber' : 'tag-emerald'}">${(p.role || 'guru').toUpperCase()}</span></td>
                <td><code>${p.username || '-'}</code></td>
                <td>${adminMode ? `<code>${p.password || '-'}</code>` : '••••••'}</td>
                <td>${p.status}</td>
                ${adminMode ? `
                  <td>
                    <button class="btn btn-outline" data-reset="${p.id}">Ubah Sandi</button>
                    ${p.username !== 'admin' ? `<button class="btn btn-danger" data-del="${p.id}">Hapus</button>` : ''}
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

  // Tambah akun guru baru (Hanya Admin)
  container.querySelector('#form-pegawai').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const username = fd.get('username').trim().toLowerCase();
    const exists = getState().dataPegawai.some((x) => String(x.username || '').toLowerCase() === username);
    if (exists) {
      alert(`Username "${username}" sudah dipakai! Gunakan username lain.`);
      return;
    }

    const nama = fd.get('nama');
    updateState((st) => {
      st.dataPegawai.push({
        id: Date.now(),
        nama,
        jabatan: fd.get('jabatan'),
        role: fd.get('role'),
        username,
        password: fd.get('password'),
        status: 'Hadir'
      });
    }, `Akun guru ${nama} berhasil ditambahkan`);
    pushNotification(`Admin menambahkan akun baru: ${nama} (${username})`);
    render(container);
  };

  // Ubah password guru (Hanya Admin)
  container.querySelectorAll('[data-reset]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.reset);
      const target = getState().dataPegawai.find((x) => x.id === id);
      if (!target) return;
      const newPass = prompt(`Masukkan password baru untuk ${target.nama} (${target.username}):`, target.password);
      if (!newPass) return;
      updateState((st) => {
        const row = st.dataPegawai.find((x) => x.id === id);
        if (row) row.password = newPass.trim();
      }, `Password ${target.nama} diperbarui`);
      render(container);
    };
  });

  // Hapus akun guru (Hanya Admin)
  container.querySelectorAll('[data-del]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.del);
      if (!confirm('Hapus data dan akun login guru ini?')) return;
      updateState((st) => {
        st.dataPegawai = st.dataPegawai.filter((x) => x.id !== id);
      }, 'Akun guru dihapus');
      render(container);
    };
  });
}