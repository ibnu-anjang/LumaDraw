import type { CSSProperties } from 'react';
import { CustomThemeColors, ThemePresetId } from '../types';

export interface WheelSegmentColor {
  bg: string;
  text: string;
}

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  subtitle: string;
  swatchPrimary: string;
  swatchAccent: string;
  accentHex: string;
  accentBrightHex: string;
  contrastTextHex: string;
  hubBgHex: string;
  wheelSegments: WheelSegmentColor[];
  confettiColors: string[];
  cssVars: Record<string, string>;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [16, 40, 28];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixHex(hex: string, targetHex: string, amount: number): string {
  const [r1, g1, b1] = hexToRgb(hex);
  const [r2, g2, b2] = hexToRgb(targetHex);
  const r = Math.round(r1 + (r2 - r1) * amount);
  const g = Math.round(g1 + (g2 - g1) * amount);
  const b = Math.round(b1 + (b2 - b1) * amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function getContrastTextColor(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.58 ? '#0B131E' : '#FFFFFF';
}

function hexRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  'emerald-gold': {
    id: 'emerald-gold',
    name: 'Emerald Gold',
    subtitle: 'Hijau emerald & emas champagne',
    swatchPrimary: '#0B3B24',
    swatchAccent: '#D4AF37',
    accentHex: '#D4AF37',
    accentBrightHex: '#F7E7A9',
    contrastTextHex: '#041B11',
    hubBgHex: '#041B11',
    wheelSegments: [
      { bg: '#0B3B24', text: '#F7E7A9' },
      { bg: '#C8A232', text: '#041B11' },
      { bg: '#062618', text: '#FFFFFF' },
      { bg: '#134E32', text: '#F7E7A9' },
    ],
    confettiColors: ['#D4AF37', '#F7E7A9', '#10B981', '#FFFFFF', '#F59E0B'],
    cssVars: {
      '--ld-bg-top': '#0E482E',
      '--ld-bg-mid': '#06281A',
      '--ld-bg-bot': '#03150E',
      '--ld-spotlight': 'rgba(243, 229, 171, 0.22)',
      '--ld-card-bg': 'rgba(6, 38, 25, 0.92)',
      '--ld-card-bg-elevated': 'rgba(13, 66, 43, 0.92)',
      '--ld-card-border': 'rgba(212, 175, 55, 0.5)',
      '--ld-drawer-bg': '#051F14',
      '--ld-input-bg': '#041B11',
      '--ld-accent': '#D4AF37',
      '--ld-accent-bright': '#FFF5CC',
      '--ld-accent-soft': 'rgba(212, 175, 55, 0.22)',
      '--ld-accent-contrast': '#041B11',
      '--ld-text-main': '#FFFFFF',
      '--ld-text-muted': 'rgba(247, 231, 169, 0.8)',
      '--ld-glow': 'rgba(212, 175, 55, 0.34)',
      '--ld-glow-intense': 'rgba(243, 229, 171, 0.52)',
      '--ld-backdrop-tint': '4, 27, 17',
    },
  },
  'royal-navy': {
    id: 'royal-navy',
    name: 'Royal Navy Gold',
    subtitle: 'Biru navy & emas gala korporat',
    swatchPrimary: '#0F294A',
    swatchAccent: '#E2B94B',
    accentHex: '#E2B94B',
    accentBrightHex: '#FBE8A6',
    contrastTextHex: '#071426',
    hubBgHex: '#071426',
    wheelSegments: [
      { bg: '#102C54', text: '#FBE8A6' },
      { bg: '#D4A838', text: '#071426' },
      { bg: '#091A34', text: '#FFFFFF' },
      { bg: '#1A3E70', text: '#FBE8A6' },
    ],
    confettiColors: ['#E2B94B', '#FBE8A6', '#38BDF8', '#FFFFFF', '#60A5FA'],
    cssVars: {
      '--ld-bg-top': '#163A6B',
      '--ld-bg-mid': '#0B1F3A',
      '--ld-bg-bot': '#050E1C',
      '--ld-spotlight': 'rgba(226, 185, 75, 0.2)',
      '--ld-card-bg': 'rgba(11, 31, 58, 0.92)',
      '--ld-card-bg-elevated': 'rgba(22, 58, 107, 0.9)',
      '--ld-card-border': 'rgba(226, 185, 75, 0.5)',
      '--ld-drawer-bg': '#081830',
      '--ld-input-bg': '#051124',
      '--ld-accent': '#E2B94B',
      '--ld-accent-bright': '#FFF4CC',
      '--ld-accent-soft': 'rgba(226, 185, 75, 0.22)',
      '--ld-accent-contrast': '#071426',
      '--ld-text-main': '#FFFFFF',
      '--ld-text-muted': 'rgba(251, 232, 166, 0.82)',
      '--ld-glow': 'rgba(226, 185, 75, 0.34)',
      '--ld-glow-intense': 'rgba(251, 232, 166, 0.52)',
      '--ld-backdrop-tint': '7, 20, 38',
    },
  },
  'velvet-burgundy': {
    id: 'velvet-burgundy',
    name: 'Velvet Burgundy',
    subtitle: 'Marun gelap & rose-gold mewah',
    swatchPrimary: '#4B1122',
    swatchAccent: '#E6A89E',
    accentHex: '#E6A89E',
    accentBrightHex: '#FCE2DC',
    contrastTextHex: '#23060E',
    hubBgHex: '#23060E',
    wheelSegments: [
      { bg: '#541428', text: '#FCE2DC' },
      { bg: '#D8968B', text: '#23060E' },
      { bg: '#330A16', text: '#FFFFFF' },
      { bg: '#6E1D35', text: '#FCE2DC' },
    ],
    confettiColors: ['#E6A89E', '#FCE2DC', '#F43F5E', '#FFFFFF', '#FDE68A'],
    cssVars: {
      '--ld-bg-top': '#5E162B',
      '--ld-bg-mid': '#340B17',
      '--ld-bg-bot': '#18040A',
      '--ld-spotlight': 'rgba(230, 168, 158, 0.22)',
      '--ld-card-bg': 'rgba(52, 11, 23, 0.92)',
      '--ld-card-bg-elevated': 'rgba(94, 22, 43, 0.9)',
      '--ld-card-border': 'rgba(230, 168, 158, 0.5)',
      '--ld-drawer-bg': '#280711',
      '--ld-input-bg': '#1B040B',
      '--ld-accent': '#E6A89E',
      '--ld-accent-bright': '#FFF0EC',
      '--ld-accent-soft': 'rgba(230, 168, 158, 0.22)',
      '--ld-accent-contrast': '#23060E',
      '--ld-text-main': '#FFFFFF',
      '--ld-text-muted': 'rgba(252, 226, 220, 0.82)',
      '--ld-glow': 'rgba(230, 168, 158, 0.34)',
      '--ld-glow-intense': 'rgba(252, 226, 220, 0.5)',
      '--ld-backdrop-tint': '35, 6, 14',
    },
  },
  'obsidian-silver': {
    id: 'obsidian-silver',
    name: 'Obsidian Silver',
    subtitle: 'Hitam arang & platinum modern',
    swatchPrimary: '#1E222A',
    swatchAccent: '#CBD5E1',
    accentHex: '#CBD5E1',
    accentBrightHex: '#F8FAFC',
    contrastTextHex: '#0B0D11',
    hubBgHex: '#0B0D11',
    wheelSegments: [
      { bg: '#222731', text: '#F8FAFC' },
      { bg: '#94A3B8', text: '#0B0D11' },
      { bg: '#13161C', text: '#E2E8F0' },
      { bg: '#333B4A', text: '#F8FAFC' },
    ],
    confettiColors: ['#CBD5E1', '#F8FAFC', '#38BDF8', '#94A3B8', '#FFFFFF'],
    cssVars: {
      '--ld-bg-top': '#272C36',
      '--ld-bg-mid': '#14171D',
      '--ld-bg-bot': '#080A0D',
      '--ld-spotlight': 'rgba(203, 213, 225, 0.18)',
      '--ld-card-bg': 'rgba(20, 23, 29, 0.94)',
      '--ld-card-bg-elevated': 'rgba(39, 44, 54, 0.92)',
      '--ld-card-border': 'rgba(203, 213, 225, 0.45)',
      '--ld-drawer-bg': '#101217',
      '--ld-input-bg': '#090B0E',
      '--ld-accent': '#CBD5E1',
      '--ld-accent-bright': '#FFFFFF',
      '--ld-accent-soft': 'rgba(203, 213, 225, 0.18)',
      '--ld-accent-contrast': '#0B0D11',
      '--ld-text-main': '#F8FAFC',
      '--ld-text-muted': 'rgba(226, 232, 240, 0.78)',
      '--ld-glow': 'rgba(203, 213, 225, 0.28)',
      '--ld-glow-intense': 'rgba(248, 250, 252, 0.45)',
      '--ld-backdrop-tint': '11, 13, 17',
    },
  },
};

export const THEME_LIST: ThemePreset[] = [
  THEME_PRESETS['emerald-gold'],
  THEME_PRESETS['royal-navy'],
  THEME_PRESETS['velvet-burgundy'],
  THEME_PRESETS['obsidian-silver'],
];

export function getThemePreset(
  id?: string,
  customColors?: CustomThemeColors
): ThemePreset {
  const base =
    id && id in THEME_PRESETS
      ? THEME_PRESETS[id as ThemePresetId]
      : THEME_PRESETS['emerald-gold'];

  if (!customColors) return base;

  const { bgPrimary, bgSecondary, accent, wheelPalette } = customColors;
  const accentBright = mixHex(accent, '#FFFFFF', 0.45);
  const bgDeep = mixHex(bgPrimary, '#000000', 0.42);
  const bgTintRgb = hexToRgb(bgPrimary).join(', ');
  const contrastText = getContrastTextColor(accent);
  const mainText = getContrastTextColor(bgPrimary);
  const mutedText =
    mainText === '#FFFFFF' ? 'rgba(255, 255, 255, 0.78)' : 'rgba(15, 23, 42, 0.78)';

  return {
    ...base,
    swatchPrimary: bgPrimary,
    swatchAccent: accent,
    accentHex: accent,
    accentBrightHex: accentBright,
    contrastTextHex: contrastText,
    hubBgHex: bgDeep,
    wheelSegments: wheelPalette.map((segColor) => ({
      bg: segColor,
      text: getContrastTextColor(segColor),
    })),
    confettiColors: [accent, accentBright, wheelPalette[1], '#FFFFFF', wheelPalette[3]],
    cssVars: {
      '--ld-bg-top': bgSecondary,
      '--ld-bg-mid': bgPrimary,
      '--ld-bg-bot': bgDeep,
      '--ld-spotlight': hexRgba(accent, 0.22),
      '--ld-card-bg': hexRgba(bgPrimary, 0.92),
      '--ld-card-bg-elevated': hexRgba(bgSecondary, 0.94),
      '--ld-card-border': hexRgba(accent, 0.55),
      '--ld-drawer-bg': mixHex(bgPrimary, '#000000', 0.25),
      '--ld-input-bg': bgDeep,
      '--ld-accent': accent,
      '--ld-accent-bright': accentBright,
      '--ld-accent-soft': hexRgba(accent, 0.22),
      '--ld-accent-contrast': contrastText,
      '--ld-text-main': mainText,
      '--ld-text-muted': mutedText,
      '--ld-glow': hexRgba(accent, 0.34),
      '--ld-glow-intense': hexRgba(accentBright, 0.5),
      '--ld-backdrop-tint': bgTintRgb,
    },
  };
}

export function getThemeStyle(
  id?: string,
  customColors?: CustomThemeColors
): CSSProperties {
  return getThemePreset(id, customColors).cssVars as unknown as CSSProperties;
}
