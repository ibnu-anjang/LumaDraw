import type { EventSettings, Participant, ParticipantPool, Prize } from '../types/index.ts';

// Ubah ke false saat publish untuk event asli agar browser baru langsung kosong bersih (tanpa data contoh)
export const ENABLE_DUMMY_DATA_TOOLS = true;

export const DEFAULT_POOL_ID = 'pool-all';

export const DEFAULT_POOLS: ParticipantPool[] = [
  { id: DEFAULT_POOL_ID, name: 'Semua Peserta' },
  { id: 'pool-vip', name: 'VIP / Member' },
  { id: 'pool-sponsor', name: 'Sponsor / Tamu Khusus' },
];

export const DEFAULT_SETTINGS: EventSettings = {
  title: 'PRESIDENTIAL GOLF INVITATIONAL 2026',
  subtitle: 'Gala Dinner & Grand Lucky Draw • Emerald Ballroom',
  titleMode: 'text',
  titleImageUrl: '',
  logoFrameStyle: 'glass',
  headerLogoSize: 64,
  headerTitleImageSize: 72,
  headerGap: 16,
  excludePreviousWinners: true,
  maxWinsPerParticipant: 1,
  allowForfeitedToRedraw: true,
  soundMuted: false,
  enableCountdown: false,
  showTicker: false,
  tickerSpeedSeconds: 24,
  showForfeitedInViewer: false,
  themePreset: 'emerald-gold',
  customColors: undefined,
  backdropUrl: '',
  backdropDim: 65,
  eventLogoUrl: '',
  lumaWatermarkPosition: 'bottom-right',
  lumaWatermarkSize: 'sm',
  wheelSizePreset: 'lg',
};

export const SAMPLE_PRIZES: Prize[] = [
  {
    id: 'prize-grand',
    name: 'BYD Sealion 7 EV / Paket Umrah VIP',
    category: 'Grand Prize',
    totalQuota: 1,
    remainingQuota: 1,
    poolId: DEFAULT_POOL_ID,
  },
  {
    id: 'prize-1st',
    name: 'Full Set Stick Golf Titleist T200',
    category: '1st Prize',
    totalQuota: 2,
    remainingQuota: 2,
    poolId: DEFAULT_POOL_ID,
  },
  {
    id: 'prize-2nd',
    name: 'Smart OLED TV 65 Inch 4K',
    category: '2nd Prize',
    totalQuota: 3,
    remainingQuota: 3,
    poolId: DEFAULT_POOL_ID,
  },
  {
    id: 'prize-door',
    name: 'Voucher Menginap Resort & Green Fee',
    category: 'Doorprize',
    totalQuota: 5,
    remainingQuota: 5,
    poolId: DEFAULT_POOL_ID,
  },
];

export const SAMPLE_PARTICIPANTS: Participant[] = [
  { id: 'p-01', name: 'Budi Santoso', info: 'Flight A • PT Astra International Tbk', poolId: DEFAULT_POOL_ID },
  { id: 'p-02', name: 'Hendra Wijaya', info: 'Flight A • Bank Mandiri', poolId: DEFAULT_POOL_ID },
  { id: 'p-03', name: 'Rina Kusuma', info: 'Flight A • Telkomsel Enterprise', poolId: DEFAULT_POOL_ID },
  { id: 'p-04', name: 'Andi Pratama', info: 'Flight A • Pertamina Hulu Energi', poolId: DEFAULT_POOL_ID },
  { id: 'p-05', name: 'Dewi Lestari', info: 'Flight B • BCA Prioritas', poolId: DEFAULT_POOL_ID },
  { id: 'p-06', name: 'Fajar Nugroho', info: 'Flight B • Adaro Energy', poolId: DEFAULT_POOL_ID },
  { id: 'p-07', name: 'Siti Rahmawati', info: 'Flight B • Sinarmas Land', poolId: DEFAULT_POOL_ID },
  { id: 'p-08', name: 'Reza Mahendra', info: 'Flight B • Indofood Sukses Makmur', poolId: DEFAULT_POOL_ID },
  { id: 'p-09', name: 'Kevin Tanoto', info: 'Flight C • Royal Golf Club', poolId: DEFAULT_POOL_ID },
  { id: 'p-10', name: 'Maya Sari', info: 'Flight C • Ciputra Group', poolId: DEFAULT_POOL_ID },
  { id: 'p-11', name: 'Dimas Setiawan', info: 'Flight C • Bank BRI', poolId: DEFAULT_POOL_ID },
  { id: 'p-12', name: 'Nadia Putri', info: 'Flight C • Garuda Indonesia', poolId: DEFAULT_POOL_ID },
  { id: 'p-13', name: 'Tommy Gunawan', info: 'Flight D • Djarum Foundation', poolId: DEFAULT_POOL_ID },
  { id: 'p-14', name: 'Arif Rahman', info: 'Flight D • PLN Persero', poolId: DEFAULT_POOL_ID },
  { id: 'p-15', name: 'Clarissa Halim', info: 'Flight D • Pondok Indah Golf', poolId: DEFAULT_POOL_ID },
  { id: 'p-16', name: 'Yoga Permana', info: 'Flight D • Semen Indonesia', poolId: DEFAULT_POOL_ID },
  { id: 'p-17', name: 'Bagus Hartono', info: 'VIP Guest • Kemenpora RI', poolId: DEFAULT_POOL_ID },
  { id: 'p-18', name: 'Lina Marlina', info: 'VIP Guest • Pondok Indah Resort', poolId: DEFAULT_POOL_ID },
  { id: 'p-19', name: 'Eko Prasetyo', info: 'Flight E • United Tractors', poolId: DEFAULT_POOL_ID },
  { id: 'p-20', name: 'Vanessa Lim', info: 'Flight E • Agung Sedayu Group', poolId: DEFAULT_POOL_ID },
];
