import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/shared/config/site';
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

// MINIMAL / BOUTIQUE — calm and editorial: warm paper background, large serif type, numbered
// sections, generous whitespace and very few boxes. The brand colour is used sparingly: links,
// small labels and one quiet band. Text on the paper background uses `gym-primary-ink`.

const wrap = 'mx-auto w-full max-w-6xl px-6 sm:px-10';
const serif = 'font-site-display font-normal text-stone-900';
const label = 'text-xs font-medium tracking-[0.24em] uppercase';
const textLink =
  'text-gym-primary-ink inline-flex min-h-11 items-center border-b border-current pb-0.5 text-sm tracking-[0.14em] uppercase hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current';

/** The header's join link: one line, compact beside the full menu. Phones use the hero's and the menu's. */
const headerJoin =
  'text-gym-primary-ink inline-flex min-h-11 shrink-0 items-center whitespace-nowrap border-b border-current pb-0.5 text-sm tracking-[0.14em] uppercase hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current max-sm:hidden';

function Numbered({
  n,
  title,
  children,
  id,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`${wrap} grid gap-8 border-t border-stone-300 py-16 md:grid-cols-[12rem_1fr] md:py-24`}
    >
      <p className={`${label} text-gym-primary-ink`}>
        {String(n).padStart(2, '0')} — {title}
      </p>
      <div>{children}</div>
    </section>
  );
}

function Shell({ ctx, current, children }: ShellProps) {
  const { site, t, nav, href } = ctx;
  return (
    <div className="font-site-body flex min-h-dvh flex-col bg-[#f6f2ec] text-stone-700">
      <a
        href="#site-main"
        className="sr-only z-[60] bg-stone-900 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.nav.skip}
      </a>
      <header className="relative z-50">
        <div className={`${wrap} flex h-24 items-center justify-between`}>
          <BrandMark
            name={site.gym.name}
            logo={site.gym.logo}
            href={href('/')}
            homeLabel={t.nav.home}
            logoClassName="size-9"
            textClassName={`${serif} text-3xl italic`}
          />
          <div className="flex items-center gap-6">
            <JoinGymButton className={headerJoin}>{t.nav.join}</JoinGymButton>
            <MobileMenu
              label={t.nav.menu}
              closeLabel={t.nav.closeMenu}
              openIcon={<span className={`${label} text-stone-900`}>{t.nav.menu}</span>}
              closeIcon={
                <span className={`${label} whitespace-nowrap text-stone-900`}>
                  {t.nav.closeMenu}
                </span>
              }
              buttonClassName="relative z-10 inline-flex min-h-11 items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-stone-900 [&>.sr-only]:hidden"
              panelClassName="fixed inset-0 overflow-y-auto bg-[#f6f2ec] pt-28 pb-12"
            >
              <nav aria-label={t.nav.label} className={wrap}>
                <ol className="space-y-1">
                  {nav.map((item, index) => (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        aria-current={item.key === current ? 'page' : undefined}
                        className={`group flex items-baseline gap-5 py-1 ${item.key === current ? 'text-gym-primary-ink' : 'text-stone-900'}`}
                      >
                        <span className={`${label} w-8 text-stone-500`}>
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="font-site-display text-4xl font-normal group-hover:italic sm:text-6xl">
                          {item.label}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
                <JoinGymButton className={`${textLink} mt-10`}>{t.nav.join}</JoinGymButton>
              </nav>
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
    <footer className={`${wrap} mt-16 border-t border-stone-300 py-12`}>
      <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className={`${serif} text-4xl italic`}>{site.gym.name}</p>
          {site.contact.email && (
            <a
              href={`mailto:${site.contact.email}`}
              className="text-gym-primary-ink mt-3 inline-block break-all hover:underline"
            >
              {site.contact.email}
            </a>
          )}
        </div>
        <nav aria-label={t.nav.label}>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {nav.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className={`${label} inline-flex min-h-9 items-center text-stone-600 hover:text-stone-900`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="mt-10 flex flex-col gap-1 text-xs text-stone-500 sm:flex-row sm:justify-between">
        <span>{fill(t.footer.rights, { year, gym: site.gym.name })}</span>
        <span>
          <a
            href={ctx.signInHref}
            className="hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-stone-900"
          >
            {t.footer.signIn}
          </a>{' '}
          · {fill(t.footer.poweredBy, { platform: siteConfig.name })}
        </span>
      </p>
    </footer>
  );
}

function PageIntro({ title, lead }: { title: string; lead?: string | null }) {
  return (
    <div className={`${wrap} pt-10 pb-16 md:pt-16 md:pb-24`}>
      <h1 className={`${serif} text-6xl leading-none sm:text-8xl`}>{title}</h1>
      {lead && (
        <p
          className={`${serif} mt-8 max-w-3xl text-2xl leading-snug text-stone-700 italic sm:text-3xl`}
        >
          {lead}
        </p>
      )}
    </div>
  );
}

function Hero({ ctx }: { ctx: SiteContext }) {
  const { site, t, href } = ctx;
  return (
    <section className="pb-16 md:pb-24">
      {site.gym.heroImage && (
        <div className="relative mx-auto aspect-[4/5] w-full max-w-[96rem] overflow-hidden sm:aspect-[16/9] sm:px-6 lg:px-10">
          <div className="relative size-full overflow-hidden">
            <Image
              src={site.gym.heroImage.url}
              alt={site.gym.heroImage.alt}
              fill
              preload
              sizes="100vw"
              className="object-cover"
            />
          </div>
        </div>
      )}
      <div className={`${wrap} mt-10 grid gap-8 md:mt-16 md:grid-cols-[1.4fr_1fr] md:items-end`}>
        <h1 className={`${serif} text-6xl leading-[0.95] sm:text-8xl lg:text-9xl`}>
          {site.gym.name}
        </h1>
        <div className="space-y-6 md:pb-4">
          {site.gym.tagline && <p className={`${serif} text-2xl italic`}>{site.gym.tagline}</p>}
          <div className="flex flex-wrap gap-x-8 gap-y-2">
            <JoinGymButton className={textLink}>{t.home.join}</JoinGymButton>
            <Link href={href('/contact')} className={textLink}>
              {t.home.firstVisit}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Philosophy({ ctx, n }: { ctx: SiteContext; n: number }) {
  const { site, t } = ctx;
  const text = site.gym.story ?? site.gym.description;
  if (!text) return null;
  return (
    <Numbered n={n} title={site.gym.story ? t.sections.story : t.sections.about}>
      <p className={`${serif} text-3xl leading-snug sm:text-4xl`}>{text}</p>
      {site.gym.story && site.gym.description && (
        <p className="mt-8 max-w-2xl text-lg leading-relaxed">{site.gym.description}</p>
      )}
    </Numbered>
  );
}

function Offer({ ctx, n }: { ctx: SiteContext; n: number }) {
  const { site, t } = ctx;
  const equipment = allEquipment(site);
  if (site.services.length === 0 && equipment.length === 0) return null;
  const list = (title: string, items: string[]) => (
    <div>
      <h3 className={`${label} mb-4 text-stone-500`}>{title}</h3>
      <ul className="divide-y divide-stone-300 border-y border-stone-300">
        {items.map((item) => (
          <li key={item} className={`${serif} py-3 text-2xl`}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <Numbered n={n} title={t.sections.services}>
      <div className="grid gap-12 md:grid-cols-2">
        {site.services.length > 0 && list(t.sections.services, site.services)}
        {equipment.length > 0 && list(t.sections.facilities, equipment)}
      </div>
    </Numbered>
  );
}

function PlanList({ ctx }: { ctx: SiteContext }) {
  const { site, t } = ctx;
  if (site.plans.length === 0) return <p className="text-lg">{t.plans.none}</p>;
  return (
    <ul className="space-y-10">
      {site.plans.map((plan) => (
        <li key={plan.id}>
          {/* Phones: the price goes under the name; wider screens: a dotted leader between. */}
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
            <h3 className={`${serif} min-w-0 text-3xl`}>{plan.name}</h3>
            <span
              aria-hidden="true"
              className="hidden min-w-8 flex-1 border-b border-dotted border-stone-400 sm:block"
            />
            <p className={`${serif} text-3xl whitespace-nowrap`}>
              {planPrice(plan, site.website.locale)}
              <span className="font-site-body text-sm text-stone-500">
                {' '}
                / {t.plans.periods[plan.period]}
              </span>
            </p>
          </div>
          <p className={`${label} mt-2 text-stone-500`}>{planValidity(plan, site, t)}</p>
          {plan.description && <p className="mt-3 max-w-2xl">{plan.description}</p>}
          {plan.benefits.length > 0 && (
            <p className="mt-2 max-w-2xl text-stone-600 italic">{plan.benefits.join(' · ')}</p>
          )}
          <JoinGymButton planId={plan.id} className={`${textLink} mt-4`}>
            {t.plans.ask}
          </JoinGymButton>
        </li>
      ))}
    </ul>
  );
}

function TrainerList({ ctx, limit }: { ctx: SiteContext; limit?: number }) {
  const { site, t } = ctx;
  if (site.trainers.length === 0) return <p className="text-lg">{t.trainers.none}</p>;
  return (
    <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
      {(limit ? site.trainers.slice(0, limit) : site.trainers).map((trainer) => (
        <li key={trainer.id}>
          <div className="bg-gym-secondary relative aspect-[3/4] overflow-hidden">
            {trainer.photo ? (
              <Image
                src={trainer.photo.url}
                alt={trainer.photo.alt}
                fill
                sizes="(min-width: 1024px) 340px, 50vw"
                className="object-cover grayscale"
              />
            ) : (
              <span
                aria-hidden="true"
                className={`${serif} text-gym-on-secondary absolute inset-0 grid place-items-center text-8xl italic`}
              >
                {initials(trainer.name)}
              </span>
            )}
          </div>
          <h3 className={`${serif} mt-5 text-3xl`}>{trainer.name}</h3>
          {trainer.specialties.length > 0 && (
            <p className={`${label} text-gym-primary-ink mt-2`}>
              {trainer.specialties.join(' · ')}
            </p>
          )}
          {trainer.bio && <p className="mt-3 leading-relaxed">{trainer.bio}</p>}
          {site.branches.length > 1 && trainer.branchIds.length > 0 && (
            <p className="mt-2 text-sm text-stone-500">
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

function Hours({ ctx, branch }: { ctx: SiteContext; branch: SiteBranch }) {
  const { t } = ctx;
  if (!branch.openingHours) return <p className="text-stone-500">{t.hours.notPublished}</p>;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2">
      {weekRows(branch.openingHours, t).map((row) => (
        <div key={row.day} className="contents">
          <dt className="text-stone-500">{row.name}</dt>
          <dd className={`tabular-nums ${row.closed ? 'text-stone-400 italic' : 'text-stone-800'}`}>
            {row.label}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function BranchBlocks({ ctx }: { ctx: SiteContext }) {
  const { site, t, href } = ctx;
  return (
    <ul className="grid gap-14 md:grid-cols-2">
      {site.branches.map((branch) => (
        <li key={branch.id}>
          <h3 className={`${serif} text-4xl`}>{branch.name}</h3>
          <p className="mt-2 text-lg">{branchPlace(branch)}</p>
          <p className="mt-1 text-sm text-stone-600">
            <OpenStatus
              hours={branch.openingHours}
              openLabel={t.hours.openNow}
              closedLabel={t.hours.closedNow}
              openClassName="bg-gym-primary"
              closedClassName="bg-stone-400"
            />
          </p>
          <div className="mt-6">
            <Hours ctx={ctx} branch={branch} />
          </div>
          <Link href={href(`/branches/${branch.id}`)} className={`${textLink} mt-6`}>
            {t.branch.view}
            <span className="sr-only">: {branch.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Editorial({ ctx, limit }: { ctx: SiteContext; limit?: number }) {
  const { site, t } = ctx;
  if (site.gallery.length === 0) return <p className="text-lg">{t.gallery.none}</p>;
  return (
    <GalleryLightbox
      images={limit ? site.gallery.slice(0, limit) : site.gallery}
      t={t.gallery}
      sizes="(min-width: 768px) 50vw, 100vw"
      gridClassName="grid gap-4 md:grid-cols-5"
      itemClassNames={[
        'relative aspect-[4/5] md:col-span-3',
        'relative aspect-[4/5] md:col-span-2 md:mt-24',
        'relative aspect-[3/2] md:col-span-5',
      ]}
    />
  );
}

const formStyles: FormStyles = {
  form: 'relative max-w-2xl space-y-8',
  label: `${label} mb-2 block text-stone-600`,
  optional: 'normal-case tracking-normal text-stone-400',
  input:
    'h-12 w-full border-0 border-b border-stone-400 bg-transparent px-0 text-lg text-stone-900 placeholder:text-stone-400 focus-visible:border-gym-primary-ink focus-visible:outline-none aria-[invalid=true]:border-red-700',
  error: 'mt-2 text-sm text-red-800',
  button:
    'inline-flex min-h-12 items-center bg-stone-900 px-8 text-sm tracking-[0.2em] text-white uppercase hover:bg-gym-primary hover:text-gym-on-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-stone-900 disabled:cursor-wait disabled:opacity-60',
  note: 'text-sm text-stone-500',
  alert: 'border-l-2 border-red-700 pl-4 text-red-800',
  success: 'max-w-2xl space-y-4',
  successTitle: `${serif} text-5xl italic`,
  secondaryButton: textLink,
};

function Join({ ctx, n, branchId }: { ctx: SiteContext; n: number; branchId?: string }) {
  const { site, t } = ctx;
  return (
    <Numbered n={n} title={t.sections.join} id="join">
      <p className={`${serif} mb-12 text-3xl leading-snug`}>{t.contact.intro}</p>
      <JoinInquiryForm
        subdomain={site.gym.subdomain}
        gymName={site.gym.name}
        branches={site.branches.map(({ id, name }) => ({ id, name }))}
        defaultBranchId={branchId}
        t={t.form}
        styles={formStyles}
      />
    </Numbered>
  );
}

function Questions({ ctx }: { ctx: SiteContext }) {
  const { site, t } = ctx;
  if (site.faqs.length === 0 && site.policies.length === 0)
    return <p className="text-lg">{t.faq.none}</p>;
  const item = (key: string, title: string, body: string) => (
    <details key={key} className="group border-b border-stone-300">
      <summary
        className={`${serif} flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-2xl focus-visible:outline-2 focus-visible:outline-stone-900 [&::-webkit-details-marker]:hidden`}
      >
        {title}
        <span
          aria-hidden="true"
          className="font-site-body text-xl text-stone-500 group-open:rotate-45 motion-safe:transition-transform"
        >
          +
        </span>
      </summary>
      <p className="max-w-2xl pb-6 text-lg leading-relaxed">{body}</p>
    </details>
  );
  return (
    <div className="space-y-14">
      {site.faqs.length > 0 && (
        <div className="border-t border-stone-300">
          {site.faqs.map((f) => item(f.id, f.question, f.answer))}
        </div>
      )}
      {site.policies.length > 0 && (
        <div>
          <h2 className={`${label} mb-4 text-stone-500`}>{t.sections.policies}</h2>
          <div className="border-t border-stone-300">
            {site.policies.map((p) => item(p.id, p.title, p.body))}
          </div>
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
      <PageIntro title={branch.name} lead={branchPlace(branch)} />
      <Numbered n={1} title={t.sections.hours}>
        <div className="grid gap-12 md:grid-cols-2">
          <Hours ctx={ctx} branch={branch} />
          {hasCoordinates(branch) ? (
            <BranchMap
              branch={branch}
              title={fill(t.branch.map, { branch: branch.name })}
              directions={t.branch.directions}
              className="grayscale-[60%]"
              linkClassName={`${textLink} mt-4`}
            />
          ) : (
            <p className="text-stone-500">{t.branch.noMap}</p>
          )}
        </div>
      </Numbered>
      <Numbered n={2} title={t.branch.equipment}>
        {branch.equipment.length > 0 ? (
          <p className={`${serif} text-3xl leading-snug`}>{branch.equipment.join(', ')}</p>
        ) : (
          <p>{t.branch.noEquipment}</p>
        )}
        {branch.services.length > 0 && (
          <p className="mt-6 text-lg">{branch.services.join(' · ')}</p>
        )}
      </Numbered>
      {plans.length > 0 && (
        <Numbered n={3} title={t.branch.plans}>
          <ul className="space-y-3">
            {plans.map((plan) => (
              <li key={plan.id} className="flex items-baseline gap-4">
                <span className={`${serif} text-2xl`}>{plan.name}</span>
                <span
                  aria-hidden="true"
                  className="flex-1 border-b border-dotted border-stone-400"
                />
                <span className={`${serif} text-2xl`}>
                  {planPrice(plan, site.website.locale)} / {t.plans.periods[plan.period]}
                </span>
              </li>
            ))}
          </ul>
        </Numbered>
      )}
      <div className={wrap}>
        <Link href={href('/branches')} className={textLink}>
          {t.branch.back}
        </Link>
      </div>
      <Join ctx={ctx} n={plans.length > 0 ? 4 : 3} branchId={branch.id} />
    </>
  );
}

function Page({ ctx, page, branchId }: TemplatePageProps) {
  const { site, t, href } = ctx;
  const branch = site.branches.find((b) => b.id === branchId);
  const title = pageTitle(ctx, page);
  switch (page) {
    case 'home': {
      // Number only the sections that are actually shown.
      let n = 0;
      const next = () => ++n;
      const hasText = Boolean(site.gym.story ?? site.gym.description);
      const hasOffer = site.services.length > 0 || allEquipment(site).length > 0;
      return (
        <>
          <Hero ctx={ctx} />
          {hasText && <Philosophy ctx={ctx} n={next()} />}
          {hasOffer && <Offer ctx={ctx} n={next()} />}
          {site.plans.length > 0 && (
            <Numbered n={next()} title={t.sections.membership}>
              <PlanList ctx={ctx} />
            </Numbered>
          )}
          {site.trainers.length > 0 && (
            <Numbered n={next()} title={t.sections.trainers}>
              <TrainerList ctx={ctx} limit={3} />
            </Numbered>
          )}
          {site.gallery.length > 0 && (
            <Numbered n={next()} title={t.sections.gallery}>
              <Editorial ctx={ctx} limit={3} />
              {site.gallery.length > 3 && (
                <Link href={href('/gallery')} className={`${textLink} mt-10`}>
                  {t.home.seeAll}
                </Link>
              )}
            </Numbered>
          )}
          {site.branches.length > 0 && (
            <Numbered n={next()} title={t.sections.branches}>
              <BranchBlocks ctx={ctx} />
            </Numbered>
          )}
          <Join ctx={ctx} n={next()} />
        </>
      );
    }
    case 'about':
      return (
        <>
          <PageIntro title={title} lead={site.gym.tagline} />
          <Philosophy ctx={ctx} n={1} />
          <Offer ctx={ctx} n={2} />
        </>
      );
    case 'branches':
      return (
        <>
          <PageIntro title={title} />
          <div className={`${wrap} pb-16`}>
            <BranchBlocks ctx={ctx} />
          </div>
        </>
      );
    case 'branch':
      return branch ? <BranchDetail ctx={ctx} branch={branch} /> : null;
    case 'membership':
      return (
        <>
          <PageIntro title={title} />
          <div className={`${wrap} pb-16`}>
            <PlanList ctx={ctx} />
          </div>
        </>
      );
    case 'trainers':
      return (
        <>
          <PageIntro title={title} />
          <div className={`${wrap} pb-16`}>
            <TrainerList ctx={ctx} />
          </div>
        </>
      );
    case 'gallery':
      return (
        <>
          <PageIntro title={title} />
          <div className={`${wrap} pb-16`}>
            <Editorial ctx={ctx} />
          </div>
        </>
      );
    case 'faq':
      return (
        <>
          <PageIntro title={title} />
          <div className={`${wrap} pb-16`}>
            <Questions ctx={ctx} />
          </div>
        </>
      );
    case 'contact':
      return (
        <>
          <PageIntro title={title} lead={site.contact.email} />
          <Join ctx={ctx} n={1} />
        </>
      );
  }
}

export const boutiqueTemplate: SiteTemplate = { Shell, Page };
