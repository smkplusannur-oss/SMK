import { getState, updateState } from '../store.js?v=20';
import * as JadwalData from '../jadwal-data.js?v=20';

export const meta = {
  id: 'agenda-guru',
  title: 'Agenda Guru',
  icon: '📝',
  category: 'akademik',
  getBadge: (s) => `${Array.isArray(s?.agendaGuru) ? s.agendaGuru.length : 0} Jurnal`
};

// Ambil siswa langsung dari state.dataSiswa (tab data_siswa Google Sheets)
function ambilSiswaKelas(kelasKode) {
  const s = getState();
  const target = String(kelasKode || '').trim().toUpperCase();
  const list = Array.isArray(s.dataSiswa) ? s.dataSiswa : [];
  return list
    .filter((row) => {
      const k = String(row.kelas || '').trim().toUpperCase();
      const st = String(row.status || 'Aktif').trim().toLowerCase();
      return k === target && st !== 'nonaktif' && st !== 'keluar';
    })
    .map((row, i) => ({
      id: row.id || `SIS-${i + 1}`,
      kelas: row.kelas,
      nama: String(row.nama || '').trim(),
      jk: String(row.jk || 'L').trim().toUpperCase()
    }));
}

function cekJadwalAktif(guruObj, now = new Date()) {
  if (!guruObj) return null;
  if (typeof JadwalData.getJadwalGuruAktifSekarang === 'function') {
    return JadwalData.getJadwalGuruAktifSekarang(guruObj, now);
  }
  const hariMap = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
  const hariIni = hariMap[now.getDay()] || 'SENIN';
  const rawList = typeof JadwalData.getJadwalGuruHariIni === 'function'
    ? JadwalData.getJadwalGuruHariIni(guruObj, hariIni)
    : [];
  const grouped = new Map();
  rawList.forEach((item) => {
    const key = `${item.kelas}__${item.kode}`;
    if (!grouped.has(key)) {
      grouped.set(key, { kelas: item.kelas, kode: item.kode, mapel: item.mapel });
    }
  });
  return {
    sedangBerlangsung: [],
    semuaSesiHariIni: Array.from(grouped.values())
  };
}

export function render(container) {
  const s = getState();
  const activeAccount = s.currentUser || s.user || { name: 'Guru', role: 'guru' };
  const normalizedAcc = {
    ...activeAccount,
    username: String(activeAccount.username || '').split('@')[0]
  };
  const guruObj = typeof JadwalData.findGuruByAccount === 'function'
    ? JadwalData.findGuruByAccount(normalizedAcc)
    : null;
  const jadwalInfo = cekJadwalAktif(guruObj, new Date());
  const daftarKelas = Array.isArray(JadwalData.DAFTAR_KELAS) && JadwalData.DAFTAR_KELAS.length > 0
    ? JadwalData.DAFTAR_KELAS
    : ['X OTO', 'X TKJ A', 'X TKJ B', 'X LPKC', 'X BD A', 'X BD B'];

  const defaultSesi = (jadwalInfo && (jadwalInfo.sedangBerlangsung[0] || jadwalInfo.semuaSesiHariIni[0])) || null;
  let selectedKelas = defaultSesi ? defaultSesi.kelas : daftarKelas[0];
  const defaultMapel = defaultSesi ? defaultSesi.mapel : '';
  const daftarAgenda = Array.isArray(s.agendaGuru) ? s.agendaGuru : [];

  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-agenda" class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Input Jurnal &amp; Agenda Mengajar</h3>
          <span class="tag-emerald">${daftarKelas.length} Kelas Terintegrasi</span>
        </div>

        <div class="form-group">
          <label>Nama Guru</label>
          <input type="text" name="guru" value="${guruObj ? guruObj.nama : activeAccount.name}" required />
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="form-group">
            <label>Kelas</label>
            <select name="kelas" id="agenda-select-kelas" required>
              ${daftarKelas.map((k) => {
                const jml = ambilSiswaKelas(k).length;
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
            ${ambilSiswaKelas(selectedKelas).map((sw) => `
              <option value="${sw.nama} (${sw.jk})">${sw.nama} (${sw.jk})</option>
            `).join('')}
          </select>
        </div>

        <button type="submit" class="btn btn-primary w-full">Simpan Agenda Mengajar</button>
      </form>

      <div class="sub-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Riwayat Agenda Mengajar (${daftarAgenda.length})</h3>
          <span class="badge-pill" id="badge-jml-siswa-kelas">${ambilSiswaKelas(selectedKelas).length} Siswa di ${selectedKelas}</span>
        </div>

        <table class="data-table">
          <thead>
            <tr><th>Tanggal</th><th>Guru &amp; Mapel</th><th>Kelas</th><th>Materi &amp; Catatan</th></tr>
          </thead>
          <tbody>
            ${daftarAgenda.length === 0
              ? '<tr><td colspan="4" class="text-muted">Belum ada agenda mengajar tercatat.</td></tr>'
              : daftarAgenda.map((a) => `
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
      const list = ambilSiswaKelas(selectedKelas);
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
        if (!Array.isArray(st.agendaGuru)) st.agendaGuru = [];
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