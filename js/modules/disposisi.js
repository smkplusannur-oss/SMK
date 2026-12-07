import { getState, updateState, isAdmin } from '../store.js?v=20';

export const meta = {
  id: 'disposisi',
  title: 'Disposisi',
  icon: '📨',
  category: 'manajemen',
  getBadge: (s) => `${Array.isArray(s?.disposisi) ? s.disposisi.length : 0} Surat`
};

// Cek apakah akun adalah Admin, Kepala Sekolah, atau Wakasek
function canManageDisposisi(account) {
  if (isAdmin()) return true;
  const role = String(account?.role || '').trim().toLowerCase();
  const jabatan = String(account?.jabatan || '').trim().toLowerCase();

  if (role === 'admin' || role === 'kepsek' || role === 'wakasek') return true;
  if (jabatan.includes('kepala sekolah') || jabatan.includes('wakasek') || jabatan.includes('wakil kepala') || jabatan.includes('admin')) {
    return true;
  }
  return false;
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

// Konversi & Unduh Lembar Disposisi Surat menjadi File Microsoft Word (.doc)
function unduhDisposisiWord(dispItem) {
  const esc = (val) =>
    String(val ?? '-')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const perihalHtml = esc(dispItem.perihal || '').replace(/\n/g, '<br/>');
  const tglSurat = dispItem.tanggal || new Date().toISOString().slice(0, 10);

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
        table.meta td { padding: 5px 8px; border: 1px solid #333; vertical-align: top; }
        .box-isi { border: 1px solid #333; padding: 12px 14px; min-height: 160px; background: #fafafa; }
        .ttd { width: 100%; margin-top: 36px; }
        .ttd td { width: 50%; text-align: center; vertical-align: top; }
      </style>
    </head>
    <body>
      <div class="kop">
        <h2>SMK PLUS AN-NUUR KECAMATAN SUKARAME</h2>
        <p>Lembar Disposisi Surat Masuk &amp; Instruksi Pimpinan — Tahun Pelajaran 2026/2027</p>
      </div>

      <div class="judul">LEMBAR DISPOSISI SURAT</div>

      <table class="meta">
        <tr><td width="180"><strong>Nomor Surat</strong></td><td>${esc(dispItem.nomor)}</td></tr>
        <tr><td><strong>Tanggal Disposisi</strong></td><td>${esc(tglSurat)}</td></tr>
        <tr><td><strong>Asal / Pengirim Surat</strong></td><td>${esc(dispItem.pengirim)}</td></tr>
        <tr><td><strong>Diteruskan Kepada</strong></td><td><strong>${esc(dispItem.tujuan)}</strong></td></tr>
        <tr><td><strong>Status Tindak Lanjut</strong></td><td>${esc(dispItem.status || 'Ditindaklanjuti')}</td></tr>
        <tr><td><strong>Pemberi Disposisi</strong></td><td>${esc(dispItem.pembuat || 'Kepala Sekolah / Wakasek')}</td></tr>
      </table>

      <p><strong>Perihal &amp; Isi Instruksi Disposisi:</strong></p>
      <div class="box-isi">${perihalHtml}</div>

      <table class="ttd">
        <tr>
          <td>Penerima Disposisi,<br/>(${esc(dispItem.tujuan)})<br/><br/><br/><br/>_______________________</td>
          <td>Sukarame, ${esc(tglSurat)}<br/>Kepala Sekolah / Wakasek<br/><br/><br/><br/><u>${esc(dispItem.pembuat || 'Hj. Siti Muzdalifah, S.Pd.I')}</u></td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeNo = String(dispItem.nomor || 'Disposisi').replace(/[^a-zA-Z0-9_-]+/g, '_');
  a.href = url;
  a.download = `Lembar_Disposisi_${safeNo}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function render(container) {
  const s = getState();
  const activeAccount = s.currentUser || s.user || { name: 'Guru', role: 'guru' };
  const isAuthorized = canManageDisposisi(activeAccount);
  const disabledAttr = isAuthorized ? '' : 'disabled';
  const daftarDisposisi = Array.isArray(s.disposisi) ? s.disposisi : [];
  const todayIso = new Date().toISOString().slice(0, 10);
  const nextNum = String(daftarDisposisi.length + 46).padStart(3, '0');

  container.innerHTML = `
    <div class="module-grid-2">
      <!-- FORM BUAT LEMBAR DISPOSISI (KHUSUS WAKASEK, KEPSEK, ADMIN) -->
      <form id="form-disposisi" class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Buat Lembar Disposisi</h3>
          ${isAuthorized
            ? '<span class="tag-emerald">🔓 Akses Pimpinan / Admin</span>'
            : '<span class="tag-amber">🔒 Mode Baca Saja (Guru)</span>'}
        </div>

        ${!isAuthorized ? `
          <div class="sub-card" style="margin-bottom:12px;border-color:rgba(251,191,36,0.45);background:rgba(245,158,11,0.10);">
            <strong style="color:var(--accent-secondary);font-size:0.84rem;">⛔ Akses Pembuatan Disposisi Terbatas</strong>
            <p class="text-muted" style="font-size:0.8rem;margin-top:4px;line-height:1.45;">
              Pembuatan dan pengelolaan disposisi surat hanya dapat dilakukan oleh <strong>Wakasek</strong>, <strong>Kepala Sekolah</strong>, atau <strong>Administrator</strong>. Anda tetap dapat melihat dan mengunduh lembar disposisi di panel sebelah.
            </p>
          </div>
        ` : ''}

        <div style="display:grid;grid-template-columns:2fr 1fr;gap:10px;">
          <div class="form-group">
            <label>Nomor Surat</label>
            <input type="text" name="nomor" value="${nextNum}/SMK-AN/XII/2026" ${disabledAttr} required />
          </div>
          <div class="form-group">
            <label>Tanggal</label>
            <input type="date" name="tanggal" value="${todayIso}" ${disabledAttr} required />
          </div>
        </div>

        <div class="form-group">
          <label>Pengirim</label>
          <input type="text" name="pengirim" placeholder="Contoh: Dinas Pendidikan Prov. Jabar" ${disabledAttr} required />
        </div>

        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
            <label style="margin:0;">Perihal / Isi Disposisi</label>
            <div>
              <input type="file" id="input-import-word-disposisi" accept=".docx,.doc,.txt" style="display:none;" ${disabledAttr} />
              <button type="button" class="btn btn-outline btn-sm" id="btn-trigger-import-word-disposisi" ${disabledAttr} style="padding:3px 10px;font-size:0.75rem;">
                📄 Import Word (.docx)
              </button>
            </div>
          </div>
          <textarea name="perihal" id="disposisi-textarea-perihal" rows="3" placeholder="Ketik perihal surat & instruksi disposisi, atau klik 'Import Word' jika naskah disimpan di Word..." ${disabledAttr} required></textarea>
          <small id="disposisi-word-status" class="text-muted" style="display:block;margin-top:4px;font-size:0.74rem;">
            Bisa diketik langsung atau di-import dari file Word; hasilnya bisa diunduh sebagai Lembar Disposisi Word.
          </small>
        </div>

        <div class="form-group">
          <label>Tujuan Disposisi</label>
          <select name="tujuan" ${disabledAttr}>
            <option value="Divisi Keuangan">Divisi Keuangan</option>
            <option value="Wakasek Kurikulum">Wakasek Kurikulum</option>
            <option value="Wakasek Kesiswaan">Wakasek Kesiswaan</option>
            <option value="Wakasek Hubungan Industri">Wakasek Hubungan Industri</option>
            <option value="Tata Usaha & Operator">Tata Usaha &amp; Operator</option>
            <option value="Seluruh Wali Kelas">Seluruh Wali Kelas</option>
          </select>
        </div>

        <button type="submit" class="btn btn-primary w-full" ${disabledAttr}>
          ${isAuthorized ? 'Kirim Disposisi' : '🔒 Kirim Disposisi (Khusus Wakasek / Kepsek / Admin)'}
        </button>
      </form>

      <!-- ARSIP DISPOSISI SURAT + UNDUH WORD -->
      <div class="sub-card">
        <h3 style="margin-bottom:10px;font-size:1rem;">Arsip Disposisi Surat (${daftarDisposisi.length})</h3>
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>No. Surat</th>
                <th>Pengirim &amp; Perihal</th>
                <th>Tujuan</th>
                <th>Status</th>
                <th>Unduh Word</th>
              </tr>
            </thead>
            <tbody>
              ${daftarDisposisi.length === 0
                ? '<tr><td colspan="5" class="text-muted">Belum ada arsip disposisi surat tercatat.</td></tr>'
                : daftarDisposisi.map((d, idx) => `
                  <tr>
                    <td style="white-space:nowrap;">
                      <strong>${d.nomor || '-'}</strong>
                      ${d.tanggal ? `<div class="text-muted" style="font-size:0.74rem;">${d.tanggal}</div>` : ''}
                    </td>
                    <td style="max-width:240px;">
                      <strong>${d.pengirim || '-'}</strong>
                      <div class="text-muted" style="white-space:pre-line;font-size:0.8rem;margin-top:2px;">${d.perihal || '-'}</div>
                      ${d.sumberWord ? `<small style="color:#38bdf8;display:block;">📎 Sumber: ${d.sumberWord}</small>` : ''}
                    </td>
                    <td>${d.tujuan || '-'}</td>
                    <td>
                      <span class="tag-emerald">${d.status || 'Ditindaklanjuti'}</span>
                      ${isAuthorized ? `
                        <div style="margin-top:6px;">
                          <button type="button" class="btn btn-outline btn-sm btn-hapus-disposisi" data-didx="${idx}" style="padding:2px 8px;font-size:0.72rem;color:#fb7185;border-color:rgba(251,113,133,0.45);">
                            🗑️ Hapus
                          </button>
                        </div>
                      ` : ''}
                    </td>
                    <td>
                      <button type="button" class="btn btn-outline btn-sm btn-unduh-word-disposisi" data-didx="${idx}" style="white-space:nowrap;padding:4px 10px;font-size:0.75rem;">
                        📥 Unduh Word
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

  // Event Import Word ke Perihal / Isi Disposisi
  let importedWordName = '';
  const btnImport = container.querySelector('#btn-trigger-import-word-disposisi');
  const fileInput = container.querySelector('#input-import-word-disposisi');
  const textareaPerihal = container.querySelector('#disposisi-textarea-perihal');
  const statusEl = container.querySelector('#disposisi-word-status');

  if (btnImport && fileInput && textareaPerihal && isAuthorized) {
    btnImport.onclick = () => fileInput.click();
    fileInput.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (statusEl) statusEl.textContent = `⏳ Membaca isi file "${file.name}"...`;
      try {
        const text = await bacaTeksDariFileWord(file);
        if (text && text.trim().length > 0) {
          textareaPerihal.value = text.trim();
          importedWordName = file.name;
          if (statusEl) {
            statusEl.style.color = '#34d399';
            statusEl.textContent = `✅ Berhasil import isi disposisi dari "${file.name}"`;
          }
        } else if (statusEl) {
          statusEl.style.color = '#fbbf24';
          statusEl.textContent = `⚠️ File "${file.name}" kosong atau terenkripsi. Silakan ketik perihal secara manual.`;
        }
      } catch (err) {
        console.warn('Gagal import Word disposisi:', err);
        if (statusEl) {
          statusEl.style.color = '#fb7185';
          statusEl.textContent = '❌ Gagal membaca file Word. Pastikan format .docx atau ketik manual.';
        }
      }
    };
  }

  // Event Unduh Word per baris Arsip Disposisi
  container.querySelectorAll('.btn-unduh-word-disposisi').forEach((btn) => {
    btn.onclick = () => {
      const item = daftarDisposisi[Number(btn.dataset.didx)];
      if (item) unduhDisposisiWord(item);
    };
  });

  // Event Hapus Arsip Disposisi (khusus Wakasek / Kepsek / Admin)
  container.querySelectorAll('.btn-hapus-disposisi').forEach((btn) => {
    btn.onclick = () => {
      if (!isAuthorized) return;
      const idx = Number(btn.dataset.didx);
      const item = daftarDisposisi[idx];
      if (!item) return;
      if (!confirm(`Hapus arsip disposisi nomor "${item.nomor}"?`)) return;
      updateState((st) => {
        if (!Array.isArray(st.disposisi)) st.disposisi = [];
        st.disposisi.splice(idx, 1);
      }, `Disposisi "${item.nomor}" berhasil dihapus`);
      render(container);
    };
  });

  // Event Kirim Disposisi
  const form = container.querySelector('#form-disposisi');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!isAuthorized) {
        alert('Akses ditolak: Hanya Wakasek, Kepala Sekolah, atau Admin yang dapat membuat lembar disposisi.');
        return;
      }
      const fd = new FormData(e.target);
      updateState((st) => {
        if (!Array.isArray(st.disposisi)) st.disposisi = [];
        st.disposisi.unshift({
          id: Date.now(),
          nomor: fd.get('nomor'),
          tanggal: fd.get('tanggal') || todayIso,
          pengirim: fd.get('pengirim'),
          perihal: fd.get('perihal'),
          tujuan: fd.get('tujuan'),
          pembuat: activeAccount.name,
          sumberWord: importedWordName || '',
          status: 'Ditindaklanjuti'
        });
      }, 'Lembar disposisi berhasil dikirim & siap diunduh ke Word');
      render(container);
    };
  }
}