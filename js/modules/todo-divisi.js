import { getState, updateState } from '../store.js?v=20';

export const meta = {
  id: 'todo-divisi',
  title: 'Todo Divisi',
  icon: '☑️',
  category: 'administrasi',
  getBadge: (s) => `${(Array.isArray(s?.todoDivisi) ? s.todoDivisi : []).filter((t) => !t.selesai).length} Tugas Aktif`
};

export function render(container) {
  const s = getState();
  const listTodo = Array.isArray(s.todoDivisi) ? s.todoDivisi : [];

  container.innerHTML = `
    <div class="module-grid-2">
      <form id="form-todo" class="sub-card">
        <h3>Tambah Tugas Divisi</h3>
        <div class="form-group mt-4"><label>Nama Tugas</label><input type="text" name="tugas" required placeholder="Contoh: Audit Kwitansi ATK" /></div>
        <div class="form-group"><label>Prioritas</label><select name="prioritas"><option>Tinggi</option><option>Sedang</option><option>Rendah</option></select></div>
        <button type="submit" class="btn btn-primary w-full">Tambah Tugas</button>
      </form>
      <div class="sub-card">
        <h3>Daftar Tugas Divisi Keuangan &amp; TU (${listTodo.length})</h3>
        <table class="data-table mt-4">
          <thead><tr><th>Status</th><th>Tugas</th><th>Prioritas</th><th>Aksi</th></tr></thead>
          <tbody>
            ${listTodo.length === 0
              ? '<tr><td colspan="4" class="text-muted">Belum ada daftar tugas divisi tercatat.</td></tr>'
              : listTodo.map((t) => `
              <tr>
                <td><input type="checkbox" ${t.selesai ? 'checked' : ''} data-check="${t.id}" style="width:auto" /></td>
                <td style="${t.selesai ? 'text-decoration:line-through;opacity:.6' : ''}"><strong>${t.tugas}</strong></td>
                <td><span class="tag-amber">${t.prioritas}</span></td>
                <td><button class="btn btn-danger" data-del="${t.id}">Hapus</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  container.querySelector('#form-todo').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    updateState((st) => {
      if (!Array.isArray(st.todoDivisi)) st.todoDivisi = [];
      st.todoDivisi.unshift({ id: Date.now(), tugas: fd.get('tugas'), prioritas: fd.get('prioritas'), selesai: false });
    }, 'Tugas divisi ditambahkan');
    render(container);
  };

  container.querySelectorAll('[data-check]').forEach((cb) => {
    cb.onchange = () => {
      const id = Number(cb.dataset.check);
      updateState((st) => {
        const item = st.todoDivisi.find((x) => x.id === id);
        if (item) item.selesai = cb.checked;
      }, 'Status tugas diperbarui');
      render(container);
    };
  });

  container.querySelectorAll('[data-del]').forEach((btn) => {
    btn.onclick = () => {
      const id = Number(btn.dataset.del);
      updateState((st) => { st.todoDivisi = st.todoDivisi.filter((x) => x.id !== id); }, 'Tugas dihapus');
      render(container);
    };
  });
}