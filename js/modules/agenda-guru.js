import { getState, updateState, isAdmin } from '../store.js?v=20';
import * as JadwalData from '../jadwal-data.js?v=20';

export const meta = {
  id: 'agenda-guru',
  title: 'Agenda Guru',
  icon: '📝',
  category: 'akademik',
  getBadge: (s) => `${Array.isArray(s?.agendaGuru) ? s.agendaGuru.length : 0} Jurnal`
};

// Titik koordinat default SMK Plus An-Nuur Kec. Sukarame, Kab. Tasikmalaya & batas radius kelas maksimal 300 meter
const DEFAULT_SCHOOL_GPS = {
  lat: -7.3519,
  lng: 108.1336,
  radiusMeter: 300
};
const SCHOOL_GPS_STORAGE_KEY = 'smk_annuur_school_gps_v1';

function getSchoolGpsConfig() {
  try {
    const raw = localStorage.getItem(SCHOOL_GPS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
        const savedRadius = Number(parsed.radiusMeter) || 300;
        return {
          lat: parsed.lat,
          lng: parsed.lng,
          radiusMeter: Math.min(savedRadius, 300)
        };
      }
    }
  } catch (e) {
    console.warn('Gagal membaca konfigurasi GPS sekolah:', e);
  }
  return { ...DEFAULT_SCHOOL_GPS };
}

function saveSchoolGpsConfig(lat, lng, radiusMeter = 300) {
  const cappedRadius = Math.min(Number(radiusMeter) || 300, 300);
  localStorage.setItem(
    SCHOOL_GPS_STORAGE_KEY,
    JSON.stringify({ lat: Number(lat), lng: Number(lng), radiusMeter: cappedRadius })
  );
}

// Hitung jarak dua titik koordinat GPS dalam meter (Rumus Haversine)
function hitungJarakMeter(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// Cek apakah akun yang login adalah Admin, Kepala Sekolah, atau Wakasek Kurikulum
function canViewAllAgenda(account) {
  if (isAdmin()) return true;
  const role = String(account?.role || '').trim().toLowerCase();
  const jabatan = String(account?.jabatan || '').trim().toLowerCase();
  const nama = String(account?.name || account?.nama || '').trim().toLowerCase();
  const username = String(account?.username || '').trim().toLowerCase().split('@')[0];

  if (role === 'admin' || role === 'kepsek') return true;
  if (jabatan.includes('kepala sekolah') && !jabatan.includes('wakil') && !jabatan.includes('wakasek')) {
    return true;
  }

  if (
    role === 'wakasek_kurikulum' ||
    jabatan.includes('wakasek kurikulum') ||
    jabatan.includes('wakil kepala bidang kurikulum') ||
    jabatan.includes('kurikulum') ||
    nama.includes('a. rahman setia nugraha') ||
    username === 'arahman' ||
    username === 'wakasek_kurikulum'
  ) {
    return true;
  }

  return false;
}

// Cek apakah catatan agenda milik guru yang sedang login
function isOwnAgendaRecord(record, account, guruObj) {
  if (!record || !account) return false;

  const accUser = String(account.username || '').trim().toLowerCase().split('@')[0];
  const recUser = String(record.guruUsername || '').trim().toLowerCase().split('@')[0];
  if (accUser && recUser && accUser === recUser) return true;

  const accName = String(account.name || account.nama || '').trim().toLowerCase();
  const guruMasterName = String(guruObj?.nama || '').trim().toLowerCase();
  const recGuru = String(record.guru || '').trim().toLowerCase();

  if (accName && recGuru && accName === recGuru) return true;
  if (guruMasterName && recGuru && guruMasterName === recGuru) return true;

  return false;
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

// Mengecek apakah saat ini masih dalam jam pengajaran aktif guru & belum tutup sekolah
function cekStatusJamMengajar(guruObj, canManageAll, now = new Date()) {
  const hariMap = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
  const hariIni = hariMap[now.getDay()] || 'SENIN';
  const jamStr = now.toTimeString().slice(0, 5);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const batasTutupMap = {
    MINGGU: 0,
    SENIN: 13 * 60 + 40,
    SELASA: 13 * 60 + 40,
    RABU: 13 * 60 + 5,
    KAMIS: 13 * 60 + 5,
    JUMAT: 11 * 60 + 15,
    SABTU: 13 * 60 + 5
  };
  const batasTutupMenit = batasTutupMap[hariIni] ?? 14 * 60 + 35;
  const sudahTutupSekolah = hariIni === 'MINGGU' || nowMinutes > batasTutupMenit;

  if (!guruObj) {
    return {
      hariIni,
      jamStr,
      bolehInput: canManageAll && !sudahTutupSekolah,
      alasanTutup: sudahTutupSekolah
        ? `Jam pengajaran hari ${hariIni} sudah tutup (pukul ${jamStr} WIB). Form input agenda dikunci.`
        : 'Akun tidak terhubung ke jadwal mengajar guru.',
      sedangBerlangsung: [],
      semuaSesiHariIni: []
    };
  }

  let jadwalInfo = null;
  if (typeof JadwalData.getJadwalGuruAktifSekarang === 'function') {
    jadwalInfo = JadwalData.getJadwalGuruAktifSekarang(guruObj, now);
  } else {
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
    jadwalInfo = {
      hariIni,
      jamSekarang: jamStr,
      sedangBerlangsung: [],
      semuaSesiHariIni: Array.from(grouped.values())
    };
  }

  const adaJadwalSekarang = jadwalInfo.sedangBerlangsung.length > 0;
  const adaJadwalHariIni = jadwalInfo.semuaSesiHariIni.length > 0;

  let bolehInput = false;
  let alasanTutup = '';

  if (sudahTutupSekolah) {
    bolehInput = false;
    alasanTutup = `Waktu KBM hari ${hariIni} sudah tutup (${jamStr} WIB). Pengisian agenda mengajar ditutup otomatis.`;
  } else if (!adaJadwalHariIni) {
    bolehInput = false;
    alasanTutup = `Anda tidak memiliki jadwal mengajar pada hari ${hariIni}. Input agenda mengajar tidak tersedia.`;
  } else if (!adaJadwalSekarang) {
    bolehInput = false;
    const daftarJam = jadwalInfo.semuaSesiHariIni
      .map((s) => `${s.kelas} (${s.waktuLabel || s.jamLabel})`)
      .join(', ');
    alasanTutup = `Saat ini (${jamStr} WIB) bukan jam mengajar Anda. Jadwal Anda hari ini: ${daftarJam}.`;
  } else {
    bolehInput = true;
  }

  return {
    hariIni,
    jamStr,
    bolehInput,
    alasanTutup,
    sedangBerlangsung: jadwalInfo.sedangBerlangsung,
    semuaSesiHariIni: jadwalInfo.semuaSesiHariIni
  };
}

// Ekstrak teks dari file Word (.docx / .doc / .txt) langsung di browser
async function bacaTeksDariFileWord(file) {
  const fileName = String(file.name || '').toLowerCase();
  if (fileName.endsWith('.txt')) {
    return await file.text();
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (bytes[0] === 0x50 && bytes[1] === 0x4b && typeof DecompressionStream !== 'undefined') {
    const xmlText = await ekstrakDocumentXmlDariDocx(bytes);
    if (xmlText) {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
      const paragraphs = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));
      const lines = paragraphs
        .map((p) => {
          const texts = Array.from(p.getElementsByTagNameNS('*', 't')).map((t) => t.textContent || '');
          return texts.join('');
        })
        .filter((line) => line.trim().length > 0);
      if (lines.length > 0) return lines.join('\n');
    }
  }

  const rawDecoder = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  if (rawDecoder.includes('<html') || rawDecoder.includes('<w:t')) {
    const tmp = document.createElement('div');
    tmp.innerHTML = rawDecoder;
    const clean = (tmp.textContent || tmp.innerText || '').replace(/\s+\n/g, '\n').trim();
    if (clean.length > 5) return clean;
  }

  const readable = rawDecoder
    .replace(/[^\x20-\x7E\r\n\t\u00A0-\u024F]/g, ' ')
    .replace(/[ ]{3,}/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 4 && /[a-zA-Z]{3,}/.test(l));

  return readable.join('\n');
}

async function ekstrakDocumentXmlDariDocx(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;

  while (offset + 30 < bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;

    const compression = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);

    const nameBytes = bytes.slice(offset + 30, offset + 30 + nameLen);
    const entryName = new TextDecoder().decode(nameBytes);
    const dataStart = offset + 30 + nameLen + extraLen;
    const dataEnd = dataStart + compSize;

    if (entryName === 'word/document.xml' && dataEnd <= bytes.length) {
      const compressedData = bytes.slice(dataStart, dataEnd);
      if (compression === 0) {
        return new TextDecoder('utf-8').decode(compressedData);
      }
      if (compression === 8) {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(compressedData);
        writer.close();
        const decompressedBuf = await new Response(ds.readable).arrayBuffer();
        return new TextDecoder('utf-8').decode(decompressedBuf);
      }
    }

    if (compSize === 0) break;
    offset = dataEnd;
  }
  return null;
}

// Konversi & Unduh Materi Agenda Mengajar menjadi File Microsoft Word (.doc)
function unduhMateriSebagaiWord(agendaItem) {
  const esc = (val) =>
    String(val ?? '-')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const materiFormatted = esc(agendaItem.materi || '').replace(/\n/g, '<br/>');
  const gpsInfoText = agendaItem.gpsKoordinat
    ? `${agendaItem.gpsKoordinat} (Jarak ${agendaItem.gpsJarak ?? 0} m dari sekolah • Lock ${agendaItem.gpsWaktu || '-'})`
    : 'Terverifikasi GPS Kelas';

  const docHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40"
          lang="id-ID" dir="ltr">
    <head>
      <meta charset="UTF-8" />
      <style>
        body { font-family: 'Times New Roman', Times, serif; font-size: 12pt; line-height: 1.5; color: #111; direction: ltr; mso-ansi-language: ID; }
        .kop { text-align: center; border-bottom: 3px double #000; padding-bottom: 8px; margin-bottom: 16px; }
        .kop h2 { margin: 0; font-size: 14pt; text-transform: uppercase; }
        .kop p { margin: 2px 0 0 0; font-size: 10pt; }
        .judul { text-align: center; font-weight: bold; font-size: 13pt; margin: 14px 0; text-decoration: underline; }
        table.meta { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        table.meta td { padding: 4px 6px; vertical-align: top; }
        .box-materi { border: 1px solid #333; padding: 12px 14px; min-height: 180px; background: #fafafa; }
        .ttd { width: 100%; margin-top: 32px; }
        .ttd td { width: 50%; text-align: center; vertical-align: top; }
      </style>
    </head>
    <body lang="id-ID" dir="ltr">
      <div class="kop">
        <h2>SMK PLUS AN-NUUR KECAMATAN SUKARAME</h2>
        <p>Jurnal &amp; Materi Pembelajaran Guru — Tahun Pelajaran 2026/2027</p>
      </div>

      <div class="judul">DOKUMEN MATERI &amp; AGENDA MENGAJAR</div>

      <table class="meta">
        <tr><td width="180"><strong>Nama Guru</strong></td><td width="15">:</td><td>${esc(agendaItem.guru)}</td></tr>
        <tr><td><strong>Hari / Tanggal</strong></td><td>:</td><td>${esc(agendaItem.tanggal)}</td></tr>
        <tr><td><strong>Kelas</strong></td><td>:</td><td>${esc(agendaItem.kelas)}</td></tr>
        <tr><td><strong>Mata Pelajaran</strong></td><td>:</td><td>${esc(agendaItem.mapel)}</td></tr>
        <tr><td><strong>Catatan Siswa</strong></td><td>:</td><td>${esc(agendaItem.catatanSiswa || 'Semua Siswa Kondusif')}</td></tr>
        <tr><td><strong>Bukti Lock GPS Kelas</strong></td><td>:</td><td>${esc(gpsInfoText)}</td></tr>
      </table>

      <p><strong>Materi / Topik Pembelajaran:</strong></p>
      <div class="box-materi">${materiFormatted}</div>

      <table class="ttd">
        <tr>
          <td>Mengetahui,<br/>Wakasek Kurikulum<br/><br/><br/><br/><u>A. Rahman Setia Nugraha, S.Pd</u></td>
          <td>Sukarame, ${esc(agendaItem.tanggal)}<br/>Guru Mata Pelajaran<br/><br/><br/><br/><u>${esc(agendaItem.guru)}</u></td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeKelas = String(agendaItem.kelas || 'Kelas').replace(/\s+/g, '_');
  const safeTgl = String(agendaItem.tanggal || 'Tanggal').replace(/[^0-9-]/g, '');
  a.href = url;
  a.download = `Materi_Agenda_${safeKelas}_${safeTgl}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function render(container) {
  const s = getState();
  const activeAccount = s.currentUser || s.user || { name: 'Guru', role: 'guru' };
  const canViewAll = canViewAllAgenda(activeAccount);

  const normalizedAcc = {
    ...activeAccount,
    username: String(activeAccount.username || '').split('@')[0]
  };
  const guruObj = typeof JadwalData.findGuruByAccount === 'function'
    ? JadwalData.findGuruByAccount(normalizedAcc)
    : null;

  const statusJam = cekStatusJamMengajar(guruObj, canViewAll, new Date());
  const daftarKelas = Array.isArray(JadwalData.DAFTAR_KELAS) && JadwalData.DAFTAR_KELAS.length > 0
    ? JadwalData.DAFTAR_KELAS
    : ['X OTO', 'X TKJ A', 'X TKJ B', 'X LPKC', 'X BD A', 'X BD B'];

  const activeSession = statusJam.sedangBerlangsung[0] || statusJam.semuaSesiHariIni[0] || null;
  let selectedKelas = activeSession ? activeSession.kelas : daftarKelas[0];
  const defaultMapel = activeSession ? activeSession.mapel : '';

  const allAgenda = Array.isArray(s.agendaGuru) ? s.agendaGuru : [];
  const visibleAgenda = canViewAll
    ? allAgenda
    : allAgenda.filter((item) => isOwnAgendaRecord(item, activeAccount, guruObj));

  const formDisabledAttr = statusJam.bolehInput ? '' : 'disabled';

  // State lokal Lock GPS sesi ini
  let lockedGpsData = null;

  container.innerHTML = `
    <div class="module-grid-2">
      <!-- FORM INPUT AGENDA MENGAJAR -->
      <form id="form-agenda" class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Input Jurnal &amp; Agenda Mengajar</h3>
          ${statusJam.bolehInput
            ? '<span class="tag-emerald">🟢 Jam Mengajar Aktif</span>'
            : '<span class="tag-amber">🔒 Jam Pengajaran Tutup / Tidak Ada</span>'}
        </div>

        ${!statusJam.bolehInput ? `
          <div class="sub-card" style="margin-bottom:12px;border-color:rgba(251,191,36,0.45);background:rgba(245,158,11,0.10);">
            <strong style="color:var(--accent-secondary);font-size:0.84rem;">⛔ Input Agenda Mengajar Dikunci</strong>
            <p class="text-muted" style="font-size:0.8rem;margin-top:4px;line-height:1.45;">
              ${statusJam.alasanTutup}
            </p>
          </div>
        ` : ''}

        <div class="form-group">
          <label>Nama Guru</label>
          <input type="text" name="guru" value="${guruObj ? guruObj.nama : activeAccount.name}" readonly ${formDisabledAttr} required />
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="form-group">
            <label>Kelas</label>
            <select name="kelas" id="agenda-select-kelas" ${formDisabledAttr} required>
              ${daftarKelas.map((k) => {
                const jml = ambilSiswaKelas(k).length;
                return `<option value="${k}" ${k === selectedKelas ? 'selected' : ''}>${k} (${jml} Siswa)</option>`;
              }).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Tanggal</label>
            <input type="date" name="tanggal" value="${new Date().toISOString().slice(0, 10)}" ${formDisabledAttr} required />
          </div>
        </div>

        <div class="form-group">
          <label>Mata Pelajaran</label>
          <input type="text" name="mapel" value="${defaultMapel}" placeholder="Contoh: Konsentrasi Keahlian TKJ" ${formDisabledAttr} required />
        </div>

        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
            <label style="margin:0;">Materi / Topik Pembelajaran</label>
            <div>
              <input type="file" id="input-import-word" accept=".docx,.doc,.txt" style="display:none;" ${formDisabledAttr} />
              <button type="button" class="btn btn-outline btn-sm" id="btn-trigger-import-word" ${formDisabledAttr} style="padding:3px 10px;font-size:0.75rem;">
                📄 Import Word (.docx)
              </button>
            </div>
          </div>
          <textarea name="materi" id="agenda-textarea-materi" rows="4" placeholder="Ketik ringkasan materi yang diajarkan, atau klik 'Import Word' jika materi sudah disimpan di file Word..." ${formDisabledAttr} required></textarea>
          <small id="word-import-status" class="text-muted" style="display:block;margin-top:4px;font-size:0.74rem;">
            Bisa diketik langsung atau di-import dari file Word; otomatis bisa diunduh sebagai file Word.
          </small>
        </div>

        <div class="form-group">
          <label>Catatan Siswa (Opsional)</label>
          <select name="catatanSiswa" id="agenda-select-siswa" ${formDisabledAttr}>
            <option value="">— Semua Siswa Kondusif —</option>
            ${ambilSiswaKelas(selectedKelas).map((sw) => `
              <option value="${sw.nama} (${sw.jk})">${sw.nama} (${sw.jk})</option>
            `).join('')}
          </select>
        </div>

        <!-- PANEL LOCK GPS BUKTI KEBERADAAN GURU DI KELAS -->
        <div class="form-group">
          <div class="sub-card" id="box-lock-gps" style="padding:10px 12px;border-color:rgba(56,189,248,0.4);background:rgba(14,165,233,0.08);">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
              <strong style="font-size:0.84rem;color:#38bdf8;">📍 Bukti Lock GPS Lokasi Kelas (Wajib • Maks 300m)</strong>
              <span id="gps-badge-status" class="tag-amber">⏳ Mendeteksi GPS...</span>
            </div>
            <p id="gps-detail-text" class="text-muted" style="font-size:0.77rem;margin:6px 0 8px 0;line-height:1.45;">
              Klik tombol <strong>"Lock Lokasi GPS Sekarang"</strong> di bawah dan pilih <strong>Izinkan (Allow)</strong> saat browser meminta akses lokasi.
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <button type="button" class="btn btn-outline btn-sm" id="btn-lock-gps-now" ${formDisabledAttr} style="padding:4px 10px;font-size:0.75rem;">
                📍 Lock Lokasi GPS Sekarang
              </button>
              ${canViewAll ? `
                <button type="button" class="btn btn-outline btn-sm" id="btn-set-school-gps" style="padding:4px 10px;font-size:0.75rem;">
                  ⚙️ Set Titik Sekolah dari Lokasi Ini
                </button>
              ` : ''}
            </div>
          </div>
        </div>

        <button type="submit" id="btn-submit-agenda" class="btn btn-primary w-full" ${formDisabledAttr}>
          ${statusJam.bolehInput ? '🔒 Kunci GPS Kelas Dulu untuk Simpan' : '🔒 Simpan Agenda Mengajar (Tutup)'}
        </button>
      </form>

      <!-- RIWAYAT AGENDA MENGAJAR -->
      <div class="sub-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Riwayat Agenda Mengajar (${visibleAgenda.length})</h3>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${canViewAll
              ? '<span class="tag-emerald">👁️ Semua Agenda (Admin, Kepsek &amp; Wakasek Kurikulum)</span>'
              : '<span class="tag-amber">🔒 Khusus Anda, Kepsek, Wakasek Kurikulum &amp; Admin</span>'}
            <span class="badge-pill" id="badge-jml-siswa-kelas">${ambilSiswaKelas(selectedKelas).length} Siswa di ${selectedKelas}</span>
          </div>
        </div>

        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Guru &amp; Mapel</th>
                <th>Kelas</th>
                <th>Materi, Catatan &amp; Bukti GPS</th>
                <th>Unduh Word</th>
              </tr>
            </thead>
            <tbody>
              ${visibleAgenda.length === 0
                ? `<tr><td colspan="5" class="text-muted">Belum ada agenda mengajar tercatat untuk akun <strong>${guruObj ? guruObj.nama : activeAccount.name}</strong>.</td></tr>`
                : visibleAgenda.map((a, idx) => `
                  <tr>
                    <td style="white-space:nowrap;">${a.tanggal || '-'}</td>
                    <td>
                      <strong>${a.guru || '-'}</strong>
                      <div class="text-muted" style="font-size:0.76rem;">${a.mapel || '-'}</div>
                    </td>
                    <td><span class="tag-emerald">${a.kelas || '-'}</span></td>
                    <td style="max-width:250px;">
                      <div style="white-space:pre-line;font-size:0.82rem;">${a.materi || '-'}</div>
                      ${a.sumberWord ? `<small style="color:#38bdf8;display:block;">📎 Sumber: ${a.sumberWord}</small>` : ''}
                      ${a.catatanSiswa ? `<small style="color:var(--accent-secondary);display:block;">Catatan: ${a.catatanSiswa}</small>` : ''}
                      ${a.gpsKoordinat
                        ? `<small style="color:#34d399;display:block;margin-top:3px;">
                             📍 Lock GPS: <a href="https://maps.google.com/?q=${encodeURIComponent(a.gpsKoordinat)}" target="_blank" rel="noopener" style="color:#34d399;text-decoration:underline;">${a.gpsKoordinat}</a> (${a.gpsJarak ?? 0} m • ${a.gpsWaktu || '-'})
                           </small>`
                        : ''}
                    </td>
                    <td>
                      <button type="button" class="btn btn-outline btn-sm btn-unduh-word" data-aidx="${idx}" style="white-space:nowrap;padding:5px 10px;font-size:0.76rem;">
                        📥 Unduh Word
                      </button>
                    </td>
                  </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Fungsi Lock & Validasi GPS Lokasi Kelas
  const boxGps = container.querySelector('#box-lock-gps');
  const badgeGps = container.querySelector('#gps-badge-status');
  const detailGps = container.querySelector('#gps-detail-text');
  const btnLockGps = container.querySelector('#btn-lock-gps-now');
  const btnSetSchoolGps = container.querySelector('#btn-set-school-gps');
  const btnSubmitAgenda = container.querySelector('#btn-submit-agenda');

  function updateSubmitButtonByGps() {
    if (!btnSubmitAgenda) return;
    if (!statusJam.bolehInput) {
      btnSubmitAgenda.disabled = true;
      btnSubmitAgenda.textContent = '🔒 Simpan Agenda Mengajar (Tutup)';
      return;
    }
    if (lockedGpsData && lockedGpsData.validInClass) {
      btnSubmitAgenda.disabled = false;
      btnSubmitAgenda.textContent = `✅ Simpan Agenda Mengajar (GPS Kelas Terkunci • ${lockedGpsData.jarak}m)`;
    } else {
      btnSubmitAgenda.disabled = true;
      btnSubmitAgenda.textContent = '🔒 Wajib Lock GPS di Dalam Kelas untuk Simpan';
    }
  }

  function handleGpsSuccess(pos, calibratingSchool = false) {
    const lat = Number(pos.coords.latitude.toFixed(6));
    const lng = Number(pos.coords.longitude.toFixed(6));
    const akurasi = Math.round(pos.coords.accuracy || 0);

    if (calibratingSchool) {
      saveSchoolGpsConfig(lat, lng, 300);
      alert(`Titik pusat GPS SMK Plus An-Nuur berhasil dikalibrasi ke koordinat: ${lat}, ${lng} (Radius maksimal 300m).`);
    }

    const schoolCfg = getSchoolGpsConfig();
    const jarak = hitungJarakMeter(lat, lng, schoolCfg.lat, schoolCfg.lng);
    const validInClass = jarak <= schoolCfg.radiusMeter;
    const waktuLock = new Date().toTimeString().slice(0, 8);

    lockedGpsData = {
      lat,
      lng,
      koordinat: `${lat}, ${lng}`,
      akurasi,
      jarak,
      radiusMax: schoolCfg.radiusMeter,
      waktu: waktuLock,
      validInClass
    };

    if (validInClass) {
      if (boxGps) {
        boxGps.style.borderColor = 'rgba(52,211,153,0.55)';
        boxGps.style.background = 'rgba(16,185,129,0.10)';
      }
      if (badgeGps) {
        badgeGps.className = 'tag-emerald';
        badgeGps.textContent = `🟢 Terkunci di Kelas (${jarak} m)`;
      }
      if (detailGps) {
        detailGps.innerHTML = `Koordinat: <strong>${lat}, ${lng}</strong> • Jarak dari sekolah: <strong>${jarak} meter</strong> (batas maksimal ${schoolCfg.radiusMeter}m) • Akurasi ±${akurasi}m • Pukul ${waktuLock} WIB.`;
      }
    } else {
      if (boxGps) {
        boxGps.style.borderColor = 'rgba(251,113,133,0.55)';
        boxGps.style.background = 'rgba(244,63,94,0.10)';
      }
      if (badgeGps) {
        badgeGps.className = 'tag-amber';
        badgeGps.textContent = `⛔ Di Luar Area Sekolah (${jarak} m)`;
      }
      if (detailGps) {
        detailGps.innerHTML = `Koordinat terdeteksi: <strong>${lat}, ${lng}</strong> berjarak <strong>${jarak} meter</strong> dari sekolah (melebihi batas radius maksimal ${schoolCfg.radiusMeter}m). Pengisian materi hanya diizinkan di dalam kelas/sekolah.`;
      }
    }

    updateSubmitButtonByGps();
  }

  function handleGpsError(err) {
    lockedGpsData = null;
    if (boxGps) {
      boxGps.style.borderColor = 'rgba(251,191,36,0.55)';
      boxGps.style.background = 'rgba(245,158,11,0.10)';
    }

    const isSecureContextOk = window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    let panduan = '';

    if (!isSecureContextOk) {
      panduan = 'Alamat situs belum menggunakan HTTPS. Browser memblokir GPS pada koneksi HTTP biasa.';
    } else if (err && err.code === 1) {
      panduan =
        'Izin Lokasi sedang diblokir oleh browser/HP Anda. <strong>Cara memperbaiki:</strong> Klik ikon <strong>Gembok / Setelan Situs</strong> di sebelah kiri bilah alamat URL browser → pilih <strong>Izin / Permissions</strong> → ubah <strong>Lokasi (Location)</strong> menjadi <strong>Izinkan (Allow)</strong>, lalu klik <strong>"Lock Lokasi GPS Sekarang"</strong>.';
    } else if (err && err.code === 2) {
      panduan = 'Sinyal GPS perangkat tidak tersedia. Pastikan fitur <strong>Lokasi / GPS</strong> di panel cepat HP sudah dinyalakan, lalu coba lagi.';
    } else {
      panduan = 'Waktu pencarian GPS habis. Pastikan GPS HP aktif dan berada di area dengan sinyal baik, lalu klik <strong>"Lock Lokasi GPS Sekarang"</strong>.';
    }

    if (badgeGps) {
      badgeGps.className = 'tag-amber';
      badgeGps.textContent = err && err.code === 1 ? '⚠️ Izin Lokasi Diblokir Browser' : '⚠️ GPS Belum Terkunci';
    }
    if (detailGps) {
      detailGps.innerHTML = `${panduan}`;
    }
    updateSubmitButtonByGps();
  }

  async function lakukanLockGps(calibratingSchool = false, isAutoInit = false) {
    if (!navigator.geolocation) {
      if (badgeGps) {
        badgeGps.className = 'tag-amber';
        badgeGps.textContent = '❌ Browser Tidak Mendukung GPS';
      }
      if (detailGps) {
        detailGps.textContent = 'Perangkat/browser Anda tidak mendukung Geolocation GPS.';
      }
      lockedGpsData = null;
      updateSubmitButtonByGps();
      return;
    }

    // Cek status izin browser terlebih dahulu agar tidak memicu penolakan otomatis tanpa interaksi klik
    if (isAutoInit && navigator.permissions && typeof navigator.permissions.query === 'function') {
      try {
        const perm = await navigator.permissions.query({ name: 'geolocation' });
        if (perm.state === 'prompt') {
          if (badgeGps) {
            badgeGps.className = 'tag-amber';
            badgeGps.textContent = '📍 Menunggu Klik Lock GPS';
          }
          if (detailGps) {
            detailGps.innerHTML = 'Silakan klik tombol <strong>"Lock Lokasi GPS Sekarang"</strong> lalu pilih <strong>Izinkan (Allow)</strong> pada popup browser.';
          }
          updateSubmitButtonByGps();
          return;
        }
        if (perm.state === 'denied') {
          handleGpsError({ code: 1, message: 'User denied Geolocation' });
          return;
        }
      } catch (_) {
        // Lanjut ke getCurrentPosition jika Permissions API tidak tersedia
      }
    }

    if (badgeGps) {
      badgeGps.className = 'tag-amber';
      badgeGps.textContent = '⏳ Mengunci GPS...';
    }
    if (detailGps) {
      detailGps.textContent = 'Sedang membaca titik koordinat GPS perangkat Anda...';
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => handleGpsSuccess(pos, calibratingSchool),
      (errHighAcc) => {
        // Jika akurasi tinggi gagal karena timeout/sinyal dalam ruangan (bukan karena ditolak user), coba mode standar
        if (errHighAcc && errHighAcc.code !== 1) {
          navigator.geolocation.getCurrentPosition(
            (posFallback) => handleGpsSuccess(posFallback, calibratingSchool),
            (errFinal) => handleGpsError(errFinal),
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 15000 }
          );
        } else {
          handleGpsError(errHighAcc);
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }

  if (btnLockGps) {
    btnLockGps.onclick = () => lakukanLockGps(false, false);
  }
  if (btnSetSchoolGps) {
    btnSetSchoolGps.onclick = () => {
      if (confirm('Jadikan lokasi GPS Anda saat ini sebagai titik pusat kampus SMK Plus An-Nuur (radius maksimal 300 meter)?')) {
        lakukanLockGps(true, false);
      }
    };
  }

  // Jalankan pengecekan GPS saat modul dibuka jika jam mengajar aktif
  updateSubmitButtonByGps();
  if (statusJam.bolehInput) {
    lakukanLockGps(false, true);
  } else if (badgeGps && detailGps) {
    badgeGps.textContent = '🔒 Nonaktif (Jam Tutup)';
    detailGps.textContent = 'Lock GPS dinonaktifkan karena di luar jam mengajar.';
  }

  // Ganti kelas -> perbarui daftar nama siswa di Catatan Siswa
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

  // Tombol Import Word (.docx)
  let importedWordFilename = '';
  const btnImportWord = container.querySelector('#btn-trigger-import-word');
  const fileWordInput = container.querySelector('#input-import-word');
  const materiTextarea = container.querySelector('#agenda-textarea-materi');
  const importStatusEl = container.querySelector('#word-import-status');

  if (btnImportWord && fileWordInput && materiTextarea) {
    btnImportWord.onclick = () => fileWordInput.click();
    fileWordInput.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (importStatusEl) importStatusEl.textContent = `⏳ Membaca isi file "${file.name}"...`;
      try {
        const extractedText = await bacaTeksDariFileWord(file);
        if (extractedText && extractedText.trim().length > 0) {
          materiTextarea.value = extractedText.trim();
          importedWordFilename = file.name;
          if (importStatusEl) {
            importStatusEl.style.color = '#34d399';
            importStatusEl.textContent = `✅ Berhasil import materi dari "${file.name}"`;
          }
        } else {
          if (importStatusEl) {
            importStatusEl.style.color = '#fbbf24';
            importStatusEl.textContent = `⚠️ File "${file.name}" kosong atau format terenkripsi. Silakan ketik materi secara manual.`;
          }
        }
      } catch (err) {
        console.warn('Gagal membaca file Word:', err);
        if (importStatusEl) {
          importStatusEl.style.color = '#fb7185';
          importStatusEl.textContent = '❌ Gagal membaca file Word. Pastikan format .docx atau ketik manual.';
        }
      }
    };
  }

  // Tombol Unduh Word di setiap baris Riwayat Agenda Mengajar
  container.querySelectorAll('.btn-unduh-word').forEach((btn) => {
    btn.onclick = () => {
      const item = visibleAgenda[Number(btn.dataset.aidx)];
      if (item) unduhMateriSebagaiWord(item);
    };
  });

  // Simpan Agenda Mengajar (wajib lulus validasi Jam Mengajar + Lock GPS di Kelas maksimal 300m)
  const form = container.querySelector('#form-agenda');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!statusJam.bolehInput) {
        alert(statusJam.alasanTutup || 'Jam pengajaran sudah tutup atau tidak ada jadwal mengajar.');
        return;
      }
      if (!lockedGpsData || !lockedGpsData.validInClass) {
        alert('Bukti Lock GPS Kelas belum valid! Pastikan GPS aktif dan Anda berada di dalam area kelas/sekolah (maksimal 300 meter), lalu klik "Lock Lokasi GPS Sekarang".');
        return;
      }

      const fd = new FormData(e.target);
      updateState((st) => {
        if (!Array.isArray(st.agendaGuru)) st.agendaGuru = [];
        st.agendaGuru.unshift({
          id: Date.now(),
          tanggal: fd.get('tanggal'),
          guru: guruObj ? guruObj.nama : activeAccount.name,
          guruUsername: activeAccount.username || '',
          kelas: fd.get('kelas'),
          mapel: fd.get('mapel'),
          materi: fd.get('materi'),
          sumberWord: importedWordFilename || '',
          catatanSiswa: fd.get('catatanSiswa') || '',
          gpsKoordinat: lockedGpsData.koordinat,
          gpsJarak: lockedGpsData.jarak,
          gpsWaktu: lockedGpsData.waktu
        });
      }, `Agenda mengajar tersimpan dengan bukti Lock GPS Kelas (${lockedGpsData.koordinat})`);
      render(container);
    };
  }
}