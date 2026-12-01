import { getState, updateState } from '../store.js';

export const meta = {
  id: 'saran',
  title: 'Saran',
  icon: '💬',
  category: 'layanan',
  getBadge: (s) => `Kotak Aspirasi (${s.saran.length})`
};

export function render(container) {
  const s = getState();
  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-saran" class="sub-card">
        <h3>Kirim Masukan / Aspirasi</h3>
        <div class="form-group mt-4"><label>Nama Pengirim</label><input type="text" name="pengirim" value="${s.user.name}" required /></div>
        <div class="form-group"><label>Kategori</label><select name="kategori"><option>Sarana Prasarana</option><option>Kurikulum</option><option>Layanan Administrasi</option></select></div>
        <div class="form-group"><label>Isi Saran</label><textarea name="isi" rows="3" required></textarea></div>
        <button type="submit" class="btn btn-primary w-full">Kirim Aspirasi</button>
      </form>
      <div class="sub-card">
        <h3>Kotak Saran & Tindak Lanjut</h3>
        <table class="data-table mt-4">
          <thead><tr><th>Pengirim</th><th>Aspirasi</th><th>Tanggapan</th></tr></thead>
          <tbody>
            ${s.saran.map((sr) => `<tr><td><strong>${sr.pengirim}</strong><br><small class="text-muted">${sr.kategori}</small></td><td>${sr.isi}</td><td><span class="tag-amber">${sr.balasan}</span></td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-saran').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    updateState((st) => {
      st.saran.unshift({ id: Date.now(), pengirim: fd.get('pengirim'), kategori: fd.get('kategori'), isi: fd.get('isi'), balasan: 'Diterima Admin' });
    }, 'Aspirasi terkirim');
    render(container);
  };
}