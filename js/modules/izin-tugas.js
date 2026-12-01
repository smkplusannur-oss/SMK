import { getState, updateState, pushNotification } from '../store.js';

export const meta = {
  id: 'izin-tugas',
  title: 'Izin & Tugas',
  icon: '📋',
  category: 'administrasi',
  getBadge: (s) => `${s.izinTugas.length} Surat Tugas`
};

export function render(container) {
  const s = getState();
  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-izin" class="sub-card">
        <h3>Pengajuan Izin / Surat Tugas</h3>
        <div class="form-group mt-4"><label>Nama PTK</label><input type="text" name="nama" value="${s.user.name}" required /></div>
        <div class="form-group"><label>Jenis Pengajuan</label>
          <select name="jenis"><option>Tugas Luar</option><option>Izin Sakit</option><option>Cuti</option></select>
        </div>
        <div class="form-group"><label>Tanggal</label><input type="date" name="tanggal" value="2026-12-01" required /></div>
        <div class="form-group"><label>Keterangan</label><textarea name="keterangan" rows="2" required></textarea></div>
        <button type="submit" class="btn btn-primary w-full">Ajukan & Sinkron ke Pegawai</button>
      </form>
      <div class="sub-card">
        <h3>Daftar Izin & Tugas (Tersinkron ke Data Pegawai)</h3>
        <table class="data-table mt-4">
          <thead><tr><th>Nama</th><th>Jenis</th><th>Keterangan</th><th>Status</th></tr></thead>
          <tbody>
            ${s.izinTugas.map((i) => `
              <tr>
                <td><strong>${i.nama}</strong><br><small class="text-muted">${i.tanggal}</small></td>
                <td>${i.jenis}</td>
                <td>${i.keterangan}</td>
                <td><button class="btn btn-amber-soft" data-approve="${i.id}">${i.status}</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-izin').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const nama = fd.get('nama');
    const jenis = fd.get('jenis');
    updateState((st) => {
      st.izinTugas.unshift({
        id: Date.now(), nama, jenis, tanggal: fd.get('tanggal'),
        keterangan: fd.get('keterangan'), status: 'Disetujui'
      });
      const peg = st.dataPegawai.find((p) => p.nama.toLowerCase().includes(nama.toLowerCase()));
      if (peg) peg.status = jenis;
    }, 'Izin & status pegawai tersinkron');
    pushNotification(`Pengajuan ${jenis} untuk ${nama} telah disetujui.`);
    render(container);
  };

  container.querySelectorAll('[data-approve]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.approve);
      updateState((st) => {
        const item = st.izinTugas.find((x) => x.id === id);
        if (item) {
          item.status = item.status === 'Disetujui' ? 'Menunggu' : 'Disetujui';
          const peg = st.dataPegawai.find((p) => p.nama === item.nama);
          if (peg) peg.status = item.status === 'Disetujui' ? item.jenis : 'Hadir';
        }
      }, 'Status disinkronkan');
      render(container);
    };
  });
}