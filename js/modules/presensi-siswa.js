import { getState, updateState, isAdmin } from '../store.js?v=20';
import * as JadwalData from '../jadwal-data.js?v=20';

export const meta = {
  id: 'presensi-siswa',
  title: 'Presensi Siswa',
  icon: '✅',
  category: 'akademik',
  getBadge: (s) => `${calcPresensiPct(s)}% Hadir`
};

export function calcPresensiPct(s) {
  const list = Array.isArray(s?.presensiSiswa) ? s.presensiSiswa : [];
  if (!list.length) return 100;
  const total = list.reduce((acc, r) => acc + Number(r.total || 0), 0);
  const hadir = list.reduce((acc, r) => acc + Number(r.hadir || 0), 0);
  return total ? Math.round((hadir / total) * 100) : 100;
}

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

// Pencocokan jadwal aman (tetap jalan meski jadwal-data.js versi lama)
function cekJadwalAktif(guruObj, now = new Date()) {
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
      grouped.set(key, {
        kelas: item.kelas,
        kode: item.kode,
        mapel: item.mapel,
        jamLabel: `Jam ${item.jam}`,
        waktuLabel: item.waktu
      });
    }
  });

  return {
    hariIni,
    jamSekarang: now.toTimeString().slice(0, 5),
    sedangBerlangsung: [],
    semuaSesiHariIni: Array.from(grouped.values())
  };
}

export function render(container) {
  const s = getState();
  const activeAccount = s.currentUser || s.user || { name: 'Guru', role: 'guru' };
  const roleLower = String(activeAccount.role || 'guru').toLowerCase();
  const isSupervisor = isAdmin() || roleLower === 'wakasek' || roleLower === 'kepsek';

  const normalizedAcc = {
    ...activeAccount,
    username: String(activeAccount.username || '').split('@')[0]
  };
  const guruObj = typeof JadwalData.findGuruByAccount === 'function'
    ? JadwalData.findGuruByAccount(normalizedAcc)
    : null;
  const jadwalInfo = guruObj ? cekJadwalAktif(guruObj, new Date()) : null;
  const daftarKelas = Array.isArray(JadwalData.DAFTAR_KELAS) ? JadwalData.DAFTAR_KELAS : [];

  let availableSessions = [];
  let isLiveMatched = false;

  if (jadwalInfo && jadwalInfo.sedangBerlangsung.length > 0) {
    availableSessions = jadwalInfo.sedangBerlangsung;
    isLiveMatched = true;
  } else if (jadwalInfo && jadwalInfo.semuaSesiHariIni.length > 0) {
    availableSessions = jadwalInfo.semuaSesiHariIni;
  } else if (isSupervisor) {
    availableSessions = daftarKelas.map((k) => ({
      kelas: k,
      kode: 'SUPERVISI',
      mapel: 'Monitoring / Supervisi Kelas',
      jamLabel: 'Semua Jam',
      waktuLabel: 'Hari Ini'
    }));
  }

  let selectedIdx = 0;

  function renderView() {
    const activeSession = availableSessions[selectedIdx] || null;
    const kelasNama = activeSession ? activeSession.kelas : '';
    const daftarSiswa = kelasNama ? ambilSiswaKelas(kelasNama) : [];
    const todayIso = new Date().toISOString().slice(0, 10);

    const statusMap = {};
    daftarSiswa.forEach((_, idx) => { statusMap[idx] = 'H'; });

    container.innerHTML = `
      <div class="module-grid-2">
        <div class="sub-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <div>
              <h3 style="font-size:1rem;">📋 Presensi Siswa Berbasis Jadwal Mengajar</h3>
              <small class="text-muted">
                ${guruObj ? `${guruObj.nama} • Hari ${jadwalInfo.hariIni} (${jadwalInfo.jamSekarang} WIB)` : `${activeAccount.name} (${roleLower.toUpperCase()})`}
              </small>
            </div>
            ${isLiveMatched
              ? '<span class="tag-emerald">🟢 JAM MENGAJAR AKTIF SEKARANG</span>'
              : '<span class="tag-amber">🕒 Sinkron Jadwal Harian</span>'}
          </div>

          ${!activeSession ? `
            <div class="sub-card" style="border-color:rgba(251,191,36,0.45);background:rgba(245,158,11,0.08);">
              <strong style="color:var(--accent-secondary);">ℹ️ Tidak Ada Jadwal Mengajar Hari Ini</strong>
              <p class="text-muted" style="font-size:0.84rem;margin-top:6px;line-height:1.5;">
                Akun <strong>${activeAccount.name}</strong> tidak memiliki jam mengajar terjadwal pada hari ini.
              </p>
            </div>
          ` : `
            <form id="form-presensi-jadwal">
              <div class="form-group">
                <label>Pilih Kelas Sesuai Jadwal Mengajar Anda ${isLiveMatched ? '(Otomatis Terdeteksi)' : ''}</label>
                <select id="select-sesi-mengajar">
                  ${availableSessions.map((sesi, i) => `
                    <option value="${i}" ${i === selectedIdx ? 'selected' : ''}>
                      ${sesi.kelas} — ${sesi.mapel} (${sesi.jamLabel} | ${sesi.waktuLabel})
                    </option>
                  `).join('')}
                </select>
              </div>

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div class="form-group">
                  <label>Tanggal</label>
                  <input type="date" name="tanggal" value="${todayIso}" required />
                </div>
                <div class="form-group">
                  <label>Mata Pelajaran &amp; Jam</label>
                  <input type="text" value="${activeSession.mapel} (${activeSession.jamLabel})" disabled />
                </div>
              </div>

              <div class="sub-card" style="padding:10px;margin-bottom:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
                  <strong>Daftar Siswa Kelas ${kelasNama} (${daftarSiswa.length} Siswa)</strong>
                  <button type="button" class="btn btn-outline btn-sm" id="btn-set-all-hadir">✓ Tandai Semua Hadir</button>
                </div>

                ${daftarSiswa.length === 0 ? `
                  <p class="text-muted" style="font-size:0.82rem;">
                    Data siswa kelas <strong>${kelasNama}</strong> belum terbaca dari Google Sheets (total terbaca: ${(s.dataSiswa || []).length} siswa). Pastikan tab <code>data_siswa</code> di Sheets sudah diisi &amp; Apps Script sudah di-deploy ulang.
                  </p>
                ` : `
                  <div style="max-height:360px;overflow-y:auto;padding-right:4px;">
                    <table class="data-table">
                      <thead>
                        <tr><th>No</th><th>Nama Siswa</th><th>L/P</th><th>Status Kehadiran</th></tr>
                      </thead>
                      <tbody>
                        ${daftarSiswa.map((siswa, idx) => `
                          <tr>
                            <td>${idx + 1}</td>
                            <td><strong>${siswa.nama}</strong></td>
                            <td><span class="badge-pill">${siswa.jk}</span></td>
                            <td>
                              <select class="select-status-siswa" data-sidx="${idx}" style="padding:4px 8px;min-width:110px;">
                                <option value="H" selected>✅ Hadir (H)</option>
                                <option value="S">🤒 Sakit (S)</option>
                                <option value="I">📩 Izin (I)</option>
                                <option value="A">❌ Alpa (A)</option>
                                <option value="B">⚠️ Bolos (B)</option>
                              </select>
                            </td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                `}
              </div>

              <div id="ringkasan-absen-live" class="sub-card" style="padding:10px;margin-bottom:12px;display:flex;justify-content:space-around;text-align:center;"></div>
              <button type="submit" class="btn btn-primary w-full" ${daftarSiswa.length === 0 ? 'disabled' : ''}>Simpan Presensi Kelas ${kelasNama} ke Sheets</button>
            </form>
          `}
        </div>

        <div class="sub-card">
          <h3 style="margin-bottom:10px;font-size:1rem;">📊 Rekap Presensi Kelas Tersimpan (${(s.presensiSiswa || []).length})</h3>
          <table class="data-table">
            <thead>
              <tr><th>Tanggal &amp; Jam</th><th>Kelas &amp; Mapel</th><th>Guru</th><th>H / Total</th><th>Ketidakhadiran</th></tr>
            </thead>
            <tbody>
              ${(s.presensiSiswa || []).length === 0
                ? '<tr><td colspan="5" class="text-muted">Belum ada catatan presensi siswa tersimpan.</td></tr>'
                : s.presensiSiswa.map((p) => {
                    const pct = p.total ? Math.round((p.hadir / p.total) * 100) : 100;
                    return `<tr>
                      <td><strong>${p.tanggal}</strong><div class="text-muted" style="font-size:0.74rem;">${p.jam || '-'}</div></td>
                      <td><span class="tag-emerald">${p.kelas}</span><div style="font-size:0.78rem;margin-top:2px;">${p.mapel || '-'}</div></td>
                      <td style="font-size:0.8rem;">${p.guru || '-'}</td>
                      <td><strong>${p.hadir}/${p.total}</strong> (${pct}%)</td>
                      <td style="font-size:0.78rem;">${p.detailAbsen || 'Nihil (Hadir Semua)'}</td>
                    </tr>`;
                  }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const updateSummaryBox = () => {
      const box = container.querySelector('#ringkasan-absen-live');
      if (!box) return;
      const counts = { H: 0, S: 0, I: 0, A: 0, B: 0 };
      Object.values(statusMap).forEach((st) => { if (counts[st] !== undefined) counts[st] += 1; });
      box.innerHTML = `
        <div><strong style="color:#34d399;">${counts.H}</strong><br/><small class="text-muted">Hadir</small></div>
        <div><strong style="color:#fbbf24;">${counts.S}</strong><br/><small class="text-muted">Sakit</small></div>
        <div><strong style="color:#38bdf8;">${counts.I}</strong><br/><small class="text-muted">Izin</small></div>
        <div><strong style="color:#fb7185;">${counts.A}</strong><br/><small class="text-muted">Alpa</small></div>
        <div><strong style="color:#f43f5e;">${counts.B}</strong><br/><small class="text-muted">Bolos</small></div>
      `;
    };
    updateSummaryBox();

    const sesiPicker = container.querySelector('#select-sesi-mengajar');
    if (sesiPicker) {
      sesiPicker.onchange = (e) => { selectedIdx = Number(e.target.value); renderView(); };
    }

    container.querySelectorAll('.select-status-siswa').forEach((sel) => {
      sel.onchange = () => { statusMap[Number(sel.dataset.sidx)] = sel.value; updateSummaryBox(); };
    });

    const btnAllHadir = container.querySelector('#btn-set-all-hadir');
    if (btnAllHadir) {
      btnAllHadir.onclick = () => {
        container.querySelectorAll('.select-status-siswa').forEach((sel) => {
          sel.value = 'H';
          statusMap[Number(sel.dataset.sidx)] = 'H';
        });
        updateSummaryBox();
      };
    }

    const form = container.querySelector('#form-presensi-jadwal');
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const tanggal = String(fd.get('tanggal') || todayIso);
        let hadirCount = 0;
        const absenNotes = [];
        daftarSiswa.forEach((siswa, idx) => {
          const st = statusMap[idx] || 'H';
          if (st === 'H') hadirCount += 1;
          else absenNotes.push(`${siswa.nama} (${st})`);
        });

        updateState((st) => {
          if (!Array.isArray(st.presensiSiswa)) st.presensiSiswa = [];
          st.presensiSiswa.unshift({
            id: Date.now(),
            tanggal,
            kelas: kelasNama,
            mapel: activeSession.mapel,
            jam: `${activeSession.jamLabel} (${activeSession.waktuLabel})`,
            guru: guruObj ? guruObj.nama : activeAccount.name,
            total: daftarSiswa.length,
            hadir: hadirCount,
            detailAbsen: absenNotes.length > 0 ? absenNotes.join(', ') : 'Hadir Semua'
          });
        }, `Presensi kelas ${kelasNama} (${hadirCount}/${daftarSiswa.length} hadir) tersimpan`);
        renderView();
      };
    }
  }

  renderView();
}