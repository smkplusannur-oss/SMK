import { getState, updateState } from '../store.js';

export const meta = {
  id: 'data-pegawai',
  title: 'Data Pegawai',
  icon: '👥',
  category: 'administrasi',
  getBadge: (s) => `${s.dataPegawai.length} PTK Terdaftar`
};

export function render(container) {
  const s = getState();
  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-pegawai" class="sub-card">
        <h3>Tambah PTK / Pegawai</h3>
        <div class="form-group mt-4"><label>Nama Lengkap & Gelar</label><input type="text" name="nama" required /></div>
        <div class="form-group"><label>Jabatan</label><input type="text" name="jabatan" required /></div>
        <div class="form-group"><label>Status Kehadiran</label><select name="status"><option>Hadir</option><option>Tugas Luar</option><option>Izin</option></select></div>
        <button type="submit" class="btn btn-primary w-full">Simpan Data PTK</button>
      </form>
      <div class="sub-card">
        <h3>Direktori Pendidik & Tenaga Kependidikan</h3>
        <table class="data-table mt-4">
          <thead><tr><th>Nama PTK</th><th>Jabatan</th><th>Status Saat Ini</th></tr></thead>
          <tbody>
            ${s.dataPegawai.map((p) => `<tr><td><strong>${p.nama}</strong></td><td>${p.jabatan}</td><td><span class="tag-emerald">${p.status}</span></td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-pegawai').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    updateState((st) => {
      st.dataPegawai.push({ id: Date.now(), nama: fd.get('nama'), jabatan: fd.get('jabatan'), status: fd.get('status') });
    }, 'Data pegawai ditambahkan');
    render(container);
  };
}