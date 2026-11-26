import { Ticket, TicketStatus } from '../types';

export const TICKET_STATUSES: { id: TicketStatus; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'resolved', label: 'Resolved' }
];

export function ticketStatusLabel(status: TicketStatus | undefined): string {
  return TICKET_STATUSES.find((s) => s.id === status)?.label || 'Open';
}

export function nextTicketNumber(tickets: Ticket[]): string {
  const max = tickets.reduce((highest, ticket) => {
    const value = Number(String(ticket.number).replace(/\D/g, ''));
    return Number.isFinite(value) ? Math.max(highest, value) : highest;
  }, 1000);
  return `CMT-${max + 1}`;
}

/** Stored TKT codes display and save as comment codes. */
export function commentCode(number: string | undefined): string {
  const digits = String(number || '').replace(/\D/g, '');
  return `CMT-${digits || '1001'}`;
}

export function commentCounts(ticket: Ticket, userId: string) {
  const total = ticket.messages.length;
  let unread = 0;
  const ticketUnread = ticket.unreadUserIds || [];
  for (const message of ticket.messages) {
    if (message.senderId === userId) continue;
    const readBy = message.readByUserIds;
    if (readBy) {
      if (!readBy.includes(userId)) unread += 1;
    } else if (ticketUnread.includes(userId)) {
      unread += 1;
    }
  }
  return { total, unread, read: total - unread };
}
