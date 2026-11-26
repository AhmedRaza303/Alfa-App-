import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useShellLayout } from '../../context/ShellLayoutContext';
import { FlyerCategory, Lead, LeadAttachment, LeadSubmissionStatus, Ticket } from '../../types';
import { FLYER_CATEGORIES, getFlyerCategoryLabel, isLeadType } from '../../utils/flyerCategories';
import { LEAD_SUBMISSION_STATUSES, submissionStatusChipClass, submissionStatusLabel } from '../../utils/leads';
import { L } from '../../utils/ui';
import { commentCounts } from '../../utils/tickets';
import { TicketList, TicketThread, CommentCounts } from './TicketsPanel';
import {
  ClipboardList,
  Plus,
  X,
  User,
  Phone,
  Mail,
  FileText,
  AlertTriangle,
  Search,
  Check,
  Paperclip,
  MessageCircle
} from 'lucide-react';

const LEAD_ATTACHMENT_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
const LEAD_ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;

type FormState = {
  fullName: string;
  phone: string;
  email: string;
  accidentType: FlyerCategory | '';
  notes: string;
  attachments: LeadAttachment[];
};

const emptyForm: FormState = {
  fullName: '',
  phone: '',
  email: '',
  accidentType: '',
  notes: '',
  attachments: []
};

export const LeadsView: React.FC = () => {
  const {
    currentUser,
    language,
    leads,
    addLead,
    updateLeadSubmissionStatus,
    leadsAccidentTypeFilter,
    setLeadsAccidentTypeFilter,
    tickets,
    activeTicketId,
    openTicket,
    createTicketForLead,
    t
  } = useApp();
  const { isExpandedShell } = useShellLayout();

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<FlyerCategory | 'all'>(
    () => leadsAccidentTypeFilter
  );
  const [statusFilter, setStatusFilter] = useState<LeadSubmissionStatus | 'all'>('all');
  const [section, setSection] = useState<'leads' | 'tickets'>('leads');
  const [ticketReturn, setTicketReturn] = useState<'leads' | 'tickets'>('tickets');
  const [ticketDraftLead, setTicketDraftLead] = useState<Lead | null>(null);
  const [ticketNote, setTicketNote] = useState('');
  const [ticketFiles, setTicketFiles] = useState<LeadAttachment[]>([]);
  const [ticketFileError, setTicketFileError] = useState<string | null>(null);
  const ticketFileRef = useRef<HTMLInputElement>(null);

  // Apply accident-type filter deep-linked from Stats
  React.useEffect(() => {
    setTypeFilter(leadsAccidentTypeFilter);
  }, [leadsAccidentTypeFilter]);

  const visibleLeads = useMemo(() => {
    if (!currentUser) return [];
    let list =
      currentUser.role === 'Admin'
        ? [...leads]
        : leads.filter((l) => l.createdByUserId === currentUser.id);

    if (typeFilter !== 'all') {
      list = list.filter((l) => l.accidentType === typeFilter);
    }
    if (statusFilter !== 'all') {
      list = list.filter((l) => (l.submissionStatus || 'new') === statusFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (l) =>
          l.fullName.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          l.phone.toLowerCase().includes(q) ||
          l.notes.toLowerCase().includes(q)
      );
    }
    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [leads, currentUser, search, typeFilter, statusFilter]);

  if (!currentUser) return null;

  const ui = L(language);
  const isAdmin = currentUser.role === 'Admin';
  const canManageLeads = !isAdmin;
  const myTickets =
    currentUser.role === 'Admin'
      ? tickets
      : tickets.filter((ticket) => ticket.marketerUserId === currentUser.id);
  const unreadTickets = myTickets.reduce(
    (sum, ticket) => sum + commentCounts(ticket, currentUser.id).unread,
    0
  );

  if (activeTicketId) {
    return (
      <TicketThread
        onBack={() => {
          setSection(ticketReturn);
        }}
      />
    );
  }

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      next.fullName = 'Enter full name (min 2 characters).';
    }
    if (!form.phone.trim() || form.phone.replace(/\D/g, '').length < 7) {
      next.phone = 'Enter a valid phone number.';
    }
    if (!form.email.trim() || !form.email.includes('@')) {
      next.email = 'Enter a valid email.';
    }
    if (!form.accidentType) {
      next.accidentType = 'Select type of accident.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const readAttachment = (file: File) =>
    new Promise<LeadAttachment>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          reject(new Error('Could not read file.'));
          return;
        }
        resolve({
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          dataUrl: reader.result
        });
      };
      reader.onerror = () => reject(reader.error || new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });

  const handleAttachmentChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const rejected: string[] = [];
    const accepted: File[] = [];
    for (const file of files) {
      if (!LEAD_ATTACHMENT_TYPES.includes(file.type.toLowerCase())) {
        rejected.push(`${file.name} must be JPG, PNG, WEBP, or PDF.`);
      } else if (file.size > LEAD_ATTACHMENT_MAX_BYTES) {
        rejected.push(`${file.name} is larger than 5MB.`);
      } else {
        accepted.push(file);
      }
    }

    if (rejected.length > 0) {
      setErrors((prev) => ({ ...prev, attachments: rejected[0] }));
    } else {
      setErrors((prev) => {
        if (!prev.attachments) return prev;
        const next = { ...prev };
        delete next.attachments;
        return next;
      });
    }

    if (accepted.length === 0) return;
    try {
      const loaded = await Promise.all(accepted.map(readAttachment));
      setForm((f) => ({ ...f, attachments: [...f.attachments, ...loaded] }));
    } catch {
      setErrors((prev) => ({ ...prev, attachments: 'Could not read one of the files.' }));
    }
  };

  const addTicketFiles = async (list: FileList | null) => {
    const files = Array.from(list || []);
    if (ticketFileRef.current) ticketFileRef.current.value = '';
    if (files.length === 0) return;
    const rejected: string[] = [];
    const accepted: File[] = [];
    for (const file of files) {
      if (!LEAD_ATTACHMENT_TYPES.includes(file.type.toLowerCase())) {
        rejected.push(`${file.name} must be JPG, PNG, WEBP, or PDF.`);
      } else if (file.size > LEAD_ATTACHMENT_MAX_BYTES) {
        rejected.push(`${file.name} is larger than 5MB.`);
      } else {
        accepted.push(file);
      }
    }
    setTicketFileError(rejected[0] || null);
    if (accepted.length === 0) return;
    try {
      const loaded = await Promise.all(accepted.map(readAttachment));
      setTicketFiles((prev) => [...prev, ...loaded]);
    } catch {
      setTicketFileError('Could not read one of the files.');
    }
  };

  const closeForm = () => {
    setFormOpen(false);
    setForm(emptyForm);
    setErrors({});
    if (attachmentInputRef.current) attachmentInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const payload = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim().toLowerCase(),
      accidentType: form.accidentType as FlyerCategory,
      notes: form.notes.trim(),
      attachments: form.attachments.length > 0 ? form.attachments : undefined
    };
    addLead(payload);
    closeForm();
  };

  const openCreateForm = () => {
    if (!canManageLeads) return;
    setForm(emptyForm);
    setErrors({});
    setFormOpen(true);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-slate-50 overflow-y-auto">
      <div
        className={`w-full mx-auto p-3 space-y-3 pb-6 ${
          isExpandedShell ? 'max-w-3xl p-4 space-y-4' : 'max-w-md'
        }`}
      >
        <section
          className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xs space-y-2"
          data-tour="leads-toolbar"
        >
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setSection('leads')}
              className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                section === 'leads' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              {t.leads}
            </button>
            <button
              type="button"
              onClick={() => setSection('tickets')}
              className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                section === 'tickets' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              {ui.comments}
              {unreadTickets > 0 && (
                <span className="min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] leading-4">
                  {unreadTickets > 9 ? '9+' : unreadTickets}
                </span>
              )}
            </button>
          </div>
          {section === 'leads' && (
            <>
          {canManageLeads && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {ui.newLead}
              </button>
            </div>
          )}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={ui.searchLeads}
              className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-400"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as LeadSubmissionStatus | 'all')
              }
              className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold px-3 py-2 outline-none cursor-pointer"
            >
              <option value="all">{ui.allStatuses}</option>
              {LEAD_SUBMISSION_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {submissionStatusLabel(s.id, language)}
                </option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => {
                const next = e.target.value as FlyerCategory | 'all';
                setTypeFilter(next);
                setLeadsAccidentTypeFilter(next);
              }}
              className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold px-3 py-2 outline-none cursor-pointer"
            >
              <option value="all">{ui.allAccidents}</option>
              {FLYER_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {getFlyerCategoryLabel(c.id, language)}
                </option>
              ))}
            </select>
          </div>
            </>
          )}
        </section>

        {section === 'tickets' ? (
          <TicketList
            tickets={myTickets}
            currentUserId={currentUser.id}
            onOpen={(ticketId) => {
              setTicketReturn('tickets');
              openTicket(ticketId);
            }}
          />
        ) : (
        <section
          className={`grid gap-3 ${isExpandedShell ? 'grid-cols-2' : 'grid-cols-1'}`}
          data-tour="leads-list"
        >
          {visibleLeads.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center px-4">
              <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700">{ui.noLeads}</p>
              <p className="text-[11px] text-slate-400 mt-1">
                {isAdmin ? ui.noLeadsFilter : ui.tapNewLead}
              </p>
              {canManageLeads && (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="mt-3 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 text-xs font-bold cursor-pointer"
                >
                  {ui.addLead}
                </button>
              )}
            </div>
          ) : (
            visibleLeads.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                language={language}
                showOwner={isAdmin}
                isAdmin={isAdmin}
                ticket={tickets.find((item) => item.leadId === lead.id)}
                onStatusChange={(status) => updateLeadSubmissionStatus(lead.id, status)}
                onGenerate={() => {
                  setTicketNote('');
                  setTicketFiles([]);
                  setTicketFileError(null);
                  setTicketDraftLead(lead);
                }}
                onOpenTicket={(ticketId) => {
                  setTicketReturn('leads');
                  openTicket(ticketId);
                }}
              />
            ))
          )}
        </section>
        )}
      </div>

      {formOpen && canManageLeads && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={closeForm} />
          <div
            className={`relative w-full bg-white border border-slate-200 shadow-2xl z-10 flex flex-col overflow-hidden ${
              isExpandedShell
                ? 'max-w-md rounded-3xl max-h-[90vh]'
                : 'max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92dvh]'
            }`}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 shrink-0">
              <h2 className="text-sm font-bold text-slate-900">
                {ui.newLead}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                className="w-8 h-8 rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-3 overflow-y-auto">
              <Field
                label={ui.fullName}
                required
                error={errors.fullName}
                icon={<User className="w-3.5 h-3.5" />}
              >
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  placeholder="e.g. James Carter"
                  className={inputClass(!!errors.fullName)}
                />
              </Field>

              <Field
                label={ui.phone}
                required
                error={errors.phone}
                icon={<Phone className="w-3.5 h-3.5" />}
              >
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+1 (555) 000-0000"
                  className={inputClass(!!errors.phone)}
                />
              </Field>

              <Field
                label={ui.email}
                required
                error={errors.email}
                icon={<Mail className="w-3.5 h-3.5" />}
              >
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="name@email.com"
                  className={inputClass(!!errors.email)}
                />
              </Field>

              <Field
                label={ui.accidentType}
                required
                error={errors.accidentType}
                icon={<AlertTriangle className="w-3.5 h-3.5" />}
              >
                <select
                  value={form.accidentType}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      accidentType: e.target.value as FlyerCategory | ''
                    }))
                  }
                  className={`${inputClass(!!errors.accidentType)} cursor-pointer`}
                >
                  <option value="" disabled>
                    {ui.allAccidents}
                  </option>
                  {FLYER_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getFlyerCategoryLabel(c.id, language)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label={ui.notes}
                error={errors.notes}
                icon={<FileText className="w-3.5 h-3.5" />}
              >
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder={ui.notesPlaceholder}
                  className={`${inputClass(false)} resize-none`}
                />
              </Field>

              <Field
                label={ui.attachments}
                error={errors.attachments}
                icon={<Paperclip className="w-3.5 h-3.5" />}
              >
                <input
                  ref={attachmentInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  multiple
                  onChange={handleAttachmentChange}
                  className="hidden"
                />
                {form.attachments.length > 0 && (
                  <div className="space-y-1.5 mb-2">
                    {form.attachments.map((file, index) => (
                      <div
                        key={`${file.fileName}-${index}`}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2"
                      >
                        {file.mimeType.startsWith('image/') ? (
                          <img
                            src={file.dataUrl}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <span className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                            <FileText className="w-4 h-4" />
                          </span>
                        )}
                        <p className="min-w-0 flex-1 text-xs font-semibold text-slate-800 truncate">
                          {file.fileName}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              attachments: f.attachments.filter((_, i) => i !== index)
                            }))
                          }
                          className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer shrink-0"
                          title="Remove attachment"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => attachmentInputRef.current?.click()}
                  className="w-full px-3 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-xs font-semibold text-slate-600 hover:text-blue-700 cursor-pointer"
                >
                  {form.attachments.length > 0 ? ui.addMorePhotos : ui.addPhotos}
                </button>
                <p className="mt-1 text-[10.5px] text-slate-400">
                  {ui.attachmentHint}
                  {form.attachments.length > 0 ? ` · ${form.attachments.length}` : ''}
                </p>
              </Field>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {ui.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {ui.saveLead}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {ticketDraftLead && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
          <div
            className="fixed inset-0"
            onClick={() => {
              setTicketDraftLead(null);
              setTicketFiles([]);
              setTicketFileError(null);
            }}
          />
          <div className="relative w-full max-w-md bg-white border border-slate-200 shadow-2xl z-10 rounded-t-3xl sm:rounded-3xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{ui.addComments}</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {ui.startsComments} {ticketDraftLead.fullName}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTicketDraftLead(null);
                  setTicketFiles([]);
                  setTicketFileError(null);
                }}
                className="w-8 h-8 rounded-xl text-slate-400 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              value={ticketNote}
              onChange={(e) => setTicketNote(e.target.value)}
              rows={3}
              placeholder={ui.firstComment}
              className="w-full resize-none bg-slate-50 border border-slate-200 rounded-xl text-xs px-3 py-2 outline-none focus:bg-white focus:border-blue-400"
            />
            <input
              ref={ticketFileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              multiple
              className="hidden"
              onChange={(e) => void addTicketFiles(e.target.files)}
            />
            {ticketFileError && (
              <p className="text-[11px] font-semibold text-rose-600">{ticketFileError}</p>
            )}
            {ticketFiles.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {ticketFiles.map((file, index) => (
                  <span
                    key={`${index}-${file.fileName}`}
                    className="inline-flex items-center gap-1 max-w-full px-2 py-1 rounded-lg bg-slate-100 text-[10px] font-semibold text-slate-700"
                  >
                    <Paperclip className="w-3 h-3 shrink-0 text-slate-400" />
                    <span className="truncate">{file.fileName}</span>
                    <button
                      type="button"
                      onClick={() => setTicketFiles((prev) => prev.filter((_, item) => item !== index))}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Remove attachment"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => ticketFileRef.current?.click()}
                className="mr-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <Paperclip className="w-3.5 h-3.5" />
                {ui.attachments}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTicketDraftLead(null);
                  setTicketFiles([]);
                  setTicketFileError(null);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                {ui.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  const leadId = ticketDraftLead.id;
                  const note = ticketNote;
                  const files = ticketFiles;
                  setTicketReturn('leads');
                  setTicketDraftLead(null);
                  setTicketNote('');
                  setTicketFiles([]);
                  setTicketFileError(null);
                  createTicketForLead(leadId, note, files);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                {ui.addComments}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function inputClass(hasError: boolean) {
  return `w-full px-3 py-2.5 bg-slate-50 border rounded-xl text-xs text-slate-900 outline-none focus:bg-white focus:ring-1 ${
    hasError
      ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100'
      : 'border-slate-200 focus:border-blue-400 focus:ring-blue-100'
  }`;
}

function Field({
  label,
  required,
  error,
  icon,
  children
}: {
  label: string;
  required?: boolean;
  error?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
        <span className="text-slate-400">{icon}</span>
        {label}
        {required && <span className="text-rose-500">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-[11px] font-semibold text-rose-600">{error}</p>}
    </div>
  );
}

function LeadCard({
  lead,
  language,
  showOwner,
  isAdmin,
  ticket,
  onStatusChange,
  onGenerate,
  onOpenTicket
}: {
  lead: Lead;
  language: 'en' | 'es';
  showOwner: boolean;
  isAdmin: boolean;
  ticket?: Ticket;
  onStatusChange: (status: LeadSubmissionStatus) => void;
  onGenerate: () => void;
  onOpenTicket: (ticketId: string) => void;
}) {
  const { openImageViewer, currentUser } = useApp();
  const cardUi = L(language);
  const status = lead.submissionStatus || 'new';
  const attachments = lead.attachments ?? [];
  const imageFiles = attachments.filter((file) => file.mimeType.startsWith('image/'));
  const visibleAttachments = attachments.slice(0, 3);
  const hiddenCount = Math.max(0, attachments.length - visibleAttachments.length);
  const initials = lead.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'L';
  const lastComment = ticket?.messages[ticket.messages.length - 1];
  const counts = ticket ? commentCounts(ticket, currentUser?.id || '') : null;

  const openAttachmentPreview = (file?: LeadAttachment) => {
    if (imageFiles.length > 0) {
      const start = file && file.mimeType.startsWith('image/')
        ? imageFiles.findIndex((item) => item.dataUrl === file.dataUrl)
        : 0;
      openImageViewer(
        imageFiles.map((item) => item.dataUrl),
        Math.max(0, start),
        'Attachments',
        imageFiles.map((item) => item.fileName)
      );
      return;
    }
    const pdf = file || attachments[0];
    if (pdf) window.open(pdf.dataUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <article className="h-full rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs flex flex-col gap-2.5">
      <div className="flex items-start gap-2.5">
        <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 text-[11px] font-extrabold flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">{lead.fullName}</h3>
              <p className="text-[10px] font-medium text-slate-400 mt-0.5">
                {new Date(lead.createdAt).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit'
                })}
              </p>
            </div>
            <span
              className={`shrink-0 inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${submissionStatusChipClass(
                status
              )}`}
            >
              {submissionStatusLabel(status, language)}
            </span>
          </div>
        </div>
      </div>

      {isLeadType(lead.accidentType) && (
        <span className="self-start inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
          {getFlyerCategoryLabel(lead.accidentType, language)}
        </span>
      )}

      <div className="space-y-1.5 text-xs">
        <p className="flex items-center gap-2 text-slate-700">
          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold truncate">{lead.phone}</span>
        </p>
        <p className="flex items-center gap-2 text-slate-700">
          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold truncate">{lead.email}</span>
        </p>
        {lead.notes && (
          <p className="rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-2 text-[11px] text-slate-600 leading-relaxed">
            {lead.notes}
          </p>
        )}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {visibleAttachments.map((file, index) => {
              const showMore = index === visibleAttachments.length - 1 && hiddenCount > 0;
              const isImage = file.mimeType.startsWith('image/');
              return (
                <button
                  key={`${index}-${file.fileName}`}
                  type="button"
                  onClick={() => openAttachmentPreview(file)}
                  className="relative w-12 h-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 cursor-pointer"
                  aria-label="View attachment"
                >
                  {isImage ? (
                    <img src={file.dataUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-slate-400">
                      <FileText className="w-4 h-4" />
                    </span>
                  )}
                  {showMore && (
                    <span className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-[11px] font-bold">
                      +{hiddenCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {isAdmin && (
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {cardUi.submissionStatus}
          </span>
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value as LeadSubmissionStatus)}
            className="mt-1 w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold px-3 py-2 outline-none cursor-pointer focus:border-blue-400 focus:bg-white"
          >
            {LEAD_SUBMISSION_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {submissionStatusLabel(s.id, language)}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="mt-auto pt-2 border-t border-slate-100">
        {ticket ? (
          <button
            type="button"
            onClick={() => onOpenTicket(ticket.id)}
            className="w-full inline-flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {lastComment
                  ? `${lastComment.senderName}: ${lastComment.text || cardUi.viewAttachments}`
                  : `${cardUi.comments} · ${ticket.number}`}
              </span>
            </span>
            {counts && counts.unread > 0 ? (
              <span className="shrink-0 min-w-5 h-5 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold inline-flex items-center justify-center">
                {counts.unread}
              </span>
            ) : (
              counts && <CommentCounts total={counts.total} read={counts.read} unread={counts.unread} />
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onGenerate}
            className="w-full inline-flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-slate-400" />
              {cardUi.addComments}
            </span>
            <span className="text-slate-300">›</span>
          </button>
        )}
        {showOwner && (
          <p className="mt-1.5 text-[10px] font-semibold text-slate-400 truncate">
            {cardUi.by} {lead.createdByName}
          </p>
        )}
      </div>
    </article>
  );
}
