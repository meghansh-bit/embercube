import React, { useState } from 'react';
import { Search, Send, UserPlus } from 'lucide-react';
import type { SupportTicket, TicketStatus } from '../../types/store';
import { useStore } from '../../context/StoreContext';

interface AdminSupportTabProps {
  tickets: SupportTicket[];
  adminToken: string;
  onRefresh: () => Promise<void>;
}

const TICKET_STATUSES: TicketStatus[] = [
  'Open',
  'In Progress',
  'Waiting for Customer',
  'Resolved',
  'Closed',
];

export function AdminSupportTab({
  tickets,
  adminToken,
  onRefresh,
}: AdminSupportTabProps) {
  const { pushToast } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(tickets[0]?.id || null);
  const [replyText, setReplyText] = useState('');
  const [staffInput, setStaffInput] = useState('');
  const [sending, setSending] = useState(false);

  const filtered = tickets.filter((t) => {
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      t.id.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.minecraftUsername.toLowerCase().includes(q) ||
      t.customerEmail.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchQ && matchStatus;
  });

  const activeTicket = tickets.find((t) => t.id === selectedId) || filtered[0] || null;

  const updateTicketMeta = async (
    ticketId: string,
    patch: { status?: TicketStatus; assignedStaff?: string }
  ) => {
    try {
      const res = await fetch(`/api/admin/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        pushToast('Unable to update ticket.', 'error');
        return;
      }
      await onRefresh();
      pushToast('Ticket updated.', 'success');
    } catch {
      pushToast('Network error updating ticket.', 'error');
    }
  };

  const handleStaffReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/tickets/${activeTicket.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ body: replyText }),
      });
      if (!res.ok) {
        pushToast('Failed to send staff reply.', 'error');
        return;
      }
      setReplyText('');
      await onRefresh();
      pushToast('Staff reply sent.', 'success');
    } catch {
      pushToast('Error sending reply.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Support Ticket Desk
          </h2>
          <p className="text-xs text-[#A5ADB5] mt-1">
            Review player tickets, assign staff members, reply, and manage resolution statuses.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#A5ADB5] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket, player..."
              className="pl-9 pr-3 py-2 rounded-xl bg-[#111519] border border-white/15 text-xs text-white"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#111519] border border-white/15 text-xs text-white"
          >
            <option value="all">All Statuses</option>
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 rounded-2xl bg-[#111519] border border-white/10 p-4 space-y-2 max-h-[580px] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#A5ADB5]">
              No support tickets found.
            </p>
          ) : (
            filtered.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedId(t.id);
                  setStaffInput(t.assignedStaff || '');
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  activeTicket?.id === t.id
                    ? 'bg-[#151A1F] border-[#F0A52B]'
                    : 'bg-[#0B0D0F] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#FFCA66]">
                    {t.id}
                    {t.unreadByAdmin ? ' · Unread' : ''}
                  </span>
                  <span className="text-[#A5ADB5]">{t.status}</span>
                </div>
                <p className="text-sm font-semibold text-white mt-1 truncate">
                  {t.subject}
                </p>
                <p className="text-xs text-[#A5ADB5] mt-0.5">
                  {t.minecraftUsername} · {t.category}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-8 rounded-2xl bg-[#111519] border border-white/10 flex flex-col min-h-[520px]">
          {!activeTicket ? (
            <div className="flex-1 flex items-center justify-center p-8 text-xs text-[#A5ADB5]">
              Select a support ticket to view conversation and customer details.
            </div>
          ) : (
            <>
              <div className="p-5 border-b border-white/10 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#A5ADB5]">
                      <span className="font-mono text-[#FFCA66]">{activeTicket.id}</span> ·{' '}
                      {activeTicket.category} · Player:{' '}
                      <span className="text-white font-semibold">
                        {activeTicket.minecraftUsername}
                      </span>{' '}
                      ({activeTicket.customerEmail})
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mt-1">
                      {activeTicket.subject}
                    </h3>
                  </div>

                  <select
                    aria-label="Ticket Status"
                    value={activeTicket.status}
                    onChange={(e) =>
                      void updateTicketMeta(activeTicket.id, {
                        status: e.target.value as TicketStatus,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#0B0D0F] border border-white/15 text-xs text-white self-start"
                  >
                    {TICKET_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={staffInput}
                    onChange={(e) => setStaffInput(e.target.value)}
                    placeholder={
                      activeTicket.assignedStaff || 'Assign staff member name...'
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#0B0D0F] border border-white/10 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void updateTicketMeta(activeTicket.id, {
                        assignedStaff: staffInput,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#151A1F] border border-white/15 text-xs text-white hover:border-[#F0A52B] cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#F0A52B]" />
                    <span>Assign</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[340px]">
                {activeTicket.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-xl border ${
                      m.senderRole === 'admin'
                        ? 'bg-[#151A1F] border-[#F0A52B]/35'
                        : 'bg-[#0B0D0F] border-white/10'
                    }`}
                  >
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-[#FFCA66]">
                        {m.senderName} ({m.senderRole})
                      </span>
                      <span className="text-[#A5ADB5]">
                        {new Date(m.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-white/90 whitespace-pre-wrap">{m.body}</p>
                    {m.attachmentUrl && (
                      <img
                        src={m.attachmentUrl}
                        alt="Player attachment"
                        className="mt-2 max-h-36 rounded-lg border border-white/10"
                      />
                    )}
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleStaffReply}
                className="p-4 border-t border-white/10 bg-[#0B0D0F] flex gap-3"
              >
                <input
                  type="text"
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write staff response..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#111519] border border-white/15 text-sm text-white"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Reply</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
