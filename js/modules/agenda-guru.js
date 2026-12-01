import { getState, updateState } from '../store.js';

export const meta = {
  id: 'agenda-guru',
  title: 'Agenda Guru',
  icon: '📘',
  category: 'akademik',
  getBadge: (s) => `${s.agendaGuru.length} Jurnal Aktif`
};

export function render(container) {
  const s = getState();
  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-agenda" class="sub-card">
        <h3>Input Jurnal Mengajar</h3>
        <div class="form-group mt-4"><label>Nama Guru</label><input type="text" name="guru" value="${s.user.name}" required /></div>
        <div class="form-group"><label>Mata Pelajaran</label><input type="text" name="mapel" required placeholder="Contoh: Matematika Terapan" /></div>
        <div class="form-group"><label>Kelas</label><input type="text" name="kelas" required placeholder="Contoh: XI RPL" /></div>
        <div class="form-group"><label>Materi Pokok</label><input type="text" name="materi" required /></div>
        <button type="submit" class="btn btn-primary w-full">Simpan Jurnal</button>
      </form>
      <div class="sub-card">
        <h3>Rekap Jurnal KBM Harian</h3>
        <table class="data-table mt-4">
          <thead><tr><th>Guru</th><th>Mapel & Kelas</th><th>Materi</th><th>Status</th></tr></thead>
          <tbody>
            ${s.agendaGuru.map((a) => `
              <tr>
                <td>${a.guru}</td>
                <td><strong>${a.mapel}</strong><br><small class="text-muted">${a.kelas}</small></td>
                <td>${a.materi}</td>
                <td><button class="btn btn-amber-soft" data-toggle="${a.id}">${a.status}</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-agenda').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    updateState((st) => {
      st.agendaGuru.unshift({
        id: Date.now(), guru: fd.get('guru'), mapel: fd.get('mapel'),
        kelas: fd.get('kelas'), materi: fd.get('materi'), status: 'Selesai'
      });
    }, 'Jurnal guru tersimpan');
    render(container);
  };

  container.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.toggle);
      updateState((st) => {
        const row = st.agendaGuru.find((x) => x.id === id);
        if (row) row.status = row.status === 'Selesai' ? 'Berlangsung' : 'Selesai';
      }, 'Status jurnal diperbarui');
      render(container);
    };
  });
}