import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { LeadAttachment, Ticket } from '../../types';
import { commentCounts } from '../../utils/tickets';
import { getFlyerCategoryLabel, isLeadType } from '../../utils/flyerCategories';
import { submissionStatusChipClass, submissionStatusLabel } from '../../utils/leads';
import { L } from '../../utils/ui';
import { ArrowLeft, CheckCheck, ChevronDown, Eye, FileText, Mail, MessageCircle, Paperclip, Phone, Search, Send, X } from 'lucide-react';

const COMMENT_FILE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
const COMMENT_FILE_MAX_BYTES = 5 * 1024 * 1024;

export function CommentCounts({
  total,
  read,
  unread
}: {
  total: number;
  read: number;
  unread: number;
}) {
  const { language } = useApp();
  const ui = L(language);
  return (
    <span className="inline-flex items-center gap-1 shrink-0">
      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
        <MessageCircle className="w-3 h-3" />
        {total}
      </span>
      <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-bold">
        {read} {ui.read}
      </span>
      <span
        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${
          unread > 0
            ? 'bg-blue-600 text-white border-blue-600'
            : 'bg-slate-50 text-slate-500 border-slate-200'
        }`}
      >
        {unread} {ui.unread}
      </span>
    </span>
  );
}

function messagePreview(message: { text: string; senderName: string; attachments?: LeadAttachment[] }) {
  const text = message.text.trim();
  if (text) return `${message.senderName}: ${text}`;
  const count = message.attachments?.length || 0;
  if (count > 0) return `${message.senderName}: ${count} attachment${count === 1 ? '' : 's'}`;
  return message.senderName;
}

function readCommentFile(file: File) {
  return new Promise<LeadAttachment>((resolve, reject) => {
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
}
function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function formatClock(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit'
  });
}

function dayKey(iso: string) {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function unreadAnchorIds(ticketId: string) {
  try {
    const raw = sessionStorage.getItem(`mp_comment_new_${ticketId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export const TicketList: React.FC<{
  tickets: Ticket[];
  currentUserId: string;
  onOpen: (ticketId: string) => void;
}> = ({ tickets, currentUserId, onOpen }) => {
  const { language } = useApp();
  const ui = L(language);
  const [search, setSearch] = useState('');
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? tickets.filter(
          (ticket) =>
            ticket.number.toLowerCase().includes(q) ||
            ticket.leadName.toLowerCase().includes(q) ||
            ticket.leadPhone.toLowerCase().includes(q) ||
            ticket.marketerName.toLowerCase().includes(q)
        )
      : tickets;
    return [...list].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }, [tickets, search]);

  return (
    <section className="space-y-2">
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={ui.searchComments}
          className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-blue-400"
        />
      </div>
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center px-4">
          <MessageCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-700">{ui.noComments}</p>
          <p className="text-[11px] text-slate-400 mt-1">{ui.noCommentsHint}</p>
        </div>
      ) : (
        visible.map((ticket) => {
          const last = ticket.messages[ticket.messages.length - 1];
          const counts = commentCounts(ticket, currentUserId);
          return (
            <button
              key={ticket.id}
              type="button"
              onClick={() => onOpen(ticket.id)}
              className="w-full text-left rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-1.5 cursor-pointer hover:border-blue-200"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">{ticket.number}</span>
                <CommentCounts total={counts.total} read={counts.read} unread={counts.unread} />
              </div>
              <p className="text-sm font-bold text-slate-800 truncate">{ticket.leadName}</p>
              <p
                className={`text-[11px] truncate ${
                  counts.unread > 0 ? 'text-slate-800 font-semibold' : 'text-slate-500'
                }`}
              >
                {last ? messagePreview(last) : 'No messages yet'}
              </p>
              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                <span className="truncate">{ticket.marketerName}</span>
                <span className="shrink-0">{formatWhen(ticket.updatedAt)}</span>
              </div>
            </button>
          );
        })
      )}
    </section>
  );
};

export const TicketThread: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const {
    tickets,
    leads,
    activeTicketId,
    currentUser,
    language,
    closeTicket,
    sendTicketMessage,
    openImageViewer
  } = useApp();
  const ui = L(language);
  const [draft, setDraft] = useState('');
  const [pendingFiles, setPendingFiles] = useState<LeadAttachment[]>([]);
  const [attachError, setAttachError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pinnedToEnd, setPinnedToEnd] = useState(true);
  const ticket = tickets.find((item) => item.id === activeTicketId);
  const lead = leads.find((item) => item.id === ticket?.leadId);

  const jumpToEnd = () => {
    endRef.current?.scrollIntoView({ block: 'end' });
    setPinnedToEnd(true);
  };

  useEffect(() => {
    jumpToEnd();
  }, [ticket?.id, ticket?.messages.length]);

  if (!ticket || !currentUser) {
    return (
      <div className="flex flex-col h-full items-center justify-center gap-3 bg-slate-50">
        <p className="text-xs font-semibold text-slate-500">{ui.commentsGone}</p>
        <button
          type="button"
          onClick={() => {
            closeTicket();
            onBack();
          }}
          className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
        >
          {ui.back}
        </button>
      </div>
    );
  }

  const isAdmin = currentUser.role === 'Admin';
  const status = lead?.submissionStatus || 'new';
  const leadAttachments = lead?.attachments ?? [];
  const initials = (lead?.fullName || ticket.leadName)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'L';
  const canSend = Boolean(draft.trim() || pendingFiles.length > 0);
  const freshIds = unreadAnchorIds(ticket.id);
  const freshSet = new Set(freshIds);
  const freshCount = ticket.messages.filter((message) => freshSet.has(message.id)).length;

  const send = () => {
    if (!canSend) return;
    sendTicketMessage(ticket.id, draft.trim(), pendingFiles);
    setDraft('');
    setPendingFiles([]);
    setAttachError(null);
  };

  const addFiles = async (list: FileList | null) => {
    const files = Array.from(list || []);
    if (fileRef.current) fileRef.current.value = '';
    if (files.length === 0) return;
    const rejected: string[] = [];
    const accepted: File[] = [];
    for (const file of files) {
      if (!COMMENT_FILE_TYPES.includes(file.type.toLowerCase())) {
        rejected.push(`${file.name} must be JPG, PNG, WEBP, or PDF.`);
      } else if (file.size > COMMENT_FILE_MAX_BYTES) {
        rejected.push(`${file.name} is larger than 5MB.`);
      } else {
        accepted.push(file);
      }
    }
    setAttachError(rejected[0] || null);
    if (accepted.length === 0) return;
    try {
      const loaded = await Promise.all(accepted.map(readCommentFile));
      setPendingFiles((prev) => [...prev, ...loaded]);
    } catch {
      setAttachError('Could not read one of the files.');
    }
  };

  const openFiles = (files: LeadAttachment[], start?: LeadAttachment) => {
    const images = files.filter((file) => file.mimeType.startsWith('image/'));
    if (images.length > 0) {
      const index = start ? Math.max(0, images.findIndex((file) => file.dataUrl === start.dataUrl)) : 0;
      openImageViewer(
        images.map((file) => file.dataUrl),
        index,
        ticket.leadName,
        images.map((file) => file.fileName)
      );
      return;
    }
    const pdf = start || files[0];
    if (pdf) window.open(pdf.dataUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-slate-50">
      <header className="shrink-0 bg-white px-3 pt-2.5 pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              closeTicket();
              onBack();
            }}
            className="w-8 h-8 rounded-full border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer hover:bg-slate-50"
            aria-label={ui.back}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 text-[11px] font-extrabold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-900 truncate">{lead?.fullName || ticket.leadName}</h2>
            <p className="text-[10px] font-medium text-slate-400 truncate">
              {ticket.number} · {formatWhen(lead?.createdAt || ticket.createdAt)}
            </p>
          </div>
          <a
            href={`tel:${lead?.phone || ticket.leadPhone}`}
            className="w-9 h-9 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center"
            aria-label={ui.phone}
          >
            <Phone className="w-4 h-4" />
          </a>
        </div>

        <div className="mt-2.5 space-y-1.5 pb-1">
          <div className="flex items-center gap-1.5">
            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${submissionStatusChipClass(status)}`}>
              {submissionStatusLabel(status, language)}
            </span>
            {lead && isLeadType(lead.accidentType) && (
              <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                {getFlyerCategoryLabel(lead.accidentType, language)}
              </span>
            )}
            {leadAttachments.length > 0 && (
              <button
                type="button"
                onClick={() => openFiles(leadAttachments)}
                className="ml-auto inline-flex items-center gap-1 h-7 px-2 rounded-full bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                aria-label={ui.viewAttachments}
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold">{leadAttachments.length}</span>
              </button>
            )}
          </div>
          <p className="flex items-center gap-2 text-[12px] text-slate-800 min-w-0">
            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <a href={`tel:${lead?.phone || ticket.leadPhone}`} className="truncate">
              {lead?.phone || ticket.leadPhone}
            </a>
          </p>
          {lead?.email && (
            <p className="flex items-center gap-2 text-[12px] text-slate-800 min-w-0">
              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <a href={`mailto:${lead.email}`} className="truncate">{lead.email}</a>
            </p>
          )}
          {lead?.notes && (
            <p className="flex items-start gap-2 text-[12px] text-slate-600 leading-snug">
              <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>{lead.notes}</span>
            </p>
          )}
          {isAdmin && (
            <p className="text-[10px] font-semibold text-slate-400">
              {ui.by} {lead?.createdByName || ticket.marketerName}
            </p>
          )}
        </div>
      </header>

      <div
        ref={scrollerRef}
        className="relative flex-1 overflow-y-auto px-3 pt-3 pb-6 space-y-2"
        onScroll={() => {
          const el = scrollerRef.current;
          if (!el) return;
          setPinnedToEnd(el.scrollHeight - el.scrollTop - el.clientHeight < 72);
        }}
      >
        {ticket.messages.length === 0 && (
          <p className="text-center text-[11px] text-slate-400 py-6">
            {ui.commentsStart} {ticket.leadName} {ui.commentsStartTail}
          </p>
        )}
        {ticket.messages.map((message, index) => {
          const mine = message.senderId === currentUser.id;
          const files = message.attachments || [];
          const previous = ticket.messages[index - 1];
          const showDay = !previous || dayKey(previous.createdAt) !== dayKey(message.createdAt);
          const dayIsToday = dayKey(message.createdAt) === dayKey(new Date().toISOString());
          const showFresh =
            freshSet.has(message.id) && (index === 0 || !freshSet.has(previous?.id || ''));
          return (
            <React.Fragment key={message.id}>
              {showDay && (
                <div className="flex justify-center py-1">
                  <span className="px-3 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-medium text-slate-500">
                    {dayIsToday
                      ? ui.today
                      : new Date(message.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric'
                        })}
                  </span>
                </div>
              )}
              {showFresh && freshCount > 0 && (
                <div className="flex items-center gap-2 py-1">
                  <span className="h-px flex-1 bg-sky-200" />
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-600 text-[10px] font-semibold">
                    {ui.newComments(freshCount)}
                  </span>
                  <span className="h-px flex-1 bg-sky-200" />
                </div>
              )}
              <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[78%] flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  {!mine && (
                    <p className="text-[11px] font-medium text-slate-500 mb-1 px-0.5">{message.senderName}</p>
                  )}
                  <div
                    className={`rounded-2xl px-3 py-2 ${
                      mine
                        ? 'bg-blue-600 text-white rounded-br-md'
                        : 'bg-white border border-blue-400 text-slate-800 rounded-bl-md'
                    }`}
                  >
                    {message.text && (
                      <p className="text-[13px] leading-snug whitespace-pre-wrap">{message.text}</p>
                    )}
                    {files.length > 0 && (
                      <div className={message.text ? 'mt-1.5' : ''}>
                        <div className="flex flex-wrap gap-1.5">
                          {files.slice(0, 3).map((file, fileIndex) => {
                            const isImage = file.mimeType.startsWith('image/');
                            return (
                              <button
                                key={`${fileIndex}-${file.fileName}`}
                                type="button"
                                onClick={() => openFiles(files, file)}
                                className="w-16 h-16 overflow-hidden rounded-lg border border-white/30 bg-black/10 cursor-pointer"
                                aria-label={file.fileName}
                              >
                                {isImage ? (
                                  <img src={file.dataUrl} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <span className="w-full h-full flex items-center justify-center">
                                    <FileText className="w-4 h-4" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {files.length > 3 && (
                          <button
                            type="button"
                            onClick={() => openFiles(files)}
                            className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
                              mine ? 'text-white' : 'text-blue-700'
                            }`}
                          >
                            {ui.viewMore}
                            <span
                              className={`min-w-4 h-4 px-1 rounded-full text-[10px] inline-flex items-center justify-center ${
                                mine ? 'bg-white/20' : 'bg-blue-50'
                              }`}
                            >
                              +{files.length - 3}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-slate-400">
                    {formatClock(message.createdAt)}
                    {mine && <CheckCheck className="w-3.5 h-3.5 text-sky-500" />}
                  </p>
                </div>
              </div>
            </React.Fragment>
          );
        })}
        <div ref={endRef} />
      </div>

      <form
        className="relative shrink-0 bg-white px-3 pt-2 pb-2.5 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        {!pinnedToEnd && (
          <button
            type="button"
            onClick={jumpToEnd}
            className="absolute left-1/2 -translate-x-1/2 -top-7 w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 shadow-sm flex items-center justify-center cursor-pointer"
            aria-label="Latest comments"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        )}
        {attachError && <p className="text-[11px] font-semibold text-rose-600">{attachError}</p>}
        {pendingFiles.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {pendingFiles.map((file, index) => (
              <span
                key={`${index}-${file.fileName}`}
                className="inline-flex items-center gap-1 max-w-full px-2 py-1 rounded-lg bg-slate-100 text-[10px] font-semibold text-slate-700"
              >
                <span className="truncate">{file.fileName}</span>
                <button
                  type="button"
                  onClick={() => setPendingFiles((prev) => prev.filter((_, item) => item !== index))}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Remove attachment"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => void addFiles(e.target.files)}
          />
          <div className="flex-1 flex items-end min-w-0 rounded-full border border-slate-200 bg-white pl-1.5 pr-3">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-8 h-8 shrink-0 rounded-full text-slate-400 flex items-center justify-center cursor-pointer hover:text-slate-600"
              aria-label={ui.attachments}
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder={`${ui.commentOn} ${ticket.leadName}`}
              className="flex-1 resize-none bg-transparent text-[13px] py-2 outline-none max-h-24"
            />
          </div>
          <button
            type="submit"
            disabled={!canSend}
            className="w-10 h-10 shrink-0 rounded-full bg-blue-600 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
            aria-label={ui.send}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
