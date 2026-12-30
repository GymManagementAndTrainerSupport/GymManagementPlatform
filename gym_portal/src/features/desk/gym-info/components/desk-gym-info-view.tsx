import Link from 'next/link';
import { OpenStatus } from '@/features/gym-site/components/open-status';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import { BuildingIcon, GlobeIcon } from '@/shared/ui/icons';
import {
  DESK_BRANCH_STATUS_META,
  DESK_GYM_STATUS_META,
  buildWeeklyScheduleRows,
  getTodayWeekdayForBranch,
  toTelHref,
} from '../lib/desk-gym-info-rules';
import type { DeskContactEntry, DeskGymInformationData } from '../types/desk-gym-info.types';

const LABEL_CLASS = 'text-[11px] font-semibold tracking-[0.06em] text-white/55 uppercase';

function StatusFlag({
  label,
  dotClass,
  textClass,
}: {
  label: string;
  dotClass: string;
  textClass: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 text-xs font-medium ${textClass}`}>
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dotClass}`} />
      <span>{label}</span>
    </span>
  );
}

function ContactColumn({
  contact,
  isEmergency = false,
}: {
  contact: DeskContactEntry;
  isEmergency?: boolean;
}) {
  return (
    <div className={isEmergency ? 'border-l-2 border-red-500 pl-3.5' : ''}>
      <div className="flex items-center gap-2">
        {isEmergency && (
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-red-500" />
        )}
        <p className={LABEL_CLASS}>{contact.roleLabel}</p>
      </div>
      <p className="mt-1 text-sm font-semibold text-white">{contact.name}</p>
      <div className="mt-1.5 space-y-1">
        <div>
          <a
            href={toTelHref(contact.phone)}
            className={`focus-visible:outline-brand-400 font-mono text-sm font-medium focus-visible:outline-2 ${
              isEmergency
                ? 'text-red-300 hover:text-red-200'
                : 'text-brand-400 hover:text-brand-300'
            }`}
          >
            {contact.phone}
          </a>
        </div>
        {contact.email && (
          <div>
            <a
              href={`mailto:${contact.email}`}
              className="focus-visible:outline-brand-400 text-xs text-white/75 underline decoration-white/25 underline-offset-2 hover:text-white focus-visible:outline-2"
            >
              {contact.email}
            </a>
          </div>
        )}
        {contact.note && <p className="pt-0.5 text-xs text-white/60">{contact.note}</p>}
      </div>
    </div>
  );
}

export function DeskGymInfoView({ data }: { data: DeskGymInformationData }) {
  const { gym, branch, contacts } = data;
  const gymStatus = DESK_GYM_STATUS_META[gym.status];
  const branchStatus = DESK_BRANCH_STATUS_META[branch.status];
  const weeklyRows = buildWeeklyScheduleRows(branch.openingHours);
  const todayDay = getTodayWeekdayForBranch(branch.openingHours, new Date(data.generatedAt));
  const todayRow = weeklyRows.find((row) => row.day === todayDay) ?? null;

  return (
    <div className="max-w-5xl space-y-10 py-1 sm:py-2">
      {/* 1. Gym Overview (Top Card) */}
      <section aria-labelledby="gym-overview-heading" className={`${portalGlassPanel} p-5 sm:p-6`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="grid size-14 shrink-0 place-items-center overflow-hidden border border-white/15 bg-black/50">
              {gym.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={gym.logoUrl} alt={gym.logoAlt} className="size-10 object-contain" />
              ) : (
                <BuildingIcon className="size-6 text-white/70" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h2 id="gym-overview-heading" className="text-lg font-semibold text-white">
                  {gym.name}
                </h2>
                <StatusFlag
                  label={gymStatus.label}
                  dotClass={gymStatus.dotClass}
                  textClass={gymStatus.textClass}
                />
              </div>
              {gym.description && (
                <p className="mt-1 max-w-2xl text-sm text-white/75">{gym.description}</p>
              )}
            </div>
          </div>

          {gym.websiteUrl && (
            <Link
              href={gym.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="focus-visible:outline-brand-400 inline-flex h-9 shrink-0 items-center gap-2 border border-white/15 bg-black/40 px-3 text-xs font-medium text-white/85 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2"
            >
              <GlobeIcon className="size-3.5 text-white/65" />
              <span>{gym.websiteLabel ?? 'Gym Website'}</span>
            </Link>
          )}
        </div>

        <dl className="mt-5 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-3">
          <div>
            <dt className={LABEL_CLASS}>Main Phone</dt>
            <dd className="mt-1">
              {gym.phone ? (
                <a
                  href={toTelHref(gym.phone)}
                  className="focus-visible:outline-brand-400 text-brand-400 hover:text-brand-300 font-mono text-sm font-medium focus-visible:outline-2"
                >
                  {gym.phone}
                </a>
              ) : (
                <span className="text-sm text-white/45">—</span>
              )}
            </dd>
          </div>

          <div>
            <dt className={LABEL_CLASS}>Main Email</dt>
            <dd className="mt-1 truncate">
              {gym.email ? (
                <a
                  href={`mailto:${gym.email}`}
                  className="focus-visible:outline-brand-400 text-sm text-white/90 underline decoration-white/25 underline-offset-2 hover:text-white focus-visible:outline-2"
                >
                  {gym.email}
                </a>
              ) : (
                <span className="text-sm text-white/45">—</span>
              )}
            </dd>
          </div>

          <div>
            <dt className={LABEL_CLASS}>Head Office Address</dt>
            <dd className="mt-1 text-sm text-white/85">{gym.address ?? '—'}</dd>
          </div>
        </dl>
      </section>

      {/* 2. Your Current Branch */}
      <section aria-labelledby="assigned-branch-heading" className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-white/15 pb-3">
          <div>
            <p className="text-brand-400 text-xs font-semibold">Your Branch</p>
            <h3 id="assigned-branch-heading" className="mt-0.5 text-xl font-semibold text-white">
              {branch.name}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <StatusFlag
              label={branchStatus.label}
              dotClass={branchStatus.dotClass}
              textClass={branchStatus.textClass}
            />
            {branch.status === 'ACTIVE' && (
              <OpenStatus
                hours={branch.openingHours}
                openLabel="Open now"
                closedLabel="Closed now"
                className="text-xs font-medium text-white/90"
                openClassName="bg-brand-400"
                closedClassName="bg-white/40"
              />
            )}
          </div>
        </div>

        {/* Key branch quick-check details */}
        <dl className="grid gap-6 sm:grid-cols-3">
          <div>
            <dt className={LABEL_CLASS}>Address</dt>
            <dd className="mt-1 text-sm text-white/90">{branch.address}</dd>
            <dd className="mt-0.5 text-xs text-white/60">{branch.locationLabel}</dd>
          </div>

          <div>
            <dt className={LABEL_CLASS}>Front Desk Contact</dt>
            <dd className="mt-1 space-y-1">
              {branch.phone ? (
                <div>
                  <a
                    href={toTelHref(branch.phone)}
                    className="focus-visible:outline-brand-400 text-brand-400 hover:text-brand-300 font-mono text-sm font-medium focus-visible:outline-2"
                  >
                    {branch.phone}
                  </a>
                </div>
              ) : (
                <span className="text-sm text-white/45">—</span>
              )}
              {branch.email && (
                <div>
                  <a
                    href={`mailto:${branch.email}`}
                    className="focus-visible:outline-brand-400 text-xs text-white/75 underline decoration-white/25 underline-offset-2 hover:text-white focus-visible:outline-2"
                  >
                    {branch.email}
                  </a>
                </div>
              )}
            </dd>
          </div>

          <div>
            <dt className={LABEL_CLASS}>Today&apos;s Hours</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
              {todayRow ? todayRow.hoursLabel : '—'}
            </dd>
            {todayRow && <dd className="mt-0.5 text-xs text-white/60">{todayRow.dayLabel}</dd>}
          </div>
        </dl>

        {(branch.facilities.length > 0 || branch.services.length > 0) && (
          <div className="grid gap-6 border-t border-white/10 pt-5 sm:grid-cols-2">
            {branch.facilities.length > 0 && (
              <div>
                <p className={LABEL_CLASS}>Available Facilities</p>
                <ul className="mt-2 space-y-1.5 text-sm text-white/85">
                  {branch.facilities.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="size-1 shrink-0 rounded-full bg-white/45"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {branch.services.length > 0 && (
              <div>
                <p className={LABEL_CLASS}>Services Offered</p>
                <ul className="mt-2 space-y-1.5 text-sm text-white/85">
                  {branch.services.map((service) => (
                    <li key={service} className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="bg-brand-400 size-1 shrink-0 rounded-full"
                      />
                      <span>{service}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. Weekly Operating Hours & Schedule Notices */}
      <section aria-labelledby="operating-hours-heading" className="space-y-4">
        <div className="border-b border-white/15 pb-3">
          <h3 id="operating-hours-heading" className="text-base font-semibold text-white">
            Weekly Operating Hours
          </h3>
        </div>

        <div
          className={`grid gap-8 ${
            branch.specialHours.length > 0 ? 'lg:grid-cols-[1.2fr_1fr] lg:gap-12' : 'max-w-xl'
          }`}
        >
          <ul className="divide-y divide-white/10">
            {weeklyRows.map((row) => {
              const isToday = row.day === todayDay;
              return (
                <li
                  key={row.day}
                  className={`flex items-center justify-between gap-4 py-2.5 text-sm ${
                    isToday ? 'border-l-brand-400 border-l-2 pl-3' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={isToday ? 'font-semibold text-white' : 'font-normal text-white/80'}
                    >
                      {row.dayLabel}
                    </span>
                    {isToday && (
                      <span className="text-brand-400 text-[11px] font-semibold">Today</span>
                    )}
                  </div>

                  <span
                    className={`font-mono text-xs tabular-nums ${
                      row.isClosed
                        ? 'text-white/40'
                        : isToday
                          ? 'font-semibold text-white'
                          : 'text-white/85'
                    }`}
                  >
                    {row.hoursLabel}
                  </span>
                </li>
              );
            })}
          </ul>

          {branch.specialHours.length > 0 && (
            <div className="space-y-3">
              <p className={LABEL_CLASS}>Special Hours &amp; Closures</p>
              <ul className="space-y-4">
                {branch.specialHours.map((item) => {
                  const isClosure = item.kind === 'TEMPORARY_CLOSURE';
                  return (
                    <li
                      key={item.id}
                      className={`border-l-2 pl-3 ${
                        isClosure ? 'border-red-500' : 'border-amber-400'
                      }`}
                    >
                      <p className="text-sm font-medium text-white">
                        {item.dateLabel} — {item.title}
                      </p>
                      <p
                        className={`mt-0.5 font-mono text-xs font-medium ${
                          isClosure ? 'text-red-300' : 'text-amber-200'
                        }`}
                      >
                        {item.hoursLabel}
                      </p>
                      {item.note && <p className="mt-1 text-xs text-white/65">{item.note}</p>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* 4. Important Contacts */}
      <section aria-labelledby="important-contacts-heading" className="space-y-4 pb-2">
        <div className="border-b border-white/15 pb-3">
          <h3 id="important-contacts-heading" className="text-base font-semibold text-white">
            Important Contacts
          </h3>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          <ContactColumn contact={contacts.branchManager} />
          <ContactColumn contact={contacts.gymManagement} />
          {contacts.emergency && <ContactColumn contact={contacts.emergency} isEmergency />}
        </div>
      </section>
    </div>
  );
}
