import { getState } from './store.js?v=20';

export function getSiswaByKelas(kelasKode) {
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
      jk: String(row.jk || 'L').trim().toUpperCase(),
      status: row.status || 'Aktif'
    }));
}