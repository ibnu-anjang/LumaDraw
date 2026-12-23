import {
  DrawCount,
  DrawDuration,
  DrawMode,
  DrawRecord,
  EventSettings,
  Participant,
  ParticipantPool,
  Prize,
  StageWinnerDisplayMode,
} from '../types';

export interface SyncedAppState {
  pools: ParticipantPool[];
  participants: Participant[];
  prizes: Prize[];
  history: DrawRecord[];
  settings: EventSettings;
  activePrizeId: string;
  drawMode: DrawMode;
  drawDuration: DrawDuration;
  drawCount: DrawCount;
  lastDrawnIds: string[];
  stageWinnerDisplayMode: StageWinnerDisplayMode;
  isRecapOpen: boolean;
  recapFilterPrizeId: string;
  buildId?: string;
  resolvedTheme?: {
    isLight: boolean;
    cssVars: Record<string, string>;
  };
}

export type SyncMessage =
  | { type: 'REQUEST_SYNC' }
  | { type: 'VIEWER_PING' }
  | { type: 'VIEWER_PONG' }
  | { type: 'COUNTDOWN'; payload: { value: number | null } }
  | { type: 'SYNC_STATE'; payload: SyncedAppState }
  | {
      type: 'START_DRAW';
      payload: {
        reqId: number;
        winners: Participant[];
        drawMode: DrawMode;
        drawDuration: DrawDuration;
        prizeId: string;
      };
    };

const CHANNEL_NAME = 'lumadraw_sync_v1';

export function createSyncChannel(
  onMessage: (msg: SyncMessage) => void
): { post: (msg: SyncMessage) => void; close: () => void } {
  if (typeof BroadcastChannel === 'undefined') {
    return {
      post: () => {},
      close: () => {},
    };
  }

  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (event: MessageEvent<SyncMessage>) => {
    if (event.data && typeof event.data.type === 'string') {
      onMessage(event.data);
    }
  };

  return {
    post: (msg: SyncMessage) => {
      try {
        channel.postMessage(msg);
      } catch {
        // Ignore if channel closed
      }
    },
    close: () => channel.close(),
  };
}
