import { Suspense } from 'react';
import {
  MemberMessagesContent,
  MemberMessagesSkeleton,
} from '@/features/members/messages/components/member-messages';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ conversationId?: string | string[]; trainerId?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<MemberMessagesSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ conversationId?: string | string[]; trainerId?: string | string[] }>;
}) {
  const { locale: raw } = await params;
  const { conversationId, trainerId } = await searchParams;
  return (
    <MemberMessagesContent
      locale={isLocale(raw) ? raw : defaultLocale}
      conversationId={typeof conversationId === 'string' ? conversationId : null}
      trainerId={typeof trainerId === 'string' ? trainerId : null}
    />
  );
}
