'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, LogOut } from 'lucide-react';
import { useAppStore } from '@/store/appStore';

export default function BannedScreen() {
  const { error } = useAppStore();

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 bg-black text-white overflow-hidden relative">
      <div className="noise-bg" />

      {/* Red ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[400px] bg-red-600/10 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel max-w-md w-full p-8 rounded-3xl flex flex-col items-center gap-6 text-center border-red-500/20 shadow-2xl relative z-10"
      >
        <div className="h-16 w-16 rounded-full bg-red-950 flex items-center justify-center border border-red-500/30 text-red-500 shadow-lg shadow-red-500/20">
          <ShieldAlert className="h-8 w-8 animate-pulse" />
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-black uppercase tracking-wider text-red-500">
            Access Restricted
          </h2>
          <p className="text-sm text-gray-400">
            {error || 'This device has been banned from AnonConnect due to multiple violations of our terms of service.'}
          </p>
        </div>

        <div className="w-full text-xs text-gray-500 bg-red-950/10 p-4 rounded-xl border border-red-950/20 text-left flex flex-col gap-2">
          <p><strong>Reason:</strong> Violation of Chat Policy (Toxicity/Harassment/Spam)</p>
          <p><strong>Status:</strong> Device Fingerprint Banned</p>
          <p><strong>Appeals:</strong> If you believe this was an error, please clear your browser storage or contact system administrators.</p>
        </div>

        <button
          onClick={() => {
            if (typeof window !== 'undefined') {
              localStorage.removeItem('anonconnect_fingerprint');
              window.location.reload();
            }
          }}
          className="w-full mt-2 py-3 px-6 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-extrabold tracking-wide transition-all duration-200 active:scale-99 flex items-center justify-center gap-2 shadow-lg shadow-red-500/10"
        >
          <LogOut className="h-4 w-4" />
          Attempt Reconnect
        </button>
      </motion.div>
    </div>
  );
}
