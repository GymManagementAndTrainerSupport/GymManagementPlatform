'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  RealtimeConnectionStatus,
  RealtimeMessageEvent,
} from '../types/trainer-messages.types';

const BASE_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 30_000;

function resolveWsUrl(trainerId: string, gymId: string): string | null {
  const base = process.env.NEXT_PUBLIC_WS_URL;
  if (!base) return null;
  const separator = base.includes('?') ? '&' : '?';
  return `${base.replace(/\/$/, '')}/messaging${separator}trainerId=${encodeURIComponent(trainerId)}&gymId=${encodeURIComponent(gymId)}`;
}

function isRealtimeEvent(payload: unknown): payload is RealtimeMessageEvent {
  if (!payload || typeof payload !== 'object') return false;
  const candidate = payload as Record<string, unknown>;
  if (candidate.type === 'message.created') {
    return typeof candidate.conversationId === 'string' && Boolean(candidate.message);
  }
  if (candidate.type === 'message.read') {
    return (
      typeof candidate.conversationId === 'string' &&
      typeof candidate.readAt === 'string' &&
      (candidate.readerRole === 'TRAINER' || candidate.readerRole === 'MEMBER')
    );
  }
  return false;
}

/**
 * Manages the trainer messaging real-time channel.
 * When `source === 'mock'` (no live gym_services gateway yet), stays honestly in `mock_offline`
 * instead of simulating a fake WebSocket connection.
 */
export function useTrainerMessagesRealtime({
  source,
  trainerId,
  gymId,
  onEvent,
}: {
  source: 'mock' | 'api';
  trainerId: string;
  gymId: string;
  onEvent: (event: RealtimeMessageEvent) => void;
}): {
  status: RealtimeConnectionStatus;
  errorMessage: string | null;
  reconnect: () => void;
} {
  const [attempt, setAttempt] = useState(0);
  const [socketState, setSocketState] = useState<{
    status: RealtimeConnectionStatus;
    errorMessage: string | null;
  }>({ status: 'connecting', errorMessage: null });

  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const wsUrl = source === 'api' ? resolveWsUrl(trainerId, gymId) : null;

  useEffect(() => {
    if (source !== 'api' || !wsUrl) return;

    let disposed = false;
    let socket: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let retries = 0;

    const connect = () => {
      if (disposed) return;

      try {
        socket = new WebSocket(wsUrl);
      } catch {
        setSocketState({
          status: 'disconnected',
          errorMessage: 'Unable to open messaging connection.',
        });
        return;
      }

      socket.onopen = () => {
        if (disposed) return;
        retries = 0;
        setSocketState({ status: 'connected', errorMessage: null });
      };

      socket.onmessage = (event) => {
        if (disposed) return;
        try {
          const parsed: unknown = JSON.parse(String(event.data));
          if (isRealtimeEvent(parsed)) {
            onEventRef.current(parsed);
          }
        } catch {
          // Ignore malformed payloads instead of crashing the active thread.
        }
      };

      socket.onerror = () => {
        if (disposed) return;
        setSocketState((prev) => ({
          ...prev,
          errorMessage: 'Real-time connection interrupted.',
        }));
      };

      socket.onclose = () => {
        if (disposed) return;
        retries += 1;
        if (retries > 5) {
          setSocketState({
            status: 'disconnected',
            errorMessage:
              'Disconnected from live messaging. Reconnect to resume real-time updates.',
          });
          return;
        }
        setSocketState({ status: 'reconnecting', errorMessage: null });
        const delay = Math.min(BASE_BACKOFF_MS * 2 ** (retries - 1), MAX_BACKOFF_MS);
        retryTimer = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      socket?.close();
    };
  }, [source, wsUrl, attempt]);

  const reconnect = useCallback(() => {
    if (source !== 'api') return;
    setSocketState({ status: 'connecting', errorMessage: null });
    setAttempt((n) => n + 1);
  }, [source]);

  if (source === 'mock') {
    return { status: 'mock_offline', errorMessage: null, reconnect };
  }

  if (!wsUrl) {
    return {
      status: 'disconnected',
      errorMessage: 'WebSocket endpoint (NEXT_PUBLIC_WS_URL) is not configured.',
      reconnect,
    };
  }

  return {
    status: socketState.status,
    errorMessage: socketState.errorMessage,
    reconnect,
  };
}
