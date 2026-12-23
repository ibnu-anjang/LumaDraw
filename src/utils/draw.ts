import type { DrawRecord, EventSettings, Participant } from '../types/index.ts';

/**
 * Cryptographically strong random integer in [0, maxExclusive).
 * Uses rejection sampling over Uint32Array to avoid modulo bias.
 */
export function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;

  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    const buf = new Uint32Array(1);
    let rand = 0;
    do {
      globalThis.crypto.getRandomValues(buf);
      rand = buf[0];
    } while (rand >= limit);
    return rand % maxExclusive;
  }

  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Fisher-Yates shuffle returning up to `count` unique random winners.
 */
export function pickRandomWinners(pool: Participant[], count: number): Participant[] {
  const safeCount = Math.max(0, Math.min(pool.length, Math.floor(count)));
  if (safeCount === 0) return [];

  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, safeCount);
}

/**
 * Computes participant IDs ineligible to win again based on draw history and rules.
 */
export function getExcludedParticipantIds(
  records: DrawRecord[],
  settings: Pick<
    EventSettings,
    'maxWinsPerParticipant' | 'excludePreviousWinners' | 'allowForfeitedToRedraw'
  >
): Set<string> {
  const excluded = new Set<string>();
  const winCounts: Record<string, number> = {};

  for (const h of records) {
    if (h.status === 'Sah') {
      winCounts[h.participantId] = (winCounts[h.participantId] || 0) + 1;
    }
    if (!settings.allowForfeitedToRedraw && h.status === 'Hangus') {
      excluded.add(h.participantId);
    }
  }

  const maxWins =
    typeof settings.maxWinsPerParticipant === 'number'
      ? settings.maxWinsPerParticipant
      : settings.excludePreviousWinners
      ? 1
      : 0;

  if (maxWins > 0) {
    for (const [pid, count] of Object.entries(winCounts)) {
      if (count >= maxWins) {
        excluded.add(pid);
      }
    }
  }

  return excluded;
}

export function clampDrawCount(value: number, maxLimit = 50): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(maxLimit, Math.floor(value)));
}

export interface SelectDrawWinnersResult {
  winners: Participant[];
  consumedPresetIds: string[];
}

/**
 * Selects winners prioritizing eligible designated winners (`presetWinnerIds`) first,
 * then fills any remaining slots with cryptographically random eligible participants.
 */
export function selectDrawWinners(
  eligiblePool: Participant[],
  count: number,
  presetWinnerIds?: string[]
): SelectDrawWinnersResult {
  const safeCount = Math.max(0, Math.min(eligiblePool.length, Math.floor(count)));
  if (safeCount === 0) return { winners: [], consumedPresetIds: [] };

  const eligibleMap = new Map(eligiblePool.map((p) => [p.id, p]));
  const chosenPresets: Participant[] = [];
  const chosenIds = new Set<string>();

  for (const pid of presetWinnerIds || []) {
    if (chosenPresets.length >= safeCount) break;
    if (chosenIds.has(pid)) continue;
    const match = eligibleMap.get(pid);
    if (match) {
      chosenPresets.push(match);
      chosenIds.add(pid);
    }
  }

  const remainingCount = safeCount - chosenPresets.length;
  const remainingPool = eligiblePool.filter((p) => !chosenIds.has(p.id));
  const randomFill = pickRandomWinners(remainingPool, remainingCount);

  const combined = [...chosenPresets, ...randomFill];
  const winners =
    combined.length > 1 ? pickRandomWinners(combined, combined.length) : combined;

  return {
    winners,
    consumedPresetIds: chosenPresets.map((p) => p.id),
  };
}
