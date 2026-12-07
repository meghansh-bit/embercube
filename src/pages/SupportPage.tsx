/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  CheckCircle,
  FileUp,
  LifeBuoy,
  MessageSquare,
  Plus,
  Send,
  XCircle,
} from 'lucide-react';
import type { SupportTicket, TicketCategory } from '../types/store';
import { useStore } from '../context/StoreContext';
import { DiscordIcon } from '../components/DiscordIcon';

const TICKET_CATEGORIES: TicketCategory[] = [
  'Purchase Support',
  'Payment Verification Issue (UPI)',
  'Rank Not Received',
  'Crate Key Delivery Issue',
];

const PURCHASE_OPTIONS = [
  'Primal Rank (Lifetime / 30 Days)',
  'Titan Rank (Lifetime / 30 Days)',
  'Champion Rank (Lifetime / 30 Days)',
  'Elite Rank (Lifetime / 30 Days)',
  'Mythic / Legendary / Epic Crate Key',
  'The Ember Bundle',
  'Other Product / Custom Order',
];

export function SupportPage() {
  const {
    customerToken,
    customerProfile,
    customerTickets,
    refreshCustomerAccount,
    settings,
    navigate,
    pushToast,
  } = useStore();

  const [tickets, setTickets] = useState<SupportTicket[]>(customerTickets);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);

  const [category, setCategory] = useState<TicketCategory>('Purchase Support');
  const [purchasedItem, setPurchasedItem] = useState(PURCHASE_OPTIONS[0]);
  const [minecraftUser, setMinecraftUser] = useState(
    customerProfile?.minecraftUsername || ''
  );
  const [discordUser, setDiscordUser] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState(false);

  const [replyBody, setReplyBody] = useState('');
  const [replyAttachment, setReplyAttachment] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  useEffect(() => {
    setTickets(customerTickets);
    if (!selectedTicketId && customerTickets.length > 0) {
      setSelectedTicketId(customerTickets[0].id);
    }
    if (customerProfile?.minecraftUsername && !minecraftUser) {
      setMinecraftUser(customerProfile.minecraftUsername);
    }
  }, [customerTickets, selectedTicketId, customerProfile]);

  const activeTicket = tickets.find((t) => t.id === selectedTicketId) || null;

  const uploadReceiptOrScreenshot = async (
    file: File,
    target: 'new' | 'reply'
  ): Promise<void> => {
    if (!customerToken) return;
    setUploading(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Read error'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/uploads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          base64Data: base64,
          purpose: 'receipt_attachment',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Failed to upload file.', 'error');
        return;
      }
      if (target === 'new') {
        setAttachmentUrl(data.url);
        setReceiptFileName(file.name);
      } else {
        setReplyAttachment(data.url);
      }
      pushToast('Receipt / file attached successfully.', 'success');
    } catch {
      pushToast('File upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    setCreating(true);
    try {
      const fullMessage = `[What purchased: ${purchasedItem}] [MC User: ${minecraftUser}] [Discord: ${discordUser || 'N/A'}]\n\n${message}`;
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          category,
          subject: subject || `Support: ${purchasedItem}`,
          message: fullMessage,
          attachmentUrl: attachmentUrl || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Unable to create ticket.', 'error');
        return;
      }
      setSubject('');
      setMessage('');
      setAttachmentUrl('');
      setReceiptFileName('');
      setShowNewForm(false);
      await refreshCustomerAccount();
      setSelectedTicketId(data.ticket.id);
      pushToast(`Ticket ${data.ticket.id} opened successfully.`, 'success');
    } catch {
      pushToast('Network error opening ticket.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken || !activeTicket || !replyBody.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/tickets/${activeTicket.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          body: replyBody,
          attachmentUrl: replyAttachment || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Failed to send reply.', 'error');
        return;
      }
      setReplyBody('');
      setReplyAttachment('');
      await refreshCustomerAccount();
      pushToast('Reply sent to EmberCube support.', 'success');
    } catch {
      pushToast('Failed to send reply.', 'error');
    } finally {
      setSendingReply(false);
    }
  };

  const handleCloseTicket = async (ticketId: string) => {
    if (!customerToken) return;
    try {
      const res = await fetch(`/api/tickets/${ticketId}/close`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (!res.ok) {
        pushToast('Unable to close ticket.', 'error');
        return;
      }
      await refreshCustomerAccount();
      pushToast('Ticket closed.', 'info');
    } catch {
      pushToast('Error closing ticket.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[#F0A52B] font-semibold uppercase tracking-wider">
            <LifeBuoy className="w-4 h-4" />
            <span>EmberCube Player Support</span>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-white">
            Support Center
          </h1>
          <p className="text-sm text-[#A5ADB5]">
            Open private support tickets for order issues, missing ranks, crate keys, or billing questions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start">
          <a
            href={settings.discordUrl || 'https://discord.gg/a2uQ2fQeZd'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] border border-[#7289DA]/40 text-white text-sm font-semibold transition-colors whitespace-nowrap shadow-[0_4px_14px_rgba(88,101,242,0.28)]"
          >
            <DiscordIcon className="w-4 h-4 text-white" />
            <span>Discord Help &amp; Appeals</span>
          </a>
          {customerToken && (
            <button
              type="button"
              onClick={() => setShowNewForm((s) => !s)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-sm font-semibold cursor-pointer whitespace-nowrap shadow-[0_4px_16px_rgba(240,165,43,0.3)]"
            >
              <Plus className="w-4 h-4" />
              <span>{showNewForm ? 'Back to Tickets' : 'Open New Ticket'}</span>
            </button>
          )}
        </div>
      </div>

      {!customerToken || !customerProfile ? (
        <div className="rounded-2xl bg-[#111519] border border-white/10 p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-4 shadow-2xl">
          <h2 className="font-display text-xl font-bold text-white">
            Sign in to view or open support tickets
          </h2>
          <p className="text-sm text-[#A5ADB5]">
            Support conversations are private to your player account so only you and authorized EmberCube staff can view your order and billing details.
          </p>
          <button
            type="button"
            onClick={() => navigate('/account')}
            className="px-6 py-3 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-sm font-semibold cursor-pointer shadow-[0_4px_16px_rgba(240,165,43,0.3)]"
          >
            Sign In / Create Player Account
          </button>
        </div>
      ) : showNewForm ? (
        <form
          onSubmit={handleCreateTicket}
          className="max-w-2xl rounded-2xl bg-[#111519] border border-white/10 p-6 sm:p-8 space-y-5 shadow-2xl"
        >
          <h2 className="font-display text-xl font-bold text-white">
            Create Support Ticket
          </h2>

          <div>
            <label
              htmlFor="tkt-category"
              className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
            >
              Ticket Category
            </label>
            <select
              id="tkt-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as TicketCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
            >
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tkt-purchased"
              className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
            >
              What did you purchase?
            </label>
            <select
              id="tkt-purchased"
              value={purchasedItem}
              onChange={(e) => setPurchasedItem(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
            >
              {PURCHASE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tkt-mc"
                className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
              >
                What is your username? (Minecraft Username)
              </label>
              <input
                id="tkt-mc"
                type="text"
                required
                value={minecraftUser}
                onChange={(e) => setMinecraftUser(e.target.value)}
                placeholder="Steve_99"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
              />
            </div>

            <div>
              <label
                htmlFor="tkt-discord"
                className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
              >
                Discord username
              </label>
              <input
                id="tkt-discord"
                type="text"
                value={discordUser}
                onChange={(e) => setDiscordUser(e.target.value)}
                placeholder="username#0000 or username"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tkt-subject"
              className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
            >
              Subject / Short Summary
            </label>
            <input
              id="tkt-subject"
              type="text"
              required
              minLength={4}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Rank not delivered after UPI payment"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
            />
          </div>

          <div>
            <label
              htmlFor="tkt-message"
              className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
            >
              Describe your issue in detail
            </label>
            <textarea
              id="tkt-message"
              required
              minLength={10}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Include your Order ID, UPI transaction ref, or time of payment..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A5ADB5] mb-1.5">
              Add Receipt / Screenshot (Optional image or PDF from files)
            </label>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#151A1F] border border-white/15 text-xs font-semibold text-white cursor-pointer hover:border-[#F0A52B] transition-colors">
                <FileUp className="w-4 h-4 text-[#F0A52B]" />
                <span>{uploading ? 'Uploading...' : 'Choose Receipt File'}</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void uploadReceiptOrScreenshot(file, 'new');
                  }}
                />
              </label>
              {receiptFileName && (
                <span className="text-xs text-[#45C878] truncate max-w-[240px]">
                  ✓ {receiptFileName}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={creating}
              className="px-6 py-2.5 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-sm font-bold cursor-pointer shadow-[0_4px_16px_rgba(240,165,43,0.3)]"
            >
              {creating ? 'Submitting...' : 'Submit Ticket'}
            </button>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-4 py-2.5 rounded-xl bg-[#151A1F] border border-white/10 text-sm text-[#A5ADB5] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Ticket List */}
          <div className="lg:col-span-4 rounded-2xl bg-[#111519] border border-white/10 p-4 space-y-2 self-start shadow-xl">
            <div className="flex items-center justify-between px-2 pb-2">
              <h2 className="font-display text-sm font-bold text-[#A5ADB5] uppercase tracking-wider">
                Your Tickets ({tickets.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowNewForm(true)}
                className="text-xs text-[#F0A52B] font-semibold hover:underline cursor-pointer"
              >
                + New Ticket
              </button>
            </div>
            {tickets.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <MessageSquare className="w-7 h-7 text-[#F0A52B] mx-auto" />
                <p className="text-sm text-[#A5ADB5]">No tickets yet.</p>
                <button
                  type="button"
                  onClick={() => setShowNewForm(true)}
                  className="px-4 py-2 rounded-lg bg-[#F0A52B] text-[#0B0D0F] text-xs font-semibold cursor-pointer shadow-sm"
                >
                  Open First Ticket
                </button>
              </div>
            ) : (
              tickets.map((t) => {
                const selected = t.id === activeTicket?.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#151A1F] border-[#F0A52B]'
                        : 'bg-[#0B0D0F] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#FFCA66]">{t.id}</span>
                      <span className="text-[#A5ADB5]">{t.status}</span>
                    </div>
                    <p className="text-sm font-semibold text-white mt-1 truncate">
                      {t.subject}
                    </p>
                    <p className="text-xs text-[#A5ADB5] mt-0.5">
                      {t.category} · {new Date(t.updatedAt).toLocaleDateString()}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Ticket Chat Thread */}
          <div className="lg:col-span-8 rounded-2xl bg-[#111519] border border-white/10 flex flex-col min-h-[460px] shadow-xl">
            {!activeTicket ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <p className="text-sm text-[#A5ADB5]">
                  Select a ticket from the left or open a new support request.
                </p>
                <button
                  type="button"
                  onClick={() => setShowNewForm(true)}
                  className="px-4 py-2 rounded-xl bg-[#F0A52B] text-[#0B0D0F] text-xs font-semibold cursor-pointer"
                >
                  Open New Ticket
                </button>
              </div>
            ) : (
              <>
                <div className="p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#A5ADB5]">
                      <span className="font-mono text-[#FFCA66]">{activeTicket.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeTicket.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-white font-semibold">{activeTicket.status}</span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-white mt-1">
                      {activeTicket.subject}
                    </h2>
                    <p className="text-xs text-[#A5ADB5] mt-0.5">
                      Created {new Date(activeTicket.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {activeTicket.status !== 'Closed' && (
                    <button
                      type="button"
                      onClick={() => handleCloseTicket(activeTicket.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-xs font-semibold text-white self-start cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5 text-[#EF5350]" />
                      <span>Close Ticket</span>
                    </button>
                  )}
                </div>

                {/* Messages */}
                <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[420px]">
                  {activeTicket.messages.map((msg) => {
                    const isStaff = msg.senderRole === 'admin';
                    return (
                      <div
                        key={msg.id}
                        className={`p-4 rounded-xl border ${
                          isStaff
                            ? 'bg-[#151A1F] border-[#F0A52B]/35 ml-0 sm:mr-10'
                            : 'bg-[#0B0D0F] border-white/10 mr-0 sm:ml-10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                          <span
                            className={`font-semibold ${
                              isStaff ? 'text-[#FFCA66]' : 'text-white'
                            }`}
                          >
                            {msg.senderName} {isStaff ? '(EmberCube Staff)' : ''}
                          </span>
                          <span className="text-[#A5ADB5]">
                            {new Date(msg.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-white/90 whitespace-pre-wrap leading-relaxed">
                          {msg.body}
                        </p>
                        {msg.attachmentUrl && (
                          <a
                            href={msg.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block mt-3 rounded-lg overflow-hidden border border-white/15"
                          >
                            <img
                              src={msg.attachmentUrl}
                              alt="Ticket attachment"
                              className="max-h-44 object-contain"
                            />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Reply Box */}
                {activeTicket.status === 'Closed' ? (
                  <div className="p-4 border-t border-white/10 bg-[#0B0D0F] text-xs text-[#A5ADB5] flex items-center justify-center gap-2">
                    <CheckCircle className="w-4 h-4 text-[#45C878]" />
                    <span>This ticket is closed. Open a new ticket if you need further help.</span>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSendReply}
                    className="p-4 border-t border-white/10 bg-[#0B0D0F] space-y-3"
                  >
                    <textarea
                      rows={3}
                      required
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Write a reply to EmberCube support..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#111519] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#151A1F] border border-white/10 text-xs text-[#A5ADB5] hover:text-white cursor-pointer">
                        <FileUp className="w-3.5 h-3.5 text-[#F0A52B]" />
                        <span>
                          {replyAttachment ? 'File Attached' : 'Attach Receipt/File'}
                        </span>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void uploadReceiptOrScreenshot(file, 'reply');
                          }}
                        />
                      </label>

                      <button
                        type="submit"
                        disabled={sendingReply}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-xs font-semibold cursor-pointer shadow-sm"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{sendingReply ? 'Sending...' : 'Send Reply'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
