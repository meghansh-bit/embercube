import React, { useEffect, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  FileText,
  ImagePlus,
  Lock,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CustomerNotification,
  Invoice,
  MinecraftPlatform,
  Order,
} from '../types/store';
import { useStore } from '../context/StoreContext';
import {
  formatINR,
  validateEmail,
  validateMinecraftUsername,
  validateUpiReference,
} from '../utils/storeLogic';
import { RankPrefixPreview } from '../components/RankPrefixPreview';
import { InvoiceModal } from '../components/InvoiceModal';

function formatPaymentLabel(status: Order['paymentStatus']) {
  if (status === 'awaiting_verification') return 'Pending Verification';
  if (status === 'paid') return 'Verified & Paid';
  if (status === 'failed') return 'Declined / Failed';
  if (status === 'refunded') return 'Refunded';
  return 'Pending';
}

export function CheckoutPage() {
  const {
    cart,
    cartTotals,
    clearCart,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    customerToken,
    customerProfile,
    setCustomerSession,
    settings,
    navigate,
    pushToast,
    refreshCustomerAccount,
    refreshStore,
  } = useStore();

  const [minecraftUsername, setMinecraftUsername] = useState(
    customerProfile?.minecraftUsername || ''
  );
  const [platform, setPlatform] = useState<MinecraftPlatform>(
    customerProfile?.platform || 'Java'
  );
  const [email, setEmail] = useState(customerProfile?.email || '');
  const [paymentMethod, setPaymentMethod] = useState<string>(
    settings.upiEnabled
      ? 'Manual UPI QR'
      : settings.supportedPaymentMethods[0] || ''
  );
  const [upiTransactionRef, setUpiTransactionRef] = useState('');
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState('');
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshingOrder, setRefreshingOrder] = useState(false);
  const [formError, setFormError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<{
    order: Order;
    invoice: Invoice;
    gatewayConfigured: boolean;
    notifications?: CustomerNotification[];
  } | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  useEffect(() => {
    if (customerProfile) {
      if (!minecraftUsername) setMinecraftUsername(customerProfile.minecraftUsername);
      if (!email) setEmail(customerProfile.email);
    }
  }, [customerProfile, minecraftUsername, email]);

  useEffect(() => {
    if (
      settings.upiEnabled &&
      (!paymentMethod ||
        (!settings.supportedPaymentMethods.includes(paymentMethod) &&
          paymentMethod !== 'Manual UPI QR'))
    ) {
      setPaymentMethod('Manual UPI QR');
    } else if (
      !settings.upiEnabled &&
      paymentMethod === 'Manual UPI QR'
    ) {
      setPaymentMethod(settings.supportedPaymentMethods[0] || '');
    }
  }, [settings.upiEnabled, settings.supportedPaymentMethods, paymentMethod]);

  const isManualUpi = paymentMethod === 'Manual UPI QR';
  const hasAnyPaymentMethod = settings.upiEnabled || settings.paymentProviderConfigured;

  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState('');

  const handleGoogleCheckoutSignIn = async () => {
    setGoogleAuthError('');
    setGoogleSigningIn(true);
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await credential.user.getIdToken();
      const response = await fetch('/api/auth/firebase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ platform }),
      });
      const data = await response.json();
      if (!response.ok) {
        setGoogleAuthError(data.error || 'Google sign-in failed. Please try again.');
        return;
      }
      setCustomerSession(idToken, data.user);
      if (data.user.email) setEmail(data.user.email);
      if (data.user.minecraftUsername) setMinecraftUsername(data.user.minecraftUsername);
      pushToast('Google account connected. You can now complete checkout.', 'success');
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setGoogleAuthError('Google sign-in could not be completed. Please try again.');
      }
    } finally {
      setGoogleSigningIn(false);
    }
  };

  const handleCopyUpiId = async () => {
    if (!settings.upiId) return;
    try {
      await navigator.clipboard.writeText(settings.upiId);
      setCopiedUpi(true);
      pushToast(`Copied UPI ID: ${settings.upiId}`, 'success');
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      pushToast('Select and copy the UPI ID manually.', 'info');
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setApplyingCoupon(true);
    try {
      const res = await applyCoupon(couponInput, {
        email: email.trim() || undefined,
        minecraftUsername: minecraftUsername.trim() || undefined,
      });
      if (!res.ok) {
        setCouponError(res.error || 'Invalid or already redeemed coupon code.');
      } else {
        setCouponInput('');
      }
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleScreenshotUpload = async (file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      setFormError('Payment screenshot must be under 2 MB (PNG, JPG, or WEBP).');
      return;
    }
    setFormError('');
    setUploadingScreenshot(true);
    try {
      const reader = new FileReader();
      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Read error'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/checkout/screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base64Data }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Failed to upload screenshot.');
        return;
      }
      setPaymentScreenshotUrl(data.url);
      pushToast('Payment screenshot attached.', 'success');
    } catch {
      setFormError('Could not upload screenshot. You may still submit with your UTR.');
    } finally {
      setUploadingScreenshot(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!customerToken || !customerProfile) {
      setFormError('Please sign in with Google before submitting your payment.');
      return;
    }

    const mcCheck = validateMinecraftUsername(minecraftUsername, platform);
    if (!mcCheck.valid) {
      setFormError(mcCheck.error || 'Invalid Minecraft username.');
      return;
    }
    if (!validateEmail(email)) {
      setFormError('Please enter a valid email address for your receipt and invoice.');
      return;
    }
    if (cart.length === 0) {
      setFormError('Your cart is empty.');
      return;
    }

    if (isManualUpi) {
      if (!settings.upiEnabled) {
        setFormError('Manual UPI payments are currently disabled.');
        return;
      }
      const utrCheck = validateUpiReference(upiTransactionRef);
      if (!utrCheck.valid) {
        setFormError(utrCheck.error || 'Enter a valid UPI Transaction Reference ID (UTR).');
        return;
      }
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (customerToken) {
        headers.Authorization = `Bearer ${customerToken}`;
      }

      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          minecraftUsername: mcCheck.normalized,
          platform,
          email: email.trim().toLowerCase(),
          paymentMethod: paymentMethod || (settings.upiEnabled ? 'Manual UPI QR' : 'PayNow'),
          upiTransactionRef: isManualUpi ? upiTransactionRef.trim() : undefined,
          paymentScreenshotUrl:
            isManualUpi && paymentScreenshotUrl ? paymentScreenshotUrl : undefined,
          couponCode: appliedCoupon || undefined,
          items: cart.map((item) => ({
            itemType: item.itemType,
            productId: item.productId,
            bundleId: item.bundleId,
            duration: item.duration,
            gamemode: item.gamemode,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Checkout failed.');
        return;
      }

      setCreatedOrder(data);
      clearCart();
      if (customerToken) {
        await refreshCustomerAccount();
      }
      pushToast(`Order ${data.order.id} submitted (${formatPaymentLabel(data.order.paymentStatus)}).`, 'success');
    } catch {
      setFormError('Network error while creating checkout order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshOrderStatus = async () => {
    if (!createdOrder) return;
    setRefreshingOrder(true);
    try {
      const headers: Record<string, string> = {};
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;
      const res = await fetch(
        `/api/orders/${encodeURIComponent(createdOrder.order.id)}?email=${encodeURIComponent(
          createdOrder.order.email
        )}`,
        { headers }
      );
      if (!res.ok) return;
      const data = await res.json();
      setCreatedOrder((prev) =>
        prev
          ? {
              ...prev,
              order: data.order,
              invoice: data.invoice || prev.invoice,
              notifications: data.notifications || [],
            }
          : prev
      );
      if (customerToken) {
        await refreshCustomerAccount();
      }
      pushToast(`Status refreshed: ${formatPaymentLabel(data.order.paymentStatus)}`, 'info');
    } finally {
      setRefreshingOrder(false);
    }
  };

  if (createdOrder) {
    const { order, invoice, gatewayConfigured, notifications } = createdOrder;
    const isPaid = order.paymentStatus === 'paid';
    const isFailed = order.paymentStatus === 'failed';
    const isManualOrder = order.paymentMethodLabel === 'Manual UPI QR';

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="rounded-2xl bg-[#111519] border border-white/10 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#151A1F] border border-white/10 flex items-center justify-center shrink-0">
                {isPaid ? (
                  <CheckCircle2 className="w-6 h-6 text-[#45C878]" />
                ) : isFailed ? (
                  <AlertTriangle className="w-6 h-6 text-[#EF5350]" />
                ) : (
                  <Clock className="w-6 h-6 text-[#F0A52B]" />
                )}
              </div>
              <div>
                <p className="text-xs font-mono text-[#FFCA66] uppercase tracking-wider">
                  Order ID: {order.id}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                  {isPaid
                    ? 'Payment Verified & Delivered'
                    : isFailed
                    ? 'Payment Verification Declined'
                    : 'Order Submitted — Pending Verification'}
                </h1>
                <p className="text-sm text-[#A5ADB5] mt-1">
                  {isPaid
                    ? `Verified by ${order.verifiedByAdmin || 'EmberCube Staff'}. Your rewards for ${order.minecraftUsername} are active.`
                    : isFailed
                    ? order.rejectionReason ||
                      'We could not verify this transaction against our UPI records.'
                    : isManualOrder
                    ? 'Your UPI Transaction Reference ID has been queued for manual verification against our UPI account records. Delivery activates automatically once an admin verifies receipt.'
                    : gatewayConfigured
                    ? 'Complete payment via the configured PayNow session.'
                    : 'This order remains pending until payment verification completes.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRefreshOrderStatus}
              disabled={refreshingOrder}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-xs font-semibold text-white shrink-0 self-start cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#F0A52B] ${
                  refreshingOrder ? 'animate-spin' : ''
                }`}
              />
              <span>Refresh Status</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-[#0B0D0F] border border-white/10 text-sm">
            <div>
              <p className="text-xs text-[#A5ADB5]">Player</p>
              <p className="font-semibold text-white mt-0.5">
                {order.minecraftUsername} ({order.platform})
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A5ADB5]">Payment Status</p>
              <p
                className={`font-mono font-semibold uppercase mt-0.5 text-xs ${
                  isPaid
                    ? 'text-[#45C878]'
                    : isFailed
                    ? 'text-[#EF5350]'
                    : 'text-[#FFCA66]'
                }`}
              >
                {formatPaymentLabel(order.paymentStatus)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A5ADB5]">Delivery Status</p>
              <p className="font-mono font-semibold text-white uppercase mt-0.5 text-xs">
                {order.deliveryStatus}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A5ADB5]">UPI UTR / Ref</p>
              <p className="font-mono font-semibold text-white mt-0.5 text-xs break-all">
                {order.upiTransactionRef || order.paymentReference || 'N/A'}
              </p>
            </div>
          </div>

          {order.paymentScreenshotUrl && (
            <div className="p-4 rounded-xl bg-[#0B0D0F] border border-white/10 flex items-center gap-4">
              <img
                src={order.paymentScreenshotUrl}
                alt="Submitted UPI payment proof"
                className="w-16 h-16 rounded-lg object-cover border border-white/15"
              />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-white">Payment Screenshot Attached</p>
                <p className="text-[#A5ADB5]">
                  Stored for staff review alongside your UTR ({order.upiTransactionRef}).
                </p>
              </div>
            </div>
          )}

          {notifications && notifications.length > 0 && (
            <div className="space-y-2">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-3.5 rounded-xl border text-xs ${
                    notif.type === 'payment_rejected' || notif.type === 'delivery_failed'
                      ? 'bg-[#EF5350]/10 border-[#EF5350]/40 text-white'
                      : 'bg-[#45C878]/10 border-[#45C878]/40 text-white'
                  }`}
                >
                  <p className="font-semibold">{notif.title}</p>
                  <p className="text-[#A5ADB5] mt-0.5">{notif.message}</p>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <h2 className="font-display text-base font-bold text-white">
              Purchased Items
            </h2>
            <div className="divide-y divide-white/10 rounded-xl bg-[#151A1F] border border-white/10">
              {order.items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {item.quantity}x {item.name}
                    </p>
                    <p className="text-xs text-[#A5ADB5]">
                      {item.categoryLabel}
                      {item.gamemode ? ` · ${item.gamemode}` : ''}
                      {item.duration ? ` · ${item.duration}` : ''}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-[#FFCA66] tabular-nums">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
            <div>
              <p className="text-xs text-[#A5ADB5]">Exact Order Total</p>
              <p className="font-mono text-2xl font-bold text-[#FFCA66] tabular-nums">
                {formatINR(order.totalAmount)}
              </p>
              {order.couponCode && (
                <p className="text-xs text-[#45C878] mt-1 font-mono">
                  Coupon {order.couponCode} applied (-{formatINR(order.couponDiscount || 0)})
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setViewingInvoice(invoice)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-sm font-semibold text-white cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#F0A52B]" />
                <span>View Invoice ({invoice.invoiceNumber})</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/store/ranks')}
                className="px-4 py-2.5 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-sm font-semibold cursor-pointer"
              >
                Return to Store
              </button>
            </div>
          </div>
        </div>

        <InvoiceModal invoice={viewingInvoice} onClose={() => setViewingInvoice(null)} />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <button
        type="button"
        onClick={() => navigate('/store/ranks')}
        className="inline-flex items-center gap-2 text-sm text-[#A5ADB5] hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Continue Shopping</span>
      </button>

      <div>
        <h1 className="font-display text-3xl font-extrabold text-white">Checkout</h1>
        <p className="text-sm text-[#A5ADB5] mt-1">
          Enter your Minecraft username, review the exact INR total, and submit your UPI payment reference for verification.
        </p>
      </div>

      {cart.length === 0 ? (
        <div className="rounded-2xl bg-[#111519] border border-white/10 p-12 text-center space-y-4">
          <p className="font-display text-lg font-bold text-white">Your cart is empty</p>
          <p className="text-sm text-[#A5ADB5]">
            Add a rank, crate key, or bundle offer before checking out.
          </p>
          <button
            type="button"
            onClick={() => navigate('/store/ranks')}
            className="px-5 py-2.5 rounded-xl bg-[#F0A52B] text-[#0B0D0F] text-sm font-semibold cursor-pointer"
          >
            Browse Ranks
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Player & Payment Form */}
          <form
            onSubmit={handleCheckoutSubmit}
            className="lg:col-span-7 rounded-2xl bg-[#111519] border border-white/10 p-6 sm:p-8 space-y-6"
          >
            <section className="rounded-xl border border-[#F0A52B]/25 bg-[#0B0D0F] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-white">Sign in to continue</h2>
                  <p className="text-xs text-[#A5ADB5] mt-1">
                    A Google account is required to place an order and track its support ticket.
                  </p>
                </div>
                {customerToken && customerProfile ? (
                  <span className="shrink-0 inline-flex items-center gap-1.5 text-xs text-[#45C878]">
                    <CheckCircle2 className="w-4 h-4" /> Signed in
                  </span>
                ) : null}
              </div>
              {customerToken && customerProfile ? (
                <p className="text-xs text-[#A5ADB5]">Signed in as <span className="text-white font-semibold">{customerProfile.email}</span></p>
              ) : (
                <button
                  type="button"
                  disabled={googleSigningIn}
                  onClick={() => void handleGoogleCheckoutSignIn()}
                  className="w-full py-3 rounded-xl bg-white hover:bg-[#F3F4F6] disabled:opacity-60 text-[#0B0D0F] font-bold text-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/>
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/>
                  </svg>
                  <span>{googleSigningIn ? 'Connecting Google...' : 'Continue with Google'}</span>
                </button>
              )}
              {googleAuthError && <p className="text-xs text-[#EF5350]">{googleAuthError}</p>}
            </section>
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-white">
                1. Player Delivery Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="checkout-mc-username"
                    className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
                  >
                    Minecraft Username
                  </label>
                  <input
                    id="checkout-mc-username"
                    type="text"
                    required
                    value={minecraftUsername}
                    onChange={(e) => setMinecraftUsername(e.target.value)}
                    placeholder={platform === 'Bedrock' ? '.BedrockName' : 'Steve_99'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white placeholder:text-[#A5ADB5]/50 focus:outline-none focus:border-[#F0A52B]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#A5ADB5] mb-1.5">
                    Minecraft Edition
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Java', 'Bedrock'] as MinecraftPlatform[]).map((ed) => (
                      <button
                        key={ed}
                        type="button"
                        onClick={() => setPlatform(ed)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          platform === ed
                            ? 'bg-[#F0A52B] border-[#F0A52B] text-[#0B0D0F]'
                            : 'bg-[#0B0D0F] border-white/15 text-[#A5ADB5] hover:text-white'
                        }`}
                      >
                        {ed}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="checkout-email"
                  className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
                >
                  Receipt &amp; Verification Email Address
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="player@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white placeholder:text-[#A5ADB5]/50 focus:outline-none focus:border-[#F0A52B]"
                />
              </div>
            </div>

            <div className="pt-5 border-t border-white/10 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  2. Payment Verification
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#A5ADB5]">
                  <Lock className="w-3.5 h-3.5 text-[#45C878]" />
                  <span>Admin Verified</span>
                </span>
              </div>

              {!hasAnyPaymentMethod ? (
                <div className="p-4 rounded-xl bg-[#EF5350]/10 border border-[#EF5350]/35 text-xs text-[#EF5350] space-y-1">
                  <p className="font-semibold">Payments Temporarily Disabled</p>
                  <p>
                    Manual UPI and gateway payments are currently disabled by store administrators. Please check back soon or contact support.
                  </p>
                </div>
              ) : (
                <>
                  {settings.supportedPaymentMethods.length > 1 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {settings.supportedPaymentMethods.map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                            paymentMethod === method
                              ? 'bg-[#151A1F] border-[#F0A52B] text-white'
                              : 'bg-[#0B0D0F] border-white/10 text-[#A5ADB5]'
                          }`}
                        >
                          {method === 'Manual UPI QR' ? (
                            <QrCode className="w-4 h-4 text-[#F0A52B]" />
                          ) : (
                            <CreditCard className="w-4 h-4 text-[#F0A52B]" />
                          )}
                          <span className="text-sm font-semibold">{method}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {isManualUpi && settings.upiEnabled ? (
                    <div className="space-y-5">
                      {/* Manual UPI QR Card */}
                      <div className="rounded-2xl bg-[#0B0D0F] border border-[#F0A52B]/30 p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                        <div className="sm:col-span-4 flex flex-col items-center">
                          <div className="bg-white p-2 rounded-xl shadow-lg w-full max-w-[175px]">
                            <img
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(`upi://pay?pa=${settings.upiId}&pn=${settings.upiAccountName}&am=${cartTotals.finalTotal.toFixed(2)}&cu=INR&tn=EmberCube`)}`}
                              alt="EmberCube UPI payment QR code for the exact order amount"
                              className="w-full h-auto rounded-lg object-contain"
                            />
                          </div>
                          {settings.upiAccountName && (
                            <span className="text-[11px] text-[#A5ADB5] mt-2 text-center">
                              Account: <strong className="text-white">{settings.upiAccountName}</strong>
                            </span>
                          )}
                        </div>

                        <div className="sm:col-span-8 space-y-3.5 min-w-0">
                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-[#A5ADB5]">
                              Exact Amount to Pay
                            </p>
                            <p
                              data-testid="upi-exact-amount"
                              className="font-mono text-2xl font-extrabold text-[#FFCA66] tabular-nums"
                            >
                              {formatINR(cartTotals.finalTotal)}
                            </p>
                          </div>

                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-[#A5ADB5] mb-1">
                              UPI ID
                            </p>
                            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                              <code
                                data-testid="checkout-upi-id"
                                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#151A1F] border border-white/10 font-mono text-[11px] sm:text-xs text-white select-all break-all"
                              >
                                {settings.upiId}
                              </code>
                              <button
                                type="button"
                                onClick={handleCopyUpiId}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-xs font-semibold text-[#FFCA66] shrink-0 cursor-pointer"
                              >
                                {copiedUpi ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-[#45C878]" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          <p className="text-xs text-[#A5ADB5] leading-relaxed">
                            {settings.upiInstructions}
                          </p>
                        </div>
                      </div>

                      {/* UTR Input + Optional Screenshot */}
                      <div className="space-y-4">
                        <div>
                          <label
                            htmlFor="checkout-upi-utr"
                            className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
                          >
                            UPI Transaction Reference ID / UTR <span className="text-[#F0A52B]">*</span>
                          </label>
                          <input
                            id="checkout-upi-utr"
                            type="text"
                            required
                            value={upiTransactionRef}
                            onChange={(e) => setUpiTransactionRef(e.target.value)}
                            placeholder="e.g., 418592038471 or T260803124598"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm font-mono text-white placeholder:text-[#A5ADB5]/50 focus:outline-none focus:border-[#F0A52B]"
                          />
                          <p className="text-[11px] text-[#A5ADB5] mt-1">
                            Find the 12-digit UTR / UPI Ref No. inside GPay, PhonePe, Paytm, or your bank app after paying.
                          </p>
                        </div>

                        <div>
                          <span className="block text-xs font-medium text-[#A5ADB5] mb-1.5">
                            Payment Screenshot (Optional, PNG/JPG/WEBP max 2 MB)
                          </span>
                          {paymentScreenshotUrl ? (
                            <div className="p-3 rounded-xl bg-[#0B0D0F] border border-white/15 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={paymentScreenshotUrl}
                                  alt="Uploaded UPI screenshot preview"
                                  className="w-12 h-12 rounded-lg object-cover border border-white/15 shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#45C878]">
                                    Screenshot uploaded
                                  </p>
                                  <p className="text-[11px] text-[#A5ADB5] truncate">
                                    Attached for manual staff inspection
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setPaymentScreenshotUrl('')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#151A1F] border border-white/10 text-xs text-[#EF5350] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove</span>
                              </button>
                            </div>
                          ) : (
                            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0B0D0F] hover:bg-[#151A1F] border border-dashed border-white/20 text-xs text-[#A5ADB5] hover:text-white cursor-pointer transition-colors">
                              <ImagePlus className="w-4 h-4 text-[#F0A52B]" />
                              <span>
                                {uploadingScreenshot
                                  ? 'Uploading screenshot...'
                                  : 'Upload UPI payment screenshot (optional)'}
                              </span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                disabled={uploadingScreenshot}
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleScreenshotUpload(f);
                                }}
                              />
                            </label>
                          )}
                        </div>

                        <div className="p-3.5 rounded-xl bg-[#F0A52B]/10 border border-[#F0A52B]/30 flex items-start gap-2.5 text-xs text-[#FFCA66]">
                          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>
                            Every UPI transaction is verified manually against our bank/UPI account records before ranks or crate keys are delivered. Duplicate UTR submissions are blocked.
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-[#EF5350]/10 border border-[#EF5350]/40 text-xs text-[#EF5350]"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || uploadingScreenshot || !hasAnyPaymentMethod || !customerToken}
              className="w-full py-3.5 px-6 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] disabled:opacity-50 text-[#0B0D0F] font-bold text-sm transition-colors cursor-pointer"
            >
              {!customerToken
                ? 'Sign in with Google to continue'
                : submitting
                ? 'Submitting Order...'
                : isManualUpi
                ? `Submit UPI Payment for Verification · ${formatINR(cartTotals.finalTotal)}`
                : `Proceed to Pay ${formatINR(cartTotals.finalTotal)}`}
            </button>

            <p className="flex items-center justify-center gap-2 text-xs text-[#A5ADB5] text-center">
              <ShieldCheck className="w-4 h-4 text-[#45C878] shrink-0" />
              <span>
                Totals are verified server-side in INR. Checkout constitutes agreement to our{' '}
                <button
                  type="button"
                  onClick={() => navigate('/terms')}
                  className="text-[#FFCA66] hover:underline cursor-pointer"
                >
                  Terms of Service
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => navigate('/rules')}
                  className="text-[#FFCA66] hover:underline cursor-pointer"
                >
                  Server Rules
                </button>
                .
              </span>
            </p>
          </form>

          {/* Right Order Summary */}
          <aside className="lg:col-span-5 rounded-2xl bg-[#151A1F] border border-white/10 p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-white">Order Summary</h2>

            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-[#0B0D0F] border border-white/10 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {item.quantity}x {item.name}
                      </p>
                      <p className="text-xs text-[#A5ADB5]">
                        {item.categoryLabel}
                        {item.gamemode ? ` · ${item.gamemode}` : ''}
                        {item.duration ? ` · ${item.duration}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#FFCA66] tabular-nums">
                      {formatINR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                  {item.categoryLabel === 'Ranks' && (
                    <RankPrefixPreview
                      rankName={item.name}
                      prefixTextureUrl={item.prefixTextureUrl}
                      prefixTagText={item.prefixTagText}
                      prefixColors={item.prefixColors}
                      size="sm"
                      samplePlayer={minecraftUsername || 'Player'}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Coupon Code Section */}
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="checkout-coupon-input"
                  className="text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <Tag className="w-3.5 h-3.5 text-[#F0A52B]" />
                  <span>Coupon Code</span>
                </label>
                <span className="text-[11px] text-[#A5ADB5]">One-time redeem</span>
              </div>

              {cartTotals.couponCode ? (
                <div className="p-3 rounded-xl bg-[#45C878]/10 border border-[#45C878]/35 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-bold text-[#45C878]">
                      {cartTotals.couponCode} · 20% OFF APPLIED
                    </p>
                    <p className="text-[11px] text-[#A5ADB5]">
                      Saving {formatINR(cartTotals.couponDiscount)} on this order
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      removeCoupon();
                      setCouponError('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0D0F] border border-white/10 text-xs text-[#A5ADB5] hover:text-white cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    id="checkout-coupon-input"
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError('');
                    }}
                    placeholder="Enter code (e.g. EMBER20)"
                    className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-xs font-mono text-white placeholder:text-[#A5ADB5]/50 focus:outline-none focus:border-[#F0A52B]"
                  />
                  <button
                    type="submit"
                    disabled={applyingCoupon || !couponInput.trim()}
                    className="px-4 py-2.5 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] disabled:opacity-50 text-[#0B0D0F] text-xs font-bold cursor-pointer shrink-0"
                  >
                    {applyingCoupon ? 'Checking...' : 'Apply'}
                  </button>
                </form>
              )}

              {couponError && (
                <p className="text-xs text-[#EF5350]" role="alert">
                  {couponError}
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2 text-sm">
              <div className="flex justify-between text-[#A5ADB5]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-white">
                  {formatINR(cartTotals.subtotalBeforeDiscount)}
                </span>
              </div>
              {cartTotals.itemDiscountTotal > 0 && (
                <div className="flex justify-between text-[#45C878]">
                  <span>Product Savings</span>
                  <span className="font-mono tabular-nums">
                    -{formatINR(cartTotals.itemDiscountTotal)}
                  </span>
                </div>
              )}
              {cartTotals.couponDiscount > 0 && cartTotals.couponCode && (
                <div className="flex justify-between text-[#45C878]">
                  <span>Coupon ({cartTotals.couponCode} · 20% OFF)</span>
                  <span className="font-mono tabular-nums">
                    -{formatINR(cartTotals.couponDiscount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold text-white pt-3 border-t border-white/10">
                <span>Total (INR)</span>
                <span className="font-mono tabular-nums text-[#FFCA66]">
                  {formatINR(cartTotals.finalTotal)}
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

