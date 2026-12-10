const GOOGLE_SHEET_API_URL = 'https://script.google.com/macros/s/AKfycbzG58yjqj7FaI_q6pM2o2DUmgwuGKFC2Bc8mfZSd4uudGst7gYX0PCx5HsyxGospVue3A/exec';
const STORAGE_KEY = 'smk_annuur_portal_v3';
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('smk_annuur_sync') : null;

export const SCHOOL_LOGO_SVG = `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <polygon points="100,8 190,74 156,184 44,184 10,74" fill="#FACC15" stroke="#1E3A8A" stroke-width="5"/>
  <circle cx="100" cy="106" r="68" fill="#DC2626"/>
  <circle cx="100" cy="106" r="47" fill="#FEF08A"/>
  <path d="M92,76 L100,64 L108,76 L108,116 L92,116 Z" fill="#38BDF8"/>
  <path d="M68,114 Q100,104 132,114 L132,134 Q100,124 68,134 Z" fill="#111827"/>
  <text x="100" y="126" text-anchor="middle" fill="#FACC15" font-size="11" font-weight="bold">النور</text>
  <text x="100" y="54" text-anchor="middle" fill="#0F172A" font-size="8.5" font-weight="800">SMK PLUS AN-NUUR</text>
  <text x="100" y="164" text-anchor="middle" fill="#0F172A" font-size="8" font-weight="800">KEC. SUKARAME</text>
</svg>`;

const ADMIN_DEFAULT = {
  id: 1,
  nama: 'Administrator Sekolah',
  jabatan: 'Admin Sistem & Operator',
  role: 'admin',
  username: 'admin',
  password: 'admin123',
  status: 'Aktif'
};

const NAMA_DUMMY_FILTER = [
  'azi ahmad fauzan',
  'ihah muplihah',
  'nenden kartika',
  'nazarudin'
];

const DEFAULT_STATE = {
  theme: 'emerald',
  watermarkOpacity: 14,
  soundEnabled: true,
  currentUser: null,
  user: {
    name: 'Administrator Sekolah',
    email: 'admin@smkannuur.sch.id',
    role: 'Admin Sistem & Operator',
    nip: '-',
    unit: 'SMK Plus An-Nuur Kec. Sukarame'
  },
  announcements: [
    {
      tag: 'Akademik',
      date: 's.d. 15 Des 2026',
      title: 'PENILAIAN AKHIR SEMESTER (PAS) GANJIL',
      desc: 'Seluruh wali kelas dimohon memastikan kelengkapan administrasi kartu ujian dan rekap kehadiran siswa minimal 90%.',
      detail: 'Pelaksanaan PAS Ganjil berbasis CBT dilaksanakan serentak di Lab Komputer 1, 2, dan 3 mulai pukul 07:30 WIB.'
    },
    {
      tag: 'Keuangan',
      date: 's.d. 28 Nov 2026',
      title: 'VERIFIKASI SPJ & REALISASI BOS TAHAP II',
      desc: 'Pengumpulan berkas bukti transaksi dan kuitansi kegiatan ekstrakurikuler paling lambat hari Jumat pukul 14:00 WIB.',
      detail: 'Bendahara masing-masing program keahlian wajib mengunggah rekapitulasi ke menu Disposisi & Todo Divisi.'
    },
    {
      tag: 'Kepegawaian',
      date: 'Setiap Hari Kerja',
      title: 'PEMBARUAN PRESENSI & JURNAL MENGAJAR DIGITAL',
      desc: 'Bapak/Ibu Guru dimohon mengisi Agenda Guru dan Presensi Siswa maksimal 15 menit setelah jam pelajaran dimulai.',
      detail: 'Data presensi terintegrasi langsung dengan laporan piket harian dan rekapitulasi bulanan kepala sekolah.'
    },
    {
      tag: 'Info',
      date: 's.d. 5 Nov 2026',
      title: 'PELAKSANAAN TKA',
      desc: 'Pelaksanaan TKA (gelombang 2 mulai Senin 2 Nov s.d. Kamis 5 Nov). Waktu pelaksanaan 07:00 s.d. 09:00. KMB tetap efektif untuk semua kelas X dan XI. Upacara hari Senin dipertimbangkan untuk kelas XII.',
      detail: 'Pengawas ruang hadir 30 menit sebelum tes dimulai di ruang panitia TKA SMK Plus An-Nuur Kec. Sukarame.'
    },
    {
      tag: 'Humas & DUDI',
      date: '20 Nov 2026',
      title: 'SINKRONISASI KURIKULUM & KUNJUNGAN INDUSTRI',
      desc: 'Persiapan pemberangkatan Praktik Kerja Lapangan (PKL) siswa kelas XII bersama mitra industri regional Tasikmalaya.',
      detail: 'Pembekalan teknis dan penyerahan surat tugas pembimbing tersedia di modul Izin & Tugas.'
    }
  ],
  shortcutOrder: [
    'kalender', 'agenda-guru', 'izin-tugas', 'presensi-siswa',
    'penyambutan', 'piket', 'todo-divisi', 'disposisi',
    'saran', 'data-pegawai', 'rapat', 'buku-tamu'
  ],
  hiddenShortcuts: [],
  notifications: [
    { id: 1, text: 'Pelaksanaan TKA Gelombang 2 dimulai pukul 07:00 WIB', time: 'Baru saja', read: false },
    { id: 2, text: 'Disposisi baru dari Kepala Sekolah: Verifikasi RAB Praktikum', time: '15 mnt lalu', read: false },
    { id: 3, text: 'Rekap Presensi Siswa hari ini mencapai 98.5%', time: '1 jam lalu', read: false }
  ],
  kalender: [
    { id: 1, tanggal: '2026-12-02', kegiatan: 'Rapat Koordinasi Panitia PAS', kategori: 'Rapat' },
    { id: 2, tanggal: '2026-12-07', kegiatan: 'Hari Pertama PAS Ganjil', kategori: 'Akademik' },
    { id: 3, tanggal: '2026-12-19', kegiatan: 'Pembagian Rapor Semester Ganjil', kategori: 'Akademik' }
  ],
  agendaGuru: [],
  izinTugas: [],
  dataSiswa: [],
  presensiSiswa: [],
  penyambutan: [],
  piket: [],
  todoDivisi: [
    { id: 1, tugas: 'Rekapitulasi SPJ BOS Tahap II', prioritas: 'Tinggi', selesai: false },
    { id: 2, tugas: 'Validasi Honorarium Pengawas TKA', prioritas: 'Sedang', selesai: true }
  ],
  disposisi: [
    { id: 1, nomor: '045/SMK-AN/XII/2026', pengirim: 'Kepala SMK Plus An-Nuur', perihal: 'Pencairan Dana Operasional Uji Kompetensi', tujuan: 'Divisi Keuangan', status: 'Ditindaklanjuti' }
  ],
  saran: [
    { id: 1, pengirim: 'Siswa Kelas XI RPL', kategori: 'Sarana Prasarana', isi: 'Penambahan titik Wi-Fi di area gazebo perpustakaan.', balasan: 'Sudah masuk agenda pengadaan bulan ini.' }
  ],
  dataPegawai: [
    structuredClone(ADMIN_DEFAULT)
  ],
  rapat: [
    { id: 1, judul: 'Evaluasi Keuangan & Persiapan PAS', tanggal: '2026-12-01', pimpinan: 'Kepala Sekolah', notulensi: 'Segera finalisasi anggaran penggandaan soal PAS.' }
  ],
  bukuTamu: [
    { id: 1, nama: 'H. Ahmad Suryana', instansi: 'Pengawas Pembina KCD', keperluan: 'Monitoring Pelaksanaan TKA', jamMasuk: '08:15', jamKeluar: '10:30' },
    { id: 2, nama: 'Rina Marlina', instansi: 'PT Telkom Tasikmalaya', keperluan: 'Koordinasi Tempat PKL RPL', jamMasuk: '11:05', jamKeluar: '' }
  ]
};

let state = loadState();
const listeners = new Set();

function sanitizePegawaiList(targetState) {
  if (!Array.isArray(targetState.dataPegawai)) {
    targetState.dataPegawai = [];
  }

  // Hapus nama dummy lama & normalkan tipe data username/password menjadi String bersih
  const cleaned = [];
  const seenUser = new Set();

  targetState.dataPegawai.forEach((p) => {
    if (!p || typeof p !== 'object') return;
    const namaClean = String(p.nama || '').trim();
    const namaLow = namaClean.toLowerCase();
    if (!namaClean || NAMA_DUMMY_FILTER.some((d) => namaLow.includes(d))) return;

    const uRaw = String(p.username ?? '').trim().toLowerCase().replace(/\s+/g, '');
    const uFinal = uRaw === 'admin' || uRaw === 'admin@smkannuur.sch.id'
      ? 'admin'
      : (uRaw && !uRaw.includes('@') ? `${uRaw}@smkannuur.sch.id` : uRaw);

    if (uFinal && seenUser.has(uFinal)) return;
    if (uFinal) seenUser.add(uFinal);

    const passFinal = String(p.password ?? '').trim() || '123456';

    cleaned.push({
      ...p,
      nama: namaClean,
      jabatan: String(p.jabatan || 'Guru Mapel').trim(),
      role: String(p.role || 'guru').trim().toLowerCase(),
      username: uFinal,
      password: passFinal,
      status: p.status || 'Aktif'
    });
  });

  targetState.dataPegawai = cleaned;

  const hasAdmin = targetState.dataPegawai.some(
    (p) => p.role === 'admin' || String(p.username).toLowerCase() === 'admin'
  );
  if (!hasAdmin) {
    targetState.dataPegawai.unshift(structuredClone(ADMIN_DEFAULT));
  }
}

function ensureAdminExists(targetState) {
  if (!Array.isArray(targetState.dataSiswa)) targetState.dataSiswa = [];
  if (!Array.isArray(targetState.presensiSiswa)) targetState.presensiSiswa = [];
  if (!Array.isArray(targetState.agendaGuru)) targetState.agendaGuru = [];
  sanitizePegawaiList(targetState);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) } : structuredClone(DEFAULT_STATE);
    ensureAdminExists(parsed);
    return parsed;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function getState() {
  return state;
}

export function isAdmin() {
  return state.currentUser?.role === 'admin';
}

export async function pullFromGoogleSheets() {
  if (!GOOGLE_SHEET_API_URL.startsWith('http')) return;
  try {
    const res = await fetch(GOOGLE_SHEET_API_URL);
    const json = await res.json();
    const remoteData = (json && json.status === 'ok' && json.data) ? json.data : json;

    if (remoteData && typeof remoteData === 'object') {
      const savedUser = state.currentUser;
      Object.assign(state, remoteData);
      state.currentUser = savedUser;
      ensureAdminExists(state);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      listeners.forEach((fn) => fn(state));
      showToast(`Data tersinkron dengan Google Sheets (${state.dataSiswa.length} siswa)`);
    }
  } catch (err) {
    console.warn('Menggunakan cache lokal:', err);
  }
}

export async function pushToGoogleSheets() {
  if (!GOOGLE_SHEET_API_URL.startsWith('http')) return;
  try {
    await fetch(GOOGLE_SHEET_API_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state, ...state })
    });
  } catch (err) {
    console.warn('Gagal mengirim ke Google Sheets:', err);
  }
}

export function updateState(mutator, notifyMessage = '') {
  mutator(state);
  ensureAdminExists(state);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (channel) channel.postMessage({ type: 'SYNC_STATE', state });
  listeners.forEach((fn) => fn(state));
  pushToGoogleSheets();
  if (notifyMessage) showToast(notifyMessage);
}

export function pushNotification(text) {
  updateState((s) => {
    s.notifications.unshift({
      id: Date.now(),
      text,
      time: 'Baru saja',
      read: false
    });
  });
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

if (channel) {
  channel.onmessage = (event) => {
    if (event.data?.type === 'SYNC_STATE') {
      state = event.data.state;
      ensureAdminExists(state);
      listeners.forEach((fn) => fn(state));
    }
  };
}

export function playClickSound() {
  if (!state.soundEnabled) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {}
}

export function showToast(msg) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = `✓ ${msg}`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}