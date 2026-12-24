import Image from 'next/image';
import photo from '../assets/registration.jpg';
import type { RegisterDictionary } from './register-gym-form';

/**
 * Left half of the registration modal on wide screens: a gym photo with a short summary
 * and the onboarding steps that follow registration, so the visitor knows what to expect.
 * Hidden on smaller screens, where the form takes the full width.
 */
export function RegistrationAside({ t }: { t: RegisterDictionary }) {
  return (
    <aside className="relative isolate hidden h-full min-h-0 overflow-hidden lg:block">
      <Image
        src={photo}
        alt=""
        fill
        sizes="(min-width: 1024px) 40vw, 1px"
        className="-z-20 object-cover object-[40%_50%] grayscale"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/75 to-black/30"
      />
      <div className="flex h-full flex-col justify-end p-8 xl:p-10">
        <p className="text-brand-400 text-xs font-bold tracking-[0.14em] uppercase">
          {t.hero.eyebrow}
        </p>
        {/* Visual title only: the modal has its own heading for this. */}
        <p
          aria-hidden="true"
          className="font-heading mt-2 text-4xl leading-[1.05] font-semibold tracking-[0.01em] text-white uppercase xl:text-5xl"
        >
          {t.hero.title}
        </p>
        <p className="mt-4 text-[15px] leading-relaxed text-white/70">{t.hero.description}</p>
        <div className="mt-8 border-t border-white/15 pt-6">
          <p className="text-xs font-bold tracking-[0.14em] text-white/50 uppercase">
            {t.review.next.title}
          </p>
          <ol className="mt-3 space-y-3 text-sm text-white/75">
            {[t.review.next.approval, t.review.next.payment, t.review.next.setup].map(
              (step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="font-heading text-brand-400 shrink-0">{index + 1}.</span>
                  {step}
                </li>
              )
            )}
          </ol>
        </div>
      </div>
    </aside>
  );
}
