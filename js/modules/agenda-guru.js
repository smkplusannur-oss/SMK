import { getState, updateState, isAdmin } from '../store.js?v=20';
import * as JadwalData from '../jadwal-data.js?v=20';

export const meta = {
  id: 'agenda-guru',
  title: 'Agenda Guru',
  icon: '📝',
  category: 'akademik',
  getBadge: (s) => `${Array.isArray(s?.agendaGuru) ? s.agendaGuru.length : 0} Jurnal`
};

// Cek apakah akun yang login adalah Admin atau Kepala Sekolah (akses penuh semua riwayat agenda)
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
    SENIN: 14 * 60 + 35,
    SELASA: 14 * 60 + 35,
    RABU: 14 * 60 + 35,
    KAMIS: 14 * 60 + 35,
    JUMAT: 11 * 60 + 35,
    SABTU: 13 * 60 + 25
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
        .box-materi { border: 1px solid #333; padding: 12px 14px; min-height: 180px; background: #fafafa; }
        .ttd { width: 100%; margin-top: 32px; }
        .ttd td { width: 50%; text-align: center; vertical-align: top; }
      </style>
    </head>
    <body>
      <div class="kop">
        <h2>SMK PLUS AN-NUUR KECAMATAN SUKARAME</h2>
        <p>Jurnal &amp; Materi Pembelajaran Guru — Tahun Pelajaran 2026/2027</p>
      </div>

      <div class="judul">DOKUMEN MATERI &amp; AGENDA MENGAJAR</div>

      <table class="meta">
        <tr><td width="170"><strong>Nama Guru</strong></td><td width="15">:</td><td>${esc(agendaItem.guru)}</td></tr>
        <tr><td><strong>Hari / Tanggal</strong></td><td>:</td><td>${esc(agendaItem.tanggal)}</td></tr>
        <tr><td><strong>Kelas</strong></td><td>:</td><td>${esc(agendaItem.kelas)}</td></tr>
        <tr><td><strong>Mata Pelajaran</strong></td><td>:</td><td>${esc(agendaItem.mapel)}</td></tr>
        <tr><td><strong>Catatan Siswa</strong></td><td>:</td><td>${esc(agendaItem.catatanSiswa || 'Semua Siswa Kondusif')}</td></tr>
      </table>

      <p><strong>Materi / Topik Pembelajaran:</strong></p>
      <div class="box-materi">${materiFormatted}</div>

      <table class="ttd">
        <tr>
          <td>Mengetahui,<br/>Kepala Sekolah<br/><br/><br/><br/><u>Hj. Siti Muzdalifah, S.Pd.I</u></td>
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
  const canViewAll = isAdminOrKepsek(activeAccount);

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

  // Filter visibilitas Riwayat Agenda Mengajar:
  // - Admin & Kepala Sekolah melihat semua riwayat agenda mengajar guru
  // - Guru hanya melihat riwayat agenda mengajar yang diinput oleh akunnya sendiri
  const allAgenda = Array.isArray(s.agendaGuru) ? s.agendaGuru : [];
  const visibleAgenda = canViewAll
    ? allAgenda
    : allAgenda.filter((item) => isOwnAgendaRecord(item, activeAccount, guruObj));

  const formDisabledAttr = statusJam.bolehInput ? '' : 'disabled';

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

        <button type="submit" class="btn btn-primary w-full" ${formDisabledAttr}>
          ${statusJam.bolehInput ? 'Simpan Agenda Mengajar' : '🔒 Simpan Agenda Mengajar (Tutup)'}
        </button>
      </form>

      <!-- RIWAYAT AGENDA MENGAJAR (PRIVAT PER GURU + ADMIN + KEPSEK) -->
      <div class="sub-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Riwayat Agenda Mengajar (${visibleAgenda.length})</h3>
          <div style="display:flex;align-items:center;gap:6px;">
            ${canViewAll
              ? '<span class="tag-emerald">👁️ Semua Agenda (Admin / Kepsek)</span>'
              : '<span class="tag-amber">🔒 Khusus Agenda Anda, Admin &amp; Kepsek</span>'}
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
                <th>Materi &amp; Catatan</th>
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
                    <td style="max-width:240px;">
                      <div style="white-space:pre-line;font-size:0.82rem;">${a.materi || '-'}</div>
                      ${a.sumberWord ? `<small style="color:#38bdf8;display:block;">📎 Sumber: ${a.sumberWord}</small>` : ''}
                      ${a.catatanSiswa ? `<small style="color:var(--accent-secondary);display:block;">Catatan: ${a.catatanSiswa}</small>` : ''}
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

  // Simpan Agenda Mengajar (menyimpan nama guru & username akun penginput)
  const form = container.querySelector('#form-agenda');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!statusJam.bolehInput) {
        alert(statusJam.alasanTutup || 'Jam pengajaran sudah tutup atau tidak ada jadwal mengajar.');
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
          catatanSiswa: fd.get('catatanSiswa') || ''
        });
      }, 'Agenda mengajar berhasil disimpan & siap diunduh ke Word');
      render(container);
    };
  }
}