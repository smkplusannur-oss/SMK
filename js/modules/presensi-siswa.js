import { getState, updateState, isAdmin } from '../store.js?v=20';
import * as JadwalData from '../jadwal-data.js?v=20';

export const meta = {
  id: 'presensi-siswa',
  title: 'Presensi Siswa',
  icon: '✅',
  category: 'akademik',
  getBadge: (s) => `${Array.isArray(s?.presensiSiswa) ? s.presensiSiswa.length : 0} Sesi`
};

// Ambil siswa aktif kelas dari tab data_siswa Google Sheets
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

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Export Excel Presensi 1 Pertemuan (Pertanggal)
function exportExcelPertanggal(record) {
  const details = Array.isArray(record.detailSiswa) ? record.detailSiswa : [];
  const rowsHtml = details.length > 0
    ? details.map((d, idx) => `
        <tr>
          <td align="center">${idx + 1}</td>
          <td>${escapeHtml(d.nama)}</td>
          <td align="center">${escapeHtml(d.jk || '-')}</td>
          <td align="center"><strong>${escapeHtml(d.status)}</strong></td>
        </tr>`).join('')
    : `<tr><td colspan="4">${escapeHtml(record.detailAbsen || 'Semua siswa hadir')}</td></tr>`;

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="UTF-8" /></head>
    <body>
      <h3>REKAP PRESENSI SISWA — SMK PLUS AN-NUUR KECAMATAN SUKARAME</h3>
      <p><strong>Tanggal:</strong> ${escapeHtml(record.tanggal)} | <strong>Kelas:</strong> ${escapeHtml(record.kelas)} | <strong>Mapel:</strong> ${escapeHtml(record.mapel)} | <strong>Jam:</strong> ${escapeHtml(record.jam || '-')} | <strong>Guru:</strong> ${escapeHtml(record.guru)}</p>
      <table border="1" cellspacing="0" cellpadding="5">
        <thead>
          <tr style="background:#0f5132;color:#ffffff;">
            <th>No</th>
            <th>Nama Siswa</th>
            <th>L/P</th>
            <th>Status Kehadiran</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeKelas = String(record.kelas || 'Kelas').replace(/\s+/g, '_');
  const safeTgl = String(record.tanggal || 'Tanggal').replace(/[^0-9-]/g, '');
  a.href = url;
  a.download = `Presensi_${safeKelas}_${safeTgl}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Export Excel Rekap Bulanan Akumulasi H / S / I / A / B per Kelas
function exportExcelBulanan(kelasKode, bulanYm) {
  const s = getState();
  const targetKelas = String(kelasKode || '').trim().toUpperCase();
  const siswaList = ambilSiswaKelas(targetKelas);
  const allPresensi = Array.isArray(s.presensiSiswa) ? s.presensiSiswa : [];

  const sesiBulanIni = allPresensi.filter((p) => {
    const k = String(p.kelas || '').trim().toUpperCase();
    const tgl = String(p.tanggal || '').slice(0, 7);
    return k === targetKelas && (!bulanYm || tgl === bulanYm);
  });

  const rekapMap = new Map();
  siswaList.forEach((sw) => {
    rekapMap.set(sw.nama.toLowerCase(), {
      nama: sw.nama,
      jk: sw.jk,
      H: 0,
      S: 0,
      I: 0,
      A: 0,
      B: 0
    });
  });

  sesiBulanIni.forEach((sesi) => {
    const det = Array.isArray(sesi.detailSiswa) ? sesi.detailSiswa : [];
    det.forEach((d) => {
      const key = String(d.nama || '').trim().toLowerCase();
      if (!rekapMap.has(key)) {
        rekapMap.set(key, { nama: d.nama, jk: d.jk || '-', H: 0, S: 0, I: 0, A: 0, B: 0 });
      }
      const row = rekapMap.get(key);
      const st = String(d.status || 'H').toUpperCase();
      if (st === 'HADIR' || st === 'H') row.H += 1;
      else if (st === 'SAKIT' || st === 'S') row.S += 1;
      else if (st === 'IZIN' || st === 'I') row.I += 1;
      else if (st === 'ALPA' || st === 'A') row.A += 1;
      else if (st === 'BOLOS' || st === 'B') row.B += 1;
    });
  });

  const rows = Array.from(rekapMap.values());
  const rowsHtml = rows.map((r, i) => `
    <tr>
      <td align="center">${i + 1}</td>
      <td>${escapeHtml(r.nama)}</td>
      <td align="center">${escapeHtml(r.jk)}</td>
      <td align="center">${r.H}</td>
      <td align="center">${r.S}</td>
      <td align="center">${r.I}</td>
      <td align="center">${r.A}</td>
      <td align="center">${r.B}</td>
      <td align="center"><strong>${r.H + r.S + r.I + r.A + r.B}</strong></td>
    </tr>
  `).join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="UTF-8" /></head>
    <body>
      <h3>REKAPITULASI KEHADIRAN BULANAN SISWA — SMK PLUS AN-NUUR</h3>
      <p><strong>Kelas:</strong> ${escapeHtml(targetKelas)} | <strong>Bulan:</strong> ${escapeHtml(bulanYm || 'Semua')} | <strong>Total Pertemuan Tercatat:</strong> ${sesiBulanIni.length}</p>
      <table border="1" cellspacing="0" cellpadding="5">
        <thead>
          <tr style="background:#0f5132;color:#ffffff;">
            <th>No</th>
            <th>Nama Siswa</th>
            <th>L/P</th>
            <th>Hadir (H)</th>
            <th>Sakit (S)</th>
            <th>Izin (I)</th>
            <th>Alpa (A)</th>
            <th>Bolos (B)</th>
            <th>Total Sesi</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Rekap_Bulanan_${targetKelas.replace(/\s+/g, '_')}_${bulanYm || 'Semua'}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function render(container) {
  const s = getState();
  const activeAccount = s.currentUser || s.user || { name: 'Guru', role: 'guru' };
  const roleLower = String(activeAccount.role || 'guru').toLowerCase();
  const isSupervisor = isAdmin() || roleLower === 'kepsek' || roleLower === 'wakasek';

  const normalizedAcc = {
    ...activeAccount,
    username: String(activeAccount.username || '').split('@')[0]
  };
  const guruObj = typeof JadwalData.findGuruByAccount === 'function'
    ? JadwalData.findGuruByAccount(normalizedAcc)
    : null;

  const now = new Date();
  const hariMap = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
  const hariIni = hariMap[now.getDay()] || 'SENIN';
  const jamStr = now.toTimeString().slice(0, 5);
  const todayIso = now.toISOString().slice(0, 10);
  const currentYm = todayIso.slice(0, 7);

  let jadwalInfo = {
    hariIni,
    jamSekarang: jamStr,
    sedangBerlangsung: [],
    semuaSesiHariIni: []
  };
  if (guruObj && typeof JadwalData.getJadwalGuruAktifSekarang === 'function') {
    jadwalInfo = JadwalData.getJadwalGuruAktifSekarang(guruObj, now);
  }

  const daftarKelasMaster = Array.isArray(JadwalData.DAFTAR_KELAS) && JadwalData.DAFTAR_KELAS.length > 0
    ? JadwalData.DAFTAR_KELAS
    : ['X OTO', 'X TKJ A', 'X TKJ B', 'X LPKC', 'X BD A', 'X BD B', 'XI TKJ B'];

  // Susun opsi kelas mengajar guru hari ini atau semua kelas jika Admin/Kepsek
  const sesiGuruOptions = [];
  const seenKeys = new Set();
  [...jadwalInfo.sedangBerlangsung, ...jadwalInfo.semuaSesiHariIni].forEach((sesi) => {
    const key = `${sesi.kelas}__${sesi.mapel}__${sesi.jamLabel || ''}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      sesiGuruOptions.push({
        key,
        kelas: sesi.kelas,
        mapel: sesi.mapel,
        jamLabel: sesi.jamLabel || sesi.waktuLabel || '-',
        sedangAktif: jadwalInfo.sedangBerlangsung.some((a) => a.kelas === sesi.kelas && a.mapel === sesi.mapel)
      });
    }
  });

  const adaJadwalAktif = jadwalInfo.sedangBerlangsung.length > 0;
  const adaJadwalHariIni = sesiGuruOptions.length > 0;
  const bolehAbsen = adaJadwalHariIni || isSupervisor;

  let selectedOption = sesiGuruOptions[0] || {
    key: `${daftarKelasMaster[0]}__Umum`,
    kelas: daftarKelasMaster[0],
    mapel: 'Pembelajaran Kelas',
    jamLabel: 'Jam 1-2',
    sedangAktif: false
  };

  let statusSiswaMap = {};
  const daftarPresensi = Array.isArray(s.presensiSiswa) ? s.presensiSiswa : [];

  function initStatusSiswa(kelasKode) {
    const siswaList = ambilSiswaKelas(kelasKode);
    statusSiswaMap = {};
    siswaList.forEach((sw) => {
      statusSiswaMap[sw.id] = 'H';
    });
  }

  initStatusSiswa(selectedOption.kelas);

  // SUSUNAN VERTIKAL ATAS–BAWAH AGAR LEGA & MUDAH MENGABSEN
  container.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:20px;">

      <!-- 1. BAGIAN ATAS: PRESENSI SISWA BERBASIS JADWAL MENGAJAR (LEBAR PENUH) -->
      <div class="sub-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <div>
            <h3 style="font-size:1.08rem;margin-bottom:4px;">📋 Presensi Siswa Berbasis Jadwal Mengajar</h3>
            <p class="text-muted" style="font-size:0.84rem;">
              <strong>${guruObj ? guruObj.nama : activeAccount.name}</strong> • Hari <strong>${hariIni}</strong> (${jamStr} WIB)
            </p>
          </div>
          <div>
            ${adaJadwalAktif
              ? '<span class="tag-emerald">🟢 JAM MENGAJAR AKTIF SEKARANG</span>'
              : adaJadwalHariIni
                ? '<span class="tag-amber">🕒 JADWAL HARI INI TERSEDIA</span>'
                : isSupervisor
                  ? '<span class="tag-emerald">🔓 MODE SUPERVISOR / ADMIN</span>'
                  : '<span class="tag-amber">🔒 TIDAK ADA JADWAL MENGAJAR HARI INI</span>'}
          </div>
        </div>

        ${!bolehAbsen ? `
          <div class="sub-card" style="margin-bottom:14px;border-color:rgba(251,191,36,0.45);background:rgba(245,158,11,0.10);">
            <strong style="color:var(--accent-secondary);font-size:0.86rem;">⛔ Tidak Ada Jadwal Mengajar Hari ${hariIni}</strong>
            <p class="text-muted" style="font-size:0.82rem;margin-top:4px;">
              Anda tidak memiliki jadwal mengajar pada hari ${hariIni}. Silakan cek modul <strong>Jadwal</strong> atau hubungi Wakasek Kurikulum.
            </p>
          </div>
        ` : ''}

        <div style="display:grid;grid-template-columns:2fr 1fr 1.4fr;gap:12px;margin-bottom:14px;">
          <div class="form-group" style="margin-bottom:0;">
            <label>Pilih Kelas Sesuai Jadwal Mengajar Anda</label>
            <select id="presensi-select-sesi" ${!bolehAbsen ? 'disabled' : ''}>
              ${sesiGuruOptions.length > 0
                ? sesiGuruOptions.map((opt) => `
                    <option value="${escapeHtml(opt.key)}" ${opt.key === selectedOption.key ? 'selected' : ''}>
                      ${opt.kelas} — ${opt.mapel} (${opt.jamLabel})${opt.sedangAktif ? ' [AKTIF]' : ''}
                    </option>`).join('')
                : daftarKelasMaster.map((k) => `
                    <option value="${k}__Umum" ${k === selectedOption.kelas ? 'selected' : ''}>
                      ${k} (${ambilSiswaKelas(k).length} Siswa)
                    </option>`).join('')}
            </select>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label>Tanggal</label>
            <input type="date" id="presensi-input-tanggal" value="${todayIso}" ${!bolehAbsen ? 'disabled' : ''} />
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label>Mata Pelajaran &amp; Jam</label>
            <input type="text" id="presensi-input-mapel-jam" value="${escapeHtml(selectedOption.mapel)} (${escapeHtml(selectedOption.jamLabel)})" readonly />
          </div>
        </div>

        <!-- TABEL DAFTAR SISWA LEBAR PENUH (MUDAH KLIK H / S / I / A / B) -->
        <div class="sub-card" style="padding:14px;background:rgba(15,23,42,0.45);">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <strong id="presensi-judul-kelas" style="font-size:0.96rem;">
              Daftar Siswa Kelas ${selectedOption.kelas} (${ambilSiswaKelas(selectedOption.kelas).length} Siswa)
            </strong>
            <button type="button" class="btn btn-outline btn-sm" id="btn-tandai-semua-hadir" ${!bolehAbsen ? 'disabled' : ''}>
              ✓ Tandai Semua Hadir
            </button>
          </div>

          <div style="overflow-x:auto;max-height:460px;overflow-y:auto;">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width:50px;">No</th>
                  <th>Nama Siswa</th>
                  <th style="width:60px;text-align:center;">L/P</th>
                  <th style="min-width:300px;text-align:center;">Status Kehadiran (Klik Pilihan)</th>
                </tr>
              </thead>
              <tbody id="presensi-tbody-siswa"></tbody>
            </table>
          </div>

          <!-- RINGKASAN HITUNGAN REALTIME -->
          <div style="display:grid;grid-template-columns:repeat(5, 1fr);gap:10px;margin-top:14px;text-align:center;">
            <div class="sub-card" style="padding:10px 6px;">
              <div id="count-H" style="font-size:1.25rem;font-weight:700;color:#34d399;">0</div>
              <small class="text-muted">Hadir</small>
            </div>
            <div class="sub-card" style="padding:10px 6px;">
              <div id="count-S" style="font-size:1.25rem;font-weight:700;color:#fbbf24;">0</div>
              <small class="text-muted">Sakit</small>
            </div>
            <div class="sub-card" style="padding:10px 6px;">
              <div id="count-I" style="font-size:1.25rem;font-weight:700;color:#38bdf8;">0</div>
              <small class="text-muted">Izin</small>
            </div>
            <div class="sub-card" style="padding:10px 6px;">
              <div id="count-A" style="font-size:1.25rem;font-weight:700;color:#fb7185;">0</div>
              <small class="text-muted">Alpa</small>
            </div>
            <div class="sub-card" style="padding:10px 6px;">
              <div id="count-B" style="font-size:1.25rem;font-weight:700;color:#c084fc;">0</div>
              <small class="text-muted">Bolos</small>
            </div>
          </div>

          <button type="button" id="btn-simpan-presensi" class="btn btn-primary w-full" style="margin-top:14px;padding:12px;font-size:0.95rem;" ${!bolehAbsen ? 'disabled' : ''}>
            Simpan Presensi Kelas ${selectedOption.kelas} ke Sheets
          </button>
        </div>
      </div>

      <!-- 2. BAGIAN BAWAH: REKAP PRESENSI KELAS TERSIMPAN (LEBAR PENUH) -->
      <div class="sub-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <h3 style="font-size:1.05rem;">📊 Rekap Presensi Kelas Tersimpan (${daftarPresensi.length})</h3>
        </div>

        <!-- PANEL EXPORT BULANAN -->
        <div class="sub-card" style="margin-bottom:14px;padding:12px 14px;background:rgba(16,185,129,0.06);border-color:rgba(52,211,153,0.3);">
          <strong style="color:#34d399;font-size:0.88rem;">📥 Export Rekap Kehadiran Siswa Per Bulan (Excel)</strong>
          <p class="text-muted" style="font-size:0.78rem;margin:3px 0 10px 0;">
            Otomatis menghitung akumulasi <strong>Hadir, Sakit, Izin, Alpa, Bolos</strong> setiap siswa dalam 1 bulan.
          </p>
          <div style="display:grid;grid-template-columns:1.5fr 1.5fr auto;gap:10px;align-items:end;">
            <div class="form-group" style="margin-bottom:0;">
              <label>Pilih Kelas</label>
              <select id="export-bulan-kelas">
                ${daftarKelasMaster.map((k) => `<option value="${k}" ${k === selectedOption.kelas ? 'selected' : ''}>${k}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label>Bulan</label>
              <input type="month" id="export-bulan-ym" value="${currentYm}" />
            </div>
            <button type="button" class="btn btn-primary" id="btn-export-bulanan" style="white-space:nowrap;">
              📊 Export Bulanan
            </button>
          </div>
        </div>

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
              ${daftarPresensi.length === 0
                ? '<tr><td colspan="5" class="text-muted">Belum ada catatan presensi siswa tersimpan.</td></tr>'
                : daftarPresensi.map((p, idx) => `
                  <tr>
                    <td style="white-space:nowrap;">
                      <strong>${escapeHtml(p.tanggal || '-')}</strong>
                      <div class="text-muted" style="font-size:0.75rem;">${escapeHtml(p.jam || '-')}</div>
                    </td>
                    <td>
                      <span class="tag-emerald">${escapeHtml(p.kelas || '-')}</span>
                      <div style="font-weight:600;margin-top:3px;">${escapeHtml(p.mapel || '-')}</div>
                      <small class="text-muted">${escapeHtml(p.guru || '-')}</small>
                    </td>
                    <td style="white-space:nowrap;">
                      <strong>${p.hadir ?? 0} / ${p.total ?? 0}</strong>
                    </td>
                    <td style="max-width:340px;">
                      <div style="font-size:0.8rem;line-height:1.45;">${escapeHtml(p.detailAbsen || 'Semua Siswa Hadir')}</div>
                    </td>
                    <td>
                      <button type="button" class="btn btn-outline btn-sm btn-export-pertanggal" data-pidx="${idx}" style="white-space:nowrap;padding:4px 10px;font-size:0.75rem;">
                        📥 Pertanggal
                      </button>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;

  const tbodySiswa = container.querySelector('#presensi-tbody-siswa');
  const judulKelasEl = container.querySelector('#presensi-judul-kelas');
  const btnSimpan = container.querySelector('#btn-simpan-presensi');
  const mapelJamInput = container.querySelector('#presensi-input-mapel-jam');

  function updateCounters() {
    const counts = { H: 0, S: 0, I: 0, A: 0, B: 0 };
    Object.values(statusSiswaMap).forEach((st) => {
      if (counts[st] !== undefined) counts[st] += 1;
    });
    ['H', 'S', 'I', 'A', 'B'].forEach((code) => {
      const el = container.querySelector(`#count-${code}`);
      if (el) el.textContent = String(counts[code]);
    });
  }

  function renderDaftarSiswaTable() {
    const siswaList = ambilSiswaKelas(selectedOption.kelas);
    if (judulKelasEl) {
      judulKelasEl.textContent = `Daftar Siswa Kelas ${selectedOption.kelas} (${siswaList.length} Siswa)`;
    }
    if (btnSimpan) {
      btnSimpan.textContent = `Simpan Presensi Kelas ${selectedOption.kelas} ke Sheets`;
    }
    if (!tbodySiswa) return;

    if (siswaList.length === 0) {
      tbodySiswa.innerHTML = `<tr><td colspan="4" class="text-muted">Belum ada data siswa terdaftar di kelas ${selectedOption.kelas}.</td></tr>`;
      updateCounters();
      return;
    }

    const pilihan = [
      { code: 'H', label: 'Hadir', color: '#10b981' },
      { code: 'S', label: 'Sakit', color: '#f59e0b' },
      { code: 'I', label: 'Izin', color: '#0ea5e9' },
      { code: 'A', label: 'Alpa', color: '#f43f5e' },
      { code: 'B', label: 'Bolos', color: '#a855f7' }
    ];

    tbodySiswa.innerHTML = siswaList.map((sw, idx) => {
      const currentSt = statusSiswaMap[sw.id] || 'H';
      return `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${escapeHtml(sw.nama)}</strong></td>
          <td style="text-align:center;">${escapeHtml(sw.jk)}</td>
          <td>
            <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;">
              ${pilihan.map((opt) => {
                const isSelected = currentSt === opt.code;
                return `
                  <button
                    type="button"
                    class="btn-status-siswa"
                    data-sid="${escapeHtml(sw.id)}"
                    data-code="${opt.code}"
                    ${!bolehAbsen ? 'disabled' : ''}
                    style="
                      padding:5px 11px;
                      border-radius:8px;
                      font-size:0.78rem;
                      font-weight:700;
                      cursor:pointer;
                      border:1px solid ${isSelected ? opt.color : 'rgba(148,163,184,0.35)'};
                      background:${isSelected ? opt.color : 'rgba(15,23,42,0.6)'};
                      color:${isSelected ? '#ffffff' : '#cbd5e1'};
                      transition:all 0.15s ease;
                    "
                  >
                    ${opt.code} • ${opt.label}
                  </button>
                `;
              }).join('')}
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbodySiswa.querySelectorAll('.btn-status-siswa').forEach((btn) => {
      btn.onclick = () => {
        if (!bolehAbsen) return;
        const sid = btn.dataset.sid;
        const code = btn.dataset.code;
        statusSiswaMap[sid] = code;
        renderDaftarSiswaTable();
      };
    });

    updateCounters();
  }

  renderDaftarSiswaTable();

  // Event ganti kelas/sesi
  const selectSesi = container.querySelector('#presensi-select-sesi');
  if (selectSesi) {
    selectSesi.onchange = () => {
      const val = selectSesi.value;
      const found = sesiGuruOptions.find((o) => o.key === val);
      if (found) {
        selectedOption = found;
      } else {
        const kelasName = val.split('__')[0];
        selectedOption = {
          key: val,
          kelas: kelasName,
          mapel: 'Pembelajaran Kelas',
          jamLabel: 'Jam 1-2',
          sedangAktif: false
        };
      }
      if (mapelJamInput) {
        mapelJamInput.value = `${selectedOption.mapel} (${selectedOption.jamLabel})`;
      }
      const exportKelasSel = container.querySelector('#export-bulan-kelas');
      if (exportKelasSel) exportKelasSel.value = selectedOption.kelas;
      initStatusSiswa(selectedOption.kelas);
      renderDaftarSiswaTable();
    };
  }

  // Event Tandai Semua Hadir
  const btnSemuaHadir = container.querySelector('#btn-tandai-semua-hadir');
  if (btnSemuaHadir) {
    btnSemuaHadir.onclick = () => {
      if (!bolehAbsen) return;
      initStatusSiswa(selectedOption.kelas);
      renderDaftarSiswaTable();
    };
  }

  // Event Simpan Presensi ke Google Sheets
  if (btnSimpan) {
    btnSimpan.onclick = () => {
      if (!bolehAbsen) return;
      const siswaList = ambilSiswaKelas(selectedOption.kelas);
      if (siswaList.length === 0) {
        alert(`Tidak ada data siswa di kelas ${selectedOption.kelas}.`);
        return;
      }

      const tglVal = container.querySelector('#presensi-input-tanggal')?.value || todayIso;
      const detailSiswa = siswaList.map((sw) => ({
        id: sw.id,
        nama: sw.nama,
        jk: sw.jk,
        status: statusSiswaMap[sw.id] || 'H'
      }));

      const hadirCount = detailSiswa.filter((d) => d.status === 'H').length;
      const tidakHadirList = detailSiswa.filter((d) => d.status !== 'H');
      const detailAbsen = tidakHadirList.length === 0
        ? `Semua Siswa Hadir (${hadirCount}/${siswaList.length})`
        : tidakHadirList.map((d) => `${d.nama} (${d.status})`).join(', ');

      updateState((st) => {
        if (!Array.isArray(st.presensiSiswa)) st.presensiSiswa = [];
        st.presensiSiswa.unshift({
          id: Date.now(),
          tanggal: tglVal,
          kelas: selectedOption.kelas,
          mapel: selectedOption.mapel,
          jam: selectedOption.jamLabel,
          guru: guruObj ? guruObj.nama : activeAccount.name,
          total: siswaList.length,
          hadir: hadirCount,
          detailAbsen,
          detailSiswa
        });
      }, `Presensi ${selectedOption.kelas} (${hadirCount}/${siswaList.length} hadir) tersimpan ke Google Sheets`);

      render(container);
    };
  }

  // Event Export Pertanggal
  container.querySelectorAll('.btn-export-pertanggal').forEach((btn) => {
    btn.onclick = () => {
      const rec = daftarPresensi[Number(btn.dataset.pidx)];
      if (rec) exportExcelPertanggal(rec);
    };
  });

  // Event Export Bulanan
  const btnExportBulanan = container.querySelector('#btn-export-bulanan');
  if (btnExportBulanan) {
    btnExportBulanan.onclick = () => {
      const kelasExport = container.querySelector('#export-bulan-kelas')?.value || selectedOption.kelas;
      const ymExport = container.querySelector('#export-bulan-ym')?.value || currentYm;
      exportExcelBulanan(kelasExport, ymExport);
    };
  }
}