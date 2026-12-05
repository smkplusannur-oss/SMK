// =========================================================================
// DATABASE MASTER JADWAL PELAJARAN, 33 GURU, 19 KELAS & PIKET HARIAN
// SMK PLUS AN-NUUR — SEMESTER 1 TAHUN PELAJARAN 2026/2027
// =========================================================================

export const HARI_LIST = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];

export const DAFTAR_KELAS = [
  'X OTO', 'X TKJ A', 'X TKJ B', 'X LPKC', 'X BD A', 'X BD B',
  'XI TKR', 'XI TSM', 'XI TKJ A', 'XI TKJ B', 'XI LPKC', 'XI BD A', 'XI BD B',
  'XII TBSM', 'XII TKJ A', 'XII TKJ B', 'XII LPKC', 'XII BD A', 'XII BD B'
];

export const JAM_SLOT = {
  SENIN: [
    { jam: 1, waktu: '07.15 - 07.55', kegiatan: 'UPACARA BENDERA' },
    { jam: 2, waktu: '07.55 - 08.35' },
    { jam: 3, waktu: '08.35 - 09.15' },
    { jam: 4, waktu: '09.15 - 09.55' },
    { jam: 5, waktu: '10.15 - 10.55' },
    { jam: 6, waktu: '10.55 - 11.35' },
    { jam: 7, waktu: '12.15 - 12.50' },
    { jam: 8, waktu: '12.50 - 13.25' },
    { jam: 9, waktu: '13.25 - 14.00' },
    { jam: 10, waktu: '14.00 - 14.35' }
  ],
  SELASA: [
    { jam: 1, waktu: '07.15 - 07.55' },
    { jam: 2, waktu: '07.55 - 08.35' },
    { jam: 3, waktu: '08.35 - 09.15' },
    { jam: 4, waktu: '09.15 - 09.55' },
    { jam: 5, waktu: '10.15 - 10.55' },
    { jam: 6, waktu: '10.55 - 11.35' },
    { jam: 7, waktu: '12.15 - 12.50' },
    { jam: 8, waktu: '12.50 - 13.25' },
    { jam: 9, waktu: '13.25 - 14.00' },
    { jam: 10, waktu: '14.00 - 14.35' }
  ],
  RABU: [
    { jam: 1, waktu: '07.15 - 07.55' },
    { jam: 2, waktu: '07.55 - 08.35' },
    { jam: 3, waktu: '08.35 - 09.15' },
    { jam: 4, waktu: '09.15 - 09.55' },
    { jam: 5, waktu: '10.15 - 10.55' },
    { jam: 6, waktu: '10.55 - 11.35' },
    { jam: 7, waktu: '12.15 - 12.50' },
    { jam: 8, waktu: '12.50 - 13.25' },
    { jam: 9, waktu: '13.25 - 14.00' },
    { jam: 10, waktu: '14.00 - 14.35' }
  ],
  KAMIS: [
    { jam: 1, waktu: '07.15 - 07.55' },
    { jam: 2, waktu: '07.55 - 08.35' },
    { jam: 3, waktu: '08.35 - 09.15' },
    { jam: 4, waktu: '09.15 - 09.55' },
    { jam: 5, waktu: '10.15 - 10.55' },
    { jam: 6, waktu: '10.55 - 11.35' },
    { jam: 7, waktu: '12.15 - 12.50' },
    { jam: 8, waktu: '12.50 - 13.25' },
    { jam: 9, waktu: '13.25 - 14.00' },
    { jam: 10, waktu: '14.00 - 14.35' }
  ],
  JUMAT: [
    { jam: 1, waktu: '07.15 - 07.55', kegiatan: 'PEMBIASAAN SHOLAT DHUHA & TADARUS' },
    { jam: 2, waktu: '07.55 - 08.35' },
    { jam: 3, waktu: '08.35 - 09.15' },
    { jam: 4, waktu: '09.15 - 09.55' },
    { jam: 5, waktu: '10.15 - 10.55' },
    { jam: 6, waktu: '10.55 - 11.35' }
  ],
  SABTU: [
    { jam: 1, waktu: '07.15 - 07.55', kegiatan: 'CERAMAH UMUM / KEAGAMAAN' },
    { jam: 2, waktu: '07.55 - 08.35' },
    { jam: 3, waktu: '08.35 - 09.15' },
    { jam: 4, waktu: '09.15 - 09.55' },
    { jam: 5, waktu: '10.15 - 10.55' },
    { jam: 6, waktu: '10.55 - 11.35' },
    { jam: 7, waktu: '12.15 - 12.50' },
    { jam: 8, waktu: '12.50 - 13.25' }
  ]
};

export const MASTER_GURU = [
  { no: 1, nama: 'KH. Yusuf Bahar', jabatan: 'Pembina / Ceramah Umum', username: 'yusufbahar', kodeList: ['A'], mapel: { A: 'Ceramah Umum' } },
  { no: 2, nama: 'Hj. Siti Muzdalifah, S.Pd.I', jabatan: 'Kepala Sekolah', username: 'sitimuzdalifah', kodeList: ['B'], mapel: { B: 'Pendidikan Agama Islam' } },
  { no: 3, nama: 'Lia Narliani, S.Sos', jabatan: 'Wakasek Hubungan Industri & Wali Kelas XI TKJ B', username: 'lianarliani', kodeList: ['C'], mapel: { C: 'Pendidikan Pancasila' } },
  { no: 4, nama: 'Kiki, SE', jabatan: 'Kepala Jurusan Bisnis Manajemen & Wali Kelas X BD A', username: 'kiki', kodeList: ['D1', 'D2'], mapel: { D1: 'Dasar Pemasaran', D2: 'Konsentrasi Bisnis Digital' } },
  { no: 5, nama: 'Nuryanti Lestari, S.Pd', jabatan: 'Wali Kelas XI TKJ A', username: 'nuryanti', kodeList: ['E'], mapel: { E: 'Bahasa Indonesia' } },
  { no: 6, nama: 'A. Rahman Setia Nugraha, S.Pd', jabatan: 'Wakasek Kurikulum', username: 'rahman', kodeList: ['F1', 'F2'], mapel: { F1: 'Konsentrasi Keahlian TKJ', F2: 'Mapel Pilihan TKJ' } },
  { no: 7, nama: 'Acep Ridwan, S.Pd', jabatan: 'Wakasek Kesiswaan', username: 'acepridwan', kodeList: ['G'], mapel: { G: 'PJOK' } },
  { no: 8, nama: 'Hendra, S.T', jabatan: 'Kepala Jurusan Teknik Otomotif', username: 'hendra', kodeList: ['H1', 'H2'], mapel: { H1: 'Konsentrasi Keahlian TKR', H2: 'Mapel Pilihan TKR' } },
  { no: 9, nama: 'Siti Paridah, S.Pd', jabatan: 'Guru Mapel', username: 'sitiparidah', kodeList: ['I'], mapel: { I: 'Matematika' } },
  { no: 10, nama: 'Drs. A. Saepuloh', jabatan: 'Guru Mapel', username: 'saepuloh', kodeList: ['J'], mapel: { J: 'Sejarah' } },
  { no: 11, nama: 'Dra. Neneng Suryani', jabatan: 'Guru Mapel', username: 'nenengsuryani', kodeList: ['K'], mapel: { K: 'Seni Budaya' } },
  { no: 12, nama: 'Euis Kartika, S.Pd', jabatan: 'Wali Kelas X TKJ A', username: 'euiskartika', kodeList: ['L'], mapel: { L: 'Bahasa Inggris' } },
  { no: 13, nama: 'Rina Marlina, S.Pd', jabatan: 'Wali Kelas X BD B', username: 'rinamarlina', kodeList: ['M1', 'M2'], mapel: { M1: 'Projek IPAS', M2: 'PKK / Kewirausahaan' } },
  { no: 14, nama: 'Deden Kurniawan, S.Kom', jabatan: 'Kepala Jurusan TKJ & Wali Kelas XII TKJ A', username: 'dedenkurniawan', kodeList: ['N1', 'N2'], mapel: { N1: 'Informatika', N2: 'Dasar-Dasar TKJ' } },
  { no: 15, nama: 'Irpan Hilmi, S.T', jabatan: 'Wali Kelas XI TSM', username: 'irpanhilmi', kodeList: ['O1', 'O2'], mapel: { O1: 'Konsentrasi Keahlian TSM', O2: 'Mapel Pilihan TSM' } },
  { no: 16, nama: 'Ns. Ai Nurhayati, S.Kep', jabatan: 'Kepala Jurusan LPKC & Wali Kelas XI LPKC', username: 'ainurhayati', kodeList: ['P1', 'P2'], mapel: { P1: 'Dasar Layanan Kesehatan', P2: 'Konsentrasi Keahlian LPKC' } },
  { no: 17, nama: 'Yudi Permana, S.Pd', jabatan: 'Wali Kelas X OTO', username: 'yudipermana', kodeList: ['Q1', 'Q2'], mapel: { Q1: 'Dasar-Dasar Otomotif', Q2: 'Gambar Teknik Otomotif' } },
  { no: 18, nama: 'Taufik Hidayat, S.Pd.I', jabatan: 'Guru Mapel', username: 'taufikhidayat', kodeList: ['R'], mapel: { R: 'PAI & Budi Pekerti' } },
  { no: 19, nama: 'Siti Aminah, S.Pd', jabatan: 'Wali Kelas X TKJ B', username: 'sitiaminah', kodeList: ['S'], mapel: { S: 'Matematika' } },
  { no: 20, nama: 'Dewi Sartika, S.Pd', jabatan: 'Wali Kelas XII BD A', username: 'dewisartika', kodeList: ['T1', 'T2'], mapel: { T1: 'Bahasa Sunda', T2: 'PKK' } },
  { no: 21, nama: 'M. Ridwan Fauzi, S.Kom', jabatan: 'Wali Kelas XII TKJ B', username: 'ridwanfauzi', kodeList: ['U1', 'U2'], mapel: { U1: 'Administrasi Sistem Jaringan', U2: 'Teknologi Layanan Jaringan' } },
  { no: 22, nama: 'Nadia Rahmawati, S.Keb', jabatan: 'Wali Kelas X LPKC', username: 'nadiarahmawati', kodeList: ['V1', 'V2'], mapel: { V1: 'Anatomi Fisiologi', V2: 'Keterampilan Dasar Tindakan Keperawatan' } },
  { no: 23, nama: 'Rizki Ramadhan, S.Pd', jabatan: 'Wali Kelas XI TKR', username: 'rizkiramadhan', kodeList: ['W'], mapel: { W: 'Bahasa Inggris' } },
  { no: 24, nama: 'Fitriani, S.E', jabatan: 'Wali Kelas XI BD A', username: 'fitriani', kodeList: ['X1', 'X2'], mapel: { X1: 'Digital Marketing', X2: 'Administrasi Transaksi' } },
  { no: 25, nama: 'Imas Masitoh, S.Pd', jabatan: 'Wali Kelas XI BD B', username: 'imasmasitoh', kodeList: ['Y'], mapel: { Y: 'Bahasa Indonesia' } },
  { no: 26, nama: 'Agus Setiawan, S.T', jabatan: 'Wali Kelas XII TBSM', username: 'agussetiawan', kodeList: ['Z1', 'Z2'], mapel: { Z1: 'Pemeliharaan Mesin Sepeda Motor', Z2: 'Pemeliharaan Kelistrikan Sepeda Motor' } },
  { no: 27, nama: 'dr. Hani Handayani', jabatan: 'Wali Kelas XII LPKC', username: 'hanihandayani', kodeList: ['AA'], mapel: { AA: 'Ilmu Penyakit & Penunjang Diagnostik' } },
  { no: 28, nama: 'Rani Anggraeni, S.Pd', jabatan: 'Wali Kelas XII BD B', username: 'ranianggraeni', kodeList: ['AB'], mapel: { AB: 'Produk Kreatif & Kewirausahaan' } },
  { no: 29, nama: 'Ust. Abdul Aziz, S.Pd.I', jabatan: 'Guru Mapel & Pembina Keagamaan', username: 'abdulaziz', kodeList: ['AC'], mapel: { AC: 'Baca Tulis Al-Quran / Keagamaan' } },
  { no: 30, nama: 'Wawan Hermawan, S.Pd', jabatan: 'Guru BK', username: 'wawanhermawan', kodeList: ['AD'], mapel: { AD: 'Bimbingan Konseling' } },
  { no: 31, nama: 'Neng Eva Nurhayati, S.Pd', jabatan: 'Guru BK', username: 'nengeva', kodeList: ['AE'], mapel: { AE: 'Bimbingan Konseling' } },
  { no: 32, nama: 'Sandi Pratama, S.Kom', jabatan: 'Laboran TKJ & Guru Mapel', username: 'sandipratama', kodeList: ['AF'], mapel: { AF: 'Desain Grafis / Multimedia' } },
  { no: 33, nama: 'Lilis Suryani, S.Pd', jabatan: 'Guru Mapel', username: 'lilissuryani', kodeList: ['AG'], mapel: { AG: 'Bahasa Jepang' } }
];

// Urutan kolom per baris = 19 kelas sesuai DAFTAR_KELAS
export const JADWAL_MATRIKS = {
  SENIN: {
    2: ['Q1', 'N1', 'S', 'V1', 'D1', 'M1', 'H1', 'O1', 'F1', 'U1', 'P2', 'X1', 'Y', 'Z1', 'N2', 'U2', 'AA', 'D2', 'AB'],
    3: ['Q1', 'N1', 'S', 'V1', 'D1', 'M1', 'H1', 'O1', 'F1', 'U1', 'P2', 'X1', 'Y', 'Z1', 'N2', 'U2', 'AA', 'D2', 'AB'],
    4: ['S', 'L', 'N1', 'M1', 'I', 'D1', 'W', 'H1', 'E', 'F1', 'P2', 'X2', 'C', 'Z2', 'F1', 'U2', 'AA', 'T2', 'AB'],
    5: ['S', 'L', 'N1', 'M1', 'I', 'D1', 'W', 'H1', 'E', 'F1', 'G', 'X2', 'C', 'Z2', 'F1', 'I', 'P2', 'T2', 'D2'],
    6: ['R', 'C', 'L', 'I', 'E', 'S', 'G', 'W', 'C', 'E', 'G', 'I', 'X1', 'B', 'F2', 'I', 'P2', 'B', 'D2'],
    7: ['R', 'C', 'L', 'I', 'E', 'S', 'G', 'W', 'C', 'E', 'R', 'I', 'X1', 'B', 'F2', 'B', 'B', 'B', 'I'],
    8: ['G', 'R', 'C', 'P1', 'M1', 'E', 'R', 'G', 'I', 'C', 'R', 'Y', 'I', 'I', 'B', 'B', 'B', 'I', 'I'],
    9: ['G', 'R', 'C', 'P1', 'M1', 'E', 'R', 'G', 'I', 'C', 'E', 'Y', 'I', 'I', 'B', 'W', 'I', 'I', 'W'],
    10: ['AD', 'AE', 'AD', 'AE', 'AD', 'AE', 'AD', 'AE', 'AD', 'AE', 'AD', 'AE', 'AD', 'AD', 'AE', 'AD', 'AE', 'AD', 'AE']
  },
  SELASA: {
    1: ['Q2', 'N2', 'N1', 'P1', 'D1', 'D1', 'H1', 'O1', 'F1', 'F1', 'P2', 'D2', 'D2', 'Z1', 'F1', 'U1', 'AA', 'D2', 'D2'],
    2: ['Q2', 'N2', 'N1', 'P1', 'D1', 'D1', 'H1', 'O1', 'F1', 'F1', 'P2', 'D2', 'D2', 'Z1', 'F1', 'U1', 'AA', 'D2', 'D2'],
    3: ['M1', 'S', 'L', 'V2', 'C', 'I', 'H2', 'O2', 'U1', 'F2', 'P2', 'D2', 'D2', 'Z2', 'U1', 'F1', 'AA', 'D2', 'D2'],
    4: ['M1', 'S', 'L', 'V2', 'C', 'I', 'H2', 'O2', 'U1', 'F2', 'W', 'Y', 'X2', 'Z2', 'U1', 'F1', 'W', 'AB', 'T2'],
    5: ['L', 'M1', 'M1', 'C', 'S', 'C', 'I', 'H1', 'U2', 'W', 'W', 'Y', 'X2', 'W', 'U2', 'F2', 'W', 'AB', 'T2'],
    6: ['L', 'M1', 'M1', 'C', 'S', 'C', 'I', 'H1', 'U2', 'W', 'I', 'R', 'R', 'W', 'U2', 'F2', 'I', 'W', 'B'],
    7: ['C', 'I', 'R', 'L', 'R', 'R', 'C', 'I', 'R', 'I', 'I', 'R', 'R', 'T2', 'W', 'E', 'I', 'W', 'B'],
    8: ['C', 'I', 'R', 'L', 'R', 'R', 'C', 'I', 'R', 'I', 'C', 'G', 'G', 'T2', 'W', 'E', 'E', 'E', 'E'],
    9: ['J', 'J', 'K', 'K', 'T1', 'T1', 'J', 'J', 'G', 'G', 'C', 'G', 'G', 'E', 'E', 'C', 'E', 'E', 'E'],
    10: ['J', 'J', 'K', 'K', 'T1', 'T1', 'J', 'J', 'G', 'G', 'AD', 'AE', 'AD', 'E', 'E', 'C', 'AE', 'AD', 'AE']
  },
  RABU: {
    1: ['Q1', 'F1', 'F1', 'V1', 'X1', 'X1', 'H1', 'O1', 'F1', 'U1', 'P2', 'X1', 'X1', 'Z1', 'F1', 'U1', 'AA', 'X2', 'X2'],
    2: ['Q1', 'F1', 'F1', 'V1', 'X1', 'X1', 'H1', 'O1', 'F1', 'U1', 'P2', 'X1', 'X1', 'Z1', 'F1', 'U1', 'AA', 'X2', 'X2'],
    3: ['Q2', 'N2', 'N2', 'V2', 'X2', 'X2', 'H1', 'O1', 'F2', 'U2', 'P2', 'X2', 'X2', 'Z2', 'F2', 'U2', 'P2', 'D2', 'D2'],
    4: ['Q2', 'N2', 'N2', 'V2', 'X2', 'X2', 'H1', 'O1', 'F2', 'U2', 'P2', 'X2', 'X2', 'Z2', 'F2', 'U2', 'P2', 'D2', 'D2'],
    5: ['I', 'L', 'S', 'E', 'L', 'L', 'E', 'C', 'W', 'E', 'E', 'W', 'W', 'C', 'I', 'I', 'C', 'C', 'C'],
    6: ['I', 'L', 'S', 'E', 'L', 'L', 'E', 'C', 'W', 'E', 'E', 'W', 'W', 'C', 'I', 'I', 'C', 'C', 'C'],
    7: ['K', 'K', 'J', 'J', 'G', 'G', 'R', 'R', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2'],
    8: ['K', 'K', 'J', 'J', 'G', 'G', 'R', 'R', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2'],
    9: ['T1', 'T1', 'T1', 'T1', 'K', 'K', 'T1', 'T1', 'T1', 'T1', 'T1', 'T1', 'T1', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC'],
    10: ['T1', 'T1', 'T1', 'T1', 'K', 'K', 'T1', 'T1', 'T1', 'T1', 'T1', 'T1', 'T1', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC']
  },
  KAMIS: {
    1: ['Q1', 'N1', 'N1', 'P1', 'D1', 'D1', 'H1', 'O1', 'U1', 'F1', 'P2', 'D2', 'D2', 'Z1', 'U1', 'F1', 'AA', 'AB', 'AB'],
    2: ['Q1', 'N1', 'N1', 'P1', 'D1', 'D1', 'H1', 'O1', 'U1', 'F1', 'P2', 'D2', 'D2', 'Z1', 'U1', 'F1', 'AA', 'AB', 'AB'],
    3: ['M1', 'M1', 'M1', 'M1', 'M1', 'M1', 'H2', 'O2', 'U2', 'F2', 'P2', 'X1', 'X1', 'Z2', 'U2', 'F2', 'P2', 'D2', 'D2'],
    4: ['M1', 'M1', 'M1', 'M1', 'M1', 'M1', 'H2', 'O2', 'U2', 'F2', 'P2', 'X1', 'X1', 'Z2', 'U2', 'F2', 'P2', 'D2', 'D2'],
    5: ['E', 'E', 'E', 'S', 'S', 'S', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I'],
    6: ['E', 'E', 'E', 'S', 'S', 'S', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I'],
    7: ['L', 'AF', 'AF', 'L', 'AF', 'AF', 'W', 'W', 'AF', 'AF', 'AG', 'AG', 'AG', 'W', 'AF', 'AF', 'AG', 'AG', 'AG'],
    8: ['L', 'AF', 'AF', 'L', 'AF', 'AF', 'W', 'W', 'AF', 'AF', 'AG', 'AG', 'AG', 'W', 'AF', 'AF', 'AG', 'AG', 'AG'],
    9: ['AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AD', 'AE', 'AD', 'AE', 'AD', 'AE'],
    10: ['AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AC', 'AD', 'AE', 'AD', 'AE', 'AD', 'AE']
  },
  JUMAT: {
    2: ['Q2', 'N2', 'N2', 'V1', 'D1', 'D1', 'H1', 'O1', 'F1', 'F1', 'P2', 'D2', 'D2', 'Z1', 'F1', 'F1', 'AA', 'D2', 'D2'],
    3: ['Q2', 'N2', 'N2', 'V1', 'D1', 'D1', 'H1', 'O1', 'F1', 'F1', 'P2', 'D2', 'D2', 'Z1', 'F1', 'F1', 'AA', 'D2', 'D2'],
    4: ['R', 'R', 'R', 'R', 'R', 'R', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B'],
    5: ['R', 'R', 'R', 'R', 'R', 'R', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B'],
    6: ['G', 'G', 'G', 'G', 'G', 'G', 'J', 'J', 'J', 'J', 'J', 'J', 'J', 'E', 'E', 'E', 'E', 'E', 'E']
  },
  SABTU: {
    2: ['Q1', 'AF', 'AF', 'P1', 'X1', 'X1', 'H2', 'O2', 'U1', 'U1', 'P2', 'X2', 'X2', 'Z2', 'U2', 'U2', 'AA', 'AB', 'AB'],
    3: ['Q1', 'AF', 'AF', 'P1', 'X1', 'X1', 'H2', 'O2', 'U1', 'U1', 'P2', 'X2', 'X2', 'Z2', 'U2', 'U2', 'AA', 'AB', 'AB'],
    4: ['C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'C'],
    5: ['E', 'E', 'E', 'E', 'E', 'E', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y'],
    6: ['M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'M2', 'T2', 'T2', 'T2', 'T2', 'T2', 'T2'],
    7: ['AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG', 'AG'],
    8: ['AD', 'AE', 'AD', 'AE', 'AD', 'AE', 'AD', 'AE', 'AD', 'AE', 'AD', 'AE', 'AD', 'AD', 'AE', 'AD', 'AE', 'AD', 'AE']
  }
};

export const JADWAL_PIKET_HARIAN = {
  SENIN: ['Lia Narliani, S.Sos', 'Acep Ridwan, S.Pd', 'Euis Kartika, S.Pd', 'Deden Kurniawan, S.Kom', 'Siti Aminah, S.Pd'],
  SELASA: ['Kiki, SE', 'Nuryanti Lestari, S.Pd', 'Hendra, S.T', 'Irpan Hilmi, S.T', 'Rina Marlina, S.Pd'],
  RABU: ['A. Rahman Setia Nugraha, S.Pd', 'Ns. Ai Nurhayati, S.Kep', 'Yudi Permana, S.Pd', 'Dewi Sartika, S.Pd', 'Nadia Rahmawati, S.Keb'],
  KAMIS: ['Siti Paridah, S.Pd', 'Taufik Hidayat, S.Pd.I', 'M. Ridwan Fauzi, S.Kom', 'Rizki Ramadhan, S.Pd', 'Fitriani, S.E'],
  JUMAT: ['Drs. A. Saepuloh', 'Imas Masitoh, S.Pd', 'Agus Setiawan, S.T', 'Rani Anggraeni, S.Pd', 'Sandi Pratama, S.Kom'],
  SABTU: ['Dra. Neneng Suryani', 'dr. Hani Handayani', 'Ust. Abdul Aziz, S.Pd.I', 'Wawan Hermawan, S.Pd', 'Neng Eva Nurhayati, S.Pd', 'Lilis Suryani, S.Pd']
};

// =========================================================================
// FUNGSI HELPER & PENCOCOKAN JADWAL REAL-TIME
// =========================================================================

export function getNamaHariSekarang(customDate = new Date()) {
  const hariMap = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
  return hariMap[customDate.getDay()] || 'SENIN';
}

export function resolveKodeInfo(kodeRaw) {
  const kode = String(kodeRaw || '').trim();
  if (!kode || kode === '-' || kode === '0') {
    return { kode: '-', mapel: 'Jam Kosong / Istirahat', guru: '-' };
  }
  const foundGuru = MASTER_GURU.find(
    (g) => Array.isArray(g.kodeList) && g.kodeList.some((k) => k.toUpperCase() === kode.toUpperCase())
  );
  if (!foundGuru) {
    return { kode, mapel: `Mapel (${kode})`, guru: '-' };
  }
  const mapelKey = Object.keys(foundGuru.mapel || {}).find((k) => k.toUpperCase() === kode.toUpperCase());
  return {
    kode,
    mapel: (mapelKey && foundGuru.mapel[mapelKey]) || `Mapel (${kode})`,
    guru: foundGuru.nama
  };
}

export function findGuruByAccount(account) {
  if (!account) return null;
  const uname = String(account.username || '').trim().toLowerCase().split('@')[0];
  const fullName = String(account.name || account.nama || '').trim().toLowerCase();

  return (
    MASTER_GURU.find((g) => g.username.toLowerCase() === uname) ||
    MASTER_GURU.find((g) => g.kodeList.some((k) => k.toLowerCase() === uname)) ||
    MASTER_GURU.find((g) => fullName && g.nama.toLowerCase().includes(fullName.split(',')[0])) ||
    null
  );
}

export function getJadwalGuruHariIni(guruObj, hari = getNamaHariSekarang()) {
  if (!guruObj || !JADWAL_MATRIKS[hari]) return [];
  const slots = JAM_SLOT[hari] || [];
  const kodeSet = new Set((guruObj.kodeList || []).map((k) => k.toUpperCase()));
  const hasil = [];

  slots.forEach((slot) => {
    if (slot.kegiatan) return;
    const rowKelas = JADWAL_MATRIKS[hari][slot.jam] || [];
    rowKelas.forEach((kodeCell, idxKelas) => {
      const kClean = String(kodeCell || '').trim().toUpperCase();
      if (kodeSet.has(kClean)) {
        const info = resolveKodeInfo(kodeCell);
        hasil.push({
          hari,
          jam: slot.jam,
          waktu: slot.waktu,
          kelas: DAFTAR_KELAS[idxKelas] || `Kelas-${idxKelas + 1}`,
          kode: info.kode,
          mapel: info.mapel,
          guru: guruObj.nama
        });
      }
    });
  });

  return hasil;
}

function parseSlotRangeMinutes(waktuStr) {
  const parts = String(waktuStr || '').split('-').map((s) => s.trim());
  if (parts.length !== 2) return null;
  const toMin = (t) => {
    const [h, m] = t.replace(':', '.').split('.').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
  };
  const start = toMin(parts[0]);
  const end = toMin(parts[1]);
  return start !== null && end !== null ? { start, end } : null;
}

export function getJadwalGuruAktifSekarang(guruObj, customDate = new Date()) {
  const hariIni = getNamaHariSekarang(customDate);
  const jadwalHariIni = getJadwalGuruHariIni(guruObj, hariIni);
  const nowMinutes = customDate.getHours() * 60 + customDate.getMinutes();

  const sedangBerlangsung = jadwalHariIni.filter((item) => {
    const range = parseSlotRangeMinutes(item.waktu);
    return range && nowMinutes >= range.start && nowMinutes <= range.end;
  });

  const groupByKelas = (list) => {
    const map = new Map();
    list.forEach((item) => {
      const key = `${item.kelas}__${item.kode}`;
      if (!map.has(key)) {
        map.set(key, {
          kelas: item.kelas,
          kode: item.kode,
          mapel: item.mapel,
          jamList: [item.jam],
          waktuList: [item.waktu]
        });
      } else {
        const existing = map.get(key);
        existing.jamList.push(item.jam);
        existing.waktuList.push(item.waktu);
      }
    });
    return Array.from(map.values()).map((g) => ({
      ...g,
      jamLabel: g.jamList.length > 1 ? `Jam ${g.jamList[0]}–${g.jamList[g.jamList.length - 1]}` : `Jam ${g.jamList[0]}`,
      waktuLabel: `${g.waktuList[0].split('-')[0].trim()} - ${g.waktuList[g.waktuList.length - 1].split('-')[1].trim()}`
    }));
  };

  return {
    hariIni,
    jamSekarang: customDate.toTimeString().slice(0, 5),
    sedangBerlangsung: groupByKelas(sedangBerlangsung),
    semuaSesiHariIni: groupByKelas(jadwalHariIni)
  };
}