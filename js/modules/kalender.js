import { getState, updateState, pushNotification } from '../store.js?v=20';

export const meta = {
  id: 'kalender',
  title: 'Kalender',
  icon: '📅',
  category: 'akademik',
  getBadge: (s) => `${Array.isArray(s?.kalender) ? s.kalender.length : 0} Agenda Bulan Ini`
};

export function render(container) {
  const s = getState();
  const listKalender = Array.isArray(s.kalender) ? s.kalender : [];
  const todayIso = new Date().toISOString().slice(0, 10);

  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-kalender" class="sub-card">
        <h3>Tambah Agenda Kalender</h3>
        <div class="form-group mt-4"><label>Tanggal</label><input type="date" name="tanggal" required value="${todayIso}" /></div>
        <div class="form-group"><label>Nama Kegiatan</label><input type="text" name="kegiatan" required placeholder="Contoh: Rapat Wali Kelas" /></div>
        <div class="form-group"><label>Kategori</label>
          <select name="kategori"><option>Akademik</option><option>Rapat</option><option>Keuangan</option><option>Hari Libur</option></select>
        </div>
        <button type="submit" class="btn btn-primary w-full">Simpan ke Kalender</button>
      </form>
      <div class="sub-card">
        <h3>Daftar Agenda Akademik (${listKalender.length})</h3>
        <table class="data-table mt-4">
          <thead><tr><th>Tanggal</th><th>Kegiatan</th><th>Kategori</th><th>Aksi</th></tr></thead>
          <tbody>
            ${listKalender.length === 0
              ? '<tr><td colspan="4" class="text-muted">Belum ada agenda akademik tercatat.</td></tr>'
              : listKalender.map((item) => `
              <tr>
                <td>${item.tanggal}</td>
                <td><strong>${item.kegiatan}</strong></td>
                <td><span class="tag-emerald">${item.kategori}</span></td>
                <td><button class="btn btn-danger" data-del="${item.id}">Hapus</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-kalender').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const kegiatan = fd.get('kegiatan');
    updateState((st) => {
      if (!Array.isArray(st.kalender)) st.kalender = [];
      st.kalender.push({ id: Date.now(), tanggal: fd.get('tanggal'), kegiatan, kategori: fd.get('kategori') });
    }, 'Agenda kalender ditambahkan');
    pushNotification(`Agenda baru di Kalender: ${kegiatan}`);
    render(container);
  };

  container.querySelectorAll('[data-del]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.del);
      updateState((st) => { st.kalender = st.kalender.filter((x) => x.id !== id); }, 'Agenda dihapus');
      render(container);
    };
  });
}