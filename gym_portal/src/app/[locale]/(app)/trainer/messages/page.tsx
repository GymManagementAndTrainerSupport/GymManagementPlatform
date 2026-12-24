import { Suspense } from 'react';
import { TrainerMessagesContent, TrainerMessagesSkeleton } from '@/features/trainers/messages/components/trainer-messages';
import { defaultLocale, isLocale } from '@/shared/i18n/config';

export default function Page({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/messages'>) {
  return (
    <Suspense fallback={<TrainerMessagesSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: PageProps<'/[locale]/trainer/messages'>) {
  const { locale: raw } = await params;
  const { conversationId, memberId } = await searchParams;
  return (
    <TrainerMessagesContent
      locale={isLocale(raw) ? raw : defaultLocale}
      conversationId={typeof conversationId === 'string' ? conversationId : null}
      memberId={typeof memberId === 'string' ? memberId : null}
    />
  );
}
