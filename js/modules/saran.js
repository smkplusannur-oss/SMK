import { getState, updateState, isAdmin } from '../store.js?v=20';

export const meta = {
  id: 'saran',
  title: 'Saran',
  icon: '💬',
  category: 'operasional',
  getBadge: (s) => `${Array.isArray(s?.saran) ? s.saran.length : 0} Aspirasi`
};

// Cek apakah akun dapat memberikan tanggapan tindak lanjut (Admin / Kepsek / Wakasek)
function canReplySaran(account) {
  if (isAdmin()) return true;
  const role = String(account?.role || '').trim().toLowerCase();
  const jabatan = String(account?.jabatan || '').trim().toLowerCase();
  if (role === 'admin' || role === 'kepsek' || role === 'wakasek') return true;
  if (jabatan.includes('kepala sekolah') || jabatan.includes('wakasek') || jabatan.includes('wakil kepala')) return true;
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

// Konversi & Download Aspirasi / Saran ke File Microsoft Word (.doc)
function downloadSaranWord(saranItem) {
  const esc = (val) =>
    String(val ?? '-')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const isiSaranHtml = esc(saranItem.isi || '').replace(/\n/g, '<br/>');
  const balasanHtml = esc(saranItem.balasan || 'Belum ada tanggapan resmi.').replace(/\n/g, '<br/>');
  const tglText = saranItem.tanggal || new Date().toISOString().slice(0, 10);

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
        .box-isi { border: 1px solid #333; padding: 12px 14px; min-height: 130px; background: #fafafa; margin-bottom: 14px; }
        .box-balasan { border: 1px solid #333; padding: 10px 14px; min-height: 80px; background: #f3f7f5; }
        .ttd { width: 100%; margin-top: 36px; }
        .ttd td { width: 50%; text-align: center; vertical-align: top; }
      </style>
    </head>
    <body>
      <div class="kop">
        <h2>SMK PLUS AN-NUUR KECAMATAN SUKARAME</h2>
        <p>Lembar Aspirasi, Masukan &amp; Tindak Lanjut Sekolah — Tahun Pelajaran 2026/2027</p>
      </div>

      <div class="judul">DOKUMEN SARAN &amp; ASPIRASI</div>

      <table class="meta">
        <tr><td width="170"><strong>Nama Pengirim</strong></td><td width="15">:</td><td>${esc(saranItem.pengirim)}</td></tr>
        <tr><td><strong>Kategori</strong></td><td>:</td><td>${esc(saranItem.kategori || 'Umum')}</td></tr>
        <tr><td><strong>Tanggal Kirim</strong></td><td>:</td><td>${esc(tglText)}</td></tr>
      </table>

      <p><strong>Isi Masukan / Aspirasi:</strong></p>
      <div class="box-isi">${isiSaranHtml}</div>

      <p><strong>Tanggapan &amp; Tindak Lanjut Pimpinan:</strong></p>
      <div class="box-balasan">${balasanHtml}</div>

      <table class="ttd">
        <tr>
          <td>Mengetahui,<br/>Kepala Sekolah<br/><br/><br/><br/><u>Hj. Siti Muzdalifah, S.Pd.I</u></td>
          <td>Sukarame, ${esc(tglText)}<br/>Pengirim Aspirasi<br/><br/><br/><br/><u>${esc(saranItem.pengirim)}</u></td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safePengirim = String(saranItem.pengirim || 'Aspirasi').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 35);
  const safeTgl = String(tglText).replace(/[^0-9-]/g, '');
  a.href = url;
  a.download = `Saran_Aspirasi_${safePengirim}_${safeTgl}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function render(container) {
  const s = getState();
  const activeAccount = s.currentUser || s.user || { name: 'Pengirim', role: 'guru' };
  const canReply = canReplySaran(activeAccount);
  const daftarSaran = Array.isArray(s.saran) ? s.saran : [];
  const todayIso = new Date().toISOString().slice(0, 10);

  container.innerHTML = `
    <div class="module-grid-2">
      <!-- FORM KIRIM MASUKAN / ASPIRASI -->
      <form id="form-saran" class="sub-card">
        <h3 style="margin-bottom:12px;font-size:1rem;">Kirim Masukan / Aspirasi</h3>

        <div class="form-group">
          <label>Nama Pengirim</label>
          <input type="text" name="pengirim" value="${activeAccount.name}" required />
        </div>

        <div class="form-group">
          <label>Kategori</label>
          <select name="kategori">
            <option value="Sarana Prasarana">Sarana Prasarana</option>
            <option value="Kurikulum & Pembelajaran">Kurikulum &amp; Pembelajaran</option>
            <option value="Kesiswaan & Ekstrakurikuler">Kesiswaan &amp; Ekstrakurikuler</option>
            <option value="Layanan Tata Usaha">Layanan Tata Usaha</option>
          </select>
        </div>

        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
            <label style="margin:0;">Isi Saran</label>
            <div>
              <input type="file" id="input-import-word-saran" accept=".docx,.doc,.txt" style="display:none;" />
              <button type="button" class="btn btn-outline btn-sm" id="btn-trigger-import-word-saran" style="padding:3px 10px;font-size:0.75rem;">
                📄 Import Word (.docx)
              </button>
            </div>
          </div>
          <textarea name="isi" id="saran-textarea-isi" rows="4" placeholder="Sampaikan saran atau masukan Anda secara konstruktif, atau klik 'Import Word' jika naskah sudah ditulis di Word..." required></textarea>
          <small id="saran-word-status" class="text-muted" style="display:block;margin-top:4px;font-size:0.74rem;">
            Bisa diketik langsung atau di-import dari file Word; hasilnya bisa diunduh dalam format Word.
          </small>
        </div>

        <button type="submit" class="btn btn-primary w-full">Kirim Aspirasi</button>
      </form>

      <!-- KOTAK SARAN & TINDAK LANJUT + DOWNLOAD WORD -->
      <div class="sub-card">
        <h3 style="margin-bottom:10px;font-size:1rem;">Kotak Saran &amp; Tindak Lanjut (${daftarSaran.length})</h3>
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Pengirim</th>
                <th>Aspirasi</th>
                <th>Tanggapan</th>
                <th>Download Word</th>
              </tr>
            </thead>
            <tbody>
              ${daftarSaran.length === 0
                ? '<tr><td colspan="4" class="text-muted">Belum ada masukan atau aspirasi tercatat.</td></tr>'
                : daftarSaran.map((item, idx) => `
                  <tr>
                    <td>
                      <strong>${item.pengirim || '-'}</strong>
                      <div style="margin-top:3px;"><span class="tag-emerald">${item.kategori || 'Umum'}</span></div>
                      ${item.tanggal ? `<small class="text-muted" style="display:block;margin-top:2px;">${item.tanggal}</small>` : ''}
                    </td>
                    <td style="max-width:240px;">
                      <div style="white-space:pre-line;font-size:0.82rem;">${item.isi || '-'}</div>
                      ${item.sumberWord ? `<small style="color:#38bdf8;display:block;">📎 Sumber: ${item.sumberWord}</small>` : ''}
                    </td>
                    <td style="max-width:200px;">
                      <div style="font-size:0.8rem;margin-bottom:4px;">${item.balasan || '<span class="text-muted">Menunggu tindak lanjut</span>'}</div>
                      ${canReply ? `
                        <button type="button" class="btn btn-outline btn-sm btn-balas-saran" data-sidx="${idx}" style="padding:2px 8px;font-size:0.72rem;">
                          ✍️ Tanggapi
                        </button>
                      ` : ''}
                    </td>
                    <td>
                      <button type="button" class="btn btn-outline btn-sm btn-download-word-saran" data-sidx="${idx}" style="white-space:nowrap;padding:4px 10px;font-size:0.75rem;">
                        📥 Download Word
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

  // Event Import Word ke Isi Saran
  let importedWordName = '';
  const btnImport = container.querySelector('#btn-trigger-import-word-saran');
  const fileInput = container.querySelector('#input-import-word-saran');
  const textareaIsi = container.querySelector('#saran-textarea-isi');
  const statusEl = container.querySelector('#saran-word-status');

  if (btnImport && fileInput && textareaIsi) {
    btnImport.onclick = () => fileInput.click();
    fileInput.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (statusEl) statusEl.textContent = `⏳ Membaca isi file "${file.name}"...`;
      try {
        const text = await bacaTeksDariFileWord(file);
        if (text && text.trim().length > 0) {
          textareaIsi.value = text.trim();
          importedWordName = file.name;
          if (statusEl) {
            statusEl.style.color = '#34d399';
            statusEl.textContent = `✅ Berhasil import aspirasi dari "${file.name}"`;
          }
        } else if (statusEl) {
          statusEl.style.color = '#fbbf24';
          statusEl.textContent = `⚠️ File "${file.name}" kosong atau terenkripsi. Silakan ketik saran secara manual.`;
        }
      } catch (err) {
        console.warn('Gagal import Word saran:', err);
        if (statusEl) {
          statusEl.style.color = '#fb7185';
          statusEl.textContent = '❌ Gagal membaca file Word. Pastikan format .docx atau ketik manual.';
        }
      }
    };
  }

  // Event Download Word per baris Kotak Saran
  container.querySelectorAll('.btn-download-word-saran').forEach((btn) => {
    btn.onclick = () => {
      const item = daftarSaran[Number(btn.dataset.sidx)];
      if (item) downloadSaranWord(item);
    };
  });

  // Event Tanggapi Aspirasi (khusus Admin / Kepsek / Wakasek)
  container.querySelectorAll('.btn-balas-saran').forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.sidx);
      const item = daftarSaran[idx];
      if (!item) return;
      const tanggapanBaru = prompt(`Masukkan tanggapan / tindak lanjut untuk "${item.pengirim}":`, item.balasan || '');
      if (tanggapanBaru === null) return;
      updateState((st) => {
        if (st.saran[idx]) st.saran[idx].balasan = tanggapanBaru.trim() || 'Menunggu tindak lanjut';
      }, 'Tanggapan aspirasi berhasil disimpan');
      render(container);
    };
  });

  // Event Kirim Aspirasi
  const form = container.querySelector('#form-saran');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      updateState((st) => {
        if (!Array.isArray(st.saran)) st.saran = [];
        st.saran.unshift({
          id: Date.now(),
          tanggal: todayIso,
          pengirim: fd.get('pengirim'),
          kategori: fd.get('kategori'),
          isi: fd.get('isi'),
          sumberWord: importedWordName || '',
          balasan: 'Menunggu tindak lanjut'
        });
      }, 'Aspirasi berhasil dikirim & siap diunduh ke Word');
      render(container);
    };
  }
}