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

// Daftar teks/nama dummy lama yang otomatis disaring agar tidak masuk ke database
const DUMMY_PEGAWAI_BLOCKLIST = [
  'azi ahmad fauzan',
  'ihah muplihah',
  'nenden kartika',
  'nazarudin'
];

const DUMMY_TEXT_BLOCKLIST = [
  'rekapitulasi spj bos tahap ii',
  'validasi honorarium pengawas tka',
  '045/smk-an/xii/2026',
  'pencairan dana operasional uji kompetensi',
  'penambahan titik wi-fi di area gazebo perpustakaan',
  'segera finalisasi anggaran penggandaan soal pas',
  'h. ahmad suryana',
  'rina marlina'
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
  announcements: [],
  shortcutOrder: [
    'kalender', 'agenda-guru', 'izin-tugas', 'presensi-siswa',
    'penyambutan', 'piket', 'todo-divisi', 'disposisi',
    'saran', 'data-pegawai', 'rapat', 'buku-tamu'
  ],
  hiddenShortcuts: [],
  notifications: [],
  kalender: [],
  agendaGuru: [],
  izinTugas: [],
  dataSiswa: [],
  presensiSiswa: [],
  penyambutan: [],
  piket: [],
  todoDivisi: [],
  disposisi: [],
  saran: [],
  dataPegawai: [
    structuredClone(ADMIN_DEFAULT)
  ],
  rapat: [],
  bukuTamu: []
};

let state = loadState();
const listeners = new Set();

function containsDummyText(obj) {
  if (!obj || typeof obj !== 'object') return false;
  const combined = Object.values(obj)
    .map((v) => String(v ?? '').toLowerCase())
    .join(' ');
  return DUMMY_TEXT_BLOCKLIST.some((d) => combined.includes(d));
}

function sanitizePegawaiList(targetState) {
  if (!Array.isArray(targetState.dataPegawai)) {
    targetState.dataPegawai = [];
  }

  const cleaned = [];
  const seenUser = new Set();

  targetState.dataPegawai.forEach((p) => {
    if (!p || typeof p !== 'object') return;
    const namaClean = String(p.nama || '').trim();
    const namaLow = namaClean.toLowerCase();
    if (!namaClean || DUMMY_PEGAWAI_BLOCKLIST.some((d) => namaLow.includes(d))) return;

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
  const arrayKeys = [
    'announcements', 'notifications', 'kalender', 'agendaGuru',
    'izinTugas', 'dataSiswa', 'presensiSiswa', 'penyambutan',
    'piket', 'todoDivisi', 'disposisi', 'saran', 'rapat', 'bukuTamu'
  ];

  arrayKeys.forEach((key) => {
    if (!Array.isArray(targetState[key])) {
      targetState[key] = [];
    } else {
      targetState[key] = targetState[key].filter((item) => !containsDummyText(item));
    }
  });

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