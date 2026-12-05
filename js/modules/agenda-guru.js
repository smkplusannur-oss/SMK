import { getState, updateState } from '../store.js?v=20';
import { getSiswaByKelas } from '../siswa-data.js?v=20';
import { DAFTAR_KELAS, findGuruByAccount, getJadwalGuruAktifSekarang } from '../jadwal-data.js?v=19';
import {
  DAFTAR_KELAS,
  findGuruByAccount,
  getJadwalGuruAktifSekarang
} from '../jadwal-data.js?v=18';

export const meta = {
  id: 'agenda-guru',
  title: 'Agenda Guru',
  icon: '📝',
  category: 'akademik',
  getBadge: (s) => `${s.agendaGuru.length} Jurnal`
};

export function render(container) {
  const s = getState();
  const activeAccount = s.currentUser || s.user;
  const normalizedAcc = {
    ...activeAccount,
    username: String(activeAccount?.username || '').split('@')[0]
  };
  const guruObj = findGuruByAccount(normalizedAcc);
  const jadwalInfo = guruObj ? getJadwalGuruAktifSekarang(guruObj, new Date()) : null;

  const defaultSesi = (jadwalInfo && (jadwalInfo.sedangBerlangsung[0] || jadwalInfo.semuaSesiHariIni[0])) || null;
  let selectedKelas = defaultSesi ? defaultSesi.kelas : DAFTAR_KELAS[0];
  const defaultMapel = defaultSesi ? defaultSesi.mapel : '';

  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-agenda" class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Input Jurnal &amp; Agenda Mengajar</h3>
          <span class="tag-emerald">19 Kelas Terintegrasi</span>
        </div>

        <div class="form-group">
          <label>Nama Guru</label>
          <input type="text" name="guru" value="${guruObj ? guruObj.nama : activeAccount.name}" required />
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="form-group">
            <label>Kelas</label>
            <select name="kelas" id="agenda-select-kelas" required>
              ${DAFTAR_KELAS.map((k) => {
                const jml = getSiswaByKelas(k).length;
                return `<option value="${k}" ${k === selectedKelas ? 'selected' : ''}>${k} (${jml} Siswa)</option>`;
              }).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Tanggal</label>
            <input type="date" name="tanggal" value="${new Date().toISOString().slice(0, 10)}" required />
          </div>
        </div>

        <div class="form-group">
          <label>Mata Pelajaran</label>
          <input type="text" name="mapel" value="${defaultMapel}" placeholder="Contoh: Pemrograman Dasar / TKR" required />
        </div>

        <div class="form-group">
          <label>Materi / Topik Pembelajaran</label>
          <textarea name="materi" rows="2" placeholder="Ringkasan materi yang diajarkan..." required></textarea>
        </div>

        <div class="form-group">
          <label>Catatan Siswa (Opsional)</label>
          <select name="catatanSiswa" id="agenda-select-siswa">
            <option value="">— Semua Siswa Kondusif —</option>
            ${getSiswaByKelas(selectedKelas).map((sw) => `
              <option value="${sw.nama} (${sw.jk})">${sw.nama} (${sw.jk})</option>
            `).join('')}
          </select>
        </div>

        <button type="submit" class="btn btn-primary w-full">Simpan Agenda Mengajar</button>
      </form>

      <div class="sub-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Riwayat Agenda Mengajar (${s.agendaGuru.length})</h3>
          <span class="badge-pill" id="badge-jml-siswa-kelas">${getSiswaByKelas(selectedKelas).length} Siswa di ${selectedKelas}</span>
        </div>

        <table class="data-table">
          <thead>
            <tr><th>Tanggal</th><th>Guru &amp; Mapel</th><th>Kelas</th><th>Materi &amp; Catatan</th></tr>
          </thead>
          <tbody>
            ${s.agendaGuru.length === 0
              ? '<tr><td colspan="4" class="text-muted">Belum ada agenda mengajar tercatat.</td></tr>'
              : s.agendaGuru.map((a) => `
                <tr>
                  <td>${a.tanggal || '-'}</td>
                  <td><strong>${a.guru}</strong><div class="text-muted" style="font-size:0.76rem;">${a.mapel}</div></td>
                  <td><span class="tag-emerald">${a.kelas}</span></td>
                  <td><div>${a.materi}</div>${a.catatanSiswa ? `<small style="color:var(--accent-secondary);">Catatan: ${a.catatanSiswa}</small>` : ''}</td>
                </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const kelasSelect = container.querySelector('#agenda-select-kelas');
  const siswaSelect = container.querySelector('#agenda-select-siswa');
  const badgeJml = container.querySelector('#badge-jml-siswa-kelas');

  if (kelasSelect && siswaSelect) {
    kelasSelect.onchange = () => {
      selectedKelas = kelasSelect.value;
      const list = getSiswaByKelas(selectedKelas);
      if (badgeJml) badgeJml.textContent = `${list.length} Siswa di ${selectedKelas}`;
      siswaSelect.innerHTML = `
        <option value="">— Semua Siswa Kondusif —</option>
        ${list.map((sw) => `<option value="${sw.nama} (${sw.jk})">${sw.nama} (${sw.jk})</option>`).join('')}
      `;
    };
  }

  const form = container.querySelector('#form-agenda');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      updateState((st) => {
        st.agendaGuru.unshift({
          id: Date.now(),
          tanggal: fd.get('tanggal'),
          guru: fd.get('guru'),
          kelas: fd.get('kelas'),
          mapel: fd.get('mapel'),
          materi: fd.get('materi'),
          catatanSiswa: fd.get('catatanSiswa') || ''
        });
      }, 'Agenda mengajar berhasil disimpan');
      render(container);
    };
  }
}