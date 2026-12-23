import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Download,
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
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ENABLE_DUMMY_DATA_TOOLS } from '../data/sampleData';
import {
  CustomThemeColors,
  DrawRecord,
  EventSettings,
  LogoFrameStyle,
  Participant,
  ParticipantPool,
  PersistedState,
  Prize,
  WatermarkPosition,
  WatermarkSize,
  WheelSizePreset,
} from '../types';
import { exportStateBackupJson, parseStateBackupJson } from '../utils/storage';
import { getThemePreset, THEME_LIST } from '../utils/themes';
import { ConfirmModal } from './ConfirmModal';
import { CropTargetKind, ImageCropModal } from './ImageCropModal';
import { ParticipantModal } from './ParticipantModal';
import { PrizeFormModal } from './PrizeFormModal';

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
  onDeleteParticipantsBulk: (ids: string[]) => void;
  onClearPoolParticipants: (poolId: string) => void;
  prizes: Prize[];
  onAddPrize: (prize: Omit<Prize, 'id'>) => void;
  onUpdatePrize: (
    id: string,
    patch: Partial<Pick<Prize, 'category' | 'name' | 'poolId' | 'presetWinnerIds'>>
  ) => void;
  onUpdatePrizeQuota: (id: string, totalQuota: number) => void;
  onUpdatePrizeImage: (id: string, imageUrl?: string) => void;
  onMovePrize: (id: string, direction: 'up' | 'down') => void;
  onReorderPrizes: (fromIndex: number, toIndex: number) => void;
  onRefillPrizeQuota: (id: string) => void;
  onDeletePrize: (id: string) => void;
  settings: EventSettings;
  history: DrawRecord[];
  activePrizeId: string;
  onUpdateSettings: (patch: Partial<EventSettings>) => void;
  onRestoreBackup: (state: PersistedState) => void;
  onResetEmpty: () => void;
  onSendDummyData: () => void;
}

type TabKey = 'appearance' | 'participants' | 'prizes';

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
  onDeleteParticipantsBulk,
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
  history,
  activePrizeId,
  onUpdateSettings,
  onRestoreBackup,
  onResetEmpty,
  onSendDummyData,
}: SettingsDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('appearance');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const defaultPoolId = pools[0]?.id || 'pool-all';

  // Pool & Participants state
  const [selectedPoolId, setSelectedPoolId] = useState<string>(defaultPoolId);
  const [newPoolName, setNewPoolName] = useState('');
  const [showNewPoolForm, setShowNewPoolForm] = useState(false);
  const [renamingPoolId, setRenamingPoolId] = useState<string | null>(null);
  const [renamePoolDraft, setRenamePoolDraft] = useState('');
  const [poolToDelete, setPoolToDelete] = useState<ParticipantPool | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [editingParticipantId, setEditingParticipantId] = useState<string | null>(null);
  const [editPartName, setEditPartName] = useState('');
  const [editPartInfo, setEditPartInfo] = useState('');
  const [isParticipantModalOpen, setIsParticipantModalOpen] = useState(false);
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<string[]>([]);

  // Prize Modal & Reorder state
  const [isPrizeModalOpen, setIsPrizeModalOpen] = useState(false);
  const [editingPrizeTarget, setEditingPrizeTarget] = useState<Prize | null>(null);
  const [prizeDraftImageUrl, setPrizeDraftImageUrl] = useState<string>('');
  const [draggedPrizeIdx, setDraggedPrizeIdx] = useState<number | null>(null);
  const [dragOverPrizeIdx, setDragOverPrizeIdx] = useState<number | null>(null);

  // Integrated Crop Modal state
  const [cropSession, setCropSession] = useState<{
    src: string;
    kind: CropTargetKind;
    preserveTransparency: boolean;
  } | null>(null);

  // Confirmation Modals
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmDummyOpen, setConfirmDummyOpen] = useState(false);
  const [confirmClearParticipantsOpen, setConfirmClearParticipantsOpen] = useState(false);
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<
    | { type: 'single-participant'; participant: Participant }
    | { type: 'bulk-participants'; ids: string[] }
    | { type: 'prize'; prize: Prize }
    | null
  >(null);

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
  const currentPoolId = activePool?.id || defaultPoolId;

  const poolParticipants = participants.filter(
    (p) => (p.poolId || defaultPoolId) === currentPoolId
  );

  const filteredParticipants = poolParticipants.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.info.toLowerCase().includes(q);
  });

  // Trigger ImageCropModal for any uploaded image file
  const openCropForFile = (file: File, kind: CropTargetKind) => {
    const reader = new FileReader();
    reader.onload = () => {
      const preserveTransparency =
        file.type === 'image/png' || file.type === 'image/webp';
      setCropSession({
        src: String(reader.result),
        kind,
        preserveTransparency,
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
      // Immediately update live preview inside PrizeFormModal!
      setPrizeDraftImageUrl(croppedDataUrl);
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
    showToast(`Daftar khusus "${trimmed}" dibuat.`);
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

  // Open PrizeFormModal (Create or Edit)
  const openCreatePrizeModal = () => {
    setEditingPrizeTarget(null);
    setPrizeDraftImageUrl('');
    setIsPrizeModalOpen(true);
  };

  const openEditPrizeModal = (prize: Prize) => {
    setEditingPrizeTarget(prize);
    setPrizeDraftImageUrl(prize.imageUrl || '');
    setIsPrizeModalOpen(true);
  };

  const handleEnsurePresetParticipant = (
    rawName: string,
    rawInfo: string,
    targetPoolId: string
  ): string => {
    const clean = rawName.trim();
    const existing = participants.find(
      (p) =>
        (p.poolId || defaultPoolId) === targetPoolId &&
        p.name.trim().toLowerCase() === clean.toLowerCase()
    );
    if (existing) return existing.id;

    const created: Participant = {
      id: `p-preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: clean,
      info: rawInfo.trim(),
      poolId: targetPoolId,
    };
    onAddParticipants([created]);
    return created.id;
  };

  const handlePrizeModalSave = (data: {
    name: string;
    category: string;
    totalQuota: number;
    poolId: string;
    imageUrl?: string;
    presetWinnerIds?: string[];
  }) => {
    if (editingPrizeTarget) {
      onUpdatePrize(editingPrizeTarget.id, {
        name: data.name,
        category: data.category,
        poolId: data.poolId,
        presetWinnerIds: data.presetWinnerIds,
      });
      if (data.totalQuota !== editingPrizeTarget.totalQuota) {
        onUpdatePrizeQuota(editingPrizeTarget.id, data.totalQuota);
      }
      onUpdatePrizeImage(editingPrizeTarget.id, data.imageUrl);
      showToast(`Hadiah "${data.name}" diperbarui.`);
    } else {
      onAddPrize({
        name: data.name,
        category: data.category,
        totalQuota: data.totalQuota,
        remainingQuota: data.totalQuota,
        poolId: data.poolId,
        imageUrl: data.imageUrl,
        presetWinnerIds: data.presetWinnerIds,
      });
      showToast(`Hadiah "${data.name}" ditambahkan.`);
    }
    setIsPrizeModalOpen(false);
    setEditingPrizeTarget(null);
    setPrizeDraftImageUrl('');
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
              Tampilan, daftar peserta, dan manajemen hadiah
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

        {/* 3 Primary Tabs */}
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

        {/* Toast Banner */}
        {toastMsg && (
          <div className="mx-6 mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 animate-winner-pop">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Tab Content */}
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
                  Judul Acara, Banner &amp; Logo
                </div>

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

                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold text-white/75">
                      Styling Frame Logo &amp; Banner Judul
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
                              handleSettingsPatch({ logoFrameStyle: st.id }, `Frame: ${st.label}.`)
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
                        <span>Jarak Logo &amp; Judul</span>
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

                  {settings.eventLogoUrl && (
                    <div className="border-t border-white/10 pt-3 space-y-2">
                      <div className="text-[11px] font-semibold text-white/75">
                        Posisi &amp; Ukuran Watermark "Powered by LumaDraw"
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
                    Tema Warna &amp; Custom Color Picker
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
                          backgroundColor: selected ? 'var(--ld-accent-soft)' : 'var(--ld-card-bg)',
                          borderColor: selected ? preset.accentHex : 'var(--ld-card-border)',
                        }}
                      >
                        <div
                          className="flex h-9 w-9 shrink-0 overflow-hidden rounded-xl border"
                          style={{ borderColor: 'var(--ld-card-border)' }}
                        >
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

                <div className="border-t border-white/10 pt-3 space-y-3">
                  <div className="text-[11px] font-semibold text-white/80">
                    Atur Warna Kustom (Langsung Update Panggung &amp; Roda)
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

              {/* Sub-section 3: Spinning Wheel Size, Running Text, Backdrop & Efek */}
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-4">
                <div
                  className="text-xs font-bold tracking-wider uppercase"
                  style={{ color: 'var(--ld-accent)' }}
                >
                  Ukuran Roda, Running Text &amp; Efek Panggung
                </div>

                {/* Spinning Wheel Size Preset */}
                <div className="space-y-2">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Ukuran Diameter Spinning Wheel
                    </div>
                    <div className="text-[11px] text-white/60">
                      Roda tampil besar saat berputar &amp; otomatis bersembunyi saat pemenang muncul
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'md', label: 'Sedang' },
                        { id: 'lg', label: 'Besar' },
                        { id: 'full', label: 'Penuh / Maks' },
                      ] as { id: WheelSizePreset; label: string }[]
                    ).map((sz) => {
                      const active = settings.wheelSizePreset === sz.id;
                      return (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() =>
                            handleSettingsPatch(
                              { wheelSizePreset: sz.id },
                              `Ukuran roda: ${sz.label}.`
                            )
                          }
                          className="rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer"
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
                          {sz.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Running Text Controls */}
                <label className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Aktifkan Running Text Pemenang
                    </div>
                    <div className="text-[11px] text-white/60">
                      Pita berjalan di bagian bawah panggung &amp; layar penonton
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
                      Tampilkan Pemenang Hangus di Layar &amp; Recap
                    </div>
                    <div className="text-[11px] text-white/60">
                      Jika mati, nama Hangus otomatis hilang dari Running Text &amp; Recap (tetap tercatat di riwayat/ekspor)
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

              {/* Backup & Restore State (.json) */}
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-3">
                <div
                  className="text-xs font-bold tracking-wider uppercase"
                  style={{ color: 'var(--ld-accent)' }}
                >
                  Backup &amp; Restore Data Acara (.json)
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ld-text-muted)' }}>
                  Simpan seluruh peserta, hadiah, riwayat, logo, dan tema ke file <code>.json</code> untuk cadangan aman atau dipindahkan ke laptop lain.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const json = exportStateBackupJson({
                        pools,
                        participants,
                        prizes,
                        history,
                        settings,
                        activePrizeId,
                      });
                      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      const stamp = new Date().toISOString().slice(0, 10);
                      a.href = url;
                      a.download = `lumadraw-backup-${stamp}.json`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                      showToast('File backup .json berhasil diunduh.');
                    }}
                    className="flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition hover:brightness-110 cursor-pointer"
                    style={{
                      borderColor: 'var(--ld-card-border)',
                      backgroundColor: 'var(--ld-accent-soft)',
                      color: 'var(--ld-accent-bright)',
                    }}
                  >
                    <Download className="h-4 w-4" />
                    <span>Export Backup (.json)</span>
                  </button>

                  <label
                    className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold hover:bg-white/10 transition cursor-pointer"
                  >
                    <Upload className="h-4 w-4" style={{ color: 'var(--ld-accent)' }} />
                    <span>Import / Restore (.json)</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        const text = await file.text();
                        const parsed = parseStateBackupJson(text);
                        if (!parsed) {
                          showToast('File backup tidak valid atau rusak.');
                          return;
                        }
                        onRestoreBackup(parsed);
                        setSelectedPoolId(parsed.pools[0]?.id || defaultPoolId);
                        setSelectedParticipantIds([]);
                        showToast(
                          `Backup dipulihkan (${parsed.participants.length} peserta, ${parsed.prizes.length} hadiah).`
                        );
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Reset & Data Contoh (Demo) */}
              <div className="rounded-2xl border border-rose-500/35 bg-rose-950/25 p-4 space-y-3">
                <div className="text-xs font-bold tracking-wider text-rose-300 uppercase">
                  Reset &amp; Data Contoh (Demo)
                </div>
                <p className="text-xs leading-relaxed text-white/70">
                  <strong>Reset Kosong Total</strong> menghapus seluruh peserta, hadiah, riwayat, dan pengaturan menjadi <strong>0 data</strong> agar siap dipakai untuk event asli.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(true)}
                    className="flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-600/85 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 transition cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Reset Kosong Total (0 Data)</span>
                  </button>

                  {ENABLE_DUMMY_DATA_TOOLS && (
                    <button
                      type="button"
                      onClick={() => {
                        if (participants.length === 0 && prizes.length === 0) {
                          onSendDummyData();
                          setSelectedPoolId(defaultPoolId);
                          showToast('Data dummy demo (20 peserta & 4 hadiah) berhasil dimuat.');
                        } else {
                          setConfirmDummyOpen(true);
                        }
                      }}
                      className="flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition hover:brightness-110 cursor-pointer"
                      style={{
                        borderColor: 'var(--ld-card-border)',
                        backgroundColor: 'var(--ld-accent-soft)',
                        color: 'var(--ld-accent-bright)',
                      }}
                    >
                      <Gift className="h-4 w-4" />
                      <span>Send Dummy Data (Demo)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: PESERTA (CLEAN LIST + MODAL) ==================== */}
          {activeTab === 'participants' && (
            <>
              {/* Clean Top Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 p-4">
                <div>
                  <div className="text-sm font-bold text-white">
                    {activePool?.name} ({poolParticipants.length} orang)
                  </div>
                  <div className="text-[11px] text-white/60">
                    {pools.length === 1
                      ? 'Seluruh hadiah otomatis memakai daftar ini'
                      : 'Kelola peserta atau buat daftar khusus bila perlu'}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewPoolForm((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-semibold text-white/80 hover:bg-white/10 cursor-pointer"
                    title="Opsional: buat daftar khusus (mis. VIP / Sponsor)"
                  >
                    <FolderPlus className="h-3.5 w-3.5" style={{ color: 'var(--ld-accent)' }} />
                    <span>Daftar Khusus</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsParticipantModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold hover:brightness-110 shadow cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ld-accent)',
                      color: 'var(--ld-accent-contrast)',
                    }}
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Tambah / Import Peserta</span>
                  </button>
                </div>
              </div>

              {/* Optional Create Custom Pool Inline Box */}
              {showNewPoolForm && (
                <form
                  onSubmit={handleAddPoolSubmit}
                  className="flex gap-2 rounded-2xl border border-white/15 bg-black/30 p-3"
                >
                  <input
                    type="text"
                    value={newPoolName}
                    onChange={(e) => setNewPoolName(e.target.value)}
                    placeholder="Nama daftar khusus baru (mis. VIP / Member)"
                    className="flex-1 rounded-xl border border-white/20 px-3 py-2 text-xs text-white outline-none"
                    style={{ backgroundColor: 'var(--ld-input-bg)' }}
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ld-accent)',
                      color: 'var(--ld-accent-contrast)',
                    }}
                  >
                    Buat
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewPoolForm(false)}
                    className="rounded-xl border border-white/15 px-3 py-2 text-xs text-white/75 hover:bg-white/10 cursor-pointer"
                  >
                    Batal
                  </button>
                </form>
              )}

              {/* Only show pool switcher pills when operator actually created >1 pool */}
              {pools.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {pools.map((pool) => {
                    const count = participants.filter(
                      (p) => (p.poolId || defaultPoolId) === pool.id
                    ).length;
                    const active = pool.id === currentPoolId;
                    const isDefault = pool.id === defaultPoolId;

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
                        className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition"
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
                              title="Ubah nama daftar"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            {!isDefault && (
                              <button
                                type="button"
                                onClick={() => setPoolToDelete(pool)}
                                className="opacity-70 hover:opacity-100 cursor-pointer"
                                title="Hapus daftar ini"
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

              {/* Search & Clean Participant List */}
              {(() => {
                const filteredIds = filteredParticipants.map((p) => p.id);
                const selectedSet = new Set(selectedParticipantIds);
                const selectedInView = filteredIds.filter((id) => selectedSet.has(id));
                const allFilteredSelected =
                  filteredIds.length > 0 && selectedInView.length === filteredIds.length;

                const toggleSelectAllFiltered = () => {
                  if (allFilteredSelected) {
                    const filteredSet = new Set(filteredIds);
                    setSelectedParticipantIds((prev) =>
                      prev.filter((id) => !filteredSet.has(id))
                    );
                  } else {
                    setSelectedParticipantIds((prev) =>
                      Array.from(new Set([...prev, ...filteredIds]))
                    );
                  }
                };

                const toggleRowSelect = (id: string) => {
                  setSelectedParticipantIds((prev) =>
                    prev.includes(id)
                      ? prev.filter((item) => item !== id)
                      : [...prev, id]
                  );
                };

                return (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={`Cari nama di ${activePool?.name}...`}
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
                          Kosongkan
                        </button>
                      )}
                    </div>

                    {/* Select-all header row */}
                    {filteredParticipants.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2">
                        <label className="flex items-center gap-2.5 text-xs font-semibold text-white/85 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={allFilteredSelected}
                            onChange={toggleSelectAllFiltered}
                            className="h-4 w-4 cursor-pointer"
                            style={{ accentColor: 'var(--ld-accent)' }}
                          />
                          <span>
                            Pilih Semua ({filteredParticipants.length} tampil)
                          </span>
                        </label>
                        {searchQuery.trim() && (
                          <span className="text-[11px] text-white/55">
                            Hasil filter dari {poolParticipants.length} peserta
                          </span>
                        )}
                      </div>
                    )}

                    {/* Bulk Selection Quick Action Bar */}
                    {selectedInView.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5">
                        <span className="text-xs font-bold text-rose-200">
                          {selectedInView.length} peserta dipilih
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedParticipantIds([])}
                            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/85 hover:bg-white/10 cursor-pointer"
                          >
                            Batal Pilih
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirmTarget({
                                type: 'bulk-participants',
                                ids: selectedInView,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus Terpilih</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {filteredParticipants.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-white/15 py-10 px-4 text-center text-xs text-white/55 space-y-3">
                          <div>
                            Belum ada peserta. Klik <strong>Tambah / Import Peserta</strong> di atas.
                          </div>
                          {ENABLE_DUMMY_DATA_TOOLS && poolParticipants.length === 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                onSendDummyData();
                                setSelectedPoolId(defaultPoolId);
                                showToast('Data dummy demo (20 peserta & 4 hadiah) dimuat.');
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-[11px] font-bold transition hover:brightness-110 cursor-pointer"
                              style={{
                                borderColor: 'var(--ld-card-border)',
                                backgroundColor: 'var(--ld-accent-soft)',
                                color: 'var(--ld-accent-bright)',
                              }}
                            >
                              <Users className="h-3.5 w-3.5" />
                              <span>Send Dummy Data (20 Peserta Demo)</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        filteredParticipants.map((p, idx) => {
                          const isEditing = editingParticipantId === p.id;
                          const isChecked = selectedSet.has(p.id);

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
                              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 transition ${
                                isChecked
                                  ? 'border-rose-400/40 bg-rose-950/20'
                                  : 'border-white/10 bg-black/20'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleRowSelect(p.id)}
                                  className="h-4 w-4 shrink-0 cursor-pointer"
                                  style={{ accentColor: 'var(--ld-accent)' }}
                                  aria-label={`Pilih ${p.name}`}
                                />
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
                                  onClick={() =>
                                    setDeleteConfirmTarget({
                                      type: 'single-participant',
                                      participant: p,
                                    })
                                  }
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
                );
              })()}
            </>
          )}

          {/* ==================== TAB 3: HADIAH (CLEAN LIST + MODAL) ==================== */}
          {activeTab === 'prizes' && (
            <>
              {/* Top Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 p-4">
                <div>
                  <div className="text-sm font-bold text-white">
                    Daftar Hadiah ({prizes.length} item)
                  </div>
                  <div className="text-[11px] text-white/60">
                    Geser kartu atau klik ↑/↓ untuk menyusun urutan undian
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openCreatePrizeModal}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold hover:brightness-110 shadow cursor-pointer"
                  style={{
                    backgroundColor: 'var(--ld-accent)',
                    color: 'var(--ld-accent-contrast)',
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Hadiah</span>
                </button>
              </div>

              {/* Prize List */}
              <div className="space-y-3">
                {prizes.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-white/15 py-10 px-4 text-center text-xs text-white/55 space-y-3">
                    <div>
                      Belum ada hadiah. Klik <strong>Tambah Hadiah</strong> di atas untuk mengisi hadiah acara.
                    </div>
                    {ENABLE_DUMMY_DATA_TOOLS && (
                      <button
                        type="button"
                        onClick={() => {
                          onSendDummyData();
                          setSelectedPoolId(defaultPoolId);
                          showToast('Data dummy demo (20 peserta & 4 hadiah) dimuat.');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-[11px] font-bold transition hover:brightness-110 cursor-pointer"
                        style={{
                          borderColor: 'var(--ld-card-border)',
                          backgroundColor: 'var(--ld-accent-soft)',
                          color: 'var(--ld-accent-bright)',
                        }}
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>Send Dummy Data (4 Hadiah Demo)</span>
                      </button>
                    )}
                  </div>
                )}
                {prizes.map((prize, idx) => {
                  const isDragOver = dragOverPrizeIdx === idx && draggedPrizeIdx !== idx;
                  const prizePoolId = prize.poolId || defaultPoolId;
                  const usesCustomPool = prizePoolId !== defaultPoolId;
                  const customPoolObj = usesCustomPool
                    ? pools.find((pl) => pl.id === prizePoolId)
                    : undefined;
                  const customPoolCount = customPoolObj
                    ? participants.filter((p) => (p.poolId || defaultPoolId) === customPoolObj.id)
                        .length
                    : 0;

                  return (
                    <div
                      key={prize.id}
                      draggable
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
                              className="h-12 w-16 shrink-0 rounded-xl border border-white/25 object-cover"
                            />
                          )}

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
                              {/* Only show pool badge if using a custom pool (keeps default Semua Peserta clean!) */}
                              {customPoolObj && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                                  <Users className="h-2.5 w-2.5" />
                                  <span>
                                    {customPoolObj.name} ({customPoolCount})
                                  </span>
                                </span>
                              )}
                              {prize.presetWinnerIds && prize.presetWinnerIds.length > 0 && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold"
                                  style={{
                                    borderColor: 'var(--ld-card-border)',
                                    backgroundColor: 'var(--ld-accent-soft)',
                                    color: 'var(--ld-accent-bright)',
                                  }}
                                  title="Memiliki daftar pemenang pilihan untuk hadiah ini"
                                >
                                  <span>Pilihan: {prize.presetWinnerIds.length}</span>
                                </span>
                              )}
                            </div>
                            <h4 className="mt-1 truncate text-sm font-bold text-white">
                              {prize.name}
                            </h4>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditPrizeModal(prize)}
                            className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 transition cursor-pointer"
                            title="Edit hadiah & foto"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirmTarget({
                                type: 'prize',
                                prize,
                              })
                            }
                            className="rounded-lg p-1.5 text-rose-300/70 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                            title="Hapus hadiah"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-3">
                        <div className="flex items-center gap-2 text-xs">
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

      {/* Focused Add/Edit Prize Pop-up Modal */}
      <PrizeFormModal
        isOpen={isPrizeModalOpen}
        editingPrize={editingPrizeTarget}
        pools={pools}
        participants={participants}
        defaultPoolId={defaultPoolId}
        draftImageUrl={prizeDraftImageUrl}
        onDraftImageChange={setPrizeDraftImageUrl}
        onRequestCropPhoto={(file) => openCropForFile(file, 'prize')}
        onEnsureParticipant={handleEnsurePresetParticipant}
        onClose={() => {
          setIsPrizeModalOpen(false);
          setEditingPrizeTarget(null);
        }}
        onSave={handlePrizeModalSave}
      />

      {/* Focused Add/Import Participant Pop-up Modal */}
      <ParticipantModal
        isOpen={isParticipantModalOpen}
        pools={pools}
        participants={participants}
        defaultPoolId={defaultPoolId}
        initialPoolId={currentPoolId}
        onClose={() => setIsParticipantModalOpen(false)}
        onAddParticipants={onAddParticipants}
        onNotify={showToast}
      />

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
        title="Konfirmasi Reset Kosong Total"
        message="Seluruh peserta (0 orang), seluruh hadiah (0 item), riwayat pemenang, logo/banner custom, dan pengaturan akan dihapus bersih agar siap diisi data acara asli."
        warningNote="Peringatan: Seluruh data saat ini akan dikosongkan permanen dan tidak dapat dikembalikan."
        requireVerification={true}
        verificationLabel="Saya yakin ingin mengosongkan seluruh data (0 data)"
        confirmLabel="Kosongkan Total"
        variant="danger"
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetEmpty();
          setSelectedPoolId(defaultPoolId);
          setSelectedParticipantIds([]);
          showToast('Aplikasi di-reset kosong total (0 data).');
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmModal
        isOpen={confirmDummyOpen}
        title="Muat Data Dummy Demo?"
        message="Tindakan ini akan mengganti daftar peserta, hadiah, dan riwayat saat ini dengan 20 peserta golf & 4 hadiah contoh untuk keperluan demo/testing."
        confirmLabel="Ya, Muat Data Dummy"
        variant="gold"
        onConfirm={() => {
          setConfirmDummyOpen(false);
          onSendDummyData();
          setSelectedPoolId(defaultPoolId);
          setSelectedParticipantIds([]);
          showToast('Data dummy demo (20 peserta & 4 hadiah) dimuat.');
        }}
        onCancel={() => setConfirmDummyOpen(false)}
      />

      <ConfirmModal
        isOpen={confirmClearParticipantsOpen}
        title={`Kosongkan "${activePool?.name}"`}
        message={`Seluruh peserta di dalam "${activePool?.name}" akan dihapus.`}
        confirmLabel="Ya, Kosongkan"
        variant="danger"
        onConfirm={() => {
          setConfirmClearParticipantsOpen(false);
          onClearPoolParticipants(currentPoolId);
          setSelectedParticipantIds([]);
          showToast(`"${activePool?.name}" dikosongkan.`);
        }}
        onCancel={() => setConfirmClearParticipantsOpen(false)}
      />

      <ConfirmModal
        isOpen={Boolean(poolToDelete)}
        title={`Hapus Daftar "${poolToDelete?.name}"`}
        message={`Daftar "${poolToDelete?.name}" beserta seluruh peserta di dalamnya akan dihapus. Hadiah yang memakai daftar ini akan otomatis kembali ke ${pools[0]?.name || 'Semua Peserta'}.`}
        confirmLabel="Ya, Hapus"
        variant="danger"
        onConfirm={() => {
          if (poolToDelete) {
            onDeletePool(poolToDelete.id);
            if (selectedPoolId === poolToDelete.id) {
              setSelectedPoolId(defaultPoolId);
            }
            showToast(`Daftar "${poolToDelete.name}" dihapus.`);
          }
          setPoolToDelete(null);
        }}
        onCancel={() => setPoolToDelete(null)}
      />
      {/* 2-Step Verification Delete Modal (Single Participant / Bulk Participants / Prize) */}
      <ConfirmModal
        isOpen={Boolean(deleteConfirmTarget)}
        title={
          deleteConfirmTarget?.type === 'single-participant'
            ? 'Hapus Peserta?'
            : deleteConfirmTarget?.type === 'bulk-participants'
            ? `Hapus ${deleteConfirmTarget.ids.length} Peserta Terpilih?`
            : deleteConfirmTarget?.type === 'prize'
            ? 'Hapus Hadiah?'
            : ''
        }
        message={
          deleteConfirmTarget?.type === 'single-participant'
            ? `Anda akan menghapus peserta "${deleteConfirmTarget.participant.name}"${
                deleteConfirmTarget.participant.info
                  ? ` (${deleteConfirmTarget.participant.info})`
                  : ''
              } dari daftar ${activePool?.name || 'peserta'}.`
            : deleteConfirmTarget?.type === 'bulk-participants'
            ? `Anda akan menghapus ${deleteConfirmTarget.ids.length} peserta yang dipilih dari daftar ${
                activePool?.name || 'peserta'
              }.`
            : deleteConfirmTarget?.type === 'prize'
            ? `Anda akan menghapus hadiah "${deleteConfirmTarget.prize.name}" (Kuota ${deleteConfirmTarget.prize.totalQuota}).`
            : ''
        }
        warningNote={
          deleteConfirmTarget?.type === 'bulk-participants' ||
          deleteConfirmTarget?.type === 'prize'
            ? 'Peringatan: Tindakan penghapusan ini bersifat permanen dan tidak dapat dibatalkan.'
            : undefined
        }
        requireVerification={true}
        verificationLabel="Saya yakin ingin menghapus data ini"
        confirmLabel="Hapus Permanen"
        variant="danger"
        onConfirm={() => {
          if (!deleteConfirmTarget) return;
          if (deleteConfirmTarget.type === 'single-participant') {
            onDeleteParticipant(deleteConfirmTarget.participant.id);
            setSelectedParticipantIds((prev) =>
              prev.filter((id) => id !== deleteConfirmTarget.participant.id)
            );
            showToast(`Peserta "${deleteConfirmTarget.participant.name}" dihapus.`);
          } else if (deleteConfirmTarget.type === 'bulk-participants') {
            const deletedCount = deleteConfirmTarget.ids.length;
            const deletedSet = new Set(deleteConfirmTarget.ids);
            onDeleteParticipantsBulk(deleteConfirmTarget.ids);
            setSelectedParticipantIds((prev) => prev.filter((id) => !deletedSet.has(id)));
            showToast(`${deletedCount} peserta berhasil dihapus.`);
          } else if (deleteConfirmTarget.type === 'prize') {
            onDeletePrize(deleteConfirmTarget.prize.id);
            showToast(`Hadiah "${deleteConfirmTarget.prize.name}" dihapus.`);
          }
          setDeleteConfirmTarget(null);
        }}
        onCancel={() => setDeleteConfirmTarget(null)}
      />
    </>
  );
}
