import {
  DEFAULT_POOL_ID,
  DEFAULT_POOLS,
  DEFAULT_SETTINGS,
  ENABLE_DUMMY_DATA_TOOLS,
  SAMPLE_PARTICIPANTS,
  SAMPLE_PRIZES,
} from '../data/sampleData.ts';
import type { PersistedState, ThemePresetId } from '../types/index.ts';

const STORAGE_KEY = 'lumadraw_state_v1';
const POOL_TEMPLATES_SEEDED_KEY = 'lumadraw_pool_templates_v1';

const VALID_THEMES: ThemePresetId[] = [
  'emerald-gold',
  'royal-navy',
  'velvet-burgundy',
  'obsidian-silver',
  'pondok-indah-golf',
];

export function getInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.participants) &&
        Array.isArray(parsed.prizes) &&
        Array.isArray(parsed.history) &&
        parsed.settings
      ) {
        const legacySettings = parsed.settings as unknown as Record<string, unknown>;
        const rawPreset = legacySettings.themePreset as ThemePresetId | undefined;
        const themePreset: ThemePresetId =
          rawPreset && VALID_THEMES.includes(rawPreset) ? rawPreset : 'emerald-gold';

        let pools =
          Array.isArray(parsed.pools) && parsed.pools.length > 0
            ? parsed.pools
            : DEFAULT_POOLS;

        // One-time backfill of the 2 default custom pool templates for existing browsers
        if (
          typeof localStorage !== 'undefined' &&
          !localStorage.getItem(POOL_TEMPLATES_SEEDED_KEY) &&
          pools.length === 1 &&
          pools[0]?.id === DEFAULT_POOL_ID
        ) {
          pools = DEFAULT_POOLS;
        }
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(POOL_TEMPLATES_SEEDED_KEY, '1');
          }
        } catch {
          // Ignore storage flag failure
        }

        const fallbackPoolId = pools[0]?.id || DEFAULT_POOL_ID;

        const participants = parsed.participants.map((p) => ({
          ...p,
          poolId: p.poolId || fallbackPoolId,
        }));

        const prizes = parsed.prizes.map((pr) => ({
          ...pr,
          poolId: pr.poolId || fallbackPoolId,
        }));

        const legacyMaxWins =
          typeof legacySettings.maxWinsPerParticipant === 'number'
            ? (legacySettings.maxWinsPerParticipant as 0 | 1 | 2)
            : legacySettings.excludePreviousWinners === false
            ? 0
            : 1;

        return {
          pools,
          participants,
          prizes,
          history: parsed.history,
          settings: {
            ...DEFAULT_SETTINGS,
            ...parsed.settings,
            themePreset,
            maxWinsPerParticipant: legacyMaxWins,
            excludePreviousWinners: legacyMaxWins === 1,
          },
          activePrizeId: parsed.activePrizeId || prizes[0]?.id || '',
        };
      }
    }
  } catch {
    // Fallback cleanly to sample data
  }

  return {
    pools: DEFAULT_POOLS,
    participants: ENABLE_DUMMY_DATA_TOOLS ? SAMPLE_PARTICIPANTS : [],
    prizes: ENABLE_DUMMY_DATA_TOOLS ? SAMPLE_PRIZES : [],
    history: [],
    settings: DEFAULT_SETTINGS,
    activePrizeId: ENABLE_DUMMY_DATA_TOOLS ? SAMPLE_PRIZES[0].id : '',
  };
}

export interface SaveStateResult {
  ok: boolean;
  quotaExceeded?: boolean;
}

export function saveState(state: PersistedState): SaveStateResult {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return { ok: false, quotaExceeded: isQuota };
  }
}

export function exportStateBackupJson(state: PersistedState): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2
  );
}

export function parseStateBackupJson(raw: string): PersistedState | null {
  try {
    const parsed = JSON.parse(raw) as { state?: Partial<PersistedState> } & Partial<PersistedState>;
    const candidate = parsed.state && typeof parsed.state === 'object' ? parsed.state : parsed;
    if (
      !Array.isArray(candidate.participants) ||
      !Array.isArray(candidate.prizes) ||
      !Array.isArray(candidate.history) ||
      !candidate.settings
    ) {
      return null;
    }

    const pools =
      Array.isArray(candidate.pools) && candidate.pools.length > 0
        ? candidate.pools
        : DEFAULT_POOLS;
    const fallbackPoolId = pools[0]?.id || DEFAULT_POOL_ID;
    const rawPreset = (candidate.settings as unknown as Record<string, unknown>)
      .themePreset as ThemePresetId | undefined;

    return {
      pools,
      participants: candidate.participants.map((p) => ({
        ...p,
        poolId: p.poolId || fallbackPoolId,
      })),
      prizes: candidate.prizes.map((pr) => ({
        ...pr,
        poolId: pr.poolId || fallbackPoolId,
      })),
      history: candidate.history,
      settings: {
        ...DEFAULT_SETTINGS,
        ...candidate.settings,
        themePreset: rawPreset && VALID_THEMES.includes(rawPreset) ? rawPreset : 'emerald-gold',
      },
      activePrizeId: candidate.activePrizeId || candidate.prizes[0]?.id || '',
    };
  } catch {
    return null;
  }
}

export function clearStoredState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
