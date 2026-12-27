import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Clock,
  FileText,
  LifeBuoy,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  Gamepad2,
  ShieldCheck,
  ArrowRight,
  LogOut,
  PackageCheck,
  Save,
  UserCheck,
} from 'lucide-react';
import type { Invoice, MinecraftPlatform } from '../types/store';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/storeLogic';
import { InvoiceModal } from '../components/InvoiceModal';

function formatAuthProvider(provider?: string): string {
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
  const [authNotice, setAuthNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);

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
      <div className="relative min-h-[calc(100vh-150px)] flex items-center justify-center overflow-hidden px-4 py-12 sm:py-16">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#F0A52B]/[0.07] blur-3xl" />
          <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-[#E87924]/[0.05] blur-3xl" />
          <div className="absolute inset-0 opacity-[0.16] ember-grid-bg" />
        </div>

        <div className="relative w-full max-w-[460px]">
          <div className="mb-5 flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.28em] text-[#A5ADB5]">
            <span className="h-[3px] w-7 rounded-full bg-[#F0A52B]" />
            One EmberCube Account
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#F0A52B]/20 bg-[#111519]/95 shadow-[0_24px_90px_rgba(0,0,0,0.55)] backdrop-blur">
            <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#F0A52B] to-transparent" />
            <div className="space-y-6 p-6 sm:p-8">
              <div className="space-y-2">
                <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#F0A52B]/25 bg-[#F0A52B]/10">
                  <ShieldCheck className="h-5 w-5 text-[#FFCA66]" />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#F0A52B]">
                  {mode === 'login' ? 'Welcome back, player' : 'Join the community'}
                </p>
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-[34px]">
                  {mode === 'login' ? 'SIGN IN TO' : 'CREATE YOUR'}{' '}
                  <span className="text-[#F0A52B]">EMBERCUBE</span>
                </h1>
                <p className="max-w-sm text-sm leading-6 text-[#A5ADB5]">
                  {mode === 'login'
                    ? 'One account for your store purchases, player profile and support tickets.'
                    : 'Create your account to manage purchases, link your Minecraft username and contact support.'}
                </p>
              </div>

              <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-[#0B0D0F] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  className={`rounded-lg py-2.5 text-xs font-bold transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#F0A52B] text-[#111519] shadow-[0_3px_14px_rgba(240,165,43,0.18)]'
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
                    setAuthNotice('');
                  }}
                  className={`rounded-lg py-2.5 text-xs font-bold transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#F0A52B] text-[#111519] shadow-[0_3px_14px_rgba(240,165,43,0.18)]'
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
                      <label htmlFor="acc-mc-user" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A5ADB5]">
                        Minecraft Username
                      </label>
                      <div className="relative">
                        <Gamepad2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77818B]" />
                        <input
                          id="acc-mc-user"
                          type="text"
                          required
                          value={mcUsername}
                          onChange={(e) => setMcUsername(e.target.value)}
                          placeholder="Your in-game username"
                          className="w-full rounded-xl border border-white/10 bg-[#090B0D] py-3 pl-10 pr-3.5 text-sm text-white outline-none transition-colors placeholder:text-[#59616A] focus:border-[#F0A52B]/70 focus:ring-2 focus:ring-[#F0A52B]/10"
                        />
                      </div>
                    </div>
                    <div>
                      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A5ADB5]">Minecraft Edition</span>
                      <div className="grid grid-cols-2 gap-2">
                        {(['Java', 'Bedrock'] as MinecraftPlatform[]).map((ed) => (
                          <button
                            key={ed}
                            type="button"
                            onClick={() => setPlatform(ed)}
                            className={`rounded-xl border py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                              platform === ed
                                ? 'border-[#F0A52B]/70 bg-[#F0A52B]/10 text-[#FFCA66]'
                                : 'border-white/10 bg-[#090B0D] text-[#A5ADB5] hover:border-white/20 hover:text-white'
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
                  <label htmlFor="acc-email" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A5ADB5]">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77818B]" />
                    <input
                      id="acc-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-white/10 bg-[#090B0D] py-3 pl-10 pr-3.5 text-sm text-white outline-none transition-colors placeholder:text-[#59616A] focus:border-[#F0A52B]/70 focus:ring-2 focus:ring-[#F0A52B]/10"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <label htmlFor="acc-password" className="block text-[11px] font-semibold uppercase tracking-wider text-[#A5ADB5]">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => setAuthNotice('Password recovery will be available after the backend is configured.')}
                        className="text-[11px] font-semibold text-[#FFCA66] transition-colors hover:text-white cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77818B]" />
                    <input
                      id="acc-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                      className="w-full rounded-xl border border-white/10 bg-[#090B0D] py-3 pl-10 pr-11 text-sm text-white outline-none transition-colors placeholder:text-[#59616A] focus:border-[#F0A52B]/70 focus:ring-2 focus:ring-[#F0A52B]/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77818B] transition-colors hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {mode === 'register' && (
                    <p className="mt-1.5 text-[11px] text-[#77818B]">Use at least 8 characters for your password.</p>
                  )}
                </div>

                {authError && (
                  <div role="alert" className="rounded-xl border border-[#EF5350]/30 bg-[#EF5350]/10 p-3 text-xs text-[#FF8A80]">
                    {authError}
                  </div>
                )}
                {authNotice && (
                  <div role="status" className="rounded-xl border border-[#F0A52B]/25 bg-[#F0A52B]/[0.08] p-3 text-xs leading-5 text-[#FFCA66]">
                    {authNotice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#FFCA66] to-[#E99A20] py-3.5 text-sm font-extrabold text-[#17120A] shadow-[0_6px_22px_rgba(240,165,43,0.18)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting
                    ? 'PLEASE WAIT...'
                    : mode === 'login'
                    ? 'SIGN IN'
                    : 'CREATE ACCOUNT'}
                  {!submitting && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
                </button>
              </form>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#69737D]">or continue with</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <button
                type="button"
                onClick={() => setAuthNotice('Google sign-in is ready for backend integration. Connect your Google provider to enable authentication.')}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-[#171C21] py-3 text-sm font-semibold text-white transition-all hover:border-[#F0A52B]/45 hover:bg-[#1D242A] cursor-pointer"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[13px] font-extrabold leading-none">
                  <span className="bg-gradient-to-br from-[#4285F4] via-[#34A853] to-[#EA4335] bg-clip-text text-transparent">G</span>
                </span>
                Continue with Google
              </button>

              <p className="text-center text-[11px] leading-5 text-[#77818B]">
                By continuing, you agree to EmberCube&apos;s store terms and policies.
                <br />
                Your Minecraft username is used for in-game delivery.
              </p>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[#77818B]">
            Need help with your account?{' '}
            <button type="button" onClick={() => navigate('/support')} className="font-semibold text-[#FFCA66] hover:text-white cursor-pointer">
              Contact support
            </button>
          </p>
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
