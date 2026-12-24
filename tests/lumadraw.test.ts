import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { DrawRecord, Participant, PersistedState } from '../src/types/index.ts';
import {
  clampDrawCount,
  getExcludedParticipantIds,
  pickRandomWinners,
  secureRandomInt,
  selectDrawWinners,
} from '../src/utils/draw.ts';
import { DEFAULT_POOL_ID, DEFAULT_POOLS } from '../src/data/sampleData.ts';
import { exportStateBackupJson, parseStateBackupJson } from '../src/utils/storage.ts';
import { getThemePreset, THEME_LIST, THEME_PRESETS } from '../src/utils/themes.ts';
import {
  getDynamicWinnerTypography,
  getSlotRowHeightPx,
} from '../src/utils/winnerSizing.ts';

const SAMPLE_POOL: Participant[] = Array.from({ length: 12 }, (_, idx) => ({
  id: `p-${idx + 1}`,
  name: `Peserta ${idx + 1}`,
  info: `Flight ${idx + 1}`,
  poolId: 'pool-all',
}));

test('clampDrawCount handles presets, custom choices, and out-of-range values', () => {
  assert.equal(clampDrawCount(4), 4);
  assert.equal(clampDrawCount(15), 15);
  assert.equal(clampDrawCount(0), 1);
  assert.equal(clampDrawCount(-7), 1);
  assert.equal(clampDrawCount(120, 50), 50);
  assert.equal(clampDrawCount(Number.NaN), 1);
});

test('secureRandomInt always produces integers within [0, max)', () => {
  assert.equal(secureRandomInt(1), 0);
  for (let i = 0; i < 100; i++) {
    const val = secureRandomInt(7);
    assert.ok(Number.isInteger(val) && val >= 0 && val < 7);
  }
});

test('pickRandomWinners returns unique winners bounded by pool size', () => {
  const four = pickRandomWinners(SAMPLE_POOL, 4);
  assert.equal(four.length, 4);
  assert.equal(new Set(four.map((p) => p.id)).size, 4);

  const capped = pickRandomWinners(SAMPLE_POOL, 99);
  assert.equal(capped.length, SAMPLE_POOL.length);

  assert.deepEqual(pickRandomWinners(SAMPLE_POOL, 0), []);
});

test('getExcludedParticipantIds respects maxWinsPerParticipant and forfeit rules', () => {
  const history: DrawRecord[] = [
    {
      id: 'r1',
      sequence: 1,
      timestamp: '10:00:00',
      participantId: 'p-1',
      participantName: 'Peserta 1',
      participantInfo: '',
      prizeId: 'pr-1',
      prizeName: 'Hadiah 1',
      status: 'Sah',
    },
    {
      id: 'r2',
      sequence: 2,
      timestamp: '10:01:00',
      participantId: 'p-2',
      participantName: 'Peserta 2',
      participantInfo: '',
      prizeId: 'pr-1',
      prizeName: 'Hadiah 1',
      status: 'Hangus',
    },
    {
      id: 'r3',
      sequence: 3,
      timestamp: '10:02:00',
      participantId: 'p-3',
      participantName: 'Peserta 3',
      participantInfo: '',
      prizeId: 'pr-2',
      prizeName: 'Hadiah 2',
      status: 'Sah',
    },
    {
      id: 'r4',
      sequence: 4,
      timestamp: '10:03:00',
      participantId: 'p-3',
      participantName: 'Peserta 3',
      participantInfo: '',
      prizeId: 'pr-3',
      prizeName: 'Hadiah 3',
      status: 'Sah',
    },
  ];

  // maxWins = 1, allow forfeit redraw
  const once = getExcludedParticipantIds(history, {
    maxWinsPerParticipant: 1,
    excludePreviousWinners: true,
    allowForfeitedToRedraw: true,
  });
  assert.equal(once.has('p-1'), true);
  assert.equal(once.has('p-2'), false);
  assert.equal(once.has('p-3'), true);

  // maxWins = 2, disallow forfeit redraw
  const twiceNoForfeit = getExcludedParticipantIds(history, {
    maxWinsPerParticipant: 2,
    excludePreviousWinners: false,
    allowForfeitedToRedraw: false,
  });
  assert.equal(twiceNoForfeit.has('p-1'), false);
  assert.equal(twiceNoForfeit.has('p-2'), true);
  assert.equal(twiceNoForfeit.has('p-3'), true);

  // unlimited wins
  const unlimited = getExcludedParticipantIds(history, {
    maxWinsPerParticipant: 0,
    excludePreviousWinners: false,
    allowForfeitedToRedraw: true,
  });
  assert.equal(unlimited.size, 0);
});

test('Ivory Orange theme preset provides light orange-and-white high contrast palette', () => {
  const lightTheme = THEME_PRESETS['pondok-indah-golf'];
  assert.ok(lightTheme);
  assert.equal(lightTheme.name, 'Ivory Orange');
  assert.equal(lightTheme.isLight, true);
  assert.equal(lightTheme.accentHex, '#EA580C');
  assert.equal(lightTheme.swatchPrimary, '#FFFFFF');
  assert.equal(lightTheme.cssVars['--ld-text-main'], '#1C1917');
  assert.ok(THEME_LIST.some((t) => t.id === 'pondok-indah-golf'));

  // Custom light colors automatically switch contrast polarity
  const customLight = getThemePreset('emerald-gold', {
    bgPrimary: '#FFFFFF',
    bgSecondary: '#FFF7ED',
    accent: '#EA580C',
    wheelPalette: ['#EA580C', '#FFFFFF', '#FB923C', '#FFEDD5'],
  });
  assert.equal(customLight.isLight, true);
  assert.equal(customLight.contrastTextHex, '#FFFFFF');
  assert.equal(customLight.cssVars['--ld-text-main'], '#18181B');
});

test('exportStateBackupJson and parseStateBackupJson round-trip and reject invalid payloads', () => {
  const sampleState: PersistedState = {
    pools: [{ id: 'pool-all', name: 'Semua Peserta' }],
    participants: SAMPLE_POOL.slice(0, 2),
    prizes: [
      {
        id: 'pr-1',
        name: 'Driver Golf',
        category: 'VIP',
        totalQuota: 2,
        remainingQuota: 1,
      },
    ],
    history: [],
    settings: {
      title: 'Pondok Indah Golf Cup',
      subtitle: 'Ballroom',
      titleMode: 'text',
      logoFrameStyle: 'light-bg',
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
      themePreset: 'pondok-indah-golf',
      backdropDim: 60,
      lumaWatermarkPosition: 'bottom-right',
      lumaWatermarkSize: 'sm',
      wheelSizePreset: 'lg',
    },
    activePrizeId: 'pr-1',
  };

  const json = exportStateBackupJson(sampleState);
  const restored = parseStateBackupJson(json);
  assert.ok(restored);
  assert.equal(restored.settings.themePreset, 'pondok-indah-golf');
  assert.equal(restored.participants.length, 2);
  assert.equal(restored.prizes[0].poolId, 'pool-all');

  assert.equal(parseStateBackupJson('{not json'), null);
  assert.equal(parseStateBackupJson('{"foo":"bar"}'), null);
});

test('selectDrawWinners prioritizes eligible designated winners and fills remaining slots randomly', () => {
  const resSingle = selectDrawWinners(SAMPLE_POOL, 1, ['p-7', 'p-10']);
  assert.equal(resSingle.winners.length, 1);
  assert.equal(resSingle.winners[0].id, 'p-7');
  assert.deepEqual(resSingle.consumedPresetIds, ['p-7']);

  const resMulti = selectDrawWinners(SAMPLE_POOL, 4, ['p-3', 'p-9', 'p-missing', 'p-3']);
  assert.equal(resMulti.winners.length, 4);
  const winnerIds = new Set(resMulti.winners.map((w) => w.id));
  assert.equal(winnerIds.size, 4);
  assert.equal(winnerIds.has('p-3'), true);
  assert.equal(winnerIds.has('p-9'), true);
  assert.deepEqual(resMulti.consumedPresetIds, ['p-3', 'p-9']);

  const resRandom = selectDrawWinners(SAMPLE_POOL, 3, []);
  assert.equal(resRandom.winners.length, 3);
  assert.deepEqual(resRandom.consumedPresetIds, []);
});

test('DEFAULT_POOLS provides Semua Peserta plus 2 ready custom templates', () => {
  assert.ok(DEFAULT_POOLS.length >= 3);
  assert.equal(DEFAULT_POOLS[0].id, DEFAULT_POOL_ID);
  assert.equal(DEFAULT_POOLS[0].name, 'Semua Peserta');
  assert.equal(DEFAULT_POOLS.slice(1).length >= 2, true);
});

test('SlotDrum row height scales cleanly with zoomScale and matches winner typography', () => {
  const row100 = getSlotRowHeightPx(1, 1);
  const row150 = getSlotRowHeightPx(1, 1.5);
  assert.ok(row150 > row100);

  const typo150 = getDynamicWinnerTypography(1, 12, 1.5);
  assert.ok(typo150.nameFontSize.includes('* 1.5'));
});

test('PWA manifest and service worker assets are valid and complete', () => {
  const manifestRaw = fs.readFileSync(
    path.resolve(process.cwd(), 'public/manifest.webmanifest'),
    'utf8'
  );
  const manifest = JSON.parse(manifestRaw) as {
    name?: string;
    short_name?: string;
    display?: string;
    start_url?: string;
    icons?: Array<{ src: string; sizes: string; type: string }>;
  };
  assert.equal(manifest.short_name, 'LumaDraw');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.start_url === './' || manifest.start_url === '/');
  const sizes = new Set((manifest.icons || []).map((i) => i.sizes));
  assert.ok(sizes.has('192x192'));
  assert.ok(sizes.has('512x512'));
  for (const icon of manifest.icons || []) {
    const iconPath = path.resolve(process.cwd(), 'public', icon.src.replace(/^\.?\//, ''));
    assert.ok(fs.existsSync(iconPath), `Missing icon file: ${icon.src}`);
  }

  const swSource = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');
  assert.ok(swSource.includes('__LUMADRAW_SW_BUILD__'));
  assert.ok(swSource.includes('__LUMADRAW_SW_PRECACHE__'));
  assert.ok(swSource.includes('healthz'));
});
