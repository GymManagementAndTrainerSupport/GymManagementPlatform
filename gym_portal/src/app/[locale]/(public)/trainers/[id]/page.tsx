import { Suspense } from 'react';
import {
  TrainerProfileContent,
  TrainerProfileSkeleton,
  trainerProfileMetadata,
  type TrainerProfileParams,
} from '@/features/trainer-directory';

// Public trainer profile (FR-DIR-08). `id` is the trainer's public slug.
export const generateMetadata = ({ params }: { params: TrainerProfileParams }) =>
  trainerProfileMetadata(params);

export default function TrainerProfilePage({ params }: { params: TrainerProfileParams }) {
  return (
    <Suspense fallback={<TrainerProfileSkeleton />}>
      <TrainerProfileContent params={params} />
    </Suspense>
  );
}
