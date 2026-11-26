import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Ticket } from '../../types';
import { commentCounts } from '../../utils/tickets';
import { L } from '../../utils/ui';
import { ArrowLeft, MessageCircle, Search, Send } from 'lucide-react';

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

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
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
                {last ? `${last.senderName}: ${last.text}` : 'No messages yet'}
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
    activeTicketId,
    currentUser,
    language,
    closeTicket,
    sendTicketMessage
  } = useApp();
  const ui = L(language);
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const ticket = tickets.find((item) => item.id === activeTicketId);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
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
  const counts = commentCounts(ticket, currentUser.id);
  const send = () => {
    const text = draft.trim();
    if (!text) return;
    sendTicketMessage(ticket.id, text);
    setDraft('');
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-slate-50">
      <header className="shrink-0 bg-white border-b border-slate-200 px-3 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              closeTicket();
              onBack();
            }}
            className="w-8 h-8 rounded-xl border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer hover:bg-slate-50"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-blue-700">{ticket.number}</p>
            <h2 className="text-sm font-bold text-slate-900 truncate">{ticket.leadName}</h2>
          </div>
          <CommentCounts total={counts.total} read={counts.read} unread={counts.unread} />
        </div>
        <p className="text-[11px] text-slate-500 truncate pl-10">
          {ticket.leadPhone}
          {isAdmin ? ` · ${ticket.marketerName}` : ''}
        </p>
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        {ticket.messages.length === 0 && (
          <p className="text-center text-[11px] text-slate-400 py-8">
            {ui.commentsStart} {ticket.leadName} {ui.commentsStartTail}
          </p>
        )}
        {ticket.messages.map((message) => {
          const mine = message.senderId === currentUser.id;
          return (
            <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 ${
                  mine
                    ? 'bg-blue-600 text-white rounded-br-md'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-md'
                }`}
              >
                {!mine && (
                  <p className="text-[10px] font-bold text-slate-500 mb-0.5">
                    {message.senderName}
                    <span className="font-semibold text-slate-400"> · {message.senderRole}</span>
                  </p>
                )}
                <p className="text-xs leading-relaxed whitespace-pre-wrap">{message.text}</p>
                <p className={`text-[10px] mt-1 ${mine ? 'text-blue-100' : 'text-slate-400'}`}>
                  {formatWhen(message.createdAt)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form
        className="shrink-0 border-t border-slate-200 bg-white p-2.5 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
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
          placeholder={`${ui.commentOn} ${ticket.leadName}...`}
          className="flex-1 resize-none bg-slate-50 border border-slate-200 rounded-xl text-xs px-3 py-2 outline-none focus:bg-white focus:border-blue-400 max-h-24"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="w-9 h-9 shrink-0 rounded-xl bg-blue-600 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
