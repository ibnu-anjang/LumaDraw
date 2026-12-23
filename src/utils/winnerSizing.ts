export interface WinnerTypography {
  nameFontSize: string;
  infoFontSize: string;
  cardPadding: string;
  safeZoom: number;
}

export function getAutoFitGridClass(count: number, hasSideWheel = false): string {
  if (count <= 1) return hasSideWheel ? 'grid-cols-1' : 'grid-cols-1 max-w-2xl mx-auto';
  if (count === 2) return 'grid-cols-1 sm:grid-cols-2';
  if (count === 3) return 'grid-cols-1 sm:grid-cols-3';
  if (count === 4) return 'grid-cols-2';
  if (count <= 6) return 'grid-cols-2 lg:grid-cols-3';
  if (count <= 9) return 'grid-cols-2 sm:grid-cols-3';
  return 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4';
}

export function getDynamicWinnerTypography(
  count: number,
  nameLength: number,
  zoomScale: number
): WinnerTypography {
  const safeZoom = Math.min(
    Math.max(0.6, zoomScale),
    count >= 7 ? 1.22 : count >= 4 ? 1.38 : 1.75
  );
  const lengthFactor =
    nameLength > 28 ? 0.72 : nameLength > 20 ? 0.84 : nameLength > 14 ? 0.93 : 1;
  const multiplier = +(safeZoom * lengthFactor).toFixed(3);

  if (count === 1) {
    return {
      safeZoom,
      nameFontSize: `calc(clamp(2rem, 4.4vw, 4.2rem) * ${multiplier})`,
      infoFontSize: `calc(clamp(0.95rem, 1.4vw, 1.35rem) * ${Math.max(0.85, safeZoom * 0.92)})`,
      cardPadding: 'py-8 px-7 sm:py-11 sm:px-8',
    };
  }
  if (count <= 3) {
    return {
      safeZoom,
      nameFontSize: `calc(clamp(1.3rem, 2.4vw, 2.4rem) * ${multiplier})`,
      infoFontSize: `calc(clamp(0.75rem, 1vw, 0.95rem) * ${Math.max(0.82, safeZoom * 0.9)})`,
      cardPadding: 'py-5 px-4 sm:py-7 sm:px-5',
    };
  }
  if (count <= 6) {
    return {
      safeZoom,
      nameFontSize: `calc(clamp(1.05rem, 1.75vw, 1.7rem) * ${multiplier})`,
      infoFontSize: `calc(clamp(0.7rem, 0.85vw, 0.85rem) * ${Math.max(0.8, safeZoom * 0.88)})`,
      cardPadding: 'py-3.5 px-3.5 sm:py-4 sm:px-4',
    };
  }
  return {
    safeZoom,
    nameFontSize: `calc(clamp(0.9rem, 1.35vw, 1.35rem) * ${multiplier})`,
    infoFontSize: `calc(clamp(0.65rem, 0.75vw, 0.78rem) * ${Math.max(0.78, safeZoom * 0.85)})`,
    cardPadding: 'py-2.5 px-3',
  };
}

/**
 * Computes Slot Drum vertical row height synced with `zoomScale` so spinning text
 * matches final winner card typography without clipping or viewport overflow.
 */
export function getSlotRowHeightPx(count: number, zoomScale: number): number {
  const safeZoom = Math.min(
    Math.max(0.6, zoomScale),
    count >= 7 ? 1.22 : count >= 4 ? 1.38 : 1.65
  );
  const baseRow =
    count === 1 ? 104 : count <= 3 ? 74 : count <= 6 ? 58 : 46;
  return Math.round(baseRow * safeZoom);
}
