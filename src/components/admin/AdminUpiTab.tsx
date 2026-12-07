import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  FileText,
  History,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type { Invoice, Order, UpiAuditLog } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../utils/storeLogic';
import { InvoiceModal } from '../InvoiceModal';

interface AdminUpiTabProps {
  orders: Order[];
  invoices: Invoice[];
  upiAuditLogs: UpiAuditLog[];
  adminToken: string;
  onRefresh: () => Promise<void>;
}

export function AdminUpiTab({
  orders,
  invoices,
  upiAuditLogs,
  adminToken,
  onRefresh,
}: AdminUpiTabProps) {
  const { pushToast } = useStore();
  const [confirmChecks, setConfirmChecks] = useState<Record<string, boolean>>({});
  const [notesByOrder, setNotesByOrder] = useState<Record<string, string>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState<string>('all');

  const upiOrders = orders.filter(
    (o) => o.paymentMethodLabel === 'Manual UPI QR' || Boolean(o.upiTransactionRef)
  );
  const pendingUpiOrders = upiOrders.filter(
    (o) => o.paymentStatus === 'awaiting_verification' || o.paymentStatus === 'pending'
  );
  const verifiedUpiOrders = upiOrders.filter((o) => o.paymentStatus === 'paid');
  const failedDeliveryOrders = verifiedUpiOrders.filter(
    (o) => o.deliveryStatus === 'failed'
  );
  const rejectedUpiOrders = upiOrders.filter((o) => o.paymentStatus === 'failed');
  const duplicateBlockedCount = upiAuditLogs.filter(
    (l) => l.action === 'duplicate_blocked'
  ).length;
  const pendingValue = pendingUpiOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const handleCopyUtr = async (ref: string) => {
    try {
      await navigator.clipboard.writeText(ref);
      setCopiedRef(ref);
      pushToast(`Copied UTR: ${ref}`, 'success');
      setTimeout(() => setCopiedRef(null), 2000);
    } catch {
      pushToast('Copy failed — select UTR manually.', 'info');
    }
  };

  const handleDecision = async (order: Order, decision: 'approve' | 'reject') => {
    const confirmedAgainstBank = Boolean(confirmChecks[order.id]);
    const note = (notesByOrder[order.id] || '').trim();

    if (decision === 'approve' && !confirmedAgainstBank) {
      pushToast(
        'Check the confirmation box after verifying this credit in your UPI/bank statement.',
        'error'
      );
      return;
    }
    if (decision === 'reject' && note.length < 4) {
      pushToast(
        'Enter a clear rejection reason (4+ characters) before rejecting.',
        'error'
      );
      return;
    }

    setBusyOrderId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/verify-upi`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          decision,
          note,
          confirmedAgainstBank,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Verification action failed.', 'error');
        return;
      }

      await onRefresh();
      pushToast(
        decision === 'approve'
          ? `Order ${order.id} approved & delivery ${data.order.deliveryStatus}.`
          : `Order ${order.id} rejected and customer notified.`,
        decision === 'approve' ? 'success' : 'info'
      );
    } catch {
      pushToast('Network error while verifying UPI order.', 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleRetryDelivery = async (orderId: string) => {
    setBusyOrderId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/retry-delivery`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Retry delivery failed.', 'error');
        return;
      }
      await onRefresh();
      pushToast(`Delivery status for ${orderId}: ${data.order.deliveryStatus}.`, 'success');
    } catch {
      pushToast('Network error retrying delivery.', 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const filteredLogs = upiAuditLogs.filter((log) => {
    const q = auditSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (log.orderId || '').toLowerCase().includes(q) ||
      (log.upiTransactionRef || '').toLowerCase().includes(q) ||
      log.actorEmail.toLowerCase().includes(q) ||
      log.note.toLowerCase().includes(q);
    const matchesAction =
      auditActionFilter === 'all' || log.action === auditActionFilter;
    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">
          Manual UPI Verification &amp; Audit
        </h2>
        <p className="text-xs text-[#A5ADB5] mt-1">
          Verify every pending UTR against your real UPI / bank statement before approving. Screenshots are helper context only — delivery never triggers until verified approval.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#111519] border border-[#F0A52B]/30">
          <p className="text-xs text-[#A5ADB5]">Pending Verification</p>
          <p className="font-mono text-2xl font-bold text-[#FFCA66] tabular-nums mt-1">
            {pendingUpiOrders.length}
          </p>
          <p className="text-[11px] font-mono text-[#A5ADB5] mt-1">
            {formatINR(pendingValue)} awaiting check
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#111519] border border-white/10">
          <p className="text-xs text-[#A5ADB5]">Verified UPI Orders</p>
          <p className="font-mono text-2xl font-bold text-[#45C878] tabular-nums mt-1">
            {verifiedUpiOrders.length}
          </p>
          <p className="text-[11px] text-[#A5ADB5] mt-1">Approved against bank records</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#111519] border border-white/10">
          <p className="text-xs text-[#A5ADB5]">Rejected Orders</p>
          <p className="font-mono text-2xl font-bold text-[#EF5350] tabular-nums mt-1">
            {rejectedUpiOrders.length}
          </p>
          <p className="text-[11px] text-[#A5ADB5] mt-1">Declined &amp; customer notified</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#111519] border border-white/10">
          <p className="text-xs text-[#A5ADB5]">Blocked Duplicate UTRs</p>
          <p className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
            {duplicateBlockedCount}
          </p>
          <p className="text-[11px] text-[#A5ADB5] mt-1">Prevented replay attempts</p>
        </div>
      </div>

      {/* Pending UPI Queue */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-white">
            Pending Verification Queue
          </h3>
          <span className="text-xs font-mono text-[#FFCA66]">
            {pendingUpiOrders.length} pending
          </span>
        </div>

        {pendingUpiOrders.length === 0 ? (
          <div className="rounded-2xl bg-[#111519] border border-white/10 p-8 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-[#45C878] mx-auto" />
            <p className="text-sm font-semibold text-white">
              All Manual UPI orders are verified
            </p>
            <p className="text-xs text-[#A5ADB5]">
              New customer UPI submissions appear here with their UTR and optional screenshot.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingUpiOrders.map((order) => {
              const busy = busyOrderId === order.id;
              const utr = order.upiTransactionRef || order.paymentReference || 'N/A';
              const checked = Boolean(confirmChecks[order.id]);
              return (
                <div
                  key={order.id}
                  data-testid={`pending-upi-order-${order.id}`}
                  className="rounded-2xl bg-[#111519] border border-[#F0A52B]/25 p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        <span className="font-mono font-bold text-[#FFCA66]">
                          {order.id}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#F0A52B]/15 border border-[#F0A52B]/30 text-[#FFCA66] font-mono uppercase">
                          Pending Verification
                        </span>
                        <span className="text-[#A5ADB5]">
                          {new Date(order.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <div className="text-sm text-white">
                        <strong>{order.minecraftUsername}</strong> ({order.platform}) ·{' '}
                        <span className="text-[#A5ADB5]">{order.email}</span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {order.items.map((item, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-[#0B0D0F] border border-white/10 text-xs text-white"
                          >
                            {item.quantity}x {item.name}
                            {item.gamemode ? ` (${item.gamemode})` : ''}
                            {item.duration ? ` · ${item.duration}` : ''}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="text-left lg:text-right space-y-1 shrink-0">
                      <p className="text-[11px] uppercase tracking-wider text-[#A5ADB5]">
                        Expected Credit
                      </p>
                      <p className="font-mono text-2xl font-extrabold text-[#FFCA66] tabular-nums">
                        {formatINR(order.totalAmount)}
                      </p>
                    </div>
                  </div>

                  {/* UTR + Screenshot Row */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-xl bg-[#0B0D0F] border border-white/10">
                    <div className="md:col-span-7 space-y-2">
                      <p className="text-[11px] uppercase tracking-wider text-[#A5ADB5]">
                        Submitted UPI Transaction Reference (UTR)
                      </p>
                      <div className="flex items-center gap-2">
                        <code className="px-3 py-2 rounded-lg bg-[#151A1F] border border-white/10 font-mono text-sm font-bold text-white">
                          {utr}
                        </code>
                        {utr !== 'N/A' && (
                          <button
                            type="button"
                            onClick={() => void handleCopyUtr(utr)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151A1F] border border-white/15 text-xs font-semibold text-[#FFCA66] cursor-pointer"
                          >
                            {copiedRef === utr ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#45C878]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy UTR</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-5 flex items-center justify-between md:justify-end gap-3">
                      {order.paymentScreenshotUrl ? (
                        <div className="flex items-center gap-3">
                          <img
                            src={order.paymentScreenshotUrl}
                            alt={`Screenshot for ${order.id}`}
                            className="w-14 h-14 rounded-lg object-cover border border-white/15"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxUrl(order.paymentScreenshotUrl || null)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-xs font-semibold text-white cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#F0A52B]" />
                            <span>Inspect Screenshot</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#A5ADB5]">
                          No screenshot attached (optional)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Verification Controls */}
                  <div className="space-y-4 pt-2 border-t border-white/10">
                    <label className="flex items-start gap-2.5 text-xs text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setConfirmChecks((prev) => ({
                            ...prev,
                            [order.id]: e.target.checked,
                          }))
                        }
                        className="mt-0.5"
                      />
                      <span>
                        I verified <strong className="text-[#FFCA66]">{formatINR(order.totalAmount)}</strong>{' '}
                        with UTR <strong className="font-mono">{utr}</strong> in our actual UPI / bank account statement.
                      </span>
                    </label>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={notesByOrder[order.id] || ''}
                        onChange={(e) =>
                          setNotesByOrder((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        placeholder="Verification note (required if rejecting, e.g., UTR not credited)"
                        className="flex-1 px-3.5 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-xs text-white placeholder:text-[#A5ADB5]/50"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDecision(order, 'approve')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#45C878] hover:bg-[#57d98a] disabled:opacity-50 text-[#0B0D0F] text-xs font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{busy ? 'Processing...' : 'Approve & Deliver'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDecision(order, 'reject')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EF5350]/15 hover:bg-[#EF5350]/25 border border-[#EF5350]/40 disabled:opacity-50 text-[#EF5350] text-xs font-bold cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Reject Payment</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Failed Delivery Recovery Section */}
      {failedDeliveryOrders.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-lg font-bold text-[#EF5350] flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            <span>Verified Orders Requiring Delivery Retry</span>
          </h3>
          <div className="space-y-2.5">
            {failedDeliveryOrders.map((order) => (
              <div
                key={order.id}
                className="p-4 rounded-xl bg-[#EF5350]/10 border border-[#EF5350]/30 flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div>
                  <p className="font-mono font-bold text-white">
                    {order.id} · {order.minecraftUsername}
                  </p>
                  <p className="text-[#A5ADB5] mt-0.5">{order.deliveryNote}</p>
                </div>
                <button
                  type="button"
                  disabled={busyOrderId === order.id}
                  onClick={() => void handleRetryDelivery(order.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F0A52B] text-[#0B0D0F] font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Delivery</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Processed UPI Orders */}
      {upiOrders.filter((o) => o.paymentStatus === 'paid' || o.paymentStatus === 'failed')
        .length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-lg font-bold text-white">
            Recently Processed UPI Orders
          </h3>
          <div className="overflow-x-auto rounded-2xl bg-[#111519] border border-white/10">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#A5ADB5] uppercase">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4">UTR</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Decision</th>
                  <th className="py-3 px-4">Verified By</th>
                  <th className="py-3 px-4">Delivery</th>
                  <th className="py-3 px-4 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {upiOrders
                  .filter(
                    (o) => o.paymentStatus === 'paid' || o.paymentStatus === 'failed'
                  )
                  .slice(0, 15)
                  .map((o) => {
                    const inv = invoices.find((i) => i.orderId === o.id);
                    return (
                      <tr key={o.id} className="hover:bg-[#151A1F]/70">
                        <td className="py-3 px-4 font-mono font-bold text-[#FFCA66]">
                          {o.id}
                        </td>
                        <td className="py-3 px-4 text-white">
                          {o.minecraftUsername} ({o.platform})
                        </td>
                        <td className="py-3 px-4 font-mono text-white">
                          {o.upiTransactionRef || o.paymentReference || 'N/A'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-white">
                          {formatINR(o.totalAmount)}
                        </td>
                        <td className="py-3 px-4 font-mono uppercase">
                          <span
                            className={
                              o.paymentStatus === 'paid'
                                ? 'text-[#45C878]'
                                : 'text-[#EF5350]'
                            }
                          >
                            {o.paymentStatus === 'paid' ? 'Approved' : 'Rejected'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#A5ADB5]">
                          {o.verifiedByAdmin || '-'}
                          {(o.paymentVerifiedAt || o.rejectedAt) && (
                            <span className="block text-[10px]">
                              {new Date(
                                o.paymentVerifiedAt || o.rejectedAt || ''
                              ).toLocaleString()}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono uppercase text-white">
                          {o.deliveryStatus}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {inv && (
                            <button
                              type="button"
                              onClick={() => setViewingInvoice(inv)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#151A1F] border border-white/10 text-[#FFCA66] cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* UPI Audit History */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-[#F0A52B]" />
            <h3 className="font-display text-lg font-bold text-white">
              UPI Verification Audit History
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#A5ADB5] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search UTR, order ID, actor..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#111519] border border-white/15 text-xs text-white"
              />
            </div>
            <select
              value={auditActionFilter}
              onChange={(e) => setAuditActionFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#111519] border border-white/15 text-xs text-white"
            >
              <option value="all">All Events</option>
              <option value="submitted">Submitted</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="duplicate_blocked">Duplicate Blocked</option>
              <option value="delivery_triggered">Delivery Triggered</option>
              <option value="delivery_retried">Delivery Retried</option>
              <option value="upi_settings_updated">Settings Updated</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl bg-[#111519] border border-white/10">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[#A5ADB5] uppercase">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Event</th>
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">UTR</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#A5ADB5]">
                    No UPI audit events recorded yet.
                  </td>
                </tr>
              ) : (
                filteredLogs.slice(0, 40).map((log) => (
                  <tr key={log.id} className="hover:bg-[#151A1F]/70">
                    <td className="py-3 px-4 text-[#A5ADB5] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono uppercase">
                      <span
                        className={
                          log.action === 'approved' || log.action === 'delivery_triggered'
                            ? 'text-[#45C878]'
                            : log.action === 'rejected' ||
                              log.action === 'duplicate_blocked' ||
                              log.action === 'delivery_failed'
                            ? 'text-[#EF5350]'
                            : 'text-[#FFCA66]'
                        }
                      >
                        {log.action.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-white">
                      {log.orderId || '-'}
                    </td>
                    <td className="py-3 px-4 font-mono text-white">
                      {log.upiTransactionRef || '-'}
                    </td>
                    <td className="py-3 px-4 text-[#A5ADB5]">
                      {log.actorEmail}{' '}
                      <span className="text-[10px] uppercase">({log.actorRole})</span>
                    </td>
                    <td className="py-3 px-4 text-white max-w-md">{log.note}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Screenshot Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full rounded-2xl bg-[#111519] border border-white/15 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Customer Payment Screenshot (Reference Only — Always Confirm in UPI App)
              </span>
              <button
                type="button"
                onClick={() => setLightboxUrl(null)}
                aria-label="Close screenshot preview"
                className="w-8 h-8 rounded-lg bg-[#151A1F] border border-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={lightboxUrl}
              alt="Customer payment proof full size"
              className="w-full max-h-[75vh] object-contain rounded-xl bg-black"
            />
          </div>
        </div>
      )}

      <InvoiceModal invoice={viewingInvoice} onClose={() => setViewingInvoice(null)} />
    </div>
  );
}
