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

function formatTanggalIndo(rawTgl) {
  const str = String(rawTgl || '').trim().slice(0, 10);
  const parts = str.split('-');
  if (parts.length !== 3) return str || '-';
  const bulanNama = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const idx = Number(parts[1]) - 1;
  if (idx >= 0 && idx < 12) {
    return `${Number(parts[2])} ${bulanNama[idx]} ${parts[0]}`;
  }
  return str;
}

function getStatusBadgeStyle(statusRaw) {
  const st = String(statusRaw || 'H').toUpperCase();
  if (st === 'H' || st === 'HADIR') {
    return { label: 'Hadir (H)', bg: '#dcfce7', color: '#166534' };
  }
  if (st === 'S' || st === 'SAKIT') {
    return { label: 'Sakit (S)', bg: '#fef3c7', color: '#92400e' };
  }
  if (st === 'I' || st === 'IZIN') {
    return { label: 'Izin (I)', bg: '#e0f2fe', color: '#075985' };
  }
  if (st === 'A' || st === 'ALPA') {
    return { label: 'Alpa (A)', bg: '#ffe4e6', color: '#9f1239' };
  }
  if (st === 'B' || st === 'BOLOS') {
    return { label: 'Bolos (B)', bg: '#f3e8ff', color: '#6b21a8' };
  }
  return { label: st, bg: '#f1f5f9', color: '#334155' };
}

function hitungStatistikDetail(details, fallbackTotal = 0, fallbackHadir = 0) {
  const stat = { H: 0, S: 0, I: 0, A: 0, B: 0 };
  if (Array.isArray(details) && details.length > 0) {
    details.forEach((d) => {
      const code = String(d.status || 'H').toUpperCase().charAt(0);
      if (stat[code] !== undefined) stat[code] += 1;
    });
  } else {
    stat.H = Number(fallbackHadir) || 0;
  }
  const total = Array.isArray(details) && details.length > 0 ? details.length : Number(fallbackTotal) || stat.H;
  const persen = total > 0 ? Math.round((stat.H / total) * 100) : 0;
  return { ...stat, total, persen };
}

// =========================================================================
// 1. DOWNLOAD LAPORAN PRESENSI PERTEMUAN KE MICROSOFT WORD (.DOC) PROFESIONAL
// =========================================================================
function downloadPresensiWord(record) {
  const details = Array.isArray(record.detailSiswa) ? record.detailSiswa : [];
  const tglIndo = formatTanggalIndo(record.tanggal);
  const stat = hitungStatistikDetail(details, record.total, record.hadir);

  const rowsHtml = details.length > 0
    ? details.map((d, idx) => {
        const badge = getStatusBadgeStyle(d.status);
        const rowBg = idx % 2 === 1 ? '#f8fafc' : '#ffffff';
        return `
          <tr style="background:${rowBg};">
            <td align="center" style="border:1px solid #475569;padding:5px 6px;">${idx + 1}</td>
            <td style="border:1px solid #475569;padding:5px 8px;">${escapeHtml(d.nama)}</td>
            <td align="center" style="border:1px solid #475569;padding:5px 6px;">${escapeHtml(d.jk || '-')}</td>
            <td align="center" style="border:1px solid #475569;padding:5px 8px;background:${badge.bg};color:${badge.color};font-weight:bold;">
              ${escapeHtml(badge.label)}
            </td>
          </tr>`;
      }).join('')
    : `<tr><td colspan="4" style="border:1px solid #475569;padding:8px;">${escapeHtml(record.detailAbsen || 'Semua siswa hadir')}</td></tr>`;

  const docHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40"
          lang="id-ID" dir="ltr">
    <head>
      <meta charset="UTF-8" />
      <style>
        @page { size: A4; margin: 1.6cm 1.8cm; }
        body {
          font-family: 'Times New Roman', Times, serif;
          font-size: 11pt;
          line-height: 1.4;
          color: #0f172a;
          direction: ltr;
          unicode-bidi: embed;
          mso-ansi-language: ID;
        }
        table, td, th, p, div, h2, h3, span {
          direction: ltr;
          unicode-bidi: embed;
          mso-ansi-language: ID;
        }
        .kop {
          text-align: center;
          border-bottom: 3px double #0f5132;
          padding-bottom: 8px;
          margin-bottom: 14px;
        }
        .kop .yayasan {
          font-size: 10pt;
          font-weight: bold;
          letter-spacing: 0.5px;
          color: #0f5132;
          margin: 0;
        }
        .kop h2 {
          margin: 2px 0;
          font-size: 14pt;
          text-transform: uppercase;
          color: #000000;
        }
        .kop .alamat {
          margin: 0;
          font-size: 9.5pt;
          color: #334155;
        }
        .judul-box {
          text-align: center;
          margin: 12px 0 14px 0;
        }
        .judul-box h3 {
          margin: 0;
          font-size: 12.5pt;
          text-decoration: underline;
          text-transform: uppercase;
        }
        .judul-box p {
          margin: 2px 0 0 0;
          font-size: 10pt;
          color: #475569;
        }
        table.meta {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 14px;
          background: #f8fafc;
        }
        table.meta td {
          padding: 5px 8px;
          border: 1px solid #cbd5e1;
          font-size: 10.5pt;
        }
        table.daftar {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 14px;
          font-size: 10.5pt;
        }
        table.daftar th {
          background-color: #0f5132;
          color: #ffffff;
          border: 1px solid #0f5132;
          padding: 7px 8px;
          text-align: center;
          font-weight: bold;
        }
        table.rekap-ringkas {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 18px;
          text-align: center;
        }
        table.rekap-ringkas th {
          background: #e2e8f0;
          border: 1px solid #64748b;
          padding: 5px;
          font-size: 9.5pt;
        }
        table.rekap-ringkas td {
          border: 1px solid #64748b;
          padding: 6px;
          font-size: 11pt;
          font-weight: bold;
        }
        table.ttd {
          width: 100%;
          margin-top: 22px;
          font-size: 10.5pt;
        }
        table.ttd td {
          width: 50%;
          text-align: center;
          vertical-align: top;
        }
      </style>
    </head>
    <body lang="id-ID" dir="ltr">
      <div class="kop">
        <p class="yayasan">YAYASAN PENDIDIKAN ISLAM AN-NUUR</p>
        <h2>SMK PLUS AN-NUUR KECAMATAN SUKARAME</h2>
        <p class="alamat">Kecamatan Sukarame, Kabupaten Tasikmalaya • Tahun Pelajaran 2026/2027</p>
      </div>

      <div class="judul-box">
        <h3>LAPORAN PRESENSI KEHADIRAN SISWA</h3>
        <p>Rekapitulasi Kehadiran Peserta Didik Per Pertemuan Pembelajaran</p>
      </div>

      <table class="meta">
        <tr>
          <td width="18%"><strong>Kelas</strong></td>
          <td width="32%">: ${escapeHtml(record.kelas || '-')}</td>
          <td width="20%"><strong>Hari / Tanggal</strong></td>
          <td width="30%">: ${escapeHtml(tglIndo)}</td>
        </tr>
        <tr>
          <td><strong>Mata Pelajaran</strong></td>
          <td>: ${escapeHtml(record.mapel || '-')}</td>
          <td><strong>Jam Pelajaran</strong></td>
          <td>: ${escapeHtml(record.jam || '-')}</td>
        </tr>
        <tr>
          <td><strong>Guru Pengampu</strong></td>
          <td colspan="3">: ${escapeHtml(record.guru || '-')}</td>
        </tr>
      </table>

      <table class="daftar">
        <thead>
          <tr>
            <th width="42">No</th>
            <th>Nama Lengkap Siswa</th>
            <th width="55">L / P</th>
            <th width="135">Status Kehadiran</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <table class="rekap-ringkas">
        <thead>
          <tr>
            <th>Total Siswa</th>
            <th style="background:#dcfce7;color:#166534;">Hadir (H)</th>
            <th style="background:#fef3c7;color:#92400e;">Sakit (S)</th>
            <th style="background:#e0f2fe;color:#075985;">Izin (I)</th>
            <th style="background:#ffe4e6;color:#9f1239;">Alpa (A)</th>
            <th style="background:#f3e8ff;color:#6b21a8;">Bolos (B)</th>
            <th>Persentase Hadir</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${stat.total}</td>
            <td style="color:#166534;">${stat.H}</td>
            <td style="color:#92400e;">${stat.S}</td>
            <td style="color:#075985;">${stat.I}</td>
            <td style="color:#9f1239;">${stat.A}</td>
            <td style="color:#6b21a8;">${stat.B}</td>
            <td>${stat.persen}%</td>
          </tr>
        </tbody>
      </table>

      <table class="ttd">
        <tr>
          <td>
            Mengetahui,<br/>
            Wakasek Bidang Kurikulum<br/><br/><br/><br/>
            <u><strong>A. Rahman Setia Nugraha, S.Pd</strong></u>
          </td>
          <td>
            Sukarame, ${escapeHtml(tglIndo)}<br/>
            Guru Mata Pelajaran<br/><br/><br/><br/>
            <u><strong>${escapeHtml(record.guru || '-')}</strong></u>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeKelas = String(record.kelas || 'Kelas').replace(/\s+/g, '_');
  const safeTgl = String(record.tanggal || 'Tanggal').replace(/[^0-9-]/g, '');
  a.href = url;
  a.download = `Laporan_Presensi_${safeKelas}_${safeTgl}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// =========================================================================
// 2. EXPORT EXCEL PRESENSI 1 PERTEMUAN (PERTANGGAL) YANG RAPI
// =========================================================================
function exportExcelPertanggal(record) {
  const details = Array.isArray(record.detailSiswa) ? record.detailSiswa : [];
  const tglIndo = formatTanggalIndo(record.tanggal);
  const stat = hitungStatistikDetail(details, record.total, record.hadir);

  const rowsHtml = details.length > 0
    ? details.map((d, idx) => {
        const badge = getStatusBadgeStyle(d.status);
        const bgRow = idx % 2 === 1 ? '#f8fafc' : '#ffffff';
        return `
          <tr style="background:${bgRow};">
            <td align="center" style="border:1px solid #64748b;padding:5px;">${idx + 1}</td>
            <td style="border:1px solid #64748b;padding:5px 8px;">${escapeHtml(d.nama)}</td>
            <td align="center" style="border:1px solid #64748b;padding:5px;">${escapeHtml(d.jk || '-')}</td>
            <td align="center" style="border:1px solid #64748b;padding:5px;background:${badge.bg};color:${badge.color};font-weight:bold;">
              ${escapeHtml(badge.label)}
            </td>
          </tr>`;
      }).join('')
    : `<tr><td colspan="4" style="border:1px solid #64748b;padding:6px;">${escapeHtml(record.detailAbsen || 'Semua siswa hadir')}</td></tr>`;

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8" />
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
        table { border-collapse: collapse; }
      </style>
    </head>
    <body>
      <table>
        <tr><td colspan="4" align="center" style="font-size:13pt;font-weight:bold;color:#0f5132;">SMK PLUS AN-NUUR KECAMATAN SUKARAME</td></tr>
        <tr><td colspan="4" align="center" style="font-size:11pt;font-weight:bold;border-bottom:2px solid #0f5132;padding-bottom:6px;">REKAP PRESENSI KEHADIRAN SISWA PER PERTEMUAN</td></tr>
        <tr><td colspan="4"></td></tr>
        <tr>
          <td><strong>Kelas</strong></td>
          <td>: ${escapeHtml(record.kelas)}</td>
          <td><strong>Tanggal</strong></td>
          <td>: ${escapeHtml(tglIndo)}</td>
        </tr>
        <tr>
          <td><strong>Mata Pelajaran</strong></td>
          <td>: ${escapeHtml(record.mapel)}</td>
          <td><strong>Jam Ke</strong></td>
          <td>: ${escapeHtml(record.jam || '-')}</td>
        </tr>
        <tr>
          <td><strong>Guru Pengampu</strong></td>
          <td colspan="3">: ${escapeHtml(record.guru)}</td>
        </tr>
        <tr><td colspan="4"></td></tr>
        <thead>
          <tr style="background:#0f5132;color:#ffffff;font-weight:bold;">
            <th width="45" style="border:1px solid #0f5132;padding:6px;">No</th>
            <th width="270" style="border:1px solid #0f5132;padding:6px;">Nama Siswa</th>
            <th width="55" style="border:1px solid #0f5132;padding:6px;">L/P</th>
            <th width="140" style="border:1px solid #0f5132;padding:6px;">Status Kehadiran</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr style="background:#e2e8f0;font-weight:bold;">
            <td colspan="4" style="border:1px solid #64748b;padding:6px;">
              Ringkasan: Total ${stat.total} Siswa | Hadir: ${stat.H} | Sakit: ${stat.S} | Izin: ${stat.I} | Alpa: ${stat.A} | Bolos: ${stat.B} (${stat.persen}% Hadir)
            </td>
          </tr>
        </tbody>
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

// =========================================================================
// 3. EXPORT EXCEL REKAP BULANAN AKUMULASI H / S / I / A / B PER KELAS
// =========================================================================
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
  const rowsHtml = rows.map((r, i) => {
    const tot = r.H + r.S + r.I + r.A + r.B;
    const persen = tot > 0 ? `${Math.round((r.H / tot) * 100)}%` : '0%';
    const bg = i % 2 === 1 ? '#f8fafc' : '#ffffff';
    return `
      <tr style="background:${bg};">
        <td align="center" style="border:1px solid #64748b;padding:5px;">${i + 1}</td>
        <td style="border:1px solid #64748b;padding:5px 8px;">${escapeHtml(r.nama)}</td>
        <td align="center" style="border:1px solid #64748b;padding:5px;">${escapeHtml(r.jk)}</td>
        <td align="center" style="border:1px solid #64748b;padding:5px;background:#dcfce7;color:#166534;font-weight:bold;">${r.H}</td>
        <td align="center" style="border:1px solid #64748b;padding:5px;">${r.S}</td>
        <td align="center" style="border:1px solid #64748b;padding:5px;">${r.I}</td>
        <td align="center" style="border:1px solid #64748b;padding:5px;">${r.A}</td>
        <td align="center" style="border:1px solid #64748b;padding:5px;">${r.B}</td>
        <td align="center" style="border:1px solid #64748b;padding:5px;"><strong>${tot}</strong></td>
        <td align="center" style="border:1px solid #64748b;padding:5px;"><strong>${persen}</strong></td>
      </tr>
    `;
  }).join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8" />
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
        table { border-collapse: collapse; }
      </style>
    </head>
    <body>
      <table>
        <tr><td colspan="10" align="center" style="font-size:13pt;font-weight:bold;color:#0f5132;">SMK PLUS AN-NUUR KECAMATAN SUKARAME</td></tr>
        <tr><td colspan="10" align="center" style="font-size:11pt;font-weight:bold;border-bottom:2px solid #0f5132;padding-bottom:6px;">REKAPITULASI KEHADIRAN BULANAN SISWA</td></tr>
        <tr><td colspan="10"></td></tr>
        <tr>
          <td colspan="10"><strong>Kelas:</strong> ${escapeHtml(targetKelas)} &nbsp;|&nbsp; <strong>Periode Bulan:</strong> ${escapeHtml(bulanYm || 'Semua')} &nbsp;|&nbsp; <strong>Total Pertemuan Tercatat:</strong> ${sesiBulanIni.length} Sesi</td>
        </tr>
        <tr><td colspan="10"></td></tr>
        <thead>
          <tr style="background:#0f5132;color:#ffffff;font-weight:bold;">
            <th width="40" style="border:1px solid #0f5132;padding:6px;">No</th>
            <th width="250" style="border:1px solid #0f5132;padding:6px;">Nama Siswa</th>
            <th width="45" style="border:1px solid #0f5132;padding:6px;">L/P</th>
            <th width="65" style="border:1px solid #0f5132;padding:6px;">Hadir (H)</th>
            <th width="65" style="border:1px solid #0f5132;padding:6px;">Sakit (S)</th>
            <th width="65" style="border:1px solid #0f5132;padding:6px;">Izin (I)</th>
            <th width="65" style="border:1px solid #0f5132;padding:6px;">Alpa (A)</th>
            <th width="65" style="border:1px solid #0f5132;padding:6px;">Bolos (B)</th>
            <th width="75" style="border:1px solid #0f5132;padding:6px;">Total Sesi</th>
            <th width="75" style="border:1px solid #0f5132;padding:6px;">% Hadir</th>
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
                <th>Unduh Laporan</th>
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
                      <div style="display:flex;flex-direction:column;gap:5px;">
                        <button type="button" class="btn btn-outline btn-sm btn-download-word-presensi" data-pidx="${idx}" style="white-space:nowrap;padding:4px 10px;font-size:0.75rem;">
                          📄 Laporan Word
                        </button>
                        <button type="button" class="btn btn-outline btn-sm btn-export-pertanggal" data-pidx="${idx}" style="white-space:nowrap;padding:4px 10px;font-size:0.75rem;">
                          📥 Excel Pertanggal
                        </button>
                      </div>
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

  const btnSemuaHadir = container.querySelector('#btn-tandai-semua-hadir');
  if (btnSemuaHadir) {
    btnSemuaHadir.onclick = () => {
      if (!bolehAbsen) return;
      initStatusSiswa(selectedOption.kelas);
      renderDaftarSiswaTable();
    };
  }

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

  // Event Unduh Laporan Word
  container.querySelectorAll('.btn-download-word-presensi').forEach((btn) => {
    btn.onclick = () => {
      const rec = daftarPresensi[Number(btn.dataset.pidx)];
      if (rec) downloadPresensiWord(rec);
    };
  });

  // Event Export Excel Pertanggal
  container.querySelectorAll('.btn-export-pertanggal').forEach((btn) => {
    btn.onclick = () => {
      const rec = daftarPresensi[Number(btn.dataset.pidx)];
      if (rec) exportExcelPertanggal(rec);
    };
  });

  // Event Export Excel Bulanan
  const btnExportBulanan = container.querySelector('#btn-export-bulanan');
  if (btnExportBulanan) {
    btnExportBulanan.onclick = () => {
      const kelasExport = container.querySelector('#export-bulan-kelas')?.value || selectedOption.kelas;
      const ymExport = container.querySelector('#export-bulan-ym')?.value || currentYm;
      exportExcelBulanan(kelasExport, ymExport);
    };
  }
}