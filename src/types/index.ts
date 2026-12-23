export interface ParticipantPool {
  id: string;
  name: string;
}

export interface Participant {
  id: string;
  name: string;
  info: string;
  poolId: string;
}

export interface Prize {
  id: string;
  name: string;
  category: string;
  totalQuota: number;
  remainingQuota: number;
  imageUrl?: string;
  poolId?: string;
  winnerZoomScale?: number;
  presetWinnerIds?: string[];
}

export type DrawStatus = 'Sah' | 'Hangus';

export interface DrawRecord {
  id: string;
  sequence: number;
  timestamp: string;
  participantId: string;
  participantName: string;
  participantInfo: string;
  prizeId: string;
  prizeName: string;
  status: DrawStatus;
}

export type DrawMode = 'slot' | 'wheel';
export type DrawDuration = 2500 | 4500 | 7500;
export type DrawCount = number;
export type ThemePresetId =
  | 'emerald-gold'
  | 'royal-navy'
  | 'velvet-burgundy'
  | 'obsidian-silver'
  | 'pondok-indah-golf';
export type WatermarkPosition = 'bottom-right' | 'bottom-left' | 'header-side';
export type WatermarkSize = 'sm' | 'md';
export type TitleMode = 'text' | 'image';
export type LogoFrameStyle = 'none' | 'thin-gold' | 'glass' | 'light-bg';
export type StageWinnerDisplayMode = 'latest' | 'all';
export type WheelSizePreset = 'md' | 'lg' | 'full';

export interface CustomThemeColors {
  bgPrimary: string;
  bgSecondary: string;
  accent: string;
  wheelPalette: [string, string, string, string];
}

export interface EventSettings {
  title: string;
  subtitle: string;
  titleMode: TitleMode;
  titleImageUrl?: string;
  logoFrameStyle: LogoFrameStyle;
  headerLogoSize: number; // px height
  headerTitleImageSize: number; // px height
  headerGap: number; // px gap
  excludePreviousWinners: boolean;
  maxWinsPerParticipant: 0 | 1 | 2; // 0 = unlimited, 1 = once, 2 = up to 2 wins
  allowForfeitedToRedraw: boolean;
  soundMuted: boolean;
  enableCountdown: boolean;
  showTicker: boolean;
  tickerSpeedSeconds: number; // 10 to 60s
  showForfeitedInViewer: boolean;
  themePreset: ThemePresetId;
  customColors?: CustomThemeColors;
  backdropUrl?: string;
  backdropDim: number; // 0 to 90 (%)
  eventLogoUrl?: string;
  lumaWatermarkPosition: WatermarkPosition;
  lumaWatermarkSize: WatermarkSize;
  wheelSizePreset: WheelSizePreset;
}

export interface PersistedState {
  pools: ParticipantPool[];
  participants: Participant[];
  prizes: Prize[];
  history: DrawRecord[];
  settings: EventSettings;
  activePrizeId: string;
}
