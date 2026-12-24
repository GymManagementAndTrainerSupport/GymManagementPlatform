'use client';

import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { BellIcon, CloseIcon, FileTextIcon } from '@/shared/ui/icons';
import { pageTitle } from '../../members/components/styles';
import type {
  FollowUpTask,
  NotesFollowUpsData,
  NotesFollowUpsTab,
} from '../types/notes-followups.types';
import { ClientNotesPanel } from './client-notes-panel';
import { FollowUpFormModal } from './followup-form-modal';
import { FollowUpsPanel } from './follow-ups-panel';

/**
 * Interactive Client Notes & Follow-ups workspace: clean tab toggle between compact clickable
 * Private Notes (opening full-page reading/editing pages) and Follow-up Tasks.
 */
export function NotesFollowUpsExplorer({
  locale,
  initialData,
  initialTab = 'notes',
  initialFollowUpId = null,
}: {
  locale: Locale;
  initialData: NotesFollowUpsData;
  initialTab?: NotesFollowUpsTab;
  initialFollowUpId?: string | null;
}) {
  const [followUps, setFollowUps] = useState(initialData.followUps);
  const [tab, setTab] = useState<NotesFollowUpsTab>(initialTab);

  const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
  const [editingFollowUp, setEditingFollowUp] = useState<FollowUpTask | null>(null);
  const [defaultFollowUpMemberId, setDefaultFollowUpMemberId] = useState<string | undefined>(
    undefined
  );

  const [notice, setNotice] = useState<string | null>(null);

  const openNewFollowUp = (memberId?: string) => {
    setEditingFollowUp(null);
    setDefaultFollowUpMemberId(memberId);
    setFollowUpModalOpen(true);
  };

  const handleSavedFollowUp = (saved: FollowUpTask, isEdit: boolean) => {
    setFollowUps((cur) =>
      isEdit ? cur.map((f) => (f.id === saved.id ? saved : f)) : [...cur, saved]
    );
    setFollowUpModalOpen(false);
    setEditingFollowUp(null);
    setNotice(isEdit ? 'Follow-up task updated.' : `Follow-up created for ${saved.memberName}.`);
  };

  return (
    <div className="py-1 text-white sm:py-2">
      <div className="mb-5">
        <h2 className={pageTitle}>Client Notes &amp; Follow-ups</h2>
        <p className="mt-1 text-sm text-white/80">
          Record private notes about your assigned members and manage follow-up tasks.
        </p>
      </div>

      {/* Section tabs */}
      <div
        role="tablist"
        aria-label="Notes and follow-up sections"
        className="mb-5 flex flex-wrap gap-1 border-b border-white/15 pb-3"
      >
        <button
          role="tab"
          type="button"
          aria-selected={tab === 'notes'}
          onClick={() => setTab('notes')}
          className={`inline-flex h-9 items-center gap-2 border px-3.5 text-xs font-semibold motion-safe:transition-colors ${
            tab === 'notes'
              ? 'border-brand-400 bg-brand-400 text-black'
              : 'border-white/15 bg-black/40 text-white/75 hover:bg-white/10 hover:text-white'
          }`}
        >
          <FileTextIcon className="size-3.5" />
          Client Notes
        </button>
        <button
          role="tab"
          type="button"
          aria-selected={tab === 'follow-ups'}
          onClick={() => setTab('follow-ups')}
          className={`inline-flex h-9 items-center gap-2 border px-3.5 text-xs font-semibold motion-safe:transition-colors ${
            tab === 'follow-ups'
              ? 'border-brand-400 bg-brand-400 text-black'
              : 'border-white/15 bg-black/40 text-white/75 hover:bg-white/10 hover:text-white'
          }`}
        >
          <BellIcon className="size-3.5" />
          Follow-ups
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="border-l-brand-400 mb-4 flex items-center justify-between gap-3 border border-l-2 border-white/15 bg-black/65 px-4 py-2.5 text-sm"
        >
          <span>{notice}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice(null)}
            className="text-white/60 hover:text-white"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      )}

      {tab === 'notes' ? (
        <ClientNotesPanel
          locale={locale}
          notes={initialData.notes}
          members={initialData.members}
        />
      ) : (
        <FollowUpsPanel
          locale={locale}
          followUps={followUps}
          members={initialData.members}
          todayDate={initialData.todayDate}
          highlightedId={initialFollowUpId}
          onAddFollowUp={openNewFollowUp}
          onEditFollowUp={(task) => {
            setEditingFollowUp(task);
            setFollowUpModalOpen(true);
          }}
          onUpdatedFollowUp={(updated, msg) => {
            setFollowUps((cur) => cur.map((f) => (f.id === updated.id ? updated : f)));
            setNotice(msg);
          }}
        />
      )}

      {followUpModalOpen && (
        <FollowUpFormModal
          locale={locale}
          members={initialData.members}
          editing={editingFollowUp}
          todayDate={initialData.todayDate}
          defaultMemberId={defaultFollowUpMemberId}
          onClose={() => {
            setFollowUpModalOpen(false);
            setEditingFollowUp(null);
          }}
          onSaved={handleSavedFollowUp}
        />
      )}
    </div>
  );
}
