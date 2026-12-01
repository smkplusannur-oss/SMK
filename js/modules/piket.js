import { getState, updateState } from '../store.js';

export const meta = {
  id: 'piket',
  title: 'Piket',
  icon: '🛡️',
  category: 'layanan',
  getBadge: (s) => `${s.piket.length} Laporan Piket`
};

export function render(container) {
  const s = getState();
  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-piket" class="sub-card">
        <h3>Input Kejadian Piket Harian</h3>
        <div class="form-group mt-4"><label>Petugas Piket</label><input type="text" name="petugas" value="${s.user.name}" required /></div>
        <div class="form-group"><label>Jumlah Siswa Terlambat</label><input type="number" name="keterlambatan" value="0" min="0" required /></div>
        <div class="form-group"><label>Catatan Kejadian</label><textarea name="kejadian" rows="2" required></textarea></div>
        <button type="submit" class="btn btn-primary w-full">Catat Piket</button>
      </form>
      <div class="sub-card">
        <h3>Buku Kontrol Piket</h3>
        <table class="data-table mt-4">
          <thead><tr><th>Hari</th><th>Petugas</th><th>Terlambat</th><th>Catatan</th></tr></thead>
          <tbody>
            ${s.piket.map((p) => `<tr><td>${p.hari}</td><td><strong>${p.petugas}</strong></td><td>${p.keterlambatan} siswa</td><td>${p.kejadian}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-piket').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    updateState((st) => {
      st.piket.unshift({ id: Date.now(), hari: 'Selasa', petugas: fd.get('petugas'), keterlambatan: Number(fd.get('keterlambatan')), kejadian: fd.get('kejadian') });
    }, 'Catatan piket tersimpan');
    render(container);
  };
}