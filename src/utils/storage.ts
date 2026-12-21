import {
  DEFAULT_POOL_ID,
  DEFAULT_POOLS,
  DEFAULT_SETTINGS,
  ENABLE_DUMMY_DATA_TOOLS,
  SAMPLE_PARTICIPANTS,
  SAMPLE_PRIZES,
} from '../data/sampleData';
import { PersistedState, ThemePresetId } from '../types';

const STORAGE_KEY = 'lumadraw_state_v1';

const VALID_THEMES: ThemePresetId[] = [
  'emerald-gold',
  'royal-navy',
  'velvet-burgundy',
  'obsidian-silver',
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

        const pools =
          Array.isArray(parsed.pools) && parsed.pools.length > 0
            ? parsed.pools
            : DEFAULT_POOLS;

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

export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
