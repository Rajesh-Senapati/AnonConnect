'use client';

import React, { useState, useEffect } from 'react';
import { useAppStore } from '@/store/appStore';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Video, Plus, X, Sun, Moon, Sparkles, Languages } from 'lucide-react';

export default function LandingPage() {
  const {
    interests,
    preferredLanguage,
    chatType,
    theme,
    setPreferences,
    setTheme,
    joinQueue,
  } = useAppStore();

  const [interestInput, setInterestInput] = useState('');
  const [localInterests, setLocalInterests] = useState<string[]>(interests);
  const [localChatType, setLocalChatType] = useState<'text' | 'video'>(chatType);
  const [localLanguage, setLocalLanguage] = useState(preferredLanguage);

  useEffect(() => {
    // Initial theme update on mount
    const root = document.documentElement;
    root.classList.remove('light', 'dark', 'amoled');
    root.classList.add(theme);
  }, [theme]);

  const addInterest = (e: React.FormEvent) => {
    e.preventDefault();
    const tag = interestInput.trim().toLowerCase();
    if (tag && !localInterests.includes(tag) && localInterests.length < 10) {
      setLocalInterests([...localInterests, tag]);
    }
    setInterestInput('');
  };

  const removeInterest = (indexToRemove: number) => {
    setLocalInterests(localInterests.filter((_, idx) => idx !== indexToRemove));
  };

  const [showCaptcha, setShowCaptcha] = useState(false);
  const [captchaChallenge, setCaptchaChallenge] = useState({ num1: 0, num2: 0, answer: 0 });
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaError, setCaptchaError] = useState(false);

  const generateCaptcha = () => {
    const num1 = Math.floor(Math.random() * 8) + 2;
    const num2 = Math.floor(Math.random() * 8) + 2;
    setCaptchaChallenge({ num1, num2, answer: num1 + num2 });
    setCaptchaInput('');
    setCaptchaError(false);
  };

  const handleStart = () => {
    setPreferences(localInterests, localChatType, localLanguage);
    generateCaptcha();
    setShowCaptcha(true);
  };

  const verifyCaptcha = (e: React.FormEvent) => {
    e.preventDefault();
    if (parseInt(captchaInput) === captchaChallenge.answer) {
      setShowCaptcha(false);
      joinQueue();
    } else {
      setCaptchaError(true);
      generateCaptcha();
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between p-6 md:p-12 overflow-hidden bg-background text-foreground transition-colors duration-300">
      <div className="noise-bg" />

      {/* TOP HEADER */}
      <header className="w-full flex justify-between items-center z-10">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2"
        >
          <div className="h-10 w-10 rounded-xl bg-accent flex items-center justify-center shadow-lg shadow-violet-500/25">
            <Sparkles className="h-5 w-5 text-accent-foreground" />
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-violet-400 to-indigo-500 bg-clip-text text-transparent">
            AnonConnect
          </span>
        </motion.div>

        {/* Theme Settings Selector */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-2 glass-panel p-1 rounded-full"
        >
          <button
            onClick={() => setTheme('light')}
            className={`p-2 rounded-full transition-all duration-200 ${
              theme === 'light' ? 'bg-accent text-accent-foreground shadow-md' : 'text-muted-foreground hover:text-foreground'
            }`}
            aria-label="Light Theme"
          >
            <Sun className="h-4 w-4" />
          </button>
          <button
            onClick={() => setTheme('dark')}
            className={`p-2 rounded-full transition-all duration-200 ${
              theme === 'dark' ? 'bg-accent text-accent-foreground shadow-md' : 'text-muted-foreground hover:text-foreground'
            }`}
            aria-label="Dark Theme"
          >
            <Moon className="h-4 w-4" />
          </button>
          <button
            onClick={() => setTheme('amoled')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase transition-all duration-200 ${
              theme === 'amoled' ? 'bg-accent text-accent-foreground shadow-md' : 'text-muted-foreground hover:text-foreground'
            }`}
            aria-label="AMOLED Theme"
          >
            Amoled
          </button>
        </motion.div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="flex-1 w-full max-w-lg mx-auto flex flex-col justify-center my-8 z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="glass-panel p-8 rounded-3xl flex flex-col gap-6"
        >
          {/* Welcome Text */}
          <div className="text-center">
            <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl bg-gradient-to-r from-violet-300 via-purple-300 to-indigo-300 bg-clip-text text-transparent">
              Talk to Strangers
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Free, private, anonymous video and text chat instantly. No signup. No passwords.
            </p>
          </div>

          <hr className="border-border opacity-50" />

          {/* Chat Type Selection */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">Chat Preference</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLocalChatType('text')}
                className={`flex items-center justify-center gap-3 py-4 px-6 rounded-2xl font-bold transition-all duration-200 border-2 ${
                  localChatType === 'text'
                    ? 'border-accent bg-accent/10 text-foreground shadow-lg shadow-violet-500/10'
                    : 'border-border bg-black/10 hover:border-accent/40 text-gray-300'
                }`}
              >
                <MessageSquare className="h-5 w-5" />
                Text Chat
              </button>
              <button
                type="button"
                onClick={() => setLocalChatType('video')}
                className={`flex items-center justify-center gap-3 py-4 px-6 rounded-2xl font-bold transition-all duration-200 border-2 ${
                  localChatType === 'video'
                    ? 'border-accent bg-accent/10 text-foreground shadow-lg shadow-violet-500/10'
                    : 'border-border bg-black/10 hover:border-accent/40 text-gray-300'
                }`}
              >
                <Video className="h-5 w-5" />
                Video Chat
              </button>
            </div>
          </div>

          {/* Preferred Language */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">Preferred Language</label>
            <div className="relative flex items-center glass-panel rounded-2xl px-4 py-3 border border-border">
              <Languages className="h-5 w-5 text-gray-400 mr-3" />
              <select
                value={localLanguage}
                onChange={(e) => setLocalLanguage(e.target.value)}
                className="w-full bg-transparent border-none text-foreground outline-none text-sm appearance-none font-medium cursor-pointer"
              >
                <option value="en" className="bg-background text-foreground">English</option>
                <option value="es" className="bg-background text-foreground">Spanish (Español)</option>
                <option value="fr" className="bg-background text-foreground">French (Français)</option>
                <option value="de" className="bg-background text-foreground">German (Deutsch)</option>
              </select>
            </div>
          </div>

          {/* Interests Section */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">Interests (Optional - max 10)</label>
              <span className="text-xs text-gray-500">{localInterests.length}/10</span>
            </div>
            <form onSubmit={addInterest} className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. music, gaming, coding, chess"
                value={interestInput}
                onChange={(e) => setInterestInput(e.target.value)}
                maxLength={25}
                className="flex-1 glass-panel rounded-2xl px-4 py-3 border border-border text-foreground text-sm outline-none placeholder:text-gray-500"
              />
              <button
                type="submit"
                className="p-3 rounded-2xl bg-accent text-accent-foreground font-semibold hover:opacity-90 active:scale-95 transition-all shadow-md"
              >
                <Plus className="h-5 w-5" />
              </button>
            </form>

            {/* Interest Chips */}
            <div className="flex flex-wrap gap-2 mt-2 max-h-24 overflow-y-auto pr-1">
              <AnimatePresence>
                {localInterests.map((interest, idx) => (
                  <motion.span
                    key={interest}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide border border-accent/30 bg-accent/5 text-foreground"
                  >
                    #{interest}
                    <button
                      type="button"
                      onClick={() => removeInterest(idx)}
                      className="hover:text-red-400 focus:outline-none"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </motion.span>
                ))}
              </AnimatePresence>
              {localInterests.length === 0 && (
                <span className="text-xs text-gray-500 italic py-1">No interests added. You&apos;ll be matched randomly.</span>
              )}
            </div>
          </div>

          {/* Action Button */}
          <button
            type="button"
            onClick={handleStart}
            className="w-full mt-2 py-4 px-6 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-extrabold tracking-wide hover:shadow-lg hover:shadow-violet-500/25 active:scale-99 transition-all cursor-pointer shadow-lg"
          >
            Start Chatting
          </button>
        </motion.div>
      </main>

      {/* CAPTCHA MODAL */}
      <AnimatePresence>
        {showCaptcha && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className="glass-panel p-6 rounded-3xl max-w-sm w-full text-center flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-bold text-foreground">Anti-Spam Verification</h3>
                <p className="text-xs text-gray-400">Please solve this quick challenge to enter the matching queue.</p>
              </div>

              <div className="bg-black/15 border border-border p-5 rounded-2xl text-xl font-bold tracking-wider text-accent select-none">
                {captchaChallenge.num1} + {captchaChallenge.num2} = ?
              </div>

              <form onSubmit={verifyCaptcha} className="flex flex-col gap-3">
                <input
                  type="number"
                  required
                  placeholder="Your Answer"
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value)}
                  className="glass-panel rounded-xl px-4 py-3 border border-border text-center text-sm outline-none text-foreground"
                  autoFocus
                />
                
                {captchaError && (
                  <span className="text-xs text-red-400 font-semibold">Incorrect answer, please try again.</span>
                )}

                <div className="flex gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => setShowCaptcha(false)}
                    className="flex-1 py-3 px-4 rounded-xl border border-border bg-black/10 hover:bg-black/20 text-gray-300 font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 px-4 rounded-xl bg-accent text-accent-foreground font-semibold hover:opacity-90 transition shadow-md shadow-violet-500/10"
                  >
                    Verify
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FOOTER */}
      <footer className="w-full text-center text-xs text-gray-500 py-4 z-10">
        <p>© 2026 AnonConnect. Moderated by AI. By using this service you agree to follow terms.</p>
      </footer>
    </div>
  );
}
