'use client';

import { useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { askMemberAssistantAction } from '../actions';
import type {
  AssistantChatMessage,
  MemberAssistantPageData,
} from '../types/member-assistant.types';
import { MemberAssistantChatPanel } from './member-assistant-chat-panel';

export function MemberAssistantWorkspace({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: MemberAssistantPageData;
}) {
  const [messages, setMessages] = useState<AssistantChatMessage[]>(initialData.initialMessages);
  const [draft, setDraft] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);
  const [sendingChat, startChatTransition] = useTransition();

  const handleSendQuestion = (overrideQuestion?: string) => {
    const questionToSend = (overrideQuestion ?? draft).trim();
    if (!questionToSend || sendingChat) return;

    setChatError(null);
    if (!overrideQuestion) setDraft('');

    startChatTransition(async () => {
      try {
        const res = await askMemberAssistantAction({
          locale,
          question: questionToSend,
          languagePreference: 'AUTO',
        });

        if (!res.ok) {
          setChatError(res.message);
          if (!overrideQuestion) setDraft(questionToSend);
          return;
        }

        setMessages((prev) => [...prev, res.memberMessage, res.assistantMessage]);
      } catch {
        setChatError('Unable to reach the assistant right now. Try again shortly.');
        if (!overrideQuestion) setDraft(questionToSend);
      }
    });
  };

  const handleResetChat = () => {
    setChatError(null);
    setDraft('');
    setMessages(initialData.initialMessages);
  };

  return (
    <MemberAssistantChatPanel
      locale={locale}
      gymName={initialData.gymName}
      messages={messages}
      draft={draft}
      sending={sendingChat}
      errorMessage={chatError}
      onDraftChange={setDraft}
      onSendQuestion={handleSendQuestion}
      onResetChat={handleResetChat}
    />
  );
}
