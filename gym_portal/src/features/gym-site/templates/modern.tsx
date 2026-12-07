import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/shared/config/site';
import {
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  DumbbellIcon,
  MapPinIcon,
  MenuIcon,
} from '@/shared/ui/icons';
import {
  allEquipment,
  branchNames,
  branchPlace,
  fill,
  initials,
  lowestPlan,
  planPrice,
  planValidity,
  plansAtBranch,
  weekRows,
} from '../lib/content';
import type { SiteContext } from '../lib/site-context';
import { GalleryLightbox } from '../components/gallery-lightbox';
import { JoinInquiryForm, type FormStyles } from '../components/join-inquiry-form';
import { MobileMenu } from '../components/mobile-menu';
import { JoinGymButton } from '../join';
import { OpenStatus } from '../components/open-status';
import { BranchMap, BrandMark, hasCoordinates } from '../components/site-parts';
import type { SiteBranch } from '../types';
import {
  copyrightYear,
  pageTitle,
  type ShellProps,
  type SiteTemplate,
  type TemplatePageProps,
} from './shared';

// MODERN FITNESS — dark, bold and energetic: full-bleed photography, condensed uppercase type,
// the gym's primary colour on every call to action. Text on dark uses `gym-primary-glow`.

const wrap = 'mx-auto w-full max-w-7xl px-5 sm:px-8';
const heading = 'font-site-display font-bold uppercase italic tracking-tight';
const button =
  'inline-flex min-h-12 items-center justify-center gap-2 px-7 text-sm font-semibold uppercase tracking-[0.12em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:transition';
const primaryButton = `${button} bg-gym-primary text-gym-on-primary hover:brightness-110`;
/** The header's join button: one line, compact beside the full menu. Phones use the hero's and the menu's. */
const headerJoin =
  'bg-gym-primary text-gym-on-primary inline-flex min-h-10 shrink-0 items-center whitespace-nowrap px-5 text-sm font-semibold uppercase tracking-[0.12em] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:transition max-sm:hidden lg:px-4 lg:text-xs xl:px-5 xl:text-sm';
const ghostButton = `${button} border border-white/40 text-white hover:border-white hover:bg-white hover:text-black`;

function SectionTitle({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4 lg:mb-14">
      <div>
        {eyebrow && (
          <p className="text-gym-primary-glow text-sm font-semibold tracking-[0.2em] uppercase">
            {eyebrow}
          </p>
        )}
        <h2 className={`${heading} mt-2 text-4xl sm:text-5xl lg:text-6xl`}>{title}</h2>
      </div>
      {action}
    </div>
  );
}

const MoreLink = ({ href, label }: { href: string; label: string }) => (
  <Link
    href={href}
    className="group text-gym-primary-glow inline-flex min-h-11 items-center gap-2 text-sm font-semibold tracking-[0.14em] uppercase focus-visible:outline-2 focus-visible:outline-white"
  >
    {label}
    <ArrowRightIcon className="size-4 group-hover:translate-x-1 motion-safe:transition-transform" />
  </Link>
);

function Shell({ ctx, current, children }: ShellProps) {
  const { site, t, nav, href } = ctx;
  const brand = (
    <BrandMark
      name={site.gym.name}
      logo={site.gym.logo}
      href={href('/')}
      homeLabel={t.nav.home}
      logoClassName="size-10"
      textClassName={`${heading} text-2xl leading-none`}
    />
  );
  return (
    <div className="font-site-body flex min-h-dvh flex-col bg-[#0b0b0b] text-white">
      <a
        href="#site-main"
        className="bg-gym-primary text-gym-on-primary sr-only z-[60] px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.nav.skip}
      </a>
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0b0b0b]/85 backdrop-blur">
        <div className={`${wrap} flex h-18 items-center justify-between gap-6`}>
          {brand}
          <nav aria-label={t.nav.label} className="hidden lg:block">
            <ul className="flex items-center gap-5 xl:gap-7">
              {nav.slice(1).map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    aria-current={item.key === current ? 'page' : undefined}
                    className={`text-sm font-semibold tracking-[0.12em] uppercase hover:text-white focus-visible:outline-2 focus-visible:outline-white ${item.key === current ? 'text-gym-primary-glow' : 'text-white/70'}`}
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
              buttonClassName="grid size-11 place-items-center border border-white/20 lg:hidden focus-visible:outline-2 focus-visible:outline-white"
              panelClassName="absolute inset-x-0 top-full border-b border-white/10 bg-[#0b0b0b] px-5 pb-8 lg:hidden"
            >
              <nav aria-label={t.nav.label}>
                <ul>
                  {nav.map((item) => (
                    <li key={item.key} className="border-b border-white/10">
                      <Link
                        href={item.href}
                        aria-current={item.key === current ? 'page' : undefined}
                        className={`${heading} flex min-h-14 items-center text-2xl ${item.key === current ? 'text-gym-primary-glow' : ''}`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <JoinGymButton className={`${primaryButton} mt-6 w-full`}>{t.nav.join}</JoinGymButton>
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
  return (
    <footer className="border-gym-primary border-t-4 bg-black">
      <div className={`${wrap} grid gap-10 py-14 md:grid-cols-[2fr_1fr_1fr]`}>
        <div>
          <p className={`${heading} text-3xl`}>{site.gym.name}</p>
          {site.gym.tagline && <p className="mt-3 max-w-sm text-white/60">{site.gym.tagline}</p>}
        </div>
        <nav aria-label={t.nav.label}>
          <ul className="space-y-1">
            {nav.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-9 items-center text-sm text-white/70 hover:text-white"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-2 text-sm text-white/70">
          {site.contact.email && (
            <a href={`mailto:${site.contact.email}`} className="block break-all hover:text-white">
              {site.contact.email}
            </a>
          )}
          {site.contact.phone && (
            <a
              href={`tel:${site.contact.phone.replace(/\s/g, '')}`}
              className="block hover:text-white"
            >
              {site.contact.phone}
            </a>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div
          className={`${wrap} flex flex-col gap-2 py-5 text-xs text-white/45 sm:flex-row sm:justify-between`}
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

function PageHero({ ctx, title }: { ctx: SiteContext; title: string }) {
  const image = ctx.site.gym.heroImage;
  return (
    <section className="relative isolate overflow-hidden border-b border-white/10">
      {image && (
        <Image
          src={image.url}
          alt=""
          fill
          sizes="100vw"
          className="-z-20 object-cover opacity-30 grayscale"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b0b0b] via-[#0b0b0b]/80 to-transparent"
      />
      <div className={`${wrap} py-16 sm:py-24`}>
        <p className="text-gym-primary-glow text-sm font-semibold tracking-[0.2em] uppercase">
          {ctx.site.gym.name}
        </p>
        <h1 className={`${heading} mt-3 text-5xl sm:text-7xl`}>{title}</h1>
      </div>
    </section>
  );
}

function Hero({ ctx }: { ctx: SiteContext }) {
  const { site, t, href } = ctx;
  const cheapest = lowestPlan(site);
  const first = site.branches[0];
  return (
    <section className="relative isolate -mt-18 flex min-h-[92svh] items-end overflow-hidden pt-18">
      {site.gym.heroImage ? (
        <Image
          src={site.gym.heroImage.url}
          alt={site.gym.heroImage.alt}
          fill
          preload
          sizes="100vw"
          className="-z-20 object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="bg-gym-primary absolute inset-0 -z-20 [clip-path:polygon(55%_0,100%_0,100%_100%,35%_100%)]"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0b0b0b] via-[#0b0b0b]/60 to-[#0b0b0b]/30"
      />
      <div className={`${wrap} pb-14 sm:pb-20`}>
        <h1
          className={`${heading} max-w-5xl text-6xl leading-[0.9] text-balance sm:text-8xl lg:text-9xl`}
        >
          {site.gym.name}
        </h1>
        {site.gym.tagline && (
          <p className="mt-6 max-w-2xl text-lg text-white/80 sm:text-xl">{site.gym.tagline}</p>
        )}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <JoinGymButton className={primaryButton}>
            {t.home.join}
            <ArrowRightIcon className="size-4" />
          </JoinGymButton>
          {site.plans.length > 0 && (
            <Link href={href('/membership')} className={ghostButton}>
              {t.home.plans}
            </Link>
          )}
        </div>
        <dl className="mt-12 grid max-w-3xl grid-cols-2 gap-px border border-white/15 bg-white/15 sm:grid-cols-3">
          <div className="bg-[#0b0b0b]/80 p-4">
            <dt className="text-xs tracking-[0.16em] text-white/55 uppercase">
              {t.sections.branches}
            </dt>
            <dd className={`${heading} mt-1 text-2xl`}>
              {site.branches.length === 1
                ? t.home.branchesOne
                : fill(t.home.branchesMany, { count: site.branches.length })}
            </dd>
          </div>
          {cheapest && (
            <div className="bg-[#0b0b0b]/80 p-4">
              <dt className="text-xs tracking-[0.16em] text-white/55 uppercase">
                {t.sections.membership}
              </dt>
              <dd className={`${heading} mt-1 text-2xl`}>
                {fill(t.home.plansFrom, { price: planPrice(cheapest, site.website.locale) })}
                <span className="text-sm text-white/55 not-italic">
                  {' '}
                  / {t.plans.periods[cheapest.period]}
                </span>
              </dd>
            </div>
          )}
          {first?.openingHours && (
            <div className="col-span-2 bg-[#0b0b0b]/80 p-4 sm:col-span-1">
              <dt className="text-xs tracking-[0.16em] text-white/55 uppercase">{first.name}</dt>
              <dd className="mt-2 text-sm font-semibold">
                <OpenStatus
                  hours={first.openingHours}
                  openLabel={t.hours.openNow}
                  closedLabel={t.hours.closedNow}
                  openClassName="bg-gym-primary"
                  closedClassName="bg-white/40"
                />
              </dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}

function About({ ctx, full }: { ctx: SiteContext; full: boolean }) {
  const { site, t } = ctx;
  const text = full ? (site.gym.story ?? site.gym.description) : site.gym.description;
  const facts = [
    site.branches.length > 0 &&
      fill(site.branches.length === 1 ? t.home.branchesOne : t.home.branchesMany, {
        count: site.branches.length,
      }),
    site.trainers.length > 0 && `${site.trainers.length} ${t.sections.trainers.toLowerCase()}`,
    allEquipment(site).length > 0 &&
      `${allEquipment(site).length} ${t.branch.equipment.toLowerCase()}`,
  ].filter(Boolean) as string[];
  if (!text && facts.length === 0) return null;
  return (
    <section className={`${wrap} grid gap-10 py-20 lg:grid-cols-[1.4fr_1fr] lg:py-28`}>
      <div>
        <p className="text-gym-primary-glow text-sm font-semibold tracking-[0.2em] uppercase">
          {t.sections.about}
        </p>
        {text && <p className="mt-5 text-2xl leading-snug text-white/90 sm:text-3xl">{text}</p>}
        {full && site.gym.story && site.gym.description && (
          <p className="mt-6 text-lg text-white/65">{site.gym.description}</p>
        )}
      </div>
      {facts.length > 0 && (
        <ul className="border-gym-primary self-end border-l-4 pl-6">
          {facts.map((fact) => (
            <li key={fact} className={`${heading} py-2 text-3xl`}>
              {fact}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Facilities({ ctx }: { ctx: SiteContext }) {
  const { site, t } = ctx;
  const equipment = allEquipment(site);
  if (equipment.length === 0 && site.services.length === 0) return null;
  return (
    <section className="bg-[#141414] py-20 lg:py-28">
      <div className={wrap}>
        <SectionTitle eyebrow={t.sections.services} title={t.sections.facilities} />
        {equipment.length > 0 && (
          <ul className="grid grid-cols-2 gap-px bg-white/10 sm:grid-cols-3 lg:grid-cols-4">
            {equipment.map((name) => (
              <li
                key={name}
                className="flex min-h-32 flex-col justify-between gap-4 bg-[#141414] p-5"
              >
                <DumbbellIcon className="text-gym-primary-glow size-7" />
                <span className={`${heading} text-xl`}>{name}</span>
              </li>
            ))}
          </ul>
        )}
        {site.services.length > 0 && (
          <ul className="mt-8 flex flex-wrap gap-3">
            {site.services.map((service) => (
              <li
                key={service}
                className="border border-white/20 px-4 py-2 text-sm font-semibold tracking-[0.08em] uppercase"
              >
                {service}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Plans({ ctx, limit }: { ctx: SiteContext; limit?: number }) {
  const { site, t, href } = ctx;
  if (site.plans.length === 0)
    return limit ? null : <p className={`${wrap} py-20 text-white/60`}>{t.plans.none}</p>;
  const plans = limit ? site.plans.slice(0, limit) : site.plans;
  return (
    <section className={`${wrap} py-20 lg:py-28`}>
      {limit && (
        <SectionTitle
          title={t.sections.membership}
          action={
            site.plans.length > limit ? (
              <MoreLink href={href('/membership')} label={t.home.seeAll} />
            ) : undefined
          }
        />
      )}
      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan, index) => (
          <li
            key={plan.id}
            className={`flex flex-col border p-7 ${index === 0 ? 'border-gym-primary bg-gym-primary/10' : 'border-white/15 bg-[#141414]'}`}
          >
            <h3 className={`${heading} text-2xl`}>{plan.name}</h3>
            <p className="mt-5 flex items-baseline gap-2">
              <span className={`${heading} text-5xl not-italic`}>
                {planPrice(plan, site.website.locale)}
              </span>
              <span className="text-white/60">/ {t.plans.periods[plan.period]}</span>
            </p>
            {plan.description && <p className="mt-4 text-white/70">{plan.description}</p>}
            {plan.benefits.length > 0 && (
              <ul className="mt-5 space-y-2">
                {plan.benefits.map((benefit) => (
                  <li key={benefit} className="flex gap-3 text-sm text-white/85">
                    <CheckIcon className="text-gym-primary-glow mt-0.5 size-4 shrink-0" />
                    {benefit}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-auto pt-6 text-xs tracking-[0.12em] text-white/55 uppercase">
              {planValidity(plan, site, t)}
            </p>
            <JoinGymButton
              planId={plan.id}
              className={`${index === 0 ? primaryButton : ghostButton} mt-4 w-full`}
            >
              {t.plans.ask}
            </JoinGymButton>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BranchCard({ ctx, branch }: { ctx: SiteContext; branch: SiteBranch }) {
  const { t, href } = ctx;
  return (
    <li className="group hover:border-gym-primary relative flex flex-col border border-white/15 bg-[#141414] p-6 motion-safe:transition-colors">
      <h3 className={`${heading} text-3xl`}>
        <Link
          href={href(`/branches/${branch.id}`)}
          className="after:absolute after:inset-0 focus-visible:outline-none"
        >
          {branch.name}
        </Link>
      </h3>
      <p className="mt-3 flex gap-2 text-white/70">
        <MapPinIcon className="text-gym-primary-glow mt-0.5 size-4 shrink-0" />
        {branchPlace(branch)}
      </p>
      <div className="mt-2 text-sm text-white/80">
        <OpenStatus
          hours={branch.openingHours}
          openLabel={t.hours.openNow}
          closedLabel={t.hours.closedNow}
          openClassName="bg-gym-primary"
          closedClassName="bg-white/40"
        />
      </div>
      <span className="text-gym-primary-glow mt-6 inline-flex items-center gap-2 text-sm font-semibold tracking-[0.12em] uppercase">
        {t.branch.view}
        <ArrowRightIcon className="size-4 group-hover:translate-x-1 motion-safe:transition-transform" />
      </span>
    </li>
  );
}

function Branches({ ctx, preview }: { ctx: SiteContext; preview?: boolean }) {
  const { site, t, href } = ctx;
  if (site.branches.length === 0) return null;
  return (
    <section className={`${wrap} py-20 lg:py-28`}>
      {preview && (
        <SectionTitle
          eyebrow={t.home.locations}
          title={t.sections.branches}
          action={<MoreLink href={href('/branches')} label={t.home.seeAll} />}
        />
      )}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {site.branches.map((branch) => (
          <BranchCard key={branch.id} ctx={ctx} branch={branch} />
        ))}
      </ul>
    </section>
  );
}

function HoursTable({ ctx, branch }: { ctx: SiteContext; branch: SiteBranch }) {
  const { t } = ctx;
  if (!branch.openingHours) return <p className="text-white/60">{t.hours.notPublished}</p>;
  return (
    <table className="w-full text-left">
      <caption className="sr-only">{`${t.sections.hours}: ${branch.name}`}</caption>
      <tbody>
        {weekRows(branch.openingHours, t).map((row) => (
          <tr key={row.day} className="border-b border-white/10">
            <th scope="row" className="py-3 pr-4 font-semibold tracking-[0.08em] uppercase">
              {row.name}
            </th>
            <td
              className={`py-3 text-right tabular-nums ${row.closed ? 'text-white/45' : 'text-white/85'}`}
            >
              {row.label}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Trainers({ ctx, limit }: { ctx: SiteContext; limit?: number }) {
  const { site, t, href } = ctx;
  if (site.trainers.length === 0)
    return limit ? null : <p className={`${wrap} py-20 text-white/60`}>{t.trainers.none}</p>;
  return (
    <section className={`${limit ? 'bg-[#141414]' : ''} py-20 lg:py-28`}>
      <div className={wrap}>
        {limit && (
          <SectionTitle
            title={t.sections.trainers}
            action={
              site.trainers.length > limit ? (
                <MoreLink href={href('/trainers')} label={t.home.seeAll} />
              ) : undefined
            }
          />
        )}
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(limit ? site.trainers.slice(0, limit) : site.trainers).map((trainer) => (
            <li key={trainer.id} className="border border-white/15 bg-[#0b0b0b]">
              <div className="bg-gym-primary/15 relative aspect-[4/5] overflow-hidden">
                {trainer.photo ? (
                  <Image
                    src={trainer.photo.url}
                    alt={trainer.photo.alt}
                    fill
                    sizes="(min-width: 1024px) 300px, 50vw"
                    className="object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`${heading} text-gym-primary-glow absolute inset-0 grid place-items-center text-7xl`}
                  >
                    {initials(trainer.name)}
                  </span>
                )}
              </div>
              <div className="p-5">
                <h3 className={`${heading} text-2xl`}>{trainer.name}</h3>
                {trainer.specialties.length > 0 && (
                  <p className="text-gym-primary-glow mt-1 text-sm font-semibold">
                    {trainer.specialties.join(' · ')}
                  </p>
                )}
                {trainer.bio && <p className="mt-3 text-sm text-white/65">{trainer.bio}</p>}
                {trainer.branchIds.length > 0 && site.branches.length > 1 && (
                  <p className="mt-3 text-xs tracking-[0.1em] text-white/45 uppercase">
                    {fill(t.trainers.trainsAt, {
                      branches: branchNames(site, trainer.branchIds).join(', '),
                    })}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Gallery({ ctx, limit }: { ctx: SiteContext; limit?: number }) {
  const { site, t, href } = ctx;
  if (site.gallery.length === 0)
    return limit ? null : <p className={`${wrap} py-20 text-white/60`}>{t.gallery.none}</p>;
  const images = limit ? site.gallery.slice(0, limit) : site.gallery;
  return (
    <section className={`${wrap} py-20 lg:py-28`}>
      {limit && (
        <SectionTitle
          title={t.sections.gallery}
          action={
            site.gallery.length > limit ? (
              <MoreLink href={href('/gallery')} label={t.home.seeAll} />
            ) : undefined
          }
        />
      )}
      <GalleryLightbox
        images={images}
        t={t.gallery}
        sizes="(min-width: 1024px) 33vw, 50vw"
        gridClassName="grid grid-flow-dense auto-rows-[10rem] grid-cols-2 gap-2 sm:auto-rows-[14rem] lg:grid-cols-4"
        itemClassNames={['col-span-2 row-span-2', '', '', '', '']}
      />
    </section>
  );
}

const formStyles: FormStyles = {
  form: 'relative space-y-5',
  label: 'mb-2 block text-sm font-semibold tracking-[0.1em] uppercase',
  optional: 'font-normal normal-case tracking-normal text-white/50',
  input:
    'h-12 w-full border border-white/20 bg-black px-4 text-white placeholder:text-white/35 focus-visible:border-gym-primary-glow focus-visible:outline-none aria-[invalid=true]:border-red-400',
  error: 'mt-2 text-sm text-red-300',
  button: `${primaryButton} w-full disabled:cursor-wait disabled:opacity-60`,
  note: 'text-xs text-white/45',
  alert: 'border-l-4 border-red-400 bg-red-400/10 px-4 py-3 text-sm',
  success: 'border-l-4 border-gym-primary bg-[#141414] p-6 space-y-3 text-white/80',
  successTitle: `${heading} text-3xl text-white`,
  secondaryButton: `${ghostButton} mt-2`,
};

function Contact({ ctx, branchId }: { ctx: SiteContext; branchId?: string }) {
  const { site, t } = ctx;
  return (
    <section className={`${wrap} grid gap-12 py-20 lg:grid-cols-[1fr_1.2fr] lg:py-28`}>
      <div>
        <h2 className={`${heading} text-4xl sm:text-5xl`}>{t.sections.join}</h2>
        <p className="mt-4 max-w-md text-white/70">{t.contact.intro}</p>
        <dl className="mt-8 space-y-4">
          {site.contact.email && (
            <div>
              <dt className="text-xs tracking-[0.16em] text-white/50 uppercase">
                {t.contact.email}
              </dt>
              <dd>
                <a
                  href={`mailto:${site.contact.email}`}
                  className="text-gym-primary-glow break-all hover:underline"
                >
                  {site.contact.email}
                </a>
              </dd>
            </div>
          )}
          {site.contact.phone && (
            <div>
              <dt className="text-xs tracking-[0.16em] text-white/50 uppercase">
                {t.contact.phone}
              </dt>
              <dd>
                <a
                  href={`tel:${site.contact.phone.replace(/\s/g, '')}`}
                  className="text-gym-primary-glow hover:underline"
                >
                  {site.contact.phone}
                </a>
              </dd>
            </div>
          )}
          {site.branches.map((branch) => (
            <div key={branch.id}>
              <dt className="text-xs tracking-[0.16em] text-white/50 uppercase">{branch.name}</dt>
              <dd className="text-white/80">{branchPlace(branch)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <JoinInquiryForm
        subdomain={site.gym.subdomain}
        gymName={site.gym.name}
        branches={site.branches.map(({ id, name }) => ({ id, name }))}
        defaultBranchId={branchId}
        t={t.form}
        styles={formStyles}
      />
    </section>
  );
}

function JoinBand({ ctx }: { ctx: SiteContext }) {
  const { t } = ctx;
  return (
    <section className="bg-gym-primary text-gym-on-primary">
      <div
        className={`${wrap} flex flex-col items-start gap-6 py-14 sm:flex-row sm:items-center sm:justify-between`}
      >
        <h2 className={`${heading} text-4xl sm:text-5xl`}>{t.home.firstVisit}</h2>
        <JoinGymButton
          className={`${button} bg-[#0b0b0b] text-white hover:bg-black focus-visible:outline-[#0b0b0b]`}
        >
          {t.home.join}
          <ArrowRightIcon className="size-4" />
        </JoinGymButton>
      </div>
    </section>
  );
}

function Faq({ ctx }: { ctx: SiteContext }) {
  const { site, t } = ctx;
  if (site.faqs.length === 0 && site.policies.length === 0)
    return <p className={`${wrap} py-20 text-white/60`}>{t.faq.none}</p>;
  const item = (key: string, title: string, body: string) => (
    <details key={key} className="group border-b border-white/15">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold focus-visible:outline-2 focus-visible:outline-white [&::-webkit-details-marker]:hidden">
        {title}
        <span
          aria-hidden="true"
          className="text-gym-primary-glow text-2xl group-open:rotate-45 motion-safe:transition-transform"
        >
          +
        </span>
      </summary>
      <p className="pb-6 text-white/70">{body}</p>
    </details>
  );
  return (
    <div className={`${wrap} max-w-4xl space-y-16 py-20`}>
      {site.faqs.length > 0 && <div>{site.faqs.map((f) => item(f.id, f.question, f.answer))}</div>}
      {site.policies.length > 0 && (
        <div>
          <h2 className={`${heading} mb-6 text-4xl`}>{t.sections.policies}</h2>
          {site.policies.map((p) => item(p.id, p.title, p.body))}
        </div>
      )}
    </div>
  );
}

function BranchDetail({ ctx, branch }: { ctx: SiteContext; branch: SiteBranch }) {
  const { site, t, href } = ctx;
  const plans = plansAtBranch(site, branch.id);
  return (
    <>
      <PageHero ctx={ctx} title={branch.name} />
      <div className={`${wrap} grid gap-14 py-16 lg:grid-cols-[1.3fr_1fr] lg:py-24`}>
        <div className="space-y-12">
          <Link
            href={href('/branches')}
            className="inline-flex min-h-11 items-center gap-2 text-sm text-white/65 hover:text-white"
          >
            <ArrowRightIcon className="size-4 rotate-180" />
            {t.branch.back}
          </Link>
          <p className="flex gap-2 text-lg text-white/80">
            <MapPinIcon className="text-gym-primary-glow mt-1 size-5 shrink-0" />
            {branchPlace(branch)}
          </p>
          <div>
            <h2 className={`${heading} mb-5 text-3xl`}>{t.branch.equipment}</h2>
            {branch.equipment.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {branch.equipment.map((name) => (
                  <li key={name} className="border border-white/20 px-3 py-2 text-sm">
                    {name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-white/55">{t.branch.noEquipment}</p>
            )}
          </div>
          <div>
            <h2 className={`${heading} mb-5 text-3xl`}>{t.branch.services}</h2>
            {branch.services.length > 0 ? (
              <p className="text-white/80">{branch.services.join(' · ')}</p>
            ) : (
              <p className="text-white/55">{t.branch.noServices}</p>
            )}
          </div>
          {plans.length > 0 && (
            <div>
              <h2 className={`${heading} mb-5 text-3xl`}>{t.branch.plans}</h2>
              <ul className="divide-y divide-white/10 border-y border-white/10">
                {plans.map((plan) => (
                  <li key={plan.id} className="flex flex-wrap justify-between gap-2 py-4">
                    <span className="font-semibold">{plan.name}</span>
                    <span>
                      {planPrice(plan, site.website.locale)} / {t.plans.periods[plan.period]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="space-y-10">
          <div>
            <h2 className={`${heading} mb-4 text-3xl`}>{t.sections.hours}</h2>
            <HoursTable ctx={ctx} branch={branch} />
          </div>
          {hasCoordinates(branch) ? (
            <BranchMap
              branch={branch}
              title={fill(t.branch.map, { branch: branch.name })}
              directions={t.branch.directions}
              className="border border-white/15"
              linkClassName="text-gym-primary-glow flex min-h-12 items-center justify-center gap-2 border-t border-white/15 text-sm font-semibold tracking-[0.12em] uppercase"
            />
          ) : (
            <p className="text-white/55">{t.branch.noMap}</p>
          )}
        </div>
      </div>
      <Contact ctx={ctx} branchId={branch.id} />
    </>
  );
}

function Page({ ctx, page, branchId }: TemplatePageProps) {
  const { site, t } = ctx;
  const branch = site.branches.find((b) => b.id === branchId);
  switch (page) {
    case 'home':
      return (
        <>
          <Hero ctx={ctx} />
          <About ctx={ctx} full={false} />
          <Facilities ctx={ctx} />
          <Plans ctx={ctx} limit={3} />
          <Branches ctx={ctx} preview />
          <Trainers ctx={ctx} limit={4} />
          <Gallery ctx={ctx} limit={5} />
          {site.branches[0]?.openingHours && (
            <section className={`${wrap} grid gap-10 pb-20 lg:grid-cols-[1fr_1.3fr]`}>
              <SectionTitle eyebrow={site.branches[0].name} title={t.sections.hours} />
              <HoursTable ctx={ctx} branch={site.branches[0]} />
            </section>
          )}
          <JoinBand ctx={ctx} />
        </>
      );
    case 'about':
      return (
        <>
          <PageHero ctx={ctx} title={pageTitle(ctx, page)} />
          <About ctx={ctx} full />
          <Facilities ctx={ctx} />
          <Gallery ctx={ctx} limit={5} />
          <JoinBand ctx={ctx} />
        </>
      );
    case 'branches':
      return (
        <>
          <PageHero ctx={ctx} title={pageTitle(ctx, page)} />
          <Branches ctx={ctx} />
        </>
      );
    case 'branch':
      return branch ? <BranchDetail ctx={ctx} branch={branch} /> : null;
    case 'membership':
      return (
        <>
          <PageHero ctx={ctx} title={pageTitle(ctx, page)} />
          <Plans ctx={ctx} />
          <JoinBand ctx={ctx} />
        </>
      );
    case 'trainers':
      return (
        <>
          <PageHero ctx={ctx} title={pageTitle(ctx, page)} />
          <Trainers ctx={ctx} />
        </>
      );
    case 'gallery':
      return (
        <>
          <PageHero ctx={ctx} title={pageTitle(ctx, page)} />
          <Gallery ctx={ctx} />
        </>
      );
    case 'faq':
      return (
        <>
          <PageHero ctx={ctx} title={pageTitle(ctx, page)} />
          <Faq ctx={ctx} />
        </>
      );
    case 'contact':
      return (
        <>
          <PageHero ctx={ctx} title={pageTitle(ctx, page)} />
          <Contact ctx={ctx} />
        </>
      );
  }
}

export const modernTemplate: SiteTemplate = { Shell, Page };
