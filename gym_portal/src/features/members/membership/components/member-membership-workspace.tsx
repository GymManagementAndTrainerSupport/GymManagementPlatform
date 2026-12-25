'use client';

import { useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { portalPageTitle } from '@/shared/layout/portal/portal-styles';
import { generateFreshQrAction } from '../actions';
import { evaluateRenewalEligibility } from '../lib/renewal-rules';
import type {
  MemberMembershipDetails,
  MemberMembershipPageData,
  MemberQrCredential,
  RenewalEligibility,
} from '../types/membership.types';
import { DigitalMemberCard } from './digital-member-card';
import { MembershipDetailsSection } from './membership-details-section';
import { MembershipRenewalSection } from './membership-renewal-section';

export function MemberMembershipWorkspace({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: MemberMembershipPageData;
}) {
  const [membership, setMembership] = useState<MemberMembershipDetails | null>(
    initialData.membership
  );
  const [eligibility, setEligibility] = useState<RenewalEligibility | null>(
    initialData.renewalEligibility
  );
  const [qrCredential, setQrCredential] = useState<MemberQrCredential | null>(
    initialData.qrCredential
  );
  const [refreshingQr, startRefreshQr] = useTransition();

  const handleRefreshQr = () => {
    startRefreshQr(async () => {
      const fresh = await generateFreshQrAction({ locale });
      if (fresh) setQrCredential(fresh);
    });
  };

  const handleMembershipUpdated = (updated: MemberMembershipDetails) => {
    setMembership(updated);
    setEligibility(evaluateRenewalEligibility(updated));
    handleRefreshQr();
  };

  return (
    <div className="space-y-6 py-1 sm:py-2">
      <div>
        <h2 className={portalPageTitle}>My Membership</h2>
        <p className="mt-1 text-sm text-white/75">
          Present your digital pass for daily check-in, review plan details, and renew your
          membership.
        </p>
      </div>

      {/* Prominent top digital card (vertical on mobile, horizontal on lg+) */}
      <DigitalMemberCard
        locale={locale}
        membership={membership}
        qrCredential={qrCredential}
        isRefreshingQr={refreshingQr}
        onRefreshQr={handleRefreshQr}
      />

      <MembershipDetailsSection locale={locale} membership={membership} />

      <MembershipRenewalSection
        locale={locale}
        membership={membership}
        renewalOptions={initialData.renewalOptions}
        eligibility={eligibility}
        onMembershipUpdated={handleMembershipUpdated}
      />
    </div>
  );
}
