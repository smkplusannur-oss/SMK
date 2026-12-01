import { getState, updateState, pushNotification } from '../store.js';

export const meta = {
  id: 'buku-tamu',
  title: 'Buku Tamu',
  icon: '📖',
  category: 'layanan',
  getBadge: (s) => `${s.bukuTamu.length} Kunjungan Hari Ini`
};

export function render(container) {
  const s = getState();
  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-tamu" class="sub-card">
        <h3>Registrasi Check-In Tamu</h3>
        <div class="form-group mt-4"><label>Nama Lengkap Tamu</label><input type="text" name="nama" required /></div>
        <div class="form-group"><label>Asal Instansi</label><input type="text" name="instansi" required /></div>
        <div class="form-group"><label>Keperluan</label><input type="text" name="keperluan" required /></div>
        <button type="submit" class="btn btn-primary w-full">Check-In Tamu</button>
      </form>
      <div class="sub-card">
        <h3>Daftar Kunjungan Tamu Sekolah</h3>
        <table class="data-table mt-4">
          <thead><tr><th>Nama & Instansi</th><th>Keperluan</th><th>Masuk</th><th>Keluar</th></tr></thead>
          <tbody>
            ${s.bukuTamu.map((t) => `
              <tr>
                <td><strong>${t.nama}</strong><br><small class="text-muted">${t.instansi}</small></td>
                <td>${t.keperluan}</td>
                <td>${t.jamMasuk}</td>
                <td>${t.jamKeluar ? `<span class="tag-emerald">${t.jamKeluar}</span>` : `<button class="btn btn-amber-soft" data-out="${t.id}">Check-Out</button>`}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-tamu').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const now = new Date().toTimeString().slice(0, 5);
    const nama = fd.get('nama');
    updateState((st) => {
      st.bukuTamu.unshift({ id: Date.now(), nama, instansi: fd.get('instansi'), keperluan: fd.get('keperluan'), jamMasuk: now, jamKeluar: '' });
    }, 'Tamu berhasil Check-In');
    pushNotification(`Tamu baru Check-In: ${nama} (${fd.get('instansi')})`);
    render(container);
  };

  container.querySelectorAll('[data-out]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.out);
      const now = new Date().toTimeString().slice(0, 5);
      updateState((st) => {
        const item = st.bukuTamu.find((x) => x.id === id);
        if (item) item.jamKeluar = now;
      }, 'Tamu telah Check-Out');
      render(container);
    };
  });
}