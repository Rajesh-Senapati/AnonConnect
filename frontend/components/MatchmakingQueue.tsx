'use client';

import React from 'react';
import { useAppStore } from '@/store/appStore';
import { motion } from 'framer-motion';
import { Loader2, ShieldAlert } from 'lucide-react';

export default function MatchmakingQueue() {
  const { interests, leaveQueue, chatType } = useAppStore();

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center p-6 bg-background text-foreground overflow-hidden">
      <div className="noise-bg" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel max-w-md w-full p-8 rounded-3xl flex flex-col items-center gap-6 text-center shadow-2xl relative z-10"
      >
        {/* Animated Radar Tracker */}
        <div className="relative h-32 w-32 flex items-center justify-center">
          <motion.div
            animate={{ scale: [1, 2], opacity: [0.6, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'easeOut' }}
            className="absolute h-16 w-16 rounded-full bg-accent/20 border border-accent/30"
          />
          <motion.div
            animate={{ scale: [1, 1.5], opacity: [0.8, 0] }}
            transition={{ repeat: Infinity, duration: 2, delay: 0.5, ease: 'easeOut' }}
            className="absolute h-16 w-16 rounded-full bg-accent/20 border border-accent/30"
          />
          <div className="h-16 w-16 rounded-full bg-accent flex items-center justify-center shadow-lg shadow-violet-500/30">
            <Loader2 className="h-7 w-7 animate-spin text-accent-foreground" />
          </div>
        </div>

        {/* Text Details */}
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-violet-300 to-indigo-300 bg-clip-text text-transparent">
            Searching for a Stranger...
          </h2>
          <p className="text-sm text-gray-400">
            Connecting you to an anonymous user for a private {chatType} chat.
          </p>
        </div>

        {/* Matchmaking Tags Info */}
        {interests.length > 0 && (
          <div className="w-full flex flex-col gap-2 bg-black/10 p-4 rounded-2xl border border-border">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Matching Interests:</span>
            <div className="flex flex-wrap justify-center gap-1.5 max-h-20 overflow-y-auto pr-1">
              {interests.map((interest) => (
                <span
                  key={interest}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide border border-accent/20 bg-accent/5 text-gray-300"
                >
                  #{interest}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 text-xs text-yellow-500/80 bg-yellow-500/5 px-3 py-1.5 rounded-full border border-yellow-500/20">
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Keep chat clean. Abuse will lead to device ban.</span>
        </div>

        {/* Cancel Button */}
        <button
          onClick={leaveQueue}
          className="w-full mt-2 py-3 px-6 rounded-2xl border border-border bg-black/20 hover:bg-black/30 hover:border-red-500/40 text-gray-300 hover:text-red-400 font-bold transition-all duration-200 active:scale-99 cursor-pointer shadow-md"
        >
          Cancel Search
        </button>
      </motion.div>
    </div>
  );
}
