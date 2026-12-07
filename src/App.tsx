/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LifeBuoy } from 'lucide-react';
import type { DurationOption, Product } from './types/store';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { ProductModal } from './components/ProductModal';
import { ToastContainer } from './components/ToastContainer';
import { CouponPromoPopup } from './components/CouponPromoPopup';
import { HomePage } from './pages/HomePage';
import { RanksPage } from './pages/RanksPage';
import { CratesPage } from './pages/CratesPage';
import { BundlesPage } from './pages/BundlesPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { AccountPage } from './pages/AccountPage';
import { SupportPage } from './pages/SupportPage';
import { InfoPage } from './pages/InfoPages';
import { AdminPage } from './pages/AdminPage';

function EmberCubeRouter() {
  const { route, navigate } = useStore();
  const prefersReduced = useReducedMotion();
  const [modalState, setModalState] = useState<{
    product: Product | null;
    duration?: DurationOption;
    gamemode?: string;
  }>({ product: null });

  const openProductModal = (
    product: Product,
    opts?: { duration?: DurationOption; gamemode?: string }
  ) => {
    setModalState({
      product,
      duration: opts?.duration,
      gamemode: opts?.gamemode,
    });
  };

  // Private Admin Route (no public storefront navbar/footer)
  if (route === '/admin' || route.startsWith('/admin/')) {
    return (
      <>
        <AdminPage />
        <ToastContainer />
      </>
    );
  }

  const renderPage = () => {
    if (route === '/' || route === '') {
      return <HomePage onSelectProduct={openProductModal} />;
    }
    if (route === '/store' || route === '/store/ranks') {
      return <RanksPage onSelectProduct={openProductModal} />;
    }
    if (route === '/store/crates') {
      return <CratesPage onSelectProduct={openProductModal} />;
    }
    if (route === '/bundles') {
      return <BundlesPage />;
    }
    if (route === '/checkout') {
      return <CheckoutPage />;
    }
    if (route === '/account') {
      return <AccountPage />;
    }
    if (route === '/support') {
      return <SupportPage />;
    }
    if (route === '/rules') {
      return <InfoPage page="rules" />;
    }
    if (route === '/faq') {
      return <InfoPage page="faq" />;
    }
    if (route === '/terms') {
      return <InfoPage page="terms" />;
    }
    if (route === '/privacy') {
      return <InfoPage page="privacy" />;
    }
    if (route === '/refunds') {
      return <InfoPage page="refunds" />;
    }

    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-extrabold text-white">
          Page Not Found
        </h1>
        <p className="text-sm text-[#A5ADB5]">
          The page you requested does not exist on EmberCube Store.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-5 py-2.5 rounded-xl bg-[#F0A52B] text-[#0B0D0F] text-sm font-semibold cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D0F] text-white relative">
      <Navbar />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={route || '/'}
            initial={prefersReduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <CartDrawer />
      <ProductModal
        product={modalState.product}
        initialDuration={modalState.duration}
        initialGamemode={modalState.gamemode}
        onClose={() => setModalState({ product: null })}
      />
      <ToastContainer />
      <CouponPromoPopup />

      {/* Rectangular Glowing Support Button in bottom right */}
      <button
        type="button"
        onClick={() => navigate('/support')}
        className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-gradient-to-r from-[#F0A52B] to-[#FFCA66] hover:from-[#FFCA66] hover:to-[#F0A52B] text-[#0B0D0F] font-black text-sm shadow-[0_4px_25px_rgba(240,165,43,0.6)] border border-white/20 transition-all transform hover:scale-105 cursor-pointer no-print"
        aria-label="Support Center"
      >
        <LifeBuoy className="w-4 h-4 text-[#0B0D0F]" />
        <span>SUPPORT</span>
      </button>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <EmberCubeRouter />
    </StoreProvider>
  );
}
