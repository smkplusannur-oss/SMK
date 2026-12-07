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

const STATUS_LABEL = {
  H: 'Hadir',
  S: 'Sakit',
  I: 'Izin',
  A: 'Alpa',
  B: 'Bolos'
};

// Ambil daftar siswa per kelas dari state.dataSiswa (tab data_siswa Google Sheets)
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
      id: row.id || `SIS-${String(i + 1).padStart(3, '0')}`,
      kelas: row.kelas,
      nama: String(row.nama || '').trim(),
      jk: String(row.jk || 'L').trim().toUpperCase()
    }));
}

// Parse detailSiswa baik dari array object maupun JSON string (dari sel Google Sheets)
function parseDetailSiswa(record) {
  if (Array.isArray(record?.detailSiswa) && record.detailSiswa.length > 0) {
    return record.detailSiswa;
  }
  if (typeof record?.detailSiswaJson === 'string' && record.detailSiswaJson.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(record.detailSiswaJson);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
  }

  // Fallback untuk data presensi lama yang belum memiliki detailSiswaJson:
  // Rekonstruksi dari daftar siswa kelas + catatan ketidakhadiran (detailAbsen)
  const masterKelas = ambilSiswaKelas(record?.kelas);
  const absenStr = String(record?.detailAbsen || '');
  const statusByNama = new Map();
  const regex = /([^,()]+)\s*\(([HSIAB])\)/g;
  let m;
  while ((m = regex.exec(absenStr)) !== null) {
    statusByNama.set(m[1].trim().toLowerCase(), m[2].toUpperCase());
  }

  return masterKelas.map((sw) => ({
    id: sw.id,
    nama: sw.nama,
    jk: sw.jk,
    status: statusByNama.get(sw.nama.toLowerCase()) || 'H'
  }));
}

// Generator file Excel (.xls HTML Table) agar langsung terbuka rapi dengan kolom terpisah di Microsoft Excel & WPS
function downloadExcelTable(filename, titleInfo, headers, rows) {
  const escapeHtml = (val) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8" />
      <style>
        table { border-collapse: collapse; font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
        th { background-color: #065f46; color: #ffffff; font-weight: bold; border: 1px solid #333; padding: 6px 10px; text-align: center; }
        td { border: 1px solid #666; padding: 5px 8px; }
        .num { text-align: center; }
        .title { font-size: 13pt; font-weight: bold; border: none; padding: 4px 0; }
        .sub { font-size: 10pt; color: #333; border: none; padding: 2px 0 8px 0; }
      </style>
    </head>
    <body>
      <table>
        <tr><td class="title" colspan="${headers.length}">${escapeHtml(titleInfo.judul)}</td></tr>
        <tr><td class="sub" colspan="${headers.length}">${escapeHtml(titleInfo.subjudul)}</td></tr>
        <tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
        ${rows
          .map(
            (r) =>
              `<tr>${r
                .map((cell, idx) => `<td class="${typeof cell === 'number' || idx === 0 ? 'num' : ''}">${escapeHtml(cell)}</td>`)
                .join('')}</tr>`
          )
          .join('')}
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xls') ? filename : `${filename}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Export 1: Per Tanggal Mengajar
function exportPresensiPerTanggal(record) {
  const details = parseDetailSiswa(record);
  const headers = ['No', 'ID Siswa', 'Nama Siswa', 'L/P', 'Kode Status', 'Keterangan Kehadiran'];
  const rows = details.map((d, idx) => [
    idx + 1,
    d.id || '-',
    d.nama,
    d.jk || '-',
    d.status || 'H',
    STATUS_LABEL[d.status] || 'Hadir'
  ]);

  const safeKelas = String(record.kelas || 'Kelas').replace(/\s+/g, '_');
  const safeTgl = String(record.tanggal || 'Tanggal').replace(/[^0-9-]/g, '');
  downloadExcelTable(
    `Presensi_${safeKelas}_${safeTgl}.xls`,
    {
      judul: `DAFTAR HADIR SISWA — KELAS ${record.kelas} (${record.mapel || '-'})`,
      subjudul: `Tanggal: ${record.tanggal} | Waktu: ${record.jam || '-'} | Guru: ${record.guru || '-'}`
    },
    headers,
    rows
  );
}

// Export 2: Rekap Bulanan Per Kelas (Akumulasi Hadir, Sakit, Izin, Alpa, Bolos per Siswa)
function exportPresensiBulanan(kelasTarget, bulanIso, allRecords, guruNamaLabel) {
  const matchedRecords = allRecords.filter((r) => {
    const sameKelas = String(r.kelas || '').trim().toUpperCase() === String(kelasTarget || '').trim().toUpperCase();
    const sameMonth = String(r.tanggal || '').startsWith(bulanIso);
    return sameKelas && sameMonth;
  });

  if (matchedRecords.length === 0) {
    alert(`Belum ada data presensi tersimpan untuk kelas ${kelasTarget} pada bulan ${bulanIso}.`);
    return;
  }

  // Kumpulkan daftar siswa master kelas + siswa yang tercatat di pertemuan bulan tersebut
  const siswaMap = new Map();
  ambilSiswaKelas(kelasTarget).forEach((sw) => {
    siswaMap.set(sw.nama.toLowerCase(), {
      id: sw.id,
      nama: sw.nama,
      jk: sw.jk,
      pertemuan: 0,
      H: 0,
      S: 0,
      I: 0,
      A: 0,
      B: 0
    });
  });

  matchedRecords.forEach((rec) => {
    const details = parseDetailSiswa(rec);
    details.forEach((d) => {
      const key = String(d.nama || '').trim().toLowerCase();
      if (!key) return;
      if (!siswaMap.has(key)) {
        siswaMap.set(key, {
          id: d.id || '-',
          nama: d.nama,
          jk: d.jk || '-',
          pertemuan: 0,
          H: 0,
          S: 0,
          I: 0,
          A: 0,
          B: 0
        });
      }
      const stat = siswaMap.get(key);
      const st = String(d.status || 'H').toUpperCase();
      stat.pertemuan += 1;
      if (stat[st] !== undefined) stat[st] += 1;
      else stat.H += 1;
    });
  });

  const rekapList = Array.from(siswaMap.values());
  const headers = [
    'No',
    'ID Siswa',
    'Nama Siswa',
    'L/P',
    'Total Pertemuan',
    'Hadir (H)',
    'Sakit (S)',
    'Izin (I)',
    'Alpa (A)',
    'Bolos (B)',
    'Persentase Hadir'
  ];

  const rows = rekapList.map((item, idx) => {
    const pct = item.pertemuan > 0 ? `${Math.round((item.H / item.pertemuan) * 100)}%` : '0%';
    return [
      idx + 1,
      item.id,
      item.nama,
      item.jk,
      item.pertemuan,
      item.H,
      item.S,
      item.I,
      item.A,
      item.B,
      pct
    ];
  });

  const safeKelas = String(kelasTarget || 'Kelas').replace(/\s+/g, '_');
  downloadExcelTable(
    `Rekap_Presensi_Bulanan_${safeKelas}_${bulanIso}.xls`,
    {
      judul: `REKAPITULASI PRESENSI BULANAN SISWA — KELAS ${kelasTarget}`,
      subjudul: `Periode Bulan: ${bulanIso} | Total Pertemuan Tercatat: ${matchedRecords.length}x | Dicetak oleh: ${guruNamaLabel}`
    },
    headers,
    rows
  );
}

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
  let expandedRecordId = null;

  function renderView() {
    const currentState = getState();
    const allPresensi = Array.isArray(currentState.presensiSiswa) ? currentState.presensiSiswa : [];
    const activeSession = availableSessions[selectedIdx] || null;
    const kelasNama = activeSession ? activeSession.kelas : '';
    const daftarSiswa = kelasNama ? ambilSiswaKelas(kelasNama) : [];
    const todayIso = new Date().toISOString().slice(0, 10);
    const defaultMonthIso = todayIso.slice(0, 7);

    // Pilihan kelas untuk export bulanan (menggabungkan kelas dari jadwal guru & riwayat tersimpan)
    const kelasOptionsSet = new Set([
      ...availableSessions.map((x) => x.kelas),
      ...allPresensi.map((x) => x.kelas).filter(Boolean),
      ...daftarKelas
    ]);
    const kelasOptions = Array.from(kelasOptionsSet);

    const statusMap = {};
    daftarSiswa.forEach((_, idx) => { statusMap[idx] = 'H'; });

    container.innerHTML = `
      <div class="module-grid-2">
        <!-- KOLOM KIRI: FORM INPUT PRESENSI -->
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
                    Data siswa kelas <strong>${kelasNama}</strong> belum terbaca dari Google Sheets. Pastikan tab <code>data_siswa</code> sudah terisi.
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

        <!-- KOLOM KANAN: EXPORT BULANAN & REKAP TERSIMPAN PER NAMA SISWA -->
        <div class="sub-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <h3 style="font-size:1rem;">📊 Rekap Presensi Kelas Tersimpan (${allPresensi.length})</h3>
          </div>

          <!-- PANEL EXPORT REKAP BULANAN -->
          <div class="sub-card" style="padding:10px;margin-bottom:12px;background:rgba(16,185,129,0.08);border-color:rgba(16,185,129,0.35);">
            <strong style="font-size:0.86rem;color:#34d399;">📥 Export Rekap Kehadiran Siswa Per Bulan (Excel)</strong>
            <p class="text-muted" style="font-size:0.76rem;margin:4px 0 8px 0;">
              Otomatis menghitung akumulasi <strong>Hadir, Sakit, Izin, Alpa, Bolos</strong> setiap siswa dalam 1 bulan.
            </p>
            <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end;">
              <div class="form-group" style="margin:0;">
                <label style="font-size:0.74rem;">Pilih Kelas</label>
                <select id="export-bulan-kelas" style="padding:6px 8px;">
                  ${kelasOptions.map((k) => `<option value="${k}" ${k === kelasNama ? 'selected' : ''}>${k}</option>`).join('')}
                </select>
              </div>
              <div class="form-group" style="margin:0;">
                <label style="font-size:0.74rem;">Bulan</label>
                <input type="month" id="export-bulan-periode" value="${defaultMonthIso}" style="padding:5px 8px;" />
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="btn-export-bulanan" style="height:34px;">
                📊 Export Bulanan
              </button>
            </div>
          </div>

          <!-- TABEL REKAP PERTEMUAN & RINCIAN NAMA SISWA -->
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Tanggal &amp; Jam</th>
                  <th>Kelas &amp; Mapel</th>
                  <th>H / Total</th>
                  <th>Daftar Nama &amp; Status Siswa</th>
                  <th>Export</th>
                </tr>
              </thead>
              <tbody>
                ${allPresensi.length === 0
                  ? '<tr><td colspan="5" class="text-muted">Belum ada catatan presensi siswa tersimpan.</td></tr>'
                  : allPresensi.map((p, rIdx) => {
                      const pct = p.total ? Math.round((p.hadir / p.total) * 100) : 100;
                      const detailList = parseDetailSiswa(p);
                      const recKey = String(p.id ?? rIdx);
                      const isExpanded = expandedRecordId === recKey;

                      return `
                        <tr>
                          <td>
                            <strong>${p.tanggal}</strong>
                            <div class="text-muted" style="font-size:0.74rem;">${p.jam || '-'}</div>
                            <div class="text-muted" style="font-size:0.72rem;">${p.guru || '-'}</div>
                          </td>
                          <td>
                            <span class="tag-emerald">${p.kelas}</span>
                            <div style="font-size:0.78rem;margin-top:3px;">${p.mapel || '-'}</div>
                          </td>
                          <td><strong>${p.hadir}/${p.total}</strong><br/><small class="text-muted">(${pct}%)</small></td>
                          <td style="font-size:0.78rem;max-width:260px;">
                            <div style="margin-bottom:4px;">
                              <strong>Ketidakhadiran:</strong> ${p.detailAbsen || 'Hadir Semua'}
                            </div>
                            <button type="button" class="btn btn-outline btn-sm btn-toggle-detail-siswa" data-reckey="${recKey}" style="padding:2px 8px;font-size:0.72rem;">
                              ${isExpanded ? '▲ Tutup Daftar Nama' : `👁️ Lihat ${detailList.length} Nama Siswa`}
                            </button>
                          </td>
                          <td>
                            <button type="button" class="btn btn-outline btn-sm btn-export-tanggal" data-ridx="${rIdx}" title="Download Excel Pertanggal Mengajar" style="padding:4px 8px;font-size:0.74rem;white-space:nowrap;">
                              📥 Pertanggal
                            </button>
                          </td>
                        </tr>
                        ${isExpanded ? `
                          <tr>
                            <td colspan="5" style="background:rgba(15,23,42,0.55);padding:10px;">
                              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                                <strong style="font-size:0.8rem;color:#34d399;">Daftar Kehadiran Lengkap — ${p.kelas} (${p.tanggal})</strong>
                                <small class="text-muted">${detailList.length} Siswa</small>
                              </div>
                              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;max-height:220px;overflow-y:auto;">
                                ${detailList.map((sw, i) => {
                                  const st = String(sw.status || 'H').toUpperCase();
                                  const badgeColor = st === 'H' ? '#34d399' : st === 'S' ? '#fbbf24' : st === 'I' ? '#38bdf8' : '#fb7185';
                                  return `
                                    <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 8px;border-radius:6px;background:rgba(255,255,255,0.04);font-size:0.76rem;">
                                      <span>${i + 1}. <strong>${sw.nama}</strong></span>
                                      <span style="color:${badgeColor};font-weight:700;">${STATUS_LABEL[st] || st}</span>
                                    </div>
                                  `;
                                }).join('')}
                              </div>
                            </td>
                          </tr>
                        ` : ''}
                      `;
                    }).join('')}
              </tbody>
            </table>
          </div>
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

    // Event tombol Lihat/Tutup Daftar Nama Siswa di tabel riwayat
    container.querySelectorAll('.btn-toggle-detail-siswa').forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.reckey;
        expandedRecordId = expandedRecordId === key ? null : key;
        renderView();
      };
    });

    // Event tombol Export Pertanggal Mengajar
    container.querySelectorAll('.btn-export-tanggal').forEach((btn) => {
      btn.onclick = () => {
        const rec = allPresensi[Number(btn.dataset.ridx)];
        if (rec) exportPresensiPerTanggal(rec);
      };
    });

    // Event tombol Export Bulanan
    const btnExportBulanan = container.querySelector('#btn-export-bulanan');
    if (btnExportBulanan) {
      btnExportBulanan.onclick = () => {
        const kls = container.querySelector('#export-bulan-kelas')?.value || kelasNama;
        const bln = container.querySelector('#export-bulan-periode')?.value || defaultMonthIso;
        exportPresensiBulanan(kls, bln, allPresensi, guruObj ? guruObj.nama : activeAccount.name);
      };
    }

    // Simpan presensi + rincian nama setiap siswa ke Google Sheets
    const form = container.querySelector('#form-presensi-jadwal');
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const tanggal = String(fd.get('tanggal') || todayIso);
        let hadirCount = 0;
        const absenNotes = [];
        const detailSiswaArr = [];

        daftarSiswa.forEach((siswa, idx) => {
          const st = statusMap[idx] || 'H';
          detailSiswaArr.push({
            id: siswa.id,
            nama: siswa.nama,
            jk: siswa.jk,
            status: st
          });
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
            detailAbsen: absenNotes.length > 0 ? absenNotes.join(', ') : 'Hadir Semua',
            detailSiswaJson: JSON.stringify(detailSiswaArr),
            detailSiswa: detailSiswaArr
          });
        }, `Presensi kelas ${kelasNama} (${hadirCount}/${daftarSiswa.length} hadir) tersimpan`);
        renderView();
      };
    }
  }

  renderView();
}