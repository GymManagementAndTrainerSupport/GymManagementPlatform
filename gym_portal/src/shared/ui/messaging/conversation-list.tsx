'use client';

import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { portalField } from '@/shared/layout/portal/portal-styles';
import { CloseIcon, MessageIcon, SearchIcon } from '@/shared/ui/icons';
import { filterSharedConversations, formatConversationTime } from '@/shared/utils/messages-rules';
import type { MessageSenderRole, SharedConversationSummary } from '@/shared/utils/messaging.types';

export function SharedConversationList({
  conversations,
  selectedId,
  viewerRole,
  search,
  onSearchChange,
  onSelect,
  ariaLabel = 'Conversations',
  searchLabel = 'Search conversations',
  searchPlaceholder = 'Search conversations...',
  emptyDescription = 'Conversations appear here for active coaching assignments.',
}: {
  conversations: SharedConversationSummary[];
  selectedId: string | null;
  viewerRole: MessageSenderRole;
  search: string;
  onSearchChange: (value: string) => void;
  onSelect: (conversationId: string) => void;
  ariaLabel?: string;
  searchLabel?: string;
  searchPlaceholder?: string;
  emptyDescription?: string;
}) {
  const totalUnread = conversations.reduce((sum, item) => sum + item.unreadCount, 0);
  const filtered = filterSharedConversations(conversations, search);

  return (
    <aside aria-label={ariaLabel} className="flex h-full min-h-0 flex-col">
      {/* Inbox Search & Unread Header */}
      <div className="shrink-0 space-y-3 border-b border-white/10 bg-black/25 p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold tracking-[0.1em] text-white/75 uppercase">
            Conversations ({conversations.length})
          </h3>
          {totalUnread > 0 && (
            <span
              aria-label={`${totalUnread} unread messages`}
              title={`${totalUnread} unread messages`}
              className="bg-brand-400 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[11px] leading-none font-bold text-black"
            >
              {totalUnread}
            </span>
          )}
        </div>

        <div className="relative">
          <label htmlFor="messages-peer-search" className="sr-only">
            {searchLabel}
          </label>
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50"
          />
          <input
            id="messages-peer-search"
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className={`${portalField} h-9 w-full rounded-full pr-8 pl-9 text-xs [&::-webkit-search-cancel-button]:hidden`}
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-white/55 hover:text-white"
            >
              <CloseIcon className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation List Items */}
      <div className="no-scrollbar min-h-0 flex-1 divide-y divide-white/10 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <span className="mx-auto grid size-10 place-items-center border border-white/15 bg-black/40 text-white/60">
              <MessageIcon className="size-4" />
            </span>
            <p className="mt-3 text-sm font-semibold text-white">No conversations yet</p>
            <p className="mt-1 text-xs text-white/65">{emptyDescription}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-semibold text-white">No matching conversations</p>
            <p className="mt-1 text-xs text-white/65">
              Try another name or clear your search.
            </p>
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="mt-3 border border-white/20 bg-black/40 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              Clear search
            </button>
          </div>
        ) : (
          filtered.map((conv) => {
            const isSelected = conv.id === selectedId;
            const hasUnread = conv.unreadCount > 0;
            const isEnded = conv.assignmentStatus === 'ENDED';
            const preview = conv.lastMessagePreview
              ? `${conv.lastMessageSenderRole === viewerRole ? 'You: ' : ''}${conv.lastMessagePreview}`
              : 'No messages yet';

            return (
              <button
                key={conv.id}
                type="button"
                aria-current={isSelected ? 'true' : undefined}
                onClick={() => onSelect(conv.id)}
                className={`focus-visible:outline-brand-400 flex w-full items-start gap-3 px-3.5 py-3.5 text-left focus-visible:outline-2 motion-safe:transition-colors ${
                  isSelected
                    ? 'bg-white/15'
                    : hasUnread
                      ? 'bg-brand-400/[0.06] hover:bg-white/10'
                      : 'bg-transparent hover:bg-white/[0.07]'
                } ${hasUnread ? 'border-l-brand-400 border-l-2' : 'border-l-2 border-l-transparent'}`}
              >
                <PortalAvatar
                  name={conv.peer.fullName}
                  avatarUrl={conv.peer.avatarUrl}
                  sizeClass="size-10"
                  className={
                    hasUnread
                      ? 'border-brand-400/70 bg-brand-400/15 text-brand-300'
                      : 'border-white/20 bg-white/10 text-white'
                  }
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`truncate text-sm ${
                        hasUnread ? 'font-bold text-white' : 'font-semibold text-white/95'
                      }`}
                    >
                      {conv.peer.fullName}
                    </span>
                    {conv.lastMessageAt && (
                      <span
                        className={`shrink-0 text-[11px] ${
                          hasUnread ? 'text-brand-300 font-semibold' : 'text-white/50'
                        }`}
                      >
                        {formatConversationTime(conv.lastMessageAt)}
                      </span>
                    )}
                  </div>

                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/55">
                    {conv.peer.badgeLabel && (
                      <>
                        <span className="text-brand-400 font-mono font-semibold">
                          {conv.peer.badgeLabel}
                        </span>
                        <span>·</span>
                      </>
                    )}
                    <span className="truncate">{conv.peer.branchName}</span>
                    {isEnded && (
                      <span className="border border-white/20 bg-black/50 px-1.5 py-0.2 text-[10px] font-semibold text-white/60 uppercase">
                        Ended
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-xs ${
                        hasUnread
                          ? 'font-medium text-white'
                          : conv.lastMessagePreview
                            ? 'text-white/70'
                            : 'text-white/45 italic'
                      }`}
                    >
                      {preview}
                    </p>
                    {hasUnread && (
                      <span
                        aria-label={`${conv.unreadCount} unread messages`}
                        className="bg-brand-400 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[11px] leading-none font-bold text-black"
                      >
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
