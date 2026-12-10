import { getState, updateState, isAdmin } from '../store.js?v=20';

export const meta = {
  id: 'rapat',
  title: 'Rapat',
  icon: '🎙️',
  category: 'manajemen',
  getBadge: (s) => `${Array.isArray(s?.rapat) ? s.rapat.length : 0} Notulensi`
};

// Cek apakah akun yang login adalah Admin, Kepala Sekolah, atau Wakasek
function canManageRapat(account) {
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

function formatTanggalRapat(rawTgl) {
  const str = String(rawTgl || '').trim();
  if (!str) return '-';
  if (str.includes('T')) return str.slice(0, 10);
  return str;
}

// Konversi & Download Hasil Keputusan & Tindak Lanjut Rapat ke File Microsoft Word (.doc)
function downloadNotulensiWord(rapatItem) {
  const esc = (val) =>
    String(val ?? '-')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const tglClean = formatTanggalRapat(rapatItem.tanggal);
  const isiKeputusan = esc(rapatItem.notulensi || '').replace(/\n/g, '<br/>');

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
        .box-notulensi { border: 1px solid #333; padding: 12px 14px; min-height: 200px; background: #fafafa; }
        .ttd { width: 100%; margin-top: 36px; }
        .ttd td { width: 50%; text-align: center; vertical-align: top; }
      </style>
    </head>
    <body>
      <div class="kop">
        <h2>SMK PLUS AN-NUUR KECAMATAN SUKARAME</h2>
        <p>Notulensi, Keputusan &amp; Tindak Lanjut Rapat Sekolah — Tahun Pelajaran 2026/2027</p>
      </div>

      <div class="judul">NOTULENSI &amp; KEPUTUSAN RAPAT</div>

      <table class="meta">
        <tr><td width="170"><strong>Agenda Rapat</strong></td><td width="15">:</td><td>${esc(rapatItem.judul)}</td></tr>
        <tr><td><strong>Tanggal Rapat</strong></td><td>:</td><td>${esc(tglClean)}</td></tr>
        <tr><td><strong>Pimpinan Rapat</strong></td><td>:</td><td>${esc(rapatItem.pimpinan || 'Kepala SMK Plus An-Nuur')}</td></tr>
        <tr><td><strong>Dicatat Oleh</strong></td><td>:</td><td>${esc(rapatItem.pencatat || 'Pimpinan / Admin Sekolah')}</td></tr>
      </table>

      <p><strong>Keputusan / Tindak Lanjut Rapat:</strong></p>
      <div class="box-notulensi">${isiKeputusan}</div>

      <table class="ttd">
        <tr>
          <td>Notulis / Pencatat,<br/><br/><br/><br/><u>${esc(rapatItem.pencatat || 'Wakasek / Admin')}</u></td>
          <td>Sukarame, ${esc(tglClean)}<br/>Pimpinan Rapat<br/><br/><br/><br/><u>${esc(rapatItem.pimpinan || 'Kepala SMK Plus An-Nuur')}</u></td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeJudul = String(rapatItem.judul || 'Rapat').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40);
  const safeTgl = String(tglClean || 'Tanggal').replace(/[^0-9-]/g, '');
  a.href = url;
  a.download = `Notulensi_${safeJudul}_${safeTgl}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function render(container) {
  const s = getState();
  const activeAccount = s.currentUser || s.user || { name: 'Guru', role: 'guru' };
  const isAuthorized = canManageRapat(activeAccount);
  const disabledAttr = isAuthorized ? '' : 'disabled';
  const daftarRapat = Array.isArray(s.rapat) ? s.rapat : [];
  const todayIso = new Date().toISOString().slice(0, 10);

  container.innerHTML = `
    <div class="module-grid-2">
      <!-- FORM CATAT NOTULENSI RAPAT (KHUSUS ADMIN, KEPSEK, WAKASEK) -->
      <form id="form-rapat" class="sub-card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
          <h3 style="font-size:1rem;">Catat Notulensi Rapat</h3>
          ${isAuthorized
            ? '<span class="tag-emerald">🔓 Akses Pimpinan / Admin</span>'
            : '<span class="tag-amber">🔒 Mode Baca Saja (Guru)</span>'}
        </div>

        ${!isAuthorized ? `
          <div class="sub-card" style="margin-bottom:12px;border-color:rgba(251,191,36,0.45);background:rgba(245,158,11,0.10);">
            <strong style="color:var(--accent-secondary);font-size:0.84rem;">⛔ Akses Pengisian Terbatas</strong>
            <p class="text-muted" style="font-size:0.8rem;margin-top:4px;line-height:1.45;">
              Pengisian dan penghapusan notulensi rapat hanya dapat dilakukan oleh <strong>Kepala Sekolah</strong>, <strong>Wakasek</strong>, atau <strong>Administrator</strong>. Anda tetap dapat membaca dan mengunduh hasil keputusan rapat di panel sebelah.
            </p>
          </div>
        ` : ''}

        <div style="display:grid;grid-template-columns:2fr 1fr;gap:10px;">
          <div class="form-group">
            <label>Agenda Rapat</label>
            <input type="text" name="judul" placeholder="Contoh: Rapat Koordinasi PAS Ganjil" ${disabledAttr} required />
          </div>
          <div class="form-group">
            <label>Tanggal Rapat</label>
            <input type="date" name="tanggal" value="${todayIso}" ${disabledAttr} required />
          </div>
        </div>

        <div class="form-group">
          <label>Pimpinan Rapat</label>
          <input type="text" name="pimpinan" value="Kepala SMK Plus An-Nuur" ${disabledAttr} required />
        </div>

        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
            <label style="margin:0;">Keputusan / Tindak Lanjut</label>
            <div>
              <input type="file" id="input-import-word-rapat" accept=".docx,.doc,.txt" style="display:none;" ${disabledAttr} />
              <button type="button" class="btn btn-outline btn-sm" id="btn-trigger-import-word-rapat" ${disabledAttr} style="padding:3px 10px;font-size:0.75rem;">
                📄 Import Word (.docx)
              </button>
            </div>
          </div>
          <textarea name="notulensi" id="rapat-textarea-notulensi" rows="4" placeholder="Ketik poin keputusan & tindak lanjut rapat, atau klik 'Import Word' jika naskah sudah disimpan di Word..." ${disabledAttr} required></textarea>
          <small id="rapat-word-status" class="text-muted" style="display:block;margin-top:4px;font-size:0.74rem;">
            Bisa diketik langsung atau di-import dari file Word; hasilnya dapat diunduh kembali dalam format Word.
          </small>
        </div>

        <button type="submit" class="btn btn-primary w-full" ${disabledAttr}>
          ${isAuthorized ? 'Simpan Notulensi' : '🔒 Simpan Notulensi (Khusus Kepsek / Wakasek / Admin)'}
        </button>
      </form>

      <!-- ARSIP RAPAT (NOTULENSI + DOWNLOAD WORD + SINKRON TODO + HAPUS) -->
      <div class="sub-card">
        <h3 style="margin-bottom:10px;font-size:1rem;">Arsip Rapat (${daftarRapat.length})</h3>
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Agenda &amp; Tanggal</th>
                <th>Notulensi &amp; Download Word</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${daftarRapat.length === 0
                ? '<tr><td colspan="3" class="text-muted">Belum ada arsip notulensi rapat tersimpan.</td></tr>'
                : daftarRapat.map((r, idx) => `
                  <tr>
                    <td>
                      <strong>${r.judul || '-'}</strong>
                      <div class="text-muted" style="font-size:0.76rem;margin-top:2px;">
                        ${formatTanggalRapat(r.tanggal)} • ${r.pimpinan || '-'}
                      </div>
                    </td>
                    <td style="max-width:260px;">
                      <div style="white-space:pre-line;font-size:0.82rem;margin-bottom:6px;">${r.notulensi || '-'}</div>
                      ${r.sumberWord ? `<small style="color:#38bdf8;display:block;margin-bottom:4px;">📎 Sumber: ${r.sumberWord}</small>` : ''}
                      <button type="button" class="btn btn-outline btn-sm btn-download-word-rapat" data-ridx="${idx}" style="padding:3px 10px;font-size:0.74rem;">
                        📥 Download Word
                      </button>
                    </td>
                    <td>
                      ${isAuthorized ? `
                        <div style="display:flex;flex-direction:column;gap:6px;">
                          <button type="button" class="btn btn-outline btn-sm btn-rapat-todo" data-ridx="${idx}" style="white-space:nowrap;padding:4px 8px;font-size:0.74rem;">
                            + Jadikan Todo
                          </button>
                          <button type="button" class="btn btn-outline btn-sm btn-hapus-rapat" data-ridx="${idx}" style="white-space:nowrap;padding:4px 8px;font-size:0.74rem;color:#fb7185;border-color:rgba(251,113,133,0.45);">
                            🗑️ Hapus
                          </button>
                        </div>
                      ` : `<span class="badge-pill" style="font-size:0.72rem;">Arsip Publik</span>`}
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Event Import Word ke Keputusan / Tindak Lanjut
  let importedWordName = '';
  const btnImport = container.querySelector('#btn-trigger-import-word-rapat');
  const fileInput = container.querySelector('#input-import-word-rapat');
  const textareaNotulensi = container.querySelector('#rapat-textarea-notulensi');
  const statusEl = container.querySelector('#rapat-word-status');

  if (btnImport && fileInput && textareaNotulensi && isAuthorized) {
    btnImport.onclick = () => fileInput.click();
    fileInput.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (statusEl) statusEl.textContent = `⏳ Membaca isi file "${file.name}"...`;
      try {
        const text = await bacaTeksDariFileWord(file);
        if (text && text.trim().length > 0) {
          textareaNotulensi.value = text.trim();
          importedWordName = file.name;
          if (statusEl) {
            statusEl.style.color = '#34d399';
            statusEl.textContent = `✅ Berhasil import keputusan rapat dari "${file.name}"`;
          }
        } else if (statusEl) {
          statusEl.style.color = '#fbbf24';
          statusEl.textContent = `⚠️ File "${file.name}" kosong atau terenkripsi. Silakan ketik keputusan secara manual.`;
        }
      } catch (err) {
        console.warn('Gagal import Word rapat:', err);
        if (statusEl) {
          statusEl.style.color = '#fb7185';
          statusEl.textContent = '❌ Gagal membaca file Word. Pastikan format .docx atau ketik manual.';
        }
      }
    };
  }

  // Event Download Word per baris Arsip Rapat
  container.querySelectorAll('.btn-download-word-rapat').forEach((btn) => {
    btn.onclick = () => {
      const item = daftarRapat[Number(btn.dataset.ridx)];
      if (item) downloadNotulensiWord(item);
    };
  });

  // Event + Jadikan Todo (khusus Kepsek / Wakasek / Admin)
  container.querySelectorAll('.btn-rapat-todo').forEach((btn) => {
    btn.onclick = () => {
      if (!isAuthorized) return;
      const item = daftarRapat[Number(btn.dataset.ridx)];
      if (!item) return;
      updateState((st) => {
        if (!Array.isArray(st.todoDivisi)) st.todoDivisi = [];
        st.todoDivisi.unshift({
          id: Date.now(),
          tugas: `[Rapat: ${item.judul}] ${item.notulensi}`,
          prioritas: 'Tinggi',
          selesai: false
        });
      }, `Keputusan "${item.judul}" ditambahkan ke Todo Divisi`);
    };
  });

  // Event Hapus Arsip Rapat (khusus Kepsek / Wakasek / Admin)
  container.querySelectorAll('.btn-hapus-rapat').forEach((btn) => {
    btn.onclick = () => {
      if (!isAuthorized) {
        alert('Akses ditolak: Hanya Kepala Sekolah, Wakasek, atau Admin yang dapat menghapus arsip rapat.');
        return;
      }
      const idx = Number(btn.dataset.ridx);
      const item = daftarRapat[idx];
      if (!item) return;

      const konfirmasi = confirm(`Hapus arsip rapat "${item.judul || 'Tanpa Judul'}" (${formatTanggalRapat(item.tanggal)})?`);
      if (!konfirmasi) return;

      updateState((st) => {
        if (!Array.isArray(st.rapat)) st.rapat = [];
        if (item.id !== undefined && item.id !== null) {
          st.rapat = st.rapat.filter((r, i) => !(String(r.id) === String(item.id) && i === idx));
        } else {
          st.rapat.splice(idx, 1);
        }
      }, `Arsip rapat "${item.judul}" berhasil dihapus`);
      render(container);
    };
  });

  // Event Simpan Notulensi Rapat
  const form = container.querySelector('#form-rapat');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!isAuthorized) {
        alert('Akses ditolak: Hanya Kepala Sekolah, Wakasek, atau Admin yang dapat mencatat notulensi rapat.');
        return;
      }
      const fd = new FormData(e.target);
      updateState((st) => {
        if (!Array.isArray(st.rapat)) st.rapat = [];
        st.rapat.unshift({
          id: Date.now(),
          judul: fd.get('judul'),
          tanggal: fd.get('tanggal') || todayIso,
          pimpinan: fd.get('pimpinan'),
          pencatat: activeAccount.name,
          notulensi: fd.get('notulensi'),
          sumberWord: importedWordName || ''
        });
      }, 'Notulensi rapat tersimpan & siap diunduh ke Word');
      render(container);
    };
  }
}