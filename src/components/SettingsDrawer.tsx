import { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderPlus,
  Gift,
  GripVertical,
  Image as ImageIcon,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  CustomThemeColors,
  EventSettings,
  LogoFrameStyle,
  Participant,
  ParticipantPool,
  Prize,
  WatermarkPosition,
  WatermarkSize,
} from '../types';
import { downloadParticipantTemplateXlsx } from '../utils/export';
import { getThemePreset, THEME_LIST } from '../utils/themes';
import { ConfirmModal } from './ConfirmModal';
import { CropTargetKind, ImageCropModal } from './ImageCropModal';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  pools: ParticipantPool[];
  onCreatePool: (name: string) => string;
  onRenamePool: (poolId: string, name: string) => void;
  onDeletePool: (poolId: string) => void;
  participants: Participant[];
  onAddParticipants: (newList: Participant[], replacePoolId?: string) => void;
  onUpdateParticipant: (id: string, name: string, info: string) => void;
  onDeleteParticipant: (id: string) => void;
  onClearPoolParticipants: (poolId: string) => void;
  prizes: Prize[];
  onAddPrize: (prize: Omit<Prize, 'id'>) => void;
  onUpdatePrize: (
    id: string,
    patch: Partial<Pick<Prize, 'category' | 'name' | 'poolId'>>
  ) => void;
  onUpdatePrizeQuota: (id: string, totalQuota: number) => void;
  onUpdatePrizeImage: (id: string, imageUrl?: string) => void;
  onMovePrize: (id: string, direction: 'up' | 'down') => void;
  onReorderPrizes: (fromIndex: number, toIndex: number) => void;
  onRefillPrizeQuota: (id: string) => void;
  onDeletePrize: (id: string) => void;
  settings: EventSettings;
  onUpdateSettings: (patch: Partial<EventSettings>) => void;
  onTotalReset: () => void;
}

type TabKey = 'appearance' | 'participants' | 'prizes';

const CATEGORY_QUICK_TAGS = [
  'Grand Prize',
  'Doorprize',
  'Voucher',
  'Merchandise',
  'VIP',
] as const;

function suggestCategoryFromName(name: string): string | null {
  const lower = name.toLowerCase();
  if (!lower.trim()) return null;
  if (/voucher|tiket|ticket|hotel|menginap|green fee|kupon/.test(lower)) return 'Voucher';
  if (/grand|utama|mobil|motor|umrah|emas|gold|ev\b/.test(lower)) return 'Grand Prize';
  if (/merch|kaos|jersey|topi|tumbler|tas|bag|stick|golf/.test(lower)) return 'Merchandise';
  if (/vip|eksklusif|exclusive/.test(lower)) return 'VIP';
  return null;
}

export function SettingsDrawer({
  isOpen,
  onClose,
  pools,
  onCreatePool,
  onRenamePool,
  onDeletePool,
  participants,
  onAddParticipants,
  onUpdateParticipant,
  onDeleteParticipant,
  onClearPoolParticipants,
  prizes,
  onAddPrize,
  onUpdatePrize,
  onUpdatePrizeQuota,
  onUpdatePrizeImage,
  onMovePrize,
  onReorderPrizes,
  onRefillPrizeQuota,
  onDeletePrize,
  settings,
  onUpdateSettings,
  onTotalReset,
}: SettingsDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('appearance');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Pool & Participants state
  const [selectedPoolId, setSelectedPoolId] = useState<string>(
    () => pools[0]?.id || 'pool-all'
  );
  const [newPoolName, setNewPoolName] = useState('');
  const [showNewPoolForm, setShowNewPoolForm] = useState(false);
  const [renamingPoolId, setRenamingPoolId] = useState<string | null>(null);
  const [renamePoolDraft, setRenamePoolDraft] = useState('');
  const [poolToDelete, setPoolToDelete] = useState<ParticipantPool | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [quickName, setQuickName] = useState('');
  const [quickInfo, setQuickInfo] = useState('');
  const [editingParticipantId, setEditingParticipantId] = useState<string | null>(null);
  const [editPartName, setEditPartName] = useState('');
  const [editPartInfo, setEditPartInfo] = useState('');
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [bulkText, setBulkText] = useState('');

  // Prizes state
  const [newPrizeCategory, setNewPrizeCategory] = useState('');
  const [newPrizeName, setNewPrizeName] = useState('');
  const [newPrizeQuota, setNewPrizeQuota] = useState(1);
  const [newPrizePoolId, setNewPrizePoolId] = useState<string>(
    () => pools[0]?.id || 'pool-all'
  );
  const [newPrizeImage, setNewPrizeImage] = useState<string>('');
  const [editingPrizeId, setEditingPrizeId] = useState<string | null>(null);
  const [editPrizeCategory, setEditPrizeCategory] = useState('');
  const [editPrizeName, setEditPrizeName] = useState('');
  const [draggedPrizeIdx, setDraggedPrizeIdx] = useState<number | null>(null);
  const [dragOverPrizeIdx, setDragOverPrizeIdx] = useState<number | null>(null);

  // Integrated Crop Modal state
  const [cropSession, setCropSession] = useState<{
    src: string;
    kind: CropTargetKind;
    preserveTransparency: boolean;
    targetPrizeId?: string;
  } | null>(null);

  // Modals
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearParticipantsOpen, setConfirmClearParticipantsOpen] = useState(false);

  const suggestedCategory = useMemo(() => {
    const sug = suggestCategoryFromName(newPrizeName);
    if (!sug || newPrizeCategory.trim().toLowerCase() === sug.toLowerCase()) {
      return null;
    }
    return sug;
  }, [newPrizeName, newPrizeCategory]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  const handleSettingsPatch = (patch: Partial<EventSettings>, message?: string) => {
    onUpdateSettings(patch);
    if (message) showToast(message);
  };

  const activePool = pools.find((p) => p.id === selectedPoolId) || pools[0];
  const currentPoolId = activePool?.id || 'pool-all';

  const poolParticipants = participants.filter(
    (p) => (p.poolId || 'pool-all') === currentPoolId
  );

  const filteredParticipants = poolParticipants.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.info.toLowerCase().includes(q);
  });

  // Trigger ImageCropModal for any uploaded image file
  const openCropForFile = (
    file: File,
    kind: CropTargetKind,
    targetPrizeId?: string
  ) => {
    const reader = new FileReader();
    reader.onload = () => {
      const preserveTransparency =
        file.type === 'image/png' || file.type === 'image/webp';
      setCropSession({
        src: String(reader.result),
        kind,
        preserveTransparency,
        targetPrizeId,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleCropConfirmed = (croppedDataUrl: string) => {
    if (!cropSession) return;
    if (cropSession.kind === 'logo') {
      handleSettingsPatch({ eventLogoUrl: croppedDataUrl }, 'Logo acara disimpan.');
    } else if (cropSession.kind === 'title-banner') {
      handleSettingsPatch(
        { titleImageUrl: croppedDataUrl, titleMode: 'image' },
        'Gambar judul acara disimpan.'
      );
    } else if (cropSession.kind === 'backdrop') {
      handleSettingsPatch({ backdropUrl: croppedDataUrl }, 'Backdrop panggung diperbarui.');
    } else if (cropSession.kind === 'prize') {
      if (cropSession.targetPrizeId) {
        onUpdatePrizeImage(cropSession.targetPrizeId, croppedDataUrl);
        showToast('Foto hadiah diperbarui.');
      } else {
        setNewPrizeImage(croppedDataUrl);
        showToast('Foto hadiah siap ditambahkan.');
      }
    }
    setCropSession(null);
  };

  // Pool handlers
  const handleAddPoolSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPoolName.trim();
    if (!trimmed) return;
    const createdId = onCreatePool(trimmed);
    setSelectedPoolId(createdId);
    setNewPoolName('');
    setShowNewPoolForm(false);
    showToast(`Pool "${trimmed}" dibuat.`);
  };

  // Participant handlers (scoped to currentPoolId)
  const deduplicateIncoming = (incoming: Participant[], replacePool: boolean) => {
    if (!skipDuplicates) return { unique: incoming, skippedCount: 0 };
    const seen = new Set(
      replacePool
        ? []
        : poolParticipants.map(
            (p) => `${p.name.toLowerCase().trim()}|${p.info.toLowerCase().trim()}`
          )
    );
    const unique: Participant[] = [];
    let skippedCount = 0;

    for (const item of incoming) {
      const key = `${item.name.toLowerCase().trim()}|${item.info.toLowerCase().trim()}`;
      if (seen.has(key)) {
        skippedCount += 1;
      } else {
        seen.add(key);
        unique.push(item);
      }
    }
    return { unique, skippedCount };
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const name = quickName.trim();
    if (!name) return;
    const info = quickInfo.trim();

    const { unique, skippedCount } = deduplicateIncoming(
      [
        {
          id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          info,
          poolId: currentPoolId,
        },
      ],
      false
    );

    if (unique.length > 0) {
      onAddParticipants(unique);
      setQuickName('');
      setQuickInfo('');
      showToast(`"${name}" ditambahkan ke ${activePool?.name}.`);
    } else if (skippedCount > 0) {
      showToast(`"${name}" sudah ada di pool ini.`);
    }
  };

  const startEditParticipant = (p: Participant) => {
    setEditingParticipantId(p.id);
    setEditPartName(p.name);
    setEditPartInfo(p.info);
  };

  const saveEditParticipant = (id: string) => {
    if (!editPartName.trim()) return;
    onUpdateParticipant(id, editPartName.trim(), editPartInfo.trim());
    setEditingParticipantId(null);
    showToast('Data peserta diperbarui.');
  };

  const handleBulkPaste = (replacePool = false) => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const parsed: Participant[] = lines
      .map((line, idx) => {
        const parts = line.includes('|')
          ? line.split('|')
          : line.includes('\t')
          ? line.split('\t')
          : [line, ''];
        const name = (parts[0] || '').trim();
        const info = parts.slice(1).join(' ').trim();
        return {
          id: `p-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          info,
          poolId: currentPoolId,
        };
      })
      .filter((p) => p.name.length > 0);

    const { unique, skippedCount } = deduplicateIncoming(parsed, replacePool);
    if (unique.length > 0 || replacePool) {
      onAddParticipants(unique, replacePool ? currentPoolId : undefined);
      setBulkText('');
      showToast(
        `${unique.length} peserta ${
          replacePool ? `mengganti pool ${activePool?.name}` : `ditambahkan ke ${activePool?.name}`
        }${skippedCount > 0 ? ` (${skippedCount} duplikat dilewati)` : ''}.`
      );
    } else {
      showToast(`Semua ${skippedCount} baris sudah ada di pool ini.`);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });

      const parsed: Participant[] = [];
      rows.forEach((row, idx) => {
        const keys = Object.keys(row);
        const nameKey =
          keys.find((k) => /nama|name|peserta|participant/i.test(k)) || keys[0];
        const infoKey =
          keys.find((k) => /info|flight|perusahaan|company|club|keterangan/i.test(k)) || keys[1];

        const name = String(row[nameKey] ?? '').trim();
        const info = infoKey ? String(row[infoKey] ?? '').trim() : '';

        if (name) {
          parsed.push({
            id: `xls-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            name,
            info,
            poolId: currentPoolId,
          });
        }
      });

      if (parsed.length > 0) {
        const { unique, skippedCount } = deduplicateIncoming(parsed, false);
        if (unique.length > 0) onAddParticipants(unique);
        showToast(
          `Impor ke ${activePool?.name}: ${unique.length} ditambahkan${
            skippedCount > 0 ? `, ${skippedCount} duplikat dilewati` : ''
          }.`
        );
      } else {
        showToast('Tidak ada baris nama yang valid ditemukan.');
      }
    } catch {
      showToast('Gagal membaca file Excel/CSV.');
    }

    e.target.value = '';
  };

  // Custom Colors helpers
  const activePreset = getThemePreset(settings.themePreset, settings.customColors);
  const currentCustomColors: CustomThemeColors = settings.customColors || {
    bgPrimary: activePreset.cssVars['--ld-bg-mid'],
    bgSecondary: activePreset.cssVars['--ld-bg-top'],
    accent: activePreset.accentHex,
    wheelPalette: [
      activePreset.wheelSegments[0].bg,
      activePreset.wheelSegments[1].bg,
      activePreset.wheelSegments[2].bg,
      activePreset.wheelSegments[3].bg,
    ],
  };

  const updateCustomColor = (patch: Partial<CustomThemeColors>) => {
    onUpdateSettings({
      customColors: {
        ...currentCustomColors,
        ...patch,
      },
    });
  };

  const updateWheelSegmentColor = (index: number, hex: string) => {
    const nextWheel: [string, string, string, string] = [...currentCustomColors.wheelPalette] as [
      string,
      string,
      string,
      string,
    ];
    nextWheel[index] = hex;
    updateCustomColor({ wheelPalette: nextWheel });
  };

  // Prize handlers
  const handleCreatePrize = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrizeName.trim()) return;
    const quota = Math.max(1, Math.floor(newPrizeQuota || 1));
    onAddPrize({
      category: newPrizeCategory.trim(),
      name: newPrizeName.trim(),
      totalQuota: quota,
      remainingQuota: quota,
      imageUrl: newPrizeImage || undefined,
      poolId: newPrizePoolId || pools[0]?.id || 'pool-all',
    });
    setNewPrizeName('');
    setNewPrizeCategory('');
    setNewPrizeQuota(1);
    setNewPrizeImage('');
    showToast('Hadiah baru ditambahkan.');
  };

  const startEditPrize = (prize: Prize) => {
    setEditingPrizeId(prize.id);
    setEditPrizeCategory(prize.category);
    setEditPrizeName(prize.name);
  };

  const saveEditPrize = (id: string) => {
    if (!editPrizeName.trim()) return;
    onUpdatePrize(id, {
      category: editPrizeCategory.trim(),
      name: editPrizeName.trim(),
    });
    setEditingPrizeId(null);
    showToast('Hadiah diperbarui.');
  };

  const tickerSpeedLabel =
    settings.tickerSpeedSeconds <= 16
      ? 'Cepat'
      : settings.tickerSpeedSeconds >= 36
      ? 'Lambat'
      : 'Normal';

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
      />

      <aside
        className="fixed inset-y-0 left-0 z-50 flex w-full max-w-2xl flex-col border-r shadow-2xl"
        style={{
          backgroundColor: 'var(--ld-drawer-bg)',
          borderColor: 'var(--ld-card-border)',
          color: 'var(--ld-text-main)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2
              className="font-display text-2xl font-bold"
              style={{ color: 'var(--ld-accent-bright)' }}
            >
              Pengaturan Acara
            </h2>
            <p className="text-xs" style={{ color: 'var(--ld-text-muted)' }}>
              Tampilan, multi-pool peserta, dan manajemen hadiah
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 p-2 text-white/75 hover:bg-white/10 hover:text-white transition cursor-pointer"
            aria-label="Tutup pengaturan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3 Clean Primary Tabs */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 bg-black/25 p-2.5">
          {(
            [
              { key: 'appearance', label: 'Tampilan & Acara', icon: Palette },
              { key: 'participants', label: `Peserta (${participants.length})`, icon: Users },
              { key: 'prizes', label: `Hadiah (${prizes.length})`, icon: Gift },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-xs font-bold transition cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--ld-accent)',
                        color: 'var(--ld-accent-contrast)',
                      }
                    : { color: 'rgba(255,255,255,0.75)' }
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Toast Notification Banner */}
        {toastMsg && (
          <div className="mx-6 mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 animate-winner-pop">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* ==================== TAB 1: TAMPILAN & ACARA ==================== */}
          {activeTab === 'appearance' && (
            <div className="space-y-5">
              {/* Sub-section 1: Judul, Banner & Logo Acara */}
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-4">
                <div
                  className="text-xs font-bold tracking-wider uppercase"
                  style={{ color: 'var(--ld-accent)' }}
                >
                  Judul Acara, Banner & Logo
                </div>

                {/* Title Mode Switch */}
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-black/30 p-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleSettingsPatch({ titleMode: 'text' }, 'Mode judul: Teks.')
                    }
                    className="rounded-lg py-1.5 text-xs font-bold transition cursor-pointer"
                    style={
                      settings.titleMode === 'text'
                        ? {
                            backgroundColor: 'var(--ld-accent)',
                            color: 'var(--ld-accent-contrast)',
                          }
                        : { color: 'rgba(255,255,255,0.75)' }
                    }
                  >
                    Judul Teks
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSettingsPatch({ titleMode: 'image' }, 'Mode judul: Gambar Banner.')
                    }
                    className="rounded-lg py-1.5 text-xs font-bold transition cursor-pointer"
                    style={
                      settings.titleMode === 'image'
                        ? {
                            backgroundColor: 'var(--ld-accent)',
                            color: 'var(--ld-accent-contrast)',
                          }
                        : { color: 'rgba(255,255,255,0.75)' }
                    }
                  >
                    Gambar Judul / Banner
                  </button>
                </div>

                {settings.titleMode === 'text' ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-white/75 mb-1">
                        Judul Acara
                      </label>
                      <input
                        type="text"
                        value={settings.title}
                        onChange={(e) => onUpdateSettings({ title: e.target.value })}
                        onBlur={() => showToast('Judul acara tersimpan.')}
                        className="w-full rounded-xl border border-white/15 px-3.5 py-2 text-sm font-semibold outline-none focus:border-white/50"
                        style={{
                          backgroundColor: 'var(--ld-input-bg)',
                          color: 'var(--ld-accent-bright)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-white/75 mb-1">
                        Sub-judul / Lokasi Ballroom
                      </label>
                      <input
                        type="text"
                        value={settings.subtitle}
                        onChange={(e) => onUpdateSettings({ subtitle: e.target.value })}
                        onBlur={() => showToast('Sub-judul acara tersimpan.')}
                        className="w-full rounded-xl border border-white/15 px-3.5 py-2 text-sm text-white outline-none focus:border-white/50"
                        style={{ backgroundColor: 'var(--ld-input-bg)' }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white/85">
                        Upload Gambar Judul / Tipografi Acara
                      </span>
                      <div className="flex items-center gap-2">
                        <label
                          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer hover:brightness-110"
                          style={{
                            backgroundColor: 'var(--ld-accent)',
                            color: 'var(--ld-accent-contrast)',
                          }}
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>{settings.titleImageUrl ? 'Ganti & Crop' : 'Upload & Crop'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) openCropForFile(f, 'title-banner');
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                        {settings.titleImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSettingsPatch({ titleImageUrl: '' }, 'Gambar judul dihapus.')
                            }
                            className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-200 cursor-pointer"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>

                    {settings.titleImageUrl && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-white/70">
                          <span>Tinggi Gambar Judul</span>
                          <span>{settings.headerTitleImageSize}px</span>
                        </div>
                        <input
                          type="range"
                          min={44}
                          max={140}
                          value={settings.headerTitleImageSize}
                          onChange={(e) =>
                            onUpdateSettings({ headerTitleImageSize: Number(e.target.value) })
                          }
                          className="w-full cursor-pointer"
                          style={{ accentColor: 'var(--ld-accent)' }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Event Logo Upload + Frame Styling */}
                <div className="border-t border-white/10 pt-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-white/90">
                        Logo Acara / Sponsor (Opsional)
                      </div>
                      <div className="text-[11px] text-white/55">
                        Bersanding rapi dengan judul; LumaDraw otomatis jadi badge kecil
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label
                        className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer"
                        style={{
                          borderColor: 'var(--ld-card-border)',
                          backgroundColor: 'var(--ld-accent-soft)',
                          color: 'var(--ld-accent-bright)',
                        }}
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        <span>{settings.eventLogoUrl ? 'Ganti & Crop' : 'Upload Logo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) openCropForFile(f, 'logo');
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                      {settings.eventLogoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSettingsPatch({ eventLogoUrl: '' }, 'Logo acara dihapus.')
                          }
                          className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-200 cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Frame Style Selector */}
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold text-white/75">
                      Styling Frame Logo & Banner Judul
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {(
                        [
                          { id: 'none', label: 'Tanpa Border' },
                          { id: 'thin-gold', label: 'Border Emas' },
                          { id: 'glass', label: 'Card Kaca' },
                          { id: 'light-bg', label: 'Latar Putih' },
                        ] as { id: LogoFrameStyle; label: string }[]
                      ).map((st) => {
                        const active = settings.logoFrameStyle === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() =>
                              handleSettingsPatch(
                                { logoFrameStyle: st.id },
                                `Frame: ${st.label}.`
                              )
                            }
                            className="rounded-xl border px-2 py-1.5 text-[11px] font-bold transition cursor-pointer"
                            style={
                              active
                                ? {
                                    backgroundColor: 'var(--ld-accent)',
                                    color: 'var(--ld-accent-contrast)',
                                    borderColor: 'var(--ld-accent)',
                                  }
                                : {
                                    borderColor: 'rgba(255,255,255,0.15)',
                                    backgroundColor: 'rgba(255,255,255,0.04)',
                                    color: 'rgba(255,255,255,0.8)',
                                  }
                            }
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Logo Size & Spacing Sliders */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {settings.eventLogoUrl && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-white/70">
                          <span>Ukuran Logo Acara</span>
                          <span>{settings.headerLogoSize}px</span>
                        </div>
                        <input
                          type="range"
                          min={40}
                          max={120}
                          value={settings.headerLogoSize}
                          onChange={(e) =>
                            onUpdateSettings({ headerLogoSize: Number(e.target.value) })
                          }
                          className="w-full cursor-pointer"
                          style={{ accentColor: 'var(--ld-accent)' }}
                        />
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-white/70">
                        <span>Jarak Logo & Judul</span>
                        <span>{settings.headerGap}px</span>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={48}
                        value={settings.headerGap}
                        onChange={(e) =>
                          onUpdateSettings({ headerGap: Number(e.target.value) })
                        }
                        className="w-full cursor-pointer"
                        style={{ accentColor: 'var(--ld-accent)' }}
                      />
                    </div>
                  </div>

                  {/* LumaDraw Watermark Position & Size */}
                  {settings.eventLogoUrl && (
                    <div className="border-t border-white/10 pt-3 space-y-2">
                      <div className="text-[11px] font-semibold text-white/75">
                        Posisi & Ukuran Watermark "Powered by LumaDraw"
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'bottom-right', label: 'Kanan Bawah' },
                            { id: 'bottom-left', label: 'Kiri Bawah' },
                            { id: 'header-side', label: 'Header Samping' },
                          ] as { id: WatermarkPosition; label: string }[]
                        ).map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() =>
                              handleSettingsPatch({ lumaWatermarkPosition: pos.id })
                            }
                            className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                            style={
                              settings.lumaWatermarkPosition === pos.id
                                ? {
                                    borderColor: 'var(--ld-accent)',
                                    backgroundColor: 'var(--ld-accent-soft)',
                                    color: 'var(--ld-accent-bright)',
                                  }
                                : { borderColor: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.7)' }
                            }
                          >
                            {pos.label}
                          </button>
                        ))}
                        {(
                          [
                            { id: 'sm', label: 'Kecil' },
                            { id: 'md', label: 'Sedang' },
                          ] as { id: WatermarkSize; label: string }[]
                        ).map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() =>
                              handleSettingsPatch({ lumaWatermarkSize: sz.id })
                            }
                            className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                            style={
                              settings.lumaWatermarkSize === sz.id
                                ? {
                                    borderColor: 'var(--ld-accent)',
                                    backgroundColor: 'var(--ld-accent-soft)',
                                    color: 'var(--ld-accent-bright)',
                                  }
                                : { borderColor: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.7)' }
                            }
                          >
                            {sz.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Sub-section 2: Preset Tema & Custom Color Picker */}
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs font-bold tracking-wider uppercase"
                    style={{ color: 'var(--ld-accent)' }}
                  >
                    Tema Warna & Custom Color Picker
                  </span>
                  {settings.customColors && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSettingsPatch(
                          { customColors: undefined },
                          'Kembali ke warna preset bawaan.'
                        )
                      }
                      className="rounded-lg border border-white/20 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/85 hover:bg-white/15 cursor-pointer"
                    >
                      Reset ke Warna Preset
                    </button>
                  )}
                </div>

                {/* 4 Presets */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {THEME_LIST.map((preset) => {
                    const selected =
                      !settings.customColors && settings.themePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          handleSettingsPatch(
                            { themePreset: preset.id, customColors: undefined },
                            `Tema diganti ke ${preset.name}.`
                          )
                        }
                        className="flex items-center gap-3 rounded-2xl border p-2.5 text-left transition cursor-pointer"
                        style={{
                          backgroundColor: selected ? 'var(--ld-accent-soft)' : 'rgba(0,0,0,0.25)',
                          borderColor: selected ? preset.accentHex : 'rgba(255,255,255,0.12)',
                        }}
                      >
                        <div className="flex h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-white/25">
                          <div
                            className="h-full w-1/2"
                            style={{ backgroundColor: preset.swatchPrimary }}
                          />
                          <div
                            className="h-full w-1/2"
                            style={{ backgroundColor: preset.swatchAccent }}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white">{preset.name}</span>
                            {selected && (
                              <Check className="h-3.5 w-3.5" style={{ color: preset.accentHex }} />
                            )}
                          </div>
                          <div className="truncate text-[10px] text-white/60">{preset.subtitle}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Color Pickers */}
                <div className="border-t border-white/10 pt-3 space-y-3">
                  <div className="text-[11px] font-semibold text-white/80">
                    Atur Warna Kustom (Langsung Update Panggung & Roda)
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <label className="flex items-center justify-between rounded-xl border border-white/15 bg-black/25 px-2.5 py-2 text-[11px] cursor-pointer">
                      <span>Latar Utama</span>
                      <input
                        type="color"
                        value={currentCustomColors.bgPrimary}
                        onChange={(e) => updateCustomColor({ bgPrimary: e.target.value })}
                        className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                      />
                    </label>
                    <label className="flex items-center justify-between rounded-xl border border-white/15 bg-black/25 px-2.5 py-2 text-[11px] cursor-pointer">
                      <span>Latar Atas</span>
                      <input
                        type="color"
                        value={currentCustomColors.bgSecondary}
                        onChange={(e) => updateCustomColor({ bgSecondary: e.target.value })}
                        className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                      />
                    </label>
                    <label className="flex items-center justify-between rounded-xl border border-white/15 bg-black/25 px-2.5 py-2 text-[11px] cursor-pointer">
                      <span>Aksen/Teks</span>
                      <input
                        type="color"
                        value={currentCustomColors.accent}
                        onChange={(e) => updateCustomColor({ accent: e.target.value })}
                        className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                      />
                    </label>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[11px] text-white/70">
                      4 Warna Segmen Roda Undian (Spinning Wheel)
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {currentCustomColors.wheelPalette.map((col, idx) => (
                        <label
                          key={idx}
                          className="flex items-center justify-between rounded-xl border border-white/15 bg-black/25 px-2 py-1.5 text-[11px] cursor-pointer"
                        >
                          <span>#{idx + 1}</span>
                          <input
                            type="color"
                            value={col}
                            onChange={(e) => updateWheelSegmentColor(idx, e.target.value)}
                            className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sub-section 3: Running Text, Backdrop & Efek */}
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-4">
                <div
                  className="text-xs font-bold tracking-wider uppercase"
                  style={{ color: 'var(--ld-accent)' }}
                >
                  Running Text, Backdrop & Efek Panggung
                </div>

                {/* Running Text Controls */}
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Aktifkan Running Text Pemenang
                    </div>
                    <div className="text-[11px] text-white/60">
                      Pita berjalan di bagian bawah panggung & layar penonton
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showTicker}
                    onChange={(e) =>
                      handleSettingsPatch(
                        { showTicker: e.target.checked },
                        e.target.checked ? 'Running text aktif.' : 'Running text dimatikan.'
                      )
                    }
                    className="h-4 w-4 cursor-pointer"
                    style={{ accentColor: 'var(--ld-accent)' }}
                  />
                </label>

                {settings.showTicker && (
                  <div className="space-y-1.5 rounded-xl bg-black/25 p-3">
                    <div className="flex justify-between text-[11px] text-white/80">
                      <span>Kecepatan Running Text ({tickerSpeedLabel})</span>
                      <span>{settings.tickerSpeedSeconds}s / putaran</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={55}
                      value={settings.tickerSpeedSeconds}
                      onChange={(e) =>
                        onUpdateSettings({ tickerSpeedSeconds: Number(e.target.value) })
                      }
                      className="w-full cursor-pointer"
                      style={{ accentColor: 'var(--ld-accent)' }}
                    />
                    <div className="flex justify-between text-[10px] text-white/45">
                      <span>Cepat (10s)</span>
                      <span>Normal (24s)</span>
                      <span>Lambat (55s)</span>
                    </div>
                  </div>
                )}

                <label className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Tampilkan Pemenang Hangus di Layar & Recap
                    </div>
                    <div className="text-[11px] text-white/60">
                      Jika mati, nama Hangus otomatis hilang dari Running Text & Recap (tetap tercatat di riwayat/ekspor)
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showForfeitedInViewer}
                    onChange={(e) =>
                      handleSettingsPatch({ showForfeitedInViewer: e.target.checked })
                    }
                    className="h-4 w-4 shrink-0 cursor-pointer"
                    style={{ accentColor: 'var(--ld-accent)' }}
                  />
                </label>

                {/* Backdrop Upload */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <span className="text-xs text-white/85">Foto Backdrop Panggung</span>
                  <div className="flex items-center gap-2">
                    <label
                      className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer"
                      style={{
                        borderColor: 'var(--ld-card-border)',
                        backgroundColor: 'var(--ld-accent-soft)',
                        color: 'var(--ld-accent-bright)',
                      }}
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>{settings.backdropUrl ? 'Ganti & Crop' : 'Upload Backdrop'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) openCropForFile(f, 'backdrop');
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                    {settings.backdropUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSettingsPatch({ backdropUrl: '' }, 'Backdrop dihapus.')
                        }
                        className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-200 cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>

                {settings.backdropUrl && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-white/70">
                      <span>Kegelapan Overlay</span>
                      <span>{settings.backdropDim}%</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={90}
                      value={settings.backdropDim}
                      onChange={(e) =>
                        onUpdateSettings({ backdropDim: Number(e.target.value) })
                      }
                      className="w-full cursor-pointer"
                      style={{ accentColor: 'var(--ld-accent)' }}
                    />
                  </div>
                )}

                <label className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Hitung Mundur Interaktif (3 - 2 - 1)
                    </div>
                    <div className="text-[11px] text-white/60">
                      Tampilkan hitung mundur besar sebelum drum/roda mulai berputar
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.enableCountdown}
                    onChange={(e) =>
                      handleSettingsPatch({ enableCountdown: e.target.checked })
                    }
                    className="h-4 w-4 cursor-pointer"
                    style={{ accentColor: 'var(--ld-accent)' }}
                  />
                </label>
              </div>

              {/* Reset Data */}
              <div className="rounded-2xl border border-rose-500/35 bg-rose-950/25 p-4 space-y-3">
                <div className="text-xs font-bold tracking-wider text-rose-300 uppercase">
                  Reset Data Aplikasi
                </div>
                <p className="text-xs leading-relaxed text-white/70">
                  Menghapus seluruh riwayat undian dan mengembalikan pool, peserta, hadiah, serta warna ke data awal.
                </p>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-600/85 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 transition cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset Total Aplikasi</span>
                </button>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: PESERTA (MULTI-POOL) ==================== */}
          {activeTab === 'participants' && (
            <>
              {/* Pool / Group Management Bar */}
              <div className="rounded-2xl border border-white/15 bg-black/25 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="text-xs font-bold tracking-wider uppercase"
                    style={{ color: 'var(--ld-accent)' }}
                  >
                    Pool / Grup Peserta
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewPoolForm((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-white/90 hover:bg-white/10 cursor-pointer"
                  >
                    <FolderPlus className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                    <span>+ Pool Baru</span>
                  </button>
                </div>

                {showNewPoolForm && (
                  <form onSubmit={handleAddPoolSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={newPoolName}
                      onChange={(e) => setNewPoolName(e.target.value)}
                      placeholder="Nama pool baru (mis. VIP / Member)"
                      className="flex-1 rounded-xl border border-white/20 px-3 py-1.5 text-xs text-white outline-none"
                      style={{ backgroundColor: 'var(--ld-input-bg)' }}
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--ld-accent)',
                        color: 'var(--ld-accent-contrast)',
                      }}
                    >
                      Buat
                    </button>
                  </form>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {pools.map((pool) => {
                    const count = participants.filter(
                      (p) => (p.poolId || 'pool-all') === pool.id
                    ).length;
                    const active = pool.id === currentPoolId;
                    const isDefault = pool.id === pools[0]?.id;

                    if (renamingPoolId === pool.id) {
                      return (
                        <div key={pool.id} className="flex items-center gap-1 rounded-xl bg-black/40 p-1">
                          <input
                            type="text"
                            value={renamePoolDraft}
                            onChange={(e) => setRenamePoolDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && renamePoolDraft.trim()) {
                                onRenamePool(pool.id, renamePoolDraft.trim());
                                setRenamingPoolId(null);
                              }
                            }}
                            className="w-28 rounded-lg px-2 py-1 text-xs text-white outline-none"
                            style={{ backgroundColor: 'var(--ld-input-bg)' }}
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (renamePoolDraft.trim()) {
                                onRenamePool(pool.id, renamePoolDraft.trim());
                                setRenamingPoolId(null);
                              }
                            }}
                            className="rounded p-1 text-emerald-300 hover:bg-white/10 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={pool.id}
                        className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--ld-accent)',
                                color: 'var(--ld-accent-contrast)',
                                borderColor: 'var(--ld-accent)',
                              }
                            : {
                                borderColor: 'rgba(255,255,255,0.15)',
                                backgroundColor: 'rgba(255,255,255,0.05)',
                                color: 'rgba(255,255,255,0.85)',
                              }
                        }
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedPoolId(pool.id)}
                          className="cursor-pointer"
                        >
                          {pool.name} ({count})
                        </button>
                        {active && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingPoolId(pool.id);
                                setRenamePoolDraft(pool.name);
                              }}
                              className="ml-1 opacity-70 hover:opacity-100 cursor-pointer"
                              title="Ubah nama pool"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            {!isDefault && (
                              <button
                                type="button"
                                onClick={() => setPoolToDelete(pool)}
                                className="opacity-70 hover:opacity-100 cursor-pointer"
                                title="Hapus pool"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quick-Add 1 Participant into Active Pool */}
              <form
                onSubmit={handleQuickAdd}
                className="rounded-2xl border bg-black/20 p-4 space-y-3"
                style={{ borderColor: 'var(--ld-card-border)' }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase"
                    style={{ color: 'var(--ld-accent-bright)' }}
                  >
                    <UserPlus className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
                    Tambah Cepat ke "{activePool?.name}"
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBulkImport((prev) => !prev)}
                    className="text-xs font-semibold hover:underline cursor-pointer"
                    style={{ color: 'var(--ld-accent)' }}
                  >
                    {showBulkImport ? 'Tutup Import Massal' : '+ Import Excel / Paste'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <input
                    type="text"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder="Nama Peserta (wajib)"
                    className="sm:col-span-5 rounded-xl border border-white/15 px-3 py-2 text-xs text-white outline-none"
                    style={{ backgroundColor: 'var(--ld-input-bg)' }}
                    required
                  />
                  <input
                    type="text"
                    value={quickInfo}
                    onChange={(e) => setQuickInfo(e.target.value)}
                    placeholder="Info / Flight / Perusahaan"
                    className="sm:col-span-5 rounded-xl border border-white/15 px-3 py-2 text-xs text-white outline-none"
                    style={{ backgroundColor: 'var(--ld-input-bg)' }}
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-bold hover:brightness-110 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ld-accent)',
                      color: 'var(--ld-accent-contrast)',
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambah</span>
                  </button>
                </div>
              </form>

              {showBulkImport && (
                <div className="rounded-2xl border border-white/15 bg-black/25 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase"
                      style={{ color: 'var(--ld-accent)' }}
                    >
                      <FileSpreadsheet className="h-4 w-4" />
                      Import ke Pool "{activePool?.name}"
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={downloadParticipantTemplateXlsx}
                        className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-white/85 hover:bg-white/10 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                        <span>Template .xlsx</span>
                      </button>
                      <label
                        className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--ld-accent-soft)',
                          borderColor: 'var(--ld-card-border)',
                          color: 'var(--ld-accent-bright)',
                        }}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload .xlsx / .csv</span>
                        <input
                          type="file"
                          accept=".xlsx,.xls,.csv"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <textarea
                    rows={4}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={`Paste dari Excel atau ketik format Nama | Info per baris:\nBudi Santoso | Flight A - PT Astra`}
                    className="w-full rounded-xl border border-white/15 p-3 text-xs text-white placeholder:text-white/35 outline-none"
                    style={{ backgroundColor: 'var(--ld-input-bg)' }}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs text-white/80 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={skipDuplicates}
                        onChange={(e) => setSkipDuplicates(e.target.checked)}
                        className="h-4 w-4"
                        style={{ accentColor: 'var(--ld-accent)' }}
                      />
                      <span>Lewati duplikat otomatis</span>
                    </label>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleBulkPaste(false)}
                        disabled={!bulkText.trim()}
                        className="rounded-xl px-3.5 py-1.5 text-xs font-bold hover:brightness-110 disabled:opacity-40 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--ld-accent)',
                          color: 'var(--ld-accent-contrast)',
                        }}
                      >
                        + Tambahkan
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBulkPaste(true)}
                        disabled={!bulkText.trim()}
                        className="rounded-xl border border-white/25 bg-transparent px-3.5 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                      >
                        Ganti Isi Pool Ini
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Draw & Forfeit Rules */}
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-3">
                <div className="space-y-2">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Batas Menang per Peserta (Peserta yang Sama)
                    </div>
                    <div className="text-[11px] text-white/60">
                      Pilih apakah pemenang Sah dikunci (1x), boleh menang hingga 2x, atau bebas menang berulang kali
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { value: 1, label: '1x (Sekali Saja)' },
                        { value: 2, label: 'Maks 2x' },
                        { value: 0, label: 'Bebas (Tak Terbatas)' },
                      ] as const
                    ).map((opt) => {
                      const active = settings.maxWinsPerParticipant === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            handleSettingsPatch(
                              {
                                maxWinsPerParticipant: opt.value,
                                excludePreviousWinners: opt.value === 1,
                              },
                              `Batas menang: ${opt.label}.`
                            )
                          }
                          className="rounded-xl border px-2 py-2 text-[11px] font-bold transition cursor-pointer"
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--ld-accent)',
                                  color: 'var(--ld-accent-contrast)',
                                  borderColor: 'var(--ld-accent)',
                                }
                              : {
                                  borderColor: 'rgba(255,255,255,0.15)',
                                  backgroundColor: 'rgba(255,255,255,0.04)',
                                  color: 'rgba(255,255,255,0.8)',
                                }
                          }
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-center justify-between gap-4 border-t border-white/10 pt-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Peserta Hangus bisa ikut kocokan lagi
                    </div>
                    <div className="text-[11px] text-white/60">
                      Jika mati, peserta yang pernah Hangus tetap dikunci keluar dari undian
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.allowForfeitedToRedraw}
                    onChange={(e) =>
                      handleSettingsPatch({ allowForfeitedToRedraw: e.target.checked })
                    }
                    className="h-4 w-4 cursor-pointer"
                    style={{ accentColor: 'var(--ld-accent)' }}
                  />
                </label>
              </div>

              {/* Search & List */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`Cari di pool ${activePool?.name}...`}
                      className="w-full rounded-xl border border-white/15 py-2 pl-9 pr-3 text-xs text-white outline-none"
                      style={{ backgroundColor: 'var(--ld-input-bg)' }}
                    />
                  </div>
                  {poolParticipants.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setConfirmClearParticipantsOpen(true)}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                    >
                      Kosongkan Pool
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  {filteredParticipants.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 py-8 text-center text-xs text-white/50">
                      Belum ada peserta di pool ini.
                    </div>
                  ) : (
                    filteredParticipants.map((p, idx) => {
                      const isEditing = editingParticipantId === p.id;
                      if (isEditing) {
                        return (
                          <div
                            key={p.id}
                            className="flex flex-wrap items-center gap-2 rounded-xl border bg-black/30 p-2.5"
                            style={{ borderColor: 'var(--ld-accent)' }}
                          >
                            <input
                              type="text"
                              value={editPartName}
                              onChange={(e) => setEditPartName(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && saveEditParticipant(p.id)}
                              className="flex-1 min-w-[140px] rounded-lg border border-white/20 px-2.5 py-1.5 text-xs text-white outline-none"
                              style={{ backgroundColor: 'var(--ld-input-bg)' }}
                              autoFocus
                            />
                            <input
                              type="text"
                              value={editPartInfo}
                              onChange={(e) => setEditPartInfo(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && saveEditParticipant(p.id)}
                              placeholder="Info / Flight"
                              className="flex-1 min-w-[140px] rounded-lg border border-white/20 px-2.5 py-1.5 text-xs text-white outline-none"
                              style={{ backgroundColor: 'var(--ld-input-bg)' }}
                            />
                            <button
                              type="button"
                              onClick={() => saveEditParticipant(p.id)}
                              className="rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                              style={{
                                backgroundColor: 'var(--ld-accent)',
                                color: 'var(--ld-accent-contrast)',
                              }}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingParticipantId(null)}
                              className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-white/75 hover:bg-white/10 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-3.5 py-2"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-white">
                              <span
                                className="mr-2 text-xs opacity-70"
                                style={{ color: 'var(--ld-accent)' }}
                              >
                                #{idx + 1}
                              </span>
                              {p.name}
                            </div>
                            {p.info && (
                              <div className="truncate text-xs text-white/60">{p.info}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditParticipant(p)}
                              className="rounded-lg p-1.5 text-white/65 hover:bg-white/10 hover:text-white cursor-pointer"
                              title="Edit peserta"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteParticipant(p.id)}
                              className="rounded-lg p-1.5 text-rose-300/70 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                              title="Hapus peserta"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 3: HADIAH (DRAG & DROP + MULTI-POOL) ==================== */}
          {activeTab === 'prizes' && (
            <>
              <form
                onSubmit={handleCreatePrize}
                className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-3"
              >
                <div
                  className="text-xs font-bold tracking-wider uppercase"
                  style={{ color: 'var(--ld-accent)' }}
                >
                  Tambah Hadiah Baru
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-7">
                    <input
                      type="text"
                      value={newPrizeName}
                      onChange={(e) => setNewPrizeName(e.target.value)}
                      placeholder="Nama Hadiah (mis. Voucher Hotel 2 Malam)"
                      className="w-full rounded-xl border border-white/15 px-3 py-2 text-xs text-white outline-none"
                      style={{ backgroundColor: 'var(--ld-input-bg)' }}
                      required
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      value={newPrizeCategory}
                      onChange={(e) => setNewPrizeCategory(e.target.value)}
                      placeholder="Kategori (Opsional)"
                      className="w-full rounded-xl border border-white/15 px-3 py-2 text-xs text-white outline-none"
                      style={{ backgroundColor: 'var(--ld-input-bg)' }}
                    />
                  </div>
                </div>

                {/* Quick-Tags + Auto-Suggest */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-white/55 uppercase mr-1">
                      Tag Cepat:
                    </span>
                    {CATEGORY_QUICK_TAGS.map((tag) => {
                      const active = newPrizeCategory.trim() === tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setNewPrizeCategory(active ? '' : tag)}
                          className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition cursor-pointer"
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--ld-accent)',
                                  color: 'var(--ld-accent-contrast)',
                                  borderColor: 'var(--ld-accent)',
                                }
                              : {
                                  borderColor: 'rgba(255,255,255,0.15)',
                                  backgroundColor: 'rgba(255,255,255,0.05)',
                                  color: 'rgba(255,255,255,0.8)',
                                }
                          }
                        >
                          {tag}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setNewPrizeCategory('')}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                        newPrizeCategory.trim() === ''
                          ? 'border-white/40 bg-white/15 text-white'
                          : 'border-white/15 bg-transparent text-white/55 hover:text-white'
                      }`}
                    >
                      Tanpa Kategori
                    </button>
                  </div>

                  {suggestedCategory && (
                    <button
                      type="button"
                      onClick={() => setNewPrizeCategory(suggestedCategory)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>
                        Saran kategori: <strong>{suggestedCategory}</strong> (Klik untuk pakai)
                      </span>
                    </button>
                  )}
                </div>

                {/* Pool Source, Quota & Cropped Photo */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={newPrizePoolId}
                      onChange={(e) => setNewPrizePoolId(e.target.value)}
                      className="rounded-xl border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-white outline-none cursor-pointer"
                      style={{ backgroundColor: 'var(--ld-input-bg)' }}
                      title="Sumber Pool Peserta"
                    >
                      {pools.map((pl) => (
                        <option key={pl.id} value={pl.id} className="bg-slate-950 text-white">
                          Pool: {pl.name}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-white/75">Kuota:</span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={newPrizeQuota}
                        onChange={(e) => setNewPrizeQuota(Number(e.target.value))}
                        className="w-16 rounded-xl border border-white/15 px-2.5 py-1.5 text-xs font-bold outline-none"
                        style={{
                          backgroundColor: 'var(--ld-input-bg)',
                          color: 'var(--ld-accent-bright)',
                        }}
                      />
                    </div>

                    <label className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/10 cursor-pointer">
                      <ImageIcon className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                      <span>{newPrizeImage ? 'Foto Siap' : 'Foto + Crop'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) openCropForFile(f, 'prize');
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold hover:brightness-110 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ld-accent)',
                      color: 'var(--ld-accent-contrast)',
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambah</span>
                  </button>
                </div>
              </form>

              <div className="flex items-center justify-between text-[11px] text-white/55 px-1">
                <span>Geser kartu (drag-and-drop) atau pakai panah ↑/↓ untuk ubah urutan</span>
              </div>

              {/* Prize List with Drag-and-Drop & Up/Down Reorder */}
              <div className="space-y-3">
                {prizes.map((prize, idx) => {
                  const isEditingPrize = editingPrizeId === prize.id;
                  const isDragOver = dragOverPrizeIdx === idx && draggedPrizeIdx !== idx;
                  const prizePoolId = prize.poolId || pools[0]?.id || 'pool-all';

                  return (
                    <div
                      key={prize.id}
                      draggable={!isEditingPrize}
                      onDragStart={() => setDraggedPrizeIdx(idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverPrizeIdx !== idx) setDragOverPrizeIdx(idx);
                      }}
                      onDragLeave={() => {
                        if (dragOverPrizeIdx === idx) setDragOverPrizeIdx(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedPrizeIdx !== null && draggedPrizeIdx !== idx) {
                          onReorderPrizes(draggedPrizeIdx, idx);
                          showToast('Urutan hadiah diperbarui.');
                        }
                        setDraggedPrizeIdx(null);
                        setDragOverPrizeIdx(null);
                      }}
                      onDragEnd={() => {
                        setDraggedPrizeIdx(null);
                        setDragOverPrizeIdx(null);
                      }}
                      className={`rounded-2xl border bg-black/20 p-4 space-y-3 transition ${
                        isDragOver ? 'scale-[1.01] ring-2' : ''
                      }`}
                      style={{
                        borderColor: isDragOver ? 'var(--ld-accent)' : 'var(--ld-card-border)',
                        opacity: draggedPrizeIdx === idx ? 0.55 : 1,
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                          <div
                            className="cursor-grab active:cursor-grabbing text-white/40 hover:text-white/80 shrink-0"
                            title="Geser untuk ubah urutan"
                          >
                            <GripVertical className="h-4 w-4" />
                          </div>

                          <div className="flex flex-col gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => onMovePrize(prize.id, 'up')}
                              className="rounded p-0.5 text-white/70 hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                              title="Naikkan urutan"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === prizes.length - 1}
                              onClick={() => onMovePrize(prize.id, 'down')}
                              className="rounded p-0.5 text-white/70 hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                              title="Turunkan urutan"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {prize.imageUrl && (
                            <img
                              src={prize.imageUrl}
                              alt={prize.name}
                              className="h-12 w-12 shrink-0 rounded-xl border border-white/25 object-cover"
                            />
                          )}

                          {isEditingPrize ? (
                            <div className="flex-1 space-y-2">
                              <input
                                type="text"
                                value={editPrizeName}
                                onChange={(e) => setEditPrizeName(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && saveEditPrize(prize.id)}
                                placeholder="Nama Hadiah"
                                className="w-full rounded-lg border border-white/20 px-2.5 py-1 text-xs font-bold text-white outline-none"
                                style={{ backgroundColor: 'var(--ld-input-bg)' }}
                                autoFocus
                              />
                              <input
                                type="text"
                                value={editPrizeCategory}
                                onChange={(e) => setEditPrizeCategory(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && saveEditPrize(prize.id)}
                                placeholder="Kategori (opsional)"
                                className="w-full rounded-lg border border-white/20 px-2.5 py-1 text-xs outline-none"
                                style={{
                                  backgroundColor: 'var(--ld-input-bg)',
                                  color: 'var(--ld-accent-bright)',
                                }}
                              />
                              <div className="flex flex-wrap gap-1">
                                {CATEGORY_QUICK_TAGS.map((tag) => (
                                  <button
                                    key={tag}
                                    type="button"
                                    onClick={() => setEditPrizeCategory(tag)}
                                    className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-white/80 hover:bg-white/15 cursor-pointer"
                                  >
                                    {tag}
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => setEditPrizeCategory('')}
                                  className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-white/60 hover:bg-white/15 cursor-pointer"
                                >
                                  Tanpa Kategori
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-bold text-white/50">
                                  #{idx + 1}
                                </span>
                                {prize.category.trim() && (
                                  <span
                                    className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase"
                                    style={{
                                      backgroundColor: 'var(--ld-accent-soft)',
                                      color: 'var(--ld-accent-bright)',
                                    }}
                                  >
                                    {prize.category}
                                  </span>
                                )}
                              </div>
                              <h4 className="mt-1 truncate text-sm font-bold text-white">
                                {prize.name}
                              </h4>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isEditingPrize ? (
                            <>
                              <button
                                type="button"
                                onClick={() => saveEditPrize(prize.id)}
                                className="rounded-lg p-1.5 cursor-pointer"
                                style={{
                                  backgroundColor: 'var(--ld-accent)',
                                  color: 'var(--ld-accent-contrast)',
                                }}
                                title="Simpan perubahan"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPrizeId(null)}
                                className="rounded-lg border border-white/15 p-1.5 text-white/75 hover:bg-white/10 cursor-pointer"
                                title="Batal"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEditPrize(prize)}
                              className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 transition cursor-pointer"
                              title="Edit hadiah"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}

                          <label
                            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 transition cursor-pointer"
                            title="Upload & crop foto hadiah"
                          >
                            <ImageIcon className="h-4 w-4" />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) openCropForFile(f, 'prize', prize.id);
                                e.target.value = '';
                              }}
                              className="hidden"
                            />
                          </label>
                          {prize.imageUrl && (
                            <button
                              type="button"
                              onClick={() => onUpdatePrizeImage(prize.id, undefined)}
                              className="rounded-lg px-2 py-1 text-[10px] font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                            >
                              Hapus Foto
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeletePrize(prize.id)}
                            disabled={prizes.length <= 1}
                            className="rounded-lg p-1.5 text-rose-300/70 hover:bg-rose-500/20 hover:text-rose-200 disabled:opacity-30 cursor-pointer"
                            title="Hapus hadiah"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <select
                            value={prizePoolId}
                            onChange={(e) => {
                              onUpdatePrize(prize.id, { poolId: e.target.value });
                              showToast('Sumber pool hadiah diperbarui.');
                            }}
                            className="rounded-lg border border-white/15 px-2 py-1 text-[11px] font-semibold text-white outline-none cursor-pointer"
                            style={{ backgroundColor: 'var(--ld-input-bg)' }}
                            title="Sumber Peserta untuk hadiah ini"
                          >
                            {pools.map((pl) => (
                              <option key={pl.id} value={pl.id} className="bg-slate-950 text-white">
                                Pool: {pl.name}
                              </option>
                            ))}
                          </select>

                          <span className="text-white/70">Kuota:</span>
                          <input
                            type="number"
                            min={1}
                            max={200}
                            value={prize.totalQuota}
                            onChange={(e) =>
                              onUpdatePrizeQuota(prize.id, Math.max(1, Number(e.target.value) || 1))
                            }
                            className="w-14 rounded-lg border border-white/15 px-2 py-1 text-center font-bold outline-none"
                            style={{
                              backgroundColor: 'var(--ld-input-bg)',
                              color: 'var(--ld-accent-bright)',
                            }}
                          />
                          <span className="text-white/60">
                            (Sisa:{' '}
                            <strong style={{ color: 'var(--ld-accent-bright)' }}>
                              {prize.remainingQuota}
                            </strong>
                            )
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onRefillPrizeQuota(prize.id);
                            showToast(`Kuota "${prize.name}" diisi ulang.`);
                          }}
                          className="flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer hover:brightness-110"
                          style={{
                            borderColor: 'var(--ld-card-border)',
                            backgroundColor: 'var(--ld-accent-soft)',
                            color: 'var(--ld-accent-bright)',
                          }}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Isi Ulang</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Sticky Keyboard Shortcuts Footer */}
        <div className="border-t border-white/10 bg-black/30 px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/70">
            <span className="font-semibold" style={{ color: 'var(--ld-accent)' }}>
              Shortcut:
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <span>
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-bold text-white">Space</kbd> Undi
              </span>
              <span>
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-bold text-white">R</kbd> Kocok Lagi
              </span>
              <span>
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-bold text-white">A</kbd> Semua Pemenang
              </span>
              <span>
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-bold text-white">W</kbd> Pemenang
              </span>
              <span>
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-bold text-white">O</kbd> Pengaturan
              </span>
              <span>
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-bold text-white">H</kbd> Riwayat
              </span>
              <span>
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-bold text-white">V</kbd> Penonton
              </span>
              <span>
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-bold text-white">F</kbd> Fullscreen
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Integrated Image Crop & Resize Modal */}
      <ImageCropModal
        isOpen={Boolean(cropSession)}
        imageSrc={cropSession?.src || ''}
        targetKind={cropSession?.kind || 'prize'}
        preserveTransparency={Boolean(cropSession?.preserveTransparency)}
        onCancel={() => setCropSession(null)}
        onConfirm={handleCropConfirmed}
      />

      <ConfirmModal
        isOpen={confirmResetOpen}
        title="Konfirmasi Reset Total"
        message="Semua riwayat pemenang akan dihapus dan seluruh pool, peserta, hadiah, serta pengaturan akan dikembalikan ke data awal. Lanjutkan?"
        confirmLabel="Ya, Reset Total"
        variant="danger"
        onConfirm={() => {
          setConfirmResetOpen(false);
          onTotalReset();
          setSelectedPoolId('pool-all');
          showToast('Aplikasi di-reset ke data awal.');
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmModal
        isOpen={confirmClearParticipantsOpen}
        title={`Kosongkan Pool "${activePool?.name}"`}
        message={`Seluruh peserta di dalam pool "${activePool?.name}" akan dihapus.`}
        confirmLabel="Ya, Kosongkan"
        variant="danger"
        onConfirm={() => {
          setConfirmClearParticipantsOpen(false);
          onClearPoolParticipants(currentPoolId);
          showToast(`Pool "${activePool?.name}" dikosongkan.`);
        }}
        onCancel={() => setConfirmClearParticipantsOpen(false)}
      />

      <ConfirmModal
        isOpen={Boolean(poolToDelete)}
        title={`Hapus Pool "${poolToDelete?.name}"`}
        message={`Pool "${poolToDelete?.name}" beserta seluruh peserta di dalamnya akan dihapus. Hadiah yang memakai pool ini akan otomatis kembali ke pool utama.`}
        confirmLabel="Ya, Hapus Pool"
        variant="danger"
        onConfirm={() => {
          if (poolToDelete) {
            onDeletePool(poolToDelete.id);
            if (selectedPoolId === poolToDelete.id) {
              setSelectedPoolId(pools[0]?.id || 'pool-all');
            }
            showToast(`Pool "${poolToDelete.name}" dihapus.`);
          }
          setPoolToDelete(null);
        }}
        onCancel={() => setPoolToDelete(null)}
      />
    </>
  );
}
