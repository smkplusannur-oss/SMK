import { getState, updateState, pushNotification } from '../store.js';

export const meta = {
  id: 'disposisi',
  title: 'Disposisi',
  icon: '📨',
  category: 'administrasi',
  getBadge: (s) => `${s.disposisi.length} Surat Masuk`
};

export function render(container) {
  const s = getState();
  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-disp" class="sub-card">
        <h3>Buat Lembar Disposisi</h3>
        <div class="form-group mt-4"><label>Nomor Surat</label><input type="text" name="nomor" value="046/SMK-AN/XII/2026" required /></div>
        <div class="form-group"><label>Pengirim</label><input type="text" name="pengirim" required placeholder="Contoh: Dinas Pendidikan Prov. Jabar" /></div>
        <div class="form-group"><label>Perihal</label><input type="text" name="perihal" required /></div>
        <div class="form-group"><label>Tujuan Disposisi</label><input type="text" name="tujuan" value="Divisi Keuangan" required /></div>
        <button type="submit" class="btn btn-primary w-full">Kirim Disposisi</button>
      </form>
      <div class="sub-card">
        <h3>Arsip Disposisi Surat</h3>
        <table class="data-table mt-4">
          <thead><tr><th>No. Surat</th><th>Pengirim & Perihal</th><th>Tujuan</th><th>Status</th></tr></thead>
          <tbody>
            ${s.disposisi.map((d) => `
              <tr>
                <td>${d.nomor}</td>
                <td><strong>${d.perihal}</strong><br><small class="text-muted">${d.pengirim}</small></td>
                <td>${d.tujuan}</td>
                <td><span class="tag-emerald">${d.status}</span></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-disp').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const perihal = fd.get('perihal');
    updateState((st) => {
      st.disposisi.unshift({
        id: Date.now(), nomor: fd.get('nomor'), pengirim: fd.get('pengirim'),
        perihal, tujuan: fd.get('tujuan'), status: 'Ditindaklanjuti'
      });
    }, 'Disposisi surat diterbitkan');
    pushNotification(`Disposisi baru: ${perihal}`);
    render(container);
  };
}