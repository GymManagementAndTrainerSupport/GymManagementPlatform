'use client';

import { useState } from 'react';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { PlusIcon, TrashIcon } from '@/shared/ui/icons';
import type {
  ManagerWebsiteConfig,
  WebsiteFaqItem,
  WebsitePolicyItem,
  WebsiteValidationErrors,
} from '../types/manager-website.types';

const LABEL_CLASS =
  'mb-1 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase';

export function WebsitePoliciesFaqsSection({
  config,
  errors,
  onChange,
}: {
  config: ManagerWebsiteConfig;
  errors: WebsiteValidationErrors;
  onChange: (patch: Partial<ManagerWebsiteConfig>) => void;
}) {
  const [confirmRemovePolicyId, setConfirmRemovePolicyId] = useState<string | null>(null);
  const [confirmRemoveFaqId, setConfirmRemoveFaqId] = useState<string | null>(null);

  const addPolicy = () => {
    const item: WebsitePolicyItem = {
      id: `pol-${Date.now()}-${config.policies.length + 1}`,
      title: '',
      body: '',
    };
    onChange({ policies: [...config.policies, item] });
  };

  const updatePolicy = (id: string, patch: Partial<WebsitePolicyItem>) => {
    onChange({
      policies: config.policies.map((policy) =>
        policy.id === id ? { ...policy, ...patch } : policy
      ),
    });
  };

  const addFaq = () => {
    const item: WebsiteFaqItem = {
      id: `faq-${Date.now()}-${config.faqs.length + 1}`,
      question: '',
      answer: '',
    };
    onChange({ faqs: [...config.faqs, item] });
  };

  const updateFaq = (id: string, patch: Partial<WebsiteFaqItem>) => {
    onChange({
      faqs: config.faqs.map((faq) => (faq.id === id ? { ...faq, ...patch } : faq)),
    });
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-white/55">
        Approved policies and FAQs are shown publicly and used by the Member Assistant.
      </p>

      {/* Policies */}
      <section aria-label="Gym policies" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">Policies</h3>
          <button
            type="button"
            onClick={addPolicy}
            className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-black focus-visible:outline-2"
          >
            <PlusIcon className="size-3.5" />
            Add Policy
          </button>
        </div>

        {errors.policies && (
          <p role="alert" className="text-xs text-red-300">
            {errors.policies}
          </p>
        )}

        {config.policies.length === 0 ? (
          <p className="py-4 text-xs text-white/55">No policies added yet.</p>
        ) : (
          <ul className="max-h-44 divide-y divide-white/10 overflow-y-auto border-y border-white/10 pr-1">
            {config.policies.map((policy) => {
              const confirming = confirmRemovePolicyId === policy.id;
              return (
                <li key={policy.id} className="space-y-3 py-5">
                  <div>
                    <label htmlFor={`pol-title-${policy.id}`} className={LABEL_CLASS}>
                      Title *
                    </label>
                    <input
                      id={`pol-title-${policy.id}`}
                      type="text"
                      value={policy.title}
                      onChange={(event) => updatePolicy(policy.id, { title: event.target.value })}
                      placeholder="e.g. Membership Freeze Policy"
                      className={`${portalFieldSurface} h-9 w-full px-3 text-sm`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`pol-body-${policy.id}`} className={LABEL_CLASS}>
                      Details *
                    </label>
                    <textarea
                      id={`pol-body-${policy.id}`}
                      rows={2}
                      value={policy.body}
                      onChange={(event) => updatePolicy(policy.id, { body: event.target.value })}
                      placeholder="Policy details"
                      className={`${portalFieldSurface} w-full resize-y px-3 py-2 text-sm`}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmRemovePolicyId(null)}
                          className="h-8 border border-white/20 px-2.5 text-xs text-white/80 hover:bg-white/10"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onChange({
                              policies: config.policies.filter((item) => item.id !== policy.id),
                            });
                            setConfirmRemovePolicyId(null);
                          }}
                          className="h-8 bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-500"
                        >
                          Remove
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRemovePolicyId(policy.id)}
                        className="inline-flex h-8 items-center gap-1 px-2 text-xs font-medium text-red-200 hover:bg-red-500/15"
                      >
                        <TrashIcon className="size-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* FAQs */}
      <section aria-label="Frequently asked questions" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">FAQs</h3>
          <button
            type="button"
            onClick={addFaq}
            className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-black focus-visible:outline-2"
          >
            <PlusIcon className="size-3.5" />
            Add FAQ
          </button>
        </div>

        {errors.faqs && (
          <p role="alert" className="text-xs text-red-300">
            {errors.faqs}
          </p>
        )}

        {config.faqs.length === 0 ? (
          <p className="py-4 text-xs text-white/55">No FAQs added yet.</p>
        ) : (
          <ul className="max-h-44 divide-y divide-white/10 overflow-y-auto border-y border-white/10 pr-1">
            {config.faqs.map((faq) => {
              const confirming = confirmRemoveFaqId === faq.id;
              return (
                <li key={faq.id} className="space-y-3 py-5">
                  <div>
                    <label htmlFor={`faq-q-${faq.id}`} className={LABEL_CLASS}>
                      Question *
                    </label>
                    <input
                      id={`faq-q-${faq.id}`}
                      type="text"
                      value={faq.question}
                      onChange={(event) => updateFaq(faq.id, { question: event.target.value })}
                      placeholder="e.g. Can I train at all branches?"
                      className={`${portalFieldSurface} h-9 w-full px-3 text-sm`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`faq-a-${faq.id}`} className={LABEL_CLASS}>
                      Answer *
                    </label>
                    <textarea
                      id={`faq-a-${faq.id}`}
                      rows={2}
                      value={faq.answer}
                      onChange={(event) => updateFaq(faq.id, { answer: event.target.value })}
                      placeholder="Direct answer"
                      className={`${portalFieldSurface} w-full resize-y px-3 py-2 text-sm`}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveFaqId(null)}
                          className="h-8 border border-white/20 px-2.5 text-xs text-white/80 hover:bg-white/10"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onChange({
                              faqs: config.faqs.filter((item) => item.id !== faq.id),
                            });
                            setConfirmRemoveFaqId(null);
                          }}
                          className="h-8 bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-500"
                        >
                          Remove
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveFaqId(faq.id)}
                        className="inline-flex h-8 items-center gap-1 px-2 text-xs font-medium text-red-200 hover:bg-red-500/15"
                      >
                        <TrashIcon className="size-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
