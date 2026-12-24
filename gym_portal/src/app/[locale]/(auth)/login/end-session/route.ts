import type { NextRequest } from 'next/server';
import { endSession } from '@/features/auth';

// Forgets a session the backend no longer accepts, then shows the login page (see endSession).
export async function GET(
  request: NextRequest,
  { params }: RouteContext<'/[locale]/login/end-session'>
) {
  return endSession(request, (await params).locale);
}
