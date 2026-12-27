'use server';

import { requirePortalSession } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import {
  getConversationMessages,
  markConversationRead,
  sendTrainerMessage,
  TrainerMessagesUnavailableError,
} from './services/trainer-messages.service';
import type {
  ChatMessage,
  ConversationSummary,
  MessagesPageResult,
} from './types/trainer-messages.types';

export type LoadMessagesActionResult =
  { ok: true; page: MessagesPageResult; readAt: string | null } | { ok: false; message: string };

export type SendMessageActionResult =
  | { ok: true; message: ChatMessage; conversation: ConversationSummary }
  | {
      ok: false;
      reason: 'invalid' | 'not_found' | 'assignment_ended' | 'unavailable';
      error: string;
    };

const str = (value: unknown, max = 2500) => (typeof value === 'string' ? value.slice(0, max) : '');

async function trainerContext(rawLocale: unknown) {
  const locale = typeof rawLocale === 'string' && isLocale(rawLocale) ? rawLocale : defaultLocale;
  const session = await requirePortalSession(locale, 'trainer');
  return { trainerId: session.user.id, gymId: session.gym?.id };
}

export async function loadConversationMessagesAction(args: {
  locale: string;
  conversationId: string;
  beforeId?: string | null;
  markAsRead?: boolean;
}): Promise<LoadMessagesActionResult> {
  try {
    const ctx = await trainerContext(args.locale);
    const conversationId = str(args.conversationId, 64);
    const beforeId =
      typeof args.beforeId === 'string' && args.beforeId ? str(args.beforeId, 64) : null;

    let readAt: string | null = null;
    if (args.markAsRead && !beforeId) {
      const readRes = await markConversationRead(ctx, conversationId);
      if (readRes.ok) readAt = readRes.readAt;
    }

    const page = await getConversationMessages(ctx, conversationId, { beforeId });
    if (!page) {
      return { ok: false, message: 'This conversation could not be found.' };
    }

    return { ok: true, page, readAt };
  } catch (error) {
    if (error instanceof TrainerMessagesUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function sendTrainerMessageAction(args: {
  locale: string;
  conversationId: string;
  body: string;
  clientTempId?: string;
}): Promise<SendMessageActionResult> {
  try {
    const ctx = await trainerContext(args.locale);
    const result = await sendTrainerMessage(ctx, {
      conversationId: str(args.conversationId, 64),
      body: str(args.body, 2500),
      clientTempId:
        typeof args.clientTempId === 'string' && args.clientTempId
          ? str(args.clientTempId, 96)
          : undefined,
    });
    if (!result.ok) {
      return { ok: false, reason: result.reason, error: result.error };
    }
    return { ok: true, message: result.message, conversation: result.conversation };
  } catch (error) {
    if (error instanceof TrainerMessagesUnavailableError) {
      return { ok: false, reason: 'unavailable', error: error.message };
    }
    throw error;
  }
}

export async function markConversationReadAction(args: {
  locale: string;
  conversationId: string;
}): Promise<{ ok: true; readAt: string } | { ok: false }> {
  try {
    const ctx = await trainerContext(args.locale);
    const res = await markConversationRead(ctx, str(args.conversationId, 64));
    if (!res.ok) return { ok: false };
    return { ok: true, readAt: res.readAt };
  } catch (error) {
    if (error instanceof TrainerMessagesUnavailableError) return { ok: false };
    throw error;
  }
}
