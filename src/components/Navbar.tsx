/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  LogOut,
  Menu,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { EmberCubeLogo } from './EmberCubeLogo';
import { DiscordIcon } from './DiscordIcon';

export function Navbar() {
  const {
    route,
    navigate,
    cartTotals,
    setCartOpen,
    customerProfile,
    logoutCustomer,
    settings,
  } = useStore();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const discordUrl = settings.discordUrl || 'https://discord.gg/a2uQ2fQeZd';

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Store', path: '/store/ranks' },
    { label: 'Bundle Offers', path: '/bundles' },
    { label: 'Rules', path: '/rules' },
    { label: 'Support', path: '/support' },
  ];

  const isNavActive = (path: string) => {
    if (path === '/') return route === '/';
    if (path === '/store/ranks') return route.startsWith('/store');
    if (path === '/rules') {
      return ['/rules', '/terms', '/privacy', '/refunds', '/faq'].includes(route);
    }
    return route.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0B0D0F]/95 backdrop-blur-xl border-b border-white/10 shadow-[0_4px_24px_rgba(0,0,0,0.5)] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Zone 1: Brand */}
        <button
          type="button"
          onClick={() => {
            navigate('/');
            setMobileOpen(false);
          }}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0A52B] rounded-xl shrink-0 cursor-pointer group"
          aria-label="EmberCube Home"
        >
          <EmberCubeLogo variant="compact" />
        </button>

        {/* Zone 2: Primary Nav Links */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-8 text-sm font-semibold tracking-wide"
        >
          {navItems.map((item) => {
            const active = isNavActive(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
                  active ? 'text-[#FFCA66]' : 'text-[#A5ADB5] hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId={prefersReduced ? undefined : 'nav-active-indicator'}
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    className="absolute left-0 right-0 -bottom-[25px] h-[3px] bg-gradient-to-r from-[#F0A52B] to-[#FFCA66] rounded-full shadow-[0_0_12px_rgba(240,165,43,0.6)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Discord, Cart & Professional Sign-in */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Standard Discord Button */}
          <a
            href={discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Join EmberCube Discord"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] border border-[#7289DA]/40 text-sm font-bold text-white transition-all shadow-[0_4px_14px_rgba(88,101,242,0.28)] hover:scale-105 whitespace-nowrap shrink-0"
          >
            <DiscordIcon className="w-4 h-4 text-white" />
            <span>Discord</span>
          </a>

          {/* Cart Button */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Shopping Cart (${cartTotals.itemCount} items)`}
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#151A1F] border border-white/10 hover:border-[#F0A52B]/60 text-sm font-semibold text-white transition-all hover:bg-[#1C232B] whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <ShoppingCart className="w-4 h-4 text-[#F0A52B]" />
            <span className="hidden sm:inline">Cart</span>
            <span className="font-mono text-xs tabular-nums px-2 py-0.5 rounded-md bg-[#0B0D0F] text-[#FFCA66] border border-white/10">
              {cartTotals.itemCount}
            </span>
          </button>

          {/* Professional Sign-in / Account Button */}
          {customerProfile ? (
            <div className="relative hidden md:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                aria-expanded={accountMenuOpen}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#F0A52B] to-[#FFCA66] hover:from-[#FFCA66] hover:to-[#F0A52B] text-[#0B0D0F] text-sm font-bold transition-all shadow-[0_4px_16px_rgba(240,165,43,0.35)] hover:scale-[1.02] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <div className="w-6 h-6 rounded-full bg-[#0B0D0F]/15 flex items-center justify-center">
                  <User className="w-3.5 h-3.5 text-[#0B0D0F]" />
                </div>
                <span className="max-w-[120px] truncate">
                  {customerProfile.minecraftUsername || 'Account'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-3 w-60 rounded-2xl bg-[#111519] border border-white/15 shadow-[0_12px_40px_rgba(0,0,0,0.7)] py-2.5 z-50 backdrop-blur-2xl">
                  <div className="px-4 py-2.5 border-b border-white/10">
                    <p className="text-xs font-semibold text-[#A5ADB5] uppercase tracking-wider">Signed in as</p>
                    <p className="text-sm font-bold text-white truncate mt-0.5">
                      {customerProfile.minecraftUsername || customerProfile.email}
                    </p>
                    <p className="text-xs text-[#A5ADB5] truncate">
                      {customerProfile.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/account');
                      setAccountMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm font-medium text-white hover:bg-[#151A1F] transition-colors cursor-pointer"
                  >
                    Account &amp; Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/support');
                      setAccountMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm font-medium text-white hover:bg-[#151A1F] transition-colors cursor-pointer"
                  >
                    My Support Tickets
                  </button>
                  <div className="my-1 border-t border-white/10" />
                  <button
                    type="button"
                    onClick={() => {
                      logoutCustomer();
                      setAccountMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm font-semibold text-[#EF5350] hover:bg-[#EF5350]/10 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/account')}
              className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#F0A52B] to-[#FFCA66] hover:from-[#FFCA66] hover:to-[#F0A52B] text-[#0B0D0F] text-sm font-bold transition-all shadow-[0_4px_16px_rgba(240,165,43,0.35)] hover:scale-[1.02] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#151A1F] border border-white/10 text-white cursor-pointer hover:border-[#F0A52B]/40 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5 text-[#F0A52B]" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden overflow-hidden bg-[#111519]/98 backdrop-blur-2xl border-t border-white/10 px-5 py-5 space-y-3 shadow-2xl"
          >
            {navItems.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setMobileOpen(false);
                }}
                className={`block w-full text-left px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                  isNavActive(item.path)
                    ? 'bg-[#151A1F] text-[#FFCA66] border border-[#F0A52B]/40 shadow-sm'
                    : 'text-[#A5ADB5] hover:text-white hover:bg-[#151A1F]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <a
              href={discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 w-full text-left px-4 py-3 rounded-xl text-sm font-bold text-white bg-[#5865F2] hover:bg-[#4752C4] border border-[#7289DA]/40 transition-colors shadow-md"
            >
              <DiscordIcon className="w-4 h-4 text-white" />
              <span>Join Discord Server</span>
            </a>
            <div className="pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  navigate('/account');
                  setMobileOpen(false);
                }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#F0A52B] to-[#FFCA66] text-[#0B0D0F] text-sm font-bold text-center shadow-[0_4px_16px_rgba(240,165,43,0.3)]"
              >
                {customerProfile
                  ? `Account (${customerProfile.minecraftUsername || customerProfile.email})`
                  : 'Sign In / Account'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
