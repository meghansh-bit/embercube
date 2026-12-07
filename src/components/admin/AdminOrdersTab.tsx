import React, { useState } from 'react';
import { Eye, FileText, Search, ShieldAlert, X } from 'lucide-react';
import type { DeliveryStatus, Invoice, Order } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { canDeliverOrder, formatINR } from '../../utils/storeLogic';
import { InvoiceModal } from '../InvoiceModal';

interface AdminOrdersTabProps {
  orders: Order[];
  invoices: Invoice[];
  adminToken: string;
  onRefresh: () => Promise<void>;
}

export function AdminOrdersTab({
  orders,
  invoices,
  adminToken,
  onRefresh,
}: AdminOrdersTabProps) {
  const { pushToast } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [deliveryStatus, setDeliveryStatus] = useState<DeliveryStatus>('pending');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);

  const filteredOrders = orders.filter((o) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.id.toLowerCase().includes(q) ||
      o.minecraftUsername.toLowerCase().includes(q) ||
      o.email.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === 'all' ||
      o.paymentStatus === statusFilter ||
      o.deliveryStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openDetails = (order: Order) => {
    setSelectedOrder(order);
    setDeliveryStatus(order.deliveryStatus);
    setDeliveryNote(order.deliveryNote || '');
  };

  const handleUpdateDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}/delivery`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ deliveryStatus, deliveryNote }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Delivery update rejected.', 'error');
        return;
      }
      setSelectedOrder(data.order);
      await onRefresh();
      pushToast(`Order ${selectedOrder.id} delivery updated.`, 'success');
    } catch {
      pushToast('Failed to update delivery status.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Order Management</h2>
          <p className="text-xs text-[#A5ADB5] mt-1">
            Inspect customer orders, server-verified payment statuses, delivery fulfillment, and invoices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#A5ADB5] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID or player..."
              className="pl-9 pr-3 py-2 rounded-xl bg-[#111519] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F0A52B]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#111519] border border-white/15 text-xs text-white"
          >
            <option value="all">All Statuses</option>
            <option value="paid">Payment: Paid</option>
            <option value="pending">Payment: Pending</option>
            <option value="awaiting_verification">Awaiting Verification</option>
            <option value="delivered">Delivery: Delivered</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-[#111519] border border-white/10">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A5ADB5] uppercase tracking-wider">
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Minecraft User</th>
              <th className="py-3 px-4">Products</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4">Payment</th>
              <th className="py-3 px-4">Delivery</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-xs text-[#A5ADB5]">
                  No orders found matching your filters.
                </td>
              </tr>
            ) : (
              filteredOrders.map((o) => {
                const inv = invoices.find((i) => i.orderId === o.id);
                return (
                  <tr key={o.id} className="hover:bg-[#151A1F]/70">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#FFCA66]">
                      {o.id}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#A5ADB5]">{o.email}</td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-white">
                      {o.minecraftUsername} ({o.platform})
                    </td>
                    <td className="py-3.5 px-4 text-xs text-white max-w-[200px] truncate">
                      {o.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-white">
                      {formatINR(o.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono uppercase">
                      <span
                        className={
                          o.paymentStatus === 'paid'
                            ? 'text-[#45C878]'
                            : o.paymentStatus === 'failed'
                            ? 'text-[#EF5350]'
                            : 'text-[#F0A52B]'
                        }
                      >
                        {o.paymentStatus.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono uppercase text-[#A5ADB5]">
                      {o.deliveryStatus}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#A5ADB5]">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => openDetails(o)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#151A1F] border border-white/10 text-xs text-white hover:border-[#F0A52B] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                      {inv && (
                        <button
                          type="button"
                          onClick={() => setViewingInvoice(inv)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#151A1F] border border-white/10 text-xs text-[#FFCA66] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Order Detail Drawer/Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#111519] border border-white/15 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <p className="font-mono text-xs text-[#FFCA66]">{selectedOrder.id}</p>
                <h3 className="font-display text-lg font-bold text-white">
                  Order Fulfillment Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="w-8 h-8 rounded-lg bg-[#151A1F] border border-white/10 flex items-center justify-center text-[#A5ADB5] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs p-4 rounded-xl bg-[#0B0D0F] border border-white/10">
              <div>
                <span className="text-[#A5ADB5]">Minecraft Player</span>
                <p className="font-semibold text-white mt-0.5">
                  {selectedOrder.minecraftUsername} ({selectedOrder.platform})
                </p>
              </div>
              <div>
                <span className="text-[#A5ADB5]">Payment Provider</span>
                <p className="font-semibold text-white mt-0.5">
                  {selectedOrder.paymentProvider} · {selectedOrder.paymentMethodLabel}
                </p>
              </div>
              <div>
                <span className="text-[#A5ADB5]">Payment Verification</span>
                <p className="font-mono uppercase text-[#FFCA66] mt-0.5">
                  {selectedOrder.paymentStatus === 'awaiting_verification'
                    ? 'Pending Verification'
                    : selectedOrder.paymentStatus}
                </p>
              </div>
              <div>
                <span className="text-[#A5ADB5]">UPI UTR / Reference</span>
                <p className="font-mono text-white mt-0.5 break-all">
                  {selectedOrder.upiTransactionRef ||
                    selectedOrder.paymentReference ||
                    'Not provided'}
                </p>
              </div>
              {selectedOrder.verifiedByAdmin && (
                <div className="col-span-2">
                  <span className="text-[#A5ADB5]">Verified / Reviewed By</span>
                  <p className="text-white mt-0.5">
                    {selectedOrder.verifiedByAdmin}
                    {(selectedOrder.paymentVerifiedAt || selectedOrder.rejectedAt) &&
                      ` · ${new Date(
                        selectedOrder.paymentVerifiedAt || selectedOrder.rejectedAt || ''
                      ).toLocaleString()}`}
                  </p>
                </div>
              )}
              {selectedOrder.rejectionReason && (
                <div className="col-span-2">
                  <span className="text-[#EF5350]">Rejection Reason</span>
                  <p className="text-[#EF5350] mt-0.5">{selectedOrder.rejectionReason}</p>
                </div>
              )}
            </div>

            {selectedOrder.paymentScreenshotUrl && (
              <div className="p-3 rounded-xl bg-[#0B0D0F] border border-white/10 flex items-center gap-3">
                <img
                  src={selectedOrder.paymentScreenshotUrl}
                  alt="UPI proof screenshot"
                  className="w-16 h-16 rounded-lg object-cover border border-white/15"
                />
                <div className="text-xs">
                  <p className="font-semibold text-white">Submitted Payment Screenshot</p>
                  <a
                    href={selectedOrder.paymentScreenshotUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#FFCA66] hover:underline"
                  >
                    Open full screenshot
                  </a>
                </div>
              </div>
            )}

            {selectedOrder.deliveryLog && selectedOrder.deliveryLog.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[#0B0D0F] border border-white/10 space-y-2 text-xs">
                <p className="font-semibold text-white">
                  Dispatched Minecraft Delivery Commands
                </p>
                <div className="space-y-1.5">
                  {selectedOrder.deliveryLog.map((cmd, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-[#151A1F] border border-white/10 font-mono text-[11px] flex items-center justify-between gap-2"
                    >
                      <span className="text-white truncate">{cmd.command}</span>
                      <span
                        className={
                          cmd.status === 'executed' ? 'text-[#45C878]' : 'text-[#EF5350]'
                        }
                      >
                        {cmd.status.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!canDeliverOrder(selectedOrder) && (
              <div className="p-3.5 rounded-xl bg-[#F0A52B]/10 border border-[#F0A52B]/35 text-xs text-[#FFCA66] flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Payment has not been verified yet. Server rules block queuing or delivering ranks/keys until payment is verified in the UPI Verification tab or via gateway webhook.
                </span>
              </div>
            )}

            <form onSubmit={handleUpdateDelivery} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A5ADB5] mb-1">
                  Delivery Status
                </label>
                <select
                  value={deliveryStatus}
                  onChange={(e) =>
                    setDeliveryStatus(e.target.value as DeliveryStatus)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
                >
                  <option value="pending">Pending</option>
                  <option value="queued" disabled={!canDeliverOrder(selectedOrder)}>
                    Queued (Requires Verified Payment)
                  </option>
                  <option value="delivered" disabled={!canDeliverOrder(selectedOrder)}>
                    Delivered (Requires Verified Payment)
                  </option>
                  <option value="failed">Failed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A5ADB5] mb-1">
                  Delivery / Audit Note
                </label>
                <input
                  type="text"
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                {canDeliverOrder(selectedOrder) &&
                  selectedOrder.deliveryStatus === 'failed' && (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={async () => {
                        setUpdating(true);
                        try {
                          const r = await fetch(
                            `/api/admin/orders/${selectedOrder.id}/retry-delivery`,
                            {
                              method: 'POST',
                              headers: { Authorization: `Bearer ${adminToken}` },
                            }
                          );
                          const d = await r.json();
                          if (r.ok) {
                            setSelectedOrder(d.order);
                            await onRefresh();
                            pushToast('Delivery commands re-executed.', 'success');
                          } else {
                            pushToast(d.error || 'Retry failed.', 'error');
                          }
                        } finally {
                          setUpdating(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[#151A1F] border border-[#F0A52B]/40 text-[#FFCA66] text-xs font-bold cursor-pointer"
                    >
                      Retry Delivery Commands
                    </button>
                  )}
                <button
                  type="submit"
                  disabled={updating}
                  className="px-4 py-2 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-xs font-bold cursor-pointer"
                >
                  {updating ? 'Updating...' : 'Save Delivery Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <InvoiceModal invoice={viewingInvoice} onClose={() => setViewingInvoice(null)} />
    </div>
  );
}
