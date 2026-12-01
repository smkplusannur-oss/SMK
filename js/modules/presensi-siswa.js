import { getState, updateState } from '../store.js';

export function calcPresensiPct(s) {
  const total = s.presensiSiswa.reduce((acc, r) => acc + Number(r.total), 0);
  const hadir = s.presensiSiswa.reduce((acc, r) => acc + Number(r.hadir), 0);
  return total ? ((hadir / total) * 100).toFixed(1) : '100.0';
}

export const meta = {
  id: 'presensi-siswa',
  title: 'Presensi Siswa',
  icon: '✅',
  category: 'akademik',
  getBadge: (s) => `${calcPresensiPct(s)}% Hadir Hari Ini`
};

export function render(container) {
  const s = getState();
  container.innerHTML = `
    <div class="sub-card">
      <div class="carousel-top">
        <h3>Rekapitulasi Kehadiran Per Kelas (Real-Time ke Widget Status)</h3>
        <span class="tag-emerald">Rata-rata Kehadiran: ${calcPresensiPct(s)}%</span>
      </div>
      <table class="data-table mt-4">
        <thead><tr><th>Kelas</th><th>Total Siswa</th><th>Hadir</th><th>Sakit</th><th>Izin</th><th>Alpa</th><th>Aksi Cepat</th></tr></thead>
        <tbody>
          ${s.presensiSiswa.map((r) => `
            <tr>
              <td><strong>${r.kelas}</strong></td>
              <td>${r.total}</td>
              <td><strong style="color:var(--accent-primary)">${r.hadir}</strong></td>
              <td>${r.sakit}</td>
              <td>${r.izin}</td>
              <td>${r.alpa}</td>
              <td>
                <button class="btn btn-outline" data-act="hadir" data-id="${r.id}">+ Hadir</button>
                <button class="btn btn-danger" data-act="sakit" data-id="${r.id}">+ Sakit</button>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

  container.querySelectorAll('[data-act]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.id);
      const act = btn.dataset.act;
      updateState((st) => {
        const row = st.presensiSiswa.find((x) => x.id === id);
        if (!row) return;
        if (act === 'hadir' && row.hadir < row.total) {
          row.hadir++;
          if (row.sakit > 0) row.sakit--;
        } else if (act === 'sakit' && row.hadir > 0) {
          row.hadir--;
          row.sakit++;
        }
      }, 'Persentase kehadiran diperbarui');
      render(container);
    };
  });
}