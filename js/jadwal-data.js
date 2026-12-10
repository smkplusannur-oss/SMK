// =========================================================================
// DATABASE MASTER JADWAL PELAJARAN, 33 GURU, 19 KELAS & PIKET HARIAN
// SMK PLUS AN-NUUR — SEMESTER 1 TAHUN PELAJARAN 2026/2027
// (Disinkronkan 100% dengan Tabel Master Guru & Jadwal Resmi Sekolah)
// =========================================================================

export const HARI_LIST = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];

export const DAFTAR_KELAS = [
  'X OTO', 'X TKJ A', 'X TKJ B', 'X LPKC', 'X BD A', 'X BD B',
  'XI TKR', 'XI TSM', 'XI TKJ A', 'XI TKJ B', 'XI LPKC', 'XI BD A', 'XI BD B',
  'XII TBSM', 'XII TKJ A', 'XII TKJ B', 'XII LPKC', 'XII BD A', 'XII BD B'
];

export const JAM_SLOT = {
  SENIN: [
    { jam: 1, waktu: '07.00 - 07.35', kegiatan: 'UPACARA BENDERA' },
    { jam: 2, waktu: '07.35 - 08.10' },
    { jam: 3, waktu: '08.10 - 08.45' },
    { jam: 4, waktu: '08.45 - 09.20' },
    { jam: 5, waktu: '09.40 - 10.15' },
    { jam: 6, waktu: '10.15 - 10.50' },
    { jam: 7, waktu: '10.50 - 11.25' },
    { jam: 8, waktu: '11.25 - 12.00' },
    { jam: 9, waktu: '12.30 - 13.05' },
    { jam: 10, waktu: '13.05 - 13.40' }
  ],
  SELASA: [
    { jam: 1, waktu: '07.00 - 07.35', kegiatan: 'CERAMAH UMUM' },
    { jam: 2, waktu: '07.35 - 08.10', kegiatan: 'CERAMAH UMUM' },
    { jam: 3, waktu: '08.10 - 08.45' },
    { jam: 4, waktu: '08.45 - 09.20' },
    { jam: 5, waktu: '09.40 - 10.15' },
    { jam: 6, waktu: '10.15 - 10.50' },
    { jam: 7, waktu: '10.50 - 11.25' },
    { jam: 8, waktu: '11.25 - 12.00' },
    { jam: 9, waktu: '12.30 - 13.05' },
    { jam: 10, waktu: '13.05 - 13.40' }
  ],
  RABU: [
    { jam: 1, waktu: '07.00 - 07.35' },
    { jam: 2, waktu: '07.35 - 08.10' },
    { jam: 3, waktu: '08.10 - 08.45' },
    { jam: 4, waktu: '08.45 - 09.20' },
    { jam: 5, waktu: '09.40 - 10.15' },
    { jam: 6, waktu: '10.15 - 10.50' },
    { jam: 7, waktu: '10.50 - 11.25' },
    { jam: 8, waktu: '11.25 - 12.00' },
    { jam: 9, waktu: '12.30 - 13.05' }
  ],
  KAMIS: [
    { jam: 1, waktu: '07.00 - 07.35' },
    { jam: 2, waktu: '07.35 - 08.10' },
    { jam: 3, waktu: '08.10 - 08.45' },
    { jam: 4, waktu: '08.45 - 09.20' },
    { jam: 5, waktu: '09.40 - 10.15' },
    { jam: 6, waktu: '10.15 - 10.50' },
    { jam: 7, waktu: '10.50 - 11.25' },
    { jam: 8, waktu: '11.25 - 12.00' },
    { jam: 9, waktu: '12.30 - 13.05' }
  ],
  JUMAT: [
    { jam: 1, waktu: '07.00 - 07.35', kegiatan: 'PEMBIASAAN SHOLAT DHUHA' },
    { jam: 2, waktu: '07.35 - 08.10' },
    { jam: 3, waktu: '08.10 - 08.45' },
    { jam: 4, waktu: '08.45 - 09.20' },
    { jam: 5, waktu: '09.30 - 10.05' },
    { jam: 6, waktu: '10.05 - 10.40' },
    { jam: 7, waktu: '10.40 - 11.15' }
  ],
  SABTU: [
    { jam: 1, waktu: '07.00 - 07.35' },
    { jam: 2, waktu: '07.35 - 08.10' },
    { jam: 3, waktu: '08.10 - 08.45' },
    { jam: 4, waktu: '08.45 - 09.20' },
    { jam: 5, waktu: '09.40 - 10.15' },
    { jam: 6, waktu: '10.15 - 10.50' },
    { jam: 7, waktu: '10.50 - 11.25' },
    { jam: 8, waktu: '11.25 - 12.00' },
    { jam: 9, waktu: '12.30 - 13.05' }
  ]
};

export const MASTER_GURU = [
  { no: 1, nama: 'KH. Yusuf Bahar', jabatan: 'Pembina / Ceramah Umum', username: 'yusufbahar', kodeList: ['A'], mapel: { A: 'Ceramah Umum' } },
  { no: 2, nama: 'Hj. Siti Muzdalifah, S.Pd.I', jabatan: 'Kepala Sekolah', username: 'sitimuzdalifah', kodeList: ['B'], mapel: { B: 'Pendidikan Agama Islam' } },
  { no: 3, nama: 'Lia Narliani, S.Sos', jabatan: 'Guru Mapel', username: 'lianarliani', kodeList: ['C'], mapel: { C: 'Kreativitas, Inovasi dan Kewirausahaan' } },
  { no: 4, nama: 'KIKI. SE', jabatan: 'Guru Mapel', username: 'kiki', kodeList: ['D1', 'D2', 'D3'], mapel: { D1: 'DKK I', D2: 'KK I', D3: 'Management Keuangan' } },
  { no: 5, nama: 'Nuryanti Lestari, S.Pd', jabatan: 'Guru Mapel', username: 'nuryanti', kodeList: ['E1', 'E2'], mapel: { E1: 'Projek IPAS', E2: 'Kreativitas, Inovasi dan Kewirausahaan' } },
  { no: 6, nama: 'A. Rahman Setia Nugraha, S.Pd', jabatan: 'Wakasek Kurikulum', username: 'rahman', kodeList: ['F1', 'F2', 'F3'], mapel: { F1: 'Informatika', F2: 'KK III', F3: 'KK II' } },
  { no: 7, nama: 'Eliani, AM.KEB.,SKM', jabatan: 'Guru Mapel', username: 'eliani', kodeList: ['G1', 'G2', 'G3'], mapel: { G1: 'DKK III', G2: 'KK III', G3: 'Kreativitas, Inovasi dan Kewirausahaan' } },
  { no: 8, nama: 'Nurul Hasanah, S.Pd', jabatan: 'Guru Mapel', username: 'nurulhasanah', kodeList: ['H1', 'H2', 'H3'], mapel: { H1: 'Projek IPAS', H2: 'Informatika', H3: 'Kreativitas, Inovasi dan Kewirausahaan' } },
  { no: 9, nama: 'Ajat Sudrajat, S.Pd', jabatan: 'Guru Mapel', username: 'ajatsudrajat', kodeList: ['I'], mapel: { I: 'Bahasa Indonesia' } },
  { no: 10, nama: 'Anggi Rahmat G, S.Pd', jabatan: 'Guru Mapel', username: 'anggirahmat', kodeList: ['J1', 'J2'], mapel: { J1: 'Bahasa Indonesia', J2: 'PKN' } },
  { no: 11, nama: 'Ayi Darwis, ST', jabatan: 'Guru Mapel', username: 'ayidarwis', kodeList: ['K1', 'K2', 'K3', 'K4', 'K5'], mapel: { K1: 'DKK I', K2: 'KK II', K3: 'KK III', K4: 'KK IV', K5: 'Sistem Pengelasan' } },
  { no: 12, nama: 'Faturrahman, S.Pd', jabatan: 'Guru Mapel', username: 'faturrahman', kodeList: ['L'], mapel: { L: 'Pendidikan Agama Islam' } },
  { no: 13, nama: 'Saepul Bahri, S.Pd', jabatan: 'Guru Mapel', username: 'saepulbahri', kodeList: ['M'], mapel: { M: 'PJOK' } },
  { no: 14, nama: 'Uuh Ulfah Adawiyah, S.Tr.Keb', jabatan: 'Guru Mapel', username: 'uuhulfah', kodeList: ['N1', 'N2', 'N3'], mapel: { N1: 'DKK I', N2: 'KK I', N3: 'Homecare Terpadu' } },
  { no: 15, nama: 'Purkonudin, ST', jabatan: 'Guru Mapel', username: 'purkonudin', kodeList: ['O1', 'O2', 'O3', 'O4', 'O5'], mapel: { O1: 'DKK I', O2: 'KK I', O3: 'KK II', O4: 'Sistem Pengelasan', O5: 'Sistem Pengecatan Body Kendaraan' } },
  { no: 16, nama: 'Ai Lisda, S.Pd', jabatan: 'Guru Mapel', username: 'ailisda', kodeList: ['P'], mapel: { P: 'Matematika' } },
  { no: 17, nama: 'M. Yusuf Rahmatillah, ST', jabatan: 'Guru Mapel', username: 'yusufrahmatillah', kodeList: ['Q1', 'Q2', 'Q3'], mapel: { Q1: 'DKK II', Q2: 'KK I', Q3: 'Mengelola Bisnis E-commerce' } },
  { no: 18, nama: 'Erik Irawan, S.Pd', jabatan: 'Guru Mapel', username: 'erikirawan', kodeList: ['R1', 'R2'], mapel: { R1: 'Bahasa Arab', R2: 'PPKN' } },
  { no: 19, nama: 'Resa Hasna A, S.Kep', jabatan: 'Guru Mapel', username: 'resahasna', kodeList: ['S1', 'S2', 'S3'], mapel: { S1: 'DKK II', S2: 'KK II', S3: 'Perawatan Komplementer' } },
  { no: 20, nama: 'Anggi Laksani S, S.Pd', jabatan: 'Guru Mapel', username: 'anggilaksani', kodeList: ['T'], mapel: { T: 'Bahasa Inggris' } },
  { no: 21, nama: 'H. Herman', jabatan: 'Guru Mapel', username: 'herman', kodeList: ['U'], mapel: { U: 'PKN' } },
  { no: 22, nama: 'H. Asraf N, S.Sos', jabatan: 'Guru Mapel', username: 'asraf', kodeList: ['V'], mapel: { V: 'Sejarah Indonesia' } },
  { no: 23, nama: 'Hj. Mutiara Zulfa, S.Mi', jabatan: 'Guru Mapel', username: 'mutiarazulfa', kodeList: ['W'], mapel: { W: 'Fiqih' } },
  { no: 24, nama: 'M. Ikbal Fadilah', jabatan: 'Guru Mapel', username: 'ikbalfadilah', kodeList: ['X1', 'X2', 'X3', 'X4'], mapel: { X1: 'DKK I', X2: 'KK 2', X3: 'KK III', X4: 'Internet Of Think (IOT)' } },
  { no: 25, nama: 'M. Ihsan, S.Pd', jabatan: 'Guru Mapel', username: 'ihsan', kodeList: ['Y'], mapel: { Y: 'Matematika' } },
  { no: 26, nama: 'Rani Andriani, S.Pd', jabatan: 'Guru Mapel', username: 'raniandriani', kodeList: ['Z'], mapel: { Z: 'Bahasa Inggris' } },
  { no: 27, nama: 'Neli Fitriani, SE', jabatan: 'Guru Mapel', username: 'nelifitriani', kodeList: ['AA1', 'AA2', 'AA3'], mapel: { AA1: 'DKK III', AA2: 'KK III', AA3: 'Management Keuangan' } },
  { no: 28, nama: 'Adilah, S.Pd', jabatan: 'Guru Mapel', username: 'adilah', kodeList: ['AB1', 'AB2'], mapel: { AB1: 'Sejarah Indonesia', AB2: 'Bahasa Sunda' } },
  { no: 29, nama: 'Siti Fatimah, S.Bns', jabatan: 'Guru Mapel', username: 'sitifatimah', kodeList: ['AC1', 'AC2'], mapel: { AC1: 'DDK II', AC2: 'KK II' } },
  { no: 30, nama: 'Neng Ayi M, S.Pd', jabatan: 'Guru Mapel', username: 'nengayi', kodeList: ['AD'], mapel: { AD: 'KK III' } },
  { no: 31, nama: 'M. Roby, S.Pd', jabatan: 'Guru Mapel', username: 'roby', kodeList: ['AE'], mapel: { AE: 'Seni Budaya' } },
  { no: 32, nama: 'M. Denden, SE', jabatan: 'Guru Mapel', username: 'denden', kodeList: ['AF'], mapel: { AF: 'KK IV' } },
  { no: 33, nama: 'Hj. Sofa, S.Pd', jabatan: 'Guru Mapel', username: 'sofa', kodeList: ['AG'], mapel: { AG: 'Pendidikan Agama Islam' } }
];

// Urutan kolom per baris = 19 kelas sesuai DAFTAR_KELAS:
// [0:X OTO, 1:X TKJ A, 2:X TKJ B, 3:X LPKC, 4:X BD A, 5:X BD B,
//  6:XI TKR, 7:XI TSM, 8:XI TKJ A, 9:XI TKJ B, 10:XI LPKC, 11:XI BD A, 12:XI BD B,
//  13:XII TBSM, 14:XII TKJ A, 15:XII TKJ B, 16:XII LPKC, 17:XII BD A, 18:XII BD B]
export const JADWAL_MATRIKS = {
  SENIN: {
    2: ['F1', 'E1', 'Z', 'G1', 'H1', 'M', 'K2', 'O2', 'X2', 'I', 'S2', 'Y', 'D2', 'C', 'P', 'Q3', 'U', 'L', 'T'],
    3: ['F1', 'E1', 'Z', 'G1', 'H1', 'M', 'K2', 'O2', 'X2', 'I', 'S2', 'Y', 'D2', 'C', 'P', 'Q3', 'U', 'L', 'T'],
    4: ['F1', 'E1', 'Z', 'G1', 'H1', 'M', 'K2', 'O2', 'X2', 'I', 'S2', 'Y', 'D2', 'C', 'P', 'Q3', 'N2', 'L', 'U'],
    5: ['H1', 'M', 'L', 'E1', 'AA1', 'D1', 'K2', 'I', 'X2', 'Z', 'S3', 'AG', 'Y', 'C', 'F3', 'Q3', 'N2', 'T', 'U'],
    6: ['H1', 'M', 'L', 'E1', 'AA1', 'D1', 'K2', 'I', 'X2', 'Z', 'S3', 'AG', 'Y', 'O2', 'F3', 'U', 'N2', 'T', 'AC2'],
    7: ['H1', 'M', 'L', 'E1', 'F1', 'D1', 'K2', 'I', 'X2', 'Q2', 'S3', 'AG', 'Y', 'O2', 'C', 'U', 'T', 'AC2', 'AA3'],
    8: ['K1', 'X1', 'E1', 'M', 'F1', 'H1', 'O2', 'Y', 'J2', 'Q2', 'S3', 'AA2', 'D2', 'Z', 'C', 'L', 'T', 'AC2', 'I'],
    9: ['K1', 'X1', 'E1', 'M', 'F1', 'H1', 'O2', 'Y', 'V', 'Q2', 'N2', 'AA2', 'D2', 'Z', 'C', 'L', 'T', 'U', 'I'],
    10: ['K1', 'X1', 'E1', 'M', 'F1', 'H1', 'O2', 'Y', 'V', 'Q2', 'N2', 'AA2', 'D3', 'Z', 'C', 'L', 'T', 'U', 'I']
  },
  SELASA: {
    3: ['M', 'P', 'X1', 'N1', 'H1', 'F1', 'K5', 'B', 'Z', 'J2', 'S2', 'E2', 'D3', 'O5', 'R1', 'Q2', 'G2', 'T', 'C'],
    4: ['M', 'P', 'X1', 'N1', 'H1', 'F1', 'K5', 'B', 'Z', 'J2', 'S2', 'E2', 'D3', 'O5', 'R1', 'Q2', 'G2', 'T', 'C'],
    5: ['M', 'P', 'X1', 'N1', 'H1', 'F1', 'K5', 'C', 'J2', 'Y', 'S2', 'E2', 'D3', 'O5', 'R2', 'Q2', 'G3', 'AC2', 'T'],
    6: ['Z', 'P', 'M', 'N1', 'J2', 'F1', 'K5', 'C', 'H3', 'Q2', 'S2', 'E2', 'AA2', 'O5', 'R2', 'X3', 'Y', 'AC2', 'T'],
    7: ['I', 'AB1', 'M', 'F1', 'J2', 'W', 'E2', 'R1', 'H3', 'Z', 'S2', 'T', 'AA2', 'K2', 'Q3', 'X3', 'Y', 'AC2', 'C'],
    8: ['I', 'AB1', 'M', 'F1', 'P', 'W', 'E2', 'R1', 'H3', 'Z', 'N2', 'T', 'AA2', 'K2', 'Q3', 'X3', 'Y', 'D2', 'C'],
    9: ['I', 'Z', 'J2', 'F1', 'P', 'AA1', 'E2', 'M', 'H3', 'Y', 'N2', 'T', 'AC2', 'K2', 'Q3', 'X3', 'R1', 'D2', 'C'],
    10: ['I', 'Z', 'J2', 'F1', 'P', 'AA1', 'E2', 'M', 'H3', 'Y', 'N2', 'T', 'AC2', 'K2', 'Q3', 'X3', 'R1', 'D2', 'C']
  },
  RABU: {
    1: ['P', 'J2', 'H2', 'AB2', 'L', 'AC1', 'E2', 'C', 'I', 'X2', 'T', 'M', 'R2', 'O3', 'Z', 'F3', 'N3', 'Y', 'D2'],
    2: ['P', 'J2', 'H2', 'W', 'L', 'AC1', 'E2', 'C', 'I', 'X2', 'T', 'M', 'R2', 'O3', 'Z', 'F3', 'N3', 'Y', 'D2'],
    3: ['P', 'AB2', 'H2', 'W', 'L', 'AA1', 'E2', 'J2', 'I', 'X2', 'T', 'D3', 'M', 'O3', 'Z', 'F3', 'N3', 'Y', 'AC2'],
    4: ['P', 'Z', 'H2', 'E1', 'AB2', 'AA1', 'Y', 'J2', 'Q2', 'X2', 'T', 'D3', 'M', 'O3', 'L', 'F3', 'N3', 'I', 'C'],
    5: ['J2', 'Z', 'AB2', 'E1', 'AA1', 'P', 'Y', 'C', 'M', 'X2', 'R2', 'D3', 'V', 'K4', 'L', 'Q2', 'N2', 'I', 'AC2'],
    6: ['J2', 'H2', 'Z', 'E1', 'AA1', 'AB2', 'Y', 'C', 'M', 'X2', 'R2', 'D3', 'T', 'K4', 'L', 'Q2', 'N2', 'I', 'AC2'],
    7: ['O1', 'H2', 'X1', 'AB2', 'M', 'P', 'R1', 'C', 'Z', 'L', 'Y', 'E2', 'T', 'K4', 'J1', 'Q2', 'I', 'AA3', 'D2'],
    8: ['O1', 'H2', 'X1', 'AB1', 'M', 'P', 'R1', 'V', 'Z', 'L', 'Y', 'E2', 'T', 'K4', 'J1', 'C', 'I', 'AA3', 'D2'],
    9: ['O1', 'H2', 'X1', 'AB1', 'M', 'P', 'R2', 'V', 'Q2', 'L', 'Y', 'E2', 'T', 'K4', 'J1', 'C', 'I', 'AA3', 'D2']
  },
  KAMIS: {
    1: ['O1', 'I', 'Q1', 'AE', 'T', 'H1', 'Z', 'K2', 'L', 'M', 'AG', 'J1', 'AF', 'R2', 'X3', 'F3', 'G3', 'C', 'AC2'],
    2: ['O1', 'I', 'Q1', 'AE', 'T', 'H1', 'Z', 'K2', 'L', 'M', 'AG', 'J1', 'AF', 'R2', 'X3', 'F3', 'G3', 'C', 'AC2'],
    3: ['O1', 'I', 'Q1', 'J2', 'T', 'H1', 'Z', 'K2', 'L', 'V', 'AG', 'AF', 'E2', 'R1', 'X3', 'F3', 'G3', 'C', 'AC2'],
    4: ['Z', 'I', 'Q1', 'J2', 'T', 'AE', 'K3', 'O2', 'H3', 'V', 'N2', 'AF', 'E2', 'R1', 'X3', 'F3', 'L', 'C', 'AC2'],
    5: ['Z', 'AB2', 'E1', 'L', 'AE', 'I', 'M', 'O2', 'H3', 'Q2', 'G3', 'J1', 'AG', 'K3', 'F3', 'C', 'N2', 'R1', 'AF'],
    6: ['Z', 'W', 'E1', 'L', 'AE', 'I', 'M', 'T', 'Q2', 'X4', 'G3', 'AC2', 'AG', 'J1', 'F3', 'C', 'N2', 'R1', 'AF'],
    7: ['H1', 'W', 'E1', 'L', 'AB2', 'AE', 'O2', 'T', 'Q2', 'X4', 'G3', 'AC2', 'AG', 'J1', 'F3', 'C', 'N2', 'AA2', 'AF'],
    8: ['H1', 'AE', 'AB1', 'N1', 'W', 'I', 'O2', 'T', 'Q2', 'X4', 'G3', 'AC2', 'AF', 'J1', 'F3', 'C', 'L', 'AA2', 'R1'],
    9: ['H1', 'AE', 'AB1', 'N1', 'W', 'I', 'O2', 'T', 'Q2', 'X4', 'G3', 'AC2', 'E2', 'Z', 'F3', 'C', 'L', 'AA2', 'R1']
  },
  JUMAT: {
    2: ['L', 'Q1', 'W', 'S1', 'AB1', 'D1', 'I', 'O3', 'Y', 'F2', 'J1', 'AC2', 'R1', 'K3', 'X3', 'P', 'G3', 'AF', 'AA3'],
    3: ['L', 'Q1', 'W', 'S1', 'AB1', 'AC1', 'I', 'O3', 'Y', 'F2', 'J1', 'V', 'R1', 'K3', 'X3', 'P', 'G3', 'AF', 'AA3'],
    4: ['L', 'Q1', 'P', 'S1', 'D1', 'AB2', 'I', 'O3', 'Y', 'H3', 'J1', 'V', 'AC2', 'K3', 'F3', 'R1', 'G3', 'AF', 'AA3'],
    5: ['AB2', 'X1', 'P', 'I', 'D1', 'AC1', 'K3', 'O3', 'F2', 'H3', 'G2', 'AF', 'J1', 'L', 'Q2', 'R1', 'S2', 'AA3', 'Y'],
    6: ['W', 'X1', 'P', 'I', 'D1', 'AB1', 'K3', 'O3', 'F2', 'H3', 'G2', 'R2', 'J1', 'L', 'Q2', 'Z', 'S2', 'AC2', 'Y'],
    7: ['W', 'X1', 'P', 'I', 'D1', 'AB1', 'K3', 'O3', 'F2', 'H3', 'G2', 'R2', 'J1', 'L', 'Q2', 'Z', 'S2', 'AC2', 'Y']
  },
  SABTU: {
    1: ['K1', 'Q1', 'I', 'T', 'AC1', 'L', 'Z', 'B', 'X4', 'F2', 'R1', 'AF', 'E2', 'P', 'C', 'J1', 'S2', 'D2', 'AD'],
    2: ['K1', 'Q1', 'I', 'T', 'AC1', 'L', 'B', 'O2', 'X4', 'F2', 'R1', 'AF', 'E2', 'P', 'C', 'J1', 'S2', 'D2', 'AD'],
    3: ['K1', 'Q1', 'I', 'T', 'AC1', 'L', 'B', 'O4', 'X4', 'F2', 'G3', 'R1', 'E2', 'P', 'C', 'J1', 'S2', 'AA2', 'AD'],
    4: ['AB1', 'L', 'I', 'T', 'AC1', 'J2', 'B', 'O4', 'X4', 'F2', 'G3', 'R1', 'E2', 'C', 'Z', 'P', 'S2', 'AA2', 'AD'],
    5: ['AB1', 'L', 'Q1', 'I', 'P', 'J2', 'K3', 'O4', 'F2', 'R1', 'G2', 'D2', 'V', 'C', 'X3', 'Z', 'S2', 'AA2', 'AD'],
    6: ['AE', 'L', 'Q1', 'P', 'I', 'T', 'K3', 'O4', 'F2', 'R1', 'V', 'D2', 'AF', 'C', 'X3', 'Z', 'S2', 'AC2', 'AD'],
    7: ['AE', 'E1', 'AB2', 'P', 'I', 'T', 'R2', 'K2', 'F2', 'H3', 'V', 'D2', 'AF', 'O2', 'Q2', 'X3', 'G2', 'C', 'L'],
    8: ['AB2', 'E1', 'AE', 'P', 'I', 'T', 'V', 'K2', 'R1', 'H3', 'M', 'D2', 'AC2', 'O2', 'Q2', 'X3', 'G2', 'C', 'L'],
    9: ['F1', 'E1', 'AE', 'P', 'I', 'T', 'V', 'K2', 'R1', 'H3', 'M', 'D2', 'AC2', 'O2', 'Q2', 'X3', 'G2', 'C', 'L']
  }
};

export const JADWAL_PIKET_HARIAN = {
  SENIN: ['Lia Narliani, S.Sos', 'Faturrahman, S.Pd', 'Saepul Bahri, S.Pd', 'Ai Lisda, S.Pd', 'Rani Andriani, S.Pd'],
  SELASA: ['KIKI. SE', 'Nuryanti Lestari, S.Pd', 'Nurul Hasanah, S.Pd', 'Ajat Sudrajat, S.Pd', 'M. Ihsan, S.Pd'],
  RABU: ['A. Rahman Setia Nugraha, S.Pd', 'Anggi Rahmat G, S.Pd', 'Purkonudin, ST', 'Erik Irawan, S.Pd', 'Anggi Laksani S, S.Pd'],
  KAMIS: ['Eliani, AM.KEB.,SKM', 'Ayi Darwis, ST', 'M. Yusuf Rahmatillah, ST', 'M. Ikbal Fadilah', 'M. Denden, SE'],
  JUMAT: ['Uuh Ulfah Adawiyah, S.Tr.Keb', 'Resa Hasna A, S.Kep', 'H. Asraf N, S.Sos', 'Neli Fitriani, SE', 'Adilah, S.Pd'],
  SABTU: ['H. Herman', 'Hj. Mutiara Zulfa, S.Mi', 'Siti Fatimah, S.Bns', 'Neng Ayi M, S.Pd', 'M. Roby, S.Pd', 'Hj. Sofa, S.Pd']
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
    MASTER_GURU.find((g) => {
      if (!fullName) return false;
      const gClean = g.nama.toLowerCase().split(',')[0].trim();
      const aClean = fullName.split(',')[0].trim();
      return gClean === aClean || gClean.includes(aClean) || aClean.includes(gClean);
    }) ||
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

  // Gabungkan hanya jam yang berurutan pada kelas & mapel yang sama (misal Jam 1–3, bukan menggabungkan jam pagi & siang jika terpisah)
  const groupByKelasBerurutan = (list) => {
    const sorted = [...list].sort((a, b) => a.kelas.localeCompare(b.kelas) || a.jam - b.jam);
    const result = [];
    sorted.forEach((item) => {
      const prev = result[result.length - 1];
      if (
        prev &&
        prev.kelas === item.kelas &&
        prev.kode === item.kode &&
        item.jam === prev.jamList[prev.jamList.length - 1] + 1
      ) {
        prev.jamList.push(item.jam);
        prev.waktuList.push(item.waktu);
      } else {
        result.push({
          kelas: item.kelas,
          kode: item.kode,
          mapel: item.mapel,
          jamList: [item.jam],
          waktuList: [item.waktu]
        });
      }
    });

    return result.map((g) => ({
      ...g,
      jamLabel: g.jamList.length > 1 ? `Jam ${g.jamList[0]}–${g.jamList[g.jamList.length - 1]}` : `Jam ${g.jamList[0]}`,
      waktuLabel: `${g.waktuList[0].split('-')[0].trim()} - ${g.waktuList[g.waktuList.length - 1].split('-')[1].trim()}`
    }));
  };

  return {
    hariIni,
    jamSekarang: customDate.toTimeString().slice(0, 5),
    sedangBerlangsung: groupByKelasBerurutan(sedangBerlangsung),
    semuaSesiHariIni: groupByKelasBerurutan(jadwalHariIni)
  };
}