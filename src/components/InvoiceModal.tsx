import React from 'react';
import { Printer, X } from 'lucide-react';
import type { Invoice } from '../types/store';
import { formatINR } from '../utils/storeLogic';
import { EmberCubeLogo } from './EmberCubeLogo';

interface InvoiceModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

export function InvoiceModal({ invoice, onClose }: InvoiceModalProps) {
  if (!invoice) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice ${invoice.invoiceNumber}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#111519] border border-white/15 shadow-2xl p-6 sm:p-8 text-white print:bg-white print:text-black print:border-0 print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-white/10 print:border-neutral-300">
          <EmberCubeLogo variant="footer" />
          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="w-9 h-9 rounded-lg bg-[#151A1F] border border-white/10 flex items-center justify-center text-[#A5ADB5] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-white/10 text-sm">
          <div className="space-y-1">
            <p className="text-xs text-[#A5ADB5] uppercase tracking-wider">Invoice Details</p>
            <p className="font-mono font-bold text-[#FFCA66] print:text-black">
              {invoice.invoiceNumber}
            </p>
            <p className="text-xs text-[#A5ADB5]">
              Order ID: <span className="font-mono text-white print:text-black">{invoice.orderId}</span>
            </p>
            <p className="text-xs text-[#A5ADB5]">
              Date: {new Date(invoice.issuedAt).toLocaleString()}
            </p>
          </div>
          <div className="space-y-1 sm:text-right">
            <p className="text-xs text-[#A5ADB5] uppercase tracking-wider">Billed Player</p>
            <p className="font-semibold text-white print:text-black">
              {invoice.minecraftUsername} ({invoice.platform})
            </p>
            <p className="text-xs text-[#A5ADB5]">{invoice.customerEmail}</p>
            <p className="text-xs text-[#A5ADB5]">
              Payment: {invoice.paymentMethod} ·{' '}
              <span className="uppercase font-semibold">
                {invoice.paymentStatus === 'awaiting_verification'
                  ? 'Pending Verification'
                  : invoice.paymentStatus}
              </span>
            </p>
            {invoice.paymentReference && (
              <p className="text-xs text-[#A5ADB5]">
                UTR / Ref:{' '}
                <span className="font-mono text-white print:text-black">
                  {invoice.paymentReference}
                </span>
              </p>
            )}
            {invoice.verifiedByAdmin && (
              <p className="text-xs text-[#A5ADB5]">
                Verified By: <span className="text-white print:text-black">{invoice.verifiedByAdmin}</span>
              </p>
            )}
          </div>
        </div>

        <div className="py-6">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A5ADB5] uppercase">
                <th className="py-2.5">Item</th>
                <th className="py-2.5">Realm / Duration</th>
                <th className="py-2.5 text-right">Qty</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {invoice.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 font-medium">
                    {item.name}
                    <span className="block text-xs text-[#A5ADB5]">{item.categoryLabel}</span>
                  </td>
                  <td className="py-3 text-xs text-[#A5ADB5]">
                    {[item.gamemode, item.duration].filter(Boolean).join(' · ') || 'Network'}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums">{item.quantity}</td>
                  <td className="py-3 text-right font-mono tabular-nums font-semibold">
                    {formatINR(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-2 text-sm max-w-xs ml-auto">
          <div className="flex justify-between text-[#A5ADB5]">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums">{formatINR(invoice.subtotal)}</span>
          </div>
          {invoice.discount > 0 && (
            <div className="flex justify-between text-[#45C878]">
              <span>Discount</span>
              <span className="font-mono tabular-nums">-{formatINR(invoice.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold pt-2 border-t border-white/10">
            <span>Total (INR)</span>
            <span className="font-mono tabular-nums text-[#FFCA66] print:text-black">
              {formatINR(invoice.totalPaid)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
