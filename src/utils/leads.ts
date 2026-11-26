import { AppLanguage, Lead, LeadAttachment, LeadSubmissionStatus } from '../types';
import { L } from './ui';

export const LEAD_SUBMISSION_STATUSES: {
  id: LeadSubmissionStatus;
  label: string;
}[] = [
  { id: 'new', label: 'New' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'qualified', label: 'Qualified' },
  { id: 'drop', label: 'Drop' },
  { id: 'rejected', label: 'Rejected' }
];

export function submissionStatusLabel(
  status: LeadSubmissionStatus | undefined,
  lang: AppLanguage = 'en'
): string {
  return L(lang).status[status || 'new'];
}

export function submissionStatusChipClass(status: LeadSubmissionStatus | undefined) {
  switch (status) {
    case 'in_progress':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'qualified':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'drop':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    case 'rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'new':
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export function normalizeLead(lead: Lead): Lead {
  const stored = lead as Lead & { attachment?: LeadAttachment };
  const attachments =
    stored.attachments && stored.attachments.length > 0
      ? stored.attachments
      : stored.attachment
        ? [stored.attachment]
        : undefined;
  const next: Lead = {
    ...stored,
    submissionStatus: stored.submissionStatus || 'new',
    attachments
  };
  delete (next as { attachment?: LeadAttachment }).attachment;
  return next;
}
