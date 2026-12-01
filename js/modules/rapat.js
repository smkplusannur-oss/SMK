import { getState, updateState } from '../store.js';

export const meta = {
  id: 'rapat',
  title: 'Rapat',
  icon: '🎙️',
  category: 'administrasi',
  getBadge: (s) => `${s.rapat.length} Notulensi Rapat`
};

export function render(container) {
  const s = getState();
  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-rapat" class="sub-card">
        <h3>Catat Notulensi Rapat</h3>
        <div class="form-group mt-4"><label>Agenda Rapat</label><input type="text" name="judul" required /></div>
        <div class="form-group"><label>Pimpinan Rapat</label><input type="text" name="pimpinan" value="Kepala SMK Plus An-Nuur" required /></div>
        <div class="form-group"><label>Keputusan / Tindak Lanjut</label><textarea name="notulensi" rows="3" required></textarea></div>
        <button type="submit" class="btn btn-primary w-full">Simpan Notulensi</button>
      </form>
      <div class="sub-card">
        <h3>Arsip Rapat (Sinkron ke Todo Divisi)</h3>
        <table class="data-table mt-4">
          <thead><tr><th>Agenda & Tanggal</th><th>Notulensi</th><th>Sinkronisasi</th></tr></thead>
          <tbody>
            ${s.rapat.map((r) => `
              <tr>
                <td><strong>${r.judul}</strong><br><small class="text-muted">${r.tanggal} • ${r.pimpinan}</small></td>
                <td>${r.notulensi}</td>
                <td><button class="btn btn-amber-soft" data-totodo="${r.id}">+ Jadikan Todo</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-rapat').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    updateState((st) => {
      st.rapat.unshift({ id: Date.now(), judul: fd.get('judul'), tanggal: '2026-12-01', pimpinan: fd.get('pimpinan'), notulensi: fd.get('notulensi') });
    }, 'Notulensi rapat disimpan');
    render(container);
  };

  container.querySelectorAll('[data-totodo]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.totodo);
      const r = getState().rapat.find((x) => x.id === id);
      if (!r) return;
      updateState((st) => {
        st.todoDivisi.unshift({ id: Date.now(), tugas: `Tindak Lanjut Rapat: ${r.judul}`, prioritas: 'Tinggi', selesai: false });
      }, 'Notulensi disinkronkan ke Todo Divisi');
    };
  });
}