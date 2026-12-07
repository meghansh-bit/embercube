import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { EmberCubeLogo } from '../EmberCubeLogo';

interface AdminStatusResponse {
  needsBootstrap: boolean;
  envConfigured: boolean;
  configuredEmailHint: string | null;
  authenticated: boolean;
  adminEmail: string | null;
}

export function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const { setAdminSession, navigate, pushToast } = useStore();
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((data: AdminStatusResponse) => {
        setStatus(data);
        if (data.configuredEmailHint) {
          setEmail(data.configuredEmailHint);
        }
      })
      .catch(() => {
        setError('Unable to contact admin authentication service.');
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (status?.needsBootstrap && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = status?.needsBootstrap
        ? '/api/admin/bootstrap'
        : '/api/admin/login';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }

      setAdminSession(data.token, data.admin.email);
      pushToast(
        status?.needsBootstrap
          ? 'Administrator credentials initialized and signed in.'
          : 'Signed in to EmberCube Admin.',
        'success'
      );
      onSuccess();
    } catch {
      setError('Network error during admin authentication.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D0F] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <EmberCubeLogo variant="compact" />
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs text-[#A5ADB5] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store</span>
          </button>
        </div>

        <div className="rounded-2xl bg-[#111519] border border-white/15 p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#151A1F] border border-[#F0A52B]/30 flex items-center justify-center shrink-0">
              {status?.needsBootstrap ? (
                <KeyRound className="w-5 h-5 text-[#F0A52B]" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-[#F0A52B]" />
              )}
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                {status?.needsBootstrap
                  ? 'Initialize Admin Account'
                  : 'EmberCube Administration'}
              </h1>
              <p className="text-xs text-[#A5ADB5] mt-1 leading-relaxed">
                {status?.needsBootstrap
                  ? 'First-run setup: create the administrator email and password. Passwords are hashed on the server and this setup locks automatically once claimed.'
                  : 'Authorized EmberCube staff only. Enter your administrator credentials.'}
              </p>
            </div>
          </div>

          {status === null ? (
            <div className="py-8 text-center text-xs text-[#A5ADB5]">
              Checking server security state...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
                >
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@embercube.rybernt.net"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
                >
                  Password {status.needsBootstrap && '(minimum 8 characters)'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={status.needsBootstrap ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
                />
              </div>

              {status.needsBootstrap && (
                <div>
                  <label
                    htmlFor="admin-confirm"
                    className="block text-xs font-medium text-[#A5ADB5] mb-1.5"
                  >
                    Confirm Administrator Password
                  </label>
                  <input
                    id="admin-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F0A52B]"
                  />
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl bg-[#EF5350]/10 border border-[#EF5350]/40 text-xs text-[#EF5350] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] disabled:opacity-60 text-[#0B0D0F] text-sm font-bold transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Verifying...'
                  : status.needsBootstrap
                  ? 'Claim Admin Access'
                  : 'Sign In to Admin Panel'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
