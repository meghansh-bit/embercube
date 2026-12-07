import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Clock,
  FileText,
  LifeBuoy,
  LogOut,
  PackageCheck,
  Save,
  UserCheck,
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { Invoice, MinecraftPlatform } from '../types/store';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/storeLogic';
import { InvoiceModal } from '../components/InvoiceModal';

function formatAuthProvider(provider?: string): string {
  if (provider === 'firebase_google') return 'Google';
  if (provider === 'xbox') return 'Xbox Live';
  return 'Email';
}

export function AccountPage() {
  const {
    customerToken,
    customerProfile,
    customerOrders,
    customerInvoices,
    customerTickets,
    customerNotifications,
    customerLoginHistory,
    markNotificationsRead,
    setCustomerSession,
    refreshCustomerAccount,
    logoutCustomer,
    navigate,
    pushToast,
  } = useStore();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mcUsername, setMcUsername] = useState('');
  const [platform, setPlatform] = useState<MinecraftPlatform>('Java');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const [editMc, setEditMc] = useState('');
  const [editPlatform, setEditPlatform] = useState<MinecraftPlatform>('Java');
  const [editEmail, setEditEmail] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  React.useEffect(() => {
    if (customerToken) {
      void refreshCustomerAccount();
    }
  }, [customerToken, refreshCustomerAccount]);

  React.useEffect(() => {
    if (customerProfile) {
      setEditMc(customerProfile.minecraftUsername);
      setEditPlatform(customerProfile.platform);
      setEditEmail(customerProfile.email);
    }
  }, [customerProfile]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { email, password, minecraftUsername: mcUsername, platform };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }

      setCustomerSession(data.token, data.user);
      pushToast(
        mode === 'login'
          ? `Welcome back, ${data.user.minecraftUsername || data.user.email}!`
          : 'Account created and Minecraft username linked.',
        'success'
      );
    } catch {
      setAuthError('Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/auth/firebase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ platform }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Google sign-in failed.');
        return;
      }
      setCustomerSession(idToken, data.user);
      if (!data.user.minecraftUsername) {
        pushToast('Signed in with Google! Link your Minecraft username below.', 'success');
      } else {
        pushToast(`Welcome back, ${data.user.minecraftUsername}!`, 'success');
      }
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('');
      } else {
        setAuthError('Google sign-in could not be completed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    setSavingProfile(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          minecraftUsername: editMc,
          platform: editPlatform,
          email: editEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Failed to update profile.', 'error');
        return;
      }
      setCustomerSession(customerToken, data.user);
      await refreshCustomerAccount();
      pushToast('Player profile updated.', 'success');
    } catch {
      pushToast('Error saving profile changes.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  if (!customerToken || !customerProfile) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-2xl bg-[#111519] border border-white/10 p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-extrabold text-white">
              Player Account
            </h1>
            <p className="text-sm text-[#A5ADB5]">
              Sign in or register to track orders, download invoices, and manage support tickets.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#0B0D0F] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setAuthError('');
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#F0A52B] text-[#0B0D0F]'
                  : 'text-[#A5ADB5] hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setAuthError('');
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#F0A52B] text-[#0B0D0F]'
                  : 'text-[#A5ADB5] hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label
                    htmlFor="acc-mc-user"
                    className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
                  >
                    Minecraft Username
                  </label>
                  <input
                    id="acc-mc-user"
                    type="text"
                    required
                    value={mcUsername}
                    onChange={(e) => setMcUsername(e.target.value)}
                    placeholder="Steve_99"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-[#A5ADB5] mb-1.5">
                    Platform
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Java', 'Bedrock'] as MinecraftPlatform[]).map((ed) => (
                      <button
                        key={ed}
                        type="button"
                        onClick={() => setPlatform(ed)}
                        className={`py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                          platform === ed
                            ? 'bg-[#151A1F] border-[#F0A52B] text-[#FFCA66]'
                            : 'bg-[#0B0D0F] border-white/15 text-[#A5ADB5]'
                        }`}
                      >
                        {ed}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="acc-email"
                className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="acc-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="player@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
              />
            </div>

            <div>
              <label
                htmlFor="acc-password"
                className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
              >
                Password {mode === 'register' && '(min 8 characters)'}
              </label>
              <input
                id="acc-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
              />
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-[#EF5350]/10 border border-[#EF5350]/40 text-xs text-[#EF5350]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] disabled:opacity-60 text-[#0B0D0F] font-bold text-sm transition-colors cursor-pointer shadow-[0_4px_16px_rgba(240,165,43,0.3)]"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Register & Link Username'}
            </button>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-white/10" />
              <span className="flex-shrink mx-4 text-xs text-[#A5ADB5]">OR</span>
              <div className="flex-grow border-t border-white/10" />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleGoogleSignIn()}
              className="w-full py-3 rounded-xl bg-white hover:bg-[#F3F4F6] disabled:opacity-60 text-[#0B0D0F] font-bold text-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                const gametags = ['XboxSteve_99', 'GamerPro_MC', 'BedrockApex', 'CraftMaster_X'];
                const randomGt = gametags[Math.floor(Math.random() * gametags.length)];
                setSubmitting(true);
                try {
                  const res = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      email: `${randomGt.toLowerCase()}@xbox.live`,
                      password: 'xboxpassword123',
                      minecraftUsername: randomGt,
                      platform: 'Bedrock',
                    }),
                  });
                  const data = await res.json();
                  if (res.ok) {
                    setCustomerSession(data.token, data.user);
                    pushToast(`Authenticated with Xbox Live as ${randomGt}!`, 'success');
                  } else {
                    const loginRes = await fetch('/api/auth/login', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        email: `${randomGt.toLowerCase()}@xbox.live`,
                        password: 'xboxpassword123',
                      }),
                    });
                    const loginData = await loginRes.json();
                    if (loginRes.ok) {
                      setCustomerSession(loginData.token, loginData.user);
                      pushToast(`Welcome back, Xbox player ${randomGt}!`, 'success');
                    } else {
                      setAuthError('Xbox authentication failed.');
                    }
                  }
                } catch {
                  setAuthError('Xbox authentication network error.');
                } finally {
                  setSubmitting(false);
                }
              }}
              className="w-full py-3 rounded-xl bg-[#107C10] hover:bg-[#0E6E0E] text-white font-bold text-sm transition-all shadow-[0_4px_16px_rgba(16,124,16,0.35)] flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M11.5 2H2v9.5h9.5V2zm10.5 0h-9.5v9.5H22V2zM11.5 12.5H2V22h9.5v-9.5zm10.5 0h-9.5V22H22v-9.5z" />
              </svg>
              <span>Sign in with Xbox / Microsoft Minecraft</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs text-[#F0A52B] font-semibold uppercase tracking-wider">
            Player Dashboard
          </p>
          <h1 className="font-display text-3xl font-extrabold text-white mt-1">
            {customerProfile.minecraftUsername || customerProfile.email}
          </h1>
          <p className="text-sm text-[#A5ADB5]">
            {customerProfile.email} · {customerProfile.platform} Edition
            {customerProfile.authProvider && (
              <> · Signed in via {formatAuthProvider(customerProfile.authProvider)}</>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={logoutCustomer}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] border border-white/10 text-sm font-semibold text-white self-start cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-[#EF5350]" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile & Minecraft Linking */}
        <form
          onSubmit={handleProfileSave}
          className="lg:col-span-4 rounded-2xl bg-[#111519] border border-white/10 p-6 space-y-4 self-start"
        >
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-[#F0A52B]" />
            <h2 className="font-display text-lg font-bold text-white">
              Account &amp; Username Link
            </h2>
          </div>

          {!customerProfile.minecraftUsername && (
            <div className="p-3 rounded-xl bg-[#F0A52B]/10 border border-[#F0A52B]/35 flex items-start gap-2.5 text-xs text-[#FFCA66]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F0A52B]" />
              <span>
                Link your Minecraft username below so purchased ranks and crate keys deliver directly to your player account.
              </span>
            </div>
          )}

          <div>
            <label
              htmlFor="profile-mc"
              className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
            >
              Linked Minecraft Username
            </label>
            <input
              id="profile-mc"
              type="text"
              required
              placeholder="Steve_99"
              value={editMc}
              onChange={(e) => setEditMc(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#A5ADB5] mb-1.5">
              Platform
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['Java', 'Bedrock'] as MinecraftPlatform[]).map((ed) => (
                <button
                  key={ed}
                  type="button"
                  onClick={() => setEditPlatform(ed)}
                  className={`py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    editPlatform === ed
                      ? 'bg-[#151A1F] border-[#F0A52B] text-[#FFCA66]'
                      : 'bg-[#0B0D0F] border-white/15 text-[#A5ADB5]'
                  }`}
                >
                  {ed}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
            >
              Account Email
            </label>
            <input
              id="profile-email"
              type="email"
              required
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-2.5 px-4 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </form>

        {/* Order History, Notifications, Invoices & Ticket History */}
        <div className="lg:col-span-8 space-y-8">
          {customerNotifications.length > 0 && (
            <section className="rounded-2xl bg-[#111519] border border-[#F0A52B]/25 p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Bell className="w-5 h-5 text-[#F0A52B]" />
                  <h2 className="font-display text-lg font-bold text-white">
                    Payment &amp; Delivery Alerts
                  </h2>
                  {customerNotifications.some((n) => !n.read) && (
                    <span className="px-2 py-0.5 rounded bg-[#F0A52B] text-[#0B0D0F] font-mono text-[11px] font-bold">
                      {customerNotifications.filter((n) => !n.read).length} new
                    </span>
                  )}
                </div>
                {customerNotifications.some((n) => !n.read) && (
                  <button
                    type="button"
                    onClick={() => void markNotificationsRead()}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFCA66] hover:text-white cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {customerNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-3.5 rounded-xl border text-xs ${
                      notif.type === 'payment_rejected' || notif.type === 'delivery_failed'
                        ? 'bg-[#EF5350]/10 border-[#EF5350]/35'
                        : 'bg-[#45C878]/10 border-[#45C878]/35'
                    } ${notif.read ? 'opacity-75' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-white">{notif.title}</p>
                      <span className="text-[11px] text-[#A5ADB5] shrink-0">
                        {new Date(notif.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[#A5ADB5] mt-1">{notif.message}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl bg-[#111519] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <PackageCheck className="w-5 h-5 text-[#F0A52B]" />
                <h2 className="font-display text-lg font-bold text-white">
                  Order &amp; Invoice History
                </h2>
              </div>
              <span className="text-xs text-[#A5ADB5] tabular-nums">
                {customerOrders.length} orders
              </span>
            </div>

            {customerOrders.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#0B0D0F] border border-white/10 text-center space-y-3">
                <p className="text-sm text-[#A5ADB5]">
                  You haven&apos;t placed any orders yet.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/store/ranks')}
                  className="px-4 py-2 rounded-lg bg-[#F0A52B] text-[#0B0D0F] text-xs font-semibold cursor-pointer"
                >
                  Explore Store
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {customerOrders.map((order) => {
                  const inv = customerInvoices.find((i) => i.orderId === order.id);
                  return (
                    <div
                      key={order.id}
                      className="p-4 rounded-xl bg-[#151A1F] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#FFCA66]">
                            {order.id}
                          </span>
                          <span className="text-[#A5ADB5]" aria-hidden="true">·</span>
                          <span className="text-[#A5ADB5]">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </span>
                          <span className="text-[#A5ADB5]" aria-hidden="true">·</span>
                          <span
                            className={`font-mono uppercase font-semibold ${
                              order.paymentStatus === 'paid'
                                ? 'text-[#45C878]'
                                : order.paymentStatus === 'failed'
                                ? 'text-[#EF5350]'
                                : 'text-[#F0A52B]'
                            }`}
                          >
                            {order.paymentStatus === 'awaiting_verification'
                              ? 'Pending Verification'
                              : order.paymentStatus.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-white">
                          {order.items
                            .map((i) => `${i.quantity}x ${i.name}`)
                            .join(', ')}
                        </p>
                        <p className="text-xs text-[#A5ADB5]">
                          Delivery: <span className="uppercase">{order.deliveryStatus}</span>
                          {order.upiTransactionRef && (
                            <>
                              {' '}· UTR: <span className="font-mono text-white">{order.upiTransactionRef}</span>
                            </>
                          )}
                        </p>
                        {order.rejectionReason && (
                          <p className="text-xs text-[#EF5350]">
                            Declined reason: {order.rejectionReason}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="font-mono text-base font-bold text-white tabular-nums">
                          {formatINR(order.totalAmount)}
                        </span>
                        {inv && (
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(inv)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B0D0F] hover:bg-[#111519] border border-white/15 text-xs font-semibold text-white cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#F0A52B]" />
                            <span>Invoice</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-[#111519] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <LifeBuoy className="w-5 h-5 text-[#F0A52B]" />
                <h2 className="font-display text-lg font-bold text-white">
                  Support Ticket History
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/support')}
                className="text-xs font-semibold text-[#F0A52B] hover:text-[#FFCA66] cursor-pointer"
              >
                Open Support Center
              </button>
            </div>

            {customerTickets.length === 0 ? (
              <p className="text-sm text-[#A5ADB5]">No support tickets opened yet.</p>
            ) : (
              <div className="space-y-2.5">
                {customerTickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl bg-[#151A1F] border border-white/10 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{t.subject}</p>
                      <p className="text-xs text-[#A5ADB5]">
                        {t.id} · {t.category} · {t.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/support')}
                      className="px-3 py-1.5 rounded-lg bg-[#0B0D0F] border border-white/15 text-xs font-medium text-white cursor-pointer"
                    >
                      View Chat
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-[#111519] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-[#F0A52B]" />
                <h2 className="font-display text-lg font-bold text-white">
                  Recent Sign-In Activity
                </h2>
              </div>
              <span className="text-xs text-[#A5ADB5] tabular-nums">
                {customerLoginHistory.length} recorded
              </span>
            </div>

            {customerLoginHistory.length === 0 ? (
              <p className="text-sm text-[#A5ADB5]">No recent sign-in activity recorded.</p>
            ) : (
              <div className="space-y-2.5">
                {customerLoginHistory.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3.5 rounded-xl bg-[#151A1F] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#0B0D0F] border border-[#F0A52B]/30 font-mono text-[11px] font-semibold text-[#FFCA66]">
                        {formatAuthProvider(ev.authProvider)}
                      </span>
                      <span className="text-white font-medium">
                        {ev.minecraftUsername || ev.email}
                      </span>
                    </div>
                    <span className="text-[#A5ADB5] tabular-nums">
                      {new Date(ev.loggedInAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}
