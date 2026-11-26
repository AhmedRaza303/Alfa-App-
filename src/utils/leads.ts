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
