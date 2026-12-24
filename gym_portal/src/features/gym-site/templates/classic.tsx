import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/shared/config/site';
import { ArrowRightIcon, CheckIcon, CloseIcon, MapPinIcon, MenuIcon } from '@/shared/ui/icons';
import { GalleryLightbox } from '../components/gallery-lightbox';
import { JoinInquiryForm, type FormStyles } from '../components/join-inquiry-form';
import { MobileMenu } from '../components/mobile-menu';
import { JoinGymButton } from '../join';
import { OpenStatus } from '../components/open-status';
import { BranchMap, BrandMark, hasCoordinates } from '../components/site-parts';
import {
  allEquipment,
  branchNames,
  branchPlace,
  fill,
  initials,
  planPrice,
  planValidity,
  plansAtBranch,
  weekRows,
} from '../lib/content';
import type { SiteContext } from '../lib/site-context';
import type { SiteBranch } from '../types';
import {
  copyrightYear,
  pageTitle,
  type ShellProps,
  type SiteTemplate,
  type TemplatePageProps,
} from './shared';

// CLASSIC FITNESS CLUB — clean, structured and trustworthy: light pages, a coloured utility bar,
// centred section titles, tables for prices and hours, information that is easy to scan.
// Text and links on white use `gym-primary-ink` (the brand colour darkened only if needed).

const wrap = 'mx-auto w-full max-w-6xl px-5 sm:px-8';
const display = 'font-site-display font-bold tracking-tight text-slate-900';
const button =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-6 text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gym-primary-ink motion-safe:transition';
const primaryButton = `${button} bg-gym-primary text-gym-on-primary hover:brightness-95`;
/** The header's join button: one line, compact beside the full menu. Phones use the hero's and the menu's. */
const headerJoin =
  'bg-gym-primary text-gym-on-primary inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-md px-5 text-[15px] font-semibold hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gym-primary-ink motion-safe:transition max-sm:hidden';
const outlineButton = `${button} border-2 border-gym-primary-ink text-gym-primary-ink hover:bg-gym-primary hover:border-gym-primary hover:text-gym-on-primary`;

function Section({
  title,
  intro,
  tone = 'white',
  children,
}: {
  title: string;
  intro?: string;
  tone?: 'white' | 'muted';
  children: React.ReactNode;
}) {
  return (
    <section className={`${tone === 'muted' ? 'bg-slate-50' : 'bg-white'} py-16 lg:py-24`}>
      <div className={wrap}>
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className={`${display} text-3xl sm:text-4xl`}>{title}</h2>
          <span
            aria-hidden="true"
            className="bg-gym-primary mx-auto mt-4 block h-1 w-14 rounded-full"
          />
          {intro && <p className="mt-5 text-lg text-slate-600">{intro}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

const MoreLink = ({ href, label }: { href: string; label: string }) => (
  <div className="mt-10 text-center">
    <Link href={href} className={outlineButton}>
      {label}
      <ArrowRightIcon className="size-4" />
    </Link>
  </div>
);

function Shell({ ctx, current, children }: ShellProps) {
  const { site, t, nav, href } = ctx;
  const main = site.branches[0];
  return (
    <div className="font-site-body flex min-h-dvh flex-col bg-white text-slate-700">
      <a
        href="#site-main"
        className="sr-only z-[60] rounded bg-slate-900 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.nav.skip}
      </a>
      <div className="bg-gym-primary text-gym-on-primary text-sm">
        <div
          className={`${wrap} flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2`}
        >
          <div className="flex flex-wrap gap-x-6">
            {site.contact.phone && (
              <a href={`tel:${site.contact.phone.replace(/\s/g, '')}`} className="hover:underline">
                {site.contact.phone}
              </a>
            )}
            {site.contact.email && (
              <a href={`mailto:${site.contact.email}`} className="break-all hover:underline">
                {site.contact.email}
              </a>
            )}
          </div>
          {main?.openingHours && (
            <span className="flex items-center gap-2">
              {main.name}:
              <OpenStatus
                hours={main.openingHours}
                openLabel={t.hours.openNow}
                closedLabel={t.hours.closedNow}
                openClassName="bg-current"
                closedClassName="bg-current opacity-50"
              />
            </span>
          )}
        </div>
      </div>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className={`${wrap} relative flex h-20 items-center justify-between gap-6`}>
          <BrandMark
            name={site.gym.name}
            logo={site.gym.logo}
            href={href('/')}
            homeLabel={t.nav.home}
            logoClassName="size-11"
            textClassName={`${display} text-xl`}
          />
          <nav aria-label={t.nav.label} className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {nav.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    aria-current={item.key === current ? 'page' : undefined}
                    className={`focus-visible:outline-gym-primary-ink inline-flex min-h-11 items-center rounded-md px-3 text-[15px] font-semibold hover:bg-slate-100 focus-visible:outline-2 ${item.key === current ? 'text-gym-primary-ink underline decoration-2 underline-offset-8' : 'text-slate-700'}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-3">
            <JoinGymButton className={headerJoin}>{t.nav.join}</JoinGymButton>
            <MobileMenu
              label={t.nav.menu}
              closeLabel={t.nav.closeMenu}
              openIcon={<MenuIcon className="size-6" />}
              closeIcon={<CloseIcon className="size-6" />}
              buttonClassName="grid size-11 place-items-center rounded-md border border-slate-300 text-slate-900 lg:hidden focus-visible:outline-2 focus-visible:outline-gym-primary-ink"
              panelClassName="absolute inset-x-0 top-full border-b border-slate-200 bg-white px-5 pt-2 pb-6 shadow-lg lg:hidden"
            >
              <nav aria-label={t.nav.label}>
                <ul className="divide-y divide-slate-100">
                  {nav.map((item) => (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        aria-current={item.key === current ? 'page' : undefined}
                        className={`flex min-h-12 items-center text-lg font-semibold ${item.key === current ? 'text-gym-primary-ink' : 'text-slate-800'}`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <JoinGymButton className={`${primaryButton} mt-4 w-full`}>{t.nav.join}</JoinGymButton>
            </MobileMenu>
          </div>
        </div>
      </header>
      <main id="site-main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer ctx={ctx} />
    </div>
  );
}

async function Footer({ ctx }: { ctx: SiteContext }) {
  const { site, t, nav } = ctx;
  const year = await copyrightYear();
  const main = site.branches[0];
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className={`${wrap} grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4`}>
        <div className="lg:col-span-2">
          <p className="font-site-display text-2xl font-bold text-white">{site.gym.name}</p>
          {site.gym.description && (
            <p className="mt-3 max-w-md text-slate-400">{site.gym.description}</p>
          )}
        </div>
        <nav aria-label={t.nav.label}>
          <p className="font-semibold text-white">{t.nav.menu}</p>
          <ul className="mt-3 space-y-1">
            {nav.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-9 items-center hover:text-white hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="font-semibold text-white">{t.contact.reach}</p>
          <ul className="mt-3 space-y-2">
            {site.contact.email && (
              <li>
                <a
                  href={`mailto:${site.contact.email}`}
                  className="break-all hover:text-white hover:underline"
                >
                  {site.contact.email}
                </a>
              </li>
            )}
            {site.contact.phone && (
              <li>
                <a
                  href={`tel:${site.contact.phone.replace(/\s/g, '')}`}
                  className="hover:text-white hover:underline"
                >
                  {site.contact.phone}
                </a>
              </li>
            )}
            {main && <li>{branchPlace(main)}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div
          className={`${wrap} flex flex-col gap-2 py-5 text-sm text-slate-400 sm:flex-row sm:justify-between`}
        >
          <p>{fill(t.footer.rights, { year, gym: site.gym.name })}</p>
          <p>
            <a
              href={ctx.signInHref}
              className="hover:text-white focus-visible:outline-2 focus-visible:outline-white"
            >
              {t.footer.signIn}
            </a>{' '}
            · {fill(t.footer.poweredBy, { platform: siteConfig.name })}
          </p>
        </div>
      </div>
    </footer>
  );
}

function PageHeader({
  ctx,
  title,
  children,
}: {
  ctx: SiteContext;
  title: string;
  children?: React.ReactNode;
}) {
  const { t, href } = ctx;
  return (
    <div className="border-b border-slate-200 bg-slate-50">
      <div className={`${wrap} py-10 sm:py-14`}>
        <nav aria-label={t.nav.breadcrumb} className="text-sm text-slate-500">
          <Link href={href('/')} className="hover:text-gym-primary-ink hover:underline">
            {t.nav.home}
          </Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{title}</span>
        </nav>
        <h1 className={`${display} mt-3 text-4xl sm:text-5xl`}>{title}</h1>
        {children}
      </div>
    </div>
  );
}

function Hero({ ctx }: { ctx: SiteContext }) {
  const { site, t, href } = ctx;
  return (
    <section className="bg-white">
      <div className={`${wrap} grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20`}>
        <div>
          {site.gym.tagline && (
            <p className="text-gym-primary-ink font-semibold">{site.gym.tagline}</p>
          )}
          <h1 className={`${display} mt-3 text-5xl leading-[1.05] sm:text-6xl`}>{site.gym.name}</h1>
          {site.gym.description && (
            <p className="mt-5 max-w-xl text-lg text-slate-600">{site.gym.description}</p>
          )}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <JoinGymButton className={primaryButton}>{t.home.join}</JoinGymButton>
            {site.plans.length > 0 && (
              <Link href={href('/membership')} className={outlineButton}>
                {t.home.plans}
              </Link>
            )}
          </div>
        </div>
        {site.gym.heroImage && (
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl shadow-xl ring-1 ring-slate-200">
            <Image
              src={site.gym.heroImage.url}
              alt={site.gym.heroImage.alt}
              fill
              preload
              sizes="(min-width: 1024px) 560px, 100vw"
              className="object-cover"
            />
          </div>
        )}
      </div>
    </section>
  );
}

function CheckList({ items, columns = true }: { items: string[]; columns?: boolean }) {
  return (
    <ul className={`grid gap-x-8 gap-y-3 ${columns ? 'sm:grid-cols-2' : ''}`}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-slate-700">
          <span className="bg-gym-primary text-gym-on-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-full">
            <CheckIcon className="size-3.5" />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

function AboutSection({ ctx, full }: { ctx: SiteContext; full: boolean }) {
  const { site, t } = ctx;
  const equipment = allEquipment(site);
  const story = full ? site.gym.story : null;
  if (!story && site.services.length === 0 && equipment.length === 0) return null;
  return (
    <Section title={full ? t.sections.story : t.sections.services} tone="muted">
      {story && (
        <p className="mx-auto mb-12 max-w-3xl text-center text-lg leading-relaxed text-slate-700">
          {story}
        </p>
      )}
      <div className="grid gap-8 md:grid-cols-2">
        {site.services.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-white p-7">
            <h3 className={`${display} mb-5 text-xl`}>{t.sections.services}</h3>
            <CheckList items={site.services} columns={false} />
          </div>
        )}
        {equipment.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-white p-7">
            <h3 className={`${display} mb-5 text-xl`}>{t.sections.facilities}</h3>
            <CheckList items={equipment} />
          </div>
        )}
      </div>
    </Section>
  );
}

function PricingTable({ ctx }: { ctx: SiteContext }) {
  const { site, t } = ctx;
  if (site.plans.length === 0) return <p className="text-center text-slate-600">{t.plans.none}</p>;
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full min-w-[36rem] text-left">
        <caption className="sr-only">{t.sections.membership}</caption>
        <thead className="bg-slate-900 text-sm text-white">
          <tr>
            <th scope="col" className="px-5 py-4 font-semibold">
              {t.plans.plan}
            </th>
            <th scope="col" className="px-5 py-4 font-semibold">
              {t.plans.includes}
            </th>
            <th scope="col" className="px-5 py-4 text-right font-semibold">
              {t.plans.price}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white">
          {site.plans.map((plan) => (
            <tr key={plan.id} className="align-top">
              <th scope="row" className="px-5 py-5 font-normal">
                <span className="block text-lg font-semibold text-slate-900">{plan.name}</span>
                <span className="mt-1 block text-sm text-slate-500">
                  {planValidity(plan, site, t)}
                </span>
              </th>
              <td className="px-5 py-5 text-slate-600">
                {plan.description && <p className="mb-2">{plan.description}</p>}
                {plan.benefits.length > 0 ? (
                  <ul className="space-y-1">
                    {plan.benefits.map((benefit) => (
                      <li key={benefit} className="flex gap-2">
                        <CheckIcon className="text-gym-primary-ink mt-1 size-4 shrink-0" />
                        {benefit}
                      </li>
                    ))}
                  </ul>
                ) : (
                  !plan.description && <span aria-hidden="true">–</span>
                )}
              </td>
              <td className="px-5 py-5 text-right whitespace-nowrap">
                <span className="text-gym-primary-ink block text-2xl font-bold">
                  {planPrice(plan, site.website.locale)}
                </span>
                <span className="text-sm text-slate-500">/ {t.plans.periods[plan.period]}</span>
                <JoinGymButton
                  planId={plan.id}
                  className="text-gym-primary-ink mt-2 block text-sm font-semibold hover:underline"
                >
                  {t.plans.ask}
                </JoinGymButton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HoursTable({ ctx, branch }: { ctx: SiteContext; branch: SiteBranch }) {
  const { t } = ctx;
  if (!branch.openingHours) return <p className="text-slate-500">{t.hours.notPublished}</p>;
  return (
    <table className="w-full text-left text-[15px]">
      <caption className="sr-only">{`${t.sections.hours}: ${branch.name}`}</caption>
      <tbody className="divide-y divide-slate-100">
        {weekRows(branch.openingHours, t).map((row) => (
          <tr key={row.day}>
            <th scope="row" className="py-2.5 pr-4 font-semibold text-slate-800">
              {row.name}
            </th>
            <td
              className={`py-2.5 text-right tabular-nums ${row.closed ? 'text-slate-400' : 'text-slate-700'}`}
            >
              {row.label}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BranchList({ ctx }: { ctx: SiteContext }) {
  const { site, t, href } = ctx;
  return (
    <ul className="grid gap-6 md:grid-cols-2">
      {site.branches.map((branch) => (
        <li
          key={branch.id}
          className="flex flex-col rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-start justify-between gap-4">
            <h3 className={`${display} text-2xl`}>{branch.name}</h3>
            <span className="text-sm text-slate-600">
              <OpenStatus
                hours={branch.openingHours}
                openLabel={t.hours.openNow}
                closedLabel={t.hours.closedNow}
                openClassName="bg-emerald-500"
                closedClassName="bg-slate-400"
              />
            </span>
          </div>
          <p className="mt-2 flex gap-2 text-slate-600">
            <MapPinIcon className="text-gym-primary-ink mt-0.5 size-4 shrink-0" />
            {branchPlace(branch)}
          </p>
          <details className="group mt-5 border-t border-slate-100 pt-4">
            <summary className="text-gym-primary-ink flex min-h-11 cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
              {t.sections.hours}
              <span
                aria-hidden="true"
                className="group-open:rotate-180 motion-safe:transition-transform"
              >
                ▾
              </span>
            </summary>
            <div className="pt-2">
              <HoursTable ctx={ctx} branch={branch} />
            </div>
          </details>
          <Link href={href(`/branches/${branch.id}`)} className={`${outlineButton} mt-5`}>
            {t.branch.view}
            <span className="sr-only">: {branch.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TrainerGrid({ ctx, limit }: { ctx: SiteContext; limit?: number }) {
  const { site, t } = ctx;
  if (site.trainers.length === 0)
    return <p className="text-center text-slate-600">{t.trainers.none}</p>;
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {(limit ? site.trainers.slice(0, limit) : site.trainers).map((trainer) => (
        <li
          key={trainer.id}
          className="rounded-lg border border-slate-200 bg-white p-6 text-center"
        >
          <div className="bg-gym-secondary text-gym-on-secondary relative mx-auto grid size-28 place-items-center overflow-hidden rounded-full text-3xl font-bold">
            {trainer.photo ? (
              <Image
                src={trainer.photo.url}
                alt={trainer.photo.alt}
                fill
                sizes="112px"
                className="object-cover"
              />
            ) : (
              <span aria-hidden="true">{initials(trainer.name)}</span>
            )}
          </div>
          <h3 className={`${display} mt-5 text-xl`}>{trainer.name}</h3>
          {trainer.specialties.length > 0 && (
            <p className="text-gym-primary-ink mt-1 font-semibold">
              {trainer.specialties.join(', ')}
            </p>
          )}
          {trainer.bio && <p className="mt-3 text-slate-600">{trainer.bio}</p>}
          {site.branches.length > 1 && trainer.branchIds.length > 0 && (
            <p className="mt-3 text-sm text-slate-500">
              {fill(t.trainers.trainsAt, {
                branches: branchNames(site, trainer.branchIds).join(', '),
              })}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

const formStyles: FormStyles = {
  form: 'relative space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8',
  label: 'mb-1.5 block font-semibold text-slate-800',
  optional: 'font-normal text-slate-500',
  input:
    'h-12 w-full rounded-md border border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400 focus-visible:border-gym-primary-ink focus-visible:outline-2 focus-visible:outline-gym-primary-ink/30 aria-[invalid=true]:border-red-600',
  error: 'mt-1.5 text-sm text-red-700',
  button: `${primaryButton} w-full disabled:cursor-wait disabled:opacity-60`,
  note: 'text-sm text-slate-500',
  alert: 'rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-800',
  success: 'space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-8 text-emerald-900',
  successTitle: 'font-site-display text-2xl font-bold',
  secondaryButton: `${outlineButton} mt-2`,
};

function ContactSection({ ctx, branchId }: { ctx: SiteContext; branchId?: string }) {
  const { site, t } = ctx;
  return (
    <Section title={t.sections.join} intro={t.contact.intro} tone="muted">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <aside className="space-y-6 rounded-lg bg-slate-900 p-7 text-slate-200">
          <h3 className="font-site-display text-xl font-bold text-white">{t.contact.reach}</h3>
          {site.contact.email && (
            <p>
              <span className="block text-sm text-slate-400">{t.contact.email}</span>
              <a
                href={`mailto:${site.contact.email}`}
                className="break-all text-white hover:underline"
              >
                {site.contact.email}
              </a>
            </p>
          )}
          {site.contact.phone && (
            <p>
              <span className="block text-sm text-slate-400">{t.contact.phone}</span>
              <a
                href={`tel:${site.contact.phone.replace(/\s/g, '')}`}
                className="text-white hover:underline"
              >
                {site.contact.phone}
              </a>
            </p>
          )}
          {site.branches.map((branch) => (
            <p key={branch.id}>
              <span className="block text-sm text-slate-400">{branch.name}</span>
              {branchPlace(branch)}
            </p>
          ))}
        </aside>
        <JoinInquiryForm
          subdomain={site.gym.subdomain}
          gymName={site.gym.name}
          branches={site.branches.map(({ id, name }) => ({ id, name }))}
          defaultBranchId={branchId}
          t={t.form}
          styles={formStyles}
        />
      </div>
    </Section>
  );
}

function FaqList({ ctx }: { ctx: SiteContext }) {
  const { site, t } = ctx;
  if (site.faqs.length === 0 && site.policies.length === 0)
    return <p className="text-center text-slate-600">{t.faq.none}</p>;
  const item = (key: string, title: string, body: string) => (
    <details key={key} className="group rounded-lg border border-slate-200 bg-white open:shadow-sm">
      <summary className="focus-visible:outline-gym-primary-ink flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-slate-900 focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
        {title}
        <span
          aria-hidden="true"
          className="text-gym-primary-ink group-open:rotate-180 motion-safe:transition-transform"
        >
          ▾
        </span>
      </summary>
      <p className="px-5 pb-5 text-slate-600">{body}</p>
    </details>
  );
  return (
    <div className="mx-auto max-w-3xl space-y-12">
      {site.faqs.length > 0 && (
        <div className="space-y-3">{site.faqs.map((f) => item(f.id, f.question, f.answer))}</div>
      )}
      {site.policies.length > 0 && (
        <div>
          <h2 className={`${display} mb-5 text-2xl`}>{t.sections.policies}</h2>
          <div className="space-y-3">{site.policies.map((p) => item(p.id, p.title, p.body))}</div>
        </div>
      )}
    </div>
  );
}

function Gallery({ ctx, limit }: { ctx: SiteContext; limit?: number }) {
  const { site, t } = ctx;
  if (site.gallery.length === 0)
    return <p className="text-center text-slate-600">{t.gallery.none}</p>;
  return (
    <GalleryLightbox
      images={limit ? site.gallery.slice(0, limit) : site.gallery}
      t={t.gallery}
      sizes="(min-width: 1024px) 360px, 50vw"
      gridClassName="grid grid-cols-2 gap-4 lg:grid-cols-3"
      itemClassNames={['relative aspect-[4/3] overflow-hidden rounded-lg']}
    />
  );
}

function BranchDetail({ ctx, branch }: { ctx: SiteContext; branch: SiteBranch }) {
  const { site, t, href } = ctx;
  const plans = plansAtBranch(site, branch.id);
  return (
    <>
      <PageHeader ctx={ctx} title={branch.name}>
        <p className="mt-3 flex gap-2 text-lg text-slate-600">
          <MapPinIcon className="text-gym-primary-ink mt-1 size-5 shrink-0" />
          {branchPlace(branch)}
        </p>
      </PageHeader>
      <div className={`${wrap} grid gap-10 py-14 lg:grid-cols-3`}>
        <div className="space-y-8 lg:col-span-2">
          <div className="rounded-lg border border-slate-200 p-6">
            <h2 className={`${display} mb-4 text-xl`}>{t.branch.equipment}</h2>
            {branch.equipment.length > 0 ? (
              <CheckList items={branch.equipment} />
            ) : (
              <p className="text-slate-500">{t.branch.noEquipment}</p>
            )}
          </div>
          <div className="rounded-lg border border-slate-200 p-6">
            <h2 className={`${display} mb-4 text-xl`}>{t.branch.services}</h2>
            {branch.services.length > 0 ? (
              <CheckList items={branch.services} />
            ) : (
              <p className="text-slate-500">{t.branch.noServices}</p>
            )}
          </div>
          {plans.length > 0 && (
            <div className="rounded-lg border border-slate-200 p-6">
              <h2 className={`${display} mb-4 text-xl`}>{t.branch.plans}</h2>
              <ul className="divide-y divide-slate-100">
                {plans.map((plan) => (
                  <li key={plan.id} className="flex flex-wrap justify-between gap-2 py-3">
                    <span className="font-semibold text-slate-800">{plan.name}</span>
                    <span className="text-gym-primary-ink font-semibold">
                      {planPrice(plan, site.website.locale)} / {t.plans.periods[plan.period]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link
            href={href('/branches')}
            className="text-gym-primary-ink inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
          >
            <ArrowRightIcon className="size-4 rotate-180" />
            {t.branch.back}
          </Link>
        </div>
        <aside className="space-y-8">
          <div className="rounded-lg border border-slate-200 p-6">
            <h2 className={`${display} mb-3 text-xl`}>{t.sections.hours}</h2>
            <HoursTable ctx={ctx} branch={branch} />
          </div>
          {hasCoordinates(branch) ? (
            <BranchMap
              branch={branch}
              title={fill(t.branch.map, { branch: branch.name })}
              directions={t.branch.directions}
              className="overflow-hidden rounded-lg border border-slate-200"
              linkClassName="text-gym-primary-ink flex min-h-12 items-center justify-center border-t border-slate-200 font-semibold hover:underline"
            />
          ) : (
            <p className="text-slate-500">{t.branch.noMap}</p>
          )}
        </aside>
      </div>
      <ContactSection ctx={ctx} branchId={branch.id} />
    </>
  );
}

function Page({ ctx, page, branchId }: TemplatePageProps) {
  const { site, t, href } = ctx;
  const branch = site.branches.find((b) => b.id === branchId);
  const title = pageTitle(ctx, page);
  switch (page) {
    case 'home':
      return (
        <>
          <Hero ctx={ctx} />
          <AboutSection ctx={ctx} full={false} />
          {site.plans.length > 0 && (
            <Section title={t.sections.membership}>
              <PricingTable ctx={ctx} />
            </Section>
          )}
          {site.branches.length > 0 && (
            <Section title={t.sections.branches} tone="muted">
              <BranchList ctx={ctx} />
            </Section>
          )}
          {site.trainers.length > 0 && (
            <Section title={t.sections.trainers}>
              <TrainerGrid ctx={ctx} limit={3} />
              {site.trainers.length > 3 && (
                <MoreLink href={href('/trainers')} label={t.home.seeAll} />
              )}
            </Section>
          )}
          {site.gallery.length > 0 && (
            <Section title={t.sections.gallery} tone="muted">
              <Gallery ctx={ctx} limit={6} />
              {site.gallery.length > 6 && (
                <MoreLink href={href('/gallery')} label={t.home.seeAll} />
              )}
            </Section>
          )}
          {(site.faqs.length > 0 || site.policies.length > 0) && (
            <Section title={t.sections.faq}>
              <FaqList ctx={ctx} />
            </Section>
          )}
          <ContactSection ctx={ctx} />
        </>
      );
    case 'about':
      return (
        <>
          <PageHeader ctx={ctx} title={title}>
            {site.gym.description && (
              <p className="mt-4 max-w-3xl text-lg text-slate-600">{site.gym.description}</p>
            )}
          </PageHeader>
          <AboutSection ctx={ctx} full />
          {site.gallery.length > 0 && (
            <Section title={t.sections.gallery}>
              <Gallery ctx={ctx} limit={3} />
            </Section>
          )}
        </>
      );
    case 'branches':
      return (
        <>
          <PageHeader ctx={ctx} title={title} />
          <div className={`${wrap} py-14`}>
            <BranchList ctx={ctx} />
          </div>
        </>
      );
    case 'branch':
      return branch ? <BranchDetail ctx={ctx} branch={branch} /> : null;
    case 'membership':
      return (
        <>
          <PageHeader ctx={ctx} title={title} />
          <div className={`${wrap} py-14`}>
            <PricingTable ctx={ctx} />
          </div>
        </>
      );
    case 'trainers':
      return (
        <>
          <PageHeader ctx={ctx} title={title} />
          <div className={`${wrap} py-14`}>
            <TrainerGrid ctx={ctx} />
          </div>
        </>
      );
    case 'gallery':
      return (
        <>
          <PageHeader ctx={ctx} title={title} />
          <div className={`${wrap} py-14`}>
            <Gallery ctx={ctx} />
          </div>
        </>
      );
    case 'faq':
      return (
        <>
          <PageHeader ctx={ctx} title={title} />
          <div className={`${wrap} py-14`}>
            <FaqList ctx={ctx} />
          </div>
        </>
      );
    case 'contact':
      return (
        <>
          <PageHeader ctx={ctx} title={title} />
          <ContactSection ctx={ctx} />
        </>
      );
  }
}

export const classicTemplate: SiteTemplate = { Shell, Page };
