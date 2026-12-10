import { getState, updateState, isAdmin } from '../store.js?v=20';
import * as JadwalData from '../jadwal-data.js?v=20';

export const meta = {
  id: 'piket',
  title: 'Piket',
  icon: '🛡️',
  category: 'operasional',
  getBadge: (s) => `${Array.isArray(s?.piket) ? s.piket.length : 0} Catatan`
};

// Cek apakah akun yang login adalah Admin atau Kepala Sekolah (akses penuh semua catatan & input piket)
function isAdminOrKepsek(account) {
  if (isAdmin()) return true;
  const role = String(account?.role || '').trim().toLowerCase();
  const jabatan = String(account?.jabatan || '').trim().toLowerCase();

  if (role === 'admin' || role === 'kepsek') return true;
  if (jabatan.includes('kepala sekolah') && !jabatan.includes('wakil') && !jabatan.includes('wakasek')) {
    return true;
  }
  return false;
}

// Normalisasi nama untuk pencocokan antara akun login & daftar jadwal piket
function normNama(str) {
  return String(str || '')
    .toLowerCase()
    .split(',')[0]
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSamePerson(namaA, namaB) {
  const a = normNama(namaA);
  const b = normNama(namaB);
  if (!a || !b) return false;
  return a === b || a.includes(b) || b.includes(a);
}

// Cek apakah akun yang login terjadwal piket pada hari tertentu (default: hari ini)
function cekAkunPiketHariIni(account, hariKeyUpper) {
  const daftarPiketHariIni = (JadwalData.JADWAL_PIKET_HARIAN && JadwalData.JADWAL_PIKET_HARIAN[hariKeyUpper]) || [];
  if (!account) return false;

  const guruObj = typeof JadwalData.findGuruByAccount === 'function' ? JadwalData.findGuruByAccount(account) : null;
  const kandidatNama = [account.name, account.nama, guruObj?.nama].filter(Boolean);

  return daftarPiketHariIni.some((namaJadwal) =>
    kandidatNama.some((kNama) => isSamePerson(namaJadwal, kNama))
  );
}

// Cari hari apa saja akun ini terjadwal piket (untuk pesan informasi jika hari ini bukan jadwalnya)
function getHariPiketAkun(account) {
  const jadwalMap = JadwalData.JADWAL_PIKET_HARIAN || {};
  const guruObj = typeof JadwalData.findGuruByAccount === 'function' ? JadwalData.findGuruByAccount(account) : null;
  const kandidatNama = [account?.name, account?.nama, guruObj?.nama].filter(Boolean);

  return Object.entries(jadwalMap)
    .filter(([, listGuru]) =>
      Array.isArray(listGuru) &&
      listGuru.some((namaJadwal) => kandidatNama.some((kNama) => isSamePerson(namaJadwal, kNama)))
    )
    .map(([hari]) => hari);
}

// Cek apakah record piket milik akun yang sedang login (baik sebagai penginput maupun anggota tim petugas piket)
function isOwnPiketRecord(record, account) {
  if (!record || !account) return false;

  const accUser = String(account.username || '').trim().toLowerCase().split('@')[0];
  const recUser = String(record.petugasUsername || '').trim().toLowerCase().split('@')[0];
  if (accUser && recUser && accUser === recUser) return true;

  const accName = String(account.name || account.nama || '').trim();
  const recName = String(record.petugas || '').trim();
  if (accName && recName && isSamePerson(recName, accName)) return true;

  return false;
}

function formatTanggalPiket(rawTgl) {
  const str = String(rawTgl || '').trim();
  if (!str) return '';
  if (str.includes('T')) return str.slice(0, 10);
  return str;
}

function formatDaftarGuru(val) {
  if (Array.isArray(val)) {
    const clean = val.map((v) => String(v || '').trim()).filter(Boolean);
    return clean.length > 0 ? clean.join(', ') : '-';
  }
  const str = String(val || '').trim();
  return str || '-';
}

function ambilDaftarSemuaGuru() {
  const dariMaster = Array.isArray(JadwalData.MASTER_GURU)
    ? JadwalData.MASTER_GURU.map((g) => String(g.nama || '').trim()).filter(Boolean)
    : [];
  const s = getState();
  const dariPegawai = Array.isArray(s.dataPegawai)
    ? s.dataPegawai.map((p) => String(p.nama || '').trim()).filter(Boolean)
    : [];
  const unik = Array.from(new Set([...dariMaster, ...dariPegawai]));
  return unik.length > 0 ? unik : ['A. Rahman Setia Nugraha, S.Pd'];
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

// Konversi & Download Laporan Piket Harian ke File Microsoft Word (.doc)
function downloadPiketWord(piketItem) {
  const esc = (val) =>
    String(val ?? '-')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const tglClean = formatTanggalPiket(piketItem.tanggal);
  const isiCatatan = esc(piketItem.kejadian || '').replace(/\n/g, '<br/>');
  const hariTanggal = tglClean ? `${piketItem.hari || '-'}, ${tglClean}` : (piketItem.hari || '-');
  const guruTerlambatStr = formatDaftarGuru(piketItem.guruTerlambat);
  const guruTidakMasukStr = formatDaftarGuru(piketItem.guruTidakMasuk);

  const docHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8" />
      <style>
        body { font-family: 'Times New Roman', Times, serif; font-size: 12pt; line-height: 1.5; color: #111; }
        .kop { text-align: center; border-bottom: 3px double #000; padding-bottom: 8px; margin-bottom: 16px; }
        .kop h2 { margin: 0; font-size: 14pt; text-transform: uppercase; }
        .kop p { margin: 2px 0 0 0; font-size: 10pt; }
        .judul { text-align: center; font-weight: bold; font-size: 13pt; margin: 14px 0; text-decoration: underline; }
        table.meta { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        table.meta td { padding: 4px 6px; vertical-align: top; }
        .box-catatan { border: 1px solid #333; padding: 12px 14px; min-height: 180px; background: #fafafa; }
        .ttd { width: 100%; margin-top: 36px; }
        .ttd td { width: 50%; text-align: center; vertical-align: top; }
      </style>
    </head>
    <body>
      <div class="kop">
        <h2>SMK PLUS AN-NUUR KECAMATAN SUKARAME</h2>
        <p>Buku Kontrol &amp; Laporan Kejadian Piket Harian — Tahun Pelajaran 2026/2027</p>
      </div>

      <div class="judul">LAPORAN PIKET HARIAN SEKOLAH</div>

      <table class="meta">
        <tr><td width="195"><strong>Hari / Tanggal</strong></td><td width="15">:</td><td>${esc(hariTanggal)}</td></tr>
        <tr><td><strong>Petugas Piket</strong></td><td>:</td><td>${esc(piketItem.petugas)}</td></tr>
        <tr><td><strong>Jumlah Siswa Terlambat</strong></td><td>:</td><td>${esc(piketItem.keterlambatan ?? 0)} Siswa</td></tr>
        <tr><td><strong>Guru Terlambat</strong></td><td>:</td><td>${esc(guruTerlambatStr)}</td></tr>
        <tr><td><strong>Guru Tidak Masuk</strong></td><td>:</td><td>${esc(guruTidakMasukStr)}</td></tr>
      </table>

      <p><strong>Catatan Kejadian &amp; Penanganan Piket:</strong></p>
      <div class="box-catatan">${isiCatatan}</div>

      <table class="ttd">
        <tr>
          <td>Mengetahui,<br/>Kepala Sekolah<br/><br/><br/><br/><u>Hj. Siti Muzdalifah, S.Pd.I</u></td>
          <td>Sukarame, ${esc(tglClean || piketItem.hari || '')}<br/>Petugas Piket Harian<br/><br/><br/><br/><u>${esc(piketItem.petugas)}</u></td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeHari = String(piketItem.hari || 'Piket').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const safeTgl = String(tglClean || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
  a.href = url;
  a.download = `Laporan_Piket_${safeHari}_${safeTgl}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Komponen multi-pilih guru dengan kotak pencarian (opsional) & badge penghitung
function renderMultiSelectGuruBox({ boxId, nameAttr, daftarGuru, selectedSet, accentColor, showSearch = true, disabled = false }) {
  const escAttr = (s) => String(s).replace(/"/g, '&quot;');
  return `
    <div id="${boxId}" style="border:1px solid var(--glass-border);border-radius:10px;padding:8px;background:rgba(4,28,24,0.65);${disabled ? 'opacity:0.65;pointer-events:none;' : ''}">
      ${showSearch ? `
        <input
          type="text"
          class="piket-guru-filter"
          data-target="${boxId}"
          placeholder="🔍 Ketik nama guru untuk menyaring..."
          style="padding:6px 10px;font-size:0.78rem;margin-bottom:6px;"
          ${disabled ? 'disabled' : ''}
        />
      ` : ''}
      <div style="max-height:132px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;padding-right:2px;">
        ${daftarGuru.length === 0
          ? `<div class="text-muted" style="font-size:0.78rem;padding:6px;">Tidak ada jadwal guru piket pada hari ini.</div>`
          : daftarGuru.map((nama) => {
              const isChecked = Array.from(selectedSet).some((sel) => isSamePerson(sel, nama));
              return `
                <label
                  class="piket-guru-option"
                  data-nama="${escAttr(nama.toLowerCase())}"
                  style="
                    display:flex;
                    align-items:center;
                    gap:8px;
                    padding:5px 8px;
                    border-radius:8px;
                    cursor:pointer;
                    font-size:0.79rem;
                    background:${isChecked ? 'rgba(16,185,129,0.16)' : 'rgba(255,255,255,0.03)'};
                    border:1px solid ${isChecked ? accentColor : 'transparent'};
                  "
                >
                  <input
                    type="checkbox"
                    name="${nameAttr}"
                    value="${escAttr(nama)}"
                    ${isChecked ? 'checked' : ''}
                    ${disabled ? 'disabled' : ''}
                    style="width:auto;accent-color:${accentColor};cursor:pointer;"
                  />
                  <span style="line-height:1.25;">${nama}</span>
                </label>
              `;
            }).join('')}
      </div>
    </div>
  `;
}

export function render(container) {
  const s = getState();
  const activeAccount = s.currentUser || s.user || { name: 'Petugas Piket', role: 'guru' };
  const canViewAll = isAdminOrKepsek(activeAccount);
  const allPiket = Array.isArray(s.piket) ? s.piket : [];

  const visiblePiket = canViewAll
    ? allPiket
    : allPiket.filter((item) => isOwnPiketRecord(item, activeAccount));

  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const hariIni = now.toLocaleDateString('id-ID', { weekday: 'long' });
  const hariKeyUpper = typeof JadwalData.getNamaHariSekarang === 'function'
    ? JadwalData.getNamaHariSekarang(now)
    : 'SENIN';

  // Daftar guru yang HANYA bertugas piket pada hari ini sesuai JADWAL_PIKET_HARIAN
  const petugasPiketHariIni = (JadwalData.JADWAL_PIKET_HARIAN && JadwalData.JADWAL_PIKET_HARIAN[hariKeyUpper]) || [];
  const isPetugasHariIni = cekAkunPiketHariIni(activeAccount, hariKeyUpper);
  const bolehInputPiket = canViewAll || isPetugasHariIni;
  const jadwalPiketAkunLainHari = getHariPiketAkun(activeAccount);

  // Semua guru (khusus untuk pilihan Guru Terlambat & Guru Tidak Masuk)
  const semuaGuru = ambilDaftarSemuaGuru();

  // Default tercentang untuk Petugas Piket Hari Ini:
  // Jika guru piket login -> otomatis mencentang namanya sendiri (dan bisa centang rekan piket hari ini yang hadir)
  // Jika Admin/Kepsek -> otomatis mencentang tim piket hari ini
  const defaultPetugasSet = new Set();
  if (canViewAll) {
    petugasPiketHariIni.forEach((n) => defaultPetugasSet.add(n));
  } else if (isPetugasHariIni) {
    const matchNama = petugasPiketHariIni.find((n) => isSamePerson(n, activeAccount.name || activeAccount.nama));
    if (matchNama) defaultPetugasSet.add(matchNama);
  }

  container.innerHTML = `
    <div class="module-grid-2">
      <!-- FORM INPUT KEJADIAN PIKET HARIAN -->
      <form id="form-piket" class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Input Kejadian Piket Harian</h3>
          <span class="tag-emerald">📅 ${hariIni}, ${todayIso}</span>
        </div>

        ${!bolehInputPiket ? `
          <div style="
            padding:12px 14px;
            border-radius:12px;
            background:rgba(244,63,94,0.14);
            border:1px solid rgba(251,113,133,0.45);
            color:#fecdd3;
            font-size:0.82rem;
            margin-bottom:12px;
            line-height:1.45;
          ">
            <strong>🔒 Akses Input Piket Terkunci Hari Ini (${hariIni})</strong><br/>
            Akun <strong>${activeAccount.name}</strong> tidak terjadwal piket pada hari <strong>${hariIni}</strong>.
            ${jadwalPiketAkunLainHari.length > 0
              ? `Jadwal piket Anda adalah hari: <strong>${jadwalPiketAkunLainHari.join(', ')}</strong>.`
              : 'Anda tidak terdaftar dalam jadwal piket harian.'}
          </div>
        ` : ''}

        <!-- MULTI-PILIH PETUGAS PIKET (HANYA GURU YANG TERJADWAL PIKET HARI INI) -->
        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <label style="margin:0;">Petugas Piket Hari Ini (${hariIni})</label>
            <span class="tag-emerald" id="badge-count-petugas">${defaultPetugasSet.size} Dipilih</span>
          </div>
          ${renderMultiSelectGuruBox({
            boxId: 'box-petugas-piket',
            nameAttr: 'petugasList',
            daftarGuru: petugasPiketHariIni,
            selectedSet: defaultPetugasSet,
            accentColor: '#10b981',
            showSearch: false,
            disabled: !bolehInputPiket
          })}
          <small class="text-muted" style="font-size:0.72rem;">
            Hanya menampilkan guru yang memiliki jadwal piket hari ${hariIni} (bisa pilih beberapa petugas yang hadir).
          </small>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="form-group">
            <label>Tanggal Piket</label>
            <input type="date" name="tanggal" value="${todayIso}" ${canViewAll ? '' : 'readonly'} ${!bolehInputPiket ? 'disabled' : ''} required />
          </div>
          <div class="form-group">
            <label>Jumlah Siswa Terlambat</label>
            <input type="number" name="keterlambatan" value="0" min="0" ${!bolehInputPiket ? 'disabled' : ''} required />
          </div>
        </div>

        <!-- MULTI-PILIH GURU TERLAMBAT -->
        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <label style="margin:0;">Guru Terlambat (Bisa Pilih Beberapa)</label>
            <span class="tag-amber" id="badge-count-terlambat">0 Guru</span>
          </div>
          ${renderMultiSelectGuruBox({
            boxId: 'box-guru-terlambat',
            nameAttr: 'guruTerlambatList',
            daftarGuru: semuaGuru,
            selectedSet: new Set(),
            accentColor: '#f59e0b',
            showSearch: true,
            disabled: !bolehInputPiket
          })}
        </div>

        <!-- MULTI-PILIH GURU TIDAK MASUK -->
        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <label style="margin:0;">Guru Tidak Masuk (Bisa Pilih Beberapa)</label>
            <span class="tag-amber" id="badge-count-tidak-masuk" style="border-color:rgba(251,113,133,0.45);color:#fda4af;background:rgba(244,63,94,0.18);">0 Guru</span>
          </div>
          ${renderMultiSelectGuruBox({
            boxId: 'box-guru-tidak-masuk',
            nameAttr: 'guruTidakMasukList',
            daftarGuru: semuaGuru,
            selectedSet: new Set(),
            accentColor: '#fb7185',
            showSearch: true,
            disabled: !bolehInputPiket
          })}
        </div>

        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
            <label style="margin:0;">Catatan Kejadian</label>
            <div>
              <input type="file" id="input-import-word-piket" accept=".docx,.doc,.txt" style="display:none;" ${!bolehInputPiket ? 'disabled' : ''} />
              <button type="button" class="btn btn-outline btn-sm" id="btn-trigger-import-word-piket" style="padding:3px 10px;font-size:0.75rem;" ${!bolehInputPiket ? 'disabled' : ''}>
                📄 Import Word (.docx)
              </button>
            </div>
          </div>
          <textarea name="kejadian" id="piket-textarea-kejadian" rows="4" placeholder="${bolehInputPiket ? "Ketik catatan kejadian harian, atau klik 'Import Word' jika laporan sudah disimpan di file Word..." : 'Input dinonaktifkan karena Anda tidak terjadwal piket hari ini.'}" ${!bolehInputPiket ? 'disabled' : ''} required></textarea>
          <small id="piket-word-status" class="text-muted" style="display:block;margin-top:4px;font-size:0.74rem;">
            Bisa diketik langsung atau di-import dari file Word; hasilnya bisa diunduh dalam format Word.
          </small>
        </div>

        <button type="submit" class="btn btn-primary w-full" ${!bolehInputPiket ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>
          ${bolehInputPiket ? 'Catat Piket' : '🔒 Tidak Ada Jadwal Piket Hari Ini'}
        </button>
      </form>

      <!-- TABEL BUKU KONTROL PIKET (PRIVAT PER AKUN + ADMIN + KEPSEK) -->
      <div class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
          <h3 style="font-size:1rem;">Buku Kontrol Piket (${visiblePiket.length})</h3>
          ${canViewAll
            ? '<span class="tag-emerald">👁️ Semua Laporan (Admin / Kepsek)</span>'
            : '<span class="tag-amber">🔒 Khusus Laporan Anda, Admin &amp; Kepsek</span>'}
        </div>

        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Hari &amp; Tanggal</th>
                <th>Petugas Piket</th>
                <th>Siswa Terlambat</th>
                <th>Guru Terlambat</th>
                <th>Guru Tidak Masuk</th>
                <th>Catatan</th>
                <th>Download Word</th>
              </tr>
            </thead>
            <tbody>
              ${visiblePiket.length === 0
                ? `<tr><td colspan="7" class="text-muted">Belum ada catatan kejadian piket untuk akun <strong>${activeAccount.name}</strong>.</td></tr>`
                : visiblePiket.map((p, idx) => {
                    const tglText = formatTanggalPiket(p.tanggal);
                    const terlambatGuru = formatDaftarGuru(p.guruTerlambat);
                    const tidakMasukGuru = formatDaftarGuru(p.guruTidakMasuk);
                    return `
                      <tr>
                        <td style="white-space:nowrap;">
                          <strong>${p.hari || '-'}</strong>
                          ${tglText ? `<div class="text-muted" style="font-size:0.75rem;margin-top:2px;">📅 ${tglText}</div>` : ''}
                        </td>
                        <td style="min-width:150px;font-size:0.8rem;">${p.petugas || '-'}</td>
                        <td style="white-space:nowrap;"><span class="tag-amber">${p.keterlambatan ?? 0} Siswa</span></td>
                        <td style="min-width:140px;font-size:0.79rem;">
                          ${terlambatGuru === '-'
                            ? '<span class="text-muted">-</span>'
                            : `<span style="color:#fbbf24;">${terlambatGuru}</span>`}
                        </td>
                        <td style="min-width:140px;font-size:0.79rem;">
                          ${tidakMasukGuru === '-'
                            ? '<span class="text-muted">-</span>'
                            : `<span style="color:#fda4af;">${tidakMasukGuru}</span>`}
                        </td>
                        <td style="max-width:220px;">
                          <div style="white-space:pre-line;font-size:0.82rem;">${p.kejadian || '-'}</div>
                          ${p.sumberWord ? `<small style="color:#38bdf8;display:block;">📎 Sumber: ${p.sumberWord}</small>` : ''}
                        </td>
                        <td>
                          <button type="button" class="btn btn-outline btn-sm btn-download-word-piket" data-pidx="${idx}" style="white-space:nowrap;padding:4px 10px;font-size:0.75rem;">
                            📥 Download Word
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Jika Admin/Kepsek mengubah tanggal piket, perbarui pilihan Petugas Piket sesuai hari pada tanggal tersebut
  const dateInput = container.querySelector('input[name="tanggal"]');
  if (dateInput && canViewAll) {
    dateInput.addEventListener('change', () => {
      if (!dateInput.value) return;
      const dObj = new Date(`${dateInput.value}T08:00:00`);
      const hariBaruUpper = typeof JadwalData.getNamaHariSekarang === 'function'
        ? JadwalData.getNamaHariSekarang(dObj)
        : 'SENIN';
      const daftarBaru = (JadwalData.JADWAL_PIKET_HARIAN && JadwalData.JADWAL_PIKET_HARIAN[hariBaruUpper]) || [];
      const boxPetugas = container.querySelector('#box-petugas-piket');
      if (boxPetugas) {
        const outerGroup = boxPetugas.parentElement;
        const labelEl = outerGroup?.querySelector('label');
        if (labelEl) labelEl.textContent = `Petugas Piket (${hariBaruUpper})`;
        boxPetugas.outerHTML = renderMultiSelectGuruBox({
          boxId: 'box-petugas-piket',
          nameAttr: 'petugasList',
          daftarGuru: daftarBaru,
          selectedSet: new Set(daftarBaru),
          accentColor: '#10b981',
          showSearch: false,
          disabled: false
        });
        const newBox = container.querySelector('#box-petugas-piket');
        if (newBox) {
          newBox.addEventListener('change', () => syncMultiBoxUI('box-petugas-piket', 'badge-count-petugas', 'Dipilih', '#10b981'));
          syncMultiBoxUI('box-petugas-piket', 'badge-count-petugas', 'Dipilih', '#10b981');
        }
      }
    });
  }

  // Filter pencarian cepat pada tiap kotak multi-pilih guru
  container.querySelectorAll('.piket-guru-filter').forEach((inputEl) => {
    inputEl.addEventListener('input', () => {
      const targetBox = container.querySelector(`#${inputEl.dataset.target}`);
      if (!targetBox) return;
      const keyword = inputEl.value.trim().toLowerCase();
      targetBox.querySelectorAll('.piket-guru-option').forEach((labelEl) => {
        const nama = labelEl.dataset.nama || '';
        labelEl.style.display = !keyword || nama.includes(keyword) ? 'flex' : 'none';
      });
    });
  });

  // Update visual highlight & badge penghitung saat checkbox guru dicentang/dilepas
  function syncMultiBoxUI(boxId, badgeId, suffixText, accentColor) {
    const box = container.querySelector(`#${boxId}`);
    const badge = container.querySelector(`#${badgeId}`);
    if (!box) return;
    let count = 0;
    box.querySelectorAll('.piket-guru-option').forEach((labelEl) => {
      const cb = labelEl.querySelector('input[type="checkbox"]');
      const checked = Boolean(cb && cb.checked);
      if (checked) count += 1;
      labelEl.style.background = checked ? 'rgba(16,185,129,0.16)' : 'rgba(255,255,255,0.03)';
      labelEl.style.borderColor = checked ? accentColor : 'transparent';
    });
    if (badge) badge.textContent = `${count} ${suffixText}`;
  }

  const multiConfigs = [
    { boxId: 'box-petugas-piket', badgeId: 'badge-count-petugas', suffix: 'Dipilih', color: '#10b981' },
    { boxId: 'box-guru-terlambat', badgeId: 'badge-count-terlambat', suffix: 'Guru', color: '#f59e0b' },
    { boxId: 'box-guru-tidak-masuk', badgeId: 'badge-count-tidak-masuk', suffix: 'Guru', color: '#fb7185' }
  ];

  multiConfigs.forEach((cfg) => {
    const box = container.querySelector(`#${cfg.boxId}`);
    if (box) {
      box.addEventListener('change', () => syncMultiBoxUI(cfg.boxId, cfg.badgeId, cfg.suffix, cfg.color));
      syncMultiBoxUI(cfg.boxId, cfg.badgeId, cfg.suffix, cfg.color);
    }
  });

  // Event Import Word ke Catatan Kejadian
  let importedWordName = '';
  const btnImport = container.querySelector('#btn-trigger-import-word-piket');
  const fileInput = container.querySelector('#input-import-word-piket');
  const textareaKejadian = container.querySelector('#piket-textarea-kejadian');
  const statusEl = container.querySelector('#piket-word-status');

  if (btnImport && fileInput && textareaKejadian && bolehInputPiket) {
    btnImport.onclick = () => fileInput.click();
    fileInput.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (statusEl) statusEl.textContent = `⏳ Membaca isi file "${file.name}"...`;
      try {
        const text = await bacaTeksDariFileWord(file);
        if (text && text.trim().length > 0) {
          textareaKejadian.value = text.trim();
          importedWordName = file.name;
          if (statusEl) {
            statusEl.style.color = '#34d399';
            statusEl.textContent = `✅ Berhasil import catatan piket dari "${file.name}"`;
          }
        } else if (statusEl) {
          statusEl.style.color = '#fbbf24';
          statusEl.textContent = `⚠️ File "${file.name}" kosong atau terenkripsi. Silakan ketik catatan secara manual.`;
        }
      } catch (err) {
        console.warn('Gagal import Word piket:', err);
        if (statusEl) {
          statusEl.style.color = '#fb7185';
          statusEl.textContent = '❌ Gagal membaca file Word. Pastikan format .docx atau ketik manual.';
        }
      }
    };
  }

  // Event Download Word per baris Buku Kontrol Piket
  container.querySelectorAll('.btn-download-word-piket').forEach((btn) => {
    btn.onclick = () => {
      const item = visiblePiket[Number(btn.dataset.pidx)];
      if (item) downloadPiketWord(item);
    };
  });

  // Event Simpan Catatan Piket
  const form = container.querySelector('#form-piket');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!bolehInputPiket) {
        alert(`Anda tidak memiliki jadwal piket pada hari ${hariIni}.`);
        return;
      }

      const fd = new FormData(e.target);
      const tglInput = String(fd.get('tanggal') || todayIso);
      const dObj = tglInput ? new Date(`${tglInput}T08:00:00`) : now;
      const namaHari = dObj.toLocaleDateString('id-ID', { weekday: 'long' });
      const hariValidasiUpper = typeof JadwalData.getNamaHariSekarang === 'function'
        ? JadwalData.getNamaHariSekarang(dObj)
        : hariKeyUpper;

      const daftarPiketSah = (JadwalData.JADWAL_PIKET_HARIAN && JadwalData.JADWAL_PIKET_HARIAN[hariValidasiUpper]) || [];
      const selectedPetugas = fd
        .getAll('petugasList')
        .map((v) => String(v).trim())
        .filter((nama) => daftarPiketSah.some((sah) => isSamePerson(sah, nama)));

      const selectedTerlambat = fd.getAll('guruTerlambatList').map((v) => String(v).trim()).filter(Boolean);
      const selectedTidakMasuk = fd.getAll('guruTidakMasukList').map((v) => String(v).trim()).filter(Boolean);

      if (selectedPetugas.length === 0) {
        alert('Pilih minimal 1 Petugas Piket yang bertugas hari ini.');
        return;
      }

      updateState((st) => {
        if (!Array.isArray(st.piket)) st.piket = [];
        st.piket.unshift({
          id: Date.now(),
          hari: namaHari,
          tanggal: tglInput,
          petugas: selectedPetugas.join(', '),
          petugasList: selectedPetugas,
          petugasUsername: activeAccount.username || '',
          keterlambatan: Number(fd.get('keterlambatan') || 0),
          guruTerlambat: selectedTerlambat.join(', '),
          guruTerlambatList: selectedTerlambat,
          guruTidakMasuk: selectedTidakMasuk.join(', '),
          guruTidakMasukList: selectedTidakMasuk,
          kejadian: fd.get('kejadian'),
          sumberWord: importedWordName || ''
        });
      }, `Catatan piket (${namaHari}, ${tglInput}) tersimpan`);
      render(container);
    };
  }
}