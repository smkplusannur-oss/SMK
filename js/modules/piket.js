import { getState, updateState, isAdmin } from '../store.js?v=20';

export const meta = {
  id: 'piket',
  title: 'Piket',
  icon: '🛡️',
  category: 'operasional',
  getBadge: (s) => `${Array.isArray(s?.piket) ? s.piket.length : 0} Catatan`
};

// Cek apakah akun yang login adalah Admin atau Kepala Sekolah (akses penuh semua catatan piket)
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

// Cek apakah record piket milik akun yang sedang login
function isOwnPiketRecord(record, account) {
  if (!record || !account) return false;

  const accUser = String(account.username || '').trim().toLowerCase().split('@')[0];
  const recUser = String(record.petugasUsername || '').trim().toLowerCase().split('@')[0];
  if (accUser && recUser && accUser === recUser) return true;

  const accName = String(account.name || account.nama || '').trim().toLowerCase();
  const recName = String(record.petugas || '').trim().toLowerCase();
  if (accName && recName && accName === recName) return true;

  return false;
}

function formatTanggalPiket(rawTgl) {
  const str = String(rawTgl || '').trim();
  if (!str) return '';
  if (str.includes('T')) return str.slice(0, 10);
  return str;
}

// Ekstrak teks dari file Word (.docx / .doc / .txt) langsung di browser
async function bacaTeksDariFileWord(file) {
  const fileName = String(file.name || '').toLowerCase();
  if (fileName.endsWith('.txt')) {
    return await file.text();
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Format .docx modern (ZIP signature PK 0x50 0x4B)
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

  // Fallback untuk file .doc berbasis HTML/XML atau binary lama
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
        <tr><td width="190"><strong>Hari / Tanggal</strong></td><td width="15">:</td><td>${esc(hariTanggal)}</td></tr>
        <tr><td><strong>Petugas Piket</strong></td><td>:</td><td>${esc(piketItem.petugas)}</td></tr>
        <tr><td><strong>Jumlah Siswa Terlambat</strong></td><td>:</td><td>${esc(piketItem.keterlambatan ?? 0)} Siswa</td></tr>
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

export function render(container) {
  const s = getState();
  const activeAccount = s.currentUser || s.user || { name: 'Petugas Piket', role: 'guru' };
  const canViewAll = isAdminOrKepsek(activeAccount);
  const allPiket = Array.isArray(s.piket) ? s.piket : [];

  // Filter visibilitas:
  // - Admin & Kepala Sekolah melihat semua catatan piket
  // - Akun lain (termasuk Guru / Wakasek) hanya melihat catatan piket yang diinput oleh akunnya sendiri
  const visiblePiket = canViewAll
    ? allPiket
    : allPiket.filter((item) => isOwnPiketRecord(item, activeAccount));

  const todayIso = new Date().toISOString().slice(0, 10);
  const hariIni = new Date().toLocaleDateString('id-ID', { weekday: 'long' });

  container.innerHTML = `
    <div class="module-grid-2">
      <!-- FORM INPUT KEJADIAN PIKET HARIAN -->
      <form id="form-piket" class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Input Kejadian Piket Harian</h3>
          <span class="tag-emerald">📅 ${hariIni}, ${todayIso}</span>
        </div>

        <div class="form-group">
          <label>Petugas Piket</label>
          <input type="text" name="petugas" value="${activeAccount.name}" readonly required />
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="form-group">
            <label>Tanggal Piket</label>
            <input type="date" name="tanggal" value="${todayIso}" required />
          </div>
          <div class="form-group">
            <label>Jumlah Siswa Terlambat</label>
            <input type="number" name="keterlambatan" value="0" min="0" required />
          </div>
        </div>

        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
            <label style="margin:0;">Catatan Kejadian</label>
            <div>
              <input type="file" id="input-import-word-piket" accept=".docx,.doc,.txt" style="display:none;" />
              <button type="button" class="btn btn-outline btn-sm" id="btn-trigger-import-word-piket" style="padding:3px 10px;font-size:0.75rem;">
                📄 Import Word (.docx)
              </button>
            </div>
          </div>
          <textarea name="kejadian" id="piket-textarea-kejadian" rows="4" placeholder="Ketik catatan kejadian harian, atau klik 'Import Word' jika laporan sudah disimpan di file Word..." required></textarea>
          <small id="piket-word-status" class="text-muted" style="display:block;margin-top:4px;font-size:0.74rem;">
            Bisa diketik langsung atau di-import dari file Word; hasilnya bisa diunduh dalam format Word.
          </small>
        </div>

        <button type="submit" class="btn btn-primary w-full">Catat Piket</button>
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
                <th>Petugas</th>
                <th>Terlambat</th>
                <th>Catatan</th>
                <th>Download Word</th>
              </tr>
            </thead>
            <tbody>
              ${visiblePiket.length === 0
                ? `<tr><td colspan="5" class="text-muted">Belum ada catatan kejadian piket untuk akun <strong>${activeAccount.name}</strong>.</td></tr>`
                : visiblePiket.map((p, idx) => {
                    const tglText = formatTanggalPiket(p.tanggal);
                    return `
                      <tr>
                        <td style="white-space:nowrap;">
                          <strong>${p.hari || '-'}</strong>
                          ${tglText ? `<div class="text-muted" style="font-size:0.75rem;margin-top:2px;">📅 ${tglText}</div>` : ''}
                        </td>
                        <td>${p.petugas || '-'}</td>
                        <td><span class="tag-amber">${p.keterlambatan ?? 0} Siswa</span></td>
                        <td style="max-width:240px;">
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

  // Event Import Word ke Catatan Kejadian
  let importedWordName = '';
  const btnImport = container.querySelector('#btn-trigger-import-word-piket');
  const fileInput = container.querySelector('#input-import-word-piket');
  const textareaKejadian = container.querySelector('#piket-textarea-kejadian');
  const statusEl = container.querySelector('#piket-word-status');

  if (btnImport && fileInput && textareaKejadian) {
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

  // Event Simpan Catatan Piket (menyimpan hari, tanggal, nama petugas, dan username akun penginput)
  const form = container.querySelector('#form-piket');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const tglInput = String(fd.get('tanggal') || todayIso);
      const namaHari = tglInput
        ? new Date(`${tglInput}T08:00:00`).toLocaleDateString('id-ID', { weekday: 'long' })
        : hariIni;

      updateState((st) => {
        if (!Array.isArray(st.piket)) st.piket = [];
        st.piket.unshift({
          id: Date.now(),
          hari: namaHari,
          tanggal: tglInput,
          petugas: activeAccount.name,
          petugasUsername: activeAccount.username || '',
          keterlambatan: Number(fd.get('keterlambatan') || 0),
          kejadian: fd.get('kejadian'),
          sumberWord: importedWordName || ''
        });
      }, `Catatan piket (${namaHari}, ${tglInput}) tersimpan`);
      render(container);
    };
  }
}