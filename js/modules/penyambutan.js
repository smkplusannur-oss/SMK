import { getState, updateState } from '../store.js';

export const meta = {
  id: 'penyambutan',
  title: 'Penyambutan',
  icon: '🤝',
  category: 'layanan',
  getBadge: (s) => `Gerbang Utama 5S (${s.penyambutan.length})`
};

export function render(container) {
  const s = getState();
  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-sambut" class="sub-card">
        <h3>Catat Jadwal Penyambutan Pagi</h3>
        <div class="form-group mt-4"><label>Petugas</label><input type="text" name="petugas" value="${s.user.name}" required /></div>
        <div class="form-group"><label>Pos Jaga</label><input type="text" name="pos" value="Gerbang Utama" required /></div>
        <div class="form-group"><label>Catatan</label><input type="text" name="catatan" required placeholder="Contoh: Siswa tertib bersalaman" /></div>
        <button type="submit" class="btn btn-primary w-full">Simpan Laporan</button>
      </form>
      <div class="sub-card">
        <h3>Log Penyambutan Siswa (5S)</h3>
        <table class="data-table mt-4">
          <thead><tr><th>Petugas</th><th>Pos</th><th>Waktu</th><th>Catatan</th></tr></thead>
          <tbody>
            ${s.penyambutan.map((p) => `<tr><td><strong>${p.petugas}</strong></td><td>${p.pos}</td><td>${p.waktu}</td><td>${p.catatan}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-sambut').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    updateState((st) => {
      st.penyambutan.unshift({ id: Date.now(), petugas: fd.get('petugas'), pos: fd.get('pos'), waktu: '06:30 - 07:00', catatan: fd.get('catatan') });
    }, 'Laporan penyambutan disimpan');
    render(container);
  };
}