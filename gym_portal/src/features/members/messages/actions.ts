'use server';

import { requirePortalSession } from '@/features/auth';
import {
  getMemberConversationMessages,
  markMemberConversationRead,
  MemberMessagesUnavailableError,
  sendMemberMessage,
} from '@/features/trainers/messages/services/trainer-messages.service';
import type {
  ChatMessage,
  MemberConversationSummary,
  MessagesPageResult,
} from '@/features/trainers/messages/types/trainer-messages.types';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export type LoadMemberMessagesActionResult =
  { ok: true; page: MessagesPageResult; readAt: string | null } | { ok: false; message: string };

export type SendMemberMessageActionResult =
  | { ok: true; message: ChatMessage; conversation: MemberConversationSummary }
  | {
      ok: false;
      reason: 'invalid' | 'not_found' | 'assignment_ended' | 'unavailable';
      error: string;
    };

const str = (value: unknown, max = 2500) => (typeof value === 'string' ? value.slice(0, max) : '');

async function memberContext(rawLocale: unknown) {
  const locale = typeof rawLocale === 'string' && isLocale(rawLocale) ? rawLocale : defaultLocale;
  const session = await requirePortalSession(locale, 'member');
  return { memberId: session.user.id, gymId: session.gym?.id };
}

export async function loadMemberConversationMessagesAction(args: {
  locale: string;
  conversationId: string;
  beforeId?: string | null;
  markAsRead?: boolean;
}): Promise<LoadMemberMessagesActionResult> {
  try {
    const ctx = await memberContext(args.locale);
    const conversationId = str(args.conversationId, 64);
    const beforeId =
      typeof args.beforeId === 'string' && args.beforeId ? str(args.beforeId, 64) : null;

    let readAt: string | null = null;
    if (args.markAsRead && !beforeId) {
      const readRes = await markMemberConversationRead(ctx, conversationId);
      if (readRes.ok) readAt = readRes.readAt;
    }

    const page = await getMemberConversationMessages(ctx, conversationId, { beforeId });
    if (!page) {
      return { ok: false, message: 'This conversation could not be found.' };
    }

    return { ok: true, page, readAt };
  } catch (error) {
    if (error instanceof MemberMessagesUnavailableError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

export async function sendMemberMessageAction(args: {
  locale: string;
  conversationId: string;
  body: string;
  clientTempId?: string;
}): Promise<SendMemberMessageActionResult> {
  try {
    const ctx = await memberContext(args.locale);
    const result = await sendMemberMessage(ctx, {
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
    if (error instanceof MemberMessagesUnavailableError) {
      return { ok: false, reason: 'unavailable', error: error.message };
    }
    throw error;
  }
}

export async function markMemberConversationReadAction(args: {
  locale: string;
  conversationId: string;
}): Promise<{ ok: true; readAt: string } | { ok: false }> {
  try {
    const ctx = await memberContext(args.locale);
    const res = await markMemberConversationRead(ctx, str(args.conversationId, 64));
    if (!res.ok) return { ok: false };
    return { ok: true, readAt: res.readAt };
  } catch (error) {
    if (error instanceof MemberMessagesUnavailableError) return { ok: false };
    throw error;
  }
}
