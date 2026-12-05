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

export function getAllSiswaGrouped() {
  const s = getState();
  const list = Array.isArray(s.dataSiswa) ? s.dataSiswa : [];
  const grouped = {};
  list.forEach((row) => {
    const k = String(row.kelas || '').trim();
    if (!k) return;
    if (!grouped[k]) grouped[k] = [];
    grouped[k].push({
      id: row.id,
      kelas: k,
      nama: row.nama,
      jk: row.jk,
      status: row.status || 'Aktif'
    });
  });
  return grouped;
}